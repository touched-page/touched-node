import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildExternalFeedItems,
  buildFollowingJsonPayload,
  createStoredExternalNode,
  createWebApp,
  EXTERNAL_NODE_CACHE_TTL_MS,
  EXTERNAL_NODES_MAX,
  filterFeedItems,
  mergeFeedItemsChronologically,
  mergeFollowingJsonWithExternalNodes,
  mergeFollowingOpmlWithExternalNodes,
  normalizeExternalNodeUrl,
  parseExternalTouchedPayload,
  readExternalNodeCache,
  readExternalNodesStore,
  removeStoredExternalNode,
  renderFollowingOpmlXml,
  sanitizeExternalHttpUrl,
  upsertStoredExternalNode,
  writeExternalNodeCache,
  writeExternalNodesStore,
  type StorageLike,
} from '../src/index.js';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: key => store.get(key) ?? null,
    setItem: (key, val) => {
      store.set(key, val);
    },
  };
}

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/external-nodes-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    seedDemo: true,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe('Wave 5 — Decentralized Cross-Node Following (Pure Parser, Store, Merge & UI)', () => {
  it('normalizes valid external node URLs and rejects unsafe or non-local HTTP schemes', () => {
    expect(normalizeExternalNodeUrl(' https://friend.example/@alice ')).toBe(
      'https://friend.example/@alice/touched.json',
    );
    expect(normalizeExternalNodeUrl('https://friend.example/@alice/#top')).toBe(
      'https://friend.example/@alice/touched.json',
    );
    expect(normalizeExternalNodeUrl('https://friend.example/@alice/touched.json#frag')).toBe(
      'https://friend.example/@alice/touched.json',
    );
    expect(normalizeExternalNodeUrl('https://solo.example/')).toBe('https://solo.example/touched.json');
    expect(normalizeExternalNodeUrl('http://127.0.0.1:4411/@remote-alice/touched.json')).toBe(
      'http://127.0.0.1:4411/@remote-alice/touched.json',
    );
    expect(normalizeExternalNodeUrl('http://localhost:4200/@bob')).toBe(
      'http://localhost:4200/@bob/touched.json',
    );

    expect(normalizeExternalNodeUrl('http://remote.example/@alice/touched.json')).toBeNull();
    expect(normalizeExternalNodeUrl('javascript:alert(1)')).toBeNull();
    expect(normalizeExternalNodeUrl('data:application/json,{}')).toBeNull();
    expect(normalizeExternalNodeUrl('vbscript:msgbox(1)')).toBeNull();
    expect(normalizeExternalNodeUrl('file:///etc/passwd')).toBeNull();
    expect(normalizeExternalNodeUrl('https://user:pass@friend.example/@alice')).toBeNull();
    expect(normalizeExternalNodeUrl('')).toBeNull();

    expect(sanitizeExternalHttpUrl('https://cdn.example/cover.jpg')).toBe('https://cdn.example/cover.jpg');
    expect(sanitizeExternalHttpUrl('http://127.0.0.1:4411/img.png')).toBe('http://127.0.0.1:4411/img.png');
    expect(sanitizeExternalHttpUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalHttpUrl('data:image/svg+xml,<svg onload=alert(1)>')).toBeNull();
    expect(sanitizeExternalHttpUrl('vbscript:foo')).toBeNull();
  });

  it('parses touched.page/v1 payloads, strips unsafe URLs, enforces 50-item caps, and prevents host spoofing', () => {
    const sourceUrl = 'http://127.0.0.1:4411/@remote-alice/touched.json';
    expect(parseExternalTouchedPayload({ protocol: 'touched.page/v2', profile: {} }, sourceUrl)).toBeNull();
    expect(parseExternalTouchedPayload(null, sourceUrl)).toBeNull();

    const manyReviews = Array.from({ length: 60 }, (_, idx) => ({
      id: `rev-${idx}`,
      rating: 5,
      tierLabel: '夯',
      statusText: idx === 0 ? 'done' : '通关',
      note: idx === 0 ? '<script>alert(1)</script> 好玩' : `Note ${idx}`,
      updatedAt: `2026-11-${String(1 + (idx % 28)).padStart(2, '0')}T10:00:00.000Z`,
      work: {
        publicId: `wk-${idx}`,
        title: `Work ${idx}`,
        titlesI18n: { en: [`English Work ${idx}`] },
        category: 'game',
        coverUrl: idx === 0 ? 'javascript:alert(1)' : 'https://cdn.example/c.jpg',
        workUrl: idx === 0 ? 'data:text/html,<script>1</script>' : 'https://friend.example/works/wk',
        sources: [
          { namespace: 'steam', externalId: '1', canonicalUrl: 'javascript:evil()', label: 'steam' },
          { namespace: 'steam', externalId: '2', canonicalUrl: 'https://store.steampowered.com/app/632470/', label: 'steam' },
        ],
      },
    }));

    const parsed = parseExternalTouchedPayload(
      {
        protocol: 'touched.page/v1',
        profile: {
          handle: 'remote-alice',
          displayName: 'Remote <img src=x onerror=alert(1)> Alice',
          avatarUrl: 'vbscript:bad',
          spaceUrl: 'javascript:alert(2)',
          rssUrl: 'data:text/xml,<rss/>',
          touchedJsonUrl: 'https://spoofed.example/@fake/touched.json',
        },
        reviews: [
          { id: 'silent-skip', rating: null, note: '', work: { title: 'Should Skip' } },
          ...manyReviews,
        ],
        posts: [
          { id: 'bad-post', title: 'XSS Link', summary: 'bad', url: 'javascript:alert(3)', publishedAt: '2026-11-29T00:00:00.000Z' },
          { id: 'good-post', title: '远端随笔', summary: '安全摘要', url: 'http://127.0.0.1:4411/articles/remote-essay', publishedAt: '2026-11-29T12:00:00.000Z' },
        ],
      },
      sourceUrl,
    );

    expect(parsed).not.toBeNull();
    expect(parsed!.profile.host).toBe('127.0.0.1:4411');
    expect(parsed!.profile.avatarUrl).toBeNull();
    expect(parsed!.profile.spaceUrl).toBe('http://127.0.0.1:4411/@remote-alice');
    expect(parsed!.profile.rssUrl).toBe('http://127.0.0.1:4411/@remote-alice/rss.xml');
    expect(parsed!.reviews).toHaveLength(50);
    expect(parsed!.reviews[0].statusText).toBe('');
    expect(parsed!.reviews[0].work.coverUrl).toBeNull();
    expect(parsed!.reviews[0].work.workUrl).toBeNull();
    expect(parsed!.reviews[0].work.sources).toHaveLength(1);
    expect(parsed!.reviews[0].work.sources[0].canonicalUrl).toBe('https://store.steampowered.com/app/632470/');
    expect(parsed!.posts).toHaveLength(1);
    expect(parsed!.posts[0].id).toBe('good-post');
  });

  it('persists local storage store (max 50 nodes) and honors 5-min TTL cache', () => {
    const storage = createMemoryStorage();
    const baseUrl = 'https://node0.example/@u0/touched.json';
    const samplePayload = parseExternalTouchedPayload(
      {
        protocol: 'touched.page/v1',
        profile: { handle: 'u0', displayName: 'User 0' },
        reviews: [{ id: 'r1', rating: 5, note: 'Great', updatedAt: '2026-11-29T00:00:00.000Z', work: { publicId: 'w1', title: 'Alpha' } }],
        posts: [],
      },
      baseUrl,
    )!;

    let list = readExternalNodesStore(storage);
    for (let i = 0; i < EXTERNAL_NODES_MAX; i++) {
      const url = `https://node${i}.example/@u${i}/touched.json`;
      const p = parseExternalTouchedPayload(
        { protocol: 'touched.page/v1', profile: { handle: `u${i}`, displayName: `User ${i}` }, reviews: [], posts: [] },
        url,
      )!;
      const res = upsertStoredExternalNode(list, createStoredExternalNode(p));
      expect(res.ok).toBe(true);
      if (res.ok) list = res.list;
    }
    const extra = parseExternalTouchedPayload(
      { protocol: 'touched.page/v1', profile: { handle: 'overflow', displayName: 'Overflow' }, reviews: [], posts: [] },
      'https://overflow.example/@overflow/touched.json',
    )!;
    expect(upsertStoredExternalNode(list, createStoredExternalNode(extra))).toEqual({
      ok: false,
      reason: 'limit_reached',
    });

    expect(writeExternalNodesStore(storage, list)).toBe(true);
    expect(readExternalNodesStore(storage)).toHaveLength(EXTERNAL_NODES_MAX);
    const trimmed = removeStoredExternalNode(list, baseUrl);
    expect(trimmed).toHaveLength(EXTERNAL_NODES_MAX - 1);

    const t0 = 1_700_000_000_000;
    expect(writeExternalNodeCache(storage, baseUrl, samplePayload, t0)).toBe(true);
    expect(readExternalNodeCache(storage, baseUrl, t0 + 60_000)?.profile.handle).toBe('u0');
    expect(readExternalNodeCache(storage, baseUrl, t0 + EXTERNAL_NODE_CACHE_TTL_MS + 1)).toBeNull();
  });

  it('interleaves external items chronologically with native items and filters by kind & search query', () => {
    const payload = parseExternalTouchedPayload(
      {
        protocol: 'touched.page/v1',
        profile: { handle: 'remote-alice', displayName: '远端爱丽丝' },
        reviews: [
          {
            id: 'ext-r1',
            rating: 5,
            tierLabel: '夯',
            note: '跨节点高分评价',
            updatedAt: '2026-11-30T10:00:00.000Z',
            work: { publicId: 'w-ext', title: '星际拓荒', titlesI18n: { en: ['Outer Wilds'] } },
          },
        ],
        posts: [
          {
            id: 'ext-p1',
            title: '自托管笔记',
            summary: '关于独立节点的思考',
            url: 'https://friend.example/articles/selfhost-notes',
            publishedAt: '2026-11-28T08:00:00.000Z',
          },
        ],
      },
      'https://friend.example/@remote-alice/touched.json',
    )!;

    const extItems = buildExternalFeedItems(payload).map(item => ({
      id: item.id,
      kind: item.kind,
      sortTs: item.sortTs,
      searchText: item.searchText,
    }));
    const nativeItems = [
      { id: 'native-mid', kind: 'review' as const, sortTs: '2026-11-29T09:00:00.000Z', searchText: '极乐迪斯科 native' },
      { id: 'native-old', kind: 'article' as const, sortTs: '2026-11-27T09:00:00.000Z', searchText: '本地随笔 native' },
    ];

    const merged = mergeFeedItemsChronologically(nativeItems, extItems);
    expect(merged.map(item => item.id)).toEqual([
      'https://friend.example/@remote-alice/touched.json#review:ext-r1',
      'native-mid',
      'https://friend.example/@remote-alice/touched.json#post:ext-p1',
      'native-old',
    ]);

    expect(filterFeedItems(merged, { kind: 'all' })).toHaveLength(4);
    expect(filterFeedItems(merged, { kind: 'review' }).map(i => i.id)).toEqual([
      'https://friend.example/@remote-alice/touched.json#review:ext-r1',
      'native-mid',
    ]);
    expect(filterFeedItems(merged, { kind: 'article' }).map(i => i.id)).toEqual([
      'https://friend.example/@remote-alice/touched.json#post:ext-p1',
      'native-old',
    ]);
    expect(filterFeedItems(merged, { kind: 'all', query: 'outerwilds' }).map(i => i.id)).toEqual([
      'https://friend.example/@remote-alice/touched.json#review:ext-r1',
    ]);
  });

  it('merges local external nodes into following.json and OPML 2.0 XML with escaping & dedup', () => {
    const serverJson = buildFollowingJsonPayload({
      ownerHandle: 'lin',
      origin: 'https://touched.page',
      generatedAt: '2026-11-30T12:00:00.000Z',
      items: [{ handle: 'haruka', displayName: 'Haruka', followedAt: '2026-11-20T00:00:00.000Z' }],
    });
    const serverOpml = renderFollowingOpmlXml({
      ownerHandle: 'lin',
      origin: 'https://touched.page',
      generatedAt: '2026-11-30T12:00:00.000Z',
      items: [{ handle: 'haruka', displayName: 'Haruka', followedAt: '2026-11-20T00:00:00.000Z' }],
    });

    const localNodes = [
      {
        url: 'https://touched.page/@haruka/touched.json',
        handle: 'haruka',
        displayName: 'Haruka Dup',
        avatarUrl: null,
        spaceUrl: 'https://touched.page/@haruka',
        rssUrl: 'https://touched.page/@haruka/rss.xml',
        host: 'touched.page',
        addedAt: '2026-11-25T00:00:00.000Z',
      },
      {
        url: 'https://friend.example/@alice/touched.json',
        handle: 'alice',
        displayName: 'Alice & <Bob>',
        avatarUrl: null,
        spaceUrl: 'https://friend.example/@alice',
        rssUrl: 'https://friend.example/@alice/rss.xml',
        host: 'friend.example',
        addedAt: '2026-11-29T12:00:00.000Z',
      },
    ];

    const mergedJson = mergeFollowingJsonWithExternalNodes(serverJson, localNodes);
    expect(mergedJson.following).toHaveLength(2);
    expect(mergedJson.following[1]).toEqual({
      handle: 'alice',
      displayName: 'Alice & <Bob>',
      spaceUrl: 'https://friend.example/@alice',
      touchedJsonUrl: 'https://friend.example/@alice/touched.json',
      rssUrl: 'https://friend.example/@alice/rss.xml',
      followedAt: '2026-11-29T12:00:00.000Z',
    });

    const mergedOpml = mergeFollowingOpmlWithExternalNodes(serverOpml, localNodes);
    expect(mergedOpml).toContain('xmlUrl="https://touched.page/@haruka/rss.xml"');
    expect(mergedOpml).toContain('xmlUrl="https://friend.example/@alice/rss.xml"');
    expect(mergedOpml).toContain('text="Alice &amp; &lt;Bob&gt; (@alice · friend.example)"');
    expect(mergedOpml.match(/xmlUrl="https:\/\/touched\.page\/@haruka\/rss\.xml"/g)).toHaveLength(1);
    expect(mergedOpml.trim().endsWith('</opml>')).toBe(true);
  });

  it('renders External Nodes panel only on Following tab across all 5 locales with zero emojis or 书房', async () => {
    const guestApp = createIsolatedApp(null);
    try {
      const guestHtml = await (await guestApp.app.request('/')).text();
      const gWin = new Window({ url: 'http://localhost/' });
      gWin.document.write(guestHtml);
      try {
        expect(gWin.document.querySelector('[data-external-nodes-panel]')).toBeNull();
      } finally {
        gWin.happyDOM.close();
      }
    } finally {
      guestApp.cleanup();
    }

    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const latestHtml = await (await app.request('/?tab=latest')).text();
      const lWin = new Window({ url: 'http://localhost/?tab=latest' });
      lWin.document.write(latestHtml);
      try {
        const panel = lWin.document.querySelector('[data-external-nodes-panel]');
        expect(panel).not.toBeNull();
        expect(panel?.hasAttribute('hidden')).toBe(true);
      } finally {
        lWin.happyDOM.close();
      }

      const expectedTitles: Record<string, string> = {
        'zh-CN': '外部节点',
        'zh-TW': '外部節點',
        ja: '外部ノード',
        ko: '외부 노드',
        en: 'External nodes',
      };

      for (const [hl, expectedTitle] of Object.entries(expectedTitles)) {
        const html = await (await app.request(`/?feed=following&hl=${hl}`)).text();
        const win = new Window({ url: `http://localhost/?feed=following&hl=${hl}` });
        win.document.write(html);
        try {
          const panel = win.document.querySelector('[data-external-nodes-panel]');
          expect(panel).not.toBeNull();
          expect(panel?.hasAttribute('hidden')).toBe(false);
          expect(panel?.querySelector('.tp-discover-rail-title')?.textContent?.trim()).toBe(expectedTitle);
          const panelText = panel?.textContent || '';
          expect(EMOJI_RE.test(panelText)).toBe(false);
          expect(panelText).not.toContain('书房');
        } finally {
          win.happyDOM.close();
        }
      }

      const settingsHtml = await (await app.request('/settings')).text();
      const sWin = new Window({ url: 'http://localhost/settings' });
      sWin.document.write(settingsHtml);
      try {
        const row = sWin.document.querySelector('[data-settings-external-nodes-row]');
        expect(row).not.toBeNull();
        expect(row?.querySelector('a[data-settings-external-nodes-manage]')?.getAttribute('href')).toBe(
          '/?tab=following',
        );
        expect(EMOJI_RE.test(row?.textContent || '')).toBe(false);
        expect(row?.textContent || '').not.toContain('书房');
      } finally {
        sWin.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('safely renders untrusted external CORS payloads in DOM without XSS and merges with feed filters', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const html = await (await app.request('/?feed=following')).text();
      const win = new Window({ url: 'http://localhost/?feed=following' });
      const nodeUrl = 'http://127.0.0.1:4411/@remote-alice/touched.json';
      const remotePayload = {
        protocol: 'touched.page/v1',
        generatedAt: '2026-11-30T12:00:00.000Z',
        profile: {
          handle: 'remote-alice',
          displayName: 'Remote <b>Alice</b>',
          avatarUrl: 'javascript:alert(1)',
          spaceUrl: 'http://127.0.0.1:4411/@remote-alice',
          rssUrl: 'http://127.0.0.1:4411/@remote-alice/rss.xml',
          touchedJsonUrl: nodeUrl,
        },
        reviews: [
          {
            id: 'r-xss',
            rating: 5,
            tierLabel: '夯',
            statusText: '通关',
            note: '<img src=x onerror=alert(1)> 极佳的太空循环体验',
            updatedAt: '2026-11-30T11:00:00.000Z',
            work: {
              publicId: 'ow-1',
              title: '星际拓荒 <script>alert(9)</script>',
              titlesI18n: { en: ['Outer Wilds'] },
              category: 'game',
              coverUrl: 'javascript:alert(2)',
              workUrl: 'http://127.0.0.1:4411/works/ow-1',
              sources: [],
            },
          },
        ],
        posts: [
          {
            id: 'p-good',
            title: '跨节点随笔测试',
            summary: '来自独立节点的长文摘要',
            url: 'http://127.0.0.1:4411/articles/cross-node',
            publishedAt: '2026-11-30T10:30:00.000Z',
          },
          {
            id: 'p-xss',
            title: 'Bad Scheme Post',
            summary: 'Must be dropped',
            url: 'javascript:alert(3)',
            publishedAt: '2026-11-30T10:00:00.000Z',
          },
        ],
      };
      (win as unknown as { fetch: unknown }).fetch = async (target: string) => {
        if (target === nodeUrl) {
          return { ok: true, status: 200, json: async () => remotePayload };
        }
        return { ok: false, status: 404, json: async () => ({}) };
      };
      win.document.write(html);
      try {
        const input = win.document.querySelector('[data-external-node-input]') as HTMLInputElement;
        const form = win.document.querySelector('[data-external-node-form]') as HTMLFormElement;
        input.value = 'http://127.0.0.1:4411/@remote-alice';
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(resolve => setTimeout(resolve, 30));

        const extCards = Array.from(win.document.querySelectorAll('[data-external-node-card="1"]'));
        expect(extCards).toHaveLength(2);
        // Zero injected <script>, <b>, or <img onerror> from untrusted strings
        expect(extCards[0].querySelector('script')).toBeNull();
        expect(extCards[0].querySelector('img[onerror]')).toBeNull();
        expect(extCards[0].querySelector('a[href^="javascript:"]')).toBeNull();
        expect(extCards[0].textContent).toContain('外部节点 · 127.0.0.1:4411');
        expect(extCards[0].textContent).toContain('<img src=x onerror=alert(1)>');

        // Filter toggle works across native + external items
        const reviewFilter = win.document.querySelector('[data-feed-filter="review"]') as HTMLElement;
        const articleFilter = win.document.querySelector('[data-feed-filter="article"]') as HTMLElement;
        reviewFilter.click();
        expect((extCards[0] as HTMLElement).style.display).toBe('');
        expect((extCards[1] as HTMLElement).style.display).toBe('none');
        articleFilter.click();
        expect((extCards[0] as HTMLElement).style.display).toBe('none');
        expect((extCards[1] as HTMLElement).style.display).toBe('');

        // Persisted cleanly in localStorage under tp-external-nodes-v1
        const stored = JSON.parse(win.localStorage.getItem('tp-external-nodes-v1') || '[]');
        expect(stored).toHaveLength(1);
        expect(stored[0].url).toBe(nodeUrl);
      } finally {
        win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });
});
