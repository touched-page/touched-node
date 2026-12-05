import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { DemoArticle, DemoFootprint, DemoWork } from '../src/data.js';
import {
  classifyDiscoverReviewDensity,
  createWebApp,
  estimateDiscoverReviewDensity,
  GLOBAL_STUDY_CSS,
} from '../src/index.js';
import { localeContext } from '../src/i18n.js';
import { renderArticleCard } from '../src/views/cards.view.js';
import { renderSteamReviewCard } from '../src/views/discover-feed.js';
import { DISCOVER_STEAM_CSS } from '../src/styles/discover-steam.js';
import { PROFILE_CSS } from '../src/styles/profile.js';
import { CONTENT_READING_CSS } from '../src/styles/content-reading.js';

const WORK_OUTER_WILDS: DemoWork = {
  id: 'w-outer-wilds',
  category: 'game',
  subtype: 'adventure',
  primaryTitle: '星际拓荒',
  creatorText: 'Mobius Digital',
  releaseYear: 2019,
  coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/753640/library_600x900.jpg',
  ratingAverage: '5.0',
  ratingCount: 3,
  sourceRefs: [
    {
      id: 'sr-steam-753640',
      workId: 'w-outer-wilds',
      namespace: 'steam',
      label: 'Steam',
      externalId: '753640',
      canonicalUrl: 'https://store.steampowered.com/app/753640/',
      extractedTitle: 'Outer Wilds',
    },
  ],
  topicTags: [],
  impressions: [],
  articles: [],
};

const WORK_HIGURASHI: DemoWork = {
  id: 'w-higurashi',
  category: 'game',
  subtype: 'visual_novel',
  primaryTitle: '寒蝉鸣泣之时',
  creatorText: '07th Expansion',
  releaseYear: 2002,
  coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/310360/library_600x900.jpg',
  ratingAverage: '5.0',
  ratingCount: 2,
  sourceRefs: [
    {
      id: 'sr-steam-310360',
      workId: 'w-higurashi',
      namespace: 'steam',
      label: 'Steam',
      externalId: '310360',
      canonicalUrl: 'https://store.steampowered.com/app/310360/',
      extractedTitle: 'Higurashi',
    },
  ],
  topicTags: [],
  impressions: [],
  articles: [],
};

function parseFragment(html: string) {
  const win = new Window({ url: 'http://localhost/' });
  win.document.body.innerHTML = html;
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

function createIsolatedApp(defaultUserHandle: string | null = null) {
  const dir = mkdtempSync('/tmp/opencode/wave33-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

describe('Wave 33 — Discover Compact Right-End Review Cards, .gh-home-split Fix & Unified Space Post Cards', () => {
  it('1. classifyDiscoverReviewDensity deterministically separates rating, 1-3 line compact, and 4+ line/expandable full reviews', () => {
    expect(classifyDiscoverReviewDensity('')).toBe('rating');
    expect(classifyDiscoverReviewDensity('   \n  ')).toBe('rating');

    expect(classifyDiscoverReviewDensity('了解自己')).toBe('compact');
    const oneLine = estimateDiscoverReviewDensity('把青春献给身后那座辉煌的都市~');
    expect(oneLine.density).toBe('compact');
    expect(oneLine.estimatedLines).toBe(1);
    expect(oneLine.hasBody).toBe(false);

    const twoLine = estimateDiscoverReviewDensity(
      '人类历史上最好的电子游戏\n绝对的第九艺术，如果让我推荐一款游戏的话那一定就是它。',
    );
    expect(twoLine.density).toBe('compact');
    expect(twoLine.estimatedLines).toBe(2);
    expect(twoLine.hasBody).toBe(true);

    expect(
      classifyDiscoverReviewDensity(
        '冬马和纱线的结尾余韵太长了。\n第一段详细记录通关后的情绪与配乐细节。\n第二段补充角色弧光与演出节奏。\n第三段收束对冬日氛围的整体印象。',
      ),
    ).toBe('full');

    expect(classifyDiscoverReviewDensity('了解自己', true)).toBe('full');
  });

  it('2. SSR Discover review cards render right-end posters for 0-word & 1-3 line reviews and preserve 80x120 full card for 4+ line reviews', async () => {
    const worksMap = { [WORK_OUTER_WILDS.id]: WORK_OUTER_WILDS };
    const baseFp: DemoFootprint = {
      id: 'fp-base',
      userHandle: 'lin',
      userName: '林深',
      workId: WORK_OUTER_WILDS.id,
      workTitle: WORK_OUTER_WILDS.primaryTitle,
      category: 'game',
      language: 'zh-CN',
      statusAtLog: '通关',
      partProgressText: '通关',
      ratingAtLog: 5,
      content: '',
      createdAt: '2026-12-04T10:00:00.000Z',
      allowComments: false,
      comments: [],
      likeCount: 1,
    };

    const [ratingHtml, oneLineHtml, twoLineHtml, fullHtml, nsfwCompactHtml] = localeContext.run('zh-CN', () => [
      renderSteamReviewCard({ ...baseFp, id: 'fp-rating', content: '' }, worksMap, {
        viewerHandle: 'haruka',
        returnTo: '/',
      }),
      renderSteamReviewCard({ ...baseFp, id: 'fp-1line', content: '了解自己' }, worksMap, {
        viewerHandle: 'haruka',
        returnTo: '/',
      }),
      renderSteamReviewCard(
        {
          ...baseFp,
          id: 'fp-2line',
          content: '人类历史上最好的电子游戏\n绝对的第九艺术，||结局太空篝火||太震撼了。',
        },
        worksMap,
        { viewerHandle: 'haruka', returnTo: '/' },
      ),
      renderSteamReviewCard(
        {
          ...baseFp,
          id: 'fp-full',
          content: [
            '白色相簿2是一部无法复制的冬日悲歌。',
            '序章与终章在叙事节奏上形成了强烈的宿命回声。',
            '每个人物的选择都在温柔与自私之间反复拉扯，几乎没有廉价的反转。',
            '通关之后很长时间里，只要听到钢琴旋律依然会想起雪夜的机场。',
            '哪怕多年之后重玩依然会被精准击中。',
          ].join('\n\n'),
        },
        worksMap,
        { viewerHandle: 'haruka', returnTo: '/' },
      ),
      renderSteamReviewCard(
        { ...baseFp, id: 'fp-nsfw', content: '深夜通关后劲极大' },
        { [WORK_OUTER_WILDS.id]: { ...WORK_OUTER_WILDS, isNsfw: true } },
        { viewerHandle: 'haruka', returnTo: '/' },
      ),
    ]);

    const fRating = parseFragment(ratingHtml);
    const f1 = parseFragment(oneLineHtml);
    const f2 = parseFragment(twoLineHtml);
    const fFull = parseFragment(fullHtml);
    const fNsfw = parseFragment(nsfwCompactHtml);
    try {
      // Rating card: right-end poster AFTER main column inside .compact-end
      const ratingArt = fRating.doc.querySelector('article.tp-feed-micro-card.is-density-rating[data-feed-density="rating"]');
      expect(ratingArt).not.toBeNull();
      const ratingRow = ratingArt!.querySelector('.compact-end');
      expect(Array.from(ratingRow!.children).map(el => el.classList.contains('compact-end-poster'))).toEqual([false, true]);
      expect(ratingArt!.querySelector('.compact-end-review')).toBeNull();
      expect(ratingArt!.querySelector('[data-pn-collect-work]')).not.toBeNull();

      // 1-line compact card: compact-1 poster at right end + bold lead
      const oneArt = f1.doc.querySelector('article.tp-feed-micro-card.is-density-compact-1[data-feed-density="compact"]');
      expect(oneArt).not.toBeNull();
      expect(oneArt!.querySelector('.compact-end-review .tp-review-lead')?.textContent?.trim()).toBe('了解自己');
      expect(oneArt!.querySelector('.compact-end-review .tp-review-card-body')).toBeNull();
      expect(Array.from(oneArt!.querySelector('.compact-end')!.children).map(el => el.classList.contains('compact-end-poster'))).toEqual([false, true]);

      // 2-line compact card: compact-2 poster + bold lead + body with intact spoiler markup
      const twoArt = f2.doc.querySelector('article.tp-feed-micro-card.is-density-compact-2[data-feed-density="compact"]');
      expect(twoArt).not.toBeNull();
      expect(twoArt!.querySelector('.compact-end-review .tp-review-lead')?.textContent?.trim()).toBe('人类历史上最好的电子游戏');
      expect(twoArt!.querySelector('.compact-end-review .tp-review-card-body .tp-spoiler')?.textContent?.trim()).toBe('结局太空篝火');

      // 4+ line full card: preserved .tp-steam-review-card + .feed-mini-poster + expand button
      const fullArt = fFull.doc.querySelector('article.tp-steam-review-card[data-feed-density="full"]');
      expect(fullArt).not.toBeNull();
      expect(fullArt!.querySelector('.feed-mini-poster')).not.toBeNull();
      expect(fullArt!.querySelector('[data-review-expand]')).not.toBeNull();

      // NSFW compact card: zero proxy + blurred cover veil intact
      const nsfwPoster = fNsfw.doc.querySelector('.compact-end-poster.tp-nsfw-cover.is-nsfw-blurred');
      expect(nsfwPoster).not.toBeNull();
      const nsfwImg = nsfwPoster!.querySelector('img');
      expect(nsfwImg?.getAttribute('data-no-proxy')).toBe('1');
      expect(nsfwImg?.getAttribute('src')).not.toContain('/api/proxy/image');
    } finally {
      await fRating.close();
      await f1.close();
      await f2.close();
      await fFull.close();
      await fNsfw.close();
    }

    // CSS geometry checks
    expect(DISCOVER_STEAM_CSS).toContain('width: 52px; height: 78px;');
    expect(DISCOVER_STEAM_CSS).toContain('width: 62px; height: 93px;');
    expect(DISCOVER_STEAM_CSS).toContain('width: 72px; height: 108px;');
    expect(DISCOVER_STEAM_CSS).toContain('width: 46px; height: 69px;');
    expect(DISCOVER_STEAM_CSS).toContain('width: 58px; height: 87px;');
  });

  it('3. /api/discover/feed infinite-scroll endpoint emits identical compact right-end review cards', async () => {
    const { app, cleanup } = createIsolatedApp('haruka');
    try {
      await app.repo.setPersonalizationEnabled('haruka', false);
      const lin = app.store.state.studiesByHandle.lin;
      const ratedStates = lin.states.filter(st => st.rating && st.rating >= 1 && st.systemList !== 'archive');
      ratedStates[0].summaryNote = '';
      ratedStates[0].visibility = 'public';
      ratedStates[1].summaryNote = '了解自己';
      ratedStates[1].visibility = 'public';
      const res = await app.request('/api/discover/feed?tab=recommended&kind=reviews&limit=20');
      expect(res.status).toBe(200);
      const payload = (await res.json()) as { html: string };
      const frag = parseFragment(payload.html);
      try {
        expect(frag.doc.querySelector('article.tp-feed-micro-card[data-feed-density="rating"] .compact-end-poster')).not.toBeNull();
        expect(frag.doc.querySelector('article.tp-feed-micro-card[data-feed-density="compact"] .compact-end-review')).not.toBeNull();
      } finally {
        await frag.close();
      }
    } finally {
      cleanup();
    }
  });

  it('4. /@handle Tab Me omits .is-single-col for owner with reviews & 0 posts, and caps single-col timeline for visitors', async () => {
    const { app, cleanup } = createIsolatedApp('solo');
    try {
      app.store.registerStudy({
        handle: 'solo',
        displayName: 'Solo Reviewer',
        email: 'solo@gmail.com',
        authUserId: 'auth-solo',
      });
      app.store.profileFor('solo')!.hasHighWeightOAuth = true;
      app.store.state.studiesByHandle.solo.states.push({
        id: 'st-solo-1',
        workId: 'disco-elysium',
        workTitle: '极乐迪斯科',
        category: 'game',
        systemList: '5',
        rating: 5,
        status: '通关',
        statusText: '通关',
        summaryNote: '了解自己',
        workUrl: '/works/disco-elysium',
        discussUrl: '/works/disco-elysium',
        reconsumeCount: 0,
        visibility: 'public',
        updatedAt: '2026-12-04T09:00:00.000Z',
      });

      // Owner viewing own space: has both timeline AND empty-post CTA -> NO .is-single-col
      const ownerHtml = await (await app.request('/@solo?tab=me')).text();
      const ownerFrag = parseFragment(ownerHtml);
      try {
        const split = ownerFrag.doc.querySelector('.gh-home-split');
        expect(split).not.toBeNull();
        expect(split!.classList.contains('is-single-col')).toBe(false);
        expect(ownerFrag.doc.querySelector('.gh-footprints-col')).not.toBeNull();
        expect(ownerFrag.doc.querySelector('.gh-thoughts-col .tp-quiet-empty-inline')).not.toBeNull();
      } finally {
        await ownerFrag.close();
      }

      // Guest/visitor viewing space with 0 public posts: ONLY timeline -> DOES emit .is-single-col
      const visitorApp = createIsolatedApp(null);
      try {
        visitorApp.app.store.registerStudy({
          handle: 'solo',
          displayName: 'Solo Reviewer',
          email: 'solo@gmail.com',
          authUserId: 'auth-solo',
        });
        visitorApp.app.store.profileFor('solo')!.hasHighWeightOAuth = true;
        visitorApp.app.store.state.studiesByHandle.solo.states.push({
          id: 'st-solo-v1',
          workId: 'disco-elysium',
          workTitle: '极乐迪斯科',
          category: 'game',
          systemList: '5',
          rating: 5,
          status: '通关',
          statusText: '通关',
          summaryNote: '了解自己',
          workUrl: '/works/disco-elysium',
          discussUrl: '/works/disco-elysium',
          reconsumeCount: 0,
          visibility: 'public',
          updatedAt: '2026-12-04T09:00:00.000Z',
        });
        const visitorHtml = await (await visitorApp.app.request('/@solo?tab=me')).text();
        const visitorFrag = parseFragment(visitorHtml);
        try {
          const split = visitorFrag.doc.querySelector('.gh-home-split');
          expect(split).not.toBeNull();
          expect(split!.classList.contains('is-single-col')).toBe(true);
          expect(visitorFrag.doc.querySelector('.gh-footprints-col')).not.toBeNull();
          expect(visitorFrag.doc.querySelector('.gh-thoughts-col')).toBeNull();
        } finally {
          await visitorFrag.close();
        }
      } finally {
        visitorApp.cleanup();
      }

      expect(PROFILE_CSS).toContain('.gh-home-split.is-single-col .gh-footprints-col');
      expect(PROFILE_CSS).toContain('max-width: 720px; margin-inline: auto;');
      expect(GLOBAL_STUDY_CSS).toContain('.gh-home-split.is-single-col .gh-timeline-rail');
    } finally {
      cleanup();
    }
  });

  it('5. /@handle Post cards (Tab Me & Tab Blog) place 《Work》 chips below excerpt matching Discover / and tighten short-excerpt poster height', async () => {
    const worksMap = { [WORK_HIGURASHI.id]: WORK_HIGURASHI };
    const shortPost: DemoArticle = {
      id: 'art-short-higurashi',
      userHandle: 'lin',
      userName: '林深',
      workId: WORK_HIGURASHI.id,
      workIds: [WORK_HIGURASHI.id],
      workTitle: WORK_HIGURASHI.primaryTitle,
      title: '小有感触',
      summary: '人的一生只需要玩一部旮旯给木',
      contentMarkdown: '人的一生只需要玩一部旮旯给木',
      readingMinutes: 1,
      visibility: 'public',
      displayMode: 'full_text',
      language: 'zh-CN',
      allowComments: true,
      publishedAt: '2026-12-04',
      comments: [],
      likeCount: 2,
    };
    const longPost: DemoArticle = {
      ...shortPost,
      id: 'art-long-higurashi',
      title: '雏见泽的夏日蝉鸣与悬疑结构复盘',
      summary:
        '从鬼隐篇到祭囃篇，龙骑士07用看似日常的社团游戏包裹起极度压抑的疑心暗鬼，又在解题篇中把信任与同伴关系推到高潮。',
    };

    const [shortSpaceHtml, longSpaceHtml] = localeContext.run('zh-CN', () => [
      renderArticleCard(shortPost, worksMap, { compactAuthor: true, viewerHandle: 'lin', returnTo: '/@lin' }),
      renderArticleCard(longPost, worksMap, { compactAuthor: true, viewerHandle: 'lin', returnTo: '/@lin' }),
    ]);

    const fShort = parseFragment(shortSpaceHtml);
    const fLong = parseFragment(longSpaceHtml);
    try {
      const shortCard = fShort.doc.querySelector('article.tp-blog-compact-card');
      expect(shortCard?.classList.contains('is-short-post')).toBe(true);
      // Submeta contains date + minRead ONLY — zero work badge crammed before date
      const submeta = shortCard!.querySelector('.pn-mob-submeta')!;
      expect(submeta.querySelector('.tp-blog-work-badge')).toBeNull();
      expect(submeta.querySelector('.tp-note-work-pill')).toBeNull();
      expect(submeta.textContent).toContain('2026-12-04');

      // DOM order inside .pn-mob-body: head -> submeta -> excerpt -> .tp-note-works-row
      const bodyChildren = Array.from(shortCard!.querySelector('.pn-mob-body')!.children);
      expect(bodyChildren.map(el => el.classList[0])).toEqual([
        'pn-mob-head',
        'pn-mob-submeta',
        'tp-feed-card-body',
        'tp-note-works-row',
      ]);
      const workChip = shortCard!.querySelector('.tp-note-works-row > a.pill.tp-note-work-pill');
      expect(workChip).not.toBeNull();
      expect(workChip!.textContent?.trim()).toBe('《寒蝉鸣泣之时》');

      // Long excerpt stays full 80x120 (no .is-short-post)
      const longCard = fLong.doc.querySelector('article.tp-blog-compact-card');
      expect(longCard?.classList.contains('is-short-post')).toBe(false);
      expect(longCard?.classList.contains('is-minimal-post')).toBe(false);
    } finally {
      await fShort.close();
      await fLong.close();
    }

    expect(CONTENT_READING_CSS).toContain('.tp-blog-compact-card.is-short-post .pn-mob-cover { width: 68px; height: 102px;');
  });
});
