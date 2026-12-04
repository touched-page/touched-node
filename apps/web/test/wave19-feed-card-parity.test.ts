import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { DemoArticle, DemoFootprint, DemoWork } from '../src/data.js';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { localeContext } from '../src/i18n.js';
import { renderArticleCard } from '../src/views/cards.view.js';
import { renderSteamReviewCard } from '../src/views/discover-feed.js';
import { renderDiscoverFeedItemsHtml } from '../src/views/discover-infinite-cards.js';
import { CONTENT_READING_CSS } from '../src/styles/content-reading.js';
import { DISCOVER_STEAM_CSS } from '../src/styles/discover-steam.js';
import { DISCOVERY_CSS } from '../src/styles/discovery.js';

const VERIFIED_WORK: DemoWork = {
  id: 'w-verified-disco',
  category: 'game',
  subtype: 'rpg',
  primaryTitle: '极乐迪斯科',
  creatorText: 'ZA/UM',
  releaseYear: 2019,
  coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/632470/library_600x900.jpg',
  ratingAverage: '5.0',
  ratingCount: 1,
  sourceRefs: [
    {
      id: 'sr-steam-632470',
      workId: 'w-verified-disco',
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

const UNVERIFIED_WORK: DemoWork = {
  id: 'w-unverified-zine',
  category: 'book',
  subtype: 'zine',
  primaryTitle: '私人印刷小志',
  creatorText: '独立作者',
  releaseYear: 2025,
  coverUrl: 'https://unverified-cdn.example/zine-cover.jpg',
  ratingAverage: '5.0',
  ratingCount: 1,
  sourceRefs: [
    {
      id: 'sr-web-zine',
      workId: 'w-unverified-zine',
      namespace: 'web',
      label: 'Web',
      externalId: 'w-unverified-zine',
      canonicalUrl: 'https://random-zine.example/issues/1',
      extractedTitle: '私人印刷小志',
    },
  ],
  topicTags: [],
  impressions: [],
  articles: [],
};

const SAMPLE_REVIEW: DemoFootprint = {
  id: 'rev-w19-1',
  userHandle: 'lin',
  userName: '林深',
  workId: VERIFIED_WORK.id,
  workTitle: VERIFIED_WORK.primaryTitle,
  category: 'game',
  language: 'zh',
  statusAtLog: '二周目通关',
  partProgressText: '二周目通关',
  ratingAtLog: 5,
  content: [
    '首行核心感受应当与随笔标题完全一致。',
    '第一段详细正文记录系统与叙事节奏。',
    '第二段继续讨论美术与配乐的克制处理。',
    '第三段补充人物台词的层次感。',
    '第四段收尾，验证展开全文与折叠表现。',
  ].join('\n\n'),
  createdAt: '2026-12-04T09:00:00.000Z',
  allowComments: false,
  comments: [],
  likeCount: 2,
};

const SAMPLE_ARTICLE: DemoArticle = {
  id: 'art-w19-1',
  workId: VERIFIED_WORK.id,
  workIds: [VERIFIED_WORK.id],
  workTitle: VERIFIED_WORK.primaryTitle,
  userHandle: 'lin',
  userName: '林深',
  title: '重玩瑞瓦肖的几则笔记',
  summary: '记录二周目重读对话树与技能检定时发现的叙事细节。',
  contentMarkdown: '完整正文内容。',
  readingMinutes: 4,
  visibility: 'public',
  displayMode: 'full_text',
  language: 'zh',
  linkSource: 'manual',
  allowComments: true,
  publishedAt: '2026-12-04',
  comments: [],
  likeCount: 3,
};

function parseFragment(html: string) {
  const win = new Window({ url: 'http://localhost/' });
  win.document.body.innerHTML = html;
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

function createIsolatedWebApp(defaultUserHandle: string | null = null) {
  const dir = mkdtempSync('/tmp/opencode/wave19-feed-parity-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

describe('Wave 19 Lane B — Unified Shared Feed Card Template & Unverified Essay Option A', () => {
  it('1. Review and Post Discover cards share unified header, title, body, media grid & footer classes with zero inline styles on Post card', async () => {
    const worksMap = { [VERIFIED_WORK.id]: VERIFIED_WORK };
    const [reviewHtml, postWithCoverHtml, postTextOnlyHtml] = localeContext.run('zh-CN', () => [
      renderSteamReviewCard(SAMPLE_REVIEW, worksMap, { viewerHandle: 'haruka', returnTo: '/' }),
      renderArticleCard(SAMPLE_ARTICLE, worksMap, {
        viewerHandle: 'haruka',
        returnTo: '/',
        steamActionHeadline: true,
        feedDay: '2026-12-04',
      }),
      renderArticleCard(
        { ...SAMPLE_ARTICLE, id: 'art-w19-text-only', workId: '', workIds: [], workTitle: '' },
        worksMap,
        {
          viewerHandle: 'haruka',
          returnTo: '/',
          steamActionHeadline: true,
          feedDay: '2026-12-04',
        },
      ),
    ]);

    const rFrag = parseFragment(reviewHtml);
    const pFrag = parseFragment(postWithCoverHtml);
    const ptFrag = parseFragment(postTextOnlyHtml);
    try {
      // Shared header structure
      for (const frag of [rFrag, pFrag, ptFrag]) {
        const metaRow = frag.doc.querySelector('.card-meta-row');
        expect(metaRow).not.toBeNull();
        expect(metaRow?.querySelector('.tp-card-meta-main > .tp-feed-card-headline')).not.toBeNull();
        expect(metaRow?.querySelector('.tp-card-meta-main > .tp-feed-card-subline')).not.toBeNull();
        expect(metaRow?.querySelector('.tp-feed-author-link')).not.toBeNull();
        expect(metaRow?.querySelector('time.tp-feed-time')).not.toBeNull();
      }

      // Shared title, body & footer classes on Review card
      const reviewCard = rFrag.doc.querySelector('article.tp-steam-review-card[data-feed-kind="review"]');
      expect(reviewCard?.querySelector('p.tp-review-lead.tp-feed-card-title')).not.toBeNull();
      expect(reviewCard?.querySelector('div.impression-body.tp-review-card-body.tp-feed-card-body.is-clamped')).not.toBeNull();
      expect(reviewCard?.querySelector('.tp-card-expand-wrap[data-review-expand-root] > .tp-review-card-footer.tp-feed-card-footer')).not.toBeNull();
      expect(reviewCard?.querySelector('[data-review-expand]')).not.toBeNull();

      // Shared title, body & footer classes on Post cards (with & without poster)
      for (const frag of [pFrag, ptFrag]) {
        const postCard = frag.doc.querySelector('article.study-card[data-feed-kind="article"]');
        expect(postCard?.querySelector('h3.serif-heading.tp-feed-card-title')).not.toBeNull();
        expect(postCard?.querySelector('p.tp-feed-card-body.essay-excerpt-clamp')).not.toBeNull();
        expect(postCard?.querySelector('.tp-post-card-footer.tp-feed-card-footer[data-post-card-footer]')).not.toBeNull();
        // Zero inline style attributes on Post card title, link, excerpt, header, author, or date
        for (const el of Array.from(postCard!.querySelectorAll('.card-meta-row *, .tp-feed-card-title, .tp-feed-card-title a, .tp-feed-card-body'))) {
          expect(el.getAttribute('style')).toBeNull();
        }
      }
      expect(pFrag.doc.querySelector('.feed-media-layout.essay-feed-layout')).not.toBeNull();
      expect(ptFrag.doc.querySelector('.feed-media-layout')).toBeNull();
    } finally {
      await rFrag.close();
      await pFrag.close();
      await ptFrag.close();
    }
  });

  it('2. Shared CSS enforces identical 1.05rem/700 title, 0.92rem/1.64 body, align-items:center media grid, and 0.5rem footer rhythm', () => {
    expect(CONTENT_READING_CSS).toMatch(
      /\.tp-feed-card-title\s*\{[^}]*font-family:\s*var\(--tp-font-sans\);[^}]*font-size:\s*1\.05rem;[^}]*font-weight:\s*700;[^}]*line-height:\s*1\.42;[^}]*letter-spacing:\s*-0\.02em;[^}]*color:\s*var\(--tp-ink\);[^}]*margin:\s*0;/,
    );
    expect(CONTENT_READING_CSS).toMatch(
      /\.tp-review-lead\s*\{[^}]*font-family:\s*var\(--tp-font-sans\);[^}]*font-size:\s*1\.05rem;[^}]*font-weight:\s*700;[^}]*line-height:\s*1\.42;[^}]*letter-spacing:\s*-0\.02em;[^}]*color:\s*var\(--tp-ink\);/,
    );
    expect(CONTENT_READING_CSS).toMatch(
      /\.tp-feed-card-body\s*\{[^}]*font-size:\s*0\.92rem;[^}]*line-height:\s*1\.64;[^}]*color:\s*var\(--tp-ink-secondary\);[^}]*margin:\s*0\.32rem 0 0;/,
    );
    expect(CONTENT_READING_CSS).toMatch(
      /\.tp-review-card-body\s*\{[^}]*margin:\s*0\.32rem 0 0;[^}]*font-size:\s*0\.92rem;[^}]*line-height:\s*1\.64;[^}]*color:\s*var\(--tp-ink-secondary\);/,
    );
    expect(CONTENT_READING_CSS).toContain('.blog-column .study-card h3:not(.tp-feed-card-title)');
    expect(DISCOVERY_CSS).toMatch(/\.feed-media-layout\s*\{\s*align-items:\s*center;\s*\}/);
    expect(DISCOVERY_CSS).toMatch(/\.feed-media-copy \.tp-review-lead \+ \.tp-review-card-body,\s*\.feed-media-copy \.tp-feed-card-title \+ \.tp-feed-card-body\s*\{\s*margin-top:\s*0\.32rem;/);
    expect(DISCOVER_STEAM_CSS).toContain('.tp-feed-card-footer { margin-top: 0.5rem; width: 100%; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-feed-card-headline');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-feed-card-subline,');
  });

  it('3. Memory repo + view guard hide unverified work pills & covers on 推荐 essays (standalone when all unverified; verified-only when mixed) while preserving them on 关注 and /@handle', async () => {
    const { app, cleanup } = createIsolatedWebApp(null);
    try {
      app.store.state.works[UNVERIFIED_WORK.id] = { ...UNVERIFIED_WORK };
      const lin = app.store.studyFor('lin');
      const haruka = app.store.studyFor('haruka');
      haruka.followingHandles = ['lin'];

      const unverifiedOnlyArt: DemoArticle = {
        ...SAMPLE_ARTICLE,
        id: 'art-w19-unv-only',
        workId: UNVERIFIED_WORK.id,
        workIds: [UNVERIFIED_WORK.id],
        workTitle: UNVERIFIED_WORK.primaryTitle,
        title: '只关联未认证作品的随笔',
        publishedAt: '2026-12-04T12:00:00.000Z',
      };
      const mixedArt: DemoArticle = {
        ...SAMPLE_ARTICLE,
        id: 'art-w19-mixed',
        workId: UNVERIFIED_WORK.id,
        workIds: [UNVERIFIED_WORK.id, 'disco-elysium'],
        workTitle: UNVERIFIED_WORK.primaryTitle,
        title: '混合关联未认证与认证作品的随笔',
        publishedAt: '2026-12-04T11:00:00.000Z',
      };
      lin.articles.unshift(unverifiedOnlyArt, mixedArt);

      // 3a. Guest 推荐 (non-personalized)
      const guestRec = await app.repo.getDiscoverFeedPage(null, { tab: 'recommended', kind: 'posts', lang: 'all', limit: 20 });
      expect(guestRec.works[UNVERIFIED_WORK.id]).toBeUndefined();
      const guestOnly = guestRec.items.find(e => e.kind === 'post' && e.article.id === unverifiedOnlyArt.id);
      const guestMixed = guestRec.items.find(e => e.kind === 'post' && e.article.id === mixedArt.id);
      expect(guestOnly?.kind).toBe('post');
      expect(guestMixed?.kind).toBe('post');
      if (guestOnly?.kind === 'post') {
        expect(guestOnly.article.workId).toBe('');
        expect(guestOnly.article.workIds).toEqual([]);
      }
      if (guestMixed?.kind === 'post') {
        expect(guestMixed.article.workId).toBe('disco-elysium');
        expect(guestMixed.article.workIds).toEqual(['disco-elysium']);
      }

      // 3b. Signed-in personalized 推荐
      await app.repo.setPersonalizationEnabled('haruka', true);
      const harukaRec = await app.repo.getDiscoverFeedPage('haruka', { tab: 'recommended', kind: 'posts', lang: 'all', limit: 20 });
      expect(harukaRec.personalized).toBe(true);
      expect(harukaRec.works[UNVERIFIED_WORK.id]).toBeUndefined();
      const harukaOnly = harukaRec.items.find(e => e.kind === 'post' && e.article.id === unverifiedOnlyArt.id);
      const harukaMixed = harukaRec.items.find(e => e.kind === 'post' && e.article.id === mixedArt.id);
      if (harukaOnly?.kind === 'post') {
        expect(harukaOnly.article.workId).toBe('');
        expect(harukaOnly.article.workIds).toEqual([]);
      }
      if (harukaMixed?.kind === 'post') {
        expect(harukaMixed.article.workId).toBe('disco-elysium');
        expect(harukaMixed.article.workIds).toEqual(['disco-elysium']);
      }

      // 3c. Defensive view layer guard even if unfiltered raw article & worksMap are passed to tabName='latest'
      const rawWorks = { [UNVERIFIED_WORK.id]: UNVERIFIED_WORK, [VERIFIED_WORK.id]: VERIFIED_WORK };
      const rawItems = [
        { id: `post:${unverifiedOnlyArt.id}`, kind: 'post' as const, timestamp: unverifiedOnlyArt.publishedAt, dayKey: '2026-12-04', article: unverifiedOnlyArt, sourceKeys: [] },
        { id: `post:${mixedArt.id}`, kind: 'post' as const, timestamp: mixedArt.publishedAt, dayKey: '2026-12-04', article: { ...mixedArt, workIds: [UNVERIFIED_WORK.id, VERIFIED_WORK.id] }, sourceKeys: [] },
      ];
      const latestHtml = localeContext.run('zh-CN', () =>
        renderDiscoverFeedItemsHtml({ items: rawItems, works: rawWorks, viewerHandle: 'haruka', tabName: 'latest' }).html,
      );
      const latestFrag = parseFragment(latestHtml);
      try {
        const onlyCard = latestFrag.doc.querySelector(`article[data-article-id="${unverifiedOnlyArt.id}"]`);
        expect(onlyCard).not.toBeNull();
        expect(onlyCard?.hasAttribute('data-work-id')).toBe(false);
        expect(onlyCard?.querySelectorAll('.tp-note-work-pill').length).toBe(0);
        expect(onlyCard?.querySelector('.essay-feed-cover')).toBeNull();
        expect(onlyCard?.querySelector('[data-mute-action="work"]')).toBeNull();

        const mixedCard = latestFrag.doc.querySelector(`article[data-article-id="${mixedArt.id}"]`);
        expect(mixedCard?.getAttribute('data-work-id')).toBe(VERIFIED_WORK.id);
        const pills = Array.from(mixedCard?.querySelectorAll('.tp-note-work-pill') ?? []).map(el => el.textContent || '');
        expect(pills.length).toBe(1);
        expect(pills[0]).toContain(VERIFIED_WORK.primaryTitle);
        expect(pills[0]).not.toContain(UNVERIFIED_WORK.primaryTitle);
        expect(mixedCard?.querySelector('.essay-feed-cover img')?.getAttribute('src')).toContain('steamstatic');
      } finally {
        await latestFrag.close();
      }

      // 3d. 关注 (following) & /@lin preserve unverified work pills & covers!
      const following = await app.repo.getDiscoverFeedPage('haruka', { tab: 'following', kind: 'posts', lang: 'all', limit: 20 });
      expect(following.works[UNVERIFIED_WORK.id]).toBeDefined();
      const folOnly = following.items.find(e => e.kind === 'post' && e.article.id === unverifiedOnlyArt.id);
      expect(folOnly?.kind).toBe('post');
      if (folOnly?.kind === 'post') {
        expect(folOnly.article.workId).toBe(UNVERIFIED_WORK.id);
        expect(folOnly.article.workIds).toContain(UNVERIFIED_WORK.id);
      }

      const folHtml = localeContext.run('zh-CN', () =>
        renderDiscoverFeedItemsHtml({ items: following.items, works: following.works, viewerHandle: 'haruka', tabName: 'following' }).html,
      );
      const folFrag = parseFragment(folHtml);
      try {
        const folCard = folFrag.doc.querySelector(`article[data-article-id="${unverifiedOnlyArt.id}"]`);
        expect(folCard?.querySelector('.tp-note-work-pill')?.textContent).toContain(UNVERIFIED_WORK.primaryTitle);
        expect(folCard?.querySelector('.essay-feed-cover')).not.toBeNull();
      } finally {
        await folFrag.close();
      }

      const spaceHtml = await (await app.request('/@lin?tab=blog')).text();
      expect(spaceHtml).toContain(unverifiedOnlyArt.title);
      expect(spaceHtml).toContain(UNVERIFIED_WORK.primaryTitle);
    } finally {
      cleanup();
    }
  });
});
