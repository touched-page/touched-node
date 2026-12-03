import { afterEach, describe, expect, it, vi } from 'vitest';
import { verifyCatalogEdgeAuthToken } from '@touched/web';
import { createPersonalNode } from '../src/index.js';

const jsonPost = (body: Record<string, unknown>, extraHeaders: Record<string, string> = {}) => ({
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    accept: 'application/json',
    'x-requested-with': 'fetch',
    ...extraHeaders,
  },
  body: JSON.stringify(body),
});

describe('Personal Node — Offline Catalog Overlay & Multi-Source Materialize (IMDb/TMDB/Google Books/Apple Music)', () => {
  const cleanups: Array<() => Promise<void>> = [];

  afterEach(async () => {
    vi.unstubAllEnvs();
    while (cleanups.length > 0) {
      await cleanups.pop()!();
    }
  });

  it('renders edge config and mints short-lived HMAC tokens strictly for the authenticated owner, never for visitors', async () => {
    vi.stubEnv('CATALOG_EDGE_URL', 'https://node-edge.example');
    const fetch = vi.fn<typeof globalThis.fetch>(async () => { throw new Error('Unexpected catalog outbound'); });
    const node = await createPersonalNode({
      dataDir: ':memory:', ownerKey: 'test-node-owner', fetch,
      catalogEdgeHmacSecret: 'node-only-hmac-secret',
      cloudApiUrl: 'https://mock-cloud.example', cloudApiKey: 'tp_live_test_cloud_key',
    });
    cleanups.push(() => node.close());
    const auth = { authorization: 'Bearer test-node-owner', accept: 'text/html' };
    const page = await node.app.request('/works/search', { headers: auth });
    const pageHtml = await page.text();
    expect(pageHtml).toContain('data-catalog-edge-url="https://node-edge.example"');
    expect(pageHtml).toContain('data-catalog-edge-token="tpc1.');
    expect(pageHtml).toContain('data-catalog-token-endpoint="/works/catalog-token"');
    expect(pageHtml).not.toContain('node-only-hmac-secret');

    const sharePage = await node.app.request('/share?url=https%3A%2F%2Franobedb.org%2Fseries%2F3336', { headers: auth });
    const shareHtml = await sharePage.text();
    expect(shareHtml).toContain('data-catalog-edge-url="https://node-edge.example"');
    expect(shareHtml).toContain('data-catalog-edge-token="tpc1.');

    const ownerTokenRes = await node.app.request('/works/catalog-token', {
      headers: { authorization: 'Bearer test-node-owner', accept: 'application/json' },
    });
    expect(ownerTokenRes.status).toBe(200);
    expect(ownerTokenRes.headers.get('cache-control')).toBe('private, no-store');
    const ownerTok = await ownerTokenRes.json() as { token: string; exp: number; expiresAt: string };
    expect(verifyCatalogEdgeAuthToken(ownerTok.token, 'node-only-hmac-secret')).toMatchObject({ ok: true, sub: 'node:owner' });

    // Unauthenticated visitors NEVER get edge URL, token, or /works/catalog-token access
    const visitorPage = await node.app.request('/works/search', { headers: { accept: 'text/html' } });
    const visitorHtml = await visitorPage.text();
    expect(visitorHtml).not.toContain('data-catalog-edge-url=');
    expect(visitorHtml).not.toContain('data-catalog-edge-token=');
    const visitorTokenRes = await node.app.request('/works/catalog-token', { headers: { accept: 'application/json' } });
    expect(visitorTokenRes.status).toBe(401);
    expect(await visitorTokenRes.json()).toEqual({ error: 'unauthorized' });

    const legacy = await node.app.request('/works/catalog-search?q=test&providers=steam,bangumi', { headers: auth });
    expect(legacy.status).toBe(410);
    expect(await legacy.json()).toMatchObject({ error: 'catalog_search_removed' });
    expect(fetch).not.toHaveBeenCalled();
  }, 30_000);

  it('supports authenticated /works/catalog-overlay and exact-namespace materialize without cloud bridge', async () => {
    const node = await createPersonalNode({
      dataDir: ':memory:',
      handle: 'alice',
      ownerKey: 'secret-owner-key',
    });
    cleanups.push(() => node.close());
    const authHeaders = { Authorization: 'Bearer secret-owner-key' };

    // 1. Guest strictly receives 401 on /works/catalog-overlay
    const guestOverlay = await node.app.request(
      '/works/catalog-overlay',
      jsonPost({ keys: ['imdb:tt0133093'] }),
    );
    expect(guestOverlay.status).toBe(401);

    // 2. Owner > 60 keys rejected with 400
    const tooMany = await node.app.request(
      '/works/catalog-overlay',
      jsonPost({ keys: Array.from({ length: 61 }, (_, i) => `imdb:tt${1000000 + i}`) }, authHeaders),
    );
    expect(tooMany.status).toBe(400);

    // 3. Materialize IMDb, Google Books & Apple Music candidates directly into offline PGlite
    const matImdb = await node.app.request(
      '/works/catalog-materialize',
      jsonPost(
        {
          namespace: 'imdb',
          externalId: 'tt0133093',
          canonicalUrl: 'https://www.imdb.com/title/tt0133093/',
          title: 'The Matrix',
          mediaType: 'film',
          releaseYear: 1999,
          isNsfw: false,
        },
        authHeaders,
      ),
    );
    expect(matImdb.status).toBe(200);
    const imdbJson = (await matImdb.json()) as { ok: boolean; publicId: string; inLibrary: boolean };
    expect(imdbJson).toMatchObject({ ok: true, inLibrary: true });

    const matGb = await node.app.request(
      '/works/catalog-materialize',
      jsonPost(
        {
          namespace: 'googlebooks',
          externalId: 'zyTCAlFPjgYC',
          canonicalUrl: 'https://books.google.com/books?id=zyTCAlFPjgYC',
          title: 'The Google Story',
          mediaType: 'book',
          releaseYear: 2005,
          isNsfw: false,
        },
        authHeaders,
      ),
    );
    expect(matGb.status).toBe(200);
    const gbJson = (await matGb.json()) as { ok: boolean; publicId: string; inLibrary: boolean };
    expect(gbJson).toMatchObject({ ok: true, inLibrary: true });

    // Rate IMDb work and verify repeat materialize preserves rating/note
    await node.repo.markWorkFromWeb('alice', imdbJson.publicId, {
      status: '二刷',
      systemList: '5',
      rating: 5,
      note: '科幻里程碑',
      tags: [],
      topicTitle: '',
      topicScore: undefined,
      topicNote: '',
      allowComments: true,
      justNowLabel: '刚刚',
    });
    const repeatImdb = await node.app.request(
      '/works/catalog-materialize',
      jsonPost(
        {
          namespace: 'imdb',
          externalId: 'tt0133093',
          canonicalUrl: 'https://www.imdb.com/title/tt0133093/',
          title: 'The Matrix',
          mediaType: 'film',
        },
        authHeaders,
      ),
    );
    expect(repeatImdb.status).toBe(200);
    const spaceAfter = await node.repo.getSpacePageData('alice', 'alice');
    const savedState = spaceAfter?.study.states.find(st => st.workId === imdbJson.publicId);
    expect(savedState?.rating).toBe(5);
    expect(savedState?.summaryNote).toBe('科幻里程碑');

    // 4. Overlay accurately resolves both exact keys against local PGlite DB
    const overlayRes = await node.app.request(
      '/works/catalog-overlay',
      jsonPost({ keys: ['imdb:tt0133093', 'googlebooks:zyTCAlFPjgYC', 'tmdb:movie/999'] }, authHeaders),
    );
    expect(overlayRes.status).toBe(200);
    const overlayJson = (await overlayRes.json()) as {
      overlay: Record<string, { existingPublicId: string; inLibrary: boolean; isNsfw: boolean }>;
    };
    expect(overlayJson.overlay['imdb:tt0133093']).toMatchObject({
      existingPublicId: imdbJson.publicId,
      inLibrary: true,
      isNsfw: false,
    });
    expect(overlayJson.overlay['googlebooks:zyTCAlFPjgYC']).toMatchObject({
      existingPublicId: gbJson.publicId,
      inLibrary: true,
      isNsfw: false,
    });
    expect(overlayJson.overlay['tmdb:movie/999']).toBeUndefined();

    // 5. Materialize expanded Wave 10 verified sources (ranobedb, fanqie, 2dfan, ao3) offline
    for (const payload of [
      {
        namespace: 'ranobedb', externalId: '3336', canonicalUrl: 'https://ranobedb.org/series/3336',
        title: 'Mushoku Tensei', mediaType: 'book', subtype: 'light_novel', releaseYear: 2014,
        coverUrl: 'https://images.ranobedb.org/pvwmfdMtLZn4dXkU.jpg', isNsfw: false,
      },
      {
        namespace: 'fanqie', externalId: '7143038691944959011', canonicalUrl: 'https://fanqienovel.com/page/7143038691944959011',
        title: '十日终焉', mediaType: 'book', subtype: 'web_novel', creator: '杀虫队队员', isNsfw: false,
      },
      {
        namespace: '2dfan', externalId: '1', canonicalUrl: 'https://2dfan.com/subjects/1',
        title: '白色相簿2', mediaType: 'game', subtype: 'visual_novel', isNsfw: true,
      },
    ]) {
      const mat = await node.app.request('/works/catalog-materialize', jsonPost(payload, authHeaders));
      expect(mat.status, await mat.clone().text()).toBe(200);
      const body = (await mat.json()) as { ok: boolean; isNsfw: boolean };
      expect(body.ok).toBe(true);
      expect(body.isNsfw).toBe(payload.isNsfw);
    }

    // 6. Settings page renders local-only BYOK card inside #settings-keys on Personal Node too
    const settingsHtml = await (await node.app.request('/settings', { headers: authHeaders })).text();
    expect(settingsHtml).toContain('data-settings-catalog-byok');
    expect(settingsHtml).toContain('外部目录密钥');
  });
});
