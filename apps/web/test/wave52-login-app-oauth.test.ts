import { afterEach, describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp } from '../src/index.js';
import { renderStaticClientScript } from '../src/client/index.js';
import { AUTH_OAUTH_MESSAGES } from '../src/locales/auth-oauth.js';

function bootWebScript(win: Window, html: string) {
  win.document.write(html);
  win.document.close();
  const scriptEl = win.document.createElement('script');
  scriptEl.textContent = renderStaticClientScript();
  win.document.body.appendChild(scriptEl);
}

describe('Wave 52 — /login 5-Locale App-Bridge Interception & System Browser OAuth', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  function stubProviders() {
    vi.stubEnv('LINUXDO_CLIENT_ID', 'ld-id');
    vi.stubEnv('LINUXDO_CLIENT_SECRET', 'ld-secret');
    vi.stubEnv('GITHUB_CLIENT_ID', 'gh-id');
    vi.stubEnv('GITHUB_CLIENT_SECRET', 'gh-secret');
    vi.stubEnv('GOOGLE_CLIENT_ID', 'pub-google-web-client-id');
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'gg-secret');
  }

  it('renders data-oauth-opening-browser-msg on /login across all 5 locales with plain copy and zero color emojis', async () => {
    stubProviders();
    const app = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    const emojiRe = /[\u{1F300}-\u{1FAFF}]/u;

    const expectations: Array<['zh-CN' | 'zh-TW' | 'en' | 'ja' | 'ko', string]> = [
      ['zh-CN', '已在系统浏览器打开登录页'],
      ['zh-TW', '已在系統瀏覽器開啟登入頁'],
      ['en', 'Opened sign-in in your system browser'],
      ['ja', 'システムブラウザでログインページを開きました'],
      ['ko', '시스템 브라우저에서 로그인 페이지를 열었습니다'],
    ];

    for (const [locale, msg] of expectations) {
      expect(AUTH_OAUTH_MESSAGES[locale]['auth.openingSystemBrowser']).toBe(msg);
      expect(emojiRe.test(msg)).toBe(false);
      const res = await app.request(`/login?hl=${encodeURIComponent(locale)}`);
      expect(res.status).toBe(200);
      const html = await res.text();
      expect(html).toContain(`data-oauth-opening-browser-msg="${msg}"`);
    }
  });

  it('intercepts Google, GitHub, and Linux.DO clicks via __TOUCHED_TAURI_BRIDGE__.startAppOAuth, displays Toast, and leaves normal browsers untouched', async () => {
    stubProviders();
    const app = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    const loginHtml = await (await app.request('/login?hl=zh-CN&returnTo=%2Fsettings&invite=INV52')).text();

    // 1. With Tauri bridge present: intercepts all 3 providers, prevents WebView navigation, shows Toast
    const win = new Window({ url: 'https://touched.page/login?hl=zh-CN&returnTo=%2Fsettings&invite=INV52' });
    try {
      const startAppOAuth = vi.fn().mockResolvedValue(undefined);
      (win as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: true,
        startAppOAuth,
      };
      bootWebScript(win, loginHtml);

      const googleBtn = win.document.querySelector('a[data-oauth-provider="google"]') as unknown as HTMLElement;
      const githubBtn = win.document.querySelector('a[data-oauth-provider="github"]') as unknown as HTMLElement;
      const linuxdoBtn = win.document.querySelector('a[data-oauth-provider="linuxdo"]') as unknown as HTMLElement;
      expect(googleBtn).toBeTruthy();
      expect(githubBtn).toBeTruthy();
      expect(linuxdoBtn).toBeTruthy();

      for (const [btn, provider] of [
        [googleBtn, 'google'],
        [githubBtn, 'github'],
        [linuxdoBtn, 'linuxdo'],
      ] as const) {
        const ev = new win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
        btn.dispatchEvent(ev as unknown as Event);
        expect(ev.defaultPrevented).toBe(true);
        expect(startAppOAuth).toHaveBeenLastCalledWith(provider, '/settings', 'INV52');

        const toast = win.document.getElementById('tp-global-toast');
        const toastMsg = toast?.querySelector('[data-tp-toast-msg]');
        expect(toast?.hidden).toBe(false);
        expect(toast?.classList.contains('is-visible')).toBe(true);
        expect(toastMsg?.textContent).toBe('已在系统浏览器打开登录页');
      }
      expect(startAppOAuth).toHaveBeenCalledTimes(3);

      // Rapid double-click within cooldown still prevents default and does not double-invoke
      const rapidEv = new win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
      googleBtn.dispatchEvent(rapidEv as unknown as Event);
      expect(rapidEv.defaultPrevented).toBe(true);
      expect(startAppOAuth).toHaveBeenCalledTimes(3);
    } finally {
      await win.happyDOM.close();
    }

    // 2. Rejection from startAppOAuth logs warning, shows error Toast, and clears busy lock
    const errWin = new Window({ url: 'https://touched.page/login?hl=en' });
    try {
      const enHtml = await (await app.request('/login?hl=en')).text();
      const warnSpy = vi.spyOn(errWin.console, 'warn').mockImplementation(() => {});
      const startAppOAuth = vi.fn().mockRejectedValue(new Error('opener_failed'));
      (errWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: false,
        startAppOAuth,
      };
      bootWebScript(errWin, enHtml);

      const googleBtn = errWin.document.querySelector('a[data-oauth-provider="google"]') as unknown as HTMLElement;
      const ev = new errWin.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
      googleBtn.dispatchEvent(ev as unknown as Event);
      expect(ev.defaultPrevented).toBe(true);
      await vi.waitFor(() => {
        expect(warnSpy).toHaveBeenCalled();
      });

      expect(startAppOAuth).toHaveBeenCalledWith('google', null, null);
      expect(warnSpy).toHaveBeenCalled();
      const toast = errWin.document.getElementById('tp-global-toast');
      expect(toast?.classList.contains('is-error')).toBe(true);
      expect(toast?.getAttribute('role')).toBe('alert');
      expect(googleBtn.getAttribute('aria-disabled')).toBeNull();
    } finally {
      await errWin.happyDOM.close();
    }

    // 3. Normal browser without __TOUCHED_TAURI_BRIDGE__: clicks are NOT intercepted
    const webWin = new Window({ url: 'https://touched.page/login?hl=zh-CN&returnTo=%2Fsettings' });
    try {
      bootWebScript(webWin, loginHtml);
      for (const provider of ['google', 'github', 'linuxdo'] as const) {
        const btn = webWin.document.querySelector(`a[data-oauth-provider="${provider}"]`) as unknown as HTMLElement;
        const ev = new webWin.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
        btn.dispatchEvent(ev as unknown as Event);
        expect(ev.defaultPrevented, `${provider} in normal browser`).toBe(false);
      }
    } finally {
      await webWin.happyDOM.close();
    }
  });
});
