import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { describe, expect, it, vi } from 'vitest';
import { createWebApp } from '../src/index.js';
import { NAV_SWIPE_SCRIPT } from '../src/client/nav-swipe.js';
import { renderPopoverControllerScript } from '../src/client/popover-controller.js';
import { renderSourcePopoverScript } from '../src/client/source-popover.js';
import { renderCatalogClientProvidersScript } from '../src/client/catalog-client-providers.js';
import { renderCatalogExternalSearchScript } from '../src/client/catalog-external-search.js';
import { renderWorkEditMergeScript } from '../src/client/work-edit-merge.js';
import { GLOBAL_STUDY_CSS } from '../src/styles/index.js';
import { translate } from '../src/locales/index.js';
import { withDisplayContext } from '../src/i18n.js';
import {
  groupSourceRefsByNamespace,
  renderClientSourceBadgeHelpers,
  renderGroupedSourcePillsHtml,
  renderSourceBadgeSvg,
  resolveSourceBadge,
} from '../src/utils/verified-sources.js';
import { renderWorkEditMergeDialog, renderWorkEditMergeRegion } from '../src/views/work-edit-merge.js';
import { renderSteamReviewCard } from '../src/views/discover-feed.js';
import type { DemoFootprint, DemoUserState, DemoWork } from '../src/data.js';

function dispatchTouch(win: Window, target: Element, sx: number, sy: number, ex: number, ey: number) {
  target.dispatchEvent(
    Object.assign(new win.Event('touchstart', { bubbles: true }), {
      touches: [{ clientX: sx, clientY: sy }],
    }),
  );
  target.dispatchEvent(
    Object.assign(new win.Event('touchend', { bubbles: true }), {
      changedTouches: [{ clientX: ex, clientY: ey }],
    }),
  );
}

describe('Wave 22 — Part 1: Mobile bidirectional swipe & Tab 3 dock clearance', () => {
  it('switches 我 <-> 随笔 <-> 库 bidirectionally even inside non-scrolling overflow-x containers and honors relaxed 42px / 1.2x thumb threshold', async () => {
    const win = new Window();
    try {
      const doc = win.document;
      doc.body.innerHTML = `
        <div id="strip" style="overflow-x:auto"><div id="surface">Blog Stream</div></div>
        <button id="t-me" class="np-tab-trigger is-active">我</button>
        <button id="t-blog" class="np-tab-trigger">随笔</button>
        <button id="t-lib" class="np-tab-trigger">库</button>
      `;
      const strip = doc.getElementById('strip')!;
      Object.defineProperties(strip, { scrollWidth: { value: 720 }, clientWidth: { value: 360 } });
      strip.scrollLeft = 0;

      const tabs = ['t-me', 't-blog', 't-lib'].map(id => doc.getElementById(id)!);
      const activate = vi.fn((btn: Element) => {
        tabs.forEach(t => t.classList.toggle('is-active', t === btn));
      });
      new Function('document', 'getComputedStyle', 'getVisiblePillTabs', 'activatePillTabByElement', NAV_SWIPE_SCRIPT)(
        doc, win.getComputedStyle.bind(win), () => tabs, activate,
      );

      const surface = doc.getElementById('surface')!;
      // Relaxed thumb swipe: dx = -48, dy = 30 (|dx| > 42 and 48 > 36) -> 我 -> 随笔
      dispatchTouch(win, surface, 220, 200, 172, 230);
      expect(tabs[1].classList.contains('is-active')).toBe(true);
      // Stationary strip (scrollLeft stayed 0) MUST NOT swallow left swipe -> 随笔 -> 库
      dispatchTouch(win, surface, 220, 200, 160, 220);
      expect(tabs[2].classList.contains('is-active')).toBe(true);
      // Swipe right -> 库 -> 随笔 -> 我
      dispatchTouch(win, surface, 120, 200, 180, 215);
      expect(tabs[1].classList.contains('is-active')).toBe(true);
      dispatchTouch(win, surface, 120, 200, 170, 210);
      expect(tabs[0].classList.contains('is-active')).toBe(true);
      // Too short (dx = -18) or vertical scroll (dx = -20, dy = 45) -> ignored
      activate.mockClear();
      dispatchTouch(win, surface, 200, 200, 182, 200);
      dispatchTouch(win, surface, 200, 200, 180, 245);
      expect(activate).not.toHaveBeenCalled();
    } finally {
      await win.happyDOM.close();
    }
  });

  it('gives mobile Work Editor shell generous bottom clearance above floating dock', () => {
    expect(GLOBAL_STUDY_CSS).toContain('padding-bottom: calc(124px + env(safe-area-inset-bottom, 0px))');
    expect(GLOBAL_STUDY_CSS).toContain('padding-bottom: calc(96px + env(safe-area-inset-bottom, 0px))');
  });
});

describe('Wave 22 — Part 2: Discover card vertical center, CJK 《 spacing & expanded float-wrap', () => {
  it('centers .card-meta-row, removes redundant space before CJK 《, and uses flow-root + float right on .is-expanded', () => {
    expect(GLOBAL_STUDY_CSS).toMatch(/\.card-meta-row\.has-card-more\s*\{[^}]*align-items:\s*center;/);
    expect(GLOBAL_STUDY_CSS).toMatch(/\.card-meta-row\.has-reviewer-action\s*\{[^}]*align-items:\s*center;/);
    expect(GLOBAL_STUDY_CSS).toContain('.tp-card-expand-wrap.is-expanded > .feed-media-layout { display: flow-root; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-card-expand-wrap.is-expanded > .feed-media-layout > .feed-mini-poster { float: right;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-feed-action-headline > .tp-feed-action-verb:has(+ .tp-feed-work-link.is-cjk-quoted) { margin-right: 0; }');
    expect(GLOBAL_STUDY_CSS).not.toContain('margin-right: -0.32em');

    const work: DemoWork = {
      id: 'wa2',
      primaryTitle: '白色相簿2',
      titlesI18n: { 'zh-CN': ['白色相簿2'] },
      category: 'game',
      subtype: 'visual_novel',
      releaseYear: 2011,
      creatorText: 'Leaf',
      coverUrl: 'https://t.vndb.org/cv/02/2002.jpg',
      ratingAverage: '5.0',
      ratingCount: 10,
      sourceRefs: [],
      topicTags: [],
      impressions: [],
      articles: [],
    };
    const fp: DemoFootprint = {
      id: 'st-wa2',
      workId: 'wa2',
      workTitle: '白色相簿2',
      category: 'game',
      userHandle: 'lin',
      userName: '林深',
      sourceRef: { id: 'sr-1', workId: 'wa2', namespace: 'vndb', label: 'VNDB', externalId: 'v2002', canonicalUrl: 'https://vndb.org/v2002', extractedTitle: 'WHITE ALBUM2' },
      statusAtLog: 'done',
      ratingAtLog: 5,
      content: '第一行引言\n\n' + '这是一段很长的深度评语用于验证展开后的杂志式环绕排版。'.repeat(18),
      language: 'zh',
      visibility: 'public',
      allowComments: false,
      createdAt: '2026-12-04',
      comments: [],
    };
    const html = withDisplayContext({ locale: 'zh-CN' }, () =>
      renderSteamReviewCard(fp, { wa2: work }, { viewerHandle: 'alice', returnTo: '/' }),
    );
    // Unified 将《...》评为 phrasing with zero stray whitespace between 将 and 《白色相簿2》
    expect(html).toContain(
      '<span class="tp-feed-action-verb is-rated-prefix">将</span><a href="/works/wa2" class="tp-feed-work-link is-cjk-quoted">《白色相簿2》</a><span class="tp-feed-action-verb is-rated-suffix">评为</span>',
    );
    // Poster precedes .feed-media-main in DOM so float: right works from top right when expanded
    const posterIdx = html.indexOf('feed-mini-poster');
    const mainIdx = html.indexOf('feed-media-main');
    expect(posterIdx).toBeGreaterThan(-1);
    expect(mainIdx).toBeGreaterThan(posterIdx);
  });
});

describe('Wave 22 — Part 3: Namespace source-icon deduplication, glass Popover & same-namespace merge hint', () => {
  const wa2Sources = [
    { id: 'sr-egs-1', workId: 'wa2', namespace: 'erogamescape' as const, label: 'ErogameScape', externalId: '13255', canonicalUrl: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=13255', extractedTitle: 'WHITE ALBUM2 -introductory chapter-', extractedReleaseYear: 2010 },
    { id: 'sr-egs-2', workId: 'wa2', namespace: 'erogamescape' as const, label: 'ErogameScape', externalId: '13999', canonicalUrl: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=13999', extractedTitle: 'WHITE ALBUM2 -closing chapter-', extractedReleaseYear: 2011 },
    { id: 'sr-vndb-1', workId: 'wa2', namespace: 'vndb' as const, label: 'VNDB', externalId: 'v2002', canonicalUrl: 'https://vndb.org/v2002', extractedTitle: 'WHITE ALBUM2', extractedReleaseYear: 2010 },
  ];

  it('deduplicates public source icons to max 1 per namespace and opens glass Popover for >= 2 editions', async () => {
    const groups = groupSourceRefsByNamespace(wa2Sources);
    expect(groups.map(g => [g.namespace, g.items.length])).toEqual([
      ['erogamescape', 2],
      ['vndb', 1],
    ]);

    const pillsHtml = renderGroupedSourcePillsHtml(wa2Sources, 'emby-pill-btn');
    const win = new Window();
    try {
      const doc = win.document;
      doc.body.innerHTML = `<div class="emby-action-icons">${pillsHtml}</div>`;
      const pills = doc.querySelectorAll('.pn-source-pill');
      expect(pills.length).toBe(2);

      const egsBtn = doc.querySelector('button.pn-source-pill[data-source-ns="erogamescape"]') as unknown as HappyElement;
      const vndbLink = doc.querySelector('a.pn-source-pill[data-source-ns="vndb"]') as unknown as HappyElement;
      expect(egsBtn).not.toBeNull();
      expect(egsBtn.getAttribute('aria-haspopup')).toBe('menu');
      expect(egsBtn.getAttribute('aria-expanded')).toBe('false');
      expect(vndbLink).not.toBeNull();
      expect(vndbLink.getAttribute('href')).toBe('https://vndb.org/v2002');

      const srcPop = renderSourcePopoverScript();
      const script = `
        ${renderPopoverControllerScript()}
        ${renderClientSourceBadgeHelpers()}
        ${srcPop.setup}
        document.addEventListener('click', (e) => {
          if (handlePopoverOutsideClick(e.target)) return;
          ${srcPop.clicks.sourcePopover}
        });
        ${srcPop.after}
      `;
      new Function('window', 'document', script)(win, doc);

      // Click ES trigger -> opens glass Popover with both editions
      egsBtn.click();
      const pop = doc.getElementById('tp-source-editions-popover') as unknown as HappyElement;
      expect(pop).not.toBeNull();
      expect(pop.hidden).toBe(false);
      expect(egsBtn.getAttribute('aria-expanded')).toBe('true');

      const rows = Array.from(pop.querySelectorAll('a.tp-source-edition-row'));
      expect(rows.length).toBe(2);
      expect(rows[0].getAttribute('href')).toBe('https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=13255');
      expect(rows[0].textContent).toContain('WHITE ALBUM2 -introductory chapter-');
      expect(rows[0].textContent).toContain('2010');
      expect(rows[1].getAttribute('href')).toBe('https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=13999');
      expect(rows[1].textContent).toContain('WHITE ALBUM2 -closing chapter-');
      expect(rows[1].textContent).toContain('2011');

      // Escape closes popover and restores aria-expanded=false
      doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(pop.hidden).toBe(true);
      expect(egsBtn.getAttribute('aria-expanded')).toBe('false');
    } finally {
      await win.happyDOM.close();
    }
  });

  it('deduplicates work search cards and /works/:id Hero while keeping every individual source row in Tab 3 editor', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const disco = app.store.state.works['disco-elysium'];
    disco.sourceRefs = wa2Sources.map(s => ({ ...s, workId: disco.id }));

    const workRes = await app.request(`/works/${disco.id}`);
    expect(workRes.status).toBe(200);
    const workHtml = await workRes.text();
    const wWin = new Window();
    try {
      wWin.document.body.innerHTML = workHtml;
      const heroPills = wWin.document.querySelectorAll('.emby-action-icons .pn-source-pill');
      expect(heroPills.length).toBe(2);
      expect(wWin.document.querySelectorAll('.emby-action-icons button[data-source-ns="erogamescape"]').length).toBe(1);
      expect(wWin.document.querySelectorAll('.emby-action-icons a[data-source-ns="vndb"]').length).toBe(1);
    } finally {
      await wWin.happyDOM.close();
    }

    // Search JSON & HTML deduplicate namespace icons too
    const searchJson = await (await app.request(`/works/search?format=json&q=${encodeURIComponent('极乐迪斯科')}`)).json();
    const matched = searchJson.works.find((w: { id: string }) => w.id === disco.id);
    expect(matched.sources.map((s: { namespace: string }) => s.namespace)).toEqual(['erogamescape', 'vndb']);

    // Tab 3 editor keeps EVERY individual source row while left sidebar summary deduplicates!
    const editRes = await app.request(`/@lin/works/${disco.id}/edit?tab=media`, {
      headers: { cookie: 'tp_user=lin' },
    });
    expect(editRes.status).toBe(200);
    const editHtml = await editRes.text();
    const eWin = new Window();
    try {
      eWin.document.body.innerHTML = editHtml;
      expect(eWin.document.querySelectorAll('.pn-edit-source-row').length).toBe(3);
      expect(eWin.document.querySelectorAll('[data-edit-sidebar-sources] .pn-source-pill').length).toBe(2);
    } finally {
      await eWin.happyDOM.close();
    }
  });

  it('shows calm 5-locale same-namespace merge confirmation hint only when two works share a verified namespace with different IDs', async () => {
    for (const loc of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      const msg = translate(loc, 'merge.sameNamespaceHint');
      expect(msg.length).toBeGreaterThan(15);
      expect(msg).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
    }

    const baseWork: DemoWork = {
      id: 'w-ic', primaryTitle: 'WHITE ALBUM2', titlesI18n: {}, category: 'game', subtype: 'visual_novel',
      releaseYear: 2010, creatorText: 'Leaf', ratingAverage: '5.0', ratingCount: 1,
      sourceRefs: [wa2Sources[0]], topicTags: [], impressions: [], articles: [],
    };
    const sameNsWork: DemoWork = { ...baseWork, id: 'w-cc', releaseYear: 2011, sourceRefs: [wa2Sources[1]] };
    const diffNsWork: DemoWork = { ...baseWork, id: 'w-vn', sourceRefs: [wa2Sources[2]] };
    const mkState = (workId: string): DemoUserState => ({
      id: `st-${workId}`, workId, workTitle: 'WHITE ALBUM2', category: 'game', systemList: '5',
      status: 'done', rating: 5, summaryNote: '', workUrl: '', discussUrl: '', reconsumeCount: 0, updatedAt: '2026-12-01',
    });

    const html = withDisplayContext({ locale: 'zh-CN' }, () =>
      renderWorkEditMergeRegion({
        handle: 'lin',
        work: baseWork,
        state: mkState('w-ic'),
        libraryWorks: [baseWork, sameNsWork, diffNsWork],
        libraryStates: [mkState('w-ic'), mkState('w-cc'), mkState('w-vn')],
        active: true,
      }) + renderWorkEditMergeDialog('/@lin/works/w-ic'),
    );

    const win = new Window();
    try {
      const doc = win.document;
      doc.body.innerHTML = `<section data-work-edit-panel="media">${html}</section>`;
      new Function('window', 'document', 'location', 'showToast', renderWorkEditMergeScript())(
        win, doc, { search: '?tab=media', assign: vi.fn(), reload: vi.fn() }, vi.fn(),
      );

      // Pick same-namespace different-ID work -> hint visible
      (doc.querySelector('[data-merge-pick="w-cc"]') as unknown as HappyElement).click();
      const hint = doc.querySelector('[data-merge-same-ns-hint]') as unknown as HappyElement;
      await vi.waitFor(() => expect(hint.hidden).toBe(false));
      expect(hint.textContent).toContain('同一站点');

      // Close and pick disjoint-namespace work -> hint hidden
      (doc.querySelector('[data-merge-close]') as unknown as HappyElement).click();
      (doc.querySelector('[data-merge-pick="w-vn"]') as unknown as HappyElement).click();
      await vi.waitFor(() => {
        const confirmStage = doc.querySelector('[data-merge-confirm-stage]') as unknown as HappyElement;
        expect(confirmStage.hidden).toBe(false);
        expect(hint.hidden).toBe(true);
      });
    } finally {
      await win.happyDOM.close();
    }
  });
});

describe('Wave 22 — Part 5: Douban /works/search client wiring, 5-locale names & green 豆 badge', () => {
  it('plans douban for book, film, audio, and all (excludes game), runs in cjkKeylessSet, and resolves 5-locale names + green 豆 badge', () => {
    const planFn = new Function(`const TP_CATALOG_STR = {};\n${renderCatalogClientProvidersScript()}\nreturn planClientCatalogProviders;`)() as (
      media: string,
      byok: unknown,
      query: string,
    ) => { keylessEdgeProviders: string[] };

    expect(planFn('book', null, '百年孤独').keylessEdgeProviders).toContain('douban');
    expect(planFn('film', null, '花样年华').keylessEdgeProviders).toContain('douban');
    expect(planFn('audio', null, '七里香').keylessEdgeProviders).toContain('douban');
    expect(planFn('all', null, '百年孤独').keylessEdgeProviders).toContain('douban');
    expect(planFn('game', null, 'Disco Elysium').keylessEdgeProviders).not.toContain('douban');

    expect(renderCatalogExternalSearchScript()).toMatch(/cjkKeylessSet\s*=\s*new Set\(\[[^\]]*'douban'[^\]]*\]\)/);

    expect(translate('zh-CN', 'source.douban')).toBe('豆瓣');
    expect(translate('zh-TW', 'source.douban')).toBe('豆瓣');
    expect(translate('en', 'source.douban')).toBe('Douban');
    expect(translate('ja', 'source.douban')).toBe('豆瓣');
    expect(translate('ko', 'source.douban')).toBe('Douban');

    const resolved = resolveSourceBadge({ namespace: 'douban', canonicalUrl: 'https://book.douban.com/subject/6082808/' });
    expect(resolved.badge).toEqual({ label: 'DB', bg: '#00B51D', fg: '#FFFFFF', icon: 'douban' });
    const svg = renderSourceBadgeSvg(resolved.badge);
    expect(svg).toContain('fill="#00B51D"');
    expect(svg).toContain('translate(6.6,6.6)');
  });
});

describe('Wave 22 — /works/:id Related Posts full-width layout & redundant work pill omission', () => {
  it('omits right-side cover and current work pill on /works/:id?tab=posts while keeping other cross-linked works and preserving Home / & /@handle?tab=blog', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const disco = app.store.state.works['disco-elysium'];
    const otherWork = app.store.state.works['invisible-cities'];
    const singlePost = {
      id: 'art-single-work',
      workId: disco.id,
      workIds: [disco.id],
      workTitle: disco.primaryTitle,
      userHandle: 'lin',
      userName: '林深',
      title: '单作品随笔标题',
      summary: '只关联当前作品的随笔正文摘要。',
      contentMarkdown: '只关联当前作品的随笔正文。',
      visibility: 'public' as const,
      displayMode: 'full_text' as const,
      language: 'zh' as const,
      linkSource: 'manual' as const,
      allowComments: true,
      publishedAt: '2026-12-04',
      comments: [],
    };
    const crossPost = {
      ...singlePost,
      id: 'art-cross-work',
      workIds: [disco.id, otherWork.id],
      title: '跨作品关联随笔标题',
      summary: '同时关联了另一部作品的随笔。',
    };
    disco.articles = [singlePost, crossPost];
    app.store.state.studiesByHandle['lin'].articles.unshift(singlePost, crossPost);

    const workRes = await app.request(`/works/${disco.id}?tab=posts&hl=zh-CN`);
    expect(workRes.status).toBe(200);
    const wWin = new Window();
    try {
      wWin.document.body.innerHTML = await workRes.text();
      const singleCard = wWin.document.querySelector('[data-articles-list] article[data-article-id="art-single-work"]')!;
      const crossCard = wWin.document.querySelector('[data-articles-list] article[data-article-id="art-cross-work"]')!;
      expect(singleCard).not.toBeNull();
      expect(crossCard).not.toBeNull();
      // Zero redundant cover or 2-col .feed-media-layout on /works/:id Related Posts
      expect(singleCard.querySelector('.essay-feed-cover')).toBeNull();
      expect(singleCard.querySelector('.feed-media-layout')).toBeNull();
      expect(crossCard.querySelector('.essay-feed-cover')).toBeNull();
      expect(crossCard.querySelector('.feed-media-layout')).toBeNull();
      // Single-work essay omits redundant current work pill row completely
      expect(singleCard.querySelector('.tp-note-works-row')).toBeNull();
      // Cross-work essay omits current work pill but preserves other work pill
      const crossPills = Array.from(crossCard.querySelectorAll('.tp-note-work-pill'));
      expect(crossPills.length).toBe(1);
      expect(crossPills[0].getAttribute('href')).toBe(`/works/${otherWork.id}`);
    } finally {
      await wWin.happyDOM.close();
    }

    // Home / and /@handle?tab=blog still render covers and work pills normally!
    const homeRes = await app.request('/?tab=recommended&hl=zh-CN');
    const hWin = new Window();
    try {
      hWin.document.body.innerHTML = await homeRes.text();
      const homeCard = hWin.document.querySelector('article[data-article-id="art-single-work"]');
      expect(homeCard?.querySelector('.essay-feed-cover')).not.toBeNull();
      expect(homeCard?.querySelector(`.tp-note-work-pill[href="/works/${disco.id}"]`)).not.toBeNull();
    } finally {
      await hWin.happyDOM.close();
    }

    const blogRes = await app.request('/@lin?tab=blog&hl=zh-CN');
    const bWin = new Window();
    try {
      bWin.document.body.innerHTML = await blogRes.text();
      const blogCard = bWin.document.querySelector('[data-np-tab-panel="blog"] article[data-article-id="art-single-work"]');
      expect(blogCard?.querySelector('.essay-feed-cover')).not.toBeNull();
      expect(blogCard?.querySelector(`.tp-note-works-row .tp-note-work-pill[href="/works/${disco.id}"]`)).not.toBeNull();
    } finally {
      await bWin.happyDOM.close();
    }
  });
});
