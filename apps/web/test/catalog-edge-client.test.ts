import { Window, type HTMLElement, type HTMLInputElement } from 'happy-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { createWebApp, resolveCatalogEdgeUrl } from '../src/index.js';

afterEach(() => vi.unstubAllEnvs());

it('validates the operator-configured Worker origin and never exposes server secrets in Add Work HTML', async () => {
  expect(resolveCatalogEdgeUrl('  https://edge.example/ ')).toBe('https://edge.example');
  expect(resolveCatalogEdgeUrl('http://localhost:8787/')).toBe('http://localhost:8787');
  for (const bad of [
    'javascript:alert(1)', 'http://edge.example', 'https://user:pass@edge.example', 'https://edge.example/subpath',
    'https://edge.example/?key=secret', 'https://edge.example/#fragment', 'https://edge.example\\x',
  ]) expect(() => resolveCatalogEdgeUrl(bad)).toThrow('CATALOG_EDGE_URL');

  vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
  vi.stubEnv('CATALOG_EDGE_HMAC_SECRET', 'must-not-appear');
  const options = { allowLiveFetch: false, seedDemo: true };
  const request = { headers: { accept: 'text/html' } };
  const guest = await createWebApp({ ...options, defaultUserHandle: null }).request('/works/search', request);
  expect(await guest.text()).not.toContain('data-catalog-edge-url="');
  const owner = await createWebApp({ ...options, defaultUserHandle: 'lin' }).request('/works/search', request);
  const html = await owner.text();
  expect(html).toContain('data-catalog-edge-url="https://edge.example"');
  expect(html).not.toContain('must-not-appear');
});

it('routes Steam and timed-out browser providers to the Worker, preserving BYOK and local overlay, and gracefully skips edge providers when CATALOG_EDGE_URL is unset', async () => {
  vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
  const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
  const legacy = await app.request('/works/catalog-search?q=Fallback&providers=bangumi');
  expect(legacy.status).toBe(410);
  expect(await legacy.json()).toMatchObject({ error: 'catalog_search_removed' });

  const win = new Window({ url: 'https://touched.page/works/search?hl=en' });
  try {
    win.localStorage.setItem('tp-catalog-byok-v1', JSON.stringify({ tmdbToken: 'tmdb-byok', googleBooksKey: 'books-byok' }));
    const html = await (await app.request('/works/search?hl=en', { headers: { accept: 'text/html' } })).text();
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const steam = {
      namespace: 'steam', externalId: '12', canonicalUrl: 'https://store.steampowered.com/app/12/',
      title: 'Edge Game', mediaType: 'game', isNsfw: false, catalogSig: 'signed-candidate-test',
    };
    const bangumi = {
      namespace: 'bangumi', externalId: '34', canonicalUrl: 'https://bgm.tv/subject/34',
      title: 'Fallback Novel', mediaType: 'book', isNsfw: false,
    };
    let edgeAvailable = true;
    win.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      const target = new URL(url, 'https://touched.page');
      if (target.pathname === '/works/search') return Response.json({ works: [] });
      if (target.pathname === '/works/catalog-search') throw new Error('No legacy fallback in edge mode');
      if (target.pathname === '/works/catalog-overlay') {
        const { keys } = JSON.parse(String(init?.body));
        expect(keys).toEqual(expect.arrayContaining(['steam:12', 'bangumi:34']));
        return Response.json({ overlay: { 'steam:12': { existingPublicId: 'edgegame', inLibrary: false, isNsfw: true } } });
      }
      if (target.pathname === '/works/catalog-materialize') {
        return Response.json({ ok: true, canonicalPath: '/works/edgegame' });
      }
      switch (target.hostname) {
        case 'edge.example':
          if (!edgeAvailable || target.pathname === '/v1/igdb/search') return Response.json({}, { status: 503 });
          return Response.json({
            candidates: target.pathname === '/v1/steam/search' ? [steam] : [bangumi],
            degradedProviders: [],
          });
        case 'api.bgm.tv':
          if (!edgeAvailable) throw new Error('direct provider unavailable');
          return new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
          });
        case 'www.googleapis.com':
          return Response.json({ totalItems: 0 });
        default:
          return Response.json({ results: [] });
      }
    }) as unknown as typeof win.fetch;
    win.document.write(html);
    const doc = win.document;
    const form = doc.querySelector('[data-works-search-form]')!;
    const query = doc.querySelector<HTMLInputElement>('[data-ws-search-input]')!;
    const submit = () => form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
    query.value = 'Test & Game';
    submit();
    await vi.waitFor(() => expect(doc.querySelectorAll('[data-ws-external-results] .tp-catalog-row')).toHaveLength(2), { timeout: 4000 });

    const edgeCalls = calls.filter(c => c.url.startsWith('https://edge.example/'));
    expect(edgeCalls.map(c => new URL(c.url).pathname)).toEqual(['/v1/steam/search', '/v1/igdb/search', '/v1/fallback/search']);
    expect(new URL(edgeCalls[2].url).searchParams.get('providers')).toBe('bangumi');
    for (const { url, init } of edgeCalls) {
      expect(new URL(url).searchParams.get('q')).toBe('Test & Game');
      expect(url + JSON.stringify(init)).not.toMatch(/tmdb-byok|books-byok/);
      expect(init).toMatchObject({ credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' });
    }
    expect(calls.find(c => c.url.startsWith('https://api.themoviedb.org'))?.init?.headers)
      .toMatchObject({ Authorization: 'Bearer tmdb-byok' });
    expect(calls.find(c => c.url.startsWith('https://www.googleapis.com'))?.url).toContain('key=books-byok');
    const row = doc.querySelector('[data-catalog-namespace="steam"]');
    expect(row?.querySelector('[data-nsfw-badge]')).not.toBeNull();
    row?.querySelector<HTMLElement>('[data-catalog-materialize]')?.click();
    await vi.waitFor(() => expect(row?.querySelector('[data-added="true"]')).not.toBeNull());
    const materialize = calls.find(c => c.url === '/works/catalog-materialize')!;
    expect(JSON.parse(String(materialize.init?.body))).toMatchObject({ isNsfw: false, catalogSig: steam.catalogSig });

    edgeAvailable = false;
    query.value = 'No edge network';
    submit();
    await vi.waitFor(() => expect(doc.querySelector<HTMLElement>('[data-ws-external-loading]')?.hidden).toBe(true));
    expect(calls.some(c => c.url.startsWith('/works/catalog-search'))).toBe(false);
  } finally {
    await win.happyDOM.close();
  }

  // Offline self-hosted node with CATALOG_EDGE_URL unset: runs direct browser providers and gracefully skips Steam/IGDB/fallback with zero /works/catalog-search calls
  vi.stubEnv('CATALOG_EDGE_URL', '');
  const offlineApp = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
  const offWin = new Window({ url: 'https://node.local/works/search?hl=en' });
  try {
    const offHtml = await (await offlineApp.request('/works/search?hl=en', { headers: { accept: 'text/html' } })).text();
    expect(offHtml).not.toContain('data-catalog-edge-url="http');
    const offCalls: string[] = [];
    offWin.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      offCalls.push(url);
      const target = new URL(url, 'https://node.local');
      if (target.pathname === '/works/search') return Response.json({ works: [] });
      if (target.pathname === '/works/catalog-search') throw new Error('Must never call /works/catalog-search');
      if (target.pathname === '/works/catalog-overlay') return Response.json({ overlay: {} });
      if (target.hostname === 'api.bgm.tv') {
        return Response.json({ data: [{ id: 88, type: 4, name: 'Offline Direct Game', name_cn: '离线直连游戏' }] });
      }
      if (target.hostname === 'www.googleapis.com') return Response.json({ totalItems: 0 });
      return Response.json({ results: [] });
    }) as unknown as typeof offWin.fetch;
    offWin.document.write(offHtml);
    const offQuery = offWin.document.querySelector<HTMLInputElement>('[data-ws-search-input]')!;
    offQuery.value = 'Direct';
    offWin.document.querySelector('[data-works-search-form]')!.dispatchEvent(
      new offWin.Event('submit', { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() => expect(offWin.document.querySelectorAll('[data-ws-external-results] .tp-catalog-row')).toHaveLength(1), { timeout: 4000 });
    expect(offCalls.some(u => u.includes('/works/catalog-search'))).toBe(false);
    expect(offCalls.some(u => u.includes('/v1/steam/search'))).toBe(false);
    expect(offWin.document.querySelector<HTMLElement>('[data-ws-external-status]')?.hidden).toBe(true);
  } finally {
    await offWin.happyDOM.close();
  }
}, 10_000);
