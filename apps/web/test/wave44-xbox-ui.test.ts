import { Window, type HTMLInputElement, type HTMLSelectElement } from 'happy-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isVerifiedImageHostUrl } from '@touched/shared';
import { resolveSourcePlatformLabel } from '@touched/widgets';
import { createWebApp } from '../src/index.js';
import { isVerifiedSourceUrl, renderSourceBadgeSvg, resolveSourceBadge } from '../src/utils/verified-sources.js';

afterEach(() => vi.unstubAllEnvs());

describe('Wave 44 — Xbox Games Catalog Support (Badge, Hosts, Search, URL Extract & PWA /share)', () => {
  it('registers xbox as a verified source, verified Microsoft/Xbox image hosts, 5-locale label, and crisp circular XB badge', () => {
    expect(isVerifiedSourceUrl('https://www.xbox.com/en-US/games/store/halo-infinite/9PP5G1F0C2B6')).toBe(true);
    expect(isVerifiedSourceUrl('https://xbox.com/games/store/_/9MW9469V91LM')).toBe(true);
    expect(isVerifiedImageHostUrl('https://store-images.s-microsoft.com/image/apps.3823.poster')).toBe(true);
    expect(isVerifiedImageHostUrl('https://store-images.microsoft.com/image/apps.1234.poster')).toBe(true);
    expect(isVerifiedImageHostUrl('https://images-eds-ssl.xboxlive.com/image?url=abc')).toBe(true);
    expect(isVerifiedImageHostUrl('http://store-images.s-microsoft.com/image/apps.3823.poster')).toBe(false);

    const resolved = resolveSourceBadge({
      namespace: 'xbox',
      externalId: '9PP5G1F0C2B6',
      canonicalUrl: 'https://www.xbox.com/games/store/_/9PP5G1F0C2B6',
    });
    expect(resolved).toMatchObject({
      verified: true,
      namespace: 'xbox',
      displayName: 'Xbox',
      badge: { label: 'XB', bg: '#107C10', fg: '#FFFFFF', icon: 'game' },
    });
    const svg = renderSourceBadgeSvg(resolved.badge);
    expect(svg).toContain('data-badge-monogram="XB"');
    expect(svg).toContain('#107C10');
    for (const loc of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko'] as const) {
      expect(resolveSourcePlatformLabel({ namespace: 'xbox', url: 'https://www.xbox.com/games/store/_/9PP5G1F0C2B6' }, loc)).toBe('Xbox');
    }
  });

  it('queries /v1/xbox/search in /works/search game search and renders XB badge + 2:3 cover', async () => {
    vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
    vi.stubEnv('CATALOG_EDGE_HMAC_SECRET', 'wave44-xbox-hmac');
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
    const html = await (await app.request('/works/search?hl=zh-CN&media=game', { headers: { accept: 'text/html' } })).text();

    const win = new Window({ url: 'https://touched.page/works/search?hl=zh-CN&media=game' });
    try {
      const edgePaths: string[] = [];
      win.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const target = new URL(String(input), 'https://touched.page');
        if (target.pathname === '/works/search') return Response.json({ works: [] });
        if (target.pathname === '/works/catalog-overlay') return Response.json({ overlay: {} });
        if (target.hostname === 'edge.example') {
          edgePaths.push(target.pathname);
          if (target.pathname === '/v1/xbox/search') {
            return Response.json({
              candidates: [{
                namespace: 'xbox',
                externalId: '9PP5G1F0C2B6',
                title: '光环：无限',
                altTitles: { 'zh-CN': ['光环：无限'], en: ['Halo Infinite'] },
                mediaType: 'game',
                creator: '343 Industries',
                releaseYear: 2021,
                coverUrl: 'https://store-images.s-microsoft.com/image/apps.3823.poster',
                canonicalUrl: 'https://www.xbox.com/games/store/_/9PP5G1F0C2B6',
                isNsfw: false,
                catalogSig: 'sig-xbox-halo',
              }],
              providersUsed: ['xbox'],
              degradedProviders: [],
              cached: false,
            });
          }
          return Response.json({ candidates: [], providersUsed: [], degradedProviders: [], cached: false });
        }
        if (target.hostname === 'api.bgm.tv') return Response.json({ data: [] });
        if (target.hostname === 'neodb.social') return Response.json({ data: [] });
        return Response.json({ results: [] });
      }) as unknown as typeof win.fetch;

      win.document.write(html);
      const doc = win.document;
      const input = doc.querySelector<HTMLInputElement>('[data-ws-search-input]')!;
      const form = doc.querySelector('[data-works-search-form]')!;
      input.value = '光环';
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() => expect(doc.querySelector('[data-catalog-namespace="xbox"]')).not.toBeNull(), { timeout: 5000 });
      expect(edgePaths).toContain('/v1/xbox/search');
      const row = doc.querySelector('[data-catalog-namespace="xbox"]')!;
      expect(row.textContent).toContain('光环：无限');
      expect(row.textContent).toContain('Xbox');
      expect(row.querySelector('.tp-catalog-source-badge svg')?.getAttribute('data-badge-monogram')).toBe('XB');
    } finally {
      await win.happyDOM.close();
    }
  });

  it('extracts Xbox Store URL via direct DisplayCatalog CORS fallback on offline /works/search & PWA /share', async () => {
    vi.stubEnv('CATALOG_EDGE_URL', '');
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
    const xboxUrl = 'https://www.xbox.com/en-US/games/store/halo-infinite/9PP5G1F0C2B6';
    const dcPayload = {
      Products: [{
        ProductId: '9PP5G1F0C2B6',
        LocalizedProperties: [{
          Language: 'zh-hans',
          ProductTitle: '《光环：无限》',
          DeveloperName: '343 Industries',
          PublisherName: 'Xbox Game Studios',
          Images: [{ ImagePurpose: 'Poster', Width: 1440, Height: 2160, Uri: '//store-images.s-microsoft.com/image/apps.3823.poster' }],
        }],
        MarketProperties: [{ OriginalReleaseDate: '2021-11-15T18:00:00Z' }],
      }],
    };

    // 1. Offline /works/search URL paste
    const wsHtml = await (await app.request('/works/search?hl=zh-CN', { headers: { accept: 'text/html' } })).text();
    const wsWin = new Window({ url: 'https://touched.page/works/search?hl=zh-CN' });
    try {
      wsWin.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const target = new URL(String(input), 'https://touched.page');
        if (target.pathname === '/works/catalog-overlay') return Response.json({ overlay: {} });
        if (target.hostname === 'displaycatalog.mp.microsoft.com') return Response.json(dcPayload);
        return Response.json({ works: [] });
      }) as unknown as typeof wsWin.fetch;
      wsWin.document.write(wsHtml);
      const query = wsWin.document.querySelector<HTMLInputElement>('[data-ws-search-input]')!;
      query.value = xboxUrl;
      query.dispatchEvent(new wsWin.Event('paste', { bubbles: true }));
      await vi.waitFor(() => expect(wsWin.document.querySelector('[data-catalog-namespace="xbox"]')).not.toBeNull(), { timeout: 5000 });
      expect(wsWin.document.querySelector('[data-catalog-namespace="xbox"]')?.textContent).toContain('光环：无限');
    } finally {
      await wsWin.happyDOM.close();
    }

    // 2. Offline PWA /share
    const shareHtml = await (await app.request('/share?hl=zh-CN&url=' + encodeURIComponent(xboxUrl))).text();
    const shareWin = new Window({ url: 'https://touched.page/share?hl=zh-CN&url=' + encodeURIComponent(xboxUrl) });
    try {
      shareWin.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const target = new URL(String(input), 'https://touched.page');
        if (target.hostname === 'displaycatalog.mp.microsoft.com') return Response.json(dcPayload);
        return Response.json({}, { status: 404 });
      }) as unknown as typeof shareWin.fetch;
      shareWin.document.write(shareHtml);
      await vi.waitFor(() => expect(shareWin.document.querySelector<HTMLInputElement>('[data-pwa-share-title-input]')?.value).toBe('光环：无限'), { timeout: 5000 });
      expect(shareWin.document.querySelector<HTMLSelectElement>('[data-pwa-share-media-select]')?.value).toBe('game');
      expect(shareWin.document.querySelector<HTMLInputElement>('[data-pwa-share-creator-input]')?.value).toBe('343 Industries');
      expect(shareWin.document.querySelector<HTMLInputElement>('[data-pwa-share-year-input]')?.value).toBe('2021');
      expect(shareWin.document.querySelector<HTMLInputElement>('[data-pwa-share-cover-input]')?.value).toBe('https://store-images.s-microsoft.com/image/apps.3823.poster');
    } finally {
      await shareWin.happyDOM.close();
    }
  });
});
