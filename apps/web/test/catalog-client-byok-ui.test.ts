import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement, type HTMLInputElement as HappyInput } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  createWebApp,
  GLOBAL_STUDY_CSS,
  renderLinuxDoLogoSvg,
  type CreateWebAppOptions,
} from '../src/index.js';
import { CATALOG_MESSAGES } from '../src/locales/catalog.js';

function createIsolatedApp(opts: Partial<CreateWebAppOptions> = {}) {
  const dir = mkdtempSync('/tmp/opencode/catalog-client-byok-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: 'lin',
    enableDemoAuth: true,
    allowLiveFetch: false,
    ...opts,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/works/search') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('Client-First Federated Search, Local BYOK, Progressive Source Chips, 80x120 / 56x84 Covers & Linux.DO Logo', () => {
  it('runs client-first direct browser fetches + BYOK (TMDB/OMDb/Google Books), edge Steam/fallback, overlay & progressive source chips with zero /works/catalog-search calls', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin', catalogEdgeUrl: 'https://edge.example' });
    try {
      const html = await (await app.request('/works/search', { headers: { accept: 'text/html' } })).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/works/search');
      try {
        win.localStorage.setItem(
          'tp-catalog-byok-v1',
          JSON.stringify({ tmdbToken: 'tmdb_local_secret', omdbKey: 'omdb_local_key', googleBooksKey: 'gbooks_local_key' }),
        );

        const calls: Array<{ url: string; auth?: string | null; body?: string }> = [];
        win.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          const headers = new Headers(init?.headers);
          calls.push({ url, auth: headers.get('authorization'), body: typeof init?.body === 'string' ? init.body : undefined });

          if (url.startsWith('/works/search')) {
            return new Response(JSON.stringify({ works: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          if (url.startsWith('https://api.bgm.tv/v0/search/subjects')) {
            return new Response(
              JSON.stringify({
                data: [{ id: 400602, type: 2, name: '葬送のフリーレン', name_cn: '葬送的芙莉莲', date: '2023-09-29', nsfw: false, images: { large: 'https://lain.bgm.tv/pic/cover/l/frieren.jpg' } }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url === 'https://api.vndb.org/kana/vn') {
            return new Response(
              JSON.stringify({
                results: [{ id: 'v2002', title: 'Steins;Gate', released: '2009-10-15', image: { url: 'https://t.vndb.org/cv/2002.jpg', sexual: 0, violence: 0 }, developers: [{ name: '5pb.' }] }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url.startsWith('https://itunes.apple.com/search')) {
            return new Response(
              JSON.stringify({
                results: [{ collectionId: 1440857781, collectionName: 'Random Access Memories', artistName: 'Daft Punk', artworkUrl100: 'https://is1-ssl.mzstatic.com/100x100bb.jpg', releaseDate: '2013-05-17' }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url.startsWith('https://www.googleapis.com/books/v1/volumes')) {
            // Simulate direct Google Books failure (e.g. mainland China blocked) to verify edge fallback ONLY for googlebooks!
            return Promise.reject(new Error('network blocked'));
          }
          if (url.startsWith('https://api.themoviedb.org/3/search/multi')) {
            return new Response(
              JSON.stringify({
                results: [{ id: 603, media_type: 'movie', title: '黑客帝国', original_title: 'The Matrix', release_date: '1999-03-31', poster_path: '/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg', adult: false }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url.startsWith('https://www.omdbapi.com/')) {
            return new Response(
              JSON.stringify({
                Response: 'True',
                Search: [{ imdbID: 'tt0133093', Title: 'The Matrix', Year: '1999', Type: 'movie', Poster: 'N/A' }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url.startsWith('https://edge.example/v1/fallback/search')) {
            return new Response(
              JSON.stringify({
                query: 'Matrix', media: 'all', providersUsed: ['googlebooks'], degradedProviders: [], cached: false,
                candidates: [{ namespace: 'googlebooks', externalId: 'gb_1', canonicalUrl: 'https://books.google.com/books?id=gb_1', title: 'Matrix Philosophy', mediaType: 'book', releaseYear: 2002, isNsfw: false, sourceName: 'Google Books', inLibrary: false }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url.startsWith('https://edge.example/v1/steam/search')) {
            return new Response(
              JSON.stringify({
                query: 'Matrix', media: 'all', providersUsed: ['steam'], degradedProviders: [], cached: false,
                candidates: [{ namespace: 'steam', externalId: '632470', canonicalUrl: 'https://store.steampowered.com/app/632470/', title: 'Disco Elysium', mediaType: 'game', isNsfw: false, sourceName: 'Steam', inLibrary: false }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url.startsWith('https://edge.example/v1/igdb/search')) {
            return new Response(
              JSON.stringify({ query: 'Matrix', media: 'all', providersUsed: [], degradedProviders: [], cached: false, candidates: [] }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url === '/works/catalog-overlay') {
            return new Response(
              JSON.stringify({
                overlay: {
                  'bangumi:400602': { existingWorkId: 'w_frieren', existingPublicId: 'frieren1', inLibrary: true, isNsfw: false },
                },
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          return new Response('{}', { status: 404 });
        }) as unknown as typeof win.fetch;

        const input = doc.querySelector('[data-ws-search-input]') as HappyInput;
        const form = doc.querySelector('[data-works-search-form]') as HappyElement;
        input.value = 'Matrix';
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 60));

        // 1. Direct CORS calls & BYOK headers verified; BYOK secrets NEVER sent to /works/* or edge Worker
        const tmdbCall = calls.find(c => c.url.startsWith('https://api.themoviedb.org/3/search/multi'));
        expect(tmdbCall?.auth).toBe('Bearer tmdb_local_secret');
        const omdbCall = calls.find(c => c.url.startsWith('https://www.omdbapi.com/'));
        expect(omdbCall?.url).toContain('apikey=omdb_local_key');
        const gbCall = calls.find(c => c.url.startsWith('https://www.googleapis.com/books/v1/volumes'));
        expect(gbCall?.url).toContain('key=gbooks_local_key');
        for (const nonByokCall of calls.filter(c => c.url.startsWith('/works/') || c.url.startsWith('https://edge.example/'))) {
          expect(nonByokCall.url + (nonByokCall.body || '')).not.toContain('tmdb_local_secret');
          expect(nonByokCall.url + (nonByokCall.body || '')).not.toContain('omdb_local_key');
          expect(nonByokCall.url + (nonByokCall.body || '')).not.toContain('gbooks_local_key');
        }

        // 2. Zero /works/catalog-search calls; edge handles steam/igdb + googlebooks fallback; local SQL handles overlay
        expect(calls.some(c => c.url.includes('/works/catalog-search'))).toBe(false);
        expect(calls.some(c => c.url.startsWith('https://edge.example/v1/steam/search'))).toBe(true);
        expect(calls.some(c => c.url.startsWith('https://edge.example/v1/igdb/search'))).toBe(true);
        expect(calls.some(c => c.url.startsWith('https://edge.example/v1/fallback/search') && c.url.includes('providers=googlebooks'))).toBe(true);
        expect(calls.some(c => c.url === '/works/catalog-overlay')).toBe(true);

        // 3. Overlay marked Bangumi item as ✓ 已入库 linking to /works/frieren1; TMDB has w500 + w342 fallback; IMDb ignored Poster:"N/A"
        const rows = Array.from(doc.querySelectorAll('[data-ws-external-results] .tp-catalog-row')) as HappyElement[];
        expect(rows.length).toBe(7);
        const bgmRow = rows.find(r => r.getAttribute('data-catalog-namespace') === 'bangumi');
        expect(bgmRow?.querySelector('a.tp-catalog-added-link')?.getAttribute('href')).toBe('/works/frieren1');
        const tmdbRow = rows.find(r => r.getAttribute('data-catalog-namespace') === 'tmdb');
        const tmdbImg = tmdbRow?.querySelector('img[data-catalog-cover]');
        expect(tmdbImg?.getAttribute('src')).toBe('https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg');
        expect(tmdbImg?.getAttribute('data-cover-fallback')).toBe('https://image.tmdb.org/t/p/w342/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg');
        const imdbRow = rows.find(r => r.getAttribute('data-catalog-namespace') === 'imdb');
        expect(imdbRow?.querySelector('img[data-catalog-cover]')?.getAttribute('src')).toContain('data:image/svg+xml');
        expect(imdbRow?.querySelector('.tp-catalog-source-badge svg')?.getAttribute('data-badge-monogram')).toBe('IM');

        // 4. Progressive source filter chips shown (>= 2 sources) & filter instantaneously with 0 extra HTTP requests!
        const chipsBar = doc.querySelector('[data-ws-external-chips]') as HappyElement;
        expect(chipsBar.hidden).toBe(false);
        const chips = Array.from(chipsBar.querySelectorAll('[data-catalog-source-chip]')) as HappyElement[];
        expect(chips.map(c => c.getAttribute('data-catalog-source-chip'))).toContain('all');
        expect(chips.map(c => c.getAttribute('data-catalog-source-chip'))).toContain('imdb');
        expect(chips.map(c => c.getAttribute('data-catalog-source-chip'))).toContain('tmdb');

        const callCountBeforeChipClick = calls.length;
        const imdbChip = chipsBar.querySelector('[data-catalog-source-chip="imdb"]') as HappyElement;
        imdbChip.click();
        expect(calls.length).toBe(callCountBeforeChipClick);
        expect(imdbChip.getAttribute('aria-pressed')).toBe('true');
        expect(rows.filter(r => !r.hidden).map(r => r.getAttribute('data-catalog-namespace'))).toEqual(['imdb']);

        (chipsBar.querySelector('[data-catalog-source-chip="all"]') as HappyElement).click();
        expect(rows.filter(r => !r.hidden).length).toBe(7);

        // 5. When ONLY 1 source returns, source chips bar stays hidden completely
        win.localStorage.removeItem('tp-catalog-byok-v1');
        win.fetch = vi.fn(async (input: RequestInfo | URL) => {
          const url = String(input);
          if (url.startsWith('/works/search')) return new Response(JSON.stringify({ works: [] }), { status: 200 });
          if (url.startsWith('https://api.bgm.tv/')) {
            return new Response(JSON.stringify({ data: [{ id: 1, type: 1, name: 'Dune', name_cn: '沙丘' }] }), { status: 200 });
          }
          if (url.startsWith('https://www.googleapis.com/')) {
            return new Response(JSON.stringify({ totalItems: 0, items: [] }), { status: 200 });
          }
          if (url === '/works/catalog-overlay') return new Response(JSON.stringify({ overlay: {} }), { status: 200 });
          return new Response(JSON.stringify({ candidates: [], providersUsed: [], degradedProviders: [] }), { status: 200 });
        }) as unknown as typeof win.fetch;

        (doc.querySelector('[data-ws-media-pill="book"]') as HappyElement).click();
        await new Promise(r => setTimeout(r, 60));
        expect(chipsBar.hidden).toBe(true);
        expect(chipsBar.querySelectorAll('[data-catalog-source-chip]').length).toBe(0);
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('renders local-only BYOK settings inside #settings-keys (0 forms/names/HTTP), persists to localStorage, and has 5-locale plain copy', async () => {
    const emojiRe = /\p{Extended_Pictographic}/u;
    for (const loc of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      for (const val of Object.values(CATALOG_MESSAGES[loc])) {
        expect(val.trim().length).toBeGreaterThan(0);
        expect(emojiRe.test(val)).toBe(false);
        expect(val).not.toContain('书房');
      }
    }

    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const html = await (await app.request('/settings')).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/settings');
      try {
        const fetchSpy = vi.fn();
        win.fetch = fetchSpy as unknown as typeof win.fetch;

        const keysSection = doc.getElementById('settings-keys');
        const byok = keysSection?.querySelector('[data-settings-catalog-byok]') as HappyElement | null;
        expect(byok).not.toBeNull();
        expect(byok?.querySelector('form')).toBeNull();
        expect(byok?.textContent).toContain('外部目录密钥');
        expect(byok?.textContent).toContain('密钥仅保存在当前浏览器，不会上传到服务器');

        const bgmIn = byok?.querySelector('[data-byok-input="bangumiToken"]') as HappyInput;
        const tmdbIn = byok?.querySelector('[data-byok-input="tmdbToken"]') as HappyInput;
        const omdbIn = byok?.querySelector('[data-byok-input="omdbKey"]') as HappyInput;
        const gbIn = byok?.querySelector('[data-byok-input="googleBooksKey"]') as HappyInput;
        for (const el of [bgmIn, tmdbIn, omdbIn, gbIn]) {
          expect(el.getAttribute('name')).toBeNull();
          expect(el.getAttribute('type')).toBe('password');
        }

        const statusEl = byok?.querySelector('[data-byok-status]') as HappyElement;
        const clearBtn = byok?.querySelector('[data-byok-clear]') as HappyElement;
        expect(statusEl.textContent).toBe('未配置');
        expect(clearBtn.hidden).toBe(true);

        tmdbIn.value = 'tok_123';
        omdbIn.value = 'key_456';
        (byok?.querySelector('[data-byok-save]') as HappyElement).click();

        expect(fetchSpy).not.toHaveBeenCalled();
        expect(JSON.parse(win.localStorage.getItem('tp-catalog-byok-v1') || '{}')).toEqual({
          bangumiToken: '',
          tmdbToken: 'tok_123',
          omdbKey: 'key_456',
          googleBooksKey: '',
        });
        expect(statusEl.textContent).toBe('已在本机启用 TMDB · IMDb');
        expect(statusEl.classList.contains('is-ok')).toBe(true);
        expect(clearBtn.hidden).toBe(false);

        clearBtn.click();
        expect(win.localStorage.getItem('tp-catalog-byok-v1')).toBeNull();
        expect(statusEl.textContent).toBe('未配置');
        expect(clearBtn.hidden).toBe(true);
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('locks Desktop 80x120px & Mobile 56x84px 2:3 catalog covers and renders official Linux.DO tricolor SVG across /login, /settings, and /@handle', async () => {
    expect(GLOBAL_STUDY_CSS).toContain('width: 80px; height: 120px; aspect-ratio: 2 / 3;');
    expect(GLOBAL_STUDY_CSS).toContain('width: 56px; height: 84px; aspect-ratio: 2 / 3;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-catalog-source-chip');
    expect(GLOBAL_STUDY_CSS).toContain('--tp-linuxdo-ring');

    const logoSvg = renderLinuxDoLogoSvg(16);
    expect(logoSvg).toContain('viewBox="0 0 120 120"');
    expect(logoSvg).toContain('cx="60" cy="60" r="52" fill="#F0F0F0"');
    expect(logoSvg).toContain('d="M17.47 40 A47 47 0 0 1 102.53 40 Z" fill="#1C1C1E"');
    expect(logoSvg).toContain('d="M102.53 80 A47 47 0 0 1 17.47 80 Z" fill="#FFB003"');
    expect(logoSvg).not.toContain('clipPath');

    const prevId = process.env.LINUXDO_CLIENT_ID;
    const prevSec = process.env.LINUXDO_CLIENT_SECRET;
    process.env.LINUXDO_CLIENT_ID = 'ld_test_id';
    process.env.LINUXDO_CLIENT_SECRET = 'ld_test_secret';
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      app.store.state.profilesByHandle.lin.oauthAccounts = [
        { provider: 'linuxdo', providerAccountId: 'ld-42', username: 'lin_ld', displayName: 'Lin', trustLevel: 3, highWeight: true, isPublic: true },
      ];
      app.store.state.studiesByHandle.lin.publicBindings = [
        { provider: 'linuxdo', username: 'lin_ld', profileUrl: 'https://linux.do/u/lin_ld' },
      ];

      for (const path of ['/login', '/settings', '/@lin']) {
        const pageHtml = await (await app.request(path)).text();
        expect(pageHtml, `${path} must render official Linux.DO tricolor logo`).toContain('data-linuxdo-logo="tricolor"');
        expect(pageHtml, `${path} must contain official Linux.DO geometry`).toContain('M17.47 40 A47 47 0 0 1 102.53 40 Z');
        expect(pageHtml, `${path} must not contain old hand-drawn L° SVG`).not.toContain('M9.5 7.5v9h5.5');
        expect(pageHtml, `${path} must not use clipPath inside Linux.DO logo`).not.toMatch(/data-linuxdo-logo="tricolor"[^>]*>[^]*?<clipPath/);
      }
    } finally {
      if (prevId === undefined) delete process.env.LINUXDO_CLIENT_ID; else process.env.LINUXDO_CLIENT_ID = prevId;
      if (prevSec === undefined) delete process.env.LINUXDO_CLIENT_SECRET; else process.env.LINUXDO_CLIENT_SECRET = prevSec;
      cleanup();
    }
  });
});
