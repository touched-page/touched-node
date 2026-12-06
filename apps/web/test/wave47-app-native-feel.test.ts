import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { renderStaticClientScript } from '../src/client/index.js';
import { NOTIFICATIONS_MESSAGES } from '../src/locales/notifications.js';

function bootWebScript(win: Window, html: string) {
  win.document.write(html);
  win.document.close();
  const scriptEl = win.document.createElement('script');
  scriptEl.textContent = renderStaticClientScript();
  win.document.body.appendChild(scriptEl);
}

describe('Wave 47 — touched-app Native Feel Phase 1 (Web)', () => {
  it('syncs native window theme on hydration and every theme toggle, and is a no-op in ordinary browsers', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const html = await (await app.request('/settings?hl=zh-CN')).text();
    expect(html).toContain('viewport-fit=cover');

    // 1. Tauri bridge present: receives initial theme and subsequent toggles
    const calls: string[] = [];
    const win = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      (win as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: true,
        setNativeTheme: (theme: string) => {
          calls.push(theme);
          return Promise.resolve();
        },
        getMinimizeToTray: () => Promise.resolve(true),
        setMinimizeToTray: (v: boolean) => Promise.resolve(v),
        sendNativeNotification: () => Promise.resolve(),
      };
      bootWebScript(win, html);

      expect(calls).toContain('dark');
      calls.length = 0;

      const themeSelect = win.document.querySelector('[data-theme-select]') as unknown as {
        value: string;
        dispatchEvent: (ev: Event) => boolean;
      };
      expect(themeSelect).toBeTruthy();

      themeSelect.value = 'light';
      themeSelect.dispatchEvent(new win.Event('change', { bubbles: true }));
      expect(calls).toEqual(['light']);

      themeSelect.value = 'dark';
      themeSelect.dispatchEvent(new win.Event('change', { bubbles: true }));
      expect(calls).toEqual(['light', 'dark']);
    } finally {
      await win.happyDOM.close();
    }

    // 2. Ordinary browser without bridge: zero errors on load or toggle
    const plainWin = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      bootWebScript(plainWin, html);
      const sel = plainWin.document.querySelector('[data-theme-select]') as unknown as {
        value: string;
        dispatchEvent: (ev: Event) => boolean;
      };
      sel.value = 'light';
      sel.dispatchEvent(new plainWin.Event('change', { bubbles: true }));
      expect(plainWin.document.documentElement.getAttribute('data-theme')).toBe('light');
    } finally {
      await plainWin.happyDOM.close();
    }
  });

  it('shows minimize-to-tray toggle ONLY on desktop Tauri bridge, hides on mobile/browser, and toggles with rollback', async () => {
    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      const m = NOTIFICATIONS_MESSAGES[locale];
      expect(m['notif.appTrayLabel'].length).toBeGreaterThan(0);
      expect(m['notif.appTrayDesc'].length).toBeGreaterThan(10);
      expect(m['notif.appTrayEnabledToast'].length).toBeGreaterThan(0);
      expect(m['notif.appTrayDisabledToast'].length).toBeGreaterThan(0);
      expect(m['notif.appTrayFailedToast'].length).toBeGreaterThan(0);
    }

    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const html = await (await app.request('/settings?hl=zh-CN')).text();

    // 1. Ordinary browser: both app section and tray row stay hidden
    const browserWin = new Window({ url: 'https://touched.page/settings' });
    try {
      bootWebScript(browserWin, html);
      expect((browserWin.document.querySelector('[data-settings-app-notif-section]') as HTMLElement).hidden).toBe(true);
      expect((browserWin.document.querySelector('[data-settings-app-tray-row]') as HTMLElement).hidden).toBe(true);
    } finally {
      await browserWin.happyDOM.close();
    }

    // 2. Mobile Tauri bridge: app notifications visible, desktop tray row strictly hidden
    const mobileWin = new Window({ url: 'https://touched.page/settings' });
    try {
      (mobileWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: false,
        getNotificationPermission: () => Promise.resolve('prompt'),
        sendNativeNotification: () => Promise.resolve(),
        setNativeTheme: () => Promise.resolve(),
      };
      bootWebScript(mobileWin, html);
      expect((mobileWin.document.querySelector('[data-settings-app-notif-section]') as HTMLElement).hidden).toBe(false);
      expect((mobileWin.document.querySelector('[data-settings-app-tray-row]') as HTMLElement).hidden).toBe(true);
      expect(
        mobileWin.document.querySelector('[data-settings-app-notif-row]')?.classList.contains('tp-setting-row-last'),
      ).toBe(true);
    } finally {
      await mobileWin.happyDOM.close();
    }

    // 3. Desktop Tauri bridge: tray row visible, loads persisted state, toggles cleanly, and rolls back on failure
    let persistedTray = true;
    let shouldFail = false;
    const setCalls: boolean[] = [];
    const deskWin = new Window({ url: 'https://touched.page/settings' });
    try {
      (deskWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: true,
        getNotificationPermission: () => Promise.resolve('prompt'),
        sendNativeNotification: () => Promise.resolve(),
        setNativeTheme: () => Promise.resolve(),
        getMinimizeToTray: () => Promise.resolve(persistedTray),
        setMinimizeToTray: (enabled: boolean) => {
          setCalls.push(enabled);
          if (shouldFail) return Promise.reject(new Error('disk_readonly'));
          persistedTray = enabled;
          return Promise.resolve(enabled);
        },
      };
      bootWebScript(deskWin, html);

      const trayRow = deskWin.document.querySelector('[data-settings-app-tray-row]') as HTMLElement;
      const trayBtn = deskWin.document.querySelector('[data-settings-app-tray-toggle]') as HTMLButtonElement;
      const notifRow = deskWin.document.querySelector('[data-settings-app-notif-row]') as HTMLElement;
      expect(trayRow.hidden).toBe(false);
      expect(notifRow.classList.contains('tp-setting-row-last')).toBe(false);
      await vi.waitFor(() => expect(trayBtn.getAttribute('aria-checked')).toBe('true'));

      trayBtn.click();
      await vi.waitFor(() => expect(trayBtn.getAttribute('aria-checked')).toBe('false'));
      await vi.waitFor(() => expect(trayBtn.disabled).toBe(false));
      expect(setCalls).toEqual([false]);
      expect(persistedTray).toBe(false);

      // Failure triggers optimistic rollback back to false
      shouldFail = true;
      trayBtn.click();
      await vi.waitFor(() => expect(setCalls).toEqual([false, true]));
      await vi.waitFor(() => expect(trayBtn.disabled).toBe(false));
      expect(trayBtn.getAttribute('aria-checked')).toBe('false');
    } finally {
      await deskWin.happyDOM.close();
    }
  });

  it('extracts Douban metadata on /share via Tauri local fetchPublicText bridge with 0 edge calls', async () => {
    const prevEdge = process.env.CATALOG_EDGE_URL;
    process.env.CATALOG_EDGE_URL = 'https://catalog.touched.page';
    try {
      const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
      delete app.store.state.works['three-body'];
      const doubanUrl = 'https://book.douban.com/subject/2567698/';
      const html = await (
        await app.request(`/share?hl=zh-CN&text=${encodeURIComponent(`分享好书 ${doubanUrl}`)}`)
      ).text();

      const edgeCalls: string[] = [];
      const bridgeCalls: string[] = [];
      const win = new Window({ url: `https://touched.page/share?hl=zh-CN&text=${encodeURIComponent(doubanUrl)}` });
      try {
        (win as unknown as { fetch: typeof fetch }).fetch = (async (input: RequestInfo | URL) => {
          const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
          if (url.includes('catalog.touched.page')) edgeCalls.push(url);
          return new Response(JSON.stringify({ ok: false }), {
            status: 500,
            headers: { 'content-type': 'application/json' },
          });
        }) as typeof fetch;

        (win as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
          platform: 'tauri',
          isDesktop: false,
          fetchPublicText: async (url: string) => {
            bridgeCalls.push(url);
            return {
              status: 200,
              finalUrl: doubanUrl,
              contentType: 'text/html; charset=utf-8',
              body: `<!doctype html><html><head>
                <title>三体 (豆瓣)</title>
                <meta property="og:title" content="三体" />
                <meta property="og:image" content="https://img1.doubanio.com/view/subject/l/public/s2768378.jpg" />
                <script type="application/ld+json">{"@type":"Book","name":"三体","author":[{"name":"刘慈欣"}],"datePublished":"2008-01-01"}</script>
              </head><body><h1><span property="v:itemreviewed">三体</span></h1></body></html>`,
            };
          },
        };

        bootWebScript(win, html);

        const titleInput = win.document.querySelector('[data-pwa-share-title-input]') as HTMLInputElement;
        await vi.waitFor(() => expect(titleInput.value).toBe('三体'));

        expect(bridgeCalls).toEqual([doubanUrl]);
        expect(edgeCalls).toEqual([]);
        expect((win.document.querySelector('[data-pwa-share-media-select]') as HTMLSelectElement).value).toBe('book');
        expect((win.document.querySelector('[data-pwa-share-creator-input]') as HTMLInputElement).value).toBe('刘慈欣');
        expect((win.document.querySelector('[data-pwa-share-year-input]') as HTMLInputElement).value).toBe('2008');
        expect((win.document.querySelector('[data-pwa-share-cover-input]') as HTMLInputElement).value).toBe(
          'https://img1.doubanio.com/view/subject/l/public/s2768378.jpg',
        );
        expect((win.document.querySelector('[data-pwa-share-preview]') as HTMLElement).hidden).toBe(false);
        expect(win.document.querySelector('[data-pwa-share-platform-badge]')?.textContent).toBe('豆瓣');
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      if (prevEdge === undefined) delete process.env.CATALOG_EDGE_URL;
      else process.env.CATALOG_EDGE_URL = prevEdge;
    }
  });

  it('includes mobile edge-to-edge status-bar shield and safe-area inset rules without double-stacking top padding', () => {
    expect(GLOBAL_STUDY_CSS).toContain('--tp-safe-top: env(safe-area-inset-top, 0px);');
    expect(GLOBAL_STUDY_CSS).toContain('calc(0.85rem + var(--tp-safe-top, env(safe-area-inset-top, 0px)))');
    expect(GLOBAL_STUDY_CSS).toMatch(/body::before\s*\{[^}]*height:\s*var\(--tp-safe-top,\s*env\(safe-area-inset-top,\s*0px\)\);[^}]*z-index:\s*950;/);
    expect(GLOBAL_STUDY_CSS).toContain('top: var(--tp-safe-top, env(safe-area-inset-top, 0px));');
    expect(GLOBAL_STUDY_CSS).toContain('margin-top: -0.85rem !important;');
    expect(GLOBAL_STUDY_CSS).toContain('padding-top: 0.45rem !important;');
    expect(GLOBAL_STUDY_CSS).toContain('calc(0.85rem + env(safe-area-inset-bottom, 0px))');
    expect(GLOBAL_STUDY_CSS).toContain('[data-settings-app-tray-row][hidden]');
    expect(GLOBAL_STUDY_CSS).toContain('body:has(.tp-share-shell) .site-header');
    // Regression guard: .tp-mobile-toolbar must never reset margin-top back to 0 and break safe-area pull-up
    expect(GLOBAL_STUDY_CSS).not.toMatch(/\.tp-mobile-toolbar\s*\{[^}]*margin:\s*0\s*;/);
  });
});
