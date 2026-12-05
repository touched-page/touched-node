import { Window, type HTMLElement, type HTMLInputElement, type HTMLSelectElement } from 'happy-dom';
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
  const guestHtml = await guest.text();
  expect(guestHtml).not.toContain('data-catalog-edge-url="');
  expect(guestHtml).not.toContain('data-catalog-edge-token="');
  const owner = await createWebApp({ ...options, defaultUserHandle: 'lin' }).request('/works/search', request);
  expect(owner.headers.get('cache-control')).toBe('private, no-store');
  const html = await owner.text();
  expect(html).toContain('data-catalog-edge-url="https://edge.example"');
  expect(html).toContain('data-catalog-edge-token="tpc1.');
  expect(html).toContain('data-catalog-token-endpoint="/works/catalog-token"');
  expect(html).not.toContain('must-not-appear');
});

it('routes Steam, keyless providers, and timed-out browser providers to the Worker, preserving BYOK and local overlay, and gracefully skips edge providers when CATALOG_EDGE_URL is unset', async () => {
  vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
  vi.stubEnv('CATALOG_EDGE_HMAC_SECRET', 'client-test-hmac-secret');
  const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
  const legacy = await app.request('/works/catalog-search?q=Fallback&providers=bangumi');
  expect(legacy.status).toBe(410);
  expect(await legacy.json()).toMatchObject({ error: 'catalog_search_removed' });

  const win = new Window({ url: 'https://touched.page/works/search?hl=en' });
  try {
    win.localStorage.setItem('tp-catalog-byok-v1', JSON.stringify({ tmdbToken: 'tmdb-byok', googleBooksKey: 'books-byok' }));
    const html = await (await app.request('/works/search?hl=en', { headers: { accept: 'text/html' } })).text();
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const steam = { namespace: 'steam', externalId: '12', canonicalUrl: 'https://store.steampowered.com/app/12/', title: 'Edge Game', mediaType: 'game', isNsfw: false, catalogSig: 'signed-candidate-test' };
    const ranobedb = { namespace: 'ranobedb', externalId: '101', canonicalUrl: 'https://ranobedb.org/series/101', title: 'Keyless Light Novel', mediaType: 'book', subtype: 'light_novel', isNsfw: false };
    const bangumi = { namespace: 'bangumi', externalId: '34', canonicalUrl: 'https://bgm.tv/subject/34', title: 'Fallback Novel', mediaType: 'book', isNsfw: false };
    let edgeAvailable = true;
    const overlaidKeys: string[] = [];
    win.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      const target = new URL(url, 'https://touched.page');
      if (target.pathname === '/works/search') return Response.json({ works: [] });
      if (target.pathname === '/works/catalog-search') throw new Error('No legacy fallback in edge mode');
      if (target.pathname === '/works/catalog-overlay') {
        const { keys } = JSON.parse(String(init?.body));
        overlaidKeys.push(...keys);
        return Response.json({ overlay: keys.includes('steam:12') ? { 'steam:12': { existingPublicId: 'edgegame', inLibrary: false, isNsfw: true } } : {} });
      }
      if (target.pathname === '/works/catalog-materialize') return Response.json({ ok: true, canonicalPath: '/works/edgegame' });
      switch (target.hostname) {
        case 'edge.example':
          if (!edgeAvailable || target.pathname === '/v1/igdb/search') return Response.json({}, { status: 503 });
          if (target.pathname === '/v1/xbox/search') return Response.json({ candidates: [], providersUsed: ['xbox'], degradedProviders: [], cached: false });
          if (target.pathname === '/v1/keyless/search') {
            const providers = (target.searchParams.get('providers') || '').split(',');
            return Response.json({ candidates: providers.includes('ranobedb') ? [ranobedb] : [], providersUsed: providers, degradedProviders: [], cached: false });
          }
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
        case 'graphql.anilist.co': return Response.json({ data: { Page: { media: [] } } });
        case 'neodb.social': return Response.json({ data: [] });
        default: return Response.json({ results: [] });
      }
    }) as unknown as typeof win.fetch;
    win.document.write(html);
    const doc = win.document;
    const form = doc.querySelector('[data-works-search-form]')!;
    const query = doc.querySelector<HTMLInputElement>('[data-ws-search-input]')!;
    const submit = () => form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
    query.value = 'Test & Game';
    submit();
    await vi.waitFor(() => expect(doc.querySelectorAll('[data-ws-external-results] .tp-catalog-row')).toHaveLength(3), { timeout: 7000 });
    expect(overlaidKeys).toEqual(expect.arrayContaining(['steam:12', 'ranobedb:101', 'bangumi:34']));

    const edgeCalls = calls.filter(c => c.url.startsWith('https://edge.example/'));
    expect(edgeCalls.map(c => new URL(c.url).pathname)).toEqual(['/v1/steam/search', '/v1/igdb/search', '/v1/xbox/search', '/v1/keyless/search', '/v1/keyless/search', '/v1/fallback/search']);
    const keylessProviders = edgeCalls.filter(c => new URL(c.url).pathname === '/v1/keyless/search').map(c => new URL(c.url).searchParams.get('providers') || '');
    expect(keylessProviders.some(p => p.split(',').includes('erogamescape'))).toBe(true);
    expect(keylessProviders.some(p => p.split(',').includes('douban'))).toBe(true);
    expect(keylessProviders.some(p => p.includes('ranobedb'))).toBe(true);
    expect(new URL(edgeCalls[5].url).searchParams.get('providers')).toBe('bangumi');
    for (const { url, init } of edgeCalls) {
      expect(new URL(url).searchParams.get('q')).toBe('Test & Game');
      expect(url + JSON.stringify(init)).not.toMatch(/tmdb-byok|books-byok/);
      expect(init).toMatchObject({ credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' });
      expect((init?.headers as Record<string, string>)?.Authorization).toMatch(/^Bearer tpc1\./);
    }
    expect(calls.find(c => c.url.startsWith('https://api.themoviedb.org'))?.init?.headers)
      .toMatchObject({ Authorization: 'Bearer tmdb-byok' });
    expect(calls.find(c => c.url.startsWith('https://www.googleapis.com'))?.url).toContain('key=books-byok');
    const ranobeRow = doc.querySelector('[data-catalog-namespace="ranobedb"]');
    expect(ranobeRow?.querySelector('.tp-catalog-source-badge svg')?.getAttribute('data-badge-monogram')).toBe('RN');
    expect(ranobeRow?.textContent).toContain('Light Novel');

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

  // Offline self-hosted node with CATALOG_EDGE_URL unset: runs direct browser providers and gracefully skips Steam/IGDB/keyless/fallback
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
      if (target.hostname === 'graphql.anilist.co') return Response.json({ data: { Page: { media: [] } } });
      if (target.hostname === 'neodb.social') return Response.json({ data: [] });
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
    expect(offCalls.some(u => u.includes('/v1/keyless/search'))).toBe(false);
    expect(offWin.document.querySelector<HTMLElement>('[data-ws-external-status]')?.hidden).toBe(true);
  } finally {
    await offWin.happyDOM.close();
  }
}, 15_000);

it('supports smart URL-paste extraction on /works/search for verified, personal/unverified, and challenge_blocked URLs', async () => {
  vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
  vi.stubEnv('CATALOG_EDGE_HMAC_SECRET', 'extract-client-test-secret');
  const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
  const win = new Window({ url: 'https://touched.page/works/search?hl=en' });
  try {
    const html = await (await app.request('/works/search?hl=en', { headers: { accept: 'text/html' } })).text();
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    win.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      const target = new URL(url, 'https://touched.page');
      if (target.pathname === '/works/search') return Response.json({ works: [] });
      if (target.pathname === '/works/catalog-overlay') return Response.json({ overlay: {} });
      if (target.pathname === '/works/catalog-materialize') return Response.json({ ok: true, publicId: 'qidian12', canonicalPath: '/works/qidian12' });
      if (target.pathname === '/works/create') return Response.json({ ok: true, work: { id: 'indie42x' }, redirectUrl: '/@lin?tab=library&work=indie42x' });
      if (target.hostname === 'edge.example' && target.pathname === '/v1/extract') {
        const body = JSON.parse(String(init?.body || '{}'));
        if (body.url === 'https://book.qidian.com/info/1036370336/') {
          return Response.json({
            ok: true, status: 'ok',
            source: { namespace: 'qidian', externalId: '1036370336', url: body.url, verified: true },
            candidate: {
              namespace: 'qidian', externalId: '1036370336', canonicalUrl: body.url,
              title: 'Lord of the Mysteries', altTitles: { 'zh-CN': ['诡秘之主'] },
              mediaType: 'book', subtype: 'web_novel', creator: 'Cuttlefish', releaseYear: 2018,
              coverUrl: 'https://bookcover.yuewen.com/qdbimg/180', isNsfw: false, catalogSig: 'sig-qidian-1',
            },
          });
        }
        if (body.url === 'https://indie-blog.example/post/42') {
          return Response.json({
            ok: true, status: 'ok',
            source: { namespace: 'web', externalId: 'indie-42', url: body.url, verified: false },
            candidate: {
              namespace: 'web', externalId: 'indie-42', canonicalUrl: body.url,
              title: 'Indie Essay', mediaType: 'book', subtype: 'novel', creator: 'Author', isNsfw: false,
            },
          });
        }
        return Response.json({
          ok: false, status: 'challenge_blocked',
          source: { namespace: 'web', externalId: 'blk-99', url: body.url, verified: false },
          reason: 'cloudflare_challenge',
        }, { status: 400 });
      }
      return Response.json({}, { status: 404 });
    }) as unknown as typeof win.fetch;

    win.document.write(html);
    const doc = win.document;
    const input = doc.querySelector<HTMLInputElement>('[data-ws-search-input]')!;
    const form = doc.querySelector('[data-works-search-form]')!;

    // 1. Pasting a verified URL automatically triggers /v1/extract + overlay + alt title + materialize with catalogSig
    input.value = 'https://book.qidian.com/info/1036370336/';
    input.dispatchEvent(new win.Event('paste', { bubbles: true }));
    await vi.waitFor(() => expect(doc.querySelectorAll('[data-ws-external-results] .tp-catalog-row')).toHaveLength(1));

    const extractCall = calls.find(c => c.url === 'https://edge.example/v1/extract')!;
    expect(extractCall.init).toMatchObject({ method: 'POST', mode: 'cors', credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer' });
    expect((extractCall.init?.headers as Record<string, string>)?.Authorization).toMatch(/^Bearer tpc1\./);
    expect(doc.querySelector('[data-ws-external-title]')?.textContent).toBe('Parsed from URL');
    expect(doc.querySelector('.tp-catalog-alt-title')?.textContent).toBe('诡秘之主');
    expect(doc.querySelector('.tp-catalog-personal-tag')).toBeNull();
    expect(doc.querySelector('[data-catalog-link-existing]')).not.toBeNull();
    expect(doc.querySelector('[data-ws-external-results]')?.textContent).toContain('Web Novel');
    doc.querySelector<HTMLElement>('[data-catalog-materialize]')?.click();
    await vi.waitFor(() => expect(doc.querySelector('[data-ws-external-results] [data-added="true"]')?.getAttribute('href')).toBe('/works/qidian12'));
    const matBody = JSON.parse(String(calls.find(c => c.url === '/works/catalog-materialize')?.init?.body || '{}'));
    expect(matBody.catalogSig).toBe('sig-qidian-1');

    // 2. Personal/unverified URL renders Personal link tag, omits Link existing, and saves via /works/create with skipLiveFetch: true
    input.value = 'https://indie-blog.example/post/42';
    form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(doc.querySelector('.tp-catalog-personal-tag')?.textContent).toBe('Personal link'));
    expect(doc.querySelector('[data-catalog-link-existing]')).toBeNull();
    doc.querySelector<HTMLElement>('[data-catalog-materialize]')?.click();
    await vi.waitFor(() => expect(doc.querySelector('[data-ws-external-results] [data-added="true"]')?.getAttribute('href')).toBe('/works/indie42x'));
    const createBody = JSON.parse(String(calls.find(c => c.url === '/works/create')?.init?.body || '{}'));
    expect(createBody).toMatchObject({ title: 'Indie Essay', sourceUrl: 'https://indie-blog.example/post/42', skipLiveFetch: true });

    // 3. challenge_blocked shows calm notice + 1-click button switching to Manual Create with sourceUrl prefilled
    input.value = 'https://protected.example/item/99';
    form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(doc.querySelector('[data-ws-extract-notice]')).not.toBeNull());
    const switchBtn = doc.querySelector<HTMLElement>('[data-ws-switch-create-url]')!;
    expect(switchBtn.getAttribute('data-ws-switch-create-url')).toBe('https://protected.example/item/99');
    switchBtn.click();
    expect(doc.querySelector<HTMLElement>('[data-ws-panel="create"]')?.hidden).toBe(false);
    expect(doc.querySelector<HTMLInputElement>('input[name="sourceUrl"]')?.value).toBe('https://protected.example/item/99');
    expect(doc.querySelector<HTMLInputElement>('[data-add-work-title-input]')?.value).toBe('');
  } finally {
    await win.happyDOM.close();
  }
}, 10_000);

it('auto-extracts metadata on Mobile PWA /share via CATALOG_EDGE_URL, enforces NSFW no-proxy veil, supports paste, and falls back gracefully', async () => {
  vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
  vi.stubEnv('CATALOG_EDGE_HMAC_SECRET', 'share-client-test-secret');
  const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
  const targetUrl = 'https://www.dlsite.com/maniax/work/=/product_id/RJ01234567.html';

  // 1. Initial load with ?url=... + NSFW candidate
  const html = await (await app.request(`/share?hl=en&url=${encodeURIComponent(targetUrl)}`)).text();
  expect(html).toContain('data-catalog-edge-url="https://edge.example"');
  const win1 = new Window({ url: `https://touched.page/share?hl=en&url=${encodeURIComponent(targetUrl)}` });
  try {
    const shareCalls: Array<{ url: string; init?: RequestInit }> = [];
    win1.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      shareCalls.push({ url, init });
      if (url === 'https://edge.example/v1/extract') {
        return Response.json({
          ok: true, status: 'ok',
          source: { namespace: 'dlsite', externalId: 'RJ01234567', url: targetUrl, verified: true },
          candidate: {
            namespace: 'dlsite', externalId: 'RJ01234567', canonicalUrl: targetUrl,
            title: 'Midnight Rain', altTitles: { ja: ['真夜中の雨'] },
            mediaType: 'game', subtype: 'visual_novel', creator: 'Circle Night', releaseYear: 2024,
            coverUrl: 'https://img.dlsite.jp/rj01234567.jpg', isNsfw: true,
          },
        });
      }
      return Response.json({}, { status: 404 });
    }) as unknown as typeof win1.fetch;
    win1.document.write(html);
    const doc = win1.document;
    await vi.waitFor(() => expect(doc.querySelector<HTMLInputElement>('[data-pwa-share-title-input]')?.value).toBe('Midnight Rain'));
    expect(shareCalls[0].init).toMatchObject({ method: 'POST', mode: 'cors', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' });
    expect((shareCalls[0].init?.headers as Record<string, string>)?.Authorization).toMatch(/^Bearer tpc1\./);
    expect(doc.querySelector<HTMLSelectElement>('[data-pwa-share-media-select]')?.value).toBe('game');
    expect(doc.querySelector<HTMLInputElement>('[data-pwa-share-creator-input]')?.value).toBe('Circle Night');
    expect(doc.querySelector<HTMLInputElement>('[data-pwa-share-year-input]')?.value).toBe('2024');
    expect(doc.querySelector<HTMLInputElement>('[data-pwa-share-orig-title-input]')?.value).toBe('真夜中の雨');
    expect(doc.querySelector<HTMLInputElement>('[data-pwa-share-nsfw-input]')?.checked).toBe(true);
    const posterWrap = doc.querySelector<HTMLElement>('[data-pwa-share-preview-poster-wrap]')!;
    const previewImg = doc.querySelector<HTMLImageElement>('[data-pwa-share-preview-img]')!;
    expect(posterWrap.classList.contains('is-nsfw-blurred')).toBe(true);
    expect(posterWrap.getAttribute('data-nsfw-cover')).toBe('1');
    expect(previewImg.getAttribute('src')).toBe('https://img.dlsite.jp/rj01234567.jpg');
    expect(previewImg.getAttribute('src')).not.toContain('/api/proxy/image');
    expect(previewImg.getAttribute('data-no-proxy')).toBe('1');
    expect(previewImg.getAttribute('data-nsfw-img')).toBe('1');
    expect(previewImg.getAttribute('referrerpolicy')).toBe('no-referrer');
  } finally {
    await win1.happyDOM.close();
  }

  // 2. Paste trigger on empty /share + challenge_blocked calm fallback
  const emptyHtml = await (await app.request('/share?hl=en')).text();
  const win2 = new Window({ url: 'https://touched.page/share?hl=en' });
  try {
    win2.fetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body || '{}'));
      if (body.url === 'https://bgm.tv/subject/400602') {
        return Response.json({
          ok: true, status: 'ok',
          source: { namespace: 'bangumi', externalId: '400602', url: body.url, verified: true },
          candidate: {
            namespace: 'bangumi', externalId: '400602', canonicalUrl: body.url,
            title: 'Frieren', mediaType: 'film', subtype: 'anime', isNsfw: false,
          },
        });
      }
      return Response.json({
        ok: false, status: 'challenge_blocked',
        source: { namespace: 'web', externalId: 'blk', url: body.url, verified: false },
      }, { status: 502 });
    }) as unknown as typeof win2.fetch;
    win2.document.write(emptyHtml);
    const doc = win2.document;
    const urlInput = doc.querySelector<HTMLInputElement>('[data-pwa-share-url-input]')!;
    urlInput.value = 'https://bgm.tv/subject/400602';
    urlInput.dispatchEvent(new win2.Event('paste', { bubbles: true }));
    await vi.waitFor(() => expect(doc.querySelector<HTMLInputElement>('[data-pwa-share-title-input]')?.value).toBe('Frieren'));
    expect(doc.querySelector<HTMLSelectElement>('[data-pwa-share-media-select]')?.value).toBe('anime');

    urlInput.value = 'https://blocked.example/work/1';
    urlInput.dispatchEvent(new win2.Event('paste', { bubbles: true }));
    await vi.waitFor(() => expect(doc.querySelector<HTMLElement>('[data-pwa-share-enrich-status]')?.hidden).toBe(false));
    expect(doc.querySelector<HTMLElement>('[data-pwa-share-enrich-status]')?.textContent).toContain('Could not read page metadata');
  } finally {
    await win2.happyDOM.close();
  }

  // 3. When CATALOG_EDGE_URL is unset, /share skips /v1/extract completely
  vi.stubEnv('CATALOG_EDGE_URL', '');
  const offApp = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
  const offHtml = await (await offApp.request(`/share?hl=en&url=${encodeURIComponent('https://example.org/book/1')}`)).text();
  expect(offHtml).not.toContain('data-catalog-edge-url=');
  const win3 = new Window({ url: 'https://touched.page/share?hl=en' });
  try {
    const offFetch = vi.fn();
    win3.fetch = offFetch as unknown as typeof win3.fetch;
    win3.document.write(offHtml);
    await new Promise(r => setTimeout(r, 30));
    expect(offFetch).not.toHaveBeenCalled();
  } finally {
    await win3.happyDOM.close();
  }
}, 10_000);

it('serves /works/catalog-token only to signed-in users, refreshes once on 401 with single-flight dedup, and shows localized guest URL hint with zero edge calls', async () => {
  vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
  vi.stubEnv('CATALOG_EDGE_HMAC_SECRET', 'refresh-test-secret');

  const guestApp = createWebApp({ defaultUserHandle: null, allowLiveFetch: false, seedDemo: true });
  const guestTokRes = await guestApp.request('/works/catalog-token');
  expect(guestTokRes.status).toBe(401);
  expect(guestTokRes.headers.get('cache-control')).toBe('private, no-store');

  const ownerApp = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
  const ownerTokRes = await ownerApp.request('/works/catalog-token');
  expect(ownerTokRes.status).toBe(200);
  expect(ownerTokRes.headers.get('cache-control')).toBe('private, no-store');
  const ownerTokJson = await ownerTokRes.json() as { token: string; exp: number; expiresAt: string };
  expect(ownerTokJson.token.startsWith('tpc1.')).toBe(true);
  expect(ownerTokJson.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));

  // 1. 401 auto-refresh ONCE + retry ONCE on /works/search URL extract
  const html = await (await ownerApp.request('/works/search?hl=en', { headers: { accept: 'text/html' } })).text();
  const win = new Window({ url: 'https://touched.page/works/search?hl=en' });
  try {
    let tokenRefreshCalls = 0;
    let extractAttempts = 0;
    const seenAuthHeaders: string[] = [];
    win.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const target = new URL(url, 'https://touched.page');
      if (target.pathname === '/works/catalog-token') {
        tokenRefreshCalls += 1;
        return Response.json({ token: 'tpc1.refreshed.token', exp: Math.floor(Date.now() / 1000) + 900, expiresAt: new Date(Date.now() + 900_000).toISOString() });
      }
      if (target.pathname === '/works/catalog-overlay') return Response.json({ overlay: {} });
      if (target.pathname === '/works/search') return Response.json({ works: [] });
      if (target.hostname === 'edge.example' && target.pathname === '/v1/extract') {
        extractAttempts += 1;
        const auth = (init?.headers as Record<string, string>)?.Authorization || '';
        seenAuthHeaders.push(auth);
        if (auth !== 'Bearer tpc1.refreshed.token') return Response.json({ error: 'unauthorized' }, { status: 401 });
        return Response.json({
          ok: true, status: 'ok',
          source: { namespace: 'ranobedb', externalId: '2516', url: 'https://ranobedb.org/series/2516', verified: true },
          candidate: { namespace: 'ranobedb', externalId: '2516', canonicalUrl: 'https://ranobedb.org/series/2516', title: 'Refreshed Extract Title', mediaType: 'book', subtype: 'light_novel', isNsfw: false },
        });
      }
      return Response.json({}, { status: 404 });
    }) as unknown as typeof win.fetch;

    win.document.write(html);
    const input = win.document.querySelector<HTMLInputElement>('[data-ws-search-input]')!;
    input.value = 'https://ranobedb.org/series/2516';
    input.dispatchEvent(new win.Event('paste', { bubbles: true }));
    await vi.waitFor(() => expect(win.document.querySelector('[data-ws-external-results]')?.textContent).toContain('Refreshed Extract Title'));
    expect(tokenRefreshCalls).toBe(1);
    expect(extractAttempts).toBe(2);
    expect(seenAuthHeaders[0]).toMatch(/^Bearer tpc1\./);
    expect(seenAuthHeaders[1]).toBe('Bearer tpc1.refreshed.token');
  } finally {
    await win.happyDOM.close();
  }

  // 2. Guest pasting a URL on /works/search shows calm factual localized hint and makes 0 edge requests
  const guestHtml = await (await guestApp.request('/works/search?hl=zh-CN', { headers: { accept: 'text/html' } })).text();
  expect(guestHtml).not.toContain('data-catalog-edge-url=');
  expect(guestHtml).not.toContain('data-catalog-edge-token=');
  const gWin = new Window({ url: 'https://touched.page/works/search?hl=zh-CN' });
  try {
    const guestCalls: string[] = [];
    gWin.fetch = vi.fn(async (input: RequestInfo | URL) => {
      guestCalls.push(String(input));
      return Response.json({ works: [] });
    }) as unknown as typeof gWin.fetch;
    gWin.document.write(guestHtml);
    const gInput = gWin.document.querySelector<HTMLInputElement>('[data-ws-search-input]')!;
    gInput.value = 'https://ranobedb.org/series/2516';
    gInput.dispatchEvent(new gWin.Event('paste', { bubbles: true }));
    await vi.waitFor(() => {
      const hint = gWin.document.querySelector('[data-ws-guest-hint]');
      expect(hint?.getAttribute('data-ws-guest-url-hint')).toBe('1');
      expect(hint?.textContent).toContain('登录后可直接解析链接，或手动新建作品');
    });
    expect(guestCalls.some(u => u.includes('edge.example') || u.includes('/v1/'))).toBe(false);
  } finally {
    await gWin.happyDOM.close();
  }

  // 3. Proactive refresh within 60s of expiry deduplicates across parallel edge requests (single-flight)
  const soonExp = Math.floor(Date.now() / 1000) + 30;
  const staleHtml = html.replace(/data-catalog-edge-token-exp="\d+"/, `data-catalog-edge-token-exp="${soonExp}"`);
  const sfWin = new Window({ url: 'https://touched.page/works/search?hl=en' });
  try {
    let sfTokenCalls = 0;
    const sfEdgeAuths: string[] = [];
    sfWin.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const target = new URL(String(input), 'https://touched.page');
      if (target.pathname === '/works/catalog-token') {
        sfTokenCalls += 1;
        await new Promise(r => setTimeout(r, 15));
        return Response.json({ token: 'tpc1.proactive.fresh', exp: Math.floor(Date.now() / 1000) + 900, expiresAt: new Date(Date.now() + 900_000).toISOString() });
      }
      if (target.pathname === '/works/search') return Response.json({ works: [] });
      if (target.pathname === '/works/catalog-overlay') return Response.json({ overlay: {} });
      if (target.hostname === 'edge.example') {
        sfEdgeAuths.push((init?.headers as Record<string, string>)?.Authorization || '');
        return Response.json({ candidates: [], degradedProviders: [] });
      }
      if (target.hostname === 'api.bgm.tv') return Response.json({ data: [] });
      if (target.hostname === 'www.googleapis.com') return Response.json({ totalItems: 0 });
      if (target.hostname === 'graphql.anilist.co') return Response.json({ data: { Page: { media: [] } } });
      if (target.hostname === 'neodb.social') return Response.json({ data: [] });
      return Response.json({ results: [] });
    }) as unknown as typeof sfWin.fetch;
    sfWin.document.write(staleHtml);
    const sfInput = sfWin.document.querySelector<HTMLInputElement>('[data-ws-search-input]')!;
    sfInput.value = 'Parallel Dedupe';
    sfWin.document.querySelector('[data-works-search-form]')!.dispatchEvent(
      new sfWin.Event('submit', { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() => expect(sfEdgeAuths.length).toBeGreaterThanOrEqual(3), { timeout: 4000 });
    expect(sfTokenCalls).toBe(1);
    expect(sfEdgeAuths.every(h => h === 'Bearer tpc1.proactive.fresh')).toBe(true);
  } finally {
    await sfWin.happyDOM.close();
  }
}, 10_000);
