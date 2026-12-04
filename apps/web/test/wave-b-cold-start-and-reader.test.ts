import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { renderWorkCardMarkup as widgetRenderWorkCardMarkup } from '@touched/widgets';
import {
  createWebApp,
  GLOBAL_STUDY_CSS,
  type DemoArticle,
  type DemoWork,
} from '../src/index.js';
import { renderWorkPageHtml } from '../src/views/work.view.js';
import { renderArticleReaderPage } from '../src/views/article-reader.js';

function parseDoc(html: string, url = 'http://localhost/') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

async function makeFreshUser(app: ReturnType<typeof createWebApp>, handle: string, displayName = '星港旅人') {
  await app.repo.registerStudy({
    handle,
    displayName,
    email: `${handle}@gmail.com`,
    authUserId: `auth-${handle}`,
  });
  const study = app.store.studyFor(handle);
  study.bio = '';
  study.aboutMe = '';
  study.states = [];
  study.footprints = [];
  study.articles = [];
  study.topics = [];
  study.followingHandles = [];
  study.followerHandles = [];
  return study;
}

describe('De-Roughness Wave B — Cold-Start Empty States, Work Detail & Article Reader Polish', () => {
  it('1. Cold-start owner on 我 & 随笔: human 简介 + inline 完善资料 link, dual onboarding CTAs, and single-CTA empty 随笔', async () => {
    const app = createWebApp({ defaultUserHandle: 'lunar_harbor_624', allowLiveFetch: false });
    await makeFreshUser(app, 'lunar_harbor_624', '星港旅人');

    const meHtml = await (await app.request('/@lunar_harbor_624?tab=me')).text();
    const me = parseDoc(meHtml, 'http://localhost/@lunar_harbor_624?tab=me');
    try {
      const mePanel = me.doc.querySelector('[data-np-tab-panel="me"]')!;
      expect(mePanel.textContent).not.toContain('ABOUT.md');
      expect(mePanel.querySelector('.gh-about-heading')?.textContent?.trim()).toBe('简介');
      const completeLink = mePanel.querySelector('[data-complete-profile-link]');
      expect(completeLink?.getAttribute('href')).toBe('/settings#settings-profile');
      expect(completeLink?.textContent?.trim()).toBe('编辑简介');

      const onboarding = mePanel.querySelector('[data-me-owner-onboarding]');
      expect(onboarding).not.toBeNull();
      const onboardingAdd = onboarding?.querySelector('[data-me-onboarding-add-work]');
      expect(onboardingAdd?.textContent?.trim()).toBe('收录第一部作品');
      expect(onboardingAdd?.getAttribute('href')).toBe('/works/search?from=library');
      expect(onboarding?.querySelector('[data-me-onboarding-write-post]')?.textContent?.trim()).toBe('写第一篇随笔');
      expect(onboarding?.querySelector('[data-me-onboarding-discover]')?.getAttribute('href')).toBe('/');
      expect(mePanel.textContent).not.toContain('暂时还没有公开随笔');
    } finally {
      me.close();
    }

    const blogHtml = await (await app.request('/@lunar_harbor_624?tab=blog')).text();
    const blog = parseDoc(blogHtml, 'http://localhost/@lunar_harbor_624?tab=blog');
    try {
      const blogPanel = blog.doc.querySelector('[data-np-tab-panel="blog"]')!;
      expect(blogPanel.querySelector('[data-blog-page-status]')).toBeNull();
      expect(blogPanel.querySelector('.tp-blog-sort-switch')).toBeNull();
      expect(blogPanel.textContent).not.toContain('共 0 篇');
      const writeButtons = blogPanel.querySelectorAll('[data-blog-write-btn]');
      expect(writeButtons.length).toBe(1);
      expect(writeButtons[0].getAttribute('href')).toBe('/@lunar_harbor_624/blog/new');
    } finally {
      blog.close();
    }

    // Visitor sees concise empty state without owner-only onboarding or complete-profile link
    const guestApp = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    await makeFreshUser(guestApp, 'lunar_harbor_624', '星港旅人');
    const guestMeHtml = await (await guestApp.request('/@lunar_harbor_624?tab=me')).text();
    const guestMe = parseDoc(guestMeHtml, 'http://localhost/@lunar_harbor_624?tab=me');
    try {
      expect(guestMe.doc.querySelector('[data-complete-profile-link]')).toBeNull();
      expect(guestMe.doc.querySelector('[data-me-owner-onboarding]')).toBeNull();
      expect(guestMe.doc.querySelector('.tp-quiet-empty-row')?.textContent).toContain('暂时还没有公开随笔');
    } finally {
      guestMe.close();
    }
  });

  it('2. Cold-start 库 empty state hides mobile toolbar & tags desktop extension prompts, while visitor 库 defaults to highest tier and handles 共同品味 (0)', async () => {
    const app = createWebApp({ defaultUserHandle: 'lunar_harbor_624', allowLiveFetch: false });
    await makeFreshUser(app, 'lunar_harbor_624', '星港旅人');

    const ownLibHtml = await (await app.request('/@lunar_harbor_624?tab=library')).text();
    const ownLib = parseDoc(ownLibHtml, 'http://localhost/@lunar_harbor_624?tab=library');
    try {
      expect(ownLib.doc.querySelector('[data-mobile-toolbar="library"]')).toBeNull();
      expect(ownLib.doc.querySelector('.pn-empty-stage .tp-desktop-only-ext[href="/extension.zip"]')).not.toBeNull();
      expect(ownLib.doc.querySelector('.pn-empty-stage .tp-mobile-only-hint')).not.toBeNull();
      expect(ownLib.doc.getElementById('pn-add-work-dialog')).toBeNull();
      expect(ownLib.doc.querySelector('.pn-empty-stage [data-add-work-link]')?.getAttribute('href')).toBe('/works/search?from=library');
    } finally {
      ownLib.close();
    }

    const createHtml = await (await app.request('/works/search?tab=create', { headers: { accept: 'text/html' } })).text();
    const createDoc = parseDoc(createHtml, 'http://localhost/works/search?tab=create');
    try {
      expect(createDoc.doc.querySelector('.tp-ws-ext-tip.tp-desktop-only-ext a[href="/extension.zip"]')).not.toBeNull();
    } finally {
      createDoc.close();
    }

    // Put a Tier 3 work first in lin.states so we verify visitor defaults to Tier 5 showcase work
    const lin = app.store.studyFor('lin');
    const tier3Idx = lin.states.findIndex(st => st.rating === 3);
    if (tier3Idx > 0) {
      const [tier3] = lin.states.splice(tier3Idx, 1);
      lin.states.unshift(tier3);
    }
    const expectedTopWorkId = lin.states.find(st => st.rating === 5 && st.visibility !== 'private')?.workId;
    expect(expectedTopWorkId).toBeTruthy();

    const visitLibHtml = await (await app.request('/@lin?tab=library')).text();
    const visitLib = parseDoc(visitLibHtml, 'http://localhost/@lin?tab=library');
    try {
      expect(visitLib.doc.querySelector('.pn-stage')?.getAttribute('data-current-work-id')).toBe(expectedTopWorkId);
      expect(visitLib.doc.querySelector('.pn-visitor-resonance-bar')).toBeNull();
      const sharedBtn = visitLib.doc.querySelector('#pn-filter-popover [data-pn-filter-resonance="shared"]') as unknown as HTMLElement;
      expect(sharedBtn).not.toBeNull();
      sharedBtn.click();
      expect(sharedBtn.getAttribute('aria-pressed')).toBe('true');
      expect(visitLib.doc.querySelector('[data-pn-filter-count]')?.textContent?.trim()).toBe('1');
      const sidebarSharedEmpty = visitLib.doc.querySelector('[data-pn-sidebar-shared-empty]') as unknown as HTMLElement;
      const stageEmpty = visitLib.doc.querySelector('[data-pn-stage-filter-empty]') as unknown as HTMLElement;
      expect(sidebarSharedEmpty.hidden).toBe(false);
      expect(sidebarSharedEmpty.textContent).toContain('还没有共同评价过的作品');
      expect(stageEmpty.hidden).toBe(false);
      expect(stageEmpty.textContent).toContain('还没有共同评价过的作品');

      const switchBtn = sidebarSharedEmpty.querySelector('[data-pn-switch-unseen]') as unknown as HTMLElement;
      expect(switchBtn).not.toBeNull();
      switchBtn.click();
      const unseenBtn = visitLib.doc.querySelector('#pn-filter-popover [data-pn-filter-resonance="unseen"]');
      expect(unseenBtn?.classList.contains('is-selected')).toBe(true);
      expect(unseenBtn?.getAttribute('aria-pressed')).toBe('true');
      expect(stageEmpty.hidden).toBe(true);
    } finally {
      visitLib.close();
    }
  });

  it('3. Work detail /works/:id fixes rating-only empty-quote contradiction, sparse layout, 0-rating taste hint, and omits empty also-liked', async () => {
    const work: DemoWork = {
      id: 'hollow-knight-solo',
      primaryTitle: '空洞骑士',
      titlesI18n: { 'zh-CN': ['空洞骑士'], en: ['Hollow Knight'] },
      category: 'game',
      subtype: 'indie',
      releaseYear: 2017,
      creatorText: 'Team Cherry',
      ratingAverage: '5.0',
      ratingCount: 1,
      sourceRefs: [],
      topicTags: [],
      impressions: [],
      articles: [],
    };
    const ratingOnlyReview = {
      id: 'st-hk-1',
      workId: work.id,
      workTitle: work.primaryTitle,
      userHandle: 'ukiyo-dev',
      userName: 'ukiyo-dev',
      ratingAtLog: 5,
      status: 'done',
      partContext: '',
      content: '',
      language: 'zh',
      visibility: 'public' as const,
      allowComments: false,
      createdAt: '2026-12-01',
      sourceRef: { id: 'sr-hk', namespace: 'steam', externalId: '367520', canonicalUrl: 'https://store.steampowered.com/app/367520', label: 'Steam' },
      comments: [],
    };

    const html = renderWorkPageHtml({
      display: { locale: 'zh-CN', viewer: { handle: 'lunar_harbor_624', displayName: '星港旅人' }, avatars: {} },
      work,
      relatedWorks: [],
      impressions: [ratingOnlyReview],
      articles: [],
      alsoLikedStates: [],
      worksMap: { [work.id]: work },
      viewerWorkState: null,
      viewerRatedCount: 0,
      langParam: 'all',
      sort: 'taste',
    });
    const parsed = parseDoc(html, 'http://localhost/works/hollow-knight-solo?sort=taste');
    try {
      expect(parsed.doc.body.textContent).not.toContain('还没有评价，写下第一条吧');
      expect(parsed.doc.querySelector('.emby-hero-stage blockquote.pn-editorial-quote')).toBeNull();
      expect(parsed.doc.querySelector('.tp-work-reviews-sec')?.classList.contains('is-single-review')).toBe(true);
      expect(parsed.doc.querySelector('[data-impressions-list]')?.classList.contains('tp-reviews-single')).toBe(true);
      expect(parsed.doc.querySelector('[data-work-taste-zero-hint]')?.textContent?.trim()).toContain('评价作品后，可按品味排序');
      expect(parsed.doc.querySelector('[data-also-liked]')).toBeNull();
    } finally {
      parsed.close();
    }

    // Zero reviews omits Hero quote (Option C: no defaultLeadQuote filler), and rated viewer does not see 0-rating hint
    const emptyWork: DemoWork = { ...work, id: 'zero-work', ratingCount: 0 };
    const zeroHtml = renderWorkPageHtml({
      display: { locale: 'zh-CN', viewer: null, avatars: {} },
      work: emptyWork,
      relatedWorks: [],
      impressions: [],
      articles: [],
      alsoLikedStates: [],
      worksMap: { [emptyWork.id]: emptyWork },
      viewerWorkState: null,
      langParam: 'all',
      sort: 'top',
    });
    expect(zeroHtml).not.toContain('还没有评价，写下第一条吧');
    expect(zeroHtml).not.toContain('pn-editorial-quote');

    const ratedViewerHtml = renderWorkPageHtml({
      display: { locale: 'zh-CN', viewer: { handle: 'lin', displayName: '林深' }, avatars: {} },
      work,
      relatedWorks: [],
      impressions: [ratingOnlyReview],
      articles: [],
      alsoLikedStates: [],
      worksMap: { [work.id]: work },
      viewerWorkState: null,
      viewerRatedCount: 3,
      langParam: 'all',
      sort: 'taste',
    });
    expect(ratedViewerHtml).not.toContain('data-work-taste-zero-hint');
  });

  it('4. Article reader /articles/:id renders AJAX follow for visitors, in-site work card copy & author review note, while keeping external widget untouched', () => {
    const work: DemoWork = {
      id: 'disco-elysium',
      primaryTitle: '极乐迪斯科',
      titlesI18n: { 'zh-CN': ['极乐迪斯科'] },
      category: 'game',
      subtype: 'rpg',
      releaseYear: 2019,
      creatorText: 'ZA/UM',
      ratingAverage: '5.0',
      ratingCount: 2,
      sourceRefs: [{ id: 'sr-1', namespace: 'steam', externalId: '632470', canonicalUrl: 'https://store.steampowered.com/app/632470', label: 'Steam' }],
      topicTags: [],
      impressions: [],
      articles: [],
    };
    const article: DemoArticle = {
      id: 'art-test-1',
      workId: work.id,
      workIds: [work.id],
      workTitle: work.primaryTitle,
      userHandle: 'ukiyo-dev',
      userName: 'ukiyo-dev',
      title: '瑞瓦肖的雨夜笔记',
      summary: '这段是文章自己的摘要，不应该被复制到作品卡片里',
      contentMarkdown: '## 第一节\n\n正文内容。\n\n## 第二节\n\n更多内容。',
      displayMode: 'full_text',
      language: 'zh',
      linkSource: 'manual',
      visibility: 'public',
      allowComments: true,
      publishedAt: '2026-12-01',
      comments: [],
    };

    const visitorHtml = renderArticleReaderPage({
      display: { locale: 'zh-CN', viewer: { handle: 'lunar_harbor_624', displayName: '星港旅人' }, avatars: {} },
      article,
      work,
      author: { handle: 'ukiyo-dev', displayName: 'ukiyo-dev', bio: '喜欢慢节奏叙事' },
      authorWorkStates: {
        [work.id]: { rating: 5, systemList: '5', statusText: '二周目通关', summaryNote: '作者自己的作品评价金句。' },
      },
      viewerFollowingAuthor: false,
      worksMap: { [work.id]: work },
      siteOrigin: 'https://touched.page',
      activeTab: 'article',
    });
    const v = parseDoc(visitorHtml, 'http://localhost/articles/art-test-1');
    try {
      const authorCard = v.doc.querySelector('.essay-author-card')!;
      expect(authorCard.textContent).not.toContain('写随笔');
      const followForm = authorCard.querySelector('[data-follow-ajax-form]');
      expect(followForm?.getAttribute('data-target-handle')).toBe('ukiyo-dev');
      expect(authorCard.querySelector('[data-follow-toggle-btn]')?.textContent?.trim()).toBe('+ 关注');

      const workCard = v.doc.querySelector('.essay-work-card')!;
      expect(workCard.querySelector('.discuss-link')?.textContent?.trim()).toBe('作品页 →');
      expect(workCard.textContent).not.toContain('在 touched.page 查看同好评价');
      expect(workCard.querySelector('.work-note')?.textContent?.trim()).toBe('作者自己的作品评价金句。');
      expect(workCard.textContent).not.toContain('不应该被复制到作品卡片里');
    } finally {
      v.close();
    }

    // Author viewing own article still gets 写随笔
    const authorHtml = renderArticleReaderPage({
      display: { locale: 'zh-CN', viewer: { handle: 'ukiyo-dev', displayName: 'ukiyo-dev' }, avatars: {} },
      article,
      work,
      author: { handle: 'ukiyo-dev', displayName: 'ukiyo-dev', bio: '喜欢慢节奏叙事' },
      authorWorkStates: {},
      worksMap: { [work.id]: work },
      siteOrigin: 'https://touched.page',
      activeTab: 'article',
    });
    const a = parseDoc(authorHtml, 'http://localhost/articles/art-test-1');
    try {
      expect(a.doc.querySelector('.essay-author-card')?.textContent).toContain('写随笔');
      expect(a.doc.querySelector('.essay-author-card [data-follow-ajax-form]')).toBeNull();
      // Without author review note, work card omits note instead of duplicating article.summary
      expect(a.doc.querySelector('.essay-work-card .work-note')).toBeNull();
    } finally {
      a.close();
    }

    // External widget keeps original copy untouched
    const extHtml = widgetRenderWorkCardMarkup({
      workTitle: '极乐迪斯科',
      discussUrl: 'https://touched.page/works/disco-elysium',
      locale: 'zh-CN',
    });
    expect(extHtml).toContain('在 touched.page 查看同好评价 →');

    // Wave B CSS includes mobile work-edit clearance, sticky topbar, wrapped tier bar, and comment-sort fix
    expect(GLOBAL_STUDY_CSS).toContain('calc(124px + env(safe-area-inset-bottom, 0px))');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-comment-sort-bar { overflow: hidden; flex-shrink: 0; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-add-work-dialog');
  });
});
