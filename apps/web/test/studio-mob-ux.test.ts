import { describe, expect, it } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { NOTES_MESSAGES } from '../src/locales/notes.js';
import { WAVE2_MESSAGES } from '../src/locales/wave2.js';
import { zhCN } from '../src/locales/zh-CN.js';
import { zhTW } from '../src/locales/zh-TW.js';
import { en } from '../src/locales/en.js';
import { ja } from '../src/locales/ja.js';
import { ko } from '../src/locales/ko.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/studio-mob-ux-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('Essay Publishing Flow Restoration & Mobile Library [ + ] / [ ⋯ ] Cleanup', () => {
  it('removes inline quick-post composer on /@handle?tab=blog and exposes crisp + 写随笔 entry across locales', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const expectedBtn: Array<[string, string, string, string]> = [
        ['zh-CN', '+ 写随笔', '写随笔', '标题'],
        ['zh-TW', '+ 寫隨筆', '寫隨筆', '標題'],
        ['ja', '+ 新規投稿', '新規投稿', 'タイトル'],
        ['ko', '+ 새 포스트', '새 포스트', '제목'],
        ['en', '+ New Post', 'New Post', 'Title'],
      ];
      for (const [hl, btnText, iconLabel, titlePlaceholder] of expectedBtn) {
        const blogHtml = await (await app.request(`/@lin?tab=blog&hl=${hl}`)).text();
        const { doc, close } = parseDoc(blogHtml, `http://localhost/@lin?tab=blog&hl=${hl}`);
        try {
          expect(doc.querySelector('[data-quick-note-composer]')).toBeNull();
          expect(doc.querySelector('[data-quick-note-form]')).toBeNull();
          const headWrite = doc.querySelector('.tp-blog-stage-head [data-blog-write-btn]');
          expect(headWrite?.getAttribute('href')).toBe('/@lin/blog/new');
          expect(headWrite?.textContent?.trim()).toBe(btnText);
          const mobWrite = doc.querySelector('.tp-mobile-toolbar[data-mobile-toolbar="blog"] .tp-mobile-toolbar-row [data-blog-write-btn]');
          expect(mobWrite?.getAttribute('href')).toBe('/@lin/blog/new');
          expect(mobWrite?.classList.contains('tp-icon-btn')).toBe(true);
          expect(mobWrite?.getAttribute('aria-label')).toBe(iconLabel);
          expect(mobWrite?.querySelector('svg')).not.toBeNull();
          expect(mobWrite?.querySelector('.sr-only')?.textContent?.trim()).toBe(iconLabel);
        } finally {
          close();
        }

        const writerRes = await app.request(`/@lin/blog/new?hl=${hl}`);
        expect(writerRes.status).toBe(200);
        const { doc: wdoc, close: wclose } = parseDoc(await writerRes.text(), `http://localhost/@lin/blog/new?hl=${hl}`);
        try {
          const titleInput = wdoc.querySelector('#blog-title-editor');
          expect(titleInput).not.toBeNull();
          expect(titleInput?.hasAttribute('required')).toBe(true);
          expect(titleInput?.getAttribute('placeholder')).toBe(titlePlaceholder);
        } finally {
          wclose();
        }
      }

      // Authorization guards on /@handle/blog/new
      const otherRes = await app.request('/@haruka/blog/new');
      expect(otherRes.status).toBe(403);
    } finally {
      cleanup();
    }

    const guest = createIsolatedApp(null);
    try {
      const guestRedirect = await guest.app.request('/@lin/blog/new');
      expect(guestRedirect.status).toBe(302);
      expect(guestRedirect.headers.get('location')).toBe('/login');
    } finally {
      guest.cleanup();
    }
  }, 15000);

  it('rejects blank or whitespace titles cleanly on create and edit across HTML form & JSON endpoints', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const blankJson = await app.request('/@lin/blog', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
        body: JSON.stringify({ title: '   ', contentMarkdown: 'Calm essay body', visibility: 'public' }),
      });
      expect(blankJson.status).toBe(400);
      expect(await blankJson.json()).toMatchObject({ ok: false, error: '请填写随笔标题' });

      const blankForm = await app.request('/write/publish', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'text/html' },
        body: new URLSearchParams({ title: '', contentMarkdown: 'Preserved essay body' }).toString(),
      });
      expect(blankForm.status).toBe(400);
      const errHtml = await blankForm.text();
      expect(errHtml).toContain('请填写随笔标题');
      expect(errHtml).toContain('Preserved essay body');

      const okRes = await app.request('/@lin/blog', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
        body: JSON.stringify({ title: '雨夜读书记', contentMarkdown: '静下来读完了一整章。', visibility: 'public' }),
      });
      expect(okRes.status).toBe(201);
      const { article } = (await okRes.json()) as { article: { id: string; title: string } };
      expect(article.title).toBe('雨夜读书记');

      const badEdit = await app.request(`/articles/${article.id}/edit`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
        body: JSON.stringify({ title: '  ', contentMarkdown: 'Updated body' }),
      });
      expect(badEdit.status).toBe(400);
    } finally {
      cleanup();
    }
  });

  it('cleans Mobile Owner library toolbar to ONLY [ + ] and [ ⋯ ] with labeled popover actions and interactive dismissal', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const html = await (await app.request('/@lin?tab=library')).text();
      const { doc, win, close } = parseDoc(html, 'http://localhost/@lin?tab=library');
      try {
        const toolbar = doc.querySelector('[data-library-view-panel="workbench"] .pn-mobile-toolbar') as HappyElement;
        expect(toolbar).not.toBeNull();
        const directChildren = Array.from(toolbar.children) as HappyElement[];
        // No mystery standalone [❐] or [↑] buttons directly in the toolbar
        expect(directChildren.some(el => el.hasAttribute('data-copy-discourse-md'))).toBe(false);
        expect(directChildren.some(el => el.hasAttribute('data-open-poster-page'))).toBe(false);
        // ONLY [ 🎛 ], [ + ], and [ ⋯ ] action triggers in the 1-row mobile toolbar
        const filterBtn = directChildren.find(el => el.hasAttribute('data-mob-lib-filter-toggle')) ?? null;
        const addBtn = directChildren.find(el => el.hasAttribute('data-add-work-link')) ?? null;
        const moreWrap = directChildren.find(el => el.hasAttribute('data-mob-more-wrap')) ?? null;
        const moreTrig = (moreWrap?.querySelector('[data-mob-more-trigger]') as HappyElement | null) ?? null;
        expect(filterBtn).not.toBeNull();
        expect(addBtn).not.toBeNull();
        expect(addBtn?.getAttribute('href')).toBe('/works/search?from=library');
        expect(moreTrig).not.toBeNull();
        expect(toolbar.querySelectorAll('.pn-mob-action-btn')).toHaveLength(3);

        const menu = doc.querySelector('[data-mob-more-menu]') as HappyElement;
        expect(menu).not.toBeNull();
        expect(menu.hidden).toBe(true);
        expect(moreTrig!.getAttribute('aria-expanded')).toBe('false');

        // Click [ ⋯ ] -> opens menu with clear labeled text items
        moreTrig!.click();
        expect(menu.hidden).toBe(false);
        expect(moreTrig!.getAttribute('aria-expanded')).toBe('true');

        const posterLink = menu.querySelector('[data-mob-more-poster]');
        expect(posterLink?.getAttribute('href')).toBe('/@lin/poster');
        expect(posterLink?.textContent?.trim()).toBe('生成海报');

        const copyItem = menu.querySelector('[data-copy-discourse-md="mobile"]');
        expect(copyItem?.textContent?.trim()).toBe('复制 Markdown');

        expect(menu.querySelector('[data-mob-more-new-topic]')).toBeNull();
        const manageTopicsBtn = menu.querySelector('[data-mob-more-manage-topics]') as HappyElement | null;
        expect(manageTopicsBtn).not.toBeNull();
        expect(manageTopicsBtn?.hasAttribute('data-open-manage-topics')).toBe(true);
        expect(manageTopicsBtn?.textContent?.trim()).toBe('管理主题');
        const editActiveLink = menu.querySelector('[data-edit-active-topic]') as HappyElement | null;
        expect(editActiveLink).not.toBeNull();
        expect(editActiveLink?.hidden).toBe(true);

        const archiveBtn = menu.querySelector('[data-mob-more-archive]') as HappyElement;
        expect(archiveBtn?.textContent).toContain('归档');

        // Escape key closes menu
        doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(menu.hidden).toBe(true);
        expect(moreTrig!.getAttribute('aria-expanded')).toBe('false');

        // Re-open and click outside closes menu
        moreTrig!.click();
        expect(menu.hidden).toBe(false);
        (doc.querySelector('.pn-mobile-cards') as HappyElement).click();
        expect(menu.hidden).toBe(true);

        // Re-open and click 查看归档 -> closes menu and switches to archive panel
        moreTrig!.click();
        expect(menu.hidden).toBe(false);
        archiveBtn.click();
        expect(menu.hidden).toBe(true);
        const inboxPanel = doc.querySelector('[data-library-view-panel="inbox"]') as HappyElement;
        expect(inboxPanel.style.display).not.toBe('none');
        expect(inboxPanel.getAttribute('aria-label')).toBe('归档');
        expect(inboxPanel.querySelector('h2')?.textContent).toContain('归档');
        expect(inboxPanel.textContent).not.toContain('收件箱');
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('renders mobile library filter popover cleanly (omits 主题清单 when 0 topics, zero legacy selects) and unifies archive locale copy', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      // With topics present -> renders 主题清单 section cleanly inside filter popover, zero legacy selects
      const withTopicsHtml = await (await app.request('/@lin?tab=library')).text();
      const withTopics = parseDoc(withTopicsHtml, 'http://localhost/@lin?tab=library');
      try {
        expect(withTopics.doc.querySelector('[data-mob-scope-select]')).toBeNull();
        expect(withTopics.doc.querySelector('[data-mob-cat-select]')).toBeNull();
        const mobPop = withTopics.doc.getElementById('pn-mob-lib-filter-popover') as HappyElement;
        expect(mobPop).not.toBeNull();
        expect(mobPop.querySelector('[data-mob-filter-topics-sec]')).not.toBeNull();
        expect(mobPop.querySelectorAll('[data-mob-filter-topic]').length).toBeGreaterThan(0);
      } finally {
        withTopics.close();
      }

      // With 0 topics -> omits 主题清单 section completely
      app.store.state.studiesByHandle.lin.topics = [];
      const noTopicsHtml = await (await app.request('/@lin?tab=library')).text();
      const noTopics = parseDoc(noTopicsHtml, 'http://localhost/@lin?tab=library');
      try {
        const mobPop = noTopics.doc.getElementById('pn-mob-lib-filter-popover') as HappyElement;
        expect(mobPop.querySelector('[data-mob-filter-topics-sec]')).toBeNull();
        expect(mobPop.querySelectorAll('[data-mob-filter-topic]')).toHaveLength(0);
        const archivePanel = noTopics.doc.querySelector('[data-library-view-panel="inbox"]') as HappyElement;
        expect(archivePanel.textContent).toContain('归档暂无作品');
        expect(archivePanel.textContent).not.toContain('收件箱');
      } finally {
        noTopics.close();
      }

      // Unified archive copy across all 5 locales (zero Inbox / 收件箱 / 收件匣 / 受信トレイ / 수신함)
      const localeExpectations: Array<[Record<string, string>, string, string]> = [
        [zhCN, '归档', '收件箱'],
        [zhTW, '歸檔', '收件匣'],
        [en, 'Archive', 'Inbox'],
        [ja, 'アーカイブ', '受信トレイ'],
        [ko, '보관함', '수신함'],
      ];
      const keys = ['archive', 'workEdit.placeInHistory', 'library.historyViewTitle', 'library.confirmMoveToMainLibDesc', 'library.emptyHistory'] as const;
      for (const [dict, expectedTerm, forbiddenTerm] of localeExpectations) {
        expect(dict.archive).toBe(expectedTerm);
        expect(dict['library.historyViewTitle']).toBe(expectedTerm);
        for (const k of keys) {
          expect(dict[k]).toContain(expectedTerm);
          expect(dict[k]).not.toContain(forbiddenTerm);
        }
      }
    } finally {
      cleanup();
    }
  });

  it('shows visitor-safe [ ⋯ ] menu on Mobile Visitor library with no [ + ] or owner-only actions', async () => {
    const { app, cleanup } = createIsolatedApp('haruka');
    try {
      const html = await (await app.request('/@lin?tab=library')).text();
      const { doc, close } = parseDoc(html, 'http://localhost/@lin?tab=library');
      try {
        const toolbar = doc.querySelector('[data-library-view-panel="workbench"] .pn-mobile-toolbar') as HappyElement;
        const directChildren = Array.from(toolbar.children) as HappyElement[];
        expect(toolbar.querySelector('[data-add-work-link]')).toBeNull();
        expect(directChildren.some(el => el.hasAttribute('data-copy-discourse-md'))).toBe(false);
        expect(directChildren.some(el => el.hasAttribute('data-open-poster-page'))).toBe(false);
        expect(toolbar.querySelectorAll('.pn-mob-action-btn')).toHaveLength(2);
        const menu = doc.querySelector('[data-mob-more-menu]') as HappyElement;
        expect(menu.querySelector('[data-mob-more-poster]')?.getAttribute('href')).toBe('/@lin/poster');
        expect(menu.querySelector('[data-copy-discourse-md="mobile"]')).not.toBeNull();
        expect(menu.querySelector('[data-mob-more-new-topic]')).toBeNull();
        expect(menu.querySelector('[data-mob-more-archive]')).toBeNull();
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('unifies Mobile 库 and 随笔 toolbars under shared .tp-mobile-toolbar 1-row skeleton with 4 symmetric owner slots', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const libHtml = await (await app.request('/@lin?tab=library')).text();
      const blogHtml = await (await app.request('/@lin?tab=blog')).text();
      const libParsed = parseDoc(libHtml, 'http://localhost/@lin?tab=library');
      const blogParsed = parseDoc(blogHtml, 'http://localhost/@lin?tab=blog');
      try {
        const libToolbar = libParsed.doc.querySelector('[data-library-view-panel="workbench"] .tp-mobile-toolbar[data-mobile-toolbar="library"]') as HappyElement;
        const blogToolbar = blogParsed.doc.querySelector('[data-blog-workbench] .tp-mobile-toolbar[data-mobile-toolbar="blog"]') as HappyElement;
        expect(libToolbar).not.toBeNull();
        expect(blogToolbar).not.toBeNull();

        // Identical 1-row structure: single .tp-mobile-toolbar-row + floating .tp-mob-filter-popover
        expect(libToolbar.children[0]?.classList.contains('tp-mobile-toolbar-row')).toBe(true);
        expect(libToolbar.children[1]?.classList.contains('tp-mob-filter-popover')).toBe(true);
        expect(blogToolbar.children[0]?.classList.contains('tp-mobile-toolbar-row')).toBe(true);
        expect(blogToolbar.children[1]?.classList.contains('tp-mob-filter-popover')).toBe(true);

        // Exact 4 symmetric owner slots in the single row: [search, filter, +, tail]
        const libRow = libToolbar.children[0] as HappyElement;
        const blogRow = blogToolbar.children[0] as HappyElement;
        expect(libRow.children).toHaveLength(4);
        expect(blogRow.children).toHaveLength(4);
        expect(libRow.children[0]?.classList.contains('tp-mobile-toolbar-search')).toBe(true);
        expect(blogRow.children[0]?.classList.contains('tp-mobile-toolbar-search')).toBe(true);
        expect(libRow.querySelectorAll('select')).toHaveLength(0);
        expect(blogRow.querySelectorAll('select')).toHaveLength(0);
        expect(libRow.querySelectorAll('.tp-mobile-toolbar-btn.tp-icon-btn')).toHaveLength(3);
        expect(blogRow.querySelectorAll('.tp-mobile-toolbar-btn.tp-icon-btn')).toHaveLength(3);

        // Shared CSS governs both without divergent blog-only flex ratios or legacy wide write button
        expect(GLOBAL_STUDY_CSS).toContain('.tp-mobile-toolbar');
        expect(GLOBAL_STUDY_CSS).not.toContain('.tp-blog-mob-write-btn');
        expect(GLOBAL_STUDY_CSS).not.toContain('.tp-blog-mobile-bar > .tp-custom-select-mob:first-of-type');

        // Mobile blog stage resets inherited desktop .pn-stage border-radius/overflow so toolbar corners never clip
        const mobileBlogStageRule = GLOBAL_STUDY_CSS.match(/\.pn-workbench\.tp-blog-workbench\s*>\s*\.pn-stage\.tp-blog-stage\s*\{[^}]+\}/)?.[0] ?? '';
        expect(mobileBlogStageRule).toContain('border-radius: 0');
        expect(mobileBlogStageRule).toContain('overflow: visible');
      } finally {
        libParsed.close();
        blogParsed.close();
      }
    } finally {
      cleanup();
    }
  });

  it('hides .tp-blog-pagination when totalPages <= 1 and reveals it whenever totalPages > 1 (SSR + client)', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      // Default perPage=5 with 2 seeded posts => totalPages=1 => hidden
      const singlePageHtml = await (await app.request('/@lin?tab=blog')).text();
      const singleParsed = parseDoc(singlePageHtml, 'http://localhost/@lin?tab=blog');
      try {
        const nav = singleParsed.doc.querySelector('[data-blog-pagination]') as HappyElement;
        expect(nav).not.toBeNull();
        expect(nav.hidden).toBe(true);
      } finally {
        singleParsed.close();
      }

      // perPage=1 with 2 seeded posts => totalPages=2 => visible; filtering to 1 hides; resetting reveals; switching to perPage=5 hides
      const multiPageHtml = await (await app.request('/@lin?tab=blog&perPage=1&page=1')).text();
      const multiParsed = parseDoc(multiPageHtml, 'http://localhost/@lin?tab=blog&perPage=1&page=1');
      try {
        const nav = multiParsed.doc.querySelector('[data-blog-pagination]') as HappyElement;
        expect(nav).not.toBeNull();
        expect(nav.hidden).toBe(false);

        const searchInp = multiParsed.doc.querySelector('[data-blog-search]') as unknown as HTMLInputElement;
        searchInp.value = '极乐迪斯科';
        searchInp.dispatchEvent(new multiParsed.win.Event('input', { bubbles: true }));
        expect(nav.hidden).toBe(true);

        const resetBtn = multiParsed.doc.querySelector('[data-blog-reset]') as HappyElement;
        resetBtn.click();
        expect(nav.hidden).toBe(false);

        const size5Btn = multiParsed.doc.querySelector('[data-blog-page-size="5"]') as HappyElement;
        size5Btn.click();
        expect(nav.hidden).toBe(true);
      } finally {
        multiParsed.close();
      }
    } finally {
      cleanup();
    }
  });

  it('keeps all 5 locales complete with zero emojis and zero forbidden copy', () => {
    const locales = ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const;
    const emojiRe = /\p{Extended_Pictographic}/u;
    for (const loc of locales) {
      for (const map of [NOTES_MESSAGES[loc], WAVE2_MESSAGES[loc]]) {
        for (const val of Object.values(map)) {
          expect(val.trim().length).toBeGreaterThan(0);
          expect(emojiRe.test(val)).toBe(false);
          expect(val).not.toContain('书房');
        }
      }
    }
  });
});
