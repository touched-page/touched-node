import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { TOPIC_PAGE_MESSAGES } from '../src/locales/topic-page.js';

function createManageTopicsEnv(viewerHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/manage-topics-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: viewerHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  const study = app.store.studyFor('lin');
  const states = study.states.slice(0, 3);
  study.topics = [
    {
      id: 'pub12345',
      title: '王不见王',
      description: '跨媒介巅峰对决',
      visibility: 'public',
      items: states.slice(0, 2).map((st) => ({
        workId: st.workId,
        workTitle: st.workTitle,
        category: st.category,
        globalRating: st.rating ?? 5,
        topicScore: 5,
        contextNote: '',
      })),
    },
    {
      id: 'unl12345',
      title: '仅凭链接私藏清单超长标题用于验证省略号截断效果',
      description: '好友限定',
      visibility: 'unlisted',
      items: [
        {
          workId: states[0].workId,
          workTitle: states[0].workTitle,
          category: states[0].category,
          globalRating: states[0].rating ?? 5,
          topicScore: 4,
          contextNote: '',
        },
      ],
    },
    {
      id: 'prv12345',
      title: '私密草稿主题',
      description: '仅自己可见',
      visibility: 'private',
      items: [],
    },
  ];
  app.store.save();
  return {
    app,
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}

function parseDoc(html: string, url = 'https://touched.page/@lin?tab=library') {
  const win = new Window({ url });
  win.document.write(html);
  win.document.close();
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('Baton #5.5 — Unified 管理主题 <dialog> Manager & Dynamic 编辑「当前主题」 Shortcut', () => {
  it('keeps Desktop sidebar header clean (2 buttons only, no ⋯) while placing 管理 triggers in Filter Popover & 按主题 tab, and keeps dynamic 编辑「<title>」 + 管理主题 in Mobile ⋯ menu', async () => {
    const env = createManageTopicsEnv('lin');
    try {
      // 1) Global view (no topic active): Desktop header has strictly [排榜] + [+] (no ⋯); Mobile ⋯ has hidden 编辑「...」 + 管理主题
      const globalHtml = await (await env.app.request('https://touched.page/@lin?tab=library')).text();
      const g = parseDoc(globalHtml, 'https://touched.page/@lin?tab=library');
      try {
        const mobMenu = g.doc.getElementById('pn-mob-more-menu') as unknown as HappyElement;
        expect(mobMenu).not.toBeNull();

        // Desktop sidebar header MUST NOT have ⋯ button or #pn-pc-more-menu — strictly 2 controls: [排榜] + [+]
        expect(g.doc.getElementById('pn-pc-more-menu')).toBeNull();
        expect(g.doc.querySelector('[data-pc-more-trigger]')).toBeNull();
        const pcHeaderActions = g.doc.querySelector('.pn-sidebar-toprow .pn-sidebar-actions') as unknown as HappyElement;
        expect(pcHeaderActions).not.toBeNull();
        expect(pcHeaderActions.children.length).toBe(2);
        expect(pcHeaderActions.querySelector('[data-library-view-btn="tiermaker"]')).not.toBeNull();
        const pcAddWorkLink = pcHeaderActions.querySelector('[data-add-work-link]');
        expect(pcAddWorkLink).not.toBeNull();
        expect(pcAddWorkLink?.getAttribute('href')).toBe('/works/search?from=library');
        expect(g.doc.getElementById('pn-add-work-dialog')).toBeNull();

        // Desktop still exposes quiet inline 管理 triggers in #pn-filter-popover and 按主题 tab
        const pcFilterManage = g.doc.querySelector('#pn-filter-popover [data-pc-filter-manage-topics]') as unknown as HappyElement;
        const pcTabManage = g.doc.querySelector('[data-pn-groups-panel="topic"] [data-pc-tab-manage-topics]') as unknown as HappyElement;
        expect(pcFilterManage).not.toBeNull();
        expect(pcFilterManage.textContent?.trim()).toBe('管理');
        expect(pcFilterManage.hasAttribute('data-open-manage-topics')).toBe(true);
        expect(pcTabManage).not.toBeNull();
        expect(pcTabManage.textContent?.trim()).toBe('管理');
        expect(pcTabManage.hasAttribute('data-open-manage-topics')).toBe(true);

        // Zero standalone 新建主题清单 entry inside Mobile ⋯ dropdown
        expect(mobMenu.querySelector('[data-mob-more-new-topic]')).toBeNull();
        expect(mobMenu.textContent).not.toContain('新建主题清单');
        expect(g.doc.querySelector('.pn-sidebar [data-copy-discourse-md]')).toBeNull();
        expect(g.doc.querySelector('.pn-sidebar-toprow [data-library-view-btn="inbox"]')).toBeNull();

        // Unified 管理主题 button exists in Mobile ⋯ menu
        const mobManage = mobMenu.querySelector('[data-mob-more-manage-topics]') as unknown as HappyElement;
        expect(mobManage.textContent?.trim()).toBe('管理主题');

        // Dynamic 编辑「...」 shortcut is hidden in global view, positioned right above 管理主题 in Mobile ⋯
        const mobEditShortcut = mobMenu.querySelector('[data-edit-active-topic]') as unknown as HappyElement;
        expect(mobEditShortcut.hidden).toBe(true);
        expect(mobEditShortcut.nextElementSibling).toBe(mobManage);

        // Mobile live topic selection via Filter Popover updates 编辑「王不见王」 dynamically!
        const mobTopicPill = g.doc.querySelector('#pn-mob-lib-filter-popover [data-mob-filter-topic="pub12345"]') as unknown as HappyElement;
        mobTopicPill.click();
        expect(mobEditShortcut.hidden).toBe(false);
        expect(mobEditShortcut.textContent?.trim()).toBe('编辑「王不见王」');
        expect(mobEditShortcut.getAttribute('href')).toBe('/@lin/topics/pub12345/edit');

        // Switching to another topic updates the shortcut live
        const mobTopicPill2 = g.doc.querySelector('#pn-mob-lib-filter-popover [data-mob-filter-topic="unl12345"]') as unknown as HappyElement;
        mobTopicPill2.click();
        expect(mobEditShortcut.hidden).toBe(false);
        expect(mobEditShortcut.textContent?.trim()).toBe('编辑「仅凭链接私藏清单超长标题用于验证省略号截断效果」');
        expect(mobEditShortcut.getAttribute('href')).toBe('/@lin/topics/unl12345/edit');

        // Deselecting returns to global view and hides shortcut cleanly
        mobTopicPill2.click();
        expect(mobEditShortcut.hidden).toBe(true);
        expect(mobEditShortcut.getAttribute('href')).toBe('#');
      } finally {
        await g.close();
      }

      // 2) SSR deep-link with ?topic=pub12345 renders 编辑「王不见王」 immediately visible in Mobile ⋯ menu
      const scopedHtml = await (await env.app.request('https://touched.page/@lin?tab=library&topic=pub12345')).text();
      const s = parseDoc(scopedHtml, 'https://touched.page/@lin?tab=library&topic=pub12345');
      try {
        const editLink = s.doc.querySelector('#pn-mob-more-menu [data-edit-active-topic]') as unknown as HappyElement;
        expect(editLink.hidden).toBe(false);
        expect(editLink.textContent?.trim()).toBe('编辑「王不见王」');
        expect(editLink.getAttribute('href')).toBe('/@lin/topics/pub12345/edit');
        expect(s.doc.getElementById('pn-pc-more-menu')).toBeNull();
      } finally {
        await s.close();
      }
    } finally {
      env.cleanup();
    }
  });

  it('opens #tp-manage-topics-dialog with all topics, visibility badges, /t/:id links, Share toast copy, /edit links, + 新建主题, and clean backdrop/Escape close', async () => {
    const env = createManageTopicsEnv('lin');
    try {
      const html = await (await env.app.request('https://touched.page/@lin?tab=library')).text();
      const { win, doc, close } = parseDoc(html);
      try {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(win.navigator, 'clipboard', { value: { writeText }, configurable: true });

        const dlg = doc.getElementById('tp-manage-topics-dialog') as unknown as HappyElement;
        expect(dlg).not.toBeNull();
        expect(dlg.hasAttribute('open')).toBe(false);

        // Open Mobile ⋯ menu and click 管理主题 -> closes menu and opens dialog
        const mobTrig = doc.querySelector('.pn-mobile-toolbar [data-mob-more-trigger]') as unknown as HappyElement;
        const mobMenu = doc.getElementById('pn-mob-more-menu') as unknown as HappyElement;
        mobTrig.click();
        expect(mobMenu.hidden).toBe(false);

        const mobManage = mobMenu.querySelector('[data-open-manage-topics]') as unknown as HappyElement;
        mobManage.click();
        expect(mobMenu.hidden).toBe(true);
        expect(dlg.hasAttribute('open')).toBe(true);

        // Header checks: title, count (3), + 新建主题 button, close button
        expect(dlg.querySelector('#tp-manage-topics-title')?.textContent?.trim()).toBe('管理主题');
        expect(dlg.querySelector('[data-manage-topics-count]')?.textContent?.trim()).toBe('(3)');
        const newTopicBtn = dlg.querySelector('[data-manage-topics-new]') as unknown as HappyElement;
        expect(newTopicBtn.getAttribute('href')).toBe('/@lin/topics/new');
        expect(newTopicBtn.textContent?.trim()).toBe('+ 新建主题');

        // Body checks: pinned 全库 row at VERY TOP + all 3 custom topics below it
        const list = dlg.querySelector('[data-manage-topics-list]') as unknown as HappyElement;
        expect(list).not.toBeNull();
        const globalRow = list.firstElementChild as unknown as HappyElement;
        expect(globalRow.hasAttribute('data-manage-topic-global')).toBe(true);
        expect(globalRow.querySelector('[data-manage-topic-global-link]')?.getAttribute('href')).toBe('/@lin?tab=library');
        expect(globalRow.querySelector('[data-manage-topic-global-link]')?.textContent?.trim()).toBe('全库');
        const expectedNonArchivedCount = env.app.store.studyFor('lin').states.length;
        expect(globalRow.querySelector('[data-manage-global-count]')?.textContent?.trim()).toBe(`${expectedNonArchivedCount} 部`);
        expect(globalRow.querySelector('[data-topic-visibility="default"]')?.textContent?.trim()).toBe('默认');
        expect(globalRow.querySelector('[data-manage-global-edit]')?.getAttribute('href')).toBe('/settings#settings-tier-labels');

        const globalShareBtn = globalRow.querySelector('[data-manage-global-share]') as unknown as HappyElement;
        expect(globalShareBtn.getAttribute('data-copy-topic-url')).toBe('/@lin?tab=library');
        globalShareBtn.click();
        await new Promise((r) => setTimeout(r, 15));
        expect(writeText).toHaveBeenCalledWith('https://touched.page/@lin?tab=library');
        const toast = doc.getElementById('tp-global-toast') as unknown as HappyElement;
        expect(toast).not.toBeNull();
        expect(toast.hidden).toBe(false);
        expect(toast.textContent).toContain('作品库链接已复制');

        const rows = Array.from(dlg.querySelectorAll('[data-manage-topic-row]')) as unknown as HappyElement[];
        expect(rows).toHaveLength(3);

        const pubRow = dlg.querySelector('[data-manage-topic-row="pub12345"]') as unknown as HappyElement;
        expect(pubRow.querySelector('[data-manage-topic-link="pub12345"]')?.getAttribute('href')).toBe('/t/pub12345');
        expect(pubRow.querySelector('.tp-manage-topic-count')?.textContent?.trim()).toBe('2 部');
        expect(pubRow.querySelector('[data-topic-visibility="public"]')?.textContent?.trim()).toBe('公开');
        expect(pubRow.querySelector('[data-manage-topic-edit="pub12345"]')?.getAttribute('href')).toBe('/@lin/topics/pub12345/edit');

        const unlRow = dlg.querySelector('[data-manage-topic-row="unl12345"]') as unknown as HappyElement;
        expect(unlRow.querySelector('.tp-manage-topic-count')?.textContent?.trim()).toBe('1 部');
        expect(unlRow.querySelector('[data-topic-visibility="unlisted"]')?.textContent?.trim()).toBe('仅凭链接');

        const prvRow = dlg.querySelector('[data-manage-topic-row="prv12345"]') as unknown as HappyElement;
        expect(prvRow.querySelector('.tp-manage-topic-count')?.textContent?.trim()).toBe('0 部');
        expect(prvRow.querySelector('[data-topic-visibility="private"]')?.textContent?.trim()).toBe('私密');

        // Clicking custom topic Share copies full /t/:id URL and shows global Toast (主题链接已复制)
        const shareBtn = pubRow.querySelector('[data-manage-topic-share="pub12345"]') as unknown as HappyElement;
        expect(shareBtn.getAttribute('data-copy-topic-url')).toBe('/t/pub12345');
        shareBtn.click();
        await new Promise((r) => setTimeout(r, 15));
        expect(writeText).toHaveBeenCalledWith('https://touched.page/t/pub12345');
        expect(toast.hidden).toBe(false);
        expect(toast.textContent).toContain('主题链接已复制');

        // Escape closes dialog
        doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(dlg.hasAttribute('open')).toBe(false);

        // Re-open via Desktop Filter Popover inline 管理 button -> closes popover and opens dialog; backdrop click closes dialog
        const pcFilterToggle = doc.querySelector('[data-pn-filter-toggle]') as unknown as HappyElement;
        const pcFilterPop = doc.getElementById('pn-filter-popover') as unknown as HappyElement;
        pcFilterToggle.click();
        expect(pcFilterPop.classList.contains('is-open')).toBe(true);
        const pcFilterManage = pcFilterPop.querySelector('[data-pc-filter-manage-topics]') as unknown as HappyElement;
        pcFilterManage.click();
        expect(pcFilterPop.classList.contains('is-open')).toBe(false);
        expect(dlg.hasAttribute('open')).toBe(true);
        dlg.click();
        expect(dlg.hasAttribute('open')).toBe(false);

        // Also re-open via Desktop 按主题 tab footer 管理 button
        const pcTabManage = doc.querySelector('[data-pn-groups-panel="topic"] [data-pc-tab-manage-topics]') as unknown as HappyElement;
        pcTabManage.click();
        expect(dlg.hasAttribute('open')).toBe(true);
        dlg.click();
        expect(dlg.hasAttribute('open')).toBe(false);
      } finally {
        await close();
      }
    } finally {
      env.cleanup();
    }
  });

  it('pins 全库 row cleanly even when owner has 0 topics, excludes archived items from count, and never exposes topic manager to visitors', async () => {
    const ownerEnv = createManageTopicsEnv('lin');
    try {
      const study = ownerEnv.app.store.studyFor('lin');
      study.topics = [];
      if (study.states[0]) {
        study.states[0].systemList = 'archive';
      }
      const expectedActiveCount = study.states.filter((s) => s.systemList !== 'archive').length;
      const html = await (await ownerEnv.app.request('https://touched.page/@lin?tab=library')).text();
      const { doc, close } = parseDoc(html);
      try {
        const dlg = doc.getElementById('tp-manage-topics-dialog') as unknown as HappyElement;
        expect(dlg).not.toBeNull();
        expect(dlg.querySelector('[data-manage-topics-count]')?.textContent?.trim()).toBe('(0)');
        const list = dlg.querySelector('[data-manage-topics-list]') as unknown as HappyElement;
        expect(list).not.toBeNull();
        expect(dlg.querySelectorAll('[data-manage-topic-row]')).toHaveLength(0);
        const globalRow = list.querySelector('[data-manage-topic-global]') as unknown as HappyElement;
        expect(globalRow).not.toBeNull();
        expect(globalRow.querySelector('[data-manage-global-count]')?.textContent?.trim()).toBe(`${expectedActiveCount} 部`);
        expect(globalRow.querySelector('[data-topic-visibility="default"]')?.textContent?.trim()).toBe('默认');
        expect(globalRow.querySelector('[data-manage-global-share]')?.getAttribute('data-copy-topic-url')).toBe('/@lin?tab=library');
        expect(globalRow.querySelector('[data-manage-global-edit]')?.getAttribute('href')).toBe('/settings#settings-tier-labels');
        const empty = dlg.querySelector('[data-manage-topics-empty]') as unknown as HappyElement;
        expect(empty).not.toBeNull();
        expect(empty.querySelector('[data-manage-topics-empty-new]')?.getAttribute('href')).toBe('/@lin/topics/new');
      } finally {
        await close();
      }
    } finally {
      ownerEnv.cleanup();
    }

    const visitorEnv = createManageTopicsEnv('haruka');
    try {
      const html = await (await visitorEnv.app.request('https://touched.page/@lin?tab=library&topic=pub12345')).text();
      const { doc, close } = parseDoc(html);
      try {
        expect(doc.getElementById('tp-manage-topics-dialog')).toBeNull();
        expect(doc.querySelector('[data-open-manage-topics]')).toBeNull();
        expect(doc.querySelector('[data-edit-active-topic]')).toBeNull();
        expect(doc.getElementById('pn-pc-more-menu')).toBeNull();
      } finally {
        await close();
      }
    } finally {
      visitorEnv.cleanup();
    }
  });

  it('localizes 管理主题, 编辑「<title>」, visibility badges & empty prompt across all 5 locales with zero emojis and Light/Dark CSS tokens', async () => {
    const locales = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko'] as const;
    const expectedManage: Record<(typeof locales)[number], string> = {
      'zh-CN': '管理主题',
      'zh-TW': '管理主題',
      en: 'Manage topics',
      ja: 'テーマを管理',
      ko: '테마 관리',
    };
    const emojiRe = /\p{Extended_Pictographic}/u;
    const baseKeys = Object.keys(TOPIC_PAGE_MESSAGES['zh-CN']);

    for (const loc of locales) {
      expect(Object.keys(TOPIC_PAGE_MESSAGES[loc])).toEqual(baseKeys);
      expect(TOPIC_PAGE_MESSAGES[loc]['topicPage.manageTopics']).toBe(expectedManage[loc]);
      for (const val of Object.values(TOPIC_PAGE_MESSAGES[loc])) {
        expect(val.trim().length).toBeGreaterThan(0);
        expect(emojiRe.test(val)).toBe(false);
        expect(val).not.toContain('书房');
      }
    }

    // Verify rendered HTML in en/ja/ko honors locale copy cleanly
    const expectedManageShort: Record<(typeof locales)[number], string> = {
      'zh-CN': '管理',
      'zh-TW': '管理',
      en: 'Manage',
      ja: '管理',
      ko: '관리',
    };
    const env = createManageTopicsEnv('lin');
    try {
      for (const [loc, editExpect] of [
        ['zh-TW', '編輯「王不见王」'],
        ['en', 'Edit "王不见王"'],
        ['ja', '「王不见王」を編集'],
        ['ko', '「王不见王」 편집'],
      ] as const) {
        const html = await (await env.app.request(`https://touched.page/@lin?tab=library&topic=pub12345&hl=${loc}`)).text();
        const parsed = parseDoc(html, `https://touched.page/@lin?tab=library&topic=pub12345&hl=${loc}`);
        try {
          expect(parsed.doc.querySelector('#pn-mob-more-menu [data-open-manage-topics]')?.textContent?.trim()).toBe(expectedManage[loc]);
          expect(parsed.doc.querySelector('#pn-mob-more-menu [data-edit-active-topic]')?.textContent?.trim()).toBe(editExpect);
          expect(parsed.doc.getElementById('pn-pc-more-menu')).toBeNull();
          expect(parsed.doc.querySelector('#pn-filter-popover [data-pc-filter-manage-topics]')?.textContent?.trim()).toBe(expectedManageShort[loc]);
          expect(parsed.doc.querySelector('[data-pn-groups-panel="topic"] [data-pc-tab-manage-topics]')?.textContent?.trim()).toBe(expectedManageShort[loc]);
        } finally {
          await parsed.close();
        }
      }
    } finally {
      env.cleanup();
    }

    // Verify Light & Dark blue-glass CSS rules and [hidden] safeguard are bundled
    expect(GLOBAL_STUDY_CSS).toContain('.tp-manage-topics-dialog[open]');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-manage-topics-dialog');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-manage-topic-vis[data-topic-visibility="default"]');
    expect(GLOBAL_STUDY_CSS).toContain('#settings-tier-labels');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-mob-more-item[hidden]');
  });

  it('deep-links /settings#settings-tier-labels to #settings-profile and scrolls directly to the 5-tier labels row on Desktop and Mobile Scheme A', async () => {
    const env = createManageTopicsEnv('lin');
    try {
      const html = await (await env.app.request('https://touched.page/settings')).text();

      for (const width of [1280, 360]) {
        const win = new Window({ url: 'https://touched.page/settings#settings-tier-labels', width });
        let scrolledElId = '';
        win.document.write(html);
        win.document.close();
        try {
          const tierRow = win.document.getElementById('settings-tier-labels') as unknown as HappyElement;
          expect(tierRow).not.toBeNull();
          expect(tierRow.closest('#settings-profile')).not.toBeNull();
          (tierRow as unknown as { scrollIntoView: () => void }).scrollIntoView = () => {
            scrolledElId = 'settings-tier-labels';
          };
          // Re-run mount to observe scrollIntoView cleanly after stubbing
          const mount = (win as unknown as { __tpMountSettingsNav?: () => void }).__tpMountSettingsNav;
          expect(typeof mount).toBe('function');
          mount?.();
          await new Promise((r) => setTimeout(r, 30));
          const shell = win.document.querySelector('[data-settings-shell]') as unknown as HappyElement;
          expect(shell.getAttribute('data-mobile-view')).toBe('section');
          expect(shell.getAttribute('data-mobile-section')).toBe('settings-profile');
          expect(scrolledElId).toBe('settings-tier-labels');
        } finally {
          await win.happyDOM.close();
        }
      }
    } finally {
      env.cleanup();
    }
  });
});
