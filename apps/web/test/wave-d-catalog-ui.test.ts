import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement, type HTMLInputElement as HappyInput } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS, type CreateWebAppOptions } from '../src/index.js';
import { CATALOG_MESSAGES } from '../src/locales/catalog.js';

function createIsolatedApp(opts: Partial<CreateWebAppOptions> = {}) {
  const dir = mkdtempSync('/tmp/opencode/wave-d-catalog-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: 'lin',
    enableDemoAuth: true,
    allowLiveFetch: false,
    ...opts,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

const jsonPost = (body: Record<string, unknown>) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
  body: JSON.stringify(body),
});

describe('Wave D — In-App Federated Catalog UI (Full-Page Add Work Studio /works/search)', () => {
  it('renders media pills, explicit external search button, shimmer skeleton, and manual create panel across all 5 locales with zero emojis and zero forbidden terms', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    const emojiRe = /\p{Extended_Pictographic}/u;
    const locales = ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const;
    try {
      const libHtml = await (await app.request('/@lin?tab=library')).text();
      const libParsed = parseDoc(libHtml, 'http://localhost/@lin?tab=library');
      try {
        expect(libParsed.doc.getElementById('pn-add-work-dialog')).toBeNull();
        expect(libParsed.doc.querySelector('.pn-sidebar-toprow [data-add-work-link]')?.getAttribute('href')).toBe('/works/search?from=library');
      } finally {
        libParsed.close();
      }

      for (const loc of locales) {
        const res = await app.request(`/works/search?from=library&hl=${loc}`, { headers: { accept: 'text/html' } });
        expect(res.status).toBe(200);
        const html = await res.text();
        const { doc, close } = parseDoc(html, `http://localhost/works/search?from=library&hl=${loc}`);
        try {
          const studio = doc.querySelector('[data-works-search-page]');
          expect(studio).not.toBeNull();
          const studioTabs = Array.from(doc.querySelectorAll('.header-space-tabs [data-ws-studio-tab]'));
          expect(studioTabs.map(t => t.getAttribute('data-ws-studio-tab'))).toEqual(['search', 'create']);
          expect(studioTabs.map(t => t.textContent?.trim())).toEqual([
            CATALOG_MESSAGES[loc]['catalog.tabSearch'],
            CATALOG_MESSAGES[loc]['catalog.tabCreate'],
          ]);

          const pills = Array.from(studio?.querySelectorAll('[data-ws-media-pill]') ?? []);
          expect(pills.map(p => p.getAttribute('data-ws-media-pill'))).toEqual(['all', 'game', 'film', 'book', 'audio']);
          const expectedLabels = [
            CATALOG_MESSAGES[loc]['catalog.mediaAll'], CATALOG_MESSAGES[loc]['catalog.mediaGame'],
            CATALOG_MESSAGES[loc]['catalog.mediaFilm'], CATALOG_MESSAGES[loc]['catalog.mediaBook'], CATALOG_MESSAGES[loc]['catalog.mediaAudio'],
          ];
          expect(pills.map(p => p.textContent?.trim())).toEqual(expectedLabels);

          const extBtn = studio?.querySelector('[data-ws-external-btn]');
          expect(extBtn).not.toBeNull();
          expect(extBtn?.textContent).toContain(CATALOG_MESSAGES[loc]['catalog.searchExternalBtn']);
          expect(extBtn?.querySelector('svg')).not.toBeNull();

          const extSec = studio?.querySelector('[data-ws-external-section]') as HappyElement | null;
          expect(extSec).not.toBeNull();
          expect(extSec?.hidden).toBe(true);
          expect(extSec?.textContent).toContain(CATALOG_MESSAGES[loc]['catalog.externalSectionTitle']);
          expect(studio?.querySelectorAll('[data-ws-external-loading] .tp-catalog-skel-row').length).toBe(3);

          const createPanel = studio?.querySelector('[data-ws-panel="create"]') as HappyElement | null;
          expect(createPanel).not.toBeNull();
          expect(createPanel?.hidden).toBe(true);
          expect(createPanel?.querySelector('[data-add-work-create-form]')).not.toBeNull();
          expect(createPanel?.querySelector('select[name="mediaType"][data-tp-select]')).not.toBeNull();
          expect(createPanel?.querySelector('select[name="rating"][data-tp-select]')).not.toBeNull();

          const studioText = studio?.textContent || '';
          expect(emojiRe.test(studioText)).toBe(false);
          expect(studioText).not.toContain('书房');
          expect(studioText).not.toContain('書房');
        } finally {
          close();
        }
      }

      for (const loc of locales) {
        for (const value of Object.values(CATALOG_MESSAGES[loc])) {
          expect(value.trim().length).toBeGreaterThan(0);
          expect(emojiRe.test(value)).toBe(false);
          expect(value).not.toContain('书房');
        }
      }
    } finally {
      cleanup();
    }
  });

  it('negotiates /works/search cleanly between backward-compatible JSON and full SSR HTML with media filtering', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      // Backward compatible JSON without Accept header
      const jsonDefault = await app.request('/works/search?q=%E6%9E%81%E4%B9%90');
      expect(jsonDefault.status).toBe(200);
      expect(jsonDefault.headers.get('content-type')).toContain('application/json');
      const data = (await jsonDefault.json()) as { works: Array<{ id: string; category: string; inLibrary: boolean; sources: unknown[] }> };
      expect(data.works.some(w => w.id === 'disco-elysium' && w.inLibrary)).toBe(true);
      expect(Array.isArray(data.works[0]?.sources)).toBe(true);

      // Media filter (game vs book)
      const booksOnly = (await (await app.request('/works/search?q=%E6%9E%81%E4%B9%90&media=book')).json()) as { works: Array<{ id: string }> };
      expect(booksOnly.works.some(w => w.id === 'disco-elysium')).toBe(false);

      // Explicit format=json wins even with Accept: text/html
      const forcedJson = await app.request('/works/search?format=json&q=%E6%9E%81%E4%B9%90', {
        headers: { accept: 'text/html,application/xhtml+xml' },
      });
      expect(forcedJson.status).toBe(200);
      expect(forcedJson.headers.get('content-type')).toContain('application/json');

      // Browser Accept: text/html renders full SSR page
      const htmlRes = await app.request('/works/search?q=%E6%9E%81%E4%B9%90&media=game', {
        headers: { accept: 'text/html,application/xhtml+xml' },
      });
      expect(htmlRes.status).toBe(200);
      expect(htmlRes.headers.get('content-type')).toContain('text/html');
      const html = await htmlRes.text();
      const { doc, close } = parseDoc(html, 'http://localhost/works/search?q=%E6%9E%81%E4%B9%90&media=game');
      try {
        expect(doc.querySelector('[data-works-search-page]')?.getAttribute('data-ws-signed-in')).toBe('true');
        expect(doc.querySelector('[data-ws-external-btn]')?.textContent).toContain('搜外部目录');
        expect(doc.querySelector('[data-ws-media-pill="game"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(doc.querySelector('[data-ws-work-id="disco-elysium"]')).not.toBeNull();
        expect(doc.querySelector('[data-ws-external-section]')).not.toBeNull();
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('keeps guests strictly local on /works/search (0 NSFW, 0 external button) and returns 401 on catalog APIs', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: null });
    try {
      app.store.state.works['nsfw-sample'] = {
        id: 'nsfw-sample', primaryTitle: 'Secret Adult VN', titlesI18n: { en: ['Secret Adult VN'] },
        category: 'game', subtype: 'vn', releaseYear: 2024, creatorText: 'Studio X',
        coverUrl: 'https://cdn.example/nsfw.jpg', isNsfw: true, ratingAverage: '', ratingCount: 1,
        sourceRefs: [{ id: 'sr-nsfw', workId: 'nsfw-sample', namespace: 'vndb', label: 'VNDB', externalId: 'v999', canonicalUrl: 'https://vndb.org/v999' }],
        topicTags: [], impressions: [], articles: [],
      };

      const guestPage = await app.request('/works/search', { headers: { accept: 'text/html' } });
      expect(guestPage.status).toBe(200);
      const guestHtml = await guestPage.text();
      expect(guestHtml).not.toContain('Secret Adult VN');
      const { doc, close } = parseDoc(guestHtml, 'http://localhost/works/search');
      try {
        expect(doc.querySelector('[data-ws-external-btn]')).toBeNull();
        expect(doc.querySelector('[data-ws-external-section]')).toBeNull();
        expect(doc.querySelector('[data-ws-local-submit-btn]')?.textContent).toContain('搜索');
        expect(doc.querySelector('[data-ws-guest-hint] a[href="/login?returnTo=/works/search"]')).not.toBeNull();
      } finally {
        close();
      }

      const guestSearchApi = await app.request('/works/catalog-search?q=test');
      expect(guestSearchApi.status).toBe(401);

      const guestMatApi = await app.request(
        '/works/catalog-materialize',
        jsonPost({
          namespace: 'steam',
          externalId: '632470',
          canonicalUrl: 'https://store.steampowered.com/app/632470/',
          title: 'Disco Elysium',
          mediaType: 'game',
        }),
      );
      expect(guestMatApi.status).toBe(401);
    } finally {
      cleanup();
    }
  });

  it('serves signed-in /works/catalog-search (mocked & unavailable) and validates /works/catalog-materialize + apiFetch proxy', async () => {
    const catalogSearch = vi.fn(async (input: { q: string; media: string }) => ({
      query: input.q, media: input.media, providersUsed: ['vndb'], degradedProviders: [], cached: false,
      candidates: [{
        namespace: 'vndb', externalId: 'v17', canonicalUrl: 'https://vndb.org/v17', title: 'Ever17 -the out of infinity-',
        mediaType: 'game', releaseYear: 2002, creator: 'KID', coverUrl: 'https://t.vndb.org/cv/17.jpg',
        isNsfw: true, sourceName: 'VNDB', badge: { label: 'VN', bg: '#142841', fg: '#FFFFFF', icon: 'vndb' }, inLibrary: false,
      }],
    }));

    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin', catalogSearch });
    try {
      const emptyQ = await app.request('/works/catalog-search?q=');
      expect(emptyQ.status).toBe(400);

      const searchRes = await app.request('/works/catalog-search?q=Ever17&media=game');
      expect(searchRes.status).toBe(200);
      expect(searchRes.headers.get('cache-control')).toContain('no-store');
      const searchJson = (await searchRes.json()) as { candidates: Array<{ isNsfw: boolean; badge: { label: string } }> };
      expect(searchJson.candidates).toHaveLength(1);
      expect(searchJson.candidates[0].isNsfw).toBe(true);
      expect(searchJson.candidates[0].badge.label).toBe('VN');
      expect(catalogSearch).toHaveBeenCalledWith(expect.objectContaining({ q: 'Ever17', media: 'game', viewerHandle: 'lin' }));

      // Standalone materialize creates canonical work in library and marks isNsfw
      const matOk = await app.request(
        '/works/catalog-materialize',
        jsonPost({
          namespace: 'vndb',
          externalId: 'v17',
          canonicalUrl: 'https://vndb.org/v17',
          title: 'Ever17 -the out of infinity-',
          mediaType: 'game',
          releaseYear: 2002,
          creator: 'KID',
          coverUrl: 'https://t.vndb.org/cv/17.jpg',
          isNsfw: true,
        }),
      );
      expect(matOk.status).toBe(200);
      const matJson = (await matOk.json()) as { ok: boolean; workId: string; canonicalPath: string; inLibrary: boolean; isNsfw: boolean };
      expect(matJson.ok).toBe(true);
      expect(matJson.inLibrary).toBe(true);
      expect(matJson.isNsfw).toBe(true);
      expect(matJson.canonicalPath).toBe(`/works/${encodeURIComponent(matJson.workId)}`);
      expect(app.store.state.studiesByHandle.lin.states.some(s => s.workId === matJson.workId)).toBe(true);

      // Rejects unverified domain URL and unsupported namespace with 400
      const badUrl = await app.request('/works/catalog-materialize', jsonPost({ namespace: 'steam', externalId: '1', canonicalUrl: 'https://evil-phish.example/app/1', title: 'Fake Work', mediaType: 'game' }));
      expect(badUrl.status).toBe(400);
      const badNs = await app.request('/works/catalog-materialize', jsonPost({ namespace: 'unknown_source', externalId: '1', canonicalUrl: 'https://store.steampowered.com/app/632470/', title: 'Bad NS', mediaType: 'game' }));
      expect(badNs.status).toBe(400);
    } finally {
      cleanup();
    }

    // Without catalogSearch or apiFetch, returns unavailable: true
    const standalone = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const unavail = await standalone.app.request('/works/catalog-search?q=test');
      expect(unavail.status).toBe(200);
      const payload = (await unavail.json()) as { unavailable: boolean; candidates: unknown[] };
      expect(payload.unavailable).toBe(true);
      expect(payload.candidates).toEqual([]);
    } finally {
      standalone.cleanup();
    }

    // With apiFetch, proxies cleanly to /api/catalog/*
    const apiFetch = vi.fn(async (req: Request) => {
      const u = new URL(req.url);
      if (u.pathname === '/api/catalog/search') {
        return new Response(JSON.stringify({ query: u.searchParams.get('q'), candidates: [], proxied: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ ok: true, workId: 'p1', publicId: 'p1', canonicalPath: '/works/p1', inLibrary: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    const proxied = createIsolatedApp({ defaultUserHandle: 'lin', apiFetch });
    try {
      const pSearch = await proxied.app.request('/works/catalog-search?q=Dune&media=book');
      expect(pSearch.status).toBe(200);
      expect(((await pSearch.json()) as { proxied: boolean }).proxied).toBe(true);
      const pMat = await proxied.app.request('/works/catalog-materialize', jsonPost({ namespace: 'googlebooks', canonicalUrl: 'https://books.google.com/books?id=1', title: 'Dune' }));
      expect(pMat.status).toBe(200);
      expect(((await pMat.json()) as { canonicalPath: string }).canonicalPath).toBe('/works/p1');
    } finally {
      proxied.cleanup();
    }
  });

  it('enforces zero keystroke external calls, NSFW no-proxy veil, source SVG badges, 1-tap materialize + Toast + soft-nav cache clear, and manual create panel switch', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const html = await (await app.request('/works/search?from=library', { headers: { accept: 'text/html' } })).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/works/search?from=library');
      try {
        const fetchedUrls: string[] = [];
        const clearCacheSpy = vi.fn();
        (win as unknown as { __tpClearSoftNavCache?: () => void }).__tpClearSoftNavCache = clearCacheSpy;

        const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
          const url = String(input);
          fetchedUrls.push(url);
          if (url.startsWith('/works/search')) {
            return new Response(JSON.stringify({ works: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          if (url.startsWith('/works/catalog-search')) {
            return new Response(
              JSON.stringify({
                query: 'Saya', media: 'game', providersUsed: ['vndb'], degradedProviders: [], cached: false,
                candidates: [{
                  namespace: 'vndb', externalId: 'v97', canonicalUrl: 'https://vndb.org/v97', title: 'Saya no Uta',
                  mediaType: 'game', releaseYear: 2003, creator: 'Nitroplus', coverUrl: 'https://t.vndb.org/cv/97.jpg',
                  isNsfw: true, sourceName: 'VNDB', badge: { label: 'VN', bg: '#142841', fg: '#FFFFFF', icon: 'vndb' }, inLibrary: false,
                }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url === '/works/catalog-materialize') {
            return new Response(
              JSON.stringify({ ok: true, workId: 'saya97ab', publicId: 'saya97ab', canonicalPath: '/works/saya97ab', created: true, inLibrary: true, isNsfw: true }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          return new Response('{}', { status: 404 });
        });
        win.fetch = mockFetch as unknown as typeof win.fetch;

        const studio = doc.querySelector('[data-works-search-page]') as HappyElement;
        const input = studio.querySelector('[data-ws-search-input]') as HappyInput;
        const form = studio.querySelector('[data-works-search-form]') as HappyElement;

        // 1. Typing ONLY queries local /works/search — ZERO /works/catalog-search calls!
        input.value = 'Saya';
        input.dispatchEvent(new win.Event('input', { bubbles: true }));
        await new Promise(r => setTimeout(r, 200));
        expect(fetchedUrls.some(u => u.startsWith('/works/search?format=json'))).toBe(true);
        expect(fetchedUrls.some(u => u.startsWith('/works/catalog-search'))).toBe(false);

        // 2. Submitting form invokes /works/catalog-search and flips data-ws-ext-active="1"
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 40));
        expect(fetchedUrls.some(u => u.startsWith('/works/catalog-search'))).toBe(true);
        expect(studio.getAttribute('data-ws-ext-active')).toBe('1');

        // 3. Rendered external row obeys NSFW no-proxy invariant + compact blur veil + source badge SVG, and local empty stays calm
        expect((studio.querySelector('[data-ws-local-empty]') as HappyElement).hidden).toBe(false);
        const extRow = studio.querySelector('[data-ws-external-results] .tp-catalog-row') as HappyElement | null;
        expect(extRow).not.toBeNull();
        const img = extRow?.querySelector('img');
        expect(img?.getAttribute('src')).toBe('https://t.vndb.org/cv/97.jpg');
        expect(img?.getAttribute('src')).not.toContain('/api/proxy/image');
        expect(img?.getAttribute('data-no-proxy')).toBe('1');
        expect(img?.getAttribute('data-nsfw-img')).toBe('1');
        expect(img?.getAttribute('referrerpolicy')).toBe('no-referrer');
        expect(extRow?.querySelector('.tp-nsfw-cover.is-nsfw-blurred.is-nsfw-compact')).not.toBeNull();
        expect(extRow?.querySelector('.tp-catalog-source-badge svg')).not.toBeNull();

        // 3b. Image error fallback strips NSFW blur/reveal veil on text-only placeholder while keeping data-no-proxy & inline NSFW badge
        img!.dispatchEvent(new win.Event('error'));
        expect(img?.getAttribute('src')).toContain('data:image/svg+xml');
        expect(img?.getAttribute('data-no-proxy')).toBe('1');
        expect(extRow?.querySelector('.tp-nsfw-cover')).toBeNull();
        expect(extRow?.querySelector('[data-nsfw-veil]')).toBeNull();
        expect(extRow?.querySelector('[data-nsfw-reblur-chip]')).toBeNull();
        expect(extRow?.querySelector('[data-nsfw-badge]')?.textContent).toBe('NSFW');

        // 4. Clicking + 入库 materializes, replaces button with link, updates title link, shows Toast, clears soft-nav cache
        const matBtn = extRow?.querySelector('[data-catalog-materialize]') as HappyElement | null;
        expect(matBtn).not.toBeNull();
        matBtn!.click();
        await new Promise(r => setTimeout(r, 30));

        expect(fetchedUrls).toContain('/works/catalog-materialize');
        const addedLink = extRow?.querySelector('a.tp-catalog-added-link');
        expect(addedLink?.getAttribute('href')).toBe('/works/saya97ab');
        expect(addedLink?.getAttribute('data-added')).toBe('true');
        const titleLink = extRow?.querySelector('a[data-catalog-title-slot]');
        expect(titleLink?.getAttribute('href')).toBe('/works/saya97ab');
        const toast = doc.getElementById('tp-global-toast');
        expect(toast?.hidden).toBe(false);
        expect(toast?.querySelector('[data-tp-toast-action]')?.getAttribute('href')).toBe('/works/saya97ab');
        expect(clearCacheSpy).toHaveBeenCalledTimes(1);

        // 5. Clicking manual create switch opens data-ws-panel="create" and preserves query into title input
        const switchCreateBtn = studio.querySelector('[data-ws-switch-create]') as HappyElement;
        switchCreateBtn.click();
        expect((studio.querySelector('[data-ws-panel="search"]') as HappyElement).hidden).toBe(true);
        const createPanel = studio.querySelector('[data-ws-panel="create"]') as HappyElement;
        expect(createPanel.hidden).toBe(false);
        expect((createPanel.querySelector('[data-add-work-title-input]') as HappyInput).value).toBe('Saya');
      } finally {
        close();
      }

      expect(GLOBAL_STUDY_CSS).toContain('.tp-catalog-search-row');
      expect(GLOBAL_STUDY_CSS).toContain('@keyframes tp-catalog-shimmer');
      expect(GLOBAL_STUDY_CSS).toContain('.tp-works-search-page');
      expect(GLOBAL_STUDY_CSS).toContain('.tp-ws-create-card');
      expect(GLOBAL_STUDY_CSS).toContain('.tp-ws-link-popover');
      expect(GLOBAL_STUDY_CSS).toContain('-webkit-line-clamp: 2');
      expect(GLOBAL_STUDY_CSS).toContain('flex-wrap: nowrap');
      expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-catalog-media-pill');
      expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-ws-search-box');
      expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-ws-create-card');
    } finally {
      cleanup();
    }
  });

  it('handles /works/search live typing, local-vs-external dedup, no duplicate empty CTA, and NSFW placeholder un-veiling', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const html = await (await app.request('/works/search', { headers: { accept: 'text/html' } })).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/works/search');
      try {
        expect(doc.querySelector('[data-ws-empty-external]')).toBeNull();
        const fetchedUrls: string[] = [];
        const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
          const url = String(input);
          fetchedUrls.push(url);
          if (url.startsWith('/works/search')) {
            return new Response(JSON.stringify({
              works: [{ id: 'elden-ring', title: 'ELDEN RING', primaryTitle: 'ELDEN RING', category: 'game', subtype: 'game', releaseYear: 2022, creatorText: 'FromSoftware', coverUrl: 'https://cdn.example/er.jpg', isNsfw: false, inLibrary: true, sources: [] }],
            }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          if (url.startsWith('/works/catalog-search')) {
            return new Response(JSON.stringify({
              query: 'Elden', media: 'game', providersUsed: ['steam', 'bangumi'], degradedProviders: ['igdb'], cached: false,
              candidates: [
                { namespace: 'steam', externalId: '1245620', canonicalUrl: 'https://store.steampowered.com/app/1245620/', title: 'ELDEN RING', mediaType: 'game', releaseYear: 2022, coverUrl: 'https://cdn.example/er.jpg', isNsfw: false, sourceName: 'Steam', existingPublicId: 'elden-ring', inLibrary: true },
                { namespace: 'steam', externalId: '412830', canonicalUrl: 'https://store.steampowered.com/app/412830/', title: 'STEINS;GATE', mediaType: 'game', releaseYear: 2016, creator: 'MAGES.', coverUrl: 'https://cdn.example/sg.jpg', isNsfw: false, sourceName: 'Steam', inLibrary: false },
                { namespace: 'bangumi', externalId: '999', canonicalUrl: 'https://bgm.tv/subject/999', title: 'ランス10', mediaType: 'game', releaseYear: 2018, coverUrl: '', isNsfw: true, sourceName: 'Bangumi', inLibrary: false },
              ],
            }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } });
        });
        win.fetch = mockFetch as unknown as typeof win.fetch;

        const input = doc.querySelector('[data-ws-search-input]') as HappyInput;
        const gamePill = doc.querySelector('[data-ws-media-pill="game"]') as HappyElement;
        const form = doc.querySelector('[data-works-search-form]') as HappyElement;

        // Typing & switching media pill before external search is active ONLY calls /works/search
        input.value = 'Elden';
        input.dispatchEvent(new win.Event('input', { bubbles: true }));
        gamePill.click();
        await new Promise(r => setTimeout(r, 180));
        expect(fetchedUrls.some(u => u.startsWith('/works/search?format=json'))).toBe(true);
        expect(fetchedUrls.some(u => u.startsWith('/works/catalog-search'))).toBe(false);

        // Submitting form invokes /works/catalog-search, deduplicates elden-ring, and omits NSFW veil on empty-cover placeholder
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 30));
        expect(fetchedUrls.some(u => u.startsWith('/works/catalog-search') && u.includes('media=game'))).toBe(true);
        expect((doc.querySelector('[data-ws-external-note]') as HappyElement).hidden).toBe(false);
        const extRows = Array.from(doc.querySelectorAll('[data-ws-external-results] .tp-catalog-row'));
        expect(extRows).toHaveLength(2);
        expect(extRows.some(r => r.textContent?.includes('ELDEN RING'))).toBe(false);
        expect(extRows[0]?.textContent).toContain('STEINS;GATE');
        expect(extRows[1]?.textContent).toContain('ランス10');
        expect(extRows[1]?.querySelector('.tp-nsfw-cover')).toBeNull();
        expect(extRows[1]?.querySelector('img')?.getAttribute('data-no-proxy')).toBe('1');
        expect(extRows[1]?.querySelector('[data-nsfw-badge]')?.textContent).toBe('NSFW');

        // Switching media pill AFTER external search is active re-fetches external search with new media
        (doc.querySelector('[data-ws-media-pill="book"]') as HappyElement).click();
        await new Promise(r => setTimeout(r, 30));
        expect(fetchedUrls.some(u => u.startsWith('/works/catalog-search') && u.includes('media=book'))).toBe(true);
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });
});
