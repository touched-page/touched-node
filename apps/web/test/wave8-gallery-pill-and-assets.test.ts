import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement, type HTMLSelectElement as HappySelect } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  createWebApp,
  getAppAssetsMeta,
  getAppCss,
  getAppJs,
  GLOBAL_STUDY_CSS,
  IMMUTABLE_ASSET_CACHE_CONTROL,
  renderPageLayout,
} from '../src/index.js';
import { renderTiermakerBoard } from '../src/client/tiermaker-board.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave8-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

describe('Wave 8 — Gallery Pill Tier Walls (Desktop Left-Lane + 88×132 + Hover Card), 2-Line Review Header & Immutable Assets', () => {
  it('1. Uses compact 96px transparent left pill lane + 88×132 read-only posters on desktop, zero solid slabs, and keeps mobile stacked 3-col gallery', async () => {
    // Zero legacy heavy solid left color slabs
    expect(GLOBAL_STUDY_CSS).not.toContain('.tm-label-5 { background: var(--tp-tier-5-bg); }');
    expect(GLOBAL_STUDY_CSS).not.toContain('.tp-topic-tier-row { grid-template-columns: 64px');
    expect(GLOBAL_STUDY_CSS).not.toContain('grid-template-columns: 58px minmax(0, 1fr)');
    expect(GLOBAL_STUDY_CSS).toContain('.tm-label-5 .tm-tier-name { background: var(--tp-tier-5-badge-bg);');

    // Desktop horizontal 96px transparent left pill lane across all 3 tier views + uniform empty-row height
    expect(GLOBAL_STUDY_CSS).toContain('grid-template-columns: 96px minmax(0, 1fr);');
    expect(GLOBAL_STUDY_CSS).toContain('background: rgba(255, 255, 255, 0.018); border-right: 1px solid var(--tp-border);');
    expect(GLOBAL_STUDY_CSS).toContain('background: rgba(15, 23, 42, 0.02); border-right-color: var(--tp-border);');
    expect(GLOBAL_STUDY_CSS).toContain('min-height: calc(var(--tm-poster-h, 104px) + 20px) !important;');
    expect(GLOBAL_STUDY_CSS).not.toContain('.tm-board .tm-row.is-empty {');
    expect(GLOBAL_STUDY_CSS).not.toContain('min-height: 50px');

    // Desktop read-only compact 88×132px poster width on BOTH Visitor Wall and /t/:id?view=tier
    expect(GLOBAL_STUDY_CSS).toContain('grid-template-columns: repeat(auto-fill, calc(var(--tm-poster-h, 104px) * 88 / 104)) !important;');
    expect(GLOBAL_STUDY_CSS).toContain('grid-template-columns: repeat(auto-fill, 88px);');

    // Mobile (<= 768px) resets cleanly to stacked top-pill + 3-col gallery in both Dark & Light
    expect(GLOBAL_STUDY_CSS).toContain('.tm-workbench[data-is-owner="true"] { display: none !important; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tm-studio-split.is-visitor-readonly .tm-row {\n      display: flex; flex-direction: column;');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tm-studio-split.is-visitor-readonly .tm-label {');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-topic-tier-row .tm-label {');

    // Owner TierMaker SSR emits .is-empty on empty tiers and data-tier-hover-* on cards
    const ownerEnv = createIsolatedApp('lin');
    try {
      const study = ownerEnv.app.store.studyFor('lin');
      // Ensure tiers 2 & 1 are empty for SSR collapse verification
      study.states = study.states.filter(st => st.rating !== 2 && st.rating !== 1);
      const ownerRes = await ownerEnv.app.request('/@lin?tab=library&view=tiermaker');
      expect(ownerRes.status).toBe(200);
      const ownerHtml = await ownerRes.text();
      const win = new Window({ url: 'http://localhost/@lin?tab=library&view=tiermaker' });
      try {
        win.document.write(ownerHtml);
        const tmPanel = win.document.querySelector('[data-library-view-panel="tiermaker"]') as unknown as HappyElement;
        expect(tmPanel).not.toBeNull();
        expect(tmPanel.getAttribute('data-is-owner')).toBe('true');
        expect(tmPanel.querySelector('.tm-row[data-tier="5"]')?.classList.contains('is-empty')).toBe(false);
        expect(tmPanel.querySelector('.tm-row[data-tier="2"]')?.classList.contains('is-empty')).toBe(true);
        expect(tmPanel.querySelector('.tm-row[data-tier="1"]')?.classList.contains('is-empty')).toBe(true);
        const firstCard = tmPanel.querySelector('.tm-row[data-tier="5"] .poster-card');
        expect(firstCard?.getAttribute('data-tier-hover-item')).toBe('1');
        expect(firstCard?.getAttribute('data-tier-hover-title')).toBeTruthy();
        expect(firstCard?.getAttribute('data-tier-hover-meta') || '').not.toContain('··');
        expect(tmPanel.querySelector('.tm-ready-pool')).not.toBeNull();
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      ownerEnv.cleanup();
    }

    // Visitor Read-Only Tier Wall & Topic Share Page
    const visitorEnv = createIsolatedApp(null);
    try {
      const study = visitorEnv.app.store.studyFor('lin');
      const topic = study.topics[0]!;
      expect(topic?.id).toBeTruthy();
      if (topic.items[0]) {
        topic.items[0].contextNote = '专题专属评语：桌面悬浮卡优先显示这一句。';
        const linkedWork = visitorEnv.app.store.state.works[topic.items[0].workId];
        if (linkedWork) linkedWork.releaseYear = 0; // Verify 0 year is omitted cleanly
      }

      const visRes = await visitorEnv.app.request('/@lin?tab=library&view=tiermaker');
      expect(visRes.status).toBe(200);
      const visHtml = await visRes.text();
      const visWin = new Window({ url: 'http://localhost/@lin?tab=library&view=tiermaker' });
      try {
        visWin.document.write(visHtml);
        const tmPanel = visWin.document.querySelector('[data-library-view-panel="tiermaker"]') as unknown as HappyElement;
        expect(tmPanel.getAttribute('data-is-owner')).toBe('false');
        expect(tmPanel.querySelector('.tm-ready-pool')).toBeNull();
        expect(tmPanel.querySelector('.tm-row.is-tm-first-visible')).not.toBeNull();
        expect(tmPanel.querySelector('.tm-row.is-empty')).toBeNull();
        const expandAll = tmPanel.querySelector('[data-tm-expand-all]') as unknown as HappyElement;
        expect(expandAll?.hidden).toBe(true);
        const visCard = tmPanel.querySelector('.tm-row .poster-card');
        expect(visCard?.getAttribute('data-tier-hover-item')).toBe('1');
      } finally {
        await visWin.happyDOM.close();
      }

      const topicRes = await visitorEnv.app.request(`/t/${topic.id}?view=tier`);
      expect(topicRes.status).toBe(200);
      const topicHtml = await topicRes.text();
      const tWin = new Window({ url: `http://localhost/t/${topic.id}?view=tier` });
      try {
        tWin.document.write(topicHtml);
        const board = tWin.document.querySelector('[data-topic-tier-board]');
        expect(board).not.toBeNull();
        const firstRow = board!.querySelector('.tp-topic-tier-row');
        expect(firstRow).not.toBeNull();
        expect(firstRow!.querySelector('.tm-label .tm-tier-name')).not.toBeNull();
        expect(firstRow!.querySelector('.tm-label .tm-label-sub')?.textContent?.trim()).toMatch(/^\d+$/);
        const topicCard = board!.querySelector(`.tp-topic-tier-card[data-work-id="${topic.items[0]!.workId}"]`);
        expect(topicCard?.getAttribute('data-tier-hover-item')).toBe('1');
        expect(topicCard?.getAttribute('data-tier-hover-note')).toContain('专题专属评语');
        const meta = topicCard?.getAttribute('data-tier-hover-meta') || '';
        expect(meta).not.toContain('··');
        expect(meta).not.toMatch(/(?:^|· )0$/);
      } finally {
        await tWin.happyDOM.close();
      }
    } finally {
      visitorEnv.cleanup();
    }
  });

  it('1b. Syncs .is-empty dynamically on move into empty tier, move back out, undo, reset, and topic scope switch', async () => {
    const win = new Window({ url: 'https://example.com/@lin?tab=library&view=tiermaker' });
    const fetcher = vi.fn(() => Promise.resolve(new Response(null, { status: 200 })));
    try {
      const doc = win.document;
      doc.body.innerHTML = `<section data-library-view-panel="tiermaker" data-is-owner="true">
        <select data-tm-scope-select><option value="" selected>Global</option><option value="tp1">Topic 1</option></select>
        <span data-tier-save-status hidden></span>
        <div class="tm-board">
          <div class="tm-row" data-tier="5" data-tier-dropzone="5"><div class="tm-label"><span class="tm-tier-name" data-default-label="夯">夯</span><span data-tier-count>1 部</span></div><div class="tm-track"><article class="poster-card" data-work-id="w1" data-global-tier="5" data-tier-hover-item="1" data-tier-hover-title="极乐迪斯科" data-tier-hover-note="全局短评"><h3 class="poster-title">极乐迪斯科</h3></article></div></div>
          <div class="tm-row is-empty" data-tier="4" data-tier-dropzone="4"><div class="tm-label"><span class="tm-tier-name" data-default-label="顶级">顶级</span><span data-tier-count>0 部</span></div><div class="tm-track"></div></div>
          <div class="tm-row is-empty" data-tier="2" data-tier-dropzone="2"><div class="tm-label"><span class="tm-tier-name" data-default-label="NPC">NPC</span><span data-tier-count>0 部</span></div><div class="tm-track"></div></div>
        </div>
        <aside class="tm-ready-pool" data-tier-dropzone="ready"><span class="badge-accent">未排榜</span><span data-tier-count>0 部</span><div class="tm-track"></div></aside>
        <div class="tp-tm-toast" data-tm-toast hidden><span data-tm-toast-text></span><button data-tm-undo-btn hidden>Undo</button></div>
      </section>`;
      const panel = doc.querySelector('[data-library-view-panel="tiermaker"]')!;
      panel.setAttribute('data-study-topics', JSON.stringify([{
        id: 'tp1', title: 'Topic 1', tierLabels: { '5': '神作', '4': '佳作', '2': '一般' },
        items: [{ workId: 'w1', topicScore: 4, contextNote: '主题里的限定评注' }],
      }]));
      const config = {
        currentUserHandle: 'lin',
        countSuffix: '部',
        tierNames: { '5': '夯', '4': '顶级', '2': 'NPC', ready: '收藏' },
        i18nStrings: { savedList: '收藏', saved: '已保存', saveFailed: '保存失败', wave2: { undone: '已撤销' } },
      } as unknown as Parameters<typeof renderTiermakerBoard>[0];
      const parts = renderTiermakerBoard(config);
      const api = new Function('window', 'document', 'location', 'history', 'localStorage', 'fetch', parts.after! + '\nreturn { moveTierCard, applyTmScope, runTmUndoMove, syncTierExpandButtons };')(
        win, doc, win.location, win.history, win.localStorage, fetcher);

      const row = (tier: string) => doc.querySelector(`.tm-row[data-tier="${tier}"]`)!;
      const card = doc.querySelector('.poster-card[data-work-id="w1"]')!;
      const scopeSel = doc.querySelector('[data-tm-scope-select]') as unknown as HappySelect;

      // Move w1 from Tier 5 into empty Tier 2 -> Tier 2 expands (!is-empty), Tier 5 collapses (is-empty)
      api.moveTierCard(card, row('2'));
      expect(row('2').classList.contains('is-empty')).toBe(false);
      expect(row('5').classList.contains('is-empty')).toBe(true);
      await Promise.resolve();
      await Promise.resolve();

      // Undo moves w1 back to Tier 5 -> Tier 2 re-collapses (is-empty), Tier 5 expands (!is-empty)
      api.runTmUndoMove();
      expect(row('2').classList.contains('is-empty')).toBe(true);
      expect(row('5').classList.contains('is-empty')).toBe(false);
      await Promise.resolve();

      // Switch to topic tp1 (w1 is in Tier 4) -> Tier 4 expands, Tier 5 collapses
      scopeSel.value = 'tp1';
      api.applyTmScope('tp1');
      expect(row('4').classList.contains('is-empty')).toBe(false);
      expect(row('5').classList.contains('is-empty')).toBe(true);
      expect(row('2').classList.contains('is-empty')).toBe(true);

      // Switch back to global -> Tier 5 expands, Tier 4 collapses
      scopeSel.value = '';
      api.applyTmScope('');
      expect(row('5').classList.contains('is-empty')).toBe(false);
      expect(row('4').classList.contains('is-empty')).toBe(true);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('1c. Shared #tp-tier-hover-card opens on desktop hover/focus, updates live tier & topic note, hides on drag/scroll/soft-nav, and suppresses touch', async () => {
    vi.useFakeTimers();
    const win = new Window({ url: 'https://example.com/t/topic-1?view=tier' });
    try {
      const doc = win.document;
      doc.body.innerHTML = `
        <header class="site-header"></header>
        <section id="tp-topic-panel-tier" data-topic-view-panel="tier">
          <div class="tp-topic-tier-board" data-topic-tier-board>
            <div class="tm-row tp-topic-tier-row" data-tier="5">
              <div class="tm-label tm-label-5"><span class="tm-tier-name">夯</span><span class="tm-label-sub">2</span></div>
              <div class="tp-topic-tier-track">
                <article class="tp-topic-tier-card" data-work-id="w1" data-tier-hover-item="1" data-tier-hover-title="极乐迪斯科" data-tier-hover-tier="5" data-tier-hover-tier-label="夯" data-tier-hover-meta="游戏 · RPG · ZA/UM · 2019" data-tier-hover-status="已通关" data-tier-hover-note="专题专属评注：文本密度惊人。"><a href="/works/w1" class="tp-topic-tier-poster"></a></article>
                <article class="tp-topic-tier-card" data-work-id="w2" data-tier-hover-item="1" data-tier-hover-title="空洞骑士" data-tier-hover-tier="5" data-tier-hover-tier-label="夯" data-tier-hover-meta="游戏 · Team Cherry · 2017"><a href="/works/w2" class="tp-topic-tier-poster"></a></article>
              </div>
            </div>
          </div>
        </section>
        <section data-library-view-panel="tiermaker" data-is-owner="true" data-study-topics='${JSON.stringify([{ id: 'tp1', items: [{ workId: 'w3', topicScore: 3, contextNote: '主题限定短评' }] }])}'>
          <select data-tm-scope-select><option value="" selected>Global</option><option value="tp1">Topic 1</option></select>
          <div class="tm-board">
            <div class="tm-row" data-tier="5" data-tier-dropzone="5"><div class="tm-label"><span class="tm-tier-name">夯</span></div><div class="tm-track"><article class="poster-card" data-work-id="w3" data-tier-hover-item="1" data-tier-hover-title="博德之门 3" data-tier-hover-meta="游戏 · Larian · 2023" data-tier-hover-note="全局默认评价"></article></div></div>
            <div class="tm-row" data-tier="3" data-tier-dropzone="3"><div class="tm-label"><span class="tm-tier-name">人上人</span></div><div class="tm-track"></div></div>
          </div>
        </section>
      `;
      const rectOf = (left: number, top: number, width: number, height: number) => ({
        left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}),
      });
      doc.querySelector('.site-header')!.getBoundingClientRect = () => rectOf(0, 0, 1440, 62) as DOMRect;
      const w1 = doc.querySelector('[data-work-id="w1"]')!;
      const w2 = doc.querySelector('[data-work-id="w2"]')!;
      const w3 = doc.querySelector('[data-work-id="w3"]')!;
      w1.getBoundingClientRect = () => rectOf(180, 220, 88, 132) as DOMRect;
      w2.getBoundingClientRect = () => rectOf(1240, 220, 88, 132) as DOMRect;
      w3.getBoundingClientRect = () => rectOf(200, 380, 69, 104) as DOMRect;

      let hoverMatches = true;
      const fakeWindow = {
        innerWidth: 1440,
        innerHeight: 900,
        matchMedia: () => ({ matches: hoverMatches }),
        addEventListener: win.addEventListener.bind(win),
        dispatchEvent: win.dispatchEvent.bind(win),
      };
      const config = {
        currentUserHandle: 'lin',
        countSuffix: '部',
        tierNames: { '5': '夯', '3': '人上人', ready: '收藏' },
        i18nStrings: { savedList: '收藏', saveFailed: '保存失败' },
      } as unknown as Parameters<typeof renderTiermakerBoard>[0];
      const parts = renderTiermakerBoard(config);
      const hoverStart = parts.after!.indexOf('let tmHoverCard = null;');
      const hoverEnd = parts.after!.indexOf('let tmToastTimer = null;');
      const hoverScript = 'let draggedCard = null;\n' + parts.after!.slice(hoverStart, hoverEnd);
      new Function('window', 'document', hoverScript)(fakeWindow, doc);

      // 1. Desktop pointerover obeys 120ms open delay and populates title + tier + meta + status + note
      const enterW1 = new win.Event('pointerover', { bubbles: true }) as unknown as Event & { pointerType: string };
      Object.defineProperty(enterW1, 'pointerType', { value: 'mouse' });
      w1.dispatchEvent(enterW1);
      expect(doc.getElementById('tp-tier-hover-card')).toBeNull();
      vi.advanceTimersByTime(125);
      const hoverCard = doc.getElementById('tp-tier-hover-card') as unknown as HappyElement;
      expect(hoverCard).not.toBeNull();
      expect(hoverCard.hidden).toBe(false);
      expect(hoverCard.querySelector('[data-tm-hover-title]')?.textContent).toBe('极乐迪斯科');
      expect(hoverCard.querySelector('[data-tm-hover-tier]')?.textContent).toBe('夯');
      expect(hoverCard.querySelector('[data-tm-hover-meta]')?.textContent).toBe('游戏 · RPG · ZA/UM · 2019');
      expect(hoverCard.querySelector('[data-tm-hover-status]')?.textContent).toBe('已通关');
      expect(hoverCard.querySelector('[data-tm-hover-quote]')?.textContent).toBe('专题专属评注：文本密度惊人。');
      expect(hoverCard.getAttribute('data-placement')).toBe('right');

      // 2. Moving immediately to right-edge card w2 repositions at 0ms and auto-flips left
      hoverCard.getBoundingClientRect = () => rectOf(0, 0, 260, 110) as DOMRect;
      const enterW2 = new win.Event('pointerover', { bubbles: true }) as unknown as Event & { pointerType: string };
      Object.defineProperty(enterW2, 'pointerType', { value: 'mouse' });
      w2.dispatchEvent(enterW2);
      expect(hoverCard.hidden).toBe(false);
      expect(hoverCard.querySelector('[data-tm-hover-title]')?.textContent).toBe('空洞骑士');
      expect(hoverCard.getAttribute('data-placement')).toBe('left');
      expect((hoverCard.querySelector('[data-tm-hover-quote]') as unknown as HappyElement).hidden).toBe(true);

      // 3. Instant hide on dragstart, scroll, and tp:soft-nav:swap
      doc.dispatchEvent(new win.Event('dragstart', { bubbles: true }) as unknown as Event);
      expect(hoverCard.hidden).toBe(true);

      // Keyboard focusin on TierMaker card w3 after moving w3 to Tier 3 + switching topic scope reads LIVE tier & contextNote
      doc.querySelector('.tm-row[data-tier="3"] .tm-track')!.appendChild(w3);
      (doc.querySelector('[data-tm-scope-select]') as unknown as HappySelect).value = 'tp1';
      w3.dispatchEvent(new win.Event('focusin', { bubbles: true }) as unknown as Event);
      expect(hoverCard.hidden).toBe(false);
      expect(hoverCard.querySelector('[data-tm-hover-tier]')?.textContent).toBe('人上人');
      expect(hoverCard.querySelector('[data-tm-hover-tier]')?.getAttribute('data-tier')).toBe('3');
      expect(hoverCard.querySelector('[data-tm-hover-quote]')?.textContent).toBe('主题限定短评');

      win.dispatchEvent(new win.Event('scroll') as unknown as Event);
      expect(hoverCard.hidden).toBe(true);

      w3.dispatchEvent(new win.Event('focusin', { bubbles: true }) as unknown as Event);
      expect(hoverCard.hidden).toBe(false);
      win.dispatchEvent(new win.Event('tp:soft-nav:swap') as unknown as Event);
      expect(hoverCard.hidden).toBe(true);

      // 4. Touch pointer & non-hover viewport suppress hover card completely
      const touchEvt = new win.Event('pointerover', { bubbles: true }) as unknown as Event & { pointerType: string };
      Object.defineProperty(touchEvt, 'pointerType', { value: 'touch' });
      w1.dispatchEvent(touchEvt);
      vi.advanceTimersByTime(200);
      expect(hoverCard.hidden).toBe(true);

      hoverMatches = false;
      w1.dispatchEvent(new win.Event('focusin', { bubbles: true }) as unknown as Event);
      expect(hoverCard.hidden).toBe(true);
    } finally {
      vi.useRealTimers();
      await win.happyDOM.close();
    }
  });

  it('2. Tightens Home / review card header into 2 tidy lines (Line 1 tier badge after work title + Line 2 date in .tp-feed-review-subline)', async () => {
    const env = createIsolatedApp('haruka');
    try {
      await env.app.repo.setPersonalizationEnabled('haruka', false);
      const linRated = env.app.store.studyFor('lin').states.find(st => st.rating && st.rating >= 1 && st.systemList !== 'archive');
      if (linRated) {
        linRated.summaryNote = '首行总结这部作品的独特气质。\n第二行记录叙事节奏与对话张力。\n第三行讨论美术光影与音乐余韵。\n第四行收尾，验证完整卡片两行头部。';
      }
      const res = await env.app.request('/?tab=latest');
      expect(res.status).toBe(200);
      const html = await res.text();
      const win = new Window({ url: 'http://localhost/?tab=latest' });
      try {
        win.document.write(html);
        const reviewCard = win.document.querySelector('article.tp-steam-review-card[data-feed-kind="review"][data-tier]');
        expect(reviewCard).not.toBeNull();

        const headline = reviewCard!.querySelector('.tp-feed-action-headline');
        const subline = reviewCard!.querySelector('.tp-feed-review-subline');
        expect(headline).not.toBeNull();
        expect(subline).not.toBeNull();

        // Line 1 holds author + verb + work title + inline [tier] badge (Wave 17)
        expect(headline!.querySelector('.tp-feed-author-link')).not.toBeNull();
        expect(headline!.querySelector('.tp-feed-work-link')).not.toBeNull();
        expect(headline!.querySelector('.rating .rating-score[data-tier]')).not.toBeNull();

        // Line 2 holds crisp date (+ optional statusText) matching Post cards
        expect(subline!.querySelector('.rating')).toBeNull();
        expect(subline!.querySelector('time.tp-feed-time')).not.toBeNull();
      } finally {
        await win.happyDOM.close();
      }

      expect(GLOBAL_STUDY_CSS).toContain('.tp-feed-review-subline');
      expect(GLOBAL_STUDY_CSS).toContain('height: var(--tp-badge-h, 22px);');
    } finally {
      env.cleanup();
    }
  });

  it('3. Serves content-hashed immutable /assets/app.<hash>.{css,js} with ETag/304/404, slashes HTML size >90%, updates SW, and escapes JSON config safely', async () => {
    const meta = getAppAssetsMeta();
    expect(meta.cssPath).toMatch(/^\/assets\/app\.[0-9a-f]{12}\.css$/);
    expect(meta.jsPath).toMatch(/^\/assets\/app\.[0-9a-f]{12}\.js$/);
    expect(getAppCss()).toBe(GLOBAL_STUDY_CSS);
    expect(() => new Function(getAppJs())).not.toThrow();

    const env = createIsolatedApp('lin');
    try {
      // HTML response links external hashed assets instead of inlining ~1.5 MB CSS+JS
      const homeRes = await env.app.request('/');
      expect(homeRes.status).toBe(200);
      const homeHtml = await homeRes.text();
      expect(homeHtml).toContain(`<link rel="stylesheet" href="${meta.cssPath}" />`);
      expect(homeHtml).toContain('<script type="application/json" id="tp-client-config">');
      expect(homeHtml).toContain(`<script defer src="${meta.jsPath}"></script>`);
      expect(homeHtml).not.toContain('<style>');
      // Shell HTML drops from ~1.52 MB (inline CSS+JS) to ~18 KB; full 46-card demo home stays well under 350 KB
      const minimalHtml = renderPageLayout({ title: 'Minimal', bodyHtml: '<p>Hi</p>' });
      expect(Buffer.byteLength(minimalHtml, 'utf8')).toBeLessThan(25_000);
      expect(Buffer.byteLength(homeHtml, 'utf8')).toBeLessThan(350_000);

      // CSS asset: 200 immutable + ETag + 304 Not Modified + 404 on wrong hash
      const cssRes = await env.app.request(meta.cssPath);
      expect(cssRes.status).toBe(200);
      expect(cssRes.headers.get('content-type')).toBe('text/css; charset=utf-8');
      expect(cssRes.headers.get('cache-control')).toBe(IMMUTABLE_ASSET_CACHE_CONTROL);
      expect(cssRes.headers.get('etag')).toBe(meta.cssEtag);
      expect(cssRes.headers.get('x-content-type-options')).toBe('nosniff');
      expect(await cssRes.text()).toBe(GLOBAL_STUDY_CSS);

      const css304 = await env.app.request(meta.cssPath, { headers: { 'if-none-match': meta.cssEtag } });
      expect(css304.status).toBe(304);
      expect(css304.headers.get('etag')).toBe(meta.cssEtag);

      const cssWrong = await env.app.request('/assets/app.000000000000.css');
      expect(cssWrong.status).toBe(404);
      expect(cssWrong.headers.get('cache-control')).toBe('no-store');

      // JS asset: 200 immutable + ETag + 304 Not Modified + 404 on wrong hash
      const jsRes = await env.app.request(meta.jsPath);
      expect(jsRes.status).toBe(200);
      expect(jsRes.headers.get('content-type')).toBe('application/javascript; charset=utf-8');
      expect(jsRes.headers.get('cache-control')).toBe(IMMUTABLE_ASSET_CACHE_CONTROL);
      expect(jsRes.headers.get('etag')).toBe(meta.jsEtag);
      expect(jsRes.headers.get('x-content-type-options')).toBe('nosniff');
      expect(await jsRes.text()).toBe(getAppJs());

      const js304 = await env.app.request(meta.jsPath, { headers: { 'if-none-match': meta.jsEtag } });
      expect(js304.status).toBe(304);

      const jsWrong = await env.app.request('/assets/app.000000000000.js');
      expect(jsWrong.status).toBe(404);

      // Service worker caches immutable hashed CSS & JS cache-first
      const swRes = await env.app.request('/sw.js');
      expect(swRes.status).toBe(200);
      const swCode = await swRes.text();
      expect(swCode).toContain('IMMUTABLE_ASSET_RE');
      expect(swCode).toContain('text\\/css');
      expect(() => new Function(swCode)).not.toThrow();

      // XSS safety in #tp-client-config JSON script tag
      const xssHtml = renderPageLayout({
        title: 'XSS Check',
        bodyHtml: '<p>Safe</p>',
        currentUser: { handle: 'safe', displayName: '</script><img src=x onerror=alert(1)>' },
      });
      expect(xssHtml).not.toContain('</script><img src=x onerror=alert(1)>');
      const xWin = new Window({ url: 'http://localhost/' });
      try {
        xWin.document.write(xssHtml);
        const parsed = JSON.parse(xWin.document.getElementById('tp-client-config')?.textContent || '{}');
        expect(parsed.currentUserHandle).toBe('safe');
        expect(xWin.document.querySelector('img[onerror]')).toBeNull();
      } finally {
        await xWin.happyDOM.close();
      }
    } finally {
      env.cleanup();
    }
  });
});
