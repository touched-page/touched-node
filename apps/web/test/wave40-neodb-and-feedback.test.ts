import { Window, type HTMLElement, type HTMLInputElement } from 'happy-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWebApp } from '../src/index.js';
import { isVerifiedImageHostUrl } from '../src/utils/verified-image-hosts.js';
import { isVerifiedSourceUrl, renderSourceBadgeSvg, resolveSourceBadge } from '../src/utils/verified-sources.js';

afterEach(() => vi.unstubAllEnvs());

describe('Wave 40 — NeoDB First-Class Support (Direct CORS, Edge Fallback, URL Paste, PWA /share & Overlay Hints)', () => {
  it('registers neodb as a verified source, verified image host, and renders crisp circular NDB badge', () => {
    expect(isVerifiedSourceUrl('https://neodb.social/book/7OGqnJkxiQZImAxD9aAgMr')).toBe(true);
    expect(isVerifiedSourceUrl('https://www.neodb.social/tv/season/1mXAyR60koQYq5kCM31SjN')).toBe(true);
    expect(isVerifiedImageHostUrl('https://neodb.social/m/item/bangumi/2024/12/22/3body.jpg')).toBe(true);
    expect(isVerifiedImageHostUrl('https://cdn.neodb.social/m/item/cover.jpg')).toBe(true);
    expect(isVerifiedImageHostUrl('http://neodb.social/m/item/cover.jpg')).toBe(false);

    const resolved = resolveSourceBadge({
      namespace: 'neodb',
      externalId: 'book/7OGqnJkxiQZImAxD9aAgMr',
      canonicalUrl: 'https://neodb.social/book/7OGqnJkxiQZImAxD9aAgMr',
    });
    expect(resolved).toMatchObject({
      verified: true,
      namespace: 'neodb',
      displayName: 'NeoDB',
      badge: { label: 'NDB', bg: '#083B66', fg: '#FFFFFF', icon: 'globe' },
    });
    const svg = renderSourceBadgeSvg(resolved.badge);
    expect(svg).toContain('data-badge-monogram="NDB"');
    expect(svg).toContain('#083B66');
  });

  it('searches NeoDB directly via browser CORS, sends verified relatedSourceKeys to overlay, and falls back to catalog-edge when neodb.social is blocked', async () => {
    vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
    vi.stubEnv('CATALOG_EDGE_HMAC_SECRET', 'wave40-neodb-hmac');
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
    const html = await (await app.request('/works/search?hl=zh-CN', { headers: { accept: 'text/html' } })).text();

    let blockDirectNeodb = false;
    const overlaidKeys: string[] = [];
    const calls: string[] = [];
    const win = new Window({ url: 'https://touched.page/works/search?hl=zh-CN' });
    try {
      win.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        calls.push(url);
        const target = new URL(url, 'https://touched.page');
        if (target.pathname === '/works/search') return Response.json({ works: [] });
        if (target.pathname === '/works/catalog-overlay') {
          const parsed = JSON.parse(String(init?.body || '{}')) as { keys?: string[] };
          overlaidKeys.push(...(parsed.keys ?? []));
          return Response.json({
            overlay: (parsed.keys ?? []).includes('steam:367520')
              ? { 'steam:367520': { existingWorkId: 'w-hk', existingPublicId: 'hkslug01', inLibrary: true, isNsfw: false } }
              : {},
          });
        }
        if (target.hostname === 'neodb.social') {
          if (blockDirectNeodb) throw new TypeError('Failed to fetch');
          if (target.pathname === '/api/catalog/search') {
            return Response.json({
              data: [{
                id: 'https://neodb.social/game/5pvs201VxbkldH4LOEtDVt',
                url: '/game/5pvs201VxbkldH4LOEtDVt',
                category: 'game',
                title: 'Hollow Knight',
                display_title: 'Hollow Knight',
                release_date: '2017-02-25',
                developer: ['Team Cherry'],
                cover_image_url: 'https://neodb.social/m/item/doubangame/2024/07/16/hk.jpg',
                localized_title: [{ lang: 'zh-cn', text: '空洞骑士' }, { lang: 'en', text: 'Hollow Knight' }],
                external_resources: [
                  { url: 'https://store.steampowered.com/app/367520' },
                  { url: 'https://eggplant.place/game/untrusted' },
                ],
              }],
            });
          }
        }
        if (target.hostname === 'edge.example') {
          if (target.pathname === '/v1/fallback/search' && target.searchParams.get('providers') === 'neodb') {
            return Response.json({
              candidates: [{
                namespace: 'neodb',
                externalId: 'book/7OGqnJkxiQZImAxD9aAgMr',
                canonicalUrl: 'https://neodb.social/book/7OGqnJkxiQZImAxD9aAgMr',
                title: '三体',
                mediaType: 'book',
                creator: 'Liu Cixin',
                releaseYear: 2008,
                coverUrl: 'https://neodb.social/m/item/bangumi/2024/12/22/3body.jpg',
                isNsfw: false,
                catalogSig: 'edge-neodb-sig',
              }],
              providersUsed: ['neodb'],
              degradedProviders: [],
            });
          }
          return Response.json({ candidates: [], providersUsed: [], degradedProviders: [] });
        }
        if (target.hostname === 'api.bgm.tv') return Response.json({ data: [] });
        if (target.hostname === 'graphql.anilist.co') return Response.json({ data: { Page: { media: [] } } });
        if (target.hostname === 'www.googleapis.com') return Response.json({ totalItems: 0 });
        return Response.json({ results: [] });
      }) as unknown as typeof win.fetch;

      win.document.write(html);
      const doc = win.document;
      const form = doc.querySelector('[data-works-search-form]')!;
      const query = doc.querySelector<HTMLInputElement>('[data-ws-search-input]')!;
      const submit = () => form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));

      // 1. Direct browser CORS NeoDB search + safe verified relatedSourceKeys overlay (untrusted host excluded)
      query.value = 'Hollow Knight';
      submit();
      await vi.waitFor(() => expect(doc.querySelector('[data-catalog-namespace="neodb"]')).not.toBeNull(), { timeout: 4000 });
      const row = doc.querySelector('[data-catalog-namespace="neodb"]')!;
      expect(row.textContent).toContain('空洞骑士');
      expect(row.textContent).toContain('NeoDB');
      expect(row.querySelector('.tp-catalog-source-badge svg')?.getAttribute('data-badge-monogram')).toBe('NDB');
      expect(overlaidKeys).toContain('neodb:game/5pvs201VxbkldH4LOEtDVt');
      expect(overlaidKeys).toContain('steam:367520');
      expect(overlaidKeys.some(k => k.includes('eggplant'))).toBe(false);

      // 2. Simulated blocked/timed-out neodb.social -> automatic fallback to /v1/fallback/search?providers=neodb
      blockDirectNeodb = true;
      query.value = '三体';
      submit();
      await vi.waitFor(
        () => expect(doc.querySelector('[data-catalog-namespace="neodb"]')?.textContent).toContain('三体'),
        { timeout: 4000 },
      );
      expect(calls.some(u => u.includes('/v1/fallback/search') && u.includes('providers=neodb'))).toBe(true);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('extracts pasted NeoDB URL via direct browser CORS when CATALOG_EDGE_URL is unset and enriches /share', async () => {
    vi.stubEnv('CATALOG_EDGE_URL', '');
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
    const searchHtml = await (await app.request('/works/search?hl=zh-CN', { headers: { accept: 'text/html' } })).text();

    const win = new Window({ url: 'https://touched.page/works/search?hl=zh-CN' });
    try {
      win.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        const target = new URL(url, 'https://touched.page');
        if (target.pathname === '/works/search') return Response.json({ works: [] });
        if (target.pathname === '/works/catalog-overlay') return Response.json({ overlay: {} });
        if (target.hostname === 'neodb.social' && target.pathname === '/api/book/7OGqnJkxiQZImAxD9aAgMr') {
          return Response.json({
            uuid: '7OGqnJkxiQZImAxD9aAgMr',
            url: '/book/7OGqnJkxiQZImAxD9aAgMr',
            category: 'book',
            title: '三体',
            display_title: '三体',
            pub_year: 2008,
            author: ['Liu Cixin'],
            cover_image_url: 'https://neodb.social/m/item/bangumi/2024/12/22/3body.jpg',
            localized_title: [{ lang: 'zh-cn', text: '三体' }, { lang: 'en', text: 'The Three-Body Problem' }],
          });
        }
        return Response.json({});
      }) as unknown as typeof win.fetch;

      win.document.write(searchHtml);
      const doc = win.document;
      const query = doc.querySelector<HTMLInputElement>('[data-ws-search-input]')!;
      const form = doc.querySelector('[data-works-search-form]')!;
      query.value = 'https://neodb.social/book/7OGqnJkxiQZImAxD9aAgMr';
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() => expect(doc.querySelector('[data-catalog-namespace="neodb"]')).not.toBeNull(), { timeout: 4000 });
      const row = doc.querySelector<HTMLElement>('[data-catalog-namespace="neodb"]')!;
      expect(row.textContent).toContain('三体');
      expect(row.textContent).toContain('Liu Cixin');
      expect(row.textContent).toContain('The Three-Body Problem');
    } finally {
      await win.happyDOM.close();
    }

    // Mobile PWA /share direct CORS enrichment for NeoDB
    const shareHtml = await (
      await app.request('/share?url=' + encodeURIComponent('https://neodb.social/book/7OGqnJkxiQZImAxD9aAgMr'), {
        headers: { accept: 'text/html' },
      })
    ).text();
    const shareWin = new Window({ url: 'https://touched.page/share?url=https%3A%2F%2Fneodb.social%2Fbook%2F7OGqnJkxiQZImAxD9aAgMr' });
    try {
      shareWin.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const target = new URL(String(input), 'https://touched.page');
        if (target.hostname === 'neodb.social' && target.pathname === '/api/book/7OGqnJkxiQZImAxD9aAgMr') {
          return Response.json({
            uuid: '7OGqnJkxiQZImAxD9aAgMr',
            category: 'book',
            title: '三体',
            display_title: '三体',
            pub_year: 2008,
            author: ['Liu Cixin'],
            cover_image_url: 'https://neodb.social/m/item/bangumi/2024/12/22/3body.jpg',
          });
        }
        return new Response('not found', { status: 404 });
      }) as unknown as typeof shareWin.fetch;
      shareWin.document.write(shareHtml);
      const doc = shareWin.document;
      await vi.waitFor(
        () => expect(doc.querySelector<HTMLInputElement>('[data-pwa-share-title-input]')?.value).toBe('三体'),
        { timeout: 4000 },
      );
      expect(doc.querySelector<HTMLInputElement>('[data-pwa-share-creator-input]')?.value).toBe('Liu Cixin');
      expect(doc.querySelector<HTMLInputElement>('[data-pwa-share-year-input]')?.value).toBe('2008');
      expect(doc.querySelector<HTMLInputElement>('[data-pwa-share-cover-input]')?.value).toBe(
        'https://neodb.social/m/item/bangumi/2024/12/22/3body.jpg',
      );
    } finally {
      await shareWin.happyDOM.close();
    }
  });
});
