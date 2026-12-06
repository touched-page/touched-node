import { Window, type HTMLElement as HappyElement, type HTMLInputElement } from 'happy-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { LOCAL_FETCH_MODE_STORAGE_KEY, renderLocalFetchBridgeScript } from '../src/client/local-fetch-bridge.js';
import { createStaticRuntimeConfig } from '../src/client/runtime-config.js';
import { CATALOG_MESSAGES } from '../src/locales/catalog.js';
import { EXTERNAL_NODES_STORAGE_KEY } from '../src/utils/external-nodes.js';

afterEach(() => vi.unstubAllEnvs());

const NEW_LOCALE_KEYS = [
  'catalog.localFetchSectionTitle',
  'catalog.localFetchLabel',
  'catalog.localFetchAuto',
  'catalog.localFetchOnly',
  'catalog.localFetchDesc',
  'catalog.localFetchSavedAuto',
  'catalog.localFetchSavedOnly',
  'catalog.urlExtractLocalOnlyHint',
] as const;

type BridgeTextRes = { status: number; finalUrl: string; contentType: string; body: string };

describe('Wave 45 — Local Fetch Bridge (Tauri & Extension), URL Extract, Keyless Search & Settings', () => {
  it('1. validates 5-locale copy (zero emojis/forbidden words) and CSS rules for settings preference', () => {
    const emojiRe = /\p{Extended_Pictographic}/u;
    for (const loc of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      for (const key of NEW_LOCALE_KEYS) {
        const val = CATALOG_MESSAGES[loc][key];
        expect(val.trim().length).toBeGreaterThan(0);
        expect(emojiRe.test(val)).toBe(false);
        expect(val).not.toContain('书房');
        expect(val).not.toContain('書房');
      }
    }
    expect(GLOBAL_STUDY_CSS).toContain('[data-settings-local-fetch-section][hidden]');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-settings-shell .tp-local-fetch-segmented');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-settings-shell .tp-nsfw-segmented.tp-local-fetch-segmented');
  });

  it('2. manages bridge detection, mode storage, URL/body/timeout/abort guards, and trusted postMessage origin checks', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
    const settingsHtml = await (await app.request('/settings?hl=zh-CN')).text();

    // (a) Ordinary browser: no bridge -> section hidden, mode defaults to auto, setLocalFetchMode persists
    const win1 = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      win1.document.write(settingsHtml);
      await new Promise(r => setTimeout(r, 60));
      const bridge1 = (win1 as unknown as { __tpLocalFetchBridge: Record<string, (...a: unknown[]) => unknown> }).__tpLocalFetchBridge;
      expect(bridge1.hasLocalFetchBridge()).toBe(false);
      expect(bridge1.getLocalFetchMode()).toBe('auto');
      expect((win1.document.querySelector('[data-settings-local-fetch-section]') as unknown as HappyElement).hidden).toBe(true);

      win1.localStorage.setItem(LOCAL_FETCH_MODE_STORAGE_KEY, 'unexpected');
      expect(bridge1.getLocalFetchMode()).toBe('auto');
      bridge1.setLocalFetchMode('local_only');
      expect(win1.localStorage.getItem(LOCAL_FETCH_MODE_STORAGE_KEY)).toBe('local_only');
      expect(bridge1.getLocalFetchMode()).toBe('local_only');
      bridge1.setLocalFetchMode('auto');
      expect(win1.localStorage.getItem(LOCAL_FETCH_MODE_STORAGE_KEY)).toBe('auto');
    } finally {
      await win1.happyDOM.close();
    }

    // (b) Tauri bridge: validates HTTPS URL, AbortSignal, TimeoutError, response limits, and priority over Ext mock
    const win2 = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      const tauriCalls: Array<{ url: string; opts: unknown }> = [];
      let extMockCalled = false;
      (win2 as unknown as Record<string, unknown>).__TOUCHED_TAURI_BRIDGE__ = {
        fetchPublicText: async (url: string, opts: unknown): Promise<BridgeTextRes> => {
          tauriCalls.push({ url, opts });
          if (url.includes('/slow')) return new Promise(() => {});
          if (url.includes('/oversized')) {
            return { status: 200, finalUrl: url, contentType: 'text/plain', body: 'x'.repeat(2 * 1024 * 1024 + 1) };
          }
          if (url.includes('/bad-status')) {
            return { status: 99, finalUrl: url, contentType: 'text/plain', body: 'bad' };
          }
          return { status: 200, finalUrl: url, contentType: 'text/html', body: '<h1>OK</h1>' };
        },
      };
      (win2 as unknown as Record<string, unknown>).__TOUCHED_EXTENSION_BRIDGE__ = {
        fetchPublicText: async () => { extMockCalled = true; return { status: 200, finalUrl: 'https://x.test', contentType: 'text/plain', body: '' }; },
      };
      win2.document.write(settingsHtml);
      await new Promise(r => setTimeout(r, 25));
      const bridge2 = (win2 as unknown as { __tpLocalFetchBridge: {
        hasLocalFetchBridge: () => boolean;
        fetchPublicTextViaBridge: (u: string, o?: Record<string, unknown>) => Promise<BridgeTextRes>;
      } }).__tpLocalFetchBridge;
      expect(bridge2.hasLocalFetchBridge()).toBe(true);
      expect((win2.document.querySelector('[data-settings-local-fetch-section]') as unknown as HappyElement).hidden).toBe(false);

      const okRes = await bridge2.fetchPublicTextViaBridge('https://book.douban.com/subject/1007305/', { accept: 'text/html', userAgentProfile: 'browser', timeoutMs: 200 });
      expect(okRes.status).toBe(200);
      expect(tauriCalls[0].opts).toMatchObject({ accept: 'text/html', userAgentProfile: 'browser', timeoutMs: 1000 });
      expect(extMockCalled).toBe(false);

      for (const badUrl of ['http://insecure.example/a', 'https://user:pass@example.com/', 'https://example.com/with space', 'javascript:alert(1)', '']) {
        await expect(bridge2.fetchPublicTextViaBridge(badUrl)).rejects.toThrow();
      }
      const ac = new win2.AbortController();
      ac.abort();
      await expect(bridge2.fetchPublicTextViaBridge('https://example.com/', { signal: ac.signal })).rejects.toMatchObject({ name: 'AbortError' });
      await expect(bridge2.fetchPublicTextViaBridge('https://example.com/slow', { timeoutMs: 1000 })).rejects.toMatchObject({ name: 'TimeoutError' });
      await expect(bridge2.fetchPublicTextViaBridge('https://example.com/oversized')).rejects.toThrow();
      await expect(bridge2.fetchPublicTextViaBridge('https://example.com/bad-status')).rejects.toThrow();
    } finally {
      await win2.happyDOM.close();
    }

    // (c) Extension postMessage bridge: rejects spoofed origins & spoofed pong IDs, wakes on valid ping/pong
    const win3 = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      let pingId = '';
      win3.addEventListener('message', (ev: unknown) => {
        const msg = (ev as { data?: Record<string, unknown> }).data;
        if (!msg || msg.source !== 'touched-page') return;
        if (msg.type === 'touched:bridge-ping') {
          pingId = String(msg.requestId || '');
          // Spoofed requestId, evil origin, and null-source MessageEvent MUST be ignored
          win3.postMessage({ source: 'touched-extension', type: 'touched:bridge-pong', requestId: 'spoofed-id' }, 'https://touched.page');
          win3.dispatchEvent(new win3.MessageEvent('message', {
            data: { source: 'touched-extension', type: 'touched:bridge-ready' },
            origin: 'https://evil.example',
          }));
          win3.dispatchEvent(new win3.MessageEvent('message', {
            data: { source: 'touched-extension', type: 'touched:bridge-ready' },
            origin: 'https://touched.page',
          }));
        } else if (msg.type === 'touched:fetch-text') {
          win3.postMessage({
            source: 'touched-extension', type: 'touched:fetch-text-result', requestId: msg.requestId,
            ok: true, status: 200, finalUrl: msg.url, contentType: 'application/json', body: '{"via":"ext-pm"}',
          }, 'https://touched.page');
        }
      });
      win3.document.write(settingsHtml);
      await new Promise(r => setTimeout(r, 60));
      const bridge3 = (win3 as unknown as { __tpLocalFetchBridge: {
        hasLocalFetchBridge: () => boolean;
        fetchPublicTextViaBridge: (u: string) => Promise<BridgeTextRes>;
      } }).__tpLocalFetchBridge;
      expect(pingId).toBeTruthy();
      expect(bridge3.hasLocalFetchBridge()).toBe(false);

      // Now reply with correlated pingId -> bridge turns ready and unhides settings section
      win3.postMessage({ source: 'touched-extension', type: 'touched:bridge-pong', requestId: pingId }, 'https://touched.page');
      await new Promise(r => setTimeout(r, 20));
      expect(bridge3.hasLocalFetchBridge()).toBe(true);
      expect((win3.document.querySelector('[data-settings-local-fetch-section]') as unknown as HappyElement).hidden).toBe(false);
      const pmRes = await bridge3.fetchPublicTextViaBridge('https://api.example.com/data.json');
      expect(JSON.parse(pmRes.body)).toEqual({ via: 'ext-pm' });
    } finally {
      await win3.happyDOM.close();
    }

    // Loopback preview (http://127.0.0.1:<port>) allows bridges even when !happyDOM & STATIC_BUNDLE; third-party/subdomain origins strictly rejected
    const prodCode = renderLocalFetchBridgeScript(createStaticRuntimeConfig());
    expect(prodCode).toContain('LOCAL_FETCH_STATIC_BUNDLE = true');
    expect(prodCode).toContain("LOCAL_FETCH_PROD_ORIGIN = 'https://touched.page'");
    expect(prodCode).toContain('isLoopbackLocalFetchOrigin');
    const evalStaticOrigin = (originUrl: string, onlyExtMock = false) => {
      const fakeDoc = { defaultView: null as unknown, querySelectorAll: () => [], addEventListener: () => {} };
      const fakeWin: Record<string, unknown> = {
        localStorage: { getItem: () => null, setItem: () => {} },
        addEventListener: () => {},
        postMessage: () => {},
        __TOUCHED_EXTENSION_BRIDGE__: { fetchPublicText: async () => ({ status: 200, finalUrl: originUrl, contentType: 'text/plain', body: 'ok' }) },
        ...(onlyExtMock ? {} : {
          __TOUCHED_TAURI_BRIDGE__: { fetchPublicText: async () => ({ status: 200, finalUrl: originUrl, contentType: 'text/plain', body: 'ok' }) },
        }),
      };
      fakeDoc.defaultView = fakeWin;
      new Function('window', 'document', 'location', 'TP_CFG', prodCode)(
        fakeWin, fakeDoc, { origin: originUrl, href: originUrl + '/settings' }, { i18nStrings: { catalog: {} } },
      );
      return fakeWin.__tpLocalFetchBridge as { hasLocalFetchBridge: () => boolean };
    };
    expect(evalStaticOrigin('http://127.0.0.1:4199', true).hasLocalFetchBridge()).toBe(true);
    expect(evalStaticOrigin('https://touched.page', true).hasLocalFetchBridge()).toBe(false);
    expect(evalStaticOrigin('https://touched.page', false).hasLocalFetchBridge()).toBe(true);
    expect(evalStaticOrigin('https://dev.touched.page', true).hasLocalFetchBridge()).toBe(false);
    expect(evalStaticOrigin('https://dev.touched.page', false).hasLocalFetchBridge()).toBe(true);
    for (const untrusted of ['https://evil.example', 'https://staging.touched.page', 'https://evil.touched.page', 'http://dev.touched.page', 'https://dev.touched.page:8443']) {
      expect(evalStaticOrigin(untrusted, false).hasLocalFetchBridge()).toBe(false);
      const uWin = new Window({ url: untrusted + '/settings?hl=zh-CN' });
      try {
        (uWin as unknown as Record<string, unknown>).__TOUCHED_TAURI_BRIDGE__ = { fetchPublicText: async () => ({ status: 200, finalUrl: untrusted, contentType: 'text/plain', body: '' }) };
        (uWin as unknown as Record<string, unknown>).__TOUCHED_EXTENSION_BRIDGE__ = { fetchPublicText: async () => ({ status: 200, finalUrl: untrusted, contentType: 'text/plain', body: '' }) };
        uWin.document.write(settingsHtml);
        uWin.postMessage({ source: 'touched-extension', type: 'touched:bridge-ready' }, untrusted);
        await new Promise(r => setTimeout(r, 25));
        const uBridge = (uWin as unknown as { __tpLocalFetchBridge: { hasLocalFetchBridge: () => boolean } }).__tpLocalFetchBridge;
        expect(uBridge.hasLocalFetchBridge()).toBe(false);
      } finally {
        await uWin.happyDOM.close();
      }
    }
  });

  it('3. extracts Douban, Qidian, ErogameScape, and Podcast RSS locally with 0 edge calls, falling back only in auto mode', async () => {
    vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
    vi.stubEnv('CATALOG_EDGE_HMAC_SECRET', 'wave45-extract-secret');
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
    const html = await (await app.request('/works/search?hl=zh-CN', { headers: { accept: 'text/html' } })).text();

    const win = new Window({ url: 'https://touched.page/works/search?hl=zh-CN' });
    try {
      const bridgeRequests: Array<{ url: string; opts: Record<string, unknown> }> = [];
      const edgeCalls: string[] = [];
      let simulateTimeout = false;

      (win as unknown as Record<string, unknown>).__TOUCHED_TAURI_BRIDGE__ = {
        fetchPublicText: async (url: string, opts: Record<string, unknown>): Promise<BridgeTextRes> => {
          bridgeRequests.push({ url, opts });
          if (simulateTimeout) {
            const err = new Error('Timeout');
            err.name = 'TimeoutError';
            throw err;
          }
          if (url === 'https://book.douban.com/subject/1007305/') {
            return {
              status: 200, finalUrl: url, contentType: 'text/html; charset=utf-8',
              body: `<html><head><title>红楼梦 (豆瓣)</title><meta property="og:type" content="book" /></head><body><span property="v:itemreviewed">红楼梦</span><div id="mainpic"><img src="https://img2.doubanio.com/view/subject/s/public/s1070959.jpg" /></div><span>作者: 曹雪芹</span><span>出版年: 1996</span></body></html>`,
            };
          }
          if (url === 'https://m.qidian.com/book/1036370336/') {
            return {
              status: 200, finalUrl: url, contentType: 'text/html; charset=utf-8',
              body: `<html><head><title>诡秘之主_起点中文网</title><meta property="og:novel:book_name" content="诡秘之主" /><meta property="og:novel:author" content="爱潜水的乌贼" /><meta property="og:novel:image" content="https://bookcover.yuewen.com/qdbimg/180" /></head><body><h1>诡秘之主</h1></body></html>`,
            };
          }
          if (url.startsWith('https://erogamescape.dyndns.org/')) {
            return {
              status: 200, finalUrl: url, contentType: 'text/html; charset=utf-8',
              body: `<html><head><title>すばらしき日々 - ErogameScape</title></head><body><div id="game_title">素晴らしき日々</div><table><tr id="brand"><td><a>ケロQ</a></td></tr><tr id="sellday"><td>2010-03-26</td></tr></table><div id="main_image"><img src="https://pics.dmm.co.jp/mono/game/pc/keroq001.jpg" /></div></body></html>`,
            };
          }
          if (url === 'https://feeds.example.com/pod.xml') {
            return {
              status: 200, finalUrl: url, contentType: 'application/rss+xml',
              body: `<?xml version="1.0"?><rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"><channel><title>Late Night Radio</title><itunes:author>Host Lin</itunes:author><itunes:image href="https://cdn.example.com/pod.jpg" /><itunes:explicit>no</itunes:explicit><pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate></channel></rss>`,
            };
          }
          return { status: 403, finalUrl: url, contentType: 'text/html', body: '<title>Just a moment...</title><script src="https://challenges.cloudflare.com/turnstile/v0/api.js"></script>' };
        },
      };

      win.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        const target = new URL(url, 'https://touched.page');
        if (target.hostname === 'edge.example') {
          edgeCalls.push(target.pathname);
          return Response.json({
            ok: true, status: 'ok',
            source: { namespace: 'web', externalId: 'fb-1', url: 'https://blocked.example/p', verified: false },
            candidate: { namespace: 'web', externalId: 'fb-1', canonicalUrl: 'https://blocked.example/p', title: 'Edge Fallback Title', mediaType: 'book', isNsfw: false },
          });
        }
        if (target.pathname === '/works/catalog-overlay') return Response.json({ overlay: {} });
        return Response.json({ works: [] });
      }) as unknown as typeof win.fetch;

      win.document.write(html);
      const doc = win.document;
      const input = doc.querySelector<HTMLInputElement>('[data-ws-search-input]')!;
      const pasteUrl = (u: string) => {
        input.value = u;
        input.dispatchEvent(new win.Event('paste', { bubbles: true }));
      };

      // 1. Douban -> 0 edge calls, upgrades /s/public/ -> /l/public/
      pasteUrl('https://book.douban.com/subject/1007305/');
      await vi.waitFor(() => expect(doc.querySelector('[data-catalog-namespace="douban"]')?.textContent).toContain('红楼梦'));
      expect(doc.querySelector('[data-catalog-namespace="douban"]')?.textContent).toContain('曹雪芹');
      const doubanImgSrc = doc.querySelector('[data-catalog-namespace="douban"] img')?.getAttribute('src') || '';
      expect(decodeURIComponent(doubanImgSrc)).toContain('/view/subject/l/public/s1070959.jpg');

      // 2. Qidian -> fetches m.qidian.com with mobile UA profile -> 0 edge calls
      pasteUrl('https://book.qidian.com/info/1036370336/');
      await vi.waitFor(() => expect(doc.querySelector('[data-catalog-namespace="qidian"]')?.textContent).toContain('诡秘之主'));
      expect(bridgeRequests.some(r => r.url === 'https://m.qidian.com/book/1036370336/' && r.opts.userAgentProfile === 'mobile')).toBe(true);

      // 3. ErogameScape -> isNsfw: true, no proxy URL, 0 edge calls
      pasteUrl('https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=12345');
      await vi.waitFor(() => expect(doc.querySelector('[data-catalog-namespace="erogamescape"]')?.textContent).toContain('素晴らしき日々'));
      const egsImg = doc.querySelector('[data-catalog-namespace="erogamescape"] img');
      expect(egsImg?.getAttribute('data-no-proxy')).toBe('1');
      expect(egsImg?.getAttribute('src')).toBe('https://pics.dmm.co.jp/mono/game/pc/keroq001.jpg');

      // 4. Podcast RSS -> namespace: 'podcast_rss', Personal link tag, 0 edge calls
      pasteUrl('https://feeds.example.com/pod.xml');
      await vi.waitFor(() => expect(doc.querySelector('[data-catalog-namespace="podcast_rss"]')?.textContent).toContain('Late Night Radio'));
      expect(doc.querySelector('[data-catalog-namespace="podcast_rss"] .tp-catalog-personal-tag')).not.toBeNull();
      expect(edgeCalls).toHaveLength(0);

      // 5. Local timeout in 'auto' mode falls back seamlessly to catalog-edge
      simulateTimeout = true;
      pasteUrl('https://blocked.example/p');
      await vi.waitFor(() => expect(doc.querySelector('[data-ws-external-results]')?.textContent).toContain('Edge Fallback Title'));
      expect(edgeCalls).toEqual(['/v1/extract']);

      // 6. Local timeout in 'local_only' mode NEVER calls catalog-edge and shows calm hint + manual button
      (win as unknown as { __tpLocalFetchBridge: { setLocalFetchMode: (m: string) => void } }).__tpLocalFetchBridge.setLocalFetchMode('local_only');
      pasteUrl('https://blocked.example/p2');
      await vi.waitFor(() => expect(doc.querySelector('[data-ws-extract-notice]')?.textContent).toContain('仅本机直连'));
      expect(doc.querySelector('[data-ws-switch-create-url="https://blocked.example/p2"]')).not.toBeNull();
      expect(edgeCalls).toEqual(['/v1/extract']);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('4. executes keyless search locally via bridge (Steam/GOG/Xbox/OpenLibrary) with fallback in auto and 0 edge calls in local_only', async () => {
    vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
    vi.stubEnv('CATALOG_EDGE_HMAC_SECRET', 'wave45-search-secret');
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
    const html = await (await app.request('/works/search?hl=en', { headers: { accept: 'text/html' } })).text();

    const win = new Window({ url: 'https://touched.page/works/search?hl=en' });
    try {
      const bridgeUrls: string[] = [];
      const edgeRequests: string[] = [];
      let failLocalSteam = false;

      (win as unknown as Record<string, unknown>).__TOUCHED_TAURI_BRIDGE__ = {
        fetchPublicText: async (url: string): Promise<BridgeTextRes> => {
          bridgeUrls.push(url);
          if (url.startsWith('https://store.steampowered.com/api/storesearch/')) {
            if (failLocalSteam) { const e = new Error('Timeout'); e.name = 'TimeoutError'; throw e; }
            return { status: 200, finalUrl: url, contentType: 'application/json', body: JSON.stringify({ items: [{ id: 367520, name: 'Hollow Knight', tiny_image: 'https://shared.akamai.steamstatic.com/hk.jpg' }] }) };
          }
          if (url.startsWith('https://catalog.gog.com/v1/catalog')) {
            return { status: 200, finalUrl: url, contentType: 'application/json', body: JSON.stringify({ products: [{ slug: 'hollow_knight', title: 'Hollow Knight', developers: ['Team Cherry'], releaseDate: '2017-02-24' }] }) };
          }
          if (url.startsWith('https://displaycatalog.mp.microsoft.com/')) {
            return { status: 200, finalUrl: url, contentType: 'application/json', body: JSON.stringify({ Products: [{ ProductKind: 'Game', ProductId: '9MW9469V91LM', LocalizedProperties: [{ ProductTitle: 'Hollow Knight: Voidheart Edition', DeveloperName: 'Team Cherry' }] }] }) };
          }
          if (url.startsWith('https://apps.microsoft.com/')) {
            return { status: 200, finalUrl: url, contentType: 'application/json', body: JSON.stringify({ productsList: [] }) };
          }
          if (url.startsWith('https://openlibrary.org/search.json')) {
            return { status: 200, finalUrl: url, contentType: 'application/json', body: JSON.stringify({ docs: [{ key: '/works/OL99W', title: 'Hollow Knight Lore', author_name: ['Author'], first_publish_year: 2018 }] }) };
          }
          if (url.startsWith('https://api.jikan.moe/v4/')) {
            if (failLocalSteam) { const e = new Error('Timeout'); e.name = 'TimeoutError'; throw e; }
            return { status: 200, finalUrl: url, contentType: 'application/json', body: JSON.stringify({ data: [{ mal_id: 52991, title: 'Hollow Knight Anime', rating: 'PG-13', images: { jpg: { image_url: 'https://cdn.myanimelist.net/hk.jpg' } } }] }) };
          }
          return { status: 200, finalUrl: url, contentType: 'application/json', body: '{}' };
        },
      };

      win.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        const target = new URL(url, 'https://touched.page');
        if (target.hostname === 'edge.example') {
          edgeRequests.push(target.pathname + target.search);
          if (target.pathname === '/v1/steam/search') {
            return Response.json({
              candidates: [{ namespace: 'steam', externalId: '1030300', title: 'Hollow Knight: Silksong', mediaType: 'game', canonicalUrl: 'https://store.steampowered.com/app/1030300/', isNsfw: false }],
              degradedProviders: [],
            });
          }
          if (target.pathname === '/v1/keyless/search' && (target.searchParams.get('providers') || '').split(',').includes('mal')) {
            return Response.json({
              candidates: [{ namespace: 'mal', externalId: 'anime/999', title: 'Silksong Edge MAL', mediaType: 'film', subtype: 'anime', canonicalUrl: 'https://myanimelist.net/anime/999', isNsfw: false }],
              degradedProviders: [],
            });
          }
          return Response.json({ candidates: [], degradedProviders: [] });
        }
        if (target.pathname === '/works/catalog-overlay') return Response.json({ overlay: {} });
        if (target.pathname === '/works/search') return Response.json({ works: [] });
        if (target.hostname === 'api.bgm.tv') return Response.json({ data: [] });
        if (target.hostname === 'www.googleapis.com') return Response.json({ totalItems: 0 });
        if (target.hostname === 'graphql.anilist.co') return Response.json({ data: { Page: { media: [] } } });
        if (target.hostname === 'neodb.social') return Response.json({ data: [] });
        return Response.json({ results: [] });
      }) as unknown as typeof win.fetch;

      win.document.write(html);
      const doc = win.document;
      const input = doc.querySelector<HTMLInputElement>('[data-ws-search-input]')!;
      const form = doc.querySelector('[data-works-search-form]')!;

      // (a) Auto mode: Steam/GOG/Xbox/OpenLibrary/MAL succeed locally with 0 edge calls to those providers
      input.value = 'Hollow Knight';
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      await vi.waitFor(() => {
        expect(doc.querySelector('[data-catalog-namespace="steam"]')).not.toBeNull();
        expect(doc.querySelector('[data-catalog-namespace="gog"]')).not.toBeNull();
        expect(doc.querySelector('[data-catalog-namespace="xbox"]')).not.toBeNull();
        expect(doc.querySelector('[data-catalog-namespace="openlibrary"]')).not.toBeNull();
        expect(doc.querySelector('[data-catalog-namespace="mal"]')).not.toBeNull();
      }, { timeout: 5000 });
      expect(bridgeUrls.some(u => u.includes('store.steampowered.com'))).toBe(true);
      expect(bridgeUrls.some(u => u.includes('api.jikan.moe/v4/'))).toBe(true);
      expect(edgeRequests.some(u => u.startsWith('/v1/steam/') || u.startsWith('/v1/xbox/'))).toBe(false);
      expect(edgeRequests.some(u => u.includes('gog') || u.includes('openlibrary') || u.includes('mal'))).toBe(false);

      // (b) Auto mode timeout on Steam & MAL falls back to /v1/steam/search & /v1/keyless/search?providers=mal
      failLocalSteam = true;
      edgeRequests.length = 0;
      input.value = 'Silksong';
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      await vi.waitFor(() => {
        expect(doc.querySelector('[data-catalog-namespace="steam"]')?.textContent).toContain('Silksong');
        expect(doc.querySelector('[data-catalog-namespace="mal"]')?.textContent).toContain('Silksong Edge MAL');
      }, { timeout: 5000 });
      expect(edgeRequests.some(u => u.startsWith('/v1/steam/search'))).toBe(true);
      expect(edgeRequests.some(u => u.startsWith('/v1/keyless/search') && u.includes('providers=mal'))).toBe(true);

      // (c) Local-only mode: CJK query 空洞骑士 runs Steam/Xbox/OpenLibrary locally, NEVER calls catalog-edge even on timeout
      (win as unknown as { __tpLocalFetchBridge: { setLocalFetchMode: (m: string) => void } }).__tpLocalFetchBridge.setLocalFetchMode('local_only');
      edgeRequests.length = 0;
      bridgeUrls.length = 0;
      input.value = '空洞骑士';
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      await vi.waitFor(() => expect(doc.querySelector('[data-catalog-namespace="xbox"]')).not.toBeNull(), { timeout: 5000 });
      expect(bridgeUrls.some(u => u.includes('store.steampowered.com'))).toBe(true);
      expect(bridgeUrls.some(u => u.includes('openlibrary.org'))).toBe(true);
      expect(bridgeUrls.some(u => u.includes('api.jikan.moe/v4/'))).toBe(true);
      expect(edgeRequests).toHaveLength(0);
    } finally {
      await win.happyDOM.close();
    }
  }, 15_000);

  it('5. transparently falls back tpExternalNodes.fetchNode via bridge on CORS failure and persists /settings choice + Toast', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
    const settingsHtml = await (await app.request('/settings?hl=zh-CN')).text();
    const nodePayload = {
      protocol: 'touched.page/v1',
      profile: { handle: 'haruka', displayName: '遥' },
      reviews: [{ id: 'r1', rating: 5, note: '好作品', updatedAt: '2026-12-01', work: { title: '银河铁道之夜', category: 'book', sources: [] } }],
      posts: [],
    };

    const win = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      (win as unknown as Record<string, unknown>).__TOUCHED_TAURI_BRIDGE__ = {
        fetchPublicText: async (url: string): Promise<BridgeTextRes> => ({
          status: 200, finalUrl: url, contentType: 'application/json', body: JSON.stringify(nodePayload),
        }),
      };
      win.fetch = vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).includes('/non-cors-ok-false/')) {
          return new Response('forbidden', { status: 403 });
        }
        throw new TypeError('CORS blocked');
      }) as unknown as typeof win.fetch;
      win.document.write(settingsHtml);
      await new Promise(r => setTimeout(r, 30));

      // Cross-node touched.json CORS failure AND !res.ok fall back seamlessly to local bridge
      const extNodes = (win as unknown as { __tpExternalNodes: { fetchNode: (u: string, o?: { force?: boolean }) => Promise<{ ok: boolean; viaBridge?: boolean; payload?: { profile: { handle: string } } }> } }).__tpExternalNodes;
      const nodeRes = await extNodes.fetchNode('https://haruka.example/@haruka/touched.json');
      expect(nodeRes.ok).toBe(true);
      expect(nodeRes.viaBridge).toBe(true);
      expect(nodeRes.payload?.profile.handle).toBe('haruka');
      const nodeRes403 = await extNodes.fetchNode('https://haruka.example/non-cors-ok-false/touched.json', { force: true });
      expect(nodeRes403.ok).toBe(true);
      expect(nodeRes403.viaBridge).toBe(true);
      expect(win.localStorage.getItem(EXTERNAL_NODES_STORAGE_KEY)).toBeNull();

      // Settings segmented control updates localStorage + DOM state + unified Toast
      const sec = win.document.querySelector('[data-settings-local-fetch-section]') as unknown as HappyElement;
      const group = win.document.querySelector('[data-settings-local-fetch-group]') as unknown as HappyElement;
      const autoBtn = win.document.querySelector('[data-settings-local-fetch-mode="auto"]') as unknown as HappyElement;
      const onlyBtn = win.document.querySelector('[data-settings-local-fetch-mode="local_only"]') as unknown as HappyElement;
      expect(sec.hidden).toBe(false);
      expect(autoBtn.getAttribute('aria-checked')).toBe('true');

      onlyBtn.click();
      await new Promise(r => setTimeout(r, 20));
      expect(win.localStorage.getItem(LOCAL_FETCH_MODE_STORAGE_KEY)).toBe('local_only');
      expect(group.getAttribute('data-current-mode')).toBe('local_only');
      expect(onlyBtn.getAttribute('aria-checked')).toBe('true');
      expect(onlyBtn.classList.contains('is-active')).toBe(true);
      expect(autoBtn.getAttribute('aria-checked')).toBe('false');
      expect(win.document.getElementById('tp-global-toast')?.textContent).toContain('仅本机直连');
    } finally {
      await win.happyDOM.close();
    }
  });
});
