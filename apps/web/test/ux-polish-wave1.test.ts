import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, getAppCssPath, getAppJsPath } from '../src/index.js';
import { renderArticleReaderPage } from '../src/views/article-reader.js';
import { renderTopicEditPage } from '../src/views/topic-edit.view.js';
import { renderWorkPageHtml } from '../src/views/work.view.js';
import { renderWorkEditPage } from '../src/views/work-edit.view.js';
import type { DemoArticle, DemoUserStudy, DemoWork } from '../src/data.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/ux-wave1-test-');
  const app = createWebApp({ persistFilePath: join(dir, 'state.json'), defaultUserHandle, enableDemoAuth: true });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/') {
  const win = new Window({ url });
  win.document.write(html);
  return {
    doc: win.document,
    close: () => win.happyDOM.close(),
  };
}

describe('UX Polish Wave 1 — 7 P0 Fixes + 3 Data-Correctness Fixes', () => {
  it('P0 #1: restores explicit primary Save button, dirty hint, and working persistence on Work Editor', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const getRes = await app.request('/@lin/works/disco-elysium/edit');
      expect(getRes.status).toBe(200);
      const { doc, close } = parseDoc(await getRes.text());
      try {
        const cardBar = doc.querySelector('.pn-edit-main .pn-edit-card-bar');
        expect(cardBar).not.toBeNull();
        expect(doc.querySelector('.pn-edit-topbar')).toBeNull();
        const saveBtn = cardBar?.querySelector('button[type="submit"][data-work-edit-save-btn]');
        expect(saveBtn?.textContent?.trim()).toBe('保存');
        expect(saveBtn?.getAttribute('form')).toBe('pn-work-edit-form');
        const dirtyHint = cardBar?.querySelector('[data-work-edit-dirty-hint]');
        expect(dirtyHint).not.toBeNull();
        expect(dirtyHint?.hasAttribute('hidden')).toBe(true);
        const footer = doc.querySelector('[data-work-edit-footer]');
        expect(footer).not.toBeNull();
        expect(footer?.querySelector('[data-work-edit-save-btn]')).toBeNull();
        const delBtn = footer?.querySelector('[data-delete-work-btn]');
        expect(delBtn?.textContent?.trim()).toBe('移出作品库');
      } finally {
        close();
      }

      // Submitting edits persists rating, statusText, and note and shows saved confirmation toast
      const body = new URLSearchParams({
        activeTab: 'general',
        from: 'library',
        rating: '4',
        placement: 'library',
        statusText: '三周目探索中',
        note: '更新后的感触，应当持久保存。',
      });
      const postRes = await app.request('/@lin/works/disco-elysium/edit', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      expect(postRes.status).toBe(303);
      const loc = postRes.headers.get('location') || '';
      expect(loc).toContain('/@lin/works/disco-elysium/edit?tab=general&from=library&saved=1');

      const reloadedRes = await app.request(loc);
      expect(reloadedRes.status).toBe(200);
      const { doc: doc2, close: close2 } = parseDoc(await reloadedRes.text());
      try {
        expect(doc2.querySelector('[data-work-edit-saved]')?.textContent).toContain('已保存');
        const checkedRating = doc2.querySelector('input[name="rating"]:checked') as HTMLInputElement | null;
        expect(checkedRating?.value).toBe('4');
        const statusInput = doc2.querySelector('input[name="statusText"]') as HTMLInputElement | null;
        expect(statusInput?.value).toBe('三周目探索中');
        const noteArea = doc2.querySelector('textarea[name="note"]') as HTMLTextAreaElement | null;
        expect(noteArea?.value).toBe('更新后的感触，应当持久保存。');
      } finally {
        close2();
      }

      // Even for a work not yet in the user's library, Save button is still rendered
      const enNewHtml = await (await app.request('/@lin/works/disco-elysium/edit?hl=en')).text();
      expect(enNewHtml).toContain('data-work-edit-save-btn');
      expect(enNewHtml).toContain('>Save<');
    } finally {
      cleanup();
    }
  });

  it('P0 #2: decouples mobile visitor collect verb (+ 收藏 / + Collect) from Unrated status label across all 5 locales', async () => {
    const { app, cleanup } = createIsolatedApp('newbie');
    try {
      const cases: Array<[string, string, string]> = [
        ['zh-CN', '+ 收藏', '+ 未评价'],
        ['zh-TW', '+ 收藏', '+ 未評價'],
        ['ja', '+ 保存', '+ 未評価'],
        ['ko', '+ 담기', '+ 미평가'],
        ['en', '+ Collect', '+ Unrated'],
      ];
      for (const [hl, expected, forbidden] of cases) {
        const html = await (await app.request(`/@lin?tab=library&hl=${hl}`)).text();
        const { doc, close } = parseDoc(html);
        try {
          const btns = Array.from(doc.querySelectorAll('.pn-mob-collect-btn'));
          expect(btns.length).toBeGreaterThan(0);
          for (const btn of btns) {
            expect(btn.textContent?.trim()).toBe(expected);
            expect(btn.textContent?.trim()).not.toBe(forbidden);
          }
        } finally {
          close();
        }
      }
    } finally {
      cleanup();
    }
  });

  it('P0 #3 & P0 #4: clamps mobile floating nav width with ellipsis truncation and portals custom select popovers', async () => {
    const { app, cleanup } = createIsolatedApp(null);
    try {
      app.store.registerStudy({
        handle: 'ukiyo-dev',
        displayName: 'Ukiyo Dev',
        email: 'ukiyodev@gmail.com',
        authUserId: 'auth-ukiyo-dev',
      });

      const html = await (await app.request('/@ukiyo-dev?tab=library')).text();
      const { doc, close } = parseDoc(html);
      try {
        const firstTab = doc.querySelector('.header-space-tabs .np-tab-trigger:first-of-type');
        expect(firstTab?.textContent?.trim()).toBe('TA');
        expect(firstTab?.getAttribute('aria-label')).toBe('@ukiyo-dev');
        const appCss = await (await app.request(getAppCssPath())).text();
        const appJs = await (await app.request(getAppJsPath())).text();
        expect(html).toContain(`href="${getAppCssPath()}"`);
        expect(html).toContain(`src="${getAppJsPath()}"`);
        expect(appCss).toContain('max-width: min(calc(100% - 96px), calc(100vw - 118px))');
        expect(appCss).toContain('.header-space-tabs .np-tab-trigger:first-of-type');
        expect(appCss).toContain('text-overflow: ellipsis; white-space: nowrap;');
        expect(appJs).toContain('positionCustomSelectPopover');
        expect(appCss).toContain('.tp-select-popover.is-portaled');
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('P0 #5: renders Desktop and Mobile 0-match empty-filter states with View All reset instead of ghost stage / blank screen', async () => {
    const { app, cleanup } = createIsolatedApp('zeroshare');
    try {
      app.store.registerStudy({
        handle: 'zeroshare',
        displayName: 'Zero Share',
        email: 'zeroshare@gmail.com',
        authUserId: 'auth-zeroshare',
      });
      // zeroshare has 0 rated works in common with lin -> resonance=shared has 0 matches
      const sharedHtml = await (await app.request('/@lin?tab=library&resonance=shared')).text();
      const { doc, close } = parseDoc(sharedHtml);
      try {
        const stageContent = doc.querySelector('[data-pn-stage-content]');
        const stageEmpty = doc.querySelector('[data-pn-stage-filter-empty]');
        const mobEmpty = doc.querySelector('[data-mob-filter-empty]');
        expect(stageContent?.hasAttribute('hidden')).toBe(true);
        expect(stageEmpty?.hasAttribute('hidden')).toBe(false);
        expect(stageEmpty?.querySelector('[data-pn-filter-reset]')?.textContent?.trim()).toBe('查看全部');
        expect(mobEmpty?.hasAttribute('hidden')).toBe(false);
        expect(mobEmpty?.querySelector('[data-mob-filter-reset]')?.textContent?.trim()).toBe('查看全部');
      } finally {
        close();
      }

      // With default resonance=all, content is visible and empty-filter states are hidden
      const allHtml = await (await app.request('/@lin?tab=library')).text();
      const { doc: docAll, close: closeAll } = parseDoc(allHtml);
      try {
        expect(docAll.querySelector('[data-pn-stage-content]')?.hasAttribute('hidden')).toBe(false);
        expect(docAll.querySelector('[data-pn-stage-filter-empty]')?.hasAttribute('hidden')).toBe(true);
        expect(docAll.querySelector('[data-mob-filter-empty]')?.hasAttribute('hidden')).toBe(true);
      } finally {
        closeAll();
      }
    } finally {
      cleanup();
    }
  });

  it('P0 #6: sanitizes raw done/doing/wish/on_hold/dropped enum leaks in Topic Editor while keeping free-form status', () => {
    const works: Record<string, DemoWork> = {
      'w-done': {
        id: 'w-done',
        primaryTitle: '遗留状态作品',
        titlesI18n: {},
        category: 'game',
        subtype: 'RPG',
        releaseYear: 2024,
        creatorText: 'Studio A',
        ratingAverage: '4.5',
        ratingCount: 10,
        sourceRefs: [],
        topicTags: [],
        impressions: [],
        articles: [],
      },
      'w-custom': {
        id: 'w-custom',
        primaryTitle: '自由状态作品',
        titlesI18n: {},
        category: 'book',
        subtype: 'novel',
        releaseYear: 2025,
        creatorText: 'Author B',
        ratingAverage: '5.0',
        ratingCount: 20,
        sourceRefs: [],
        topicTags: [],
        impressions: [],
        articles: [],
      },
    };
    const study: DemoUserStudy = {
      handle: 'tester',
      displayName: 'Tester',
      bio: 'Bio',
      blogUrl: '',
      feedUrl: '',
      domainVerified: false,
      followingHandles: [],
      preferredLanguages: ['zh'],
      snapshotGeneratedAt: '2026-11-29',
      states: [
        {
          id: 's1',
          workId: 'w-done',
          workTitle: '遗留状态作品',
          category: 'game',
          subtype: 'RPG',
          systemList: '5',
          rating: 5,
          status: 'done',
          statusText: 'done',
          partContext: 'doing',
          summaryNote: '',
          reconsumeCount: 0,
          workUrl: '/works/w-done',
          discussUrl: '/works/w-done',
          updatedAt: '2026-11-29',
        },
        {
          id: 's2',
          workId: 'w-custom',
          workTitle: '自由状态作品',
          category: 'book',
          subtype: 'novel',
          systemList: '4',
          rating: 4,
          status: '二周目精读',
          statusText: '二周目精读',
          partContext: '',
          summaryNote: '',
          reconsumeCount: 0,
          workUrl: '/works/w-custom',
          discussUrl: '/works/w-custom',
          updatedAt: '2026-11-29',
        },
      ],
      footprints: [],
      articles: [],
      topics: [],
    };
    const html = renderTopicEditPage({
      display: { locale: 'zh-CN', viewer: { handle: 'tester', displayName: 'Tester' }, avatars: {} },
      handle: 'tester',
      study,
      works,
    });
    const { doc, close } = parseDoc(html);
    try {
      const statuses = Array.from(doc.querySelectorAll('.pn-topic-work-status')).map(el => el.textContent?.trim());
      expect(statuses).toEqual(['二周目精读']);
      expect(statuses).not.toContain('done');
      expect(statuses).not.toContain('doing');
    } finally {
      close();
    }
  });

  it('P0 #7: omits empty .gh-footprints-col and uses single-column layout on sparse Profile Home (Me tab)', async () => {
    const { app, cleanup } = createIsolatedApp('sparsewriter');
    try {
      app.store.registerStudy({
        handle: 'sparsewriter',
        displayName: 'Sparse Writer',
        email: 'sparsewriter@gmail.com',
        authUserId: 'auth-sparsewriter',
      });
      app.store.profileFor('sparsewriter')!.hasHighWeightOAuth = true;

      const pubRes = await app.request('/write/publish', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          title: 'First Solo Essay',
          contentMarkdown: 'Writing without any library footprints yet.',
          visibility: 'public',
          displayMode: 'full_text',
        }).toString(),
      });
      expect(pubRes.status).toBe(303);

      const meHtml = await (await app.request('/@sparsewriter?tab=me')).text();
      const { doc, close } = parseDoc(meHtml);
      try {
        const split = doc.querySelector('.gh-home-split');
        expect(split).not.toBeNull();
        expect(split?.classList.contains('is-single-col')).toBe(true);
        expect(doc.querySelector('.gh-footprints-col')).toBeNull();
        expect(doc.querySelector('.gh-thoughts-col')?.textContent).toContain('First Solo Essay');
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('Bonus #1 & #2: omits 0 releaseYear / empty creator capsule on /works/:id and eliminates ·· double dots', async () => {
    const sparseWork: DemoWork = {
      id: 'w-sparse',
      primaryTitle: '无年份无作者作品',
      titlesI18n: {},
      category: 'game',
      subtype: '',
      releaseYear: 0,
      creatorText: '',
      ratingAverage: '4.0',
      ratingCount: 3,
      sourceRefs: [],
      topicTags: [],
      impressions: [],
      articles: [],
    };
    const workHtml = renderWorkPageHtml({
      display: { locale: 'zh-CN', viewer: null, avatars: {} },
      work: sparseWork,
      relatedWorks: [],
      impressions: [],
      articles: [],
      alsoLikedStates: [],
      worksMap: { 'w-sparse': sparseWork },
      viewerWorkState: null,
      langParam: 'all',
    });
    const { doc: wDoc, close: wClose } = parseDoc(workHtml);
    try {
      const ribbon = wDoc.querySelector('[data-rating-summary]');
      const spans = Array.from(ribbon?.querySelectorAll('span') ?? []).map(s => s.textContent?.trim());
      expect(spans).not.toContain('0');
      expect(spans).not.toContain('');
    } finally {
      wClose();
    }

    const editHtml = renderWorkEditPage({
      display: { locale: 'zh-CN', viewer: { handle: 'tester', displayName: 'Tester' }, avatars: {} },
      handle: 'tester',
      study: {
        handle: 'tester',
        displayName: 'Tester',
        bio: '',
        blogUrl: '',
        feedUrl: '',
        domainVerified: false,
        followingHandles: [],
        preferredLanguages: ['zh'],
        snapshotGeneratedAt: '2026-11-29',
        states: [],
        footprints: [],
        articles: [],
        topics: [],
      },
      work: sparseWork,
    });
    const { doc: eDoc, close: eClose } = parseDoc(editHtml);
    try {
      const subText = eDoc.querySelector('.pn-edit-work-sub')?.textContent?.trim() || '';
      expect(subText).toBe('游戏');
      expect(subText).not.toContain('·');
    } finally {
      eClose();
    }

    // Also verify Library Stage hero meta ribbon emits zero double separator dots when creatorText is blank
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      app.store.state.works['disco-elysium'].creatorText = '';
      const libHtml = await (await app.request('/@lin?tab=library&work=disco-elysium')).text();
      const { doc: lDoc, close: lClose } = parseDoc(libHtml);
      try {
        const ribbonText = (lDoc.querySelector('.pn-hero-meta-ribbon')?.textContent || '').replace(/\s+/g, ' ').trim();
        expect(ribbonText).not.toContain('· ·');
        expect(ribbonText).not.toContain('··');
        expect(lDoc.querySelector('#pn-stage-dot-creator')?.hasAttribute('hidden')).toBe(true);
      } finally {
        lClose();
      }
    } finally {
      cleanup();
    }
  });

  it('Bonus #3: renders author actual rating on embedded essay work card and omits tier badge when unrated', () => {
    const targetWork: DemoWork = {
      id: 'w-embed',
      primaryTitle: '测试关联作品',
      titlesI18n: {},
      category: 'book',
      subtype: 'novel',
      releaseYear: 2024,
      creatorText: 'Writer',
      ratingAverage: '4.5',
      ratingCount: 5,
      sourceRefs: [],
      topicTags: [],
      impressions: [],
      articles: [],
    };
    const baseArticle: DemoArticle = {
      id: 'art-embed-1',
      workId: 'w-embed',
      workIds: ['w-embed'],
      workTitle: '测试关联作品',
      userHandle: 'lin',
      userName: '林深',
      title: '关于测试作品的长文',
      summary: '一段真实摘要',
      contentMarkdown: '这是一篇不带手写标签的长文正文。',
      displayMode: 'full_text',
      language: 'zh',
      linkSource: 'manual',
      visibility: 'public',
      allowComments: true,
      publishedAt: '2026-11-29',
      comments: [],
    };

    // Rated 4 -> displays 顶级 (not hardcoded 5 / 夯)
    const ratedHtml = renderArticleReaderPage({
      display: { locale: 'zh-CN', viewer: null, avatars: {} },
      article: baseArticle,
      work: targetWork,
      author: { handle: 'lin', displayName: '林深', bio: 'Bio' },
      authorWorkStates: { 'w-embed': { rating: 4, systemList: '4', statusText: '二刷中' } },
      worksMap: { 'w-embed': targetWork },
      siteOrigin: 'https://touched.page',
      activeTab: 'article',
    });
    const { doc: rDoc, close: rClose } = parseDoc(ratedHtml);
    try {
      const embed = rDoc.querySelector('.essay-work-card');
      expect(embed?.querySelector('.rating-score')?.textContent?.trim()).toBe('顶级');
      expect(embed?.querySelector('.rating-score')?.getAttribute('data-tier')).toBe('4');
      expect(embed?.querySelector('.status-badge')?.textContent?.trim()).toBe('二刷中');
      expect(embed?.textContent).not.toContain('夯');
    } finally {
      rClose();
    }

    // Unrated -> omits rating/tier badge cleanly
    const unratedHtml = renderArticleReaderPage({
      display: { locale: 'zh-CN', viewer: null, avatars: {} },
      article: baseArticle,
      work: targetWork,
      author: { handle: 'lin', displayName: '林深', bio: 'Bio' },
      authorWorkStates: {},
      worksMap: { 'w-embed': targetWork },
      siteOrigin: 'https://touched.page',
      activeTab: 'article',
    });
    const { doc: uDoc, close: uClose } = parseDoc(unratedHtml);
    try {
      const embed = uDoc.querySelector('.essay-work-card');
      expect(embed?.querySelector('.rating-score')).toBeNull();
      expect(embed?.querySelector('.system-list')).toBeNull();
      expect(embed?.textContent).not.toContain('夯');
    } finally {
      uClose();
    }
  });
});
