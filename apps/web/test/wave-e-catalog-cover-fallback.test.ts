import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement, type HTMLInputElement as HappyInput } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, type CreateWebAppOptions } from '../src/index.js';

function createIsolatedApp(opts: Partial<CreateWebAppOptions> = {}) {
  const dir = mkdtempSync('/tmp/opencode/wave-e-cover-fb-');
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

describe('Wave E — Catalog cover fallback chain, NSFW no-proxy & materialize cover sync', () => {
  it('walks coverUrl -> coverFallbackUrl -> editorial SVG, preserves NSFW data-no-proxy, and sends resolved fallback on materialize', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin', catalogEdgeUrl: 'https://edge.example' });
    try {
      const html = await (await app.request('/works/search', { headers: { accept: 'text/html' } })).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/works/search');
      try {
        const materializeBodies: Array<Record<string, unknown>> = [];
        const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          if (url.startsWith('/works/search')) {
            return new Response(JSON.stringify({ works: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          if (url.startsWith('https://edge.example/v1/steam/search')) {
            return new Response(JSON.stringify({
              query: 'Steins', media: 'game', providersUsed: ['steam'], degradedProviders: [], cached: false,
              candidates: [
                {
                  namespace: 'steam', externalId: '825630', canonicalUrl: 'https://store.steampowered.com/app/825630/',
                  title: 'STEINS;GATE 0', mediaType: 'game', releaseYear: 2018,
                  coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/825630/library_600x900.jpg',
                  coverFallbackUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/825630/capsule_231x87.jpg',
                  isNsfw: false, sourceName: 'Steam', inLibrary: false,
                },
                {
                  namespace: 'vndb', externalId: 'v97', canonicalUrl: 'https://vndb.org/v97',
                  title: 'Saya no Uta', mediaType: 'game', releaseYear: 2003,
                  coverUrl: 'https://img.doubanio.com/nsfw-primary.jpg',
                  fallbackCoverUrl: 'https://img.doubanio.com/nsfw-fallback.jpg',
                  isNsfw: true, sourceName: 'VNDB', inLibrary: false,
                },
              ],
            }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          if (url.startsWith('https://edge.example/')) {
            return new Response(JSON.stringify({ candidates: [], providersUsed: [], degradedProviders: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          if (url.startsWith('https://api.bgm.tv/')) {
            return new Response(JSON.stringify({ data: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          if (url.startsWith('https://api.vndb.org/') || url.startsWith('https://itunes.apple.com/') || url.startsWith('https://www.googleapis.com/')) {
            return new Response(JSON.stringify({ results: [], totalItems: 0 }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          if (url === '/works/catalog-overlay') {
            return new Response(JSON.stringify({ overlay: {} }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          if (url === '/works/catalog-materialize') {
            materializeBodies.push(JSON.parse(String(init?.body || '{}')));
            return new Response(JSON.stringify({
              ok: true, workId: 'w_mat', publicId: 'sg012345', canonicalPath: '/works/sg012345', created: true, inLibrary: true,
            }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } });
        });
        win.fetch = mockFetch as unknown as typeof win.fetch;

        const input = doc.querySelector('[data-ws-search-input]') as HappyInput;
        const form = doc.querySelector('[data-works-search-form]') as HappyElement;
        input.value = 'Steins';
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 30));

        const rows = Array.from(doc.querySelectorAll('[data-ws-external-results] .tp-catalog-row'));
        expect(rows).toHaveLength(2);

        // 1. Steam row: primary 404 -> tiny_image fallback -> materialize sends working coverFallbackUrl
        const steamImg = rows[0]!.querySelector('img[data-catalog-cover]')!;
        expect(steamImg.getAttribute('src')).toContain('library_600x900.jpg');
        expect(steamImg.getAttribute('data-cover-fallback')).toContain('capsule_231x87.jpg');

        steamImg.dispatchEvent(new win.Event('error'));
        expect(steamImg.getAttribute('src')).toBe('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/825630/capsule_231x87.jpg');
        expect(steamImg.getAttribute('data-fallback-step')).toBe('1');

        (rows[0]!.querySelector('[data-catalog-materialize]') as HappyElement).click();
        await new Promise(r => setTimeout(r, 30));
        expect(materializeBodies[0]?.coverUrl).toBe('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/825630/capsule_231x87.jpg');

        // 2. NSFW row with fallbackCoverUrl alias: primary error -> fallback NEVER proxied (even doubanio!) -> second error -> light SVG editorial cover + veil stripped + materialize omits broken coverUrl
        doc.documentElement.setAttribute('data-theme', 'light');
        const nsfwImg = rows[1]!.querySelector('img[data-catalog-cover]')!;
        expect(nsfwImg.getAttribute('src')).toBe('https://img.doubanio.com/nsfw-primary.jpg');
        expect(nsfwImg.getAttribute('src')).not.toContain('/api/proxy/image');
        expect(nsfwImg.getAttribute('data-no-proxy')).toBe('1');

        nsfwImg.dispatchEvent(new win.Event('error'));
        expect(nsfwImg.getAttribute('src')).toBe('https://img.doubanio.com/nsfw-fallback.jpg');
        expect(nsfwImg.getAttribute('src')).not.toContain('/api/proxy/image');
        expect(nsfwImg.getAttribute('data-no-proxy')).toBe('1');
        expect(rows[1]!.querySelector('.tp-nsfw-cover')).not.toBeNull();

        nsfwImg.dispatchEvent(new win.Event('error'));
        const svgSrc = nsfwImg.getAttribute('src') || '';
        expect(svgSrc).toContain('data:image/svg+xml');
        expect(decodeURIComponent(svgSrc)).toContain('#EEF2F7');
        expect(nsfwImg.getAttribute('data-no-proxy')).toBe('1');
        expect(rows[1]!.querySelector('.tp-nsfw-cover')).toBeNull();

        (rows[1]!.querySelector('[data-catalog-materialize]') as HappyElement).click();
        await new Promise(r => setTimeout(r, 30));
        expect(materializeBodies[1]?.coverUrl).toBeUndefined();
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('renders readable multi-line JS editorial SVG fallback without mid-word truncation and strips square-artwork class', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const html = await (await app.request('/works/search?hl=en', { headers: { accept: 'text/html' } })).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/works/search?hl=en');
      try {
        win.fetch = vi.fn(async (input: RequestInfo | URL) => {
          const url = String(input);
          if (url.startsWith('/works/search')) {
            return new Response(JSON.stringify({ works: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          if (url.startsWith('https://itunes.apple.com/search')) {
            return new Response(
              JSON.stringify({
                results: [{
                  collectionId: 1555123456, collectionName: 'One Last Kiss', releaseDate: '2021-03-09',
                  artworkUrl100: 'https://is1-ssl.mzstatic.com/broken.jpg',
                }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url.startsWith('https://api.bgm.tv/')) {
            return new Response(
              JSON.stringify({
                data: [{
                  id: 54321, type: 4,
                  name: 'Steins & <Gate>: An Extraordinarily Long Subtitle That Must Ellipsize Honestly',
                  name_cn: '', date: '2015-01-01', nsfw: false,
                }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url === 'https://api.vndb.org/kana/vn' || url.startsWith('https://www.googleapis.com/')) {
            return new Response(JSON.stringify({ results: [], totalItems: 0 }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          return new Response(JSON.stringify({ overlay: {} }), { status: 200, headers: { 'content-type': 'application/json' } });
        }) as unknown as typeof win.fetch;

        const input = doc.querySelector('[data-ws-search-input]') as HappyInput;
        const form = doc.querySelector('[data-works-search-form]') as HappyElement;
        input.value = 'One';
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 40));

        const rows = Array.from(doc.querySelectorAll('[data-ws-external-results] .tp-catalog-row'));
        expect(rows).toHaveLength(2);

        // Audio row starts with is-square-artwork, then broken cover -> 2-line editorial SVG with full words "One Last" & "Kiss" (never "One Last K")
        const audioRow = rows.find(r => r.getAttribute('data-catalog-namespace') === 'applemusic')!;
        const longRow = rows.find(r => r.getAttribute('data-catalog-namespace') === 'bangumi')!;
        const audioWrap = audioRow.querySelector('.tp-ws-thumb-wrap')!;
        expect(audioWrap.classList.contains('is-square-artwork')).toBe(true);
        const audioImg = audioWrap.querySelector('img[data-catalog-cover]')!;
        audioImg.setAttribute('data-cover-sub', 'Audio · Album');
        audioImg.dispatchEvent(new win.Event('error'));
        const audioSvg = decodeURIComponent(audioImg.getAttribute('src') || '');
        expect(audioSvg).toContain('<svg');
        expect(audioSvg).not.toContain('One Last K<');
        expect(audioSvg).toContain('One Last');
        expect(audioSvg).toContain('Kiss');
        expect(audioSvg).toContain('Audio · Album');
        expect(audioWrap.classList.contains('is-square-artwork')).toBe(false);

        // Long title with XML special chars escapes safely (&amp;, &lt;, &gt;) without raw tag injection and uses honest ellipsis
        const longImg = longRow.querySelector('img[data-catalog-cover]')!;
        const longSvg = decodeURIComponent(longImg.getAttribute('src') || '');
        expect(longSvg).toContain('Steins &amp;');
        expect(longSvg).toContain('&lt;Gate&gt;:');
        expect(longSvg).not.toContain('<Gate>');
        expect(longSvg).toContain('…');
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });
});
