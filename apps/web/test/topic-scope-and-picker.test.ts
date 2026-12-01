import { describe, expect, it, vi } from 'vitest';
import {
  Window,
  type HTMLElement as HappyElement,
  type HTMLSelectElement as HappySelect,
} from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp } from '../src/index.js';

function createScopedApp(viewerHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/topic-scope-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: viewerHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  const study = app.store.studyFor('lin');
  // Ensure deterministic 4 works with distinct global ratings & notes
  const baseStates = study.states.slice(0, 4);
  const [w0, w1, w2, w3] = baseStates;
  w0.systemList = '5';
  w0.rating = 5;
  w0.summaryNote = '全局评价-作品0';
  w1.systemList = '4';
  w1.rating = 4;
  w1.summaryNote = '全局评价-作品1';
  w2.systemList = '5';
  w2.rating = 5;
  w2.summaryNote = '全局评价-作品2';
  w3.systemList = '3';
  w3.rating = 3;
  w3.summaryNote = '全局评价-作品3';
  study.states = [w0, w1, w2, w3];
  study.topics = [
    {
      id: 'topic-wang',
      title: '王不见王',
      description: '强强对决主题',
      tierLabels: { '5': '真王', '4': '准王', '3': '候补', '2': '路人', '1': '退位' },
      items: [
        // Deliberately differs from global ratings and tests unscored + empty contextNote fallback
        {
          workId: w0.workId,
          workTitle: w0.workTitle,
          category: w0.category,
          globalRating: 5,
          topicScore: 3,
          contextNote: '在王不见王里排到候补位',
        },
        {
          workId: w1.workId,
          workTitle: w1.workTitle,
          category: w1.category,
          globalRating: 4,
          topicScore: 5,
          contextNote: '王不见王里的绝对真王',
        },
        {
          workId: w2.workId,
          workTitle: w2.workTitle,
          category: w2.category,
          globalRating: 5,
          topicScore: 0,
          contextNote: '',
        },
      ],
    },
    {
      id: 'topic-rain',
      title: '适合雨天的作品',
      description: '雨天清单',
      items: [
        {
          workId: w0.workId,
          workTitle: w0.workTitle,
          category: w0.category,
          globalRating: 5,
          topicScore: 5,
          contextNote: '雨夜首选',
        },
        {
          workId: w1.workId,
          workTitle: w1.workTitle,
          category: w1.category,
          globalRating: 4,
          topicScore: 4,
          contextNote: '适合听雨',
        },
        {
          workId: w3.workId,
          workTitle: w3.workTitle,
          category: w3.category,
          globalRating: 3,
          topicScore: 4,
          contextNote: '非王不见王交集外作品',
        },
      ],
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

describe('Topic Single-Select Rating Scope Unification & TierMaker Picker Portal Fix', () => {
  it('enforces Filter Popover order (主题清单 -> 评价 -> 类型), single-select topic toggle, dynamic topicScore 评价 pills/tree, no extra scope pill bar, and 按主题 intersections', async () => {
    const { app, workIds, cleanup } = createScopedApp('lin');
    const [w0Id, w1Id, w2Id, w3Id] = workIds;
    try {
      const res = await app.request('/@lin?tab=library');
      expect(res.status).toBe(200);
      const { doc, close } = parseDoc(await res.text());
      try {
        const sidebar = doc.querySelector('.pn-sidebar:not(.tp-blog-time-rail)') as unknown as HappyElement;
        const popover = doc.getElementById('pn-filter-popover') as unknown as HappyElement;

        // 1. All 3 PC sidebar tabs kept (按评价 / 按主题 / 按时间)
        const tabs = Array.from(sidebar.querySelectorAll('[data-pn-group-mode]')).map(el =>
          el.getAttribute('data-pn-group-mode'),
        );
        expect(tabs).toEqual(['list', 'topic', 'time']);

        // 2. Filter Popover section order: 主题清单 -> 评价 -> 类型; no redundant 全部作品 pill
        const secOrder = Array.from(popover.querySelectorAll('.pn-filter-body > .pn-filter-section')).map(el =>
          el.querySelector('.pn-filter-sec-label')?.textContent?.trim(),
        );
        expect(secOrder.slice(0, 3)).toEqual(['主题清单', '评价', '类型']);
        const topicPills = Array.from(popover.querySelectorAll('[data-pn-filter-topic]')) as unknown as HappyElement[];
        expect(topicPills.map(p => p.getAttribute('data-pn-filter-topic'))).toEqual(['topic-wang', 'topic-rain']);
        expect(topicPills.some(p => (p.textContent || '').includes('全部作品'))).toBe(false);

        // No redundant active-scope chip bar under the search row; filter trigger + count badge indicates active scope
        expect(sidebar.querySelector('[data-pn-active-scope-bar]')).toBeNull();
        const filterToggle = sidebar.querySelector('[data-pn-filter-toggle]') as unknown as HappyElement;
        const filterCount = sidebar.querySelector('[data-pn-filter-count]') as unknown as HappyElement;
        expect(filterCount.hidden).toBe(true);

        // 3. Click 王不见王 -> single-select, dynamic 评价 pill labels & topicScore counts, dynamic 按评价 tree
        const wangPill = popover.querySelector('[data-pn-filter-topic="topic-wang"]') as unknown as HappyElement;
        const rainPill = popover.querySelector('[data-pn-filter-topic="topic-rain"]') as unknown as HappyElement;
        wangPill.click();
        expect(wangPill.getAttribute('aria-pressed')).toBe('true');
        expect(rainPill.getAttribute('aria-pressed')).toBe('false');
        expect(filterToggle.classList.contains('is-active')).toBe(true);
        expect(filterCount.hidden).toBe(false);
        expect(filterCount.textContent?.trim()).toBe('1');

        const tierPills = Array.from(popover.querySelectorAll('[data-pn-filter-tier]')) as unknown as HappyElement[];
        expect(tierPills.map(p => p.querySelector('[data-pn-pill-label]')?.textContent?.trim())).toEqual([
          '真王',
          '准王',
          '候补',
          '路人',
          '退位',
          '未评价',
        ]);
        expect(tierPills.map(p => p.querySelector('[data-pn-pill-count]')?.textContent?.trim())).toEqual([
          '1',
          '0',
          '1',
          '0',
          '0',
          '1',
        ]);

        // Left 按评价 tree dynamically re-groups by topicScore with custom tier labels and hides non-member w3
        const listPanel = sidebar.querySelector('[data-pn-groups-panel="list"]') as unknown as HappyElement;
        const t5Wrap = listPanel.querySelector('[data-pn-tier-group="5"]') as unknown as HappyElement;
        const t3Wrap = listPanel.querySelector('[data-pn-tier-group="3"]') as unknown as HappyElement;
        const tReadyWrap = listPanel.querySelector('[data-pn-tier-group="ready"]') as unknown as HappyElement;
        const t4Wrap = listPanel.querySelector('[data-pn-tier-group="4"]') as unknown as HappyElement;

        expect(t5Wrap.querySelector('.pn-group-name')?.textContent?.trim()).toBe('真王');
        expect(Array.from(t5Wrap.querySelectorAll('.pn-list-item')).map(i => i.getAttribute('data-pn-work-select'))).toEqual([w1Id]);
        expect(t3Wrap.querySelector('.pn-group-name')?.textContent?.trim()).toBe('候补');
        expect(Array.from(t3Wrap.querySelectorAll('.pn-list-item')).map(i => i.getAttribute('data-pn-work-select'))).toEqual([w0Id]);
        expect(tReadyWrap.querySelector('.pn-group-name')?.textContent?.trim()).toBe('未评价');
        expect(Array.from(tReadyWrap.querySelectorAll('.pn-list-item')).map(i => i.getAttribute('data-pn-work-select'))).toEqual([w2Id]);
        expect(t4Wrap.style.display).toBe('none');
        const visibleListWorks = Array.from(listPanel.querySelectorAll('.pn-list-item'))
          .filter(i => (i as unknown as HappyElement).style.display !== 'none')
          .map(i => i.getAttribute('data-pn-work-select'));
        expect(visibleListWorks).toEqual([w1Id, w0Id, w2Id]);
        expect(visibleListWorks).not.toContain(w3Id);

        // Clicking 真王 (5) filters strictly by topicScore === 5 (only w1)
        const tier5Pill = popover.querySelector('[data-pn-filter-tier="5"]') as unknown as HappyElement;
        tier5Pill.click();
        const visibleTier5 = Array.from(listPanel.querySelectorAll('.pn-list-item'))
          .filter(i => (i as unknown as HappyElement).style.display !== 'none')
          .map(i => i.getAttribute('data-pn-work-select'));
        expect(visibleTier5).toEqual([w1Id]);
        // Unpress tier 5 before checking 按主题 intersection
        tier5Pill.click();

        // 4. 按主题 tab shows exact intersection (王不见王 ∩ 适合雨天的作品 = [w0, w1])
        const topicTabBtn = sidebar.querySelector('[data-pn-group-mode="topic"]') as unknown as HappyElement;
        topicTabBtn.click();
        const rainGroup = sidebar.querySelector('[data-pn-groups-panel="topic"] [data-pn-topic-group="topic-rain"]') as unknown as HappyElement;
        expect(rainGroup.querySelector('[data-pn-group-count]')?.textContent?.trim()).toBe('(2/3)');
        const rainVisible = Array.from(rainGroup.querySelectorAll('.pn-list-item'))
          .filter(i => (i as unknown as HappyElement).style.display !== 'none')
          .map(i => i.getAttribute('data-pn-work-select'));
        expect(rainVisible.sort()).toEqual([w0Id, w1Id].sort());

        // 5. Single-select switch: clicking 适合雨天的作品 replaces 王不见王 (does NOT multi-select)
        rainPill.click();
        expect(rainPill.getAttribute('aria-pressed')).toBe('true');
        expect(wangPill.getAttribute('aria-pressed')).toBe('false');
        expect(filterCount.textContent?.trim()).toBe('1');

        // 6. Re-clicking the active topic pill restores Global labels, Global counts, badge hidden, and all 4 works
        rainPill.click();
        expect(rainPill.getAttribute('aria-pressed')).toBe('false');
        expect(filterCount.hidden).toBe(true);
        expect(tierPills.map(p => p.querySelector('[data-pn-pill-label]')?.textContent?.trim())).toEqual([
          '夯',
          '顶级',
          '人上人',
          'NPC',
          '拉完了',
          '未评价',
        ]);
        expect(tierPills.map(p => p.querySelector('[data-pn-pill-count]')?.textContent?.trim())).toEqual([
          '2',
          '1',
          '1',
          '0',
          '0',
          '0',
        ]);
        expect(t5Wrap.querySelector('.pn-group-name')?.textContent?.trim()).toBe('夯');
        expect(Array.from(t5Wrap.querySelectorAll('.pn-list-item')).map(i => i.getAttribute('data-pn-work-select'))).toEqual([w0Id, w2Id]);
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('opens TierMaker directly on active topic scope from top [⊞ 排榜] for both Owner and read-only Visitor', async () => {
    for (const viewer of ['lin', 'haruka'] as const) {
      const { app, cleanup } = createScopedApp(viewer);
      try {
        const res = await app.request('/@lin?tab=library');
        const { doc, close } = parseDoc(await res.text());
        try {
          const rankBtn = doc.querySelector('.pn-sidebar-toprow [data-library-view-btn="tiermaker"]') as unknown as HappyElement;
          const wangPill = doc.querySelector('#pn-filter-popover [data-pn-filter-topic="topic-wang"]') as unknown as HappyElement;
          const scopeSel = doc.querySelector('[data-tm-scope-select]') as unknown as HappySelect;
          const tmPanel = doc.querySelector('[data-library-view-panel="tiermaker"]') as unknown as HappyElement;

          // Global first
          rankBtn.click();
          expect(tmPanel.style.display).not.toBe('none');
          expect(scopeSel.value).toBe('');
          expect(tmPanel.querySelector('.tm-row[data-tier="5"] .tm-tier-name')?.textContent?.trim()).toBe('夯');

          // Back to workbench, select 王不见王, click [⊞ 排榜]
          const backBtn = tmPanel.querySelector('[data-library-view-btn="workbench"]') as unknown as HappyElement;
          backBtn.click();
          wangPill.click();
          expect(rankBtn.getAttribute('href')).toContain('topic=topic-wang');
          rankBtn.click();

          expect(scopeSel.value).toBe('topic-wang');
          expect(tmPanel.querySelector('.tm-row[data-tier="5"] .tm-tier-name')?.textContent?.trim()).toBe('真王');
          expect(tmPanel.querySelector('.tm-row[data-tier="3"] .tm-tier-name')?.textContent?.trim()).toBe('候补');
          if (viewer === 'haruka') {
            expect(tmPanel.querySelector('.tm-ready-pool')).toBeNull();
            expect((tmPanel.querySelector('.tm-row[data-tier="4"]') as unknown as HappyElement).style.display).toBe('none');
            // Unscored w2 must NOT stay stranded in Tier 5 for Visitor without a ready-pool dropzone
            const visT5 = Array.from(tmPanel.querySelectorAll('.tm-row[data-tier="5"] .poster-card')).filter(
              c => (c as unknown as HappyElement).style.display !== 'none',
            );
            expect(visT5).toHaveLength(1);
          }
        } finally {
          await close();
        }
      } finally {
        cleanup();
      }
    }
  });

  it('swaps Mobile card tier badges, custom labels, contextNotes, and sort order on topic selection via glass filter popover and restores cleanly on Global', async () => {
    const { app, workIds, cleanup } = createScopedApp('lin');
    const [w0Id, w1Id, w2Id, w3Id] = workIds;
    try {
      const res = await app.request('/@lin?tab=library');
      const { doc, close } = parseDoc(await res.text());
      try {
        const mobPop = doc.getElementById('pn-mob-lib-filter-popover') as unknown as HappyElement;
        expect(mobPop).not.toBeNull();
        const getVisibleCards = () =>
          Array.from(doc.querySelectorAll('.pn-mobile-card'))
            .filter(c => (c as unknown as HappyElement).style.display !== 'none')
            .map(c => ({
              id: c.getAttribute('data-mob-card-work'),
              tier: c.querySelector('[data-mob-card-tier-label]')?.getAttribute('data-tier'),
              label: c.querySelector('[data-mob-card-tier-label]')?.textContent?.trim(),
              unratedClass: c.querySelector('[data-mob-card-tier-label]')?.classList.contains('is-topic-unrated'),
              note: c.querySelector('[data-mob-card-note]')?.textContent?.trim(),
            }));

        const initialOrder = getVisibleCards();
        expect(initialOrder.map(c => c.id)).toEqual([w0Id, w1Id, w2Id, w3Id]);
        expect(initialOrder[1]).toMatchObject({ id: w1Id, tier: '4', label: '顶级', note: '全局评价-作品1' });

        // Select 王不见王 inside Mobile Glass Filter Popover
        const wangPill = mobPop.querySelector('[data-mob-filter-topic="topic-wang"]') as unknown as HappyElement;
        wangPill.click();
        const topicCards = getVisibleCards();
        // Sorted scored 5..1 ahead of unscored: w1 (5 真王), w0 (3 候补), w2 (unscored 未评价); w3 hidden
        expect(topicCards.map(c => c.id)).toEqual([w1Id, w0Id, w2Id]);
        expect(topicCards[0]).toMatchObject({ id: w1Id, tier: '5', label: '真王', unratedClass: false, note: '王不见王里的绝对真王' });
        expect(topicCards[1]).toMatchObject({ id: w0Id, tier: '3', label: '候补', unratedClass: false, note: '在王不见王里排到候补位' });
        expect(topicCards[2]).toMatchObject({ id: w2Id, tier: 'ready', label: '未评价', unratedClass: true, note: '全局评价-作品2' });

        // Deselect 王不见王 -> restores global badges, notes, and exact original order
        wangPill.click();
        const restored = getVisibleCards();
        expect(restored.map(c => c.id)).toEqual([w0Id, w1Id, w2Id, w3Id]);
        expect(restored[0]).toMatchObject({ id: w0Id, tier: '5', label: '夯', unratedClass: false, note: '全局评价-作品0' });
        expect(restored[1]).toMatchObject({ id: w1Id, tier: '4', label: '顶级', unratedClass: false, note: '全局评价-作品1' });
        expect(restored[2]).toMatchObject({ id: w2Id, tier: '5', label: '夯', unratedClass: false, note: '全局评价-作品2' });
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('portals TierMaker quick-picker popover & toast to document.body, distinguishes 移回待排榜 icon from NPC, and closes on scroll/resize/Escape/exit', async () => {
    const { app, workIds, cleanup } = createScopedApp('lin');
    const [w0Id] = workIds;
    try {
      const res = await app.request('/@lin?tab=library&view=tiermaker');
      const { win, doc, close } = parseDoc(await res.text(), 'http://localhost/@lin?tab=library&view=tiermaker');
      try {
        const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
        win.fetch = fetchMock as unknown as typeof win.fetch;

        const pop = doc.querySelector('[data-tm-quick-popover]') as unknown as HappyElement;
        const toast = doc.querySelector('[data-tm-toast]') as unknown as HappyElement;
        expect(pop.parentElement).toBe(doc.body);
        expect(toast.parentElement).toBe(doc.body);

        // Distinct 移回待排榜 icon (SVG, not .tp-tm-quick-swatch) with separator
        const poolOpt = pop.querySelector('[data-tm-quick-tier="ready"]') as unknown as HappyElement;
        expect(poolOpt.querySelector('.tp-tm-quick-swatch')).toBeNull();
        expect(poolOpt.querySelector('.tp-tm-quick-icon svg')).not.toBeNull();
        expect(pop.querySelector('.tp-tm-quick-sep')).not.toBeNull();

        // Click poster -> opens portaled popover with fixed coordinates
        const card = doc.querySelector(`[data-library-view-panel="tiermaker"] .poster-card[data-work-id="${w0Id}"]`) as unknown as HappyElement;
        card.click();
        expect(pop.hidden).toBe(false);
        expect(pop.parentElement).toBe(doc.body);
        expect(pop.style.position).toBe('fixed');

        // Auto-close on scroll
        win.dispatchEvent(new win.Event('scroll'));
        expect(pop.hidden).toBe(true);

        // Auto-close on resize
        card.click();
        expect(pop.hidden).toBe(false);
        win.dispatchEvent(new win.Event('resize'));
        expect(pop.hidden).toBe(true);

        // Auto-close on Escape
        card.click();
        expect(pop.hidden).toBe(false);
        doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(pop.hidden).toBe(true);

        // Auto-close on exiting TierMaker
        card.click();
        expect(pop.hidden).toBe(false);
        const backBtn = doc.querySelector('[data-library-view-panel="tiermaker"] [data-library-view-btn="workbench"]') as unknown as HappyElement;
        backBtn.click();
        expect(pop.hidden).toBe(true);

        // Re-open TierMaker, move card via portaled popover, undo via portaled toast
        const rankBtn = doc.querySelector('.pn-sidebar-toprow [data-library-view-btn="tiermaker"]') as unknown as HappyElement;
        rankBtn.click();
        card.click();
        expect(pop.hidden).toBe(false);
        (pop.querySelector('[data-tm-quick-tier="4"]') as unknown as HappyElement).click();
        await new Promise(r => setTimeout(r, 15));
        expect(card.closest('[data-tier-dropzone]')?.getAttribute('data-tier-dropzone')).toBe('4');
        expect(toast.hidden).toBe(false);
        (toast.querySelector('[data-tm-undo-btn]') as unknown as HappyElement).click();
        await new Promise(r => setTimeout(r, 15));
        expect(card.closest('[data-tier-dropzone]')?.getAttribute('data-tier-dropzone')).toBe('5');
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });
});
