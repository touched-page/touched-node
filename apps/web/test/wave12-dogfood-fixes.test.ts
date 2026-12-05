import {
  Window,
  type HTMLAnchorElement as HappyAnchor,
  type HTMLElement as HappyElement,
  type HTMLInputElement as HappyInput,
} from 'happy-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { CATALOG_MESSAGES } from '../src/locales/catalog.js';
import { SOURCES_MESSAGES } from '../src/locales/sources.js';
import { withDisplayContext } from '../src/i18n.js';
import { WORKBENCH_FILTER_POPOVER_CSS } from '../src/styles/workbench-filter-popover.js';
import { WORKBENCH_SIDEBAR_CSS } from '../src/styles/workbench-sidebar.js';
import { getSourcePlatformName } from '../src/views/space-library.view.js';

afterEach(() => vi.unstubAllEnvs());

function deferred<T>() {
  let resolve!: (val: T) => void;
  const promise = new Promise<T>(r => { resolve = r; });
  return { promise, resolve };
}

describe('Wave 12 Dogfood Fixes — Parallel Per-Provider Fallback, Progressive Render, CJK/KR/JP Planning, Source Links & Sidebar Alignment', () => {
  it('fans out per-provider fallback in parallel, progressively renders fast VNDB before slow Bangumi, preserves active chip & ✓ Added, and renders safe clickable source links', async () => {
    vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
    vi.stubEnv('CATALOG_EDGE_HMAC_SECRET', 'wave12-parallel-secret');
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
    const html = await (await app.request('/works/search?hl=en', { headers: { accept: 'text/html' } })).text();

    const win = new Window({ url: 'https://touched.page/works/search?hl=en' });
    try {
      const slowBangumi = deferred<Response>();
      const fallbackRequests: string[] = [];

      win.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        const target = new URL(url, 'https://touched.page');
        if (target.pathname === '/works/search') return Response.json({ works: [] });
        if (target.pathname === '/works/catalog-overlay') return Response.json({ overlay: {} });
        if (target.pathname === '/works/catalog-materialize') {
          return Response.json({ ok: true, publicId: 'vn777', canonicalPath: '/works/vn777' });
        }

        // Direct VNDB and Bangumi fail immediately to trigger fallback
        if (target.hostname === 'api.vndb.org') throw new Error('direct vndb blocked');
        if (target.hostname === 'api.bgm.tv') throw new Error('direct bgm blocked');
        if (target.hostname === 'www.googleapis.com') return Response.json({ totalItems: 0 });
        if (target.hostname === 'graphql.anilist.co') return Response.json({ data: { Page: { media: [] } } });
        if (target.hostname === 'itunes.apple.com') return Response.json({ results: [] });
        if (target.hostname === 'neodb.social') return Response.json({ data: [] });

        if (target.hostname === 'edge.example') {
          if (target.pathname === '/v1/steam/search') {
            return Response.json({
              candidates: [{
                namespace: 'steam', externalId: '777', title: 'Fast Steam Game',
                mediaType: 'game', canonicalUrl: 'https://store.steampowered.com/app/777/', isNsfw: false,
              }],
              degradedProviders: [],
            });
          }
          if (target.pathname === '/v1/fallback/search') {
            const p = target.searchParams.get('providers') || '';
            fallbackRequests.push(p);
            expect(p).not.toContain(',');
            if (p === 'vndb') {
              return Response.json({
                candidates: [
                  {
                    namespace: 'vndb', externalId: 'v777', title: 'Fast VN Title',
                    creator: 'Type-Moon', releaseYear: 2021, mediaType: 'game', subtype: 'visual_novel',
                    canonicalUrl: 'https://vndb.org/v777', isNsfw: false,
                  },
                  {
                    namespace: 'vndb', externalId: 'v778', title: 'Unsafe JS Link VN',
                    mediaType: 'game', subtype: 'visual_novel',
                    canonicalUrl: 'javascript:alert(1)', isNsfw: false,
                  },
                ],
                degradedProviders: [],
              });
            }
            if (p === 'bangumi') {
              return await slowBangumi.promise;
            }
          }
          return Response.json({ candidates: [], degradedProviders: [] });
        }
        return Response.json({ results: [] });
      }) as unknown as typeof win.fetch;

      win.document.write(html);
      const doc = win.document;
      const input = doc.querySelector('[data-ws-search-input]') as unknown as HappyInput;
      const form = doc.querySelector('[data-works-search-form]')!;
      input.value = 'Tsukihime';
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));

      // Fast VNDB + Steam render immediately BEFORE slow Bangumi resolves
      await vi.waitFor(() => {
        expect(doc.querySelector('[data-catalog-namespace="vndb"]')).not.toBeNull();
        expect(doc.querySelector('[data-catalog-namespace="steam"]')).not.toBeNull();
      });
      expect(fallbackRequests.sort()).toEqual(['bangumi', 'vndb']);
      expect((doc.querySelector('[data-ws-external-loading]') as unknown as HappyElement)?.hidden).toBe(true);
      expect(doc.querySelector('[data-catalog-namespace="bangumi"]')).toBeNull();

      // Search candidate row renders safe clickable source link, while javascript: URL renders NO <a>
      const vndbRows = Array.from(doc.querySelectorAll('[data-catalog-namespace="vndb"]')) as unknown as HappyElement[];
      const safeSourceLink = vndbRows[0]?.querySelector('[data-catalog-source-link]') as unknown as HappyAnchor | null;
      expect(safeSourceLink?.getAttribute('href')).toBe('https://vndb.org/v777');
      expect(safeSourceLink?.getAttribute('target')).toBe('_blank');
      expect(safeSourceLink?.getAttribute('rel')).toBe('noopener noreferrer');
      expect(safeSourceLink?.querySelector('.tp-catalog-source-link-name')?.textContent).toBe('VNDB');
      expect(vndbRows[0]?.querySelector('.tp-catalog-sub-sep')?.textContent).toBe('·');
      expect(vndbRows[0]?.querySelector('.tp-catalog-sub-text')?.textContent).toContain('Type-Moon');

      expect(vndbRows[1]?.querySelector('[data-catalog-source-link]')).toBeNull();
      expect(vndbRows[1]?.querySelector('.tp-catalog-item-sub a')).toBeNull();
      expect(vndbRows[1]?.querySelector('.tp-catalog-source-badge')).not.toBeNull();

      // Select VNDB source chip before Bangumi resolves
      const vndbChip = doc.querySelector('[data-catalog-source-chip="vndb"]') as unknown as HappyElement;
      vndbChip.click();
      expect(vndbChip.getAttribute('aria-pressed')).toBe('true');
      expect((doc.querySelector('[data-catalog-namespace="steam"]') as unknown as HappyElement)?.hidden).toBe(true);

      // Materialize fast VNDB item before Bangumi resolves
      (vndbRows[0]?.querySelector('[data-catalog-materialize]') as unknown as HappyElement | null)?.click();
      await vi.waitFor(() => expect(vndbRows[0]?.querySelector('[data-added="true"]')?.getAttribute('href')).toBe('/works/vn777'));

      // Now resolve slow Bangumi fallback (including one data: URL candidate)
      slowBangumi.resolve(Response.json({
        candidates: [
          {
            namespace: 'bangumi', externalId: '3001', title: 'Slow Bangumi Match',
            mediaType: 'game', canonicalUrl: 'https://bgm.tv/subject/3001', isNsfw: false,
          },
          {
            namespace: 'bangumi', externalId: '3002', title: 'Unsafe Data URL',
            mediaType: 'game', sourceUrl: 'data:text/html,<script>alert(1)</script>', isNsfw: false,
          },
        ],
        degradedProviders: [],
      }));

      // Bangumi merges in while preserving active VNDB chip and ✓ Added state
      await vi.waitFor(() => expect(doc.querySelector('[data-catalog-namespace="bangumi"]')).not.toBeNull());
      const updatedVndbChip = doc.querySelector('[data-catalog-source-chip="vndb"]') as unknown as HappyElement;
      expect(updatedVndbChip.classList.contains('is-active')).toBe(true);
      expect(updatedVndbChip.getAttribute('aria-pressed')).toBe('true');

      const mergedVndbRow = doc.querySelector('[data-catalog-namespace="vndb"]') as unknown as HappyElement;
      expect(mergedVndbRow.hidden).toBe(false);
      expect(mergedVndbRow.querySelector('[data-added="true"]')?.getAttribute('href')).toBe('/works/vn777');
      expect(mergedVndbRow.querySelector('[data-catalog-materialize]')).toBeNull();

      const bgmRows = Array.from(doc.querySelectorAll('[data-catalog-namespace="bangumi"]')) as unknown as HappyElement[];
      expect(bgmRows[0]?.hidden).toBe(true);
      expect(bgmRows[1]?.querySelector('.tp-catalog-item-sub a')).toBeNull();

      // Switching back to All shows Bangumi and keeps VNDB ✓ Added
      (doc.querySelector('[data-catalog-source-chip="all"]') as unknown as HappyElement | null)?.click();
      expect(bgmRows[0]?.hidden).toBe(false);
      expect(mergedVndbRow.querySelector('[data-added="true"]')?.getAttribute('href')).toBe('/works/vn777');
    } finally {
      await win.happyDOM.close();
    }
  });

  it('renders localized clickable safe external source links on URL-paste extract cards and blocks unsafe javascript:/data: URLs', async () => {
    vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
    vi.stubEnv('CATALOG_EDGE_HMAC_SECRET', 'wave12-extract-secret');
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });
    const html = await (await app.request('/works/search?hl=zh-CN', { headers: { accept: 'text/html' } })).text();

    const win = new Window({ url: 'https://touched.page/works/search?hl=zh-CN' });
    try {
      win.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const target = new URL(String(input), 'https://touched.page');
        if (target.pathname === '/works/search') return Response.json({ works: [] });
        if (target.pathname === '/works/catalog-overlay') return Response.json({ overlay: {} });
        if (target.hostname === 'edge.example' && target.pathname === '/v1/extract') {
          const body = JSON.parse(String(init?.body || '{}'));
          if (body.url === 'https://book.qidian.com/info/1036370336/') {
            return Response.json({
              ok: true, status: 'ok',
              source: { namespace: 'qidian', externalId: '1036370336', url: body.url, verified: true },
              candidate: {
                namespace: 'qidian', externalId: '1036370336', canonicalUrl: body.url,
                title: '诡秘之主', mediaType: 'book', subtype: 'web_novel', creator: '爱潜水的乌贼', releaseYear: 2018, isNsfw: false,
              },
            });
          }
          return Response.json({
            ok: true, status: 'ok',
            source: { namespace: 'web', externalId: 'xss1', url: 'javascript:alert(1)', verified: false },
            candidate: {
              namespace: 'web', externalId: 'xss1', canonicalUrl: 'javascript:alert(1)',
              title: 'Unsafe Extracted Item', mediaType: 'book', isNsfw: false,
            },
          });
        }
        return Response.json({});
      }) as unknown as typeof win.fetch;

      win.document.write(html);
      const doc = win.document;
      const input = doc.querySelector('[data-ws-search-input]') as unknown as HappyInput;
      const form = doc.querySelector('[data-works-search-form]')!;

      input.value = 'https://book.qidian.com/info/1036370336/';
      input.dispatchEvent(new win.Event('paste', { bubbles: true }));
      await vi.waitFor(() => expect(doc.querySelectorAll('[data-ws-external-results] .tp-catalog-row')).toHaveLength(1));

      const qidianLink = doc.querySelector('[data-ws-external-results] [data-catalog-source-link]') as unknown as HappyAnchor | null;
      expect(qidianLink).not.toBeNull();
      expect(qidianLink?.getAttribute('href')).toBe('https://book.qidian.com/info/1036370336/');
      expect(qidianLink?.getAttribute('target')).toBe('_blank');
      expect(qidianLink?.getAttribute('rel')).toBe('noopener noreferrer');
      expect(qidianLink?.querySelector('.tp-catalog-source-link-name')?.textContent).toBe('起点');

      input.value = 'https://evil.example/item';
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      await vi.waitFor(() => expect(doc.querySelector('[data-ws-external-results]')?.textContent).toContain('Unsafe Extracted Item'));
      expect(doc.querySelector('[data-ws-external-results] [data-catalog-source-link]')).toBeNull();
      expect(doc.querySelector('[data-ws-external-results] .tp-catalog-item-sub a')).toBeNull();
    } finally {
      await win.happyDOM.close();
    }
  });

  it('plans script-aware CJK/KR/JP keyless providers and renders 5-locale chip labels while preserving source.qidian', async () => {
    expect(SOURCES_MESSAGES['zh-CN']['source.qidian']).toBe('起点中文网');
    expect(SOURCES_MESSAGES['zh-TW']['source.qidian']).toBe('起點中文網');
    expect(CATALOG_MESSAGES['zh-CN']['catalog.sourceQidian']).toBe('起点');
    expect(CATALOG_MESSAGES['zh-TW']['catalog.sourceQidian']).toBe('起點');
    withDisplayContext({ locale: 'ko' }, () => {
      expect(getSourcePlatformName('naverseries')).toBe('네이버 시리즈');
      expect(getSourcePlatformName('novelpia')).toBe('노벨피아');
      expect(getSourcePlatformName('syosetsu')).toBe('소설가가 되자');
    });

    vi.stubEnv('CATALOG_EDGE_URL', 'https://edge.example');
    vi.stubEnv('CATALOG_EDGE_HMAC_SECRET', 'wave12-cjk-secret');
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false, seedDemo: true });

    const runQueryInLocale = async (hl: string, queryText: string, media = 'book') => {
      const html = await (await app.request(`/works/search?hl=${hl}&media=${media}`, { headers: { accept: 'text/html' } })).text();
      const win = new Window({ url: `https://touched.page/works/search?hl=${hl}&media=${media}` });
      try {
        const keylessProviders: string[] = [];
        win.fetch = vi.fn(async (input: RequestInfo | URL) => {
          const target = new URL(String(input), 'https://touched.page');
          if (target.pathname === '/works/search') return Response.json({ works: [] });
          if (target.pathname === '/works/catalog-overlay') return Response.json({ overlay: {} });
          if (target.hostname === 'www.googleapis.com') return Response.json({ totalItems: 0 });
          if (target.hostname === 'graphql.anilist.co') return Response.json({ data: { Page: { media: [] } } });
          if (target.hostname === 'api.bgm.tv') return Response.json({ data: [] });
          if (target.hostname === 'edge.example' && target.pathname === '/v1/keyless/search') {
            keylessProviders.push(...(target.searchParams.get('providers') || '').split(',').filter(Boolean));
            return Response.json({
              candidates: [
                { namespace: 'weread', externalId: 'wr1', title: 'WR Book', mediaType: 'book', canonicalUrl: 'https://weread.qq.com/web/bookDetail/wr1', isNsfw: false },
                { namespace: 'qidian', externalId: 'qd1', title: 'QD Book', mediaType: 'book', canonicalUrl: 'https://book.qidian.com/info/qd1/', isNsfw: false },
                { namespace: 'naverseries', externalId: 'ns1', title: 'NS Book', mediaType: 'book', canonicalUrl: 'https://series.naver.com/novel/detail.series?productNo=1', isNsfw: false },
                { namespace: 'novelpia', externalId: 'np1', title: 'NP Book', mediaType: 'book', canonicalUrl: 'https://novelpia.com/novel/1', isNsfw: false },
                { namespace: 'bookwalker', externalId: 'de1', title: 'BW Book', mediaType: 'book', canonicalUrl: 'https://bookwalker.jp/de1/', isNsfw: false },
                { namespace: 'syosetsu', externalId: 'n1234ab', title: 'NR Book', mediaType: 'book', canonicalUrl: 'https://ncode.syosetsu.com/n1234ab/', isNsfw: false },
              ],
              degradedProviders: [],
            });
          }
          return Response.json({ candidates: [], degradedProviders: [] });
        }) as unknown as typeof win.fetch;
        win.document.write(html);
        const input = win.document.querySelector('[data-ws-search-input]') as unknown as HappyInput;
        input.value = queryText;
        win.document.querySelector('[data-works-search-form]')!.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await vi.waitFor(() => expect(win.document.querySelectorAll('[data-ws-external-results] .tp-catalog-row').length).toBeGreaterThanOrEqual(5));
        const chipsText = Array.from(win.document.querySelectorAll('[data-catalog-source-chip]')).map(el => el.textContent?.trim() || '');
        return { keylessProviders, chipsText };
      } finally {
        await win.happyDOM.close();
      }
    };

    const kr = await runQueryInLocale('ko', '전지적 독자 시점');
    expect(kr.keylessProviders).toEqual(['douban', 'novelpia', 'naverseries', 'ranobedb', 'openlibrary']);
    expect(kr.chipsText).toEqual(expect.arrayContaining(['네이버 시리즈', '노벨피아', '소설가가 되자', 'BookWalker', 'WeRead', 'Qidian']));

    const zhCn = await runQueryInLocale('zh-CN', '诡秘之主');
    expect(zhCn.keylessProviders).toEqual(['douban', 'weread', 'qidian', 'ranobedb', 'openlibrary']);
    expect(zhCn.chipsText).toEqual(expect.arrayContaining(['微信读书', '起点', 'Naver Series', 'Novelpia', 'BookWalker', '成为小说家吧']));

    const zhTw = await runQueryInLocale('zh-TW', '詭秘之主');
    expect(zhTw.chipsText).toEqual(expect.arrayContaining(['微信讀書', '起點', '成為小說家吧']));

    const jpMixed = await runQueryInLocale('ja', '葬送のフリーレン', 'all');
    expect(jpMixed.keylessProviders).toEqual(['douban', 'weread', 'qidian', 'bookwalker', 'erogamescape', 'ranobedb', 'openlibrary', 'imdb', 'gog', 'musicbrainz']);
    expect(jpMixed.keylessProviders.filter(p => p === 'bookwalker')).toHaveLength(1);
    expect(jpMixed.chipsText).toContain('小説家になろう');

    const en = await runQueryInLocale('en', 'Dune');
    expect(en.keylessProviders).toEqual(['douban', 'ranobedb', 'openlibrary']);
    expect(en.chipsText).toEqual(expect.arrayContaining(['Qidian', 'Syosetsu', 'BookWalker', 'Naver Series', 'Novelpia']));
  }, 15_000);

  it('aligns Desktop sidebar Row 1 & Row 2 gaps, tightens button shadows, and styles clickable catalog source links', () => {
    expect(WORKBENCH_FILTER_POPOVER_CSS).toContain('.pn-sidebar-actions {\n    display: inline-flex; align-items: center; gap: 0.375rem;');
    expect(WORKBENCH_SIDEBAR_CSS).toContain('.pn-sidebar-searchrow {\n    position: relative; width: 100%; box-sizing: border-box; display: flex; align-items: center;\n    gap: 0.375rem; padding: 0;');
    expect(WORKBENCH_SIDEBAR_CSS).toContain('html[data-theme="light"] .pn-filter-trigger:not(.is-active) {\n    background: rgba(238, 241, 246, 0.78); border-color: rgba(15, 23, 42, 0.14);');
    expect(WORKBENCH_FILTER_POPOVER_CSS).toContain('box-shadow: 0 1px 2px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.2);');
    expect(WORKBENCH_FILTER_POPOVER_CSS).toContain('box-shadow: 0 1px 2px rgba(37, 99, 235, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.22);');
    expect(WORKBENCH_SIDEBAR_CSS).toContain('box-shadow: 0 1px 2px rgba(37, 99, 235, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.2);');
    expect(WORKBENCH_FILTER_POPOVER_CSS).not.toContain('0 3px 10px -2px');
    expect(WORKBENCH_FILTER_POPOVER_CSS).not.toContain('0 5px 14px -2px');
    expect(WORKBENCH_SIDEBAR_CSS).not.toContain('0 3px 10px -2px');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-catalog-source-link {');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-catalog-sub-sep {');
  });
});
