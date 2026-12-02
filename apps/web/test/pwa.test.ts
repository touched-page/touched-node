import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  createWebApp,
  GLOBAL_STUDY_CSS,
  parseShareTargetQuery,
} from '../src/index.js';

function createIsolatedApp(opts: { defaultUserHandle?: string | null; allowLiveFetch?: boolean } = {}) {
  const dir = mkdtempSync('/tmp/opencode/pwa-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: opts.defaultUserHandle !== undefined ? opts.defaultUserHandle : 'lin',
    enableDemoAuth: true,
    allowLiveFetch: opts.allowLiveFetch ?? false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('touched.page PWA App v1', () => {
  it('serves all 4 high-DPI any + maskable PNG icons with exact dimensions and 7-day Cache-Control', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: null });
    try {
      const cases = [
        ['/pwa-icon-192.png', 192, 192],
        ['/pwa-icon-512.png', 512, 512],
        ['/pwa-icon-192-maskable.png', 192, 192],
        ['/pwa-icon-512-maskable.png', 512, 512],
      ] as const;
      for (const [path, expectedW, expectedH] of cases) {
        const res = await app.request(path);
        expect(res.status, path).toBe(200);
        expect(res.headers.get('content-type')).toBe('image/png');
        expect(res.headers.get('cache-control')).toBe('public, max-age=604800');
        expect(res.headers.get('x-content-type-options')).toBe('nosniff');
        const buf = Buffer.from(await res.arrayBuffer());
        expect(buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(true);
        expect(buf.readUInt32BE(16)).toBe(expectedW);
        expect(buf.readUInt32BE(20)).toBe(expectedH);
      }
    } finally {
      cleanup();
    }
  });

  it('serves valid /manifest.webmanifest with icons (any + maskable), shortcuts, and GET /share share_target', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: null });
    try {
      const res = await app.request('/manifest.webmanifest');
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toContain('application/manifest+json');
      expect(res.headers.get('cache-control')).toBe('public, max-age=3600');
      const manifest = await res.json();
      expect(manifest.id).toBe('/');
      expect(manifest.name).toBe('touched.page');
      expect(manifest.short_name).toBe('touched');
      expect(manifest.start_url).toBe('/?source=pwa');
      expect(manifest.scope).toBe('/');
      expect(manifest.display).toBe('standalone');
      expect(manifest.display_override).toEqual(['standalone', 'minimal-ui']);
      expect(manifest.background_color).toBe('#09090B');
      expect(manifest.theme_color).toBe('#09090B');

      expect(manifest.icons).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ src: '/pwa-icon-192.png', sizes: '192x192', purpose: 'any' }),
          expect.objectContaining({ src: '/pwa-icon-512.png', sizes: '512x512', purpose: 'any' }),
          expect.objectContaining({ src: '/pwa-icon-192-maskable.png', sizes: '192x192', purpose: 'maskable' }),
          expect.objectContaining({ src: '/pwa-icon-512-maskable.png', sizes: '512x512', purpose: 'maskable' }),
        ]),
      );
      expect(manifest.shortcuts.map((s: any) => s.url)).toEqual(['/me?tab=library', '/write', '/']);
      expect(manifest.share_target).toEqual({
        action: '/share',
        method: 'GET',
        params: { title: 'title', text: 'text', url: 'url' },
      });
    } finally {
      cleanup();
    }
  });

  it('serves privacy-safe /sw.js with no-cache headers, precache, and strict private/auth exclusions', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: null });
    try {
      const res = await app.request('/sw.js');
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toContain('application/javascript');
      expect(res.headers.get('cache-control')).toBe('no-cache, no-store, must-revalidate');
      expect(res.headers.get('service-worker-allowed')).toBe('/');
      const body = await res.text();
      expect(body).toContain('tp-pwa-v1');
      expect(body).toContain('/offline');
      expect(body).toContain('/pwa-icon-192.png');
      expect(body).toContain('/pwa-icon-512.png');
      expect(body).toContain('skipWaiting()');
      expect(body).toContain('clients.claim()');
      expect(body).toContain('TP_CLEAR_RUNTIME_CACHE');
      // Verify all private/auth prefixes are excluded from SW caching
      for (const token of ['api', 'login', 'logout', 'onboarding', 'settings', 'share', 'write', 'edit']) {
        expect(body).toContain(token);
      }
      // Verify SW script compiles cleanly as valid JavaScript
      expect(() => new Function(body)).not.toThrow();
    } finally {
      cleanup();
    }
  });

  it('serves self-contained Dark/Light-aware /offline fallback without authentication', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: null });
    try {
      const zhRes = await app.request('/offline');
      expect(zhRes.status).toBe(200);
      expect(zhRes.headers.get('cache-control')).toBe('private, max-age=3600');
      const zhHtml = await zhRes.text();
      expect(zhHtml).toContain('/favicon.svg');
      expect(zhHtml).toContain('当前处于离线状态');
      expect(zhHtml).toContain('请检查网络连接后重试');
      expect(zhHtml).toContain('重新加载');
      expect(zhHtml).toContain("localStorage.getItem('tp-theme')");
      expect(zhHtml).toContain('viewport-fit=cover');

      const enRes = await app.request('/offline', { headers: { 'accept-language': 'en-US,en;q=0.9' } });
      expect(enRes.status).toBe(200);
      expect(await enRes.text()).toContain('You are offline');
    } finally {
      cleanup();
    }
  });

  it('redirects /me preserving query params when signed in and to /login?returnTo=... when signed out', async () => {
    const signedIn = createIsolatedApp({ defaultUserHandle: 'lin' });
    const signedOut = createIsolatedApp({ defaultUserHandle: null });
    try {
      const resIn = await signedIn.app.request('/me?tab=library');
      expect(resIn.status).toBe(302);
      expect(resIn.headers.get('location')).toBe('/@lin?tab=library');

      const resOut = await signedOut.app.request('/me?tab=library');
      expect(resOut.status).toBe(302);
      expect(resOut.headers.get('location')).toBe('/login?returnTo=%2Fme%3Ftab%3Dlibrary');
    } finally {
      signedIn.cleanup();
      signedOut.cleanup();
    }
  });

  it('renders PWA <head> meta, syncs dynamic theme-color, includes standalone safe-area CSS, and avoids homepage popups', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const html = await (await app.request('/')).text();
      const { doc, close } = parseDoc(html, 'http://localhost/');
      try {
        expect(doc.querySelector('meta[name="viewport"]')?.getAttribute('content')).toContain('viewport-fit=cover');
        expect(doc.querySelector('link[rel="manifest"]')?.getAttribute('href')).toBe('/manifest.webmanifest');
        const themeMeta = doc.querySelector('#tp-theme-color-meta')!;
        expect(themeMeta).not.toBeNull();
        expect(themeMeta.getAttribute('name')).toBe('theme-color');
        expect(themeMeta.getAttribute('content')).toBe('#09090B');
        expect(doc.querySelector('meta[name="mobile-web-app-capable"]')?.getAttribute('content')).toBe('yes');
        expect(doc.querySelector('meta[name="apple-mobile-web-app-capable"]')?.getAttribute('content')).toBe('yes');
        expect(doc.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.getAttribute('content')).toBe('black-translucent');
        expect(doc.querySelector('meta[name="apple-mobile-web-app-title"]')?.getAttribute('content')).toBe('touched');
        // Zero homepage install popups or banners
        expect(doc.querySelector('[data-pwa-install-section]')).toBeNull();

        // Switching theme to light updates #tp-theme-color-meta live
        const themeSelect = doc.querySelector('[data-theme-select]') as any;
        expect(themeSelect).not.toBeNull();
        themeSelect.value = 'light';
        themeSelect.dispatchEvent(new doc.defaultView!.Event('change', { bubbles: true }));
        expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
        expect(themeMeta.getAttribute('content')).toBe('#F4F5F8');

        themeSelect.value = 'dark';
        themeSelect.dispatchEvent(new doc.defaultView!.Event('change', { bubbles: true }));
        expect(doc.documentElement.getAttribute('data-theme')).toBe('dark');
        expect(themeMeta.getAttribute('content')).toBe('#09090B');
      } finally {
        close();
      }

      expect(GLOBAL_STUDY_CSS).toContain('@media (display-mode: standalone)');
      expect(GLOBAL_STUDY_CSS).not.toMatch(/overscroll-behavior-y\s*:\s*(?:contain|none)\b/);
      expect(GLOBAL_STUDY_CSS).toContain('env(safe-area-inset-top, 0px)');
      expect(GLOBAL_STUDY_CSS).toContain('env(safe-area-inset-bottom, 0px)');
    } finally {
      cleanup();
    }
  });

  it('extracts URLs from shared text cleanly and keeps GET/POST /share strictly zero-server-scraping', async () => {
    const parsed = parseShareTargetQuery({
      title: '',
      text: '推荐这部番剧 https://bgm.tv/subject/400602。快去看看！',
    });
    expect(parsed.url).toBe('https://bgm.tv/subject/400602');
    expect(parsed.title).toContain('推荐这部番剧');
    expect(parsed.title).not.toContain('https://');

    const parsedParen = parseShareTargetQuery({
      text: 'Steam 链接（https://store.steampowered.com/app/632470/）',
    });
    expect(parsedParen.url).toBe('https://store.steampowered.com/app/632470/');

    // Unauthenticated GET /share redirects to /login with encoded returnTo
    const guest = createIsolatedApp({ defaultUserHandle: null });
    try {
      const guestRes = await guest.app.request('/share?url=https%3A%2F%2Fbgm.tv%2Fsubject%2F400602');
      expect(guestRes.status).toBe(302);
      expect(guestRes.headers.get('location')).toBe(
        '/login?returnTo=%2Fshare%3Furl%3Dhttps%253A%252F%252Fbgm.tv%252Fsubject%252F400602',
      );
    } finally {
      guest.cleanup();
    }

    // Even when allowLiveFetch is true, /share MUST NEVER call global fetch
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin', allowLiveFetch: true });
    try {
      // 1. Local DB exact match via source_refs
      const matchedRes = await app.request(
        '/share?text=' + encodeURIComponent('极乐迪斯科 https://store.steampowered.com/app/632470/'),
      );
      expect(matchedRes.status).toBe(200);
      const matchedHtml = await matchedRes.text();
      expect(matchedHtml).toContain('data-already-matched="true"');
      expect(matchedHtml).toContain('data-pwa-share-matched-card');
      expect(matchedHtml).toContain('name="existingWorkId" value="disco-elysium"');
      expect(fetchSpy).not.toHaveBeenCalled();

      // 2. Unmatched URL with title surfaces up to 3 local DB candidate chips
      const candRes = await app.request(
        '/share?title=' + encodeURIComponent('极乐迪斯科') + '&url=' + encodeURIComponent('https://example.org/unindexed'),
      );
      expect(candRes.status).toBe(200);
      const candHtml = await candRes.text();
      expect(candHtml).toContain('data-already-matched="false"');
      expect(candHtml).toContain('data-pwa-share-candidates');
      expect(candHtml).toContain('data-pwa-share-candidate="disco-elysium"');
      expect(candHtml).toContain('>收藏</span>');
      expect(fetchSpy).not.toHaveBeenCalled();

      const selected = await app.request('/share', {
        method: 'POST',
        body: new URLSearchParams({
          existingWorkId: 'disco-elysium',
          sourceUrl: 'https://example.org/unindexed',
          rating: '4',
        }),
      });
      expect(selected.status).toBe(303);
      const linkedHtml = await (await app.request('/share?url=https%3A%2F%2Fexample.org%2Funindexed')).text();
      expect(linkedHtml).toContain('name="existingWorkId" value="disco-elysium"');
      expect(linkedHtml).toContain('name="rating" value="4" checked');
      expect(fetchSpy).not.toHaveBeenCalled();

      // 3. POST /share creates & rates new work with client-enriched metadata and ZERO outbound fetch
      const postRes = await app.request('/share', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          title: '葬送的芙莉莲',
          originalTitle: '葬送のフリーレン',
          mediaType: 'anime',
          sourceUrl: 'https://bgm.tv/subject/999999',
          coverUrl: 'https://lain.bgm.tv/pic/cover/l/test.jpg',
          releaseYear: '2023',
          rating: '5',
          statusText: '追平第 28 集',
          note: '温柔又克制的旅途。',
          visibility: 'public',
        }).toString(),
      });
      expect(postRes.status).toBe(303);
      expect(postRes.headers.get('location')).toMatch(/^\/@lin\?tab=library&work=/);
      expect(fetchSpy).not.toHaveBeenCalled();

      // 4. Subsequent GET /share with same URL now matches locally in DB!
      const secondMatchRes = await app.request('/share?url=' + encodeURIComponent('https://bgm.tv/subject/999999'));
      expect(secondMatchRes.status).toBe(200);
      const secondHtml = await secondMatchRes.text();
      expect(secondHtml).toContain('data-already-matched="true"');
      expect(secondHtml).toContain('追平第 28 集');
      expect(secondHtml).toContain('温柔又克制的旅途。');
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
      cleanup();
    }
  });

  it('renders restrained /settings install entry with fallback tip toggle', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const html = await (await app.request('/settings')).text();
      const { doc, close } = parseDoc(html, 'http://localhost/settings');
      try {
        const sec = doc.querySelector('[data-pwa-install-section]')!;
        expect(sec).not.toBeNull();
        expect(sec.hasAttribute('hidden')).toBe(false);
        const btn = sec.querySelector('[data-pwa-install-btn]') as any;
        const tip = sec.querySelector('[data-pwa-install-tip]')!;
        expect(btn).not.toBeNull();
        expect(btn.textContent?.trim()).toBe('安装应用');
        expect(tip.hasAttribute('hidden')).toBe(true);

        btn.click();
        expect(tip.hasAttribute('hidden')).toBe(false);
        expect(btn.getAttribute('aria-expanded')).toBe('true');
        expect(tip.textContent?.trim().length).toBeGreaterThan(8);
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });
});
