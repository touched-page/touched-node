import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp } from '../src/index.js';
import {
  extractNativeShareMetadata,
  initPwaShareNativeBridge,
  safeDirectHttpUrl,
  type NativePageMetadataPayload,
  type TouchedNativeBridge,
} from '../src/client/pwa-share-native.js';

function createIsolatedApp(opts: { defaultUserHandle?: string | null; allowLiveFetch?: boolean } = {}) {
  const dir = mkdtempSync('/tmp/opencode/pwa-share-native-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: opts.defaultUserHandle !== undefined ? opts.defaultUserHandle : 'lin',
    enableDemoAuth: true,
    allowLiveFetch: opts.allowLiveFetch ?? false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseShareDom(
  html: string,
  url: string,
  nativeBridge?: Partial<TouchedNativeBridge>,
) {
  const win = new Window({ url });
  (win as unknown as Record<string, unknown>).__TP_DISABLE_AUTO_NATIVE_SHARE__ = true;
  if (nativeBridge) {
    (win as unknown as Record<string, unknown>).TouchedNative = nativeBridge;
  }
  win.document.write(html);
  return { win, doc: win.document as unknown as Document, close: () => win.happyDOM.close() };
}

const QIDIAN_URL = 'https://book.qidian.com/info/1036370336/';
const QIDIAN_HTML_HEAD = `<!DOCTYPE html><html><head>
  <title>诡秘之主_爱潜水的乌贼_起点中文网</title>
  <meta property="og:novel:book_name" content="诡秘之主" />
  <meta property="og:novel:author" content="爱潜水的乌贼" />
  <meta property="og:novel:image" content="https://bookcover.yuewen.com/qdbimg/349573/1036370336/180" />
  <meta property="og:novel:update_time" content="2020-05-01 12:00:00" />
</head></html>`;

describe('/share native zero-CORS bridge (window.TouchedNative)', () => {
  it('serves /pwa-share-native.js and degrades cleanly to regular PWA /share without TouchedNative', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { app, cleanup } = createIsolatedApp({ allowLiveFetch: true });
    try {
      const jsRes = await app.request('/pwa-share-native.js');
      expect(jsRes.status).toBe(200);
      expect(jsRes.headers.get('content-type')).toContain('text/javascript');
      expect((await jsRes.text()).length).toBeGreaterThan(200);

      const res = await app.request(`/share?url=${encodeURIComponent(QIDIAN_URL)}`);
      expect(res.status).toBe(200);
      const html = await res.text();
      expect(html).toContain('<script type="module" src="/pwa-share-native.js"></script>');
      expect(html).toContain('name="isNsfw"');
      expect(fetchSpy).not.toHaveBeenCalled();

      const { win, doc, close } = parseShareDom(html, `http://localhost/share?url=${encodeURIComponent(QIDIAN_URL)}`);
      try {
        const activated = await initPwaShareNativeBridge(doc, win as unknown as { TouchedNative?: Partial<TouchedNativeBridge> });
        expect(activated).toBe(false);
        const switcherBtn = doc.querySelector('[data-native-server-switcher]') as HTMLElement;
        expect(switcherBtn.hidden).toBe(true);
        const preview = doc.querySelector('[data-pwa-share-preview]') as HTMLElement;
        expect(preview.hidden).toBe(true);
      } finally {
        close();
      }
    } finally {
      fetchSpy.mockRestore();
      cleanup();
    }
  });

  it('auto-populates Qidian metadata via Promise-based TouchedNative.fetchPageMetadata and saves cleanly with zero server egress', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { app, cleanup } = createIsolatedApp({ allowLiveFetch: true });
    try {
      const res = await app.request(`/share?url=${encodeURIComponent(QIDIAN_URL)}`);
      expect(res.status).toBe(200);
      const html = await res.text();

      const { win, doc, close } = parseShareDom(
        html,
        `http://localhost/share?url=${encodeURIComponent(QIDIAN_URL)}`,
        {
          isNativeShell: true,
          platform: 'android',
          fetchPageMetadata: async (url: string) =>
            JSON.stringify({
              ok: true,
              finalUrl: url,
              title: '诡秘之主_爱潜水的乌贼_起点中文网',
              htmlHead: QIDIAN_HTML_HEAD,
            }),
        },
      );
      try {
        const ok = await initPwaShareNativeBridge(doc, win as unknown as { TouchedNative?: Partial<TouchedNativeBridge> });
        expect(ok).toBe(true);
        expect((doc.querySelector('[data-pwa-share-title-input]') as HTMLInputElement).value).toBe('诡秘之主');
        expect((doc.querySelector('[data-pwa-share-media-select]') as HTMLSelectElement).value).toBe('book');
        expect((doc.querySelector('[data-pwa-share-creator-input]') as HTMLInputElement).value).toBe('爱潜水的乌贼');
        expect((doc.querySelector('[data-pwa-share-year-input]') as HTMLInputElement).value).toBe('2020');
        expect((doc.querySelector('[data-pwa-share-cover-input]') as HTMLInputElement).value).toBe(
          'https://bookcover.yuewen.com/qdbimg/349573/1036370336/180',
        );
        expect((doc.querySelector('[data-pwa-share-nsfw-input]') as HTMLInputElement).checked).toBe(false);

        const preview = doc.querySelector('[data-pwa-share-preview]') as HTMLElement;
        expect(preview.hidden).toBe(false);
        expect(doc.querySelector('[data-pwa-share-platform-badge]')?.textContent).toBe('起点中文网');
        const previewImg = doc.querySelector('[data-pwa-share-preview-img]') as HTMLImageElement;
        expect(previewImg.getAttribute('src')).toBe('https://bookcover.yuewen.com/qdbimg/349573/1036370336/180');
        expect(previewImg.getAttribute('src')).not.toContain('/api/proxy/image');
        expect(previewImg.getAttribute('referrerpolicy')).toBe('no-referrer');

        // Submit pre-filled fields to POST /share
        const postRes = await app.request('/share', {
          method: 'POST',
          headers: { 'content-type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            title: (doc.querySelector('[data-pwa-share-title-input]') as HTMLInputElement).value,
            mediaType: (doc.querySelector('[data-pwa-share-media-select]') as HTMLSelectElement).value,
            sourceUrl: (doc.querySelector('[data-pwa-share-url-input]') as HTMLInputElement).value,
            coverUrl: (doc.querySelector('[data-pwa-share-cover-input]') as HTMLInputElement).value,
            creatorText: (doc.querySelector('[data-pwa-share-creator-input]') as HTMLInputElement).value,
            releaseYear: (doc.querySelector('[data-pwa-share-year-input]') as HTMLInputElement).value,
            rating: '5',
            visibility: 'public',
          }).toString(),
        });
        expect(postRes.status).toBe(303);
        expect(postRes.headers.get('location')).toMatch(/^\/@lin\?tab=library&work=/);
        expect(fetchSpy).not.toHaveBeenCalled();
      } finally {
        close();
      }
    } finally {
      fetchSpy.mockRestore();
      cleanup();
    }
  });

  it('supports Android @JavascriptInterface callback flow (fetchPageHtml -> __tpNativeResolveMetadata) and canonical redirect URLs', async () => {
    const { app, cleanup } = createIsolatedApp();
    try {
      const shortUrl = 'https://b23.tv/abc1234';
      const html = await (await app.request(`/share?url=${encodeURIComponent(shortUrl)}`)).text();
      const { win, doc, close } = parseShareDom(html, `http://localhost/share?url=${encodeURIComponent(shortUrl)}`);
      try {
        const nativeWin = win as unknown as {
          TouchedNative?: Partial<TouchedNativeBridge>;
          __tpNativeResolveMetadata?: (reqId: string, payload: string) => void;
        };
        nativeWin.TouchedNative = {
          isNativeShell: true,
          platform: 'android',
          fetchPageHtml(reqId: string) {
            queueMicrotask(() => {
              nativeWin.__tpNativeResolveMetadata?.(
                reqId,
                JSON.stringify({
                  ok: true,
                  finalUrl: 'https://www.bilibili.com/bangumi/media/md28228367',
                  htmlHead:
                    '<head><title>葬送的芙莉莲_番剧_bilibili_哔哩哔哩</title><meta property="og:title" content="葬送的芙莉莲"><meta property="og:image" content="https://i0.hdslb.com/bfs/bangumi/frieren.jpg"></head>',
                }),
              );
            });
          },
        };

        const ok = await initPwaShareNativeBridge(doc, nativeWin);
        expect(ok).toBe(true);
        expect((doc.querySelector('[data-pwa-share-title-input]') as HTMLInputElement).value).toBe('葬送的芙莉莲');
        expect((doc.querySelector('[data-pwa-share-media-select]') as HTMLSelectElement).value).toBe('anime');
        expect((doc.querySelector('[data-pwa-share-url-input]') as HTMLInputElement).value).toBe(
          'https://www.bilibili.com/bangumi/media/md28228367',
        );
        expect(doc.querySelector('[data-pwa-share-platform-badge]')?.textContent).toBe('哔哩哔哩');
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('auto-flags adult sources as NSFW, blurs preview cover with data-no-proxy="1", and never proxies NSFW covers', async () => {
    const { app, cleanup } = createIsolatedApp();
    try {
      const adultUrl = 'https://www.dlsite.com/maniax/work/=/product_id/RJ01234567.html';
      const html = await (await app.request(`/share?url=${encodeURIComponent(adultUrl)}`)).text();
      expect(html).toContain('name="isNsfw" value="true" checked');

      const { win, doc, close } = parseShareDom(
        html,
        `http://localhost/share?url=${encodeURIComponent(adultUrl)}`,
        {
          isNativeShell: true,
          platform: 'android',
          fetchPageMetadata: async (url: string) =>
            JSON.stringify({
              ok: true,
              finalUrl: url,
              htmlHead:
                '<head><title>深夜的雨声 - DLsite</title><meta property="og:title" content="深夜的雨声"><meta property="og:image" content="https://img.dlsite.jp/modpub/images2/work/doujin/RJ01235000/RJ01234567_img_main.jpg"></head>',
            }),
        },
      );
      try {
        const ok = await initPwaShareNativeBridge(doc, win as unknown as { TouchedNative?: Partial<TouchedNativeBridge> });
        expect(ok).toBe(true);
        expect((doc.querySelector('[data-pwa-share-nsfw-input]') as HTMLInputElement).checked).toBe(true);
        const posterWrap = doc.querySelector('[data-pwa-share-preview-poster-wrap]') as HTMLElement;
        const previewImg = doc.querySelector('[data-pwa-share-preview-img]') as HTMLImageElement;
        expect(posterWrap.classList.contains('is-nsfw-blurred')).toBe(true);
        expect(posterWrap.getAttribute('data-nsfw-cover')).toBe('1');
        expect(previewImg.getAttribute('data-no-proxy')).toBe('1');
        expect(previewImg.getAttribute('data-nsfw-img')).toBe('1');
        expect(previewImg.getAttribute('src')).toBe(
          'https://img.dlsite.jp/modpub/images2/work/doujin/RJ01235000/RJ01234567_img_main.jpg',
        );
        expect(previewImg.getAttribute('src')).not.toContain('/api/proxy/image');
        expect(doc.querySelector('[data-pwa-share-platform-badge]')?.textContent).toBe('DLsite');
        expect((doc.querySelector('[data-pwa-share-nsfw-badge]') as HTMLElement).hidden).toBe(false);

        // Verify POST /share persists isNsfw=true on the created work
        const postRes = await app.request('/share', {
          method: 'POST',
          headers: { accept: 'application/json', 'content-type': 'application/json' },
          body: JSON.stringify({
            title: '深夜的雨声',
            mediaType: 'game',
            sourceUrl: adultUrl,
            coverUrl: 'https://img.dlsite.jp/modpub/images2/work/doujin/RJ01235000/RJ01234567_img_main.jpg',
            isNsfw: true,
            rating: '4',
          }),
        });
        expect(postRes.status).toBe(200);
        const created = await postRes.json();
        expect(created.work.isNsfw).toBe(true);
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('rejects /api/proxy/image cover URLs, handles bridge timeouts gracefully, and preserves user manual edits', async () => {
    expect(safeDirectHttpUrl('/api/proxy/image?url=https://a.test/1.jpg')).toBe('');
    expect(safeDirectHttpUrl('https://touched.page/api/proxy/image?url=https://a.test/1.jpg', true)).toBe('');

    const extracted = await extractNativeShareMetadata(
      'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=12345',
      {
        ok: true,
        title: 'Test VN',
        coverUrl: 'https://touched.page/api/proxy/image?url=https://img.example/a.jpg',
      } satisfies NativePageMetadataPayload,
      { erogamescape: '批评空间' },
    );
    expect(extracted?.isNsfw).toBe(true);
    expect(extracted?.coverUrl).toBe('');
    expect(extracted?.sourceLabel).toBe('批评空间');

    const { app, cleanup } = createIsolatedApp();
    try {
      const html = await (await app.request(`/share?url=${encodeURIComponent(QIDIAN_URL)}`)).text();
      // 1. Timeout fallback
      const timed = parseShareDom(html, `http://localhost/share?url=${encodeURIComponent(QIDIAN_URL)}`, {
        isNativeShell: true,
        fetchPageMetadata: () => new Promise(() => {}),
      });
      try {
        const ok = await initPwaShareNativeBridge(
          timed.doc,
          timed.win as unknown as { TouchedNative?: Partial<TouchedNativeBridge> },
          { timeoutMs: 40 },
        );
        expect(ok).toBe(false);
        const status = timed.doc.querySelector('[data-pwa-share-enrich-status]') as HTMLElement;
        expect(status.hidden).toBe(false);
        expect(status.classList.contains('is-loading')).toBe(false);
        expect(status.textContent).toContain('未能自动读取页面信息');
      } finally {
        timed.close();
      }

      // 2. Respects manual title edit while bridge is in flight
      let resolveFetch!: (val: string) => void;
      const edited = parseShareDom(html, `http://localhost/share?url=${encodeURIComponent(QIDIAN_URL)}`, {
        isNativeShell: true,
        fetchPageMetadata: () => new Promise<string>(resolve => { resolveFetch = resolve; }),
      });
      try {
        const pending = initPwaShareNativeBridge(
          edited.doc,
          edited.win as unknown as { TouchedNative?: Partial<TouchedNativeBridge> },
        );
        const titleInput = edited.doc.querySelector('[data-pwa-share-title-input]') as HTMLInputElement;
        titleInput.value = '我的自定义标题';
        titleInput.dispatchEvent(new edited.win.Event('input', { bubbles: true }));
        resolveFetch(JSON.stringify({ ok: true, finalUrl: QIDIAN_URL, htmlHead: QIDIAN_HTML_HEAD }));
        expect(await pending).toBe(true);
        expect(titleInput.value).toBe('我的自定义标题');
      } finally {
        edited.close();
      }
    } finally {
      cleanup();
    }
  });

  it('syncs theme changes to TouchedNative.setStatusBarTheme and reveals server switcher only in native shell', async () => {
    const { app, cleanup } = createIsolatedApp();
    try {
      const html = await (await app.request('/')).text();
      const setStatusBarTheme = vi.fn();
      const openServerSwitcher = vi.fn();
      const { win, doc, close } = parseShareDom(html, 'http://localhost/', {
        isNativeShell: true,
        setStatusBarTheme,
        openServerSwitcher,
      });
      try {
        expect(setStatusBarTheme).toHaveBeenCalledWith('dark');
        const themeSelect = doc.querySelector('[data-theme-select]') as HTMLSelectElement;
        themeSelect.value = 'light';
        themeSelect.dispatchEvent(new win.Event('change', { bubbles: true }));
        expect(setStatusBarTheme).toHaveBeenCalledWith('light');

        const switcher = doc.querySelector('[data-native-server-switcher]') as HTMLButtonElement;
        expect(switcher.hidden).toBe(false);
        switcher.click();
        expect(openServerSwitcher).toHaveBeenCalledTimes(1);
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });
});
