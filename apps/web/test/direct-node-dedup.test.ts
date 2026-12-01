import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import {
  collectDedupWorkTitles,
  computeDirectNodeMergePlan,
  deriveNodeSpaceUrl,
  extractNormalizedSourceKeys,
  normalizeDedupTitle,
  parseExternalTouchedPayload,
  renderDiscoverPage,
  sanitizeFollowedDirectNodes,
  t,
  withDisplayContext,
  type DemoArticle,
  type DemoFootprint,
  type DemoWork,
} from '../src/index.js';

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe('Cycle #5 — Direct Self-Hosted Node Pull & Smart Deduplication', () => {
  it('normalizes titles, extracts sourceKeys, derives space URLs, and strips XSS schemes', () => {
    expect(normalizeDedupTitle('《极乐迪斯科》')).toBe('极乐迪斯科');
    expect(normalizeDedupTitle('Disco Elysium: The Final Cut')).toBe('discoelysiumthefinalcut');
    expect(collectDedupWorkTitles('极乐迪斯科 (Disco Elysium)', { en: ['Disco Elysium'] })).toEqual(
      expect.arrayContaining(['极乐迪斯科', 'discoelysium']),
    );
    expect(
      extractNormalizedSourceKeys([
        { namespace: 'Steam', externalId: '632470' },
        { namespace: 'bangumi', externalId: '292522' },
        { namespace: '', externalId: 'ignored' },
      ]),
    ).toEqual(['steam:632470', 'bangumi:292522']);

    expect(deriveNodeSpaceUrl('https://alice.example/touched.json')).toBe('https://alice.example/');
    expect(deriveNodeSpaceUrl('https://alice.example/@alice/touched.json')).toBe('https://alice.example/@alice');
    expect(deriveNodeSpaceUrl('http://127.0.0.1:4411/touched.json')).toBe('http://127.0.0.1:4411/');
    expect(deriveNodeSpaceUrl('javascript:alert(1)')).toBeNull();

    const sanitized = sanitizeFollowedDirectNodes([
      { handle: '@alice', displayName: 'Alice', nodeUrl: 'http://127.0.0.1:4411/' },
      { handle: 'dup', displayName: 'Dup', nodeUrl: 'http://127.0.0.1:4411/touched.json' },
      { handle: 'xss1', displayName: 'XSS1', nodeUrl: 'javascript:alert(1)' },
      { handle: 'xss2', displayName: 'XSS2', nodeUrl: 'data:application/json,{}' },
      { handle: 'nonlocal', displayName: 'PlainHttp', nodeUrl: 'http://remote.example/touched.json' },
      { handle: 'bob', displayName: 'Bob', nodeUrl: 'https://bob.example/@bob' },
    ]);
    expect(sanitized).toEqual([
      { handle: 'alice', displayName: 'Alice', nodeUrl: 'http://127.0.0.1:4411/touched.json', host: '127.0.0.1:4411' },
      { handle: 'bob', displayName: 'Bob', nodeUrl: 'https://bob.example/@bob/touched.json', host: 'bob.example' },
    ]);

    const parsed = parseExternalTouchedPayload(
      {
        protocol: 'touched.page/v1',
        profile: {
          handle: 'alice',
          displayName: 'Alice <script>alert(1)</script>',
          avatarUrl: 'javascript:alert(1)',
          spaceUrl: 'vbscript:bad',
        },
        reviews: [
          {
            id: 'r1',
            rating: 5,
            note: 'Fresh note',
            updatedAt: '2026-12-01T12:00:00.000Z',
            work: {
              publicId: 'wk1',
              title: 'Disco Elysium',
              coverUrl: 'javascript:alert(2)',
              workUrl: 'data:text/html,evil',
              sources: [{ namespace: 'steam', externalId: '632470', canonicalUrl: 'https://store.steampowered.com/app/632470/' }],
            },
          },
        ],
        posts: [
          {
            id: 'p1',
            slug: 'revachol-rain',
            title: 'Revachol Rain',
            summary: 'Summary',
            url: 'https://alice.example/articles/revachol-rain',
            publishedAt: '2026-12-01T11:00:00.000Z',
          },
        ],
      },
      'http://127.0.0.1:4411/touched.json',
    );
    expect(parsed).not.toBeNull();
    expect(parsed!.profile.avatarUrl).toBeNull();
    expect(parsed!.profile.spaceUrl).toBe('http://127.0.0.1:4411/');
    expect(parsed!.reviews[0].work.coverUrl).toBeNull();
    expect(parsed!.reviews[0].work.workUrl).toBeNull();
    expect(parsed!.posts[0].slug).toBe('revachol-rain');
  });

  it('supersedes stale hub review/post cards when direct-node version is fresher, suppresses older duplicates, and interleaves new items chronologically', () => {
    const t0 = Date.parse('2026-12-01T08:00:00.000Z');
    const t1 = Date.parse('2026-12-01T09:00:00.000Z');
    const t2 = Date.parse('2026-12-01T10:00:00.000Z');
    const t3 = Date.parse('2026-12-01T11:00:00.000Z');
    const t4 = Date.parse('2026-12-01T12:00:00.000Z');

    const plan = computeDirectNodeMergePlan({
      hubCards: [
        {
          id: 'hub-rev-source',
          kind: 'review',
          authorHandle: 'alice',
          sourceKeys: ['steam:632470'],
          workNormTitles: ['discoelysium'],
          tsMs: t1,
        },
        {
          id: 'hub-rev-title',
          kind: 'review',
          authorHandle: 'alice',
          sourceKeys: [],
          workNormTitles: ['千与千寻'],
          tsMs: t1,
        },
        {
          id: 'hub-rev-newer-on-cloud',
          kind: 'review',
          authorHandle: 'alice',
          sourceKeys: ['steam:1245620'],
          workNormTitles: ['eldenring'],
          tsMs: t4,
        },
        {
          id: 'hub-post-slug',
          kind: 'article',
          authorHandle: 'alice',
          postSlug: 'revachol-notes-1a2b3c4d',
          postTitleNorm: 'oldtitle',
          tsMs: t1,
        },
        {
          id: 'hub-other-author',
          kind: 'review',
          authorHandle: 'charlie',
          sourceKeys: ['steam:632470'],
          workNormTitles: ['discoelysium'],
          tsMs: t2,
        },
      ],
      incomingItems: [
        // Fresher review matching by sourceKey (even if personal node handle is 'owner', Cloud handle 'alice' matches!)
        {
          id: 'dir-rev-source',
          kind: 'review',
          authorHandles: ['alice', 'owner'],
          sourceKeys: ['steam:632470'],
          workNormTitles: ['极乐迪斯科'],
          tsMs: t3,
        },
        // Fresher review matching by normalized work title only
        {
          id: 'dir-rev-title',
          kind: 'review',
          authorHandles: ['alice'],
          sourceKeys: [],
          workNormTitles: ['千与千寻'],
          tsMs: t2,
        },
        // Stale direct-node review (Cloud is newer -> keep hub card, suppress stale duplicate)
        {
          id: 'dir-rev-stale',
          kind: 'review',
          authorHandles: ['alice'],
          sourceKeys: ['steam:1245620'],
          workNormTitles: ['eldenring'],
          tsMs: t0,
        },
        // Fresher post matching deterministic suffixed hub slug
        {
          id: 'dir-post-slug',
          kind: 'article',
          authorHandles: ['alice'],
          postSlug: 'revachol-notes',
          postTitleNorm: 'updatedtitle',
          tsMs: t3 + 500,
        },
        // Brand-new direct-only review not yet on Cloud
        {
          id: 'dir-rev-brand-new',
          kind: 'review',
          authorHandles: ['alice'],
          sourceKeys: ['douban:99999'],
          workNormTitles: ['brandnewgem'],
          tsMs: t4 + 1000,
        },
      ],
    });

    expect([...plan.supersededHubIds].sort()).toEqual(['hub-post-slug', 'hub-rev-source', 'hub-rev-title']);
    expect([...plan.keptIncomingIds].sort()).toEqual([
      'dir-post-slug',
      'dir-rev-brand-new',
      'dir-rev-source',
      'dir-rev-title',
    ]);
    // Charlie's review on the same work MUST NOT be deduplicated against Alice!
    expect(plan.mergedOrder.map(x => x.id)).toEqual([
      'dir-rev-brand-new',
      'hub-rev-newer-on-cloud',
      'dir-post-slug',
      'dir-rev-source',
      'hub-other-author',
      'dir-rev-title',
    ]);
  });

  it('strictly honors viewer private mutes and NSFW mode on direct-pulled items', () => {
    const t1 = Date.parse('2026-12-01T10:00:00.000Z');
    const items = [
      {
        id: 'safe-item',
        kind: 'review' as const,
        authorHandles: ['alice'],
        sourceKeys: ['steam:632470'],
        workNormTitles: ['discoelysium'],
        tsMs: t1,
        isNsfw: false,
      },
      {
        id: 'nsfw-item',
        kind: 'review' as const,
        authorHandles: ['alice'],
        sourceKeys: ['erogamescape:1001'],
        workNormTitles: ['whitealbum2'],
        tsMs: t1 + 1000,
        isNsfw: true,
      },
      {
        id: 'muted-work-item',
        kind: 'review' as const,
        authorHandles: ['alice'],
        sourceKeys: ['steam:999'],
        workNormTitles: ['mutedgame'],
        tsMs: t1 + 2000,
        isNsfw: false,
      },
      {
        id: 'muted-user-item',
        kind: 'review' as const,
        authorHandles: ['mallory'],
        sourceKeys: ['steam:777'],
        workNormTitles: ['anygame'],
        tsMs: t1 + 3000,
        isNsfw: false,
      },
    ];

    const hidePlan = computeDirectNodeMergePlan({
      hubCards: [],
      incomingItems: items,
      nsfwMode: 'hide',
      mutes: { handles: ['mallory'], sourceKeys: ['steam:999'] },
    });
    expect([...hidePlan.keptIncomingIds]).toEqual(['safe-item']);

    const blurPlan = computeDirectNodeMergePlan({
      hubCards: [],
      incomingItems: items,
      nsfwMode: 'blur',
      mutes: { handles: ['mallory'], sourceKeys: ['steam:999'] },
    });
    expect([...blurPlan.keptIncomingIds].sort()).toEqual(['nsfw-item', 'safe-item']);
  });

  it('stamps dedup attributes on hub cards, embeds #tp-followed-nodes-data for signed-in viewers only, and localizes direct badge cleanly across all 5 locales', () => {
    for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko'] as const) {
      withDisplayContext({ locale, avatars: {} }, () => {
        const badge = t('protocol.directNodeBadgePrefix');
        const label = t('settings.nodeUrlLabel');
        const toggle = t('settings.nodeUrlPublicToggle');
        expect(badge.length).toBeGreaterThan(0);
        expect(label.length).toBeGreaterThan(0);
        expect(toggle.length).toBeGreaterThan(0);
        expect(EMOJI_RE.test(badge + label + toggle)).toBe(false);
        expect(badge + label + toggle).not.toContain('\u4e66\u623f');
      });
    }

    const work: DemoWork = {
      id: 'wk-disco',
      primaryTitle: '极乐迪斯科',
      titlesI18n: { 'zh-CN': ['极乐迪斯科'], en: ['Disco Elysium'] },
      category: 'game',
      subtype: 'rpg',
      releaseYear: 2019,
      creatorText: 'ZA/UM',
      ratingAverage: '5.0',
      ratingCount: 1,
      sourceRefs: [
        {
          id: 'sr1',
          workId: 'wk-disco',
          namespace: 'steam',
          label: 'Steam',
          externalId: '632470',
          canonicalUrl: 'https://store.steampowered.com/app/632470/',
          extractedTitle: 'Disco Elysium',
        },
      ],
      topicTags: [],
      impressions: [],
      articles: [],
    };
    const rev: DemoFootprint = {
      id: 'st-1',
      workId: 'wk-disco',
      workTitle: '极乐迪斯科',
      category: 'game',
      userHandle: 'alice',
      userName: 'Alice',
      sourceRef: work.sourceRefs[0],
      statusAtLog: '二周目',
      ratingAtLog: 5,
      content: 'Hub cached note',
      language: 'zh',
      visibility: 'public',
      allowComments: false,
      createdAt: '2026-12-01T08:00:00.000Z',
      comments: [],
    };
    const art: DemoArticle = {
      id: 'revachol-rain',
      workId: 'wk-disco',
      workTitle: '极乐迪斯科',
      userHandle: 'alice',
      userName: 'Alice',
      title: '雨中瑞瓦肖',
      summary: 'Hub summary',
      displayMode: 'full_text',
      language: 'zh',
      linkSource: 'manual',
      allowComments: true,
      publishedAt: '2026-12-01T07:00:00.000Z',
      comments: [],
    };

    const html = renderDiscoverPage({
      display: {
        locale: 'zh-CN',
        viewer: { handle: 'bob', displayName: 'Bob', nsfwMode: 'blur' },
        avatars: {},
      },
      activeLang: 'all',
      activeTab: 'following',
      impressions: [rev],
      articles: [art],
      hasFollowingStream: true,
      followingCount: 1,
      followingImpressions: [rev],
      followingArticles: [art],
      followedDirectNodes: [
        { handle: 'alice', displayName: 'Alice', nodeUrl: 'http://127.0.0.1:4411/touched.json', host: '127.0.0.1:4411' },
      ],
      wallPosters: [],
      tier5Featured: [],
      tier4Featured: [],
      works: { 'wk-disco': work },
    });

    const win = new Window();
    win.document.write(html);
    try {
      const scriptEl = win.document.getElementById('tp-followed-nodes-data');
      expect(scriptEl).not.toBeNull();
      const parsed = JSON.parse(scriptEl!.textContent || '[]');
      expect(parsed).toEqual([
        { handle: 'alice', displayName: 'Alice', nodeUrl: 'http://127.0.0.1:4411/touched.json', host: '127.0.0.1:4411' },
      ]);

      const revCard = win.document.querySelector('[data-following-stream] article[data-feed-kind="review"]');
      expect(revCard?.getAttribute('data-feed-author-handle')).toBe('alice');
      expect(revCard?.getAttribute('data-feed-source-keys')).toContain('steam:632470');
      expect(revCard?.getAttribute('data-feed-work-norm')).toContain('极乐迪斯科');

      const postCard = win.document.querySelector('[data-following-stream] article[data-feed-kind="article"]');
      expect(postCard?.getAttribute('data-feed-author-handle')).toBe('alice');
      expect(postCard?.getAttribute('data-feed-post-slug')).toBe('revachol-rain');
      expect(postCard?.getAttribute('data-feed-post-title-norm')).toBe('雨中瑞瓦肖');
    } finally {
      win.happyDOM.close();
    }

    // Guests MUST NEVER receive #tp-followed-nodes-data.
    const guestHtml = renderDiscoverPage({
      display: { locale: 'zh-CN', viewer: null, avatars: {} },
      activeLang: 'all',
      activeTab: 'latest',
      impressions: [rev],
      articles: [],
      hasFollowingStream: false,
      followingCount: 0,
      followingImpressions: [],
      followingArticles: [],
      followedDirectNodes: [
        { handle: 'alice', displayName: 'Alice', nodeUrl: 'http://127.0.0.1:4411/touched.json', host: '127.0.0.1:4411' },
      ],
      wallPosters: [],
      tier5Featured: [],
      tier4Featured: [],
      works: { 'wk-disco': work },
    });
    expect(guestHtml).not.toContain('id="tp-followed-nodes-data"');
  });
});
