import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { DemoFootprint, DemoUserState, DemoUserStudy, DemoWork, DiscoverBatchRatingsEntry } from '../src/data.js';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { localeContext, withDisplayContext } from '../src/i18n.js';
import { renderSteamReviewCard } from '../src/views/discover-feed.js';
import { renderBatchRatingsCard } from '../src/views/discover-infinite-cards.js';
import { renderWorkEditMergeDialog, renderWorkEditMergeRegion } from '../src/views/work-edit-merge.js';
import { renderWorkEditPage } from '../src/views/work-edit.view.js';
import { renderWorkEditMergeScript } from '../src/client/work-edit-merge.js';
import { WORK_EDITOR_UNIFIED_CSS } from '../src/styles/work-editor-unified.js';
import { WORKBENCH_CSS } from '../src/styles/workbench.js';
import { MOBILE_BORDERLESS_STREAMS_CSS } from '../src/styles/mobile-borderless-streams.js';
import { WORK_EDIT_MERGE_MESSAGES } from '../src/locales/work-edit-merge.js';

const WORK_A: DemoWork = {
  id: 'w-disco',
  category: 'game',
  subtype: 'rpg',
  primaryTitle: '极乐迪斯科',
  creatorText: 'ZA/UM',
  releaseYear: 2019,
  coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/632470/library_600x900.jpg',
  ratingAverage: '5.0',
  ratingCount: 4,
  sourceRefs: [
    {
      id: 'sr-steam-632470',
      workId: 'w-disco',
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

const WORK_B: DemoWork = {
  ...WORK_A,
  id: 'w-outer',
  primaryTitle: '星际拓荒',
  creatorText: 'Mobius Digital',
  sourceRefs: [
    {
      id: 'sr-steam-753640',
      workId: 'w-outer',
      namespace: 'steam',
      label: 'Steam',
      externalId: '753640',
      canonicalUrl: 'https://store.steampowered.com/app/753640/',
      extractedTitle: 'Outer Wilds',
    },
  ],
};

function parseFragment(html: string) {
  const win = new Window({ url: 'http://localhost/' });
  win.document.body.innerHTML = html;
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

function createIsolatedApp(defaultUserHandle: string | null = 'haruka') {
  const dir = mkdtempSync('/tmp/opencode/wave35-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

describe('Wave 35 — Mobile Borderless Hairline Streams, Viewer Rating Pill Dedup & Work Editor Polish', () => {
  it('1. deduplicates [你也评为：XX] vs [✓ 已在库中] across compact/full Discover review cards, /api/discover/feed, and batch rating drawer (SSR + client)', async () => {
    const worksMap = { [WORK_A.id]: WORK_A, [WORK_B.id]: WORK_B };
    const baseFp: DemoFootprint = {
      id: 'fp-w35-1',
      userHandle: 'lin',
      userName: '林深',
      workId: WORK_A.id,
      workTitle: WORK_A.primaryTitle,
      category: 'game',
      language: 'zh-CN',
      statusAtLog: '通关',
      partProgressText: '通关',
      ratingAtLog: 5,
      content: '了解自己',
      createdAt: '2026-12-05T08:00:00.000Z',
      allowComments: false,
      comments: [],
      likeCount: 2,
    };
    const longFp: DemoFootprint = {
      ...baseFp,
      id: 'fp-w35-long',
      content: [
        '第一段长评引言：雪夜与海湾之间的对话余韵悠长。',
        '第二段展开讨论叙事结构与角色弧光。',
        '第三段记录配乐与美术如何在终局形成回声。',
        '第四段总结二周目重新体验时的细节变化。',
      ].join('\n\n'),
    };

    const [ratedCompactHtml, ratedFullHtml, unratedInLibHtml, notInLibHtml, ratingOnlyHtml] = localeContext.run('zh-CN', () => [
      renderSteamReviewCard(baseFp, worksMap, {
        viewerHandle: 'haruka',
        viewerStatesByWorkId: { [WORK_A.id]: { systemList: '5', rating: 5 } },
        returnTo: '/',
      }),
      renderSteamReviewCard(longFp, worksMap, {
        viewerHandle: 'haruka',
        viewerStatesByWorkId: { [WORK_A.id]: { systemList: '4', rating: 4 } },
        returnTo: '/',
      }),
      renderSteamReviewCard(baseFp, worksMap, {
        viewerHandle: 'haruka',
        viewerStatesByWorkId: { [WORK_A.id]: { systemList: 'ready' } },
        returnTo: '/',
      }),
      renderSteamReviewCard(baseFp, worksMap, {
        viewerHandle: 'haruka',
        viewerStatesByWorkId: {},
        returnTo: '/',
      }),
      renderSteamReviewCard({ ...baseFp, id: 'fp-w35-rating', content: '' }, worksMap, {
        viewerHandle: 'haruka',
        viewerStatesByWorkId: { [WORK_A.id]: { systemList: '5', rating: 5 } },
        returnTo: '/',
      }),
    ]);

    const frags = [ratedCompactHtml, ratedFullHtml, unratedInLibHtml, notInLibHtml, ratingOnlyHtml].map(parseFragment);
    try {
      // Rated compact card: shows [你也评为：夯] in right slot, ZERO duplicate [✓ 已在库中]
      const [fRatedCompact, fRatedFull, fReady, fUncollected, fRatingOnly] = frags;
      expect(fRatedCompact.doc.querySelector('.tp-micro-footer-right .tp-feed-resonance-chip')?.textContent?.trim()).toBe('你也评为：夯');
      expect(fRatedCompact.doc.querySelector('.tp-feed-collected-tag')).toBeNull();
      expect(fRatedCompact.doc.querySelector('.tp-feed-collect-btn')).toBeNull();

      // Rated full card: shows [你也评为：顶级] in right slot, ZERO duplicate [✓ 已在库中]
      expect(fRatedFull.doc.querySelector('.tp-review-footer-right .tp-feed-resonance-chip')?.textContent?.trim()).toBe('你也评为：顶级');
      expect(fRatedFull.doc.querySelector('.tp-feed-collected-tag')).toBeNull();
      expect(fRatedFull.doc.querySelector('.tp-feed-collect-btn')).toBeNull();

      // Unrated in-library (`ready`) card: shows [✓ 已在库中], NO resonance chip
      expect(fReady.doc.querySelector('.tp-feed-resonance-chip')).toBeNull();
      expect(fReady.doc.querySelector('.tp-micro-footer-right .tp-feed-collected-tag')?.textContent).toContain('已在库中');

      // Not-in-library card: shows [+ 收藏] button
      expect(fUncollected.doc.querySelector('.tp-feed-resonance-chip')).toBeNull();
      expect(fUncollected.doc.querySelector('.tp-micro-footer-right .tp-feed-collect-btn')).not.toBeNull();

      // 0-word pure rating card includes mobile-only quiet metadata row (and still keeps .compact-end-review null)
      expect(fRatingOnly.doc.querySelector('.compact-end-review')).toBeNull();
      expect(fRatingOnly.doc.querySelector('.tp-rating-mob-meta')?.textContent).toContain('2019');
      expect(fRatingOnly.doc.querySelector('.tp-feed-resonance-chip')?.textContent?.trim()).toBe('你也评为：夯');
      expect(fRatingOnly.doc.querySelector('.tp-feed-collected-tag')).toBeNull();
    } finally {
      await Promise.all(frags.map(f => f.close()));
    }

    // Batch ratings card SSR + client switching deduplication
    const batchEntry: DiscoverBatchRatingsEntry = {
      kind: 'batch_ratings',
      id: 'batch-1',
      timestamp: '2026-12-05T08:00:00.000Z',
      dayKey: '2026-12-05',
      dateKey: '2026-12-05',
      userHandle: 'lin',
      userName: '林深',
      items: [
        { stateId: 'st-1', workId: WORK_A.id, workTitle: WORK_A.primaryTitle, category: 'game', rating: 5, updatedAt: '2026-12-05T08:00:00.000Z' },
        { stateId: 'st-2', workId: WORK_B.id, workTitle: WORK_B.primaryTitle, category: 'game', rating: 4, updatedAt: '2026-12-05T07:00:00.000Z' },
      ],
    };
    const batchHtml = localeContext.run('zh-CN', () =>
      renderBatchRatingsCard(batchEntry, worksMap, {
        viewerHandle: 'haruka',
        viewerStatesByWorkId: {
          [WORK_A.id]: { systemList: '5', rating: 5 },
          [WORK_B.id]: { systemList: 'ready' },
        },
      }),
    );
    const fBatch = parseFragment(batchHtml);
    try {
      expect(fBatch.doc.querySelector('[data-batch-drawer-actions] .tp-feed-resonance-chip')?.textContent?.trim()).toBe('你也评为：夯');
      expect(fBatch.doc.querySelector('[data-batch-drawer-actions] .tp-feed-collected-tag')).toBeNull();
      const serialized = JSON.parse(fBatch.doc.querySelector('.tp-feed-batch-card')!.getAttribute('data-batch-items') || '[]') as Array<{ viewerRating?: number; viewerResonanceText?: string; inLibrary: boolean }>;
      expect(serialized[0].viewerRating).toBe(5);
      expect(serialized[0].viewerResonanceText).toBe('你也评为：夯');
      expect(serialized[1].viewerRating).toBeUndefined();
      expect(serialized[1].inLibrary).toBe(true);
    } finally {
      await fBatch.close();
    }

    // End-to-end /api/discover/feed & Home / SSR: never emit both resonance chip and collected tag on any card
    const { app, cleanup } = createIsolatedApp('haruka');
    try {
      await app.repo.setPersonalizationEnabled('haruka', false);
      const apiRes = await app.request('/api/discover/feed?tab=recommended&kind=reviews&limit=20');
      expect(apiRes.status).toBe(200);
      const payload = (await apiRes.json()) as { html: string };
      const fApi = parseFragment(payload.html);
      try {
        const cards = Array.from(fApi.doc.querySelectorAll('article[data-feed-kind="review"]'));
        expect(cards.length).toBeGreaterThan(0);
        for (const card of cards) {
          const hasRes = Boolean(card.querySelector('[data-feed-resonance]'));
          const hasInLib = Boolean(card.querySelector('.tp-feed-collected-tag'));
          expect(hasRes && hasInLib).toBe(false);
        }
      } finally {
        await fApi.close();
      }
    } finally {
      cleanup();
    }
  });

  it('2. Work Editor Tab 3 always renders localized merge section heading alongside [搜索我的库] even with 0 suggestions and after dismissing all suggestions', async () => {
    const stateA: DemoUserState = {
      id: 'st-a',
      workId: WORK_A.id,
      workTitle: WORK_A.primaryTitle,
      category: 'game',
      systemList: '5',
      rating: 5,
      status: '通关',
      summaryNote: '很棒',
      workUrl: `/works/${WORK_A.id}`,
      discussUrl: `/works/${WORK_A.id}`,
      reconsumeCount: 0,
      updatedAt: '2026-12-05',
    };
    const stateB: DemoUserState = {
      ...stateA,
      id: 'st-b',
      workId: WORK_B.id,
      workTitle: WORK_B.primaryTitle,
      workUrl: `/works/${WORK_B.id}`,
      discussUrl: `/works/${WORK_B.id}`,
    };
    const study = { handle: 'lin', states: [stateA, stateB], topics: [] } as unknown as DemoUserStudy;

    // 0 suggestions across all 5 locales: heading MUST always be rendered opposite [data-merge-search]
    for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko'] as const) {
      const html = renderWorkEditPage({
        display: { locale, viewer: { handle: 'lin', displayName: 'Lin' }, avatars: {} },
        handle: 'lin',
        study,
        work: WORK_A,
        activeTab: 'media',
        mergeLibraryWorks: [WORK_A, WORK_B],
        mergeLibraryStates: [stateA, stateB],
      });
      const frag = parseFragment(html);
      try {
        const head = frag.doc.querySelector('[data-work-merge] .pn-merge-head')!;
        expect(head).not.toBeNull();
        expect(head.querySelector('[data-merge-section-heading]')?.textContent?.trim()).toBe(
          WORK_EDIT_MERGE_MESSAGES[locale]['merge.sectionTitle'],
        );
        expect(head.querySelector('[data-merge-search]')?.textContent?.trim()).toBe(
          WORK_EDIT_MERGE_MESSAGES[locale]['merge.search'],
        );
        expect(frag.doc.querySelector('[data-merge-suggestion]')).toBeNull();
      } finally {
        await frag.close();
      }
    }

    // Dismissing the last suggestion transitions heading to merge.sectionTitle instead of removing it
    const dupWork: DemoWork = { ...WORK_B, id: 'w-disco-dup', primaryTitle: '极乐迪斯科' };
    const dupState: DemoUserState = { ...stateB, id: 'st-dup', workId: dupWork.id, workTitle: dupWork.primaryTitle };
    const win = new Window({ url: 'https://touched.page/@lin/works/w-disco/edit?tab=media' });
    try {
      win.document.body.innerHTML = withDisplayContext({ locale: 'zh-CN' }, () => `
        <section data-work-edit-panel="media">
          ${renderWorkEditMergeRegion({
            handle: 'lin',
            work: WORK_A,
            state: stateA,
            libraryWorks: [WORK_A, dupWork],
            libraryStates: [stateA, dupState],
            active: true,
          })}
        </section>${renderWorkEditMergeDialog('/@lin/works/w-disco')}`);
      const fetchMock = vi.fn().mockResolvedValue(Response.json({ ok: true }));
      const toastMock = vi.fn();
      new Function('window', 'document', 'location', 'fetch', 'showToast', renderWorkEditMergeScript())(
        win,
        win.document,
        { search: '?tab=media', assign: vi.fn(), reload: vi.fn() },
        fetchMock,
        toastMock,
      );
      expect(win.document.querySelector('[data-merge-section-heading]')?.textContent?.trim()).toBe('可能是同一部');
      win.document.querySelector<import('happy-dom').HTMLElement>('[data-merge-dismiss="w-disco-dup"]')!.click();
      await vi.waitFor(() => expect(win.document.querySelector('[data-merge-suggestion]')).toBeNull());
      expect(win.document.querySelector('[data-merge-section-heading]')?.textContent?.trim()).toBe('合并重复作品');
      expect(win.document.querySelector('[data-merge-search]')).not.toBeNull();
    } finally {
      await win.happyDOM.close();
    }
  });

  it('3. verifies Work Editor 0.95rem tabs, restored mobile sources & dirty hint, and site-wide mobile borderless hairline CSS rules', () => {
    // Work Editor tabs bumped to 0.95rem on both desktop & mobile
    expect(WORK_EDITOR_UNIFIED_CSS).toContain('font-family: var(--tp-font-sans); font-size: 0.95rem; font-weight: 600;');
    expect(WORK_EDITOR_UNIFIED_CSS).toContain('height: 46px; padding: 0 0.56rem; font-size: 0.95rem;');
    // Wave 34 PC independent scroll & thin scrollbar untouched
    expect(WORK_EDITOR_UNIFIED_CSS).toContain('.pn-edit-main-scroll::-webkit-scrollbar');
    expect(WORK_EDITOR_UNIFIED_CSS).toContain('overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain;');

    // Mobile Work Editor parity restored (neither .pn-edit-sidebar-sources nor .pn-edit-dirty-hint hidden via display: none)
    const mobWorkbench = WORKBENCH_CSS.slice(WORKBENCH_CSS.indexOf('@media (max-width: 768px)'));
    expect(mobWorkbench).toContain('.pn-edit-card-bar .pn-edit-dirty-hint {\n      display: inline-block;');
    expect(mobWorkbench).toContain('.pn-edit-sidebar-sources {\n      display: flex; flex-wrap: wrap;');
    expect(mobWorkbench).not.toMatch(/\.pn-edit-sidebar-sources\s*\{\s*display:\s*none/);
    expect(mobWorkbench).not.toMatch(/\.pn-edit-card-bar\s+\.pn-edit-dirty-hint\s*\{\s*display:\s*none/);

    // Site-wide mobile borderless hairline streams included in GLOBAL_STUDY_CSS without touching .np-profile-card or /settings
    expect(GLOBAL_STUDY_CSS).toContain(MOBILE_BORDERLESS_STREAMS_CSS);
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('.tp-discover-stream > article.study-card');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('padding: 13px 14px 12px !important;');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('.tp-discover-works-card,');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('.gh-timeline-rail');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('.gh-thoughts-col > .study-card');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('.tp-blog-workbench .blog-column');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('[data-work-reviews-region] .tp-work-cards-grid > .study-card');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('.tp-track-list');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('.tp-notif-page-card .tp-notif-item');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('.tp-ws-results,');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).not.toContain('.np-profile-card');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).not.toContain('.tp-settings-');

    // Wave 35.3: Mobile 2-column .compact-end layout, centered avatar alignment (compact + full), and unified 56x84 rating/1-line poster
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-stream > \.tp-feed-micro-card \.compact-end \{\s*display:\s*flex;\s*align-items:\s*stretch;\s*gap:\s*12px;/,
    );
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-stream > \.tp-feed-micro-card \.compact-end-main \{\s*flex:\s*1 1 0;\s*min-width:\s*0;\s*display:\s*flex;\s*flex-direction:\s*column;\s*justify-content:\s*space-between;\s*gap:\s*6px;/,
    );
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-stream > \.tp-feed-micro-card \.tp-micro-headline \{\s*display:\s*flex;\s*align-items:\s*center;/,
    );
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-stream > \.tp-feed-micro-card \.tp-micro-headline-main \{\s*display:\s*flex;\s*align-items:\s*center;/,
    );
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-stream > \.tp-feed-micro-card \.tp-micro-copy \{[\s\S]*?padding-top:\s*0;/,
    );
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-stream > \.tp-steam-review-card > \.card-meta-row,\s*\.tp-discover-stream > article\[data-feed-kind="article"\] > \.card-meta-row \{\s*align-items:\s*center;/,
    );
    expect(MOBILE_BORDERLESS_STREAMS_CSS).not.toContain('display: contents;');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).not.toContain('grid-row:');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('.tp-discover-stream > .tp-feed-micro-card .tp-rating-mob-meta { display: none; }');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toContain('.tp-discover-stream > .tp-feed-micro-card .compact-end-review { margin: 0; min-width: 0; }');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-stream > \.tp-feed-micro-card \.tp-micro-footer \{[\s\S]*?flex-wrap:\s*nowrap;[\s\S]*?margin-top:\s*auto;/,
    );

    // Mobile (<= 768px) poster/cover regression lock: 0-word & 1-line unified 56x84 -> 2-line 64x96 -> 3-line 72x108 -> 4+ line / posts 80x120
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-stream > \.tp-feed-micro-card \.tp-micro-poster,\s*\.tp-discover-stream > \.tp-feed-micro-card \.compact-end-poster \{[\s\S]*?align-self:\s*center;\s*width:\s*56px;\s*height:\s*84px;\s*flex:\s*0 0 56px;/,
    );
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-stream > \.tp-feed-micro-card\.is-density-compact-1 \.compact-end-poster \{\s*width:\s*56px;\s*height:\s*84px;\s*flex:\s*0 0 56px;/,
    );
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-stream > \.tp-feed-micro-card\.is-density-compact-2 \.compact-end-poster \{\s*width:\s*64px;\s*height:\s*96px;\s*flex:\s*0 0 64px;/,
    );
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-stream > \.tp-feed-micro-card\.is-density-compact-2\[data-feed-lines="3"\] \.compact-end-poster \{\s*width:\s*72px;\s*height:\s*108px;\s*flex:\s*0 0 72px;/,
    );
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-stream \.feed-media-layout > \.feed-mini-poster,\s*\.tp-discover-stream \.essay-feed-layout > \.essay-feed-cover \{[\s\S]*?width:\s*80px;\s*height:\s*120px;\s*flex:\s*0 0 80px;/,
    );
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-stream \.tp-card-expand-wrap\.is-expanded > \.feed-media-layout > \.feed-mini-poster \{[\s\S]*?width:\s*80px;\s*height:\s*120px;\s*flex:\s*0 0 80px;/,
    );
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-track-poster \{\s*width:\s*80px;\s*height:\s*120px;\s*flex:\s*0 0 80px;/,
    );
    expect(MOBILE_BORDERLESS_STREAMS_CSS).not.toContain('width: 48px;');
    expect(MOBILE_BORDERLESS_STREAMS_CSS).not.toContain('width: 52px;');

    // Mobile-only (<= 768px) 3-column grid for 按作品找同好 matching .poster-grid (desktop > 768px untouched)
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-works-grid \{[\s\S]*?grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)\s*!important;\s*gap:\s*0\.6rem\s*!important;/,
    );
    expect(MOBILE_BORDERLESS_STREAMS_CSS).toMatch(
      /\.tp-discover-works-grid > \.poster-card:nth-child\(n \+ 5\) \{\s*display:\s*flex;/,
    );
  });

  it('4. Wave 35.3 unifies ALL Discover review headlines (0-word, 1-line, 2-line & full) to 将《...》评为 across all 5 locales', async () => {
    const worksMap = { [WORK_A.id]: WORK_A };
    const variants: Array<{ id: string; content: string }> = [
      { id: 'fp-w353-rating', content: '' },
      { id: 'fp-w353-1line', content: '了解自己' },
      { id: 'fp-w353-2line', content: '第一行短评引言\n第二行补充说明细节与节奏。' },
      {
        id: 'fp-w353-full',
        content: [
          '第一段长评引言：雪夜与海湾之间的对话余韵悠长。',
          '第二段展开讨论叙事结构与角色弧光。',
          '第三段记录配乐与美术如何在终局形成回声。',
          '第四段总结二周目重新体验时的细节变化。',
        ].join('\n\n'),
      },
    ];
    const expectations: Record<'zh-CN' | 'zh-TW' | 'en' | 'ja' | 'ko', { mustInclude: string[]; mustExclude: string[] }> = {
      'zh-CN': { mustInclude: ['将', '《极乐迪斯科》', '评为'], mustExclude: ['评价了'] },
      'zh-TW': { mustInclude: ['將', '《极乐迪斯科》', '評為'], mustExclude: ['評價了'] },
      en: { mustInclude: ['rated ', '极乐迪斯科'], mustExclude: ['reviewed'] },
      ja: { mustInclude: ['が', '『极乐迪斯科』', 'を評価しました'], mustExclude: ['がレビューしました'] },
      ko: { mustInclude: ['〈极乐迪斯科〉', '평가'], mustExclude: ['평가함'] },
    };

    for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko'] as const) {
      for (const variant of variants) {
        const html = localeContext.run(locale, () =>
          renderSteamReviewCard(
            {
              id: variant.id,
              userHandle: 'cico',
              userName: 'cico',
              workId: WORK_A.id,
              workTitle: WORK_A.primaryTitle,
              category: 'game',
              language: locale,
              statusAtLog: '正在体验',
              partProgressText: '正在体验',
              ratingAtLog: 4,
              content: variant.content,
              createdAt: '2026-12-05T08:00:00.000Z',
              allowComments: false,
              comments: [],
              likeCount: 1,
            },
            worksMap,
            { viewerHandle: 'haruka', returnTo: '/' },
          ),
        );
        const frag = parseFragment(html);
        try {
          const headlineText = (
            frag.doc.querySelector('.tp-micro-copy') ?? frag.doc.querySelector('.tp-feed-action-headline')
          )?.textContent || '';
          for (const token of expectations[locale].mustInclude) {
            expect(headlineText).toContain(token);
          }
          for (const forbidden of expectations[locale].mustExclude) {
            expect(headlineText).not.toContain(forbidden);
          }
        } finally {
          await frag.close();
        }
      }
    }
  });
});
