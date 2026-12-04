import { describe, expect, it } from 'vitest';
import { Window, type HTMLButtonElement as HappyButton, type HTMLInputElement as HappyInput } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, getAppJsPath } from '../src/index.js';
import { GLOBAL_STUDY_CSS } from '../src/layout.js';
import { renderArticleMarkdownHtml } from '../src/utils/article-markdown.js';
import { renderArticleReaderPage } from '../src/views/article-reader.js';
import { renderWorkPageHtml } from '../src/views/work.view.js';
import type { DemoArticle, DemoWork } from '../src/data.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave-polish-test-');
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

describe('Wave UI/UX Unification & Polish — 5 Deliverables', () => {
  it('1. Work Editor puts return destination in centered pill and Save in right card header without redundant topbar', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const html = await (await app.request('/@lin/works/disco-elysium/edit?from=work')).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/@lin/works/disco-elysium/edit?from=work');
      try {
        expect(doc.querySelector('.pn-edit-topbar')).toBeNull();
        const returnPill = doc.querySelector('.header-space-tabs a[data-pill-return-link="work-edit"][data-work-edit-leave-link]');
        expect(returnPill).not.toBeNull();
        expect(returnPill?.textContent?.trim()).toBe('库');
        expect(returnPill?.getAttribute('href')).toBe('/@lin?tab=library&work=disco-elysium');

        const cardBar = doc.querySelector('.pn-edit-main .pn-edit-card-bar')!;
        expect(cardBar).not.toBeNull();
        expect(cardBar.querySelector('a[data-work-edit-leave-link]')).toBeNull();
        const saveBtn = cardBar.querySelector('button[type="submit"][data-work-edit-save-btn]') as unknown as HappyButton;
        expect(saveBtn).not.toBeNull();
        expect(saveBtn.textContent?.trim()).toBe('保存');
        expect(saveBtn.getAttribute('form')).toBe('pn-work-edit-form');
        const dirtyDot = saveBtn.querySelector('[data-work-edit-dirty-dot]')!;
        expect(dirtyDot).not.toBeNull();
        expect(dirtyDot.hasAttribute('hidden')).toBe(true);

        // Clickable Work Hero cover + title link to /works/:id with monochrome ↗ SVG icon
        const coverLink = doc.querySelector('a.pn-edit-poster-wrap[href="/works/disco-elysium"]');
        const titleLink = doc.querySelector('.pn-edit-work-title a.pn-edit-title-link[href="/works/disco-elysium"]');
        expect(coverLink).not.toBeNull();
        expect(titleLink).not.toBeNull();
        expect(titleLink?.querySelector('svg.pn-edit-title-ext-icon')).not.toBeNull();

        // Footer holds only the quiet remove action in normal document flow (no duplicate save button)
        const footer = doc.querySelector('[data-work-edit-footer]')!;
        expect(footer.querySelector('[data-work-edit-save-btn]')).toBeNull();
        expect(footer.querySelector('[data-delete-work-btn]')?.textContent?.trim()).toBe('移出作品库');

        // Typing into form reveals amber dirty dot on topbar Save button + dirty dot on active tab
        const noteInput = doc.querySelector('textarea[name="note"]') as unknown as HappyInput;
        noteInput.value = '更新一条新的短评';
        noteInput.dispatchEvent(new win.Event('input', { bubbles: true }));
        expect(dirtyDot.hasAttribute('hidden')).toBe(false);
        expect(saveBtn.classList.contains('is-dirty')).toBe(true);
        expect(doc.querySelector('.pn-edit-card-bar [role="tab"][data-work-edit-tab="general"]')?.classList.contains('is-dirty')).toBe(true);

        // Mobile CSS removes floating sticky chrome from .pn-edit-footer
        const mobileBlock = GLOBAL_STUDY_CSS.slice(GLOBAL_STUDY_CSS.lastIndexOf('@media (max-width: 768px)'));
        expect(mobileBlock).not.toContain('bottom: calc(4.65rem');
        expect(GLOBAL_STUDY_CSS).toContain('position: static; bottom: auto;');
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('2. Sliding pill glider uses ResizeObserver + MutationObserver and article reader pill syncs 回复 count live', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const art = app.store.studyFor('lin').articles[0];
      art.allowComments = true;
      art.comments = [
        { id: 'c1', authorHandle: 'haruka', authorName: '遥', content: '第一条回复', createdAt: '2026-11-10' },
      ];
      const html = await (await app.request(`/articles/${art.id}?hl=zh-CN`)).text();
      const appJs = await (await app.request(getAppJsPath())).text();
      expect(html).toContain(`src="${getAppJsPath()}"`);
      expect(appJs).toContain('new ResizeObserver(scheduleLiquidGliderSync)');
      expect(appJs).toContain('new MutationObserver(');
      expect(appJs).toContain('syncLiquidGliderPassive');
      expect(appJs).toContain('isGliderAnimating');
      expect(appJs).toContain('syncArticleCommentPillCount');

      const { doc, close } = parseDoc(html, `http://localhost/articles/${art.id}?hl=zh-CN`);
      try {
        const replyPill = doc.querySelector('.header-space-tabs [data-np-tab-btn="comments"]');
        expect(replyPill?.textContent?.trim()).toBe('回复1');
        expect(doc.querySelector('.essay-toc-comments-link')?.textContent?.trim()).toBe('回复 (1)');
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('3. Defines unified --tp-tier-5..1 CSS tokens, colors /works/:id filter pills, and removes duplicate tier suffix on Hero CTA', async () => {
    for (const tier of ['5', '4', '3', '2', '1']) {
      expect(GLOBAL_STUDY_CSS).toContain(`--tp-tier-${tier}-bg:`);
      expect(GLOBAL_STUDY_CSS).toContain(`--tp-tier-${tier}-solid:`);
      expect(GLOBAL_STUDY_CSS).toContain(`--tp-tier-${tier}-soft:`);
      expect(GLOBAL_STUDY_CSS).toContain(`--tp-tier-${tier}-border:`);
      expect(GLOBAL_STUDY_CSS).toContain(`--tp-tier-${tier}-ink:`);
      expect(GLOBAL_STUDY_CSS).toContain(`.tp-work-tier-pill[data-work-tier-pill="${tier}"]`);
    }

    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const zhHtml = await (await app.request('/works/disco-elysium?hl=zh-CN')).text();
      const { doc: zhDoc, close: closeZh } = parseDoc(zhHtml);
      try {
        const cta = zhDoc.querySelector('.emby-action-bar [data-work-hero-primary="edit"]');
        expect(cta?.textContent?.trim()).toBe('编辑评价');
        expect(cta?.textContent).not.toContain('·');
        expect(cta?.textContent).not.toContain('夯');
      } finally {
        await closeZh();
      }

      const enHtml = await (await app.request('/works/disco-elysium?hl=en')).text();
      const { doc: enDoc, close: closeEn } = parseDoc(enHtml);
      try {
        const cta = enDoc.querySelector('.emby-action-bar [data-work-hero-primary="edit"]');
        expect(cta?.textContent?.trim()).toBe('Edit review');
        expect(cta?.textContent).not.toContain('·');
      } finally {
        await closeEn();
      }
    } finally {
      cleanup();
    }
  });

  it('4. Renders multi-source friendly labels, editorial serif quote, and 评价 copy across /studio, /studio/preview, reader, and markdown', async () => {
    const multiSourceWork: DemoWork = {
      id: 'rance-x',
      primaryTitle: 'Rance X -決戦-',
      titlesI18n: { 'zh-CN': ['兰斯 10'], ja: ['ランス10 -決戦-'] },
      category: 'game',
      subtype: 'rpg',
      releaseYear: 2018,
      creatorText: 'AliceSoft',
      ratingAverage: '5.0',
      ratingCount: 42,
      sourceRefs: [
        { namespace: 'erogamescape', externalId: '24557', canonicalUrl: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=24557', label: 'erogamescape.dyndns.org' },
        { namespace: 'bangumi', externalId: '226254', canonicalUrl: 'https://bgm.tv/subject/226254', label: 'Bangumi' },
        { namespace: 'vndb', externalId: 'v20802', canonicalUrl: 'https://vndb.org/v20802', label: 'VNDB' },
      ],
      topicTags: [],
      impressions: [],
      articles: [],
    };

    const { app, cleanup } = createIsolatedApp('lin');
    try {
      app.store.state.works['rance-x'] = multiSourceWork;
      const studioHtml = await (await app.request('/studio?workId=rance-x&note=' + encodeURIComponent('体量和系统设计都很扎实。'))).text();
      const { doc, close } = parseDoc(studioHtml);
      try {
        const stage = doc.querySelector('[data-live-card-preview]')!;
        const sourceLinks = Array.from(stage.querySelectorAll('.source-list .source-link')).map(a => a.textContent?.trim());
        expect(sourceLinks).toEqual(['批评空间', 'Bangumi', 'VNDB']);
        expect(stage.textContent).not.toContain('erogamescape.dyndns.org');
        expect(stage.querySelector('.discuss-link')?.textContent?.trim()).toBe('在 touched.page 查看同好评价 →');
        expect(stage.textContent).not.toContain('查看同好感想');
        expect(doc.querySelector('#studio-card-snippet')?.textContent).toContain('work-sources=');
      } finally {
        await close();
      }

      const previewRes = await app.request('/studio/preview', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ workId: 'rance-x', rating: 5, note: '系统完成度极高。' }),
      });
      expect(previewRes.status).toBe(200);
      const preview = await previewRes.json();
      expect(preview.liveCardHtml).toContain('批评空间');
      expect(preview.liveCardHtml).toContain('Bangumi');
      expect(preview.liveCardHtml).toContain('VNDB');
      expect(preview.snippetHtml).toContain('work-sources=');

      const mdHtml = renderArticleMarkdownHtml(
        '<touched-work-card work-id="rance-x" rating="5" note="终章收束漂亮。"></touched-work-card>',
        { 'rance-x': multiSourceWork },
      );
      expect(mdHtml).toContain('批评空间');
      expect(mdHtml).toContain('Bangumi');
      expect(mdHtml).toContain('VNDB');

      const art: DemoArticle = {
        id: 'art-rx',
        workId: 'rance-x',
        workIds: ['rance-x'],
        workTitle: '兰斯 10',
        userHandle: 'lin',
        userName: '林深',
        title: '关于兰斯 10',
        summary: '一段简评',
        contentMarkdown: '正文。',
        displayMode: 'full_text',
        language: 'zh',
        linkSource: 'manual',
        visibility: 'public',
        allowComments: true,
        publishedAt: '2026-11-30',
        comments: [],
      };
      const readerHtml = renderArticleReaderPage({
        display: { locale: 'zh-CN', viewer: null, avatars: {} },
        article: art,
        work: multiSourceWork,
        author: { handle: 'lin', displayName: '林深' },
        worksMap: { 'rance-x': multiSourceWork },
        siteOrigin: 'https://touched.page',
        activeTab: 'article',
      });
      expect(readerHtml).toContain('批评空间');
      expect(readerHtml).toContain('VNDB');
    } finally {
      cleanup();
    }
  });

  it('5. Omits empty related-works section cleanly when alsoLikedStates is empty', async () => {
    const work: DemoWork = {
      id: 'solo-work',
      primaryTitle: '独立作品',
      titlesI18n: {},
      category: 'game',
      subtype: 'rpg',
      releaseYear: 2025,
      creatorText: 'Studio',
      ratingAverage: '4.0',
      ratingCount: 1,
      sourceRefs: [],
      topicTags: [],
      impressions: [],
      articles: [],
    };
    const html = renderWorkPageHtml({
      display: { locale: 'zh-CN', viewer: null, avatars: {} },
      work,
      relatedWorks: [],
      impressions: [],
      articles: [],
      alsoLikedStates: [],
      worksMap: { 'solo-work': work },
      viewerWorkState: null,
      langParam: 'all',
    });
    const { doc, close } = parseDoc(html);
    try {
      expect(doc.querySelector('[data-also-liked]')).toBeNull();
    } finally {
      await close();
    }
  });

  it('6. Android Chrome touch polish: suppresses tap highlight globally, locks pill touch-action/selection, and enables horizontal swipe on Work Editor while ignoring textarea drags', async () => {
    expect(GLOBAL_STUDY_CSS).toContain('-webkit-tap-highlight-color: transparent;');
    expect(GLOBAL_STUDY_CSS).toContain('touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;');
    expect(GLOBAL_STUDY_CSS).toContain('.header-space-tabs .np-tab-trigger:focus-visible');

    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const html = await (await app.request('/@lin/works/disco-elysium/edit')).text();
      const appJs = await (await app.request(getAppJsPath())).text();
      expect(html).toContain(`src="${getAppJsPath()}"`);
      expect(appJs).toContain('activatePillTabByElement');
      expect(appJs).toContain("(ox === 'auto' || ox === 'scroll')");
      expect(appJs).toContain('[contenteditable]');
      expect(appJs).toContain("observedGliderNav.addEventListener('pointerdown'");
      expect(appJs).toContain("window.addEventListener('pointermove'");
      expect(appJs).toContain("observedGliderNav.addEventListener('dragstart'");

      const { win, doc, close } = parseDoc(html, 'http://localhost/@lin/works/disco-elysium/edit');
      try {
        const dispatchSwipe = (target: Element, startX: number, endX: number, startY = 200, endY = 202) => {
          const ts = new win.Event('touchstart', { bubbles: true }) as unknown as Record<string, unknown>;
          ts.touches = [{ clientX: startX, clientY: startY }];
          target.dispatchEvent(ts as unknown as Event);
          const te = new win.Event('touchend', { bubbles: true }) as unknown as Record<string, unknown>;
          te.changedTouches = [{ clientX: endX, clientY: endY }];
          target.dispatchEvent(te as unknown as Event);
        };

        const generalPanel = doc.querySelector('[data-work-edit-panel="general"]') as unknown as HTMLElement;
        const curationPanel = doc.querySelector('[data-work-edit-panel="curation"]') as unknown as HTMLElement;
        const mediaPanel = doc.querySelector('[data-work-edit-panel="media"]') as unknown as HTMLElement;
        const noteTextarea = doc.querySelector('textarea[name="note"]')!;

        expect(generalPanel.hidden).toBe(false);

        // Swiping inside <textarea> must NOT switch tabs
        dispatchSwipe(noteTextarea as unknown as Element, 300, 120);
        expect(generalPanel.hidden).toBe(false);
        expect(curationPanel.hidden).toBe(true);

        // Swiping left on Work Editor form surface switches 评价 -> 主题 -> 媒体
        dispatchSwipe(generalPanel as unknown as Element, 300, 120);
        expect(generalPanel.hidden).toBe(true);
        expect(curationPanel.hidden).toBe(false);

        dispatchSwipe(curationPanel as unknown as Element, 300, 120);
        expect(curationPanel.hidden).toBe(true);
        expect(mediaPanel.hidden).toBe(false);

        // Swiping right switches back 媒体 -> 主题 -> 评价
        dispatchSwipe(mediaPanel as unknown as Element, 100, 280);
        expect(curationPanel.hidden).toBe(false);
        expect(mediaPanel.hidden).toBe(true);

        dispatchSwipe(curationPanel as unknown as Element, 100, 280);
        expect(generalPanel.hidden).toBe(false);
        expect(curationPanel.hidden).toBe(true);
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('7. Unified brand lockup: renders washi t• icon + coral-dot wordmark in site header across desktop while preserving mobile compass', async () => {
    expect(GLOBAL_STUDY_CSS).toContain('.tp-brand-dot-accent');
    expect(GLOBAL_STUDY_CSS).toContain('#F75B47');
    expect(GLOBAL_STUDY_CSS).toContain('.brand-logo-icon');

    expect(GLOBAL_STUDY_CSS).toContain('.tp-blog-workbench:not(.is-sidebar-collapsed):not(.is-blog-filtered) .tp-blog-stage-heading { display: none; }');
    expect(GLOBAL_STUDY_CSS).not.toContain('[data-blog-page-status] { display: none; }');

    const { app, cleanup } = createIsolatedApp('lin');
    try {
      for (const path of ['/', '/login']) {
        const html = await (await app.request(path)).text();
        const { doc, close } = parseDoc(html);
        try {
          const logo = doc.querySelector('.site-header .brand-logo')!;
          expect(logo).not.toBeNull();
          expect(logo.querySelector('img.brand-logo-icon')?.getAttribute('src')).toBe('/favicon.svg');
          expect(logo.querySelector('.brand-logo-text')?.textContent).toBe('touched.page');
          expect(logo.querySelector('.tp-brand-dot-accent')?.textContent).toBe('.');
          expect(logo.querySelector('.tp-brand-page')?.textContent).toBe('page');
          expect(logo.querySelector('svg.brand-discover-icon')).not.toBeNull();
        } finally {
          await close();
        }
      }
      const blogHtml = await (await app.request('/@lin?tab=blog')).text();
      const { doc: blogDoc, close: closeBlog } = parseDoc(blogHtml);
      try {
        const wb = blogDoc.querySelector('[data-blog-workbench]')!;
        expect(wb.classList.contains('is-blog-filtered')).toBe(false);
        expect(wb.classList.contains('is-blog-multipage')).toBe(false);
        expect(wb.querySelector('[data-blog-stage-heading]')?.textContent?.trim()).toBe('随笔 (2)');
        expect(wb.querySelector('.tp-blog-stage-actions [data-blog-write-btn]')).not.toBeNull();
      } finally {
        await closeBlog();
      }
    } finally {
      cleanup();
    }
  });
});
