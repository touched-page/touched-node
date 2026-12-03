import { describe, expect, it } from 'vitest';
import { Window, type HTMLElement as HappyElement, type HTMLInputElement as HappyInput } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp } from '../src/index.js';
import { SIDEBAR_MESSAGES } from '../src/locales/sidebar.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/sidebar-redesign-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/@lin?tab=library') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('PC Library & Posts Sidebar Family Redesign + Compact Pill Filter Popover', () => {
  it('renders clean Library sidebar header (作品库, 排榜, +), removes scope dropdown & top inbox, and moves Archive to bottom footer switching to Inbox panel', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const res = await app.request('/@lin?tab=library');
      expect(res.status).toBe(200);
      const html = await res.text();
      const { doc, close } = parseDoc(html);
      try {
        const sidebar = doc.querySelector('.pn-sidebar:not(.tp-blog-time-rail)');
        expect(sidebar).not.toBeNull();
        // No redundant category dropdown or top-row inbox button
        expect(sidebar?.querySelector('[data-pn-cat-filter]')).toBeNull();
        expect(sidebar?.querySelector('.pn-sidebar-toprow [data-library-view-btn="inbox"]')).toBeNull();

        // Borderless title + tabular count + Rank + Add Work in top row
        expect(sidebar?.querySelector('.pn-sidebar-toprow .pn-sidebar-title')?.textContent?.trim()).toBe('作品库');
        const totalNum = Number(sidebar?.querySelector('[data-pn-sidebar-total]')?.textContent?.trim() || '0');
        expect(totalNum).toBeGreaterThan(0);
        const rankBtn = sidebar?.querySelector('.pn-sidebar-toprow [data-library-view-btn="tiermaker"]');
        expect(rankBtn).not.toBeNull();
        expect(rankBtn?.textContent?.trim()).toBe('排榜');
        const pcAddLink = sidebar?.querySelector('.pn-sidebar-toprow [data-add-work-link]');
        expect(pcAddLink).not.toBeNull();
        expect(pcAddLink?.getAttribute('href')).toBe('/works/search?from=library');

        // Lightweight underline grouping tabs (3 tabs: rating, topic, time)
        const groupTabs = Array.from(sidebar?.querySelectorAll('[data-pn-group-mode]') ?? []);
        expect(groupTabs.map(t => t.getAttribute('data-pn-group-mode'))).toEqual(['list', 'topic', 'time']);
        expect(groupTabs[0].getAttribute('aria-selected')).toBe('true');
        (groupTabs[1] as unknown as HappyElement).click();
        expect(groupTabs[1].getAttribute('aria-selected')).toBe('true');
        expect(groupTabs[0].getAttribute('aria-selected')).toBe('false');

        // Bottom owner-only Archive footer switches into full dedicated Inbox panel and returns cleanly
        const footerArchiveBtn = sidebar?.querySelector('.pn-sidebar-footer [data-library-view-btn="inbox"]') as unknown as HappyElement | null;
        expect(footerArchiveBtn).not.toBeNull();
        expect(footerArchiveBtn?.textContent).toContain('归档');
        expect(footerArchiveBtn?.textContent).toContain('→');

        const wbPanel = doc.querySelector('[data-library-view-panel="workbench"]') as unknown as HappyElement;
        const inboxPanel = doc.querySelector('[data-library-view-panel="inbox"]') as unknown as HappyElement;
        expect(wbPanel.style.display).not.toBe('none');
        expect(inboxPanel.style.display).toBe('none');

        footerArchiveBtn!.click();
        expect(inboxPanel.style.display).toBe('');
        expect(wbPanel.style.display).toBe('none');

        const backToLibBtn = inboxPanel.querySelector('[data-library-view-btn="workbench"]') as unknown as HappyElement;
        expect(backToLibBtn).not.toBeNull();
        backToLibBtn.click();
        expect(wbPanel.style.display).toBe('');
        expect(inboxPanel.style.display).toBe('none');

        // Mobile toolbar upgraded to 1-row search + glass filter popover + Add Work link
        expect(doc.querySelector('.pn-mobile-toolbar [data-mob-lib-filter-toggle]')).not.toBeNull();
        expect(doc.getElementById('pn-mob-lib-filter-popover')).not.toBeNull();
        const mobAddLink = doc.querySelector('.pn-mobile-toolbar [data-add-work-link]');
        expect(mobAddLink).not.toBeNull();
        expect(mobAddLink?.getAttribute('href')).toBe('/works/search?from=library');
        expect(doc.getElementById('pn-add-work-dialog')).toBeNull();
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('renders compact pill-chip filter popover with color dots, live faceted counts, multi-select filtering, reset, and clean 0-theme handling', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const res = await app.request('/@lin?tab=library');
      const { win, doc, close } = parseDoc(await res.text());
      try {
        const popover = doc.getElementById('pn-filter-popover') as unknown as HappyElement;
        expect(popover).not.toBeNull();
        // Zero legacy checkboxes or 3-col checkbox table
        expect(popover.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
        expect(popover.querySelector('.pn-filter-columns')).toBeNull();
        expect(popover.querySelector('.pn-filter-popover-title')?.textContent?.trim()).toBe('筛选');

        // Rating pills have semantic color dots and live counts
        const tierPills = Array.from(popover.querySelectorAll('[data-pn-filter-tier]')) as unknown as HappyElement[];
        expect(tierPills.map(p => p.getAttribute('data-pn-filter-tier'))).toEqual(['5', '4', '3', '2', '1', 'ready']);
        for (const p of tierPills) {
          expect(p.querySelector('.pn-filter-dot')).not.toBeNull();
          expect(p.querySelector('[data-pn-pill-count]')).not.toBeNull();
          expect(p.getAttribute('aria-pressed')).toBe('false');
        }

        // Open popover via toggle button
        const toggleBtn = doc.querySelector('[data-pn-filter-toggle]') as unknown as HappyElement;
        toggleBtn.click();
        expect(popover.classList.contains('is-open')).toBe(true);
        expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');

        // Initial reset button is disabled
        const resetBtn = popover.querySelector('[data-pn-filter-reset]') as unknown as HTMLButtonElement;
        expect(resetBtn.disabled).toBe(true);

        // Toggle Tier 5 pill + Game category pill (multi-dimension AND)
        const tier5Pill = popover.querySelector('[data-pn-filter-tier="5"]') as unknown as HappyElement;
        const gamePill = popover.querySelector('[data-pn-filter-cat="game"]') as unknown as HappyElement;
        tier5Pill.click();
        expect(tier5Pill.getAttribute('aria-pressed')).toBe('true');
        expect(doc.querySelector('[data-pn-filter-count]')?.textContent).toBe('1');
        expect(resetBtn.disabled).toBe(false);

        gamePill.click();
        expect(gamePill.getAttribute('aria-pressed')).toBe('true');
        expect(doc.querySelector('[data-pn-filter-count]')?.textContent).toBe('2');
        expect(popover.querySelector('[data-pn-filter-summary]')?.textContent).toContain('已选 2 项');

        const listItems = Array.from(doc.querySelectorAll('[data-pn-groups-panel="list"] .pn-list-item')) as unknown as HappyElement[];
        const visibleAfterAnd = listItems.filter(el => el.style.display !== 'none');
        expect(visibleAfterAnd.length).toBeGreaterThan(0);
        for (const el of visibleAfterAnd) {
          expect(el.getAttribute('data-pn-tier')).toBe('5');
          expect(el.getAttribute('data-pn-category')).toBe('game');
        }

        // Multi-select OR within rating dimension (add Tier 4)
        const tier4Pill = popover.querySelector('[data-pn-filter-tier="4"]') as unknown as HappyElement;
        tier4Pill.click();
        expect(doc.querySelector('[data-pn-filter-count]')?.textContent).toBe('3');

        // Tag search input filters visible tag pills while keeping matching ones
        const tagInput = popover.querySelector('[data-pn-filter-tag-input]') as unknown as HappyInput | null;
        if (tagInput) {
          tagInput.value = '非存在标签xyz';
          tagInput.dispatchEvent(new win.Event('input', { bubbles: true }));
          const visibleTagPills = Array.from(popover.querySelectorAll('[data-pn-filter-tag]')).filter(p => !p.hasAttribute('hidden'));
          expect(visibleTagPills).toHaveLength(0);
        }

        // Reset clears all pills, badge, and restores all works
        resetBtn.click();
        expect(tier5Pill.getAttribute('aria-pressed')).toBe('false');
        expect(tier4Pill.getAttribute('aria-pressed')).toBe('false');
        expect(gamePill.getAttribute('aria-pressed')).toBe('false');
        expect(resetBtn.disabled).toBe(true);
        expect(doc.querySelector('[data-pn-filter-count]')?.hasAttribute('hidden')).toBe(true);
        expect(listItems.every(el => el.style.display !== 'none')).toBe(true);

        // Escape closes popover
        win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(popover.classList.contains('is-open')).toBe(false);
        expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
      } finally {
        await close();
      }

      // Verify 0-custom-theme handling: Owner sees quiet single footer line, Visitor sees nothing
      app.store.state.studiesByHandle.lin.topics = [];
      const ownerNoTopicsHtml = await (await app.request('/@lin?tab=library')).text();
      const { doc: ownerDoc, close: closeOwner } = parseDoc(ownerNoTopicsHtml);
      try {
        const pop = ownerDoc.getElementById('pn-filter-popover')!;
        expect(pop.querySelector('[data-pn-filter-topic]')).toBeNull();
        const emptyRow = pop.querySelector('.pn-filter-empty-themes-row');
        expect(emptyRow).not.toBeNull();
        expect(emptyRow?.textContent).toContain('还没有主题清单');
        expect(emptyRow?.querySelector('a[href="/@lin/topics/new"]')).not.toBeNull();
      } finally {
        await closeOwner();
      }
    } finally {
      cleanup();
    }

    // Visitor with 0 topics on host sees neither empty themes footer nor owner archive/add buttons
    const { app: visitorApp, cleanup: cleanupVisitor } = createIsolatedApp('haruka');
    try {
      visitorApp.store.state.studiesByHandle.lin.topics = [];
      const visitorHtml = await (await visitorApp.request('/@lin?tab=library')).text();
      const { doc: vDoc, close: closeV } = parseDoc(visitorHtml);
      try {
        expect(vDoc.querySelector('#pn-filter-popover .pn-filter-empty-themes-row')).toBeNull();
        expect(vDoc.querySelector('.pn-sidebar-footer')).toBeNull();
        expect(vDoc.querySelector('.pn-sidebar-toprow [data-add-work-link]')).toBeNull();
        expect(vDoc.querySelector('.pn-mobile-toolbar [data-add-work-link]')).toBeNull();
        expect(vDoc.getElementById('pn-add-work-dialog')).toBeNull();
        expect(vDoc.querySelector('.pn-sidebar-toprow [data-library-view-btn="tiermaker"]')).not.toBeNull();
        expect(vDoc.querySelector('.pn-visitor-resonance-bar')).toBeNull();
        expect(vDoc.querySelector('#pn-filter-popover [data-pn-filter-resonance-sec]')).not.toBeNull();
        expect(vDoc.querySelector('#pn-filter-popover [data-pn-filter-resonance="shared"]')).not.toBeNull();
        expect(vDoc.querySelector('#pn-filter-popover [data-pn-filter-resonance="unseen"]')).not.toBeNull();
      } finally {
        await closeV();
      }
    } finally {
      cleanupVisitor();
    }
  });

  it('unifies PC Posts sidebar with family header, ghost RSS + collapse toggle, 2 underline tabs (no 按页面), and preserves mobile time select & pagination', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const res = await app.request('/@lin?tab=blog');
      expect(res.status).toBe(200);
      const html = await res.text();
      const { doc, close } = parseDoc(html, 'http://localhost/@lin?tab=blog');
      try {
        const wb = doc.querySelector('[data-blog-workbench]') as unknown as HappyElement;
        const rail = wb.querySelector('.tp-blog-time-rail') as unknown as HappyElement;
        expect(rail).not.toBeNull();

        // Family header: borderless title + tabular count + 2 ghost buttons (RSS + collapse), zero time dropdown or /studio link
        expect(rail.querySelector('[data-blog-time-select]')).toBeNull();
        expect(rail.querySelector('a[href="/studio"]')).toBeNull();
        expect(rail.querySelector('.pn-sidebar-title')?.textContent?.trim()).toBe('随笔');
        expect(Number(rail.querySelector('[data-blog-sidebar-count]')?.textContent?.trim())).toBeGreaterThan(0);
        expect(rail.querySelector('.pn-sidebar-actions a.pn-sidebar-ghost-btn[href="/@lin/rss.xml"]')).not.toBeNull();
        const collapseBtn = rail.querySelector('.pn-sidebar-actions button.pn-sidebar-ghost-btn[data-blog-sidebar-toggle]') as unknown as HappyElement;
        expect(collapseBtn).not.toBeNull();
        expect(collapseBtn.getAttribute('aria-expanded')).toBe('true');

        // Collapse / Expand toggle works
        collapseBtn.click();
        expect(wb.classList.contains('is-sidebar-collapsed')).toBe(true);
        const expandBtn = wb.querySelector('.tp-blog-expand-rail-btn[data-blog-sidebar-toggle]') as unknown as HappyElement;
        expect(expandBtn).not.toBeNull();
        expect(expandBtn.getAttribute('aria-expanded')).toBe('false');
        expandBtn.click();
        expect(wb.classList.contains('is-sidebar-collapsed')).toBe(false);

        // Strictly 2 underline tabs: 按时间 & 按作品 (zero 按页面)
        const blogTabs = Array.from(rail.querySelectorAll('[data-blog-group-mode]')) as unknown as HappyElement[];
        expect(blogTabs.map(b => b.getAttribute('data-blog-group-mode'))).toEqual(['time', 'work']);
        expect(blogTabs.map(b => b.textContent?.trim())).toEqual(['按时间', '按作品']);
        expect(rail.querySelector('[data-blog-groups-panel="page"]')).toBeNull();

        blogTabs[1].click();
        expect(blogTabs[1].getAttribute('aria-selected')).toBe('true');
        expect((rail.querySelector('[data-blog-groups-panel="work"]') as unknown as HappyElement).style.display).toBe('');
        expect((rail.querySelector('[data-blog-groups-panel="time"]') as unknown as HappyElement).style.display).toBe('none');

        // Clicking an active month filter twice toggles back to 'all'
        blogTabs[0].click();
        const monthBtn = rail.querySelector('.tp-blog-time-month[data-blog-time-filter]') as unknown as HappyElement;
        expect(monthBtn).not.toBeNull();
        monthBtn.click();
        expect(wb.getAttribute('data-blog-active-time')).toBe(monthBtn.getAttribute('data-blog-time-filter'));
        monthBtn.click();
        expect(wb.getAttribute('data-blog-active-time')).toBe('all');

        // Mobile Posts 1-row toolbar + glass filter popover, PC filter popover, and right-hand pagination preserved
        expect(wb.querySelector('.tp-blog-mobile-bar [data-blog-mob-filter-toggle]')).not.toBeNull();
        expect(wb.querySelector('[data-blog-pc-filter-toggle]')).not.toBeNull();
        expect(wb.querySelector('[data-blog-pagination]')).not.toBeNull();
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('localizes sidebar family labels cleanly across all 5 locales with zero emojis or 书房', async () => {
    const expectedTitles: Record<'zh-CN' | 'zh-TW' | 'ja' | 'ko' | 'en', string> = {
      'zh-CN': '作品库',
      'zh-TW': '作品庫',
      ja: 'ライブラリ',
      ko: '라이브러리',
      en: 'Library',
    };
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
        const res = await app.request(`/@lin?tab=library&hl=${locale}`);
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain(`>${expectedTitles[locale]}<`);
        expect(html).not.toContain('书房');
        expect(html).not.toContain('書房');
        for (const val of Object.values(SIDEBAR_MESSAGES[locale])) {
          expect(val).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
        }
      }
    } finally {
      cleanup();
    }
  });
});
