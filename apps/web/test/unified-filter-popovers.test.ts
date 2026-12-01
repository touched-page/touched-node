import { describe, expect, it } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp } from '../src/index.js';
import { SIDEBAR_MESSAGES } from '../src/locales/sidebar.js';

function createFixtureApp(viewerHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/unified-filter-popovers-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: viewerHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  const study = app.store.studyFor('lin');
  const [w0, w1, w2, w3] = study.states.slice(0, 4);
  w0.systemList = '5';
  w0.rating = 5;
  w0.summaryNote = '全局评价-0';
  w0.tags = ['叙事诡计', '雨夜'];
  w1.systemList = '4';
  w1.rating = 4;
  w1.summaryNote = '全局评价-1';
  w1.tags = ['配乐封神'];
  w2.systemList = '5';
  w2.rating = 5;
  w2.summaryNote = '全局评价-2';
  w2.tags = ['雨夜'];
  w3.systemList = '3';
  w3.rating = 3;
  w3.summaryNote = '全局评价-3';
  w3.tags = [];
  study.states = [w0, w1, w2, w3];
  study.topics = [
    {
      id: 'topic-wang',
      title: '王不见王',
      description: '强强对决',
      tierLabels: { '5': '真王', '4': '准王', '3': '候补', '2': '路人', '1': '退位' },
      items: [
        { workId: w0.workId, workTitle: w0.workTitle, category: w0.category, globalRating: 5, topicScore: 3, contextNote: '王不见王候补评注' },
        { workId: w1.workId, workTitle: w1.workTitle, category: w1.category, globalRating: 4, topicScore: 5, contextNote: '王不见王真王评注' },
        { workId: w2.workId, workTitle: w2.workTitle, category: w2.category, globalRating: 5, topicScore: 0, contextNote: '' },
      ],
    },
  ];
  study.articles = [
    {
      id: 'post-pub-1',
      workId: w0.workId,
      workIds: [w0.workId],
      workTitle: w0.workTitle,
      userHandle: 'lin',
      userName: '林深',
      title: '十一月的长评',
      summary: '关联第一部作品的公开随笔',
      contentMarkdown: '关联第一部作品的公开随笔正文',
      publishedAt: '2026-11-20',
      language: 'zh',
      displayMode: 'full_text',
      visibility: 'public',
      allowComments: true,
      comments: [],
    },
    {
      id: 'post-pub-2',
      workId: w1.workId,
      workIds: [w1.workId],
      workTitle: w1.workTitle,
      userHandle: 'lin',
      userName: '林深',
      title: '十月的观后随笔',
      summary: '关联第二部作品的公开随笔',
      contentMarkdown: '关联第二部作品的公开随笔正文',
      publishedAt: '2026-10-12',
      language: 'zh',
      displayMode: 'full_text',
      visibility: 'public',
      allowComments: true,
      comments: [],
    },
    {
      id: 'post-priv-3',
      workId: '',
      workIds: [],
      workTitle: '',
      userHandle: 'lin',
      userName: '林深',
      title: '十一月的私密日记',
      summary: '无关联作品的私密随笔',
      contentMarkdown: '只有自己可见的无关联随笔',
      publishedAt: '2026-11-05',
      language: 'zh',
      displayMode: 'full_text',
      visibility: 'private',
      allowComments: false,
      comments: [],
    },
  ];
  return {
    app,
    workIds: [w0.workId, w1.workId, w2.workId, w3.workId] as const,
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}

function parseDoc(html: string, url = 'http://localhost/@lin?tab=library') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('Unified Mobile & PC Filter Popover Upgrade', () => {
  it('renders 1-row symmetric mobile toolbar on 库 & 随笔 (Owner 4 slots, Visitor 3 slots) with data-study-topics on .pn-workbench', async () => {
    for (const [viewer, expectedSlots, expectedBtns] of [
      ['lin', 4, 3],
      ['haruka', 3, 2],
    ] as const) {
      const { app, cleanup } = createFixtureApp(viewer);
      try {
        const libDoc = parseDoc(await (await app.request('/@lin?tab=library')).text(), 'http://localhost/@lin?tab=library');
        const blogDoc = parseDoc(await (await app.request('/@lin?tab=blog')).text(), 'http://localhost/@lin?tab=blog');
        try {
          const libWb = libDoc.doc.querySelector('.pn-workbench[data-library-view-panel="workbench"]') as unknown as HappyElement;
          expect(libWb.hasAttribute('data-study-topics')).toBe(true);
          expect(JSON.parse(libWb.getAttribute('data-study-topics') || '[]')).toHaveLength(1);

          const libRow = libDoc.doc.querySelector('[data-mobile-toolbar="library"] .tp-mobile-toolbar-row') as unknown as HappyElement;
          const blogRow = blogDoc.doc.querySelector('[data-mobile-toolbar="blog"] .tp-mobile-toolbar-row') as unknown as HappyElement;
          expect(libRow.children).toHaveLength(expectedSlots);
          expect(blogRow.children).toHaveLength(expectedSlots);
          expect(libRow.querySelectorAll('.tp-mobile-toolbar-btn')).toHaveLength(expectedBtns);
          expect(blogRow.querySelectorAll('.tp-mobile-toolbar-btn')).toHaveLength(expectedBtns);
          expect(libRow.querySelector('select')).toBeNull();
          expect(blogRow.querySelector('select')).toBeNull();
        } finally {
          await libDoc.close();
          await blogDoc.close();
        }
      } finally {
        cleanup();
      }
    }
  });

  it('stacks Mobile 库 主题清单 -> dynamic 评价 -> 类型 -> 标签 even without .tm-workbench, and supports ?resonance=shared deep link', async () => {
    const { app, workIds, cleanup } = createFixtureApp('lin');
    const [w0Id, w1Id, w2Id] = workIds;
    try {
      const html = await (await app.request('/@lin?tab=library')).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/@lin?tab=library');
      try {
        // Prove mobile topic switching does NOT depend on .tm-workbench
        doc.querySelector('.tm-workbench')?.remove();

        const toggle = doc.querySelector('[data-mob-lib-filter-toggle]') as unknown as HappyElement;
        const badge = doc.querySelector('[data-mob-lib-filter-count]') as unknown as HappyElement;
        const pop = doc.getElementById('pn-mob-lib-filter-popover') as unknown as HappyElement;
        expect(badge.hidden).toBe(true);
        expect(pop.querySelector('[data-mob-filter-resonance-sec]')).toBeNull();

        const secLabels = Array.from(pop.querySelectorAll('.pn-filter-body > .pn-filter-section .pn-filter-sec-label')).map(el => el.textContent?.trim());
        expect(secLabels).toEqual(['主题清单', '评价', '类型', '标签']);

        toggle.click();
        expect(pop.classList.contains('is-open')).toBe(true);
        expect(toggle.getAttribute('aria-expanded')).toBe('true');

        // Select 王不见王 -> 评价 switches to 真王/准王/候补/路人/退位/未评价 + topicScore counts
        const wangPill = pop.querySelector('[data-mob-filter-topic="topic-wang"]') as unknown as HappyElement;
        wangPill.click();
        expect(badge.hidden).toBe(false);
        expect(badge.textContent?.trim()).toBe('1');
        const tierLabels = Array.from(pop.querySelectorAll('[data-mob-filter-tier] [data-mob-pill-label]')).map(el => el.textContent?.trim());
        expect(tierLabels).toEqual(['真王', '准王', '候补', '路人', '退位', '未评价']);
        const tierCounts = Array.from(pop.querySelectorAll('[data-mob-filter-tier] [data-mob-pill-count]')).map(el => el.textContent?.trim());
        expect(tierCounts).toEqual(['1', '0', '1', '0', '0', '1']);

        // Stack 真王 (5) on top of 王不见王 -> 已选 2 项 · 1 部, badge 2, only w1 visible with topic badge + note
        const tier5Pill = pop.querySelector('[data-mob-filter-tier="5"]') as unknown as HappyElement;
        tier5Pill.click();
        expect(badge.textContent?.trim()).toBe('2');
        expect(pop.querySelector('[data-mob-lib-filter-summary]')?.textContent?.trim()).toBe('已选 2 项 · 1 部');
        const visCards = Array.from(doc.querySelectorAll('.pn-mobile-card')).filter(c => (c as unknown as HappyElement).style.display !== 'none');
        expect(visCards.map(c => c.getAttribute('data-mob-card-work'))).toEqual([w1Id]);
        expect(visCards[0].querySelector('[data-mob-card-tier-label]')?.textContent?.trim()).toBe('真王');
        expect(visCards[0].querySelector('[data-mob-card-note]')?.textContent?.trim()).toBe('王不见王真王评注');

        // Reset restores all 4 works, global labels, and original order
        (pop.querySelector('[data-mob-filter-reset]') as unknown as HappyElement).click();
        expect(badge.hidden).toBe(true);
        expect(Array.from(pop.querySelectorAll('[data-mob-filter-tier] [data-mob-pill-label]')).map(el => el.textContent?.trim())).toEqual(['夯', '顶级', '人上人', 'NPC', '拉完了', '未评价']);
        const restoredVis = Array.from(doc.querySelectorAll('.pn-mobile-card')).filter(c => (c as unknown as HappyElement).style.display !== 'none');
        expect(restoredVis.map(c => c.getAttribute('data-mob-card-work')).slice(0, 3)).toEqual([w0Id, w1Id, w2Id]);

        // Escape closes popover
        doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(pop.classList.contains('is-open')).toBe(false);
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }

    // Visitor deep-link /@lin?tab=library&resonance=shared pre-activates 共同品味 with badge 1
    const visitor = createFixtureApp('haruka');
    try {
      const resHtml = await (await visitor.app.request('/@lin?tab=library&resonance=shared')).text();
      const { doc, close } = parseDoc(resHtml, 'http://localhost/@lin?tab=library&resonance=shared');
      try {
        const pop = doc.getElementById('pn-mob-lib-filter-popover') as unknown as HappyElement;
        const sharedPill = pop.querySelector('[data-mob-filter-resonance="shared"]') as unknown as HappyElement;
        const badge = doc.querySelector('[data-mob-lib-filter-count]') as unknown as HappyElement;
        const toggle = doc.querySelector('[data-mob-lib-filter-toggle]') as unknown as HappyElement;
        expect(sharedPill).not.toBeNull();
        expect(sharedPill.getAttribute('aria-pressed')).toBe('true');
        expect(badge.hidden).toBe(false);
        expect(badge.textContent?.trim()).toBe('1');
        expect(toggle.classList.contains('is-active')).toBe(true);
        const visCards = Array.from(doc.querySelectorAll('.pn-mobile-card')).filter(c => (c as unknown as HappyElement).style.display !== 'none');
        expect(visCards.length).toBeGreaterThan(0);
        for (const c of visCards) {
          expect(c.getAttribute('data-mob-card-resonance')).toBe('shared');
        }
      } finally {
        await close();
      }
    } finally {
      visitor.cleanup();
    }
  });

  it('implements PC 随笔 Plan B and Mobile 随笔 Glass Filter Popover with live stream + sidebar tree filtering and visitor privacy', async () => {
    const { app, workIds, cleanup } = createFixtureApp('lin');
    const [w0Id] = workIds;
    try {
      const ownerHtml = await (await app.request('/@lin?tab=blog')).text();
      const { doc, close } = parseDoc(ownerHtml, 'http://localhost/@lin?tab=blog');
      try {
        const wb = doc.querySelector('[data-blog-workbench]') as unknown as HappyElement;
        // PC Plan B preserves right-stage 最新|最早 + + 写随笔 AND left-rail RSS + 收起侧栏
        expect(wb.querySelector('.tp-blog-stage-head .tp-blog-sort-switch [data-blog-sort="desc"]')).not.toBeNull();
        expect(wb.querySelector('.tp-blog-stage-head .tp-blog-sort-switch [data-blog-sort="asc"]')).not.toBeNull();
        expect(wb.querySelector('.tp-blog-stage-head [data-blog-write-btn]')).not.toBeNull();
        expect(wb.querySelector('.tp-blog-time-rail a[href="/@lin/rss.xml"]')).not.toBeNull();
        expect(wb.querySelector('.tp-blog-time-rail [data-blog-sidebar-toggle]')).not.toBeNull();

        // PC popover has 时间, 关联作品, 可见性 (NO duplicate 排序)
        const pcPop = doc.getElementById('pn-blog-pc-filter-popover') as unknown as HappyElement;
        const pcToggle = wb.querySelector('[data-blog-pc-filter-toggle]') as unknown as HappyElement;
        const pcBadge = wb.querySelector('[data-blog-pc-filter-count]') as unknown as HappyElement;
        expect(pcPop.querySelector('[data-blog-filter-sort-sec]')).toBeNull();
        expect(Array.from(pcPop.querySelectorAll('.pn-filter-sec-label')).map(el => el.textContent?.trim())).toEqual(['时间', '关联作品', '可见性']);
        expect(pcPop.querySelector('[data-blog-filter-work="__none__"]')).not.toBeNull();

        // Filter by 私密 in PC popover -> updates BOTH right reading stream AND left sidebar tree
        pcToggle.click();
        expect(pcPop.classList.contains('is-open')).toBe(true);
        (pcPop.querySelector('[data-blog-filter-vis="private"]') as unknown as HappyElement).click();
        expect(pcBadge.hidden).toBe(false);
        expect(pcBadge.textContent?.trim()).toBe('1');
        expect(pcPop.querySelector('[data-blog-pc-filter-summary]')?.textContent?.trim()).toBe('已选 1 项 · 1 篇');
        const visStreamIds = Array.from(wb.querySelectorAll('[data-blog-item]')).filter(el => (el as unknown as HappyElement).style.display !== 'none').map(el => el.getAttribute('data-blog-id'));
        expect(visStreamIds).toEqual(['post-priv-3']);
        const visTimeTreeIds = Array.from(wb.querySelectorAll('[data-blog-groups-panel="time"] [data-blog-tree-item]')).filter(el => (el as unknown as HappyElement).style.display !== 'none').map(el => el.getAttribute('data-blog-tree-item'));
        expect(visTimeTreeIds).toEqual(['post-priv-3']);
        const visWorkTreeIds = Array.from(wb.querySelectorAll('[data-blog-groups-panel="work"] [data-blog-tree-item]')).filter(el => (el as unknown as HappyElement).style.display !== 'none').map(el => el.getAttribute('data-blog-tree-item'));
        expect(visWorkTreeIds).toEqual(['post-priv-3']);

        // Reset restores all 3 posts
        (pcPop.querySelector('[data-blog-filter-reset]') as unknown as HappyElement).click();
        expect(pcBadge.hidden).toBe(true);
        expect(Array.from(wb.querySelectorAll('[data-blog-item]')).filter(el => (el as unknown as HappyElement).style.display !== 'none')).toHaveLength(3);

        // Mobile popover has 排序 -> 时间 -> 关联作品 -> 可见性; 最早优先 increments badge to 1
        const mobPop = doc.getElementById('pn-blog-mob-filter-popover') as unknown as HappyElement;
        const mobBadge = wb.querySelector('[data-blog-mob-filter-count]') as unknown as HappyElement;
        expect(Array.from(mobPop.querySelectorAll('.pn-filter-sec-label')).map(el => el.textContent?.trim())).toEqual(['排序', '时间', '关联作品', '可见性']);
        expect(mobBadge.hidden).toBe(true);
        (mobPop.querySelector('[data-blog-filter-sort="asc"]') as unknown as HappyElement).click();
        expect(mobBadge.hidden).toBe(false);
        expect(mobBadge.textContent?.trim()).toBe('1');
        // PC badge stays hidden since sort is external on PC Plan B
        expect(pcBadge.hidden).toBe(true);
        // Stack linked work w0 -> mobile badge 2, only post-pub-1 visible
        (mobPop.querySelector(`[data-blog-filter-work="${w0Id}"]`) as unknown as HappyElement).click();
        expect(mobBadge.textContent?.trim()).toBe('2');
        expect(pcBadge.textContent?.trim()).toBe('1');
        const visAfterWork = Array.from(wb.querySelectorAll('[data-blog-item]')).filter(el => (el as unknown as HappyElement).style.display !== 'none').map(el => el.getAttribute('data-blog-id'));
        expect(visAfterWork).toEqual(['post-pub-1']);
      } finally {
        await close();
      }

      // ?ym= alias works on SSR
      const ymHtml = await (await app.request('/@lin?tab=blog&ym=2026-10')).text();
      const ymParsed = parseDoc(ymHtml, 'http://localhost/@lin?tab=blog&ym=2026-10');
      try {
        expect(ymParsed.doc.querySelector('[data-blog-workbench]')?.getAttribute('data-blog-active-time')).toBe('2026-10');
        const visIds = Array.from(ymParsed.doc.querySelectorAll('[data-blog-item]')).filter(el => (el as unknown as HappyElement).style.display !== 'none').map(el => el.getAttribute('data-blog-id'));
        expect(visIds).toEqual(['post-pub-2']);
      } finally {
        await ymParsed.close();
      }
    } finally {
      cleanup();
    }

    // Visitor NEVER sees 可见性 section on PC or Mobile blog filter popovers, and omits 关联作品 when no linked posts
    const visitor = createFixtureApp('haruka');
    try {
      const vHtml = await (await visitor.app.request('/@lin?tab=blog')).text();
      const vParsed = parseDoc(vHtml, 'http://localhost/@lin?tab=blog');
      try {
        expect(vParsed.doc.querySelector('#pn-blog-pc-filter-popover [data-blog-filter-vis-sec]')).toBeNull();
        expect(vParsed.doc.querySelector('#pn-blog-mob-filter-popover [data-blog-filter-vis-sec]')).toBeNull();
        expect(vParsed.doc.querySelectorAll('[data-blog-item]')).toHaveLength(2);
      } finally {
        await vParsed.close();
      }

      // When all public posts have no linked works -> 关联作品 section omitted on both PC & Mobile
      visitor.app.store.studyFor('lin').articles.forEach(a => { a.workId = ''; a.workIds = []; });
      const unlinkedHtml = await (await visitor.app.request('/@lin?tab=blog')).text();
      const uParsed = parseDoc(unlinkedHtml, 'http://localhost/@lin?tab=blog');
      try {
        expect(uParsed.doc.querySelector('#pn-blog-pc-filter-popover [data-blog-filter-works-sec]')).toBeNull();
        expect(uParsed.doc.querySelector('#pn-blog-mob-filter-popover [data-blog-filter-works-sec]')).toBeNull();
      } finally {
        await uParsed.close();
      }
    } finally {
      visitor.cleanup();
    }
  });

  it('keeps all 5 locales complete for new sidebar/filter labels with zero emojis and zero forbidden copy', () => {
    const locales = ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const;
    const baseKeys = Object.keys(SIDEBAR_MESSAGES['zh-CN']);
    const emojiRe = /\p{Extended_Pictographic}/u;
    for (const loc of locales) {
      expect(Object.keys(SIDEBAR_MESSAGES[loc])).toEqual(baseKeys);
      for (const val of Object.values(SIDEBAR_MESSAGES[loc])) {
        expect(val.trim().length).toBeGreaterThan(0);
        expect(emojiRe.test(val)).toBe(false);
        expect(val).not.toContain('书房');
        expect(val).not.toContain('書房');
      }
    }
  });
});
