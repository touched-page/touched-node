import { describe, expect, it } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { renderTiermakerBoard } from '../src/client/tiermaker-board.js';

function createSixtyWorkApp() {
  const dir = mkdtempSync('/tmp/opencode/tm-c4-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: 'lin',
    enableDemoAuth: true,
    allowLiveFetch: false,
  });

  const study = app.store.studyFor('lin');
  study.states = [];
  study.topics = [
    {
      id: 'small-topic',
      title: 'Small Picks',
      description: 'Compact list',
      items: [],
    },
  ];
  const counts = [
    { tier: 5 as const, n: 11 },
    { tier: 4 as const, n: 11 },
    { tier: 3 as const, n: 11 },
    { tier: 2 as const, n: 11 },
    { tier: 1 as const, n: 10 },
    { tier: undefined, n: 6 },
  ];
  let idx = 1;
  for (const bucket of counts) {
    for (let i = 0; i < bucket.n; i++) {
      const id = `c4w${String(idx).padStart(2, '0')}`;
      const isNsfw = idx % 15 === 0;
      const title = `作品 ${String(idx).padStart(2, '0')}`;
      const coverUrl = isNsfw
        ? `https://cdn.example.invalid/nsfw-${id}.jpg`
        : `https://cdn.example.invalid/safe-${id}.jpg`;
      app.store.state.works[id] = {
        id,
        primaryTitle: title,
        titlesI18n: { 'zh-CN': [title], en: [`Work ${String(idx).padStart(2, '0')}`] },
        category: 'game',
        subtype: 'rpg',
        releaseYear: 2025,
        creatorText: 'Author',
        coverUrl,
        isNsfw,
        ratingAverage: '4.5',
        ratingCount: 1,
        sourceRefs: [],
        topicTags: [],
        impressions: [],
        articles: [],
      };
      study.states.push({
        id: `st-${id}`,
        workId: id,
        workTitle: title,
        category: 'game',
        status: 'done',
        rating: bucket.tier,
        systemList: bucket.tier ? (String(bucket.tier) as '5' | '4' | '3' | '2' | '1') : 'ready',
        summaryNote: `第 ${idx} 部作品的短评与首尾呼应。`,
        statusText: '已通关',
        visibility: 'public',
        tags: [],
        workUrl: `/works/${id}`,
        discussUrl: `/works/${id}`,
        reconsumeCount: 0,
        updatedAt: '2026-04-01T00:00:00.000Z',
        tierOrder: i,
      });
      if (idx <= 3) {
        study.topics[0].items.push({
          workId: id,
          workTitle: title,
          category: 'game',
          globalRating: 5,
          topicScore: 5,
          contextNote: '',
        });
      }
      idx++;
    }
  }

  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/@lin?tab=library&view=tiermaker') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('Cycle 4 TierMaker P1s', () => {
  it('exposes icon-first expand/collapse-all, keeps per-row behavior, respects 60-work & NSFW no-proxy invariants', async () => {
    const { app, cleanup } = createSixtyWorkApp();
    try {
      const res = await app.request('/@lin?tab=library&view=tiermaker', {
        headers: { cookie: 'tp_hl=en' },
      });
      expect(res.status).toBe(200);
      const html = await res.text();
      const { win, doc, close } = parseDoc(html);
      try {
        const tmPanel = doc.querySelector('[data-library-view-panel="tiermaker"]') as unknown as HappyElement;
        expect(tmPanel).not.toBeNull();
        expect(tmPanel.querySelectorAll('.poster-card').length).toBe(60);
        expect(tmPanel.querySelectorAll('.tm-board .poster-card').length).toBe(54);
        expect(tmPanel.querySelectorAll('.tm-ready-pool .poster-card').length).toBe(6);

        // NSFW works must NEVER proxy covers through /api/proxy/image
        const nsfwImgs = Array.from(tmPanel.querySelectorAll('img[data-no-proxy="1"]'));
        expect(nsfwImgs.length).toBe(4);
        for (const img of nsfwImgs) {
          const src = img.getAttribute('src') || '';
          expect(src).not.toContain('/api/proxy/image');
          expect(src).toContain('nsfw-');
        }

        // Sticky toolbar & icon-first expand-all button with existing locale keys
        const toolbar = tmPanel.querySelector('[data-tm-toolbar].tm-toolbar');
        expect(toolbar).not.toBeNull();
        const expandAllBtn = tmPanel.querySelector('[data-tm-expand-all]') as unknown as HappyElement;
        expect(expandAllBtn).not.toBeNull();
        expect(expandAllBtn.querySelectorAll('svg').length).toBe(2);
        expect(expandAllBtn.hidden).toBe(false);
        expect(expandAllBtn.getAttribute('aria-pressed')).toBe('false');
        expect(expandAllBtn.getAttribute('title')).toBe('Expand all rows');
        expect(expandAllBtn.getAttribute('aria-label')).toBe('Expand all rows');
        expect(expandAllBtn.querySelector('[data-tm-expand-all-label]')?.textContent).toBe('Expand all rows');

        // Clicking expand-all expands all overflowing rows while preserving SVG icons
        expandAllBtn.click();
        const rows = Array.from(tmPanel.querySelectorAll('.tm-row')) as unknown as HappyElement[];
        const overflowingRows = rows.filter(r => r.getAttribute('data-tm-has-overflow') === 'true');
        expect(overflowingRows.length).toBeGreaterThan(0);
        expect(overflowingRows.every(r => r.classList.contains('is-expanded'))).toBe(true);
        expect(expandAllBtn.getAttribute('aria-pressed')).toBe('true');
        expect(expandAllBtn.classList.contains('is-active')).toBe(true);
        expect(expandAllBtn.getAttribute('title')).toBe('Collapse to 1 row');
        expect(expandAllBtn.querySelectorAll('svg').length).toBe(2);

        // Per-row collapse still works independently and syncs expand-all back to false
        const firstRowToggle = overflowingRows[0].querySelector('[data-tm-row-toggle]') as unknown as HappyElement;
        firstRowToggle.click();
        expect(overflowingRows[0].classList.contains('is-expanded')).toBe(false);
        expect(firstRowToggle.getAttribute('aria-expanded')).toBe('false');
        expect(overflowingRows.slice(1).every(r => r.classList.contains('is-expanded'))).toBe(true);
        expect(expandAllBtn.getAttribute('aria-pressed')).toBe('false');
        expect(expandAllBtn.getAttribute('title')).toBe('Expand all rows');

        // Re-clicking expand-all expands the collapsed row to complete expansion
        expandAllBtn.click();
        expect(overflowingRows.every(r => r.classList.contains('is-expanded'))).toBe(true);
        expect(expandAllBtn.getAttribute('aria-pressed')).toBe('true');

        // Clicking expand-all again collapses all rows to 1 row
        expandAllBtn.click();
        expect(rows.every(r => !r.classList.contains('is-expanded'))).toBe(true);
        expect(expandAllBtn.getAttribute('aria-pressed')).toBe('false');

        // Switching to a small topic with <= 3 items hides expand-all ("show as applicable")
        const scopeSel = tmPanel.querySelector('[data-tm-scope-select]') as unknown as HTMLSelectElement;
        scopeSel.value = 'small-topic';
        scopeSel.dispatchEvent(new win.Event('change', { bubbles: true }) as unknown as Event);
        expect(expandAllBtn.hidden).toBe(true);

        // Switching back to global restores expand-all
        scopeSel.value = '';
        scopeSel.dispatchEvent(new win.Event('change', { bubbles: true }) as unknown as Event);
        expect(expandAllBtn.hidden).toBe(false);
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('positions hover preview below toolbar when top placement would intersect toolbar, clamps edges, and yields to active pickers', async () => {
    const win = new Window({ url: 'https://example.com/@lin?tab=library&view=tiermaker' });
    try {
      const doc = win.document;
      doc.body.innerHTML = `
        <header class="site-header"></header>
        <section class="tm-workbench" data-library-view-panel="tiermaker" data-is-owner="true">
          <div class="section-title-row tm-toolbar" data-tm-toolbar>
            <div class="tp-custom-select tp-custom-select-tm"><button class="tp-select-trigger">Global Rankings</button></div>
          </div>
          <div class="tm-board">
            <div class="tm-row" data-tier="5" data-tier-dropzone="5">
              <div class="tm-label"><span class="tm-tier-name">S</span></div>
              <div class="tm-track">
                <article class="poster-card" data-work-id="top-left">
                  <h3 class="poster-title">纸城漫游</h3>
                  <p class="poster-hover-quote">第二遍才留意到开头和结尾的呼应。</p>
                </article>
              </div>
            </div>
            <div class="tm-row" data-tier="2" data-tier-dropzone="2">
              <div class="tm-label"><span class="tm-tier-name">C</span></div>
              <div class="tm-track">
                <article class="poster-card" data-work-id="mid-card">
                  <h3 class="poster-title">森林纪事</h3>
                  <p class="poster-hover-quote">中段节奏非常克制。</p>
                </article>
                <article class="poster-card" data-work-id="right-edge">
                  <h3 class="poster-title">星河现场</h3>
                  <p class="poster-hover-quote">右侧边缘安全夹紧测试。</p>
                </article>
              </div>
            </div>
          </div>
        </section>
        <div class="tp-tm-quick-popover" data-tm-quick-popover hidden></div>
      `;

      const rectOf = (left: number, top: number, width: number, height: number) => ({
        left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}),
      });

      const header = doc.querySelector('.site-header')!;
      header.getBoundingClientRect = () => rectOf(0, 0, 1440, 62) as DOMRect;
      const toolbar = doc.querySelector('[data-tm-toolbar]')!;
      toolbar.getBoundingClientRect = () => rectOf(24, 62, 1272, 52) as DOMRect;
      const topLeftCard = doc.querySelector('[data-work-id="top-left"]')!;
      topLeftCard.getBoundingClientRect = () => rectOf(120, 140, 70, 104) as DOMRect;
      const midCard = doc.querySelector('[data-work-id="mid-card"]')!;
      midCard.getBoundingClientRect = () => rectOf(420, 480, 70, 104) as DOMRect;
      const rightEdgeCard = doc.querySelector('[data-work-id="right-edge"]')!;
      rightEdgeCard.getBoundingClientRect = () => rectOf(1360, 480, 70, 104) as DOMRect;

      // Provide a non-happyDOM window facade so hover positioning runs live logic
      const fakeWindow = {
        innerWidth: 1440,
        innerHeight: 1200,
        addEventListener: win.addEventListener.bind(win),
      };
      const config = {
        currentUserHandle: 'lin',
        countSuffix: 'items',
        tierNames: { '5': 'S', '4': 'A', '3': 'B', '2': 'C', '1': 'D', ready: 'Saved' },
        i18nStrings: {
          savedList: 'Saved',
          saveFailed: 'Save failed',
          rowExpandLabel: 'Expand',
          rowCollapseLabel: 'Collapse',
          expandAllLabel: 'Expand all rows',
          collapseAllLabel: 'Collapse to 1 row',
        },
      } as unknown as Parameters<typeof renderTiermakerBoard>[0];

      const parts = renderTiermakerBoard(config);
      const hoverStart = parts.after!.indexOf('let tmHoverCard = null;');
      const hoverEnd = parts.after!.indexOf('let tmToastTimer = null;');
      const hoverScript = 'let draggedCard = null;\n' + parts.after!.slice(hoverStart, hoverEnd) + '\nreturn { showTmHoverCard, hideTmHoverCard };';
      const hoverApi = new Function('window', 'document', hoverScript)(fakeWindow, doc);

      // Stub measured dimensions on created hover card
      hoverApi.showTmHoverCard(topLeftCard);
      const hoverCard = doc.querySelector('[data-tm-hover-card]') as unknown as HappyElement;
      expect(hoverCard).not.toBeNull();
      hoverCard.getBoundingClientRect = () => rectOf(0, 0, 240, 96) as DOMRect;

      // 1. Top-row poster opens cleanly to the right (+12px) and clamps top below toolbar (bottom=114, safeTop=122)
      hoverApi.showTmHoverCard(topLeftCard);
      expect(hoverCard.hidden).toBe(false);
      expect(hoverCard.id).toBe('tp-tier-hover-card');
      expect(hoverCard.getAttribute('data-placement')).toBe('right');
      expect(Number.parseFloat(hoverCard.style.left)).toBe(120 + 70 + 12);
      expect(Number.parseFloat(hoverCard.style.top)).toBeGreaterThanOrEqual(114 + 8);

      // 2. Lower-row poster places to the right aligned with poster top
      hoverApi.showTmHoverCard(midCard);
      expect(hoverCard.hidden).toBe(false);
      expect(hoverCard.getAttribute('data-placement')).toBe('right');
      expect(Number.parseFloat(hoverCard.style.left)).toBe(420 + 70 + 12);
      expect(Number.parseFloat(hoverCard.style.top)).toBe(480);

      // 3. Right-edge poster auto-flips to the left (-12px) so it never clips off-screen
      hoverApi.showTmHoverCard(rightEdgeCard);
      expect(hoverCard.getAttribute('data-placement')).toBe('left');
      expect(Number.parseFloat(hoverCard.style.left)).toBe(1360 - 240 - 12);
      expect(Number.parseFloat(hoverCard.style.left) + 240).toBeLessThanOrEqual(1440 - 14);

      // 4. Open scope picker prevents hover preview from obscuring it
      const customSelect = doc.querySelector('.tp-custom-select')!;
      customSelect.classList.add('is-open');
      hoverApi.showTmHoverCard(midCard);
      expect(hoverCard.hidden).toBe(true);

      // Closing scope picker restores hover resonance immediately
      customSelect.classList.remove('is-open');
      hoverApi.showTmHoverCard(midCard);
      expect(hoverCard.hidden).toBe(false);

      // 5. CSS layering contracts: toolbar sticky at 62px z-60, pool clears toolbar at 126px, hover card z-55
      expect(GLOBAL_STUDY_CSS).toContain('.tm-workbench > .section-title-row.tm-toolbar');
      expect(GLOBAL_STUDY_CSS).toContain('top: 62px;');
      expect(GLOBAL_STUDY_CSS).toContain('z-index: 60;');
      expect(GLOBAL_STUDY_CSS).toContain('top: 126px; z-index: 15;');
      expect(GLOBAL_STUDY_CSS).toContain('body > .tp-tm-hover-card[data-tm-hover-card]');
      expect(GLOBAL_STUDY_CSS).toContain('z-index: 55;');
    } finally {
      await win.happyDOM.close();
    }
  });
});
