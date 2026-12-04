import { describe, expect, it } from 'vitest';
import {
  createMemoryWebRepository,
  createWebApp,
  formatWorkTitleRef,
  GLOBAL_STUDY_CSS,
} from '../src/index.js';
import { createWebStore } from '../src/persistence.js';

describe('Live Audit Fix Wave — Bundle 2 (7 P1s + 80x120/60x90 Cards) & Bundle 3 (10 P2s)', () => {
  it('formats work title brackets cleanly by locale and uses singular 1 rating in English', async () => {
    expect(formatWorkTitleRef('One Last Kiss', 'zh-CN')).toBe('《One Last Kiss》');
    expect(formatWorkTitleRef('One Last Kiss', 'zh-TW')).toBe('《One Last Kiss》');
    expect(formatWorkTitleRef('One Last Kiss', 'ja')).toBe('『One Last Kiss』');
    expect(formatWorkTitleRef('One Last Kiss', 'ko')).toBe('〈One Last Kiss〉');
    expect(formatWorkTitleRef('One Last Kiss', 'en')).toBe('One Last Kiss');

    const store = createWebStore();
    const repo = createMemoryWebRepository(store);
    const work = Object.values(store.state.works)[0];
    work.ratingCount = 1;
    const app = createWebApp({ repo, defaultUserHandle: null });

    const enWorkHtml = await (await app.request(`/works/${work.id}?hl=en`)).text();
    expect(enWorkHtml).toContain('1 rating');
    expect(enWorkHtml).not.toContain('1 ratings');
    expect(enWorkHtml).toContain('class="tp-work-page-shell"');
  });

  it('never emits NSFW background-image in .emby-ambient-bg on /works/:id and centers the 960px shell', async () => {
    const store = createWebStore();
    const repo = createMemoryWebRepository(store);
    const work = Object.values(store.state.works)[0];
    work.isNsfw = true;
    work.coverUrl = 'https://pics.dmm.co.jp/digital/pcgame/sample_nsfw.jpg';
    const app = createWebApp({ repo, defaultUserHandle: 'lin' });

    const html = await (await app.request(`/works/${work.id}`)).text();
    expect(html).toContain('class="emby-ambient-bg is-nsfw-neutral"');
    expect(html).not.toContain('emby-ambient-bg" style="background-image');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-work-page-shell {\n    max-width: 960px; margin: 0 auto;');
  });

  it('unifies locked 80x120 right-side posters, full-width card footers, hairline borders, and sidebar popover alignment', async () => {
    expect(GLOBAL_STUDY_CSS).toContain('grid-template-columns: minmax(0, 1fr) 80px;');
    expect(GLOBAL_STUDY_CSS).not.toContain('grid-template-columns: minmax(0, 1fr) 60px;');
    expect(GLOBAL_STUDY_CSS).toContain('--tp-poster-hairline: rgba(15, 23, 42, 0.09);');
    expect(GLOBAL_STUDY_CSS).toContain('--tp-poster-hairline: rgba(255, 255, 255, 0.09);');
    expect(GLOBAL_STUDY_CSS).toContain('left: calc(100% + 22px);');
    expect(GLOBAL_STUDY_CSS).toContain('width: 324px; min-width: 288px; max-width: 340px;');

    const app = createWebApp({ defaultUserHandle: 'lin' });
    const profileHtml = await (await app.request('/@lin?tab=me')).text();
    expect(profileHtml).toContain('tp-post-card-body-row');
    // Footer sits outside body-row at 100% card width
    const cardIdx = profileHtml.indexOf('<article class="study-card tp-blog-compact-card');
    expect(cardIdx).toBeGreaterThan(-1);
    expect(profileHtml.slice(cardIdx, cardIdx + 2400)).toContain('tp-post-card-footer');
  });

  it('renders guest avatar silhouette SVG, hides redundant 1-item TOC, and excludes private works in Poster Studio by default', async () => {
    const store = createWebStore();
    const repo = createMemoryWebRepository(store);
    const linStudy = store.state.studiesByHandle.lin;
    // Create a headingless article (0 h2/h3)
    linStudy.articles.unshift({
      id: 'art-no-headings',
      userHandle: 'lin',
      userName: linStudy.displayName,
      workId: linStudy.states[0].workId,
      workTitle: linStudy.states[0].workTitle,
      title: 'No Headings Post',
      summary: 'Short paragraph without headings.',
      contentMarkdown: 'Just a single calm paragraph without any section headings.',
      displayMode: 'full_text',
      visibility: 'public',
      allowComments: true,
      language: 'zh-CN',
      publishedAt: '2026-12-01',
      comments: [],
    });
    // Mark one rated work private for Poster Studio test
    const rated = linStudy.states.find((s) => s.rating === 5);
    expect(rated).toBeTruthy();
    rated!.visibility = 'private';

    const guestApp = createWebApp({ repo, defaultUserHandle: null });
    const homeHtml = await (await guestApp.request('/')).text();
    expect(homeHtml).toContain('tp-guest-avatar-icon');
    expect(homeHtml).toContain('header-user-dot is-guest');

    const readerHtml = await (await guestApp.request('/articles/art-no-headings')).text();
    expect(readerHtml).toContain('essay-reader-grid is-no-toc');
    expect(readerHtml).not.toContain('class="essay-toc-sidebar"');
    expect(readerHtml).not.toContain('class="essay-toc-mobile"');

    const ownerApp = createWebApp({ repo, defaultUserHandle: 'lin' });
    const posterHtml = await (await ownerApp.request('/@lin/poster')).text();
    expect(posterHtml).toContain('data-poster-include-private');
    expect(posterHtml).not.toContain('id="np-share-modal"');
    // Private work must be excluded from initial rendered canvas work IDs and <noscript> fallback
    const stageIdx = posterHtml.indexOf('data-poster-stage');
    expect(stageIdx).toBeGreaterThan(-1);
    expect(posterHtml.slice(stageIdx)).not.toContain(rated!.workId);

    // Owner sidebar shows private lock icon & TierMaker ready pool has empty hint
    const libHtml = await (await ownerApp.request('/@lin?tab=library')).text();
    expect(libHtml).toContain('pn-list-private-icon');
    expect(libHtml).toContain('data-empty-hint="无待排作品"');
  });
});
