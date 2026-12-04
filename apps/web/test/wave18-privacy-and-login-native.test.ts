import { afterEach, describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp, getAppJsPath, t, withDisplayContext } from '../src/index.js';
import { buildAndroidOAuthUrl, renderAuthNativeScript } from '../src/client/auth-native.js';

import { LEGAL_MESSAGES } from '../src/locales/legal.js';

const COLOR_EMOJI_RE = /[\u{1F300}-\u{1FAFF}]/u;
const DINGBAT_OR_EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe('Wave 18 — /privacy 5-Locale Page & /login Android Native Bridge Glue', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('renders /privacy 200 OK for guests across all 5 locales without emojis or study-term leakage', async () => {
    vi.stubEnv('TOUCHED_CONTACT_EMAIL', '');
    const app = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });

    const expectations: Array<{
      locale: 'zh-CN' | 'zh-TW' | 'en' | 'ja' | 'ko';
      footerLink: string;
      title: string;
      snippets: string[];
    }> = [
      {
        locale: 'zh-CN',
        footerLink: '隐私政策',
        title: '隐私政策',
        snippets: ['@handle', 'Linux.DO', 'NSFW', 'JSON', 'touched.json', 'abuse@touched.page'],
      },
      {
        locale: 'zh-TW',
        footerLink: '隱私權政策',
        title: '隱私權政策',
        snippets: ['@handle', 'Linux.DO', 'NSFW', 'JSON', 'touched.json', 'abuse@touched.page'],
      },
      {
        locale: 'en',
        footerLink: 'Privacy',
        title: 'Privacy Policy',
        snippets: ['@handle', 'Linux.DO', 'NSFW', 'JSON', 'touched.json', 'abuse@touched.page'],
      },
      {
        locale: 'ja',
        footerLink: 'プライバシー',
        title: 'プライバシーポリシー',
        snippets: ['@handle', 'Linux.DO', 'NSFW', 'JSON', 'touched.json', 'abuse@touched.page'],
      },
      {
        locale: 'ko',
        footerLink: '개인정보 처리방침',
        title: '개인정보 처리방침',
        snippets: ['@handle', 'Linux.DO', 'NSFW', 'JSON', 'touched.json', 'abuse@touched.page'],
      },
    ];

    for (const [loc, messages] of Object.entries(LEGAL_MESSAGES)) {
      for (const [key, value] of Object.entries(messages)) {
        expect(DINGBAT_OR_EMOJI_RE.test(value), `${loc}:${key}`).toBe(false);
        expect(value, `${loc}:${key}`).not.toContain('书房');
        expect(value, `${loc}:${key}`).not.toContain('書房');
      }
    }

    for (const item of expectations) {
      const footerVal = withDisplayContext({ locale: item.locale, viewer: null }, () => t('legal.privacyFooterLink'));
      expect(footerVal).toBe(item.footerLink);

      const res = await app.request(`/privacy?hl=${encodeURIComponent(item.locale)}`, {
        headers: { cookie: 'tp_theme=light' },
      });
      expect(res.status).toBe(200);
      const html = await res.text();
      expect(html).toContain('data-privacy-page');
      expect(html).toContain('data-theme="light"');
      expect(html).toContain('class="tp-guidelines-card"');
      expect(html).toContain(`<h1 class="tp-guidelines-title">${item.title}</h1>`);
      expect(html).toContain(`<a href="/privacy" class="tp-site-footer-link" data-footer-privacy-link>${item.footerLink}</a>`);
      expect(html).toContain('priv-sec-6');
      for (const snippet of item.snippets) {
        expect(html).toContain(snippet);
      }
      expect(COLOR_EMOJI_RE.test(html)).toBe(false);
      expect(html).not.toContain('书房');
      expect(html).not.toContain('書房');
    }

    vi.stubEnv('TOUCHED_CONTACT_EMAIL', 'privacy@custom.example');
    const customEmailHtml = await (await app.request('/privacy?hl=en')).text();
    expect(customEmailHtml).toContain('mailto:privacy@custom.example');
  });

  it('emits Google public client ID (never secret) and OAuth bridge attributes on /login and wires auth-native into app bundle', async () => {
    vi.stubEnv('LINUXDO_CLIENT_ID', 'ld-id');
    vi.stubEnv('LINUXDO_CLIENT_SECRET', 'ld-secret');
    vi.stubEnv('GITHUB_CLIENT_ID', 'gh-id');
    vi.stubEnv('GITHUB_CLIENT_SECRET', 'gh-secret');
    vi.stubEnv('GOOGLE_CLIENT_ID', 'pub-google-web-client-id');
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'super-secret-never-leak');

    const app = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    const loginHtml = await (
      await app.request('/login?returnTo=%2F%40lin%3Ftab%3Dlibrary&invite=INVITE99')
    ).text();

    expect(loginHtml).toContain('data-oauth-provider="linuxdo"');
    expect(loginHtml).toContain('data-oauth-provider="github"');
    expect(loginHtml).toContain('data-oauth-provider="google"');
    expect(loginHtml).toContain('data-google-web-client-id="pub-google-web-client-id"');
    expect(loginHtml).toContain('data-oauth-return-to="/@lin?tab=library"');
    expect(loginHtml).toContain('data-oauth-invite="INVITE99"');
    expect(loginHtml).not.toContain('super-secret-never-leak');
    expect(loginHtml).not.toContain('ld-secret');
    expect(loginHtml).not.toContain('gh-secret');

    const jsRes = await app.request(getAppJsPath());
    expect(jsRes.status).toBe(200);
    const jsText = await jsRes.text();
    expect(jsText).toContain('__touchedAndroidGoogleResult');
    expect(jsText).toContain('openOAuthCustomTab');
    expect(jsText).toContain('/api/auth/oauth/google/native');
  });

  it('handles Google native sign-in, cancel, fallback, Custom Tabs, and regular browser clicks via auth-native client script', async () => {
    expect(
      buildAndroidOAuthUrl('/api/auth/oauth/linuxdo/start?returnTo=%2Fsettings', 'https://touched.page', '/settings', 'CODE1'),
    ).toBe('https://touched.page/api/auth/oauth/linuxdo/start?returnTo=%2Fsettings&app=android&invite=CODE1');

    vi.stubEnv('LINUXDO_CLIENT_ID', 'ld-id');
    vi.stubEnv('LINUXDO_CLIENT_SECRET', 'ld-secret');
    vi.stubEnv('GITHUB_CLIENT_ID', 'gh-id');
    vi.stubEnv('GITHUB_CLIENT_SECRET', 'gh-secret');
    vi.stubEnv('GOOGLE_CLIENT_ID', 'pub-google-web-client-id');
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'gg-secret');

    const app = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    const loginHtml = await (
      await app.request('/login?returnTo=%2F%40lin&invite=INV88')
    ).text();

    const win = new Window({ url: 'https://touched.page/login?returnTo=%2F%40lin&invite=INV88' });
    try {
      const doc = win.document;
      doc.body.innerHTML = loginHtml;

      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ ok: true, status: 'signed_in', redirectTo: '/@lin' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
      const assignMock = vi.fn();
      const showToastMock = vi.fn();
      const signInWithGoogleMock = vi.fn();
      const openOAuthCustomTabMock = vi.fn();

      Object.defineProperty(win.location, 'assign', { value: assignMock, configurable: true });
      (win as unknown as Record<string, unknown>).fetch = fetchMock;
      (win as unknown as Record<string, unknown>).TouchedNative = {
        isNativeShell: true,
        platform: 'android',
        signInWithGoogle: signInWithGoogleMock,
        openOAuthCustomTab: openOAuthCustomTabMock,
      };

      new Function('window', 'document', 'fetch', 'showToast', renderAuthNativeScript())(
        win,
        doc,
        fetchMock,
        showToastMock,
      );

      const googleBtn = doc.querySelector('a[data-oauth-provider="google"]') as unknown as HTMLElement;
      const linuxdoBtn = doc.querySelector('a[data-oauth-provider="linuxdo"]') as unknown as HTMLElement;

      // 1. Linux.DO uses Chrome Custom Tabs with ?app=android
      linuxdoBtn.click();
      expect(openOAuthCustomTabMock).toHaveBeenCalledTimes(1);
      expect(openOAuthCustomTabMock).toHaveBeenCalledWith(
        'https://touched.page/api/auth/oauth/linuxdo/start?returnTo=%2F%40lin&invite=INV88&app=android',
      );

      // 2. Google invokes native signInWithGoogle(webClientId) and prevents double-click while pending
      googleBtn.click();
      googleBtn.click();
      expect(signInWithGoogleMock).toHaveBeenCalledTimes(1);
      expect(signInWithGoogleMock).toHaveBeenCalledWith('pub-google-web-client-id');
      expect(googleBtn.getAttribute('aria-disabled')).toBe('true');

      // 3. Cancellation restores button cleanly
      const callback = (win as unknown as { __touchedAndroidGoogleResult: (raw: unknown) => Promise<void> })
        .__touchedAndroidGoogleResult;
      await callback(JSON.stringify({ cancelled: true }));
      expect(googleBtn.getAttribute('aria-disabled')).toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();

      // 4. Fallback invokes Chrome Custom Tabs on Google
      googleBtn.click();
      await callback({ fallback: true });
      expect(openOAuthCustomTabMock).toHaveBeenCalledTimes(2);
      expect(openOAuthCustomTabMock).toHaveBeenLastCalledWith(
        'https://touched.page/api/auth/oauth/google/start?app=android&returnTo=%2F%40lin&invite=INV88',
      );

      // 5. Success idToken exchanges via POST /api/auth/oauth/google/native and redirects
      googleBtn.click();
      await callback(JSON.stringify({ idToken: 'jwt.header.sig' }));
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/auth/oauth/google/native',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ idToken: 'jwt.header.sig', inviteCode: 'INV88', returnTo: '/@lin' }),
        }),
      );
      expect(assignMock).toHaveBeenCalledWith('/@lin');

      // 6. Without TouchedNative, clicking an OAuth anchor does NOT call preventDefault
      delete (win as unknown as Record<string, unknown>).TouchedNative;
      const ev = new win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
      linuxdoBtn.dispatchEvent(ev as unknown as Event);
      expect(ev.defaultPrevented).toBe(false);
    } finally {
      await win.happyDOM.close();
    }
  });
});
