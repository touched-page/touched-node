import { describe, expect, it } from 'vitest';
import { Window, type HTMLElement as HappyElement, type HTMLInputElement as HappyInput } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp } from '../src/index.js';
import { GLOBAL_STUDY_CSS } from '../src/layout.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/polish-sweep-test-');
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

describe('Full-Site Visual Polish Sweep', () => {
  it('defines shared 28/32/36px control tokens and keeps .tp-btn-danger equal height to .tp-btn-outline', () => {
    expect(GLOBAL_STUDY_CSS).toContain('--tp-ctrl-xs: 28px;');
    expect(GLOBAL_STUDY_CSS).toContain('--tp-ctrl-sm: 32px;');
    expect(GLOBAL_STUDY_CSS).toContain('--tp-ctrl-md: 36px;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-btn-ghost');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-close-btn');
    const dangerMatch = GLOBAL_STUDY_CSS.match(/\.tp-btn-danger\s*\{[^}]*\}/);
    expect(dangerMatch).not.toBeNull();
    expect(dangerMatch![0]).not.toContain('height: 30px');
    expect(GLOBAL_STUDY_CSS).not.toContain('body:has(.pn-edit-shell) .site-header');
  });

  it('places Work Editor 2-item pill (库 | 编辑) in centered Liquid-Glass pill and inline tabs (评价 | 主题 | 媒体) in .pn-edit-card-bar across 5 locales', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const expectedByLocale: Record<string, { pill: [string, string]; tabs: [string, string, string] }> = {
        'zh-CN': { pill: ['库', '编辑'], tabs: ['评价', '主题', '媒体'] },
        'zh-TW': { pill: ['庫', '編輯'], tabs: ['評價', '主題', '媒體'] },
        en: { pill: ['Library', 'Edit'], tabs: ['Review', 'Themes', 'Media'] },
        ja: { pill: ['ライブラリ', '編集'], tabs: ['レビュー', 'テーマ', 'メディア'] },
        ko: { pill: ['라이브러리', '편집'], tabs: ['평가', '테마', '미디어'] },
      };
      for (const [hl, expected] of Object.entries(expectedByLocale)) {
        const res = await app.request(`/@lin/works/disco-elysium/edit?hl=${hl}`);
        expect(res.status).toBe(200);
        const { doc, close } = parseDoc(await res.text(), `http://localhost/@lin/works/disco-elysium/edit?hl=${hl}`);
        try {
          const pillItems = Array.from(doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
          expect(pillItems.map(el => el.textContent?.trim())).toEqual(expected.pill);
          const cardTabs = Array.from(doc.querySelectorAll('.pn-edit-card-bar [role="tab"][data-work-edit-tab]'));
          expect(cardTabs.map(el => el.getAttribute('data-work-edit-tab'))).toEqual(['general', 'curation', 'media']);
          expect(cardTabs.map(el => el.textContent?.trim())).toEqual(expected.tabs);
          expect(doc.querySelector('.pn-edit-tabs')).toBeNull();
        } finally {
          await close();
        }
      }

      // Interactive: card-bar tab switch + dirty confirm triggers _pendingSwitchTab (not _pendingLeaveHref) + ArrowRight nav
      const html = await (await app.request('/@lin/works/disco-elysium/edit')).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/@lin/works/disco-elysium/edit');
      try {
        const generalTab = doc.querySelector('.pn-edit-card-bar [role="tab"][data-work-edit-tab="general"]') as unknown as HappyElement;
        const themesTab = doc.querySelector('.pn-edit-card-bar [role="tab"][data-work-edit-tab="curation"]') as unknown as HappyElement;
        const mediaTab = doc.querySelector('.pn-edit-card-bar [role="tab"][data-work-edit-tab="media"]') as unknown as HappyElement;
        const generalPanel = doc.querySelector('[data-work-edit-panel="general"]') as unknown as HappyElement;
        const themesPanel = doc.querySelector('[data-work-edit-panel="curation"]') as unknown as HappyElement;
        const mediaPanel = doc.querySelector('[data-work-edit-panel="media"]') as unknown as HappyElement;

        expect(generalPanel.hidden).toBe(false);
        expect(themesPanel.hidden).toBe(true);

        themesTab.click();
        expect(themesPanel.hidden).toBe(false);
        expect(generalPanel.hidden).toBe(true);
        expect(themesTab.getAttribute('aria-selected')).toBe('true');

        // Keyboard ArrowRight from themes -> media
        themesTab.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        expect(mediaPanel.hidden).toBe(false);
        expect(mediaTab.getAttribute('aria-selected')).toBe('true');

        // Dirty input on media tab + click general card tab -> opens unsaved confirm dialog as tab switch, NOT leave link
        const customTitleIn = doc.querySelector('input[name="customTitle"]') as unknown as HappyInput;
        customTitleIn.value = 'Edited Title';
        customTitleIn.dispatchEvent(new win.Event('input', { bubbles: true }));
        expect(mediaTab.classList.contains('is-dirty')).toBe(true);
        generalTab.click();
        const dlg = doc.getElementById('pn-edit-confirm-dialog') as unknown as {
          hasAttribute: (k: string) => boolean;
          _pendingSwitchTab?: string | null;
          _pendingLeaveHref?: string | null;
        };
        expect(dlg.hasAttribute('open')).toBe(true);
        expect(dlg._pendingSwitchTab).toBe('general');
        expect(dlg._pendingLeaveHref).toBeNull();
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('promotes Post Reader pill (正文 | 回复) across 5 locales, shows count only when >0, and omits pill when comments disabled', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const art = app.store.studyFor('lin').articles[0];
      art.allowComments = true;
      art.comments = [{ id: 'c1', authorHandle: 'haruka', authorName: '遥', content: '共鸣', createdAt: '2026-11-10' }];

      const expectedByLocale: Record<string, [string, string]> = {
        'zh-CN': ['正文', '回复1'],
        'zh-TW': ['正文', '回覆1'],
        en: ['Post', 'Replies1'],
        ja: ['本文', '返信1'],
        ko: ['본문', '답글1'],
      };
      for (const [hl, [postLbl, replyLbl]] of Object.entries(expectedByLocale)) {
        const res = await app.request(`/articles/${art.id}?hl=${hl}`);
        expect(res.status).toBe(200);
        const { doc, close } = parseDoc(await res.text(), `http://localhost/articles/${art.id}?hl=${hl}`);
        try {
          const tabs = Array.from(doc.querySelectorAll('.header-space-tabs [data-np-tab-btn]'));
          expect(tabs.map(t => t.getAttribute('data-np-tab-btn'))).toEqual(['article', 'comments']);
          expect(tabs[0].textContent?.trim()).toBe(postLbl);
          expect(tabs[1].textContent?.trim()).toBe(replyLbl);
          expect(tabs[1].querySelector('.np-tab-count')?.textContent?.trim()).toBe('1');
          expect(doc.querySelector('.essay-reader-reply-row')).toBeNull();
          expect(doc.querySelector('[data-np-tab-panel="context"]')).toBeNull();
        } finally {
          await close();
        }
      }

      // 0 comments -> no count badge
      art.comments = [];
      const zeroHtml = await (await app.request(`/articles/${art.id}?hl=zh-CN`)).text();
      const { doc: zeroDoc, close: closeZero } = parseDoc(zeroHtml);
      try {
        const replyTab = zeroDoc.querySelector('.header-space-tabs [data-np-tab-btn="comments"]');
        expect(replyTab?.textContent?.trim()).toBe('回复');
        expect(replyTab?.querySelector('.np-tab-count')).toBeNull();
      } finally {
        await closeZero();
      }

      // allowComments === false -> omit header pill and comments panel cleanly
      art.allowComments = false;
      const disabledHtml = await (await app.request(`/articles/${art.id}?hl=zh-CN`)).text();
      const { doc: disDoc, close: closeDis } = parseDoc(disabledHtml);
      try {
        expect(disDoc.querySelector('.header-space-tabs')).toBeNull();
        expect(disDoc.querySelector('[data-np-tab-panel="comments"]')).toBeNull();
        expect(disDoc.querySelector('.essay-toc-comments-link')).toBeNull();
      } finally {
        await closeDis();
      }
    } finally {
      cleanup();
    }
  });

  it('removes pale-blue gradient leader lines and cryptic [❐] copy buttons from Library & Posts sidebars while keeping TierMaker & mobile copy', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      expect(GLOBAL_STUDY_CSS).not.toContain('.pn-group-rule');
      const [libHtml, blogHtml] = await Promise.all([
        (await app.request('/@lin?tab=library')).text(),
        (await app.request('/@lin?tab=blog')).text(),
      ]);
      for (const html of [libHtml, blogHtml]) {
        const { doc, close } = parseDoc(html);
        try {
          expect(doc.querySelector('.pn-group-rule')).toBeNull();
          expect(doc.querySelector('.pn-sidebar [data-copy-discourse-md]')).toBeNull();
          expect(doc.querySelector('.pn-topic-copy-btn')).toBeNull();
        } finally {
          await close();
        }
      }
      const { doc: libDoc, close: closeLib } = parseDoc(libHtml);
      try {
        // TierMaker toolbar & mobile [⋯] menu retain Copy Markdown
        expect(libDoc.querySelector('.tm-workbench [data-copy-discourse-md="tiermaker"]')).not.toBeNull();
        expect(libDoc.querySelector('#pn-mob-more-menu [data-copy-discourse-md="mobile"]')).not.toBeNull();
      } finally {
        await closeLib();
      }
    } finally {
      cleanup();
    }
  });

  it('applies Library Stage & /works/:id Hero refinements (sources in Hero row, no orphaned band, 1-line unboxed metadata, consolidated CTA, light-mode wash mask)', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const libHtml = await (await app.request('/@lin?tab=library&work=disco-elysium')).text();
      const { doc: libDoc, close: closeLib } = parseDoc(libHtml, 'http://localhost/@lin?tab=library&work=disco-elysium');
      try {
        // Sources moved up into .pn-hero-actions; orphaned .pn-curation-bar removed
        expect(libDoc.querySelector('.pn-hero-actions #pn-stage-sources')).not.toBeNull();
        expect(libDoc.querySelector('.pn-hero-actions #pn-stage-sources .pn-source-pill')).not.toBeNull();
        expect(libDoc.querySelector('.pn-curation-bar')).toBeNull();
        // Related posts rendered with aligned .pn-stage-essay-head row
        const essayCard = libDoc.querySelector('#pn-stage-articles .pn-stage-essay-card');
        expect(essayCard).not.toBeNull();
        expect(essayCard?.querySelector('.pn-stage-essay-head .pn-stage-essay-meta')).not.toBeNull();
        // Close buttons on heatmap and modals use borderless .tp-close-btn; retired #pn-add-work-dialog removed
        expect(libDoc.querySelector('[data-heatmap-close-btn]')?.classList.contains('tp-close-btn')).toBe(true);
        expect(libDoc.getElementById('pn-add-work-dialog')).toBeNull();
        expect(libDoc.querySelector('#np-follow-dialog .np-follow-close-btn')?.classList.contains('tp-close-btn')).toBe(true);
      } finally {
        await closeLib();
      }

      // /works/:id — collected by lin -> consolidated primary pill button, 1-line unboxed metadata ribbon
      const collectedHtml = await (await app.request('/works/disco-elysium')).text();
      const { doc: colDoc, close: closeCol } = parseDoc(collectedHtml, 'http://localhost/works/disco-elysium');
      try {
        const ribbon = colDoc.querySelector('.emby-meta-ribbon');
        expect(ribbon).not.toBeNull();
        expect(ribbon?.textContent).toContain('·');
        const primary = colDoc.querySelector('.emby-action-bar [data-work-hero-primary="edit"]');
        expect(primary).not.toBeNull();
        expect(primary?.textContent?.trim()).toBe('编辑评价');
        // No redundant second "已在我的库中" pill next to edit CTA
        expect(colDoc.querySelector('.emby-action-bar .is-collected')).toBeNull();
        expect(colDoc.querySelector('.emby-action-bar .pn-source-pill')).not.toBeNull();
        expect(colDoc.querySelector('.emby-action-bar a[href^="/studio?workId="]')?.classList.contains('tp-icon-btn')).toBe(true);
      } finally {
        await closeCol();
      }

      // /works/:id — NOT yet collected by lin -> "+ 收藏到我的库" primary CTA
      app.store.studyFor('lin').states = app.store.studyFor('lin').states.filter(st => st.workId !== 'invisible-cities');
      const uncollectedHtml = await (await app.request('/works/invisible-cities')).text();
      const { doc: uncDoc, close: closeUnc } = parseDoc(uncollectedHtml, 'http://localhost/works/invisible-cities');
      try {
        const collectCta = uncDoc.querySelector('.emby-action-bar [data-work-hero-primary="collect"]');
        expect(collectCta).not.toBeNull();
        expect(collectCta?.textContent?.trim()).toBe('+ 收藏');
      } finally {
        await closeUnc();
      }

      // Light-mode atmospheric Hero wash uses vertical fade mask
      expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .emby-ambient-bg');
      expect(GLOBAL_STUDY_CSS).toContain('mask-image: linear-gradient(180deg');
    } finally {
      cleanup();
    }
  });
});
