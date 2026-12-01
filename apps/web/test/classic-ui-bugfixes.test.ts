import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp } from '../src/index.js';
import { computeHeatmapActivity, renderCheckinCalendarHtml } from '../src/utils/heatmap.js';
import { formatEditorialDate, formatEditorialDateTime, resolveFootprintBadges, sanitizeEditorialStatus } from '../src/utils/format-editorial.js';
import { renderArticleCard, renderFootprintCard, renderHomeTimelineItem, renderPosterCard } from '../src/views/cards.view.js';
import { renderStudioResponse } from '../src/views/writer.view.js';
import { withDisplayContext } from '../src/i18n.js';
import type { DemoArticle, DemoFootprint, DemoUserState, DemoWork } from '../src/data.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/classic-ui-test-');
  const app = createWebApp({ persistFilePath: join(dir, 'state.json'), defaultUserHandle, enableDemoAuth: true });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

const sampleWork: DemoWork = {
  id: 'disco-elysium',
  primaryTitle: '极乐迪斯科 (Disco Elysium)',
  titlesI18n: { en: ['Disco Elysium'] },
  category: 'game',
  subtype: 'RPG',
  releaseYear: 2019,
  creatorText: 'ZA/UM',
  ratingAverage: '4.9',
  ratingCount: 120,
  sourceRefs: [{ namespace: 'douban', externalId: '34841067', canonicalUrl: 'https://www.douban.com/game/34841067/', label: '豆瓣' }],
  topicTags: ['叙事'],
  impressions: [],
  articles: [],
};

const secondWork: DemoWork = {
  id: '13-sentinels',
  primaryTitle: '十三机兵防卫圈 (13 Sentinels: Aegis Rim)',
  titlesI18n: { en: ['13 Sentinels: Aegis Rim'] },
  category: 'game',
  subtype: 'AVG',
  releaseYear: 2019,
  creatorText: 'Vanillaware',
  ratingAverage: '4.8',
  ratingCount: 88,
  sourceRefs: [{ namespace: 'douban', externalId: '30350504', canonicalUrl: 'https://www.douban.com/game/30350504/', label: '豆瓣' }],
  topicTags: ['群像'],
  impressions: [],
  articles: [],
};

const worksMap: Record<string, DemoWork> = {
  'disco-elysium': sampleWork,
  '13-sentinels': secondWork,
};

describe('Classic UI Preserved Functional Bug Fixes', () => {
  it('Fix 1: keeps heatmap active-day pill, expanded header badge, and lit SVG cells strictly identical', async () => {
    const activity = computeHeatmapActivity(
      ['2025-12-30', '2026-01-05', '2026-01-05', '2026-02-14'],
      {
        footprints: [{ createdAt: '2026-03-01T12:00:00Z' } as DemoFootprint],
        articles: [{ publishedAt: '2026-03-01' } as DemoArticle, { publishedAt: '2026-04-10' } as DemoArticle],
        states: [{ updatedAt: '2026-05-20T09:00:00Z' } as DemoUserState],
      },
      2026,
    );
    expect(activity.activeDays).toBe(5);

    const calHtml = withDisplayContext({ locale: 'zh-CN' }, () =>
      renderCheckinCalendarHtml(['2026-01-05', '2026-02-14'], 'lin', {
        footprints: [{ createdAt: '2026-03-01T12:00:00Z' } as DemoFootprint],
        articles: [{ publishedAt: '2026-04-10' } as DemoArticle],
        states: [{ updatedAt: '2026-05-20' } as DemoUserState],
      }),
    );
    const calWin = new Window();
    try {
      calWin.document.body.innerHTML = calHtml;
      const litRects = calWin.document.querySelectorAll('svg rect.np-day-cell.is-l1, svg rect.np-day-cell.is-l2, svg rect.np-day-cell.is-l3, svg rect.np-day-cell.is-l4');
      expect(litRects.length).toBe(5);
      expect(calWin.document.querySelector('[data-heatmap-count-badge]')?.textContent).toContain('共 5 个活跃记录日');
    } finally {
      calWin.happyDOM.close();
    }

    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const html = await (await app.request('/@lin?tab=me')).text();
      const pageWin = new Window();
      try {
        pageWin.document.body.innerHTML = html;
        const mePanel = pageWin.document.querySelector('[data-np-tab-panel="me"]')!;
        const badgeNum = Number((mePanel.querySelector('[data-checkin-badge]')?.textContent || '').match(/(\d+)/)?.[1]);
        const calBadgeNum = Number((mePanel.querySelector('[data-heatmap-count-badge]')?.textContent || '').match(/(\d+)/)?.[1]);
        const litInSvg = mePanel.querySelectorAll('.np-calendar-card svg rect.np-day-cell.is-l1, .np-calendar-card svg rect.np-day-cell.is-l2, .np-calendar-card svg rect.np-day-cell.is-l3, .np-calendar-card svg rect.np-day-cell.is-l4').length;
        expect(badgeNum).toBeGreaterThan(0);
        expect(badgeNum).toBe(calBadgeNum);
        expect(badgeNum).toBe(litInSvg);

        const calPanel = pageWin.document.querySelector('[data-np-tab-panel="calendar"]')!;
        const panelBadgeNum = Number((calPanel.querySelector('[data-heatmap-count-badge]')?.textContent || '').match(/(\d+)/)?.[1]);
        const panelLit = calPanel.querySelectorAll('.np-calendar-card svg rect.np-day-cell.is-l1, .np-calendar-card svg rect.np-day-cell.is-l2, .np-calendar-card svg rect.np-day-cell.is-l3, .np-calendar-card svg rect.np-day-cell.is-l4').length;
        expect(panelBadgeNum).toBe(panelLit);
      } finally {
        pageWin.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('Fix 2: formats ISO UTC timestamps and strips raw internal status enums across cards, library, edit, and settings', async () => {
    expect(formatEditorialDate('2026-11-05T14:27:28.530Z')).toBe('2026-11-05');
    expect(formatEditorialDateTime('2026-11-05T14:27:28.530Z')).toBe('11-05 14:27');
    expect(formatEditorialDateTime('2026-11-07T00:00:00.000Z')).toBe('2026-11-07');

    for (const raw of ['wish', 'doing', 'done', 'on_hold', 'dropped', 'DONE', 'On_Hold']) {
      expect(sanitizeEditorialStatus(raw)).toBe('');
    }
    expect(sanitizeEditorialStatus('二周目通关')).toBe('二周目通关');
    expect(resolveFootprintBadges({ statusAtLog: 'done', ratingAtLog: 5 }, '此生难忘', '收藏')).toEqual({
      statusText: '',
      showFallback: false,
    });
    expect(resolveFootprintBadges({ statusAtLog: 'on_hold' }, undefined, '收藏')).toEqual({
      statusText: '',
      showFallback: true,
    });

    const fp: DemoFootprint = {
      id: 'fp-date-check',
      workId: 'disco-elysium',
      workTitle: '极乐迪斯科',
      userHandle: 'lin',
      userName: '林深',
      content: '雨夜里的一段漫长对话。',
      statusAtLog: 'done',
      partProgressText: '',
      ratingAtLog: 5,
      language: 'zh',
      visibility: 'public',
      allowComments: true,
      createdAt: '2026-11-05T14:27:28.530Z',
      sourceRef: { namespace: 'douban', externalId: '34841067', canonicalUrl: 'https://www.douban.com/game/34841067/', label: '豆瓣' },
      comments: [],
    };
    const fpHtml = withDisplayContext({ locale: 'zh-CN' }, () => renderFootprintCard(fp, worksMap));
    expect(fpHtml).toContain('2026-11-05');
    expect(fpHtml).not.toContain('T14:27:28');
    expect(fpHtml).not.toContain('>done<');

    const tlHtml = withDisplayContext({ locale: 'zh-CN' }, () => renderHomeTimelineItem({ ...fp, ratingAtLog: undefined, statusAtLog: 'on_hold' }, worksMap));
    expect(tlHtml).toContain('2026-11-05');
    expect(tlHtml).not.toContain('T14:27:28');
    expect(tlHtml).not.toContain('on_hold');

    const posterHtml = withDisplayContext({ locale: 'zh-CN' }, () =>
      renderPosterCard(
        {
          id: 'st-1',
          workId: 'disco-elysium',
          workTitle: '极乐迪斯科',
          category: 'game',
          systemList: '5',
          rating: 5,
          status: 'done',
          statusText: 'done',
          partContext: '',
          summaryNote: '念念不忘',
          reconsumeCount: 0,
          workUrl: 'https://www.douban.com/game/34841067/',
          discussUrl: '/works/disco-elysium',
          updatedAt: '2026-11-07T00:00:00.000Z',
        },
        worksMap,
      ),
    );
    expect(posterHtml).toContain('<div class="poster-sub"></div>');
    expect(posterHtml).not.toContain('>done<');

    const articleHtml = withDisplayContext({ locale: 'zh-CN' }, () =>
      renderArticleCard(
        {
          id: 'art-1',
          workId: 'disco-elysium',
          workTitle: '极乐迪斯科',
          userHandle: 'lin',
          userName: '林深',
          title: '瑞瓦肖的雨声',
          summary: '一段长文摘要。',
          contentMarkdown: '正文内容',
          displayMode: 'summary',
          language: 'zh',
          linkSource: 'manual',
          visibility: 'public',
          allowComments: true,
          publishedAt: '2026-11-07T00:00:00.000Z',
          comments: [],
        },
        worksMap,
      ),
    );
    expect(articleHtml).toContain('2026-11-07');
    expect(articleHtml).not.toContain('T00:00:00');
  });

  it('Fix 3: passes ?workId on Work Detail </> embed link and does not inject Disco Elysium default note for explicit works', async () => {
    const explicit = renderStudioResponse({
      works: worksMap,
      params: { workId: '13-sentinels' },
      siteOrigin: 'https://touched.page',
      display: { locale: 'zh-CN' },
    });
    expect(explicit.cardProps.workTitle).toContain('十三机兵防卫圈');
    expect(explicit.cardProps.note).toBe('');

    const fallbackSample = renderStudioResponse({
      works: worksMap,
      params: {},
      siteOrigin: 'https://touched.page',
      display: { locale: 'zh-CN' },
    });
    expect(fallbackSample.cardProps.note).toContain('一部对话和世界观都很扎实的侦探 RPG');

    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const workHtml = await (await app.request('/works/13-sentinels')).text();
      expect(workHtml).toContain('href="/studio?workId=13-sentinels');
      const studioHtml = await (await app.request('/studio?workId=13-sentinels')).text();
      expect(studioHtml).not.toContain('一部对话和世界观都很扎实的侦探 RPG');
    } finally {
      cleanup();
    }
  });

  it('Fix 4: exposes mobile blog keyword search input in mobile stream and syncs filtering with desktop', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const blogHtml = await (await app.request('/@lin?tab=blog&q=zzzz-no-match-999')).text();
      const win = new Window({ url: 'http://localhost/@lin?tab=blog&q=zzzz-no-match-999' });
      try {
        win.document.body.innerHTML = blogHtml;
        const wb = win.document.querySelector('[data-blog-workbench]')!;
        const mobInput = wb.querySelector('.tp-blog-mobile-stream .tp-blog-mobile-search input[data-blog-search]') as HTMLInputElement | null;
        const mobClear = wb.querySelector('.tp-blog-mobile-stream [data-blog-search-clear]');
        expect(mobInput).not.toBeNull();
        expect(mobInput?.value).toBe('zzzz-no-match-999');
        expect(mobClear).not.toBeNull();
        expect(wb.querySelector('[data-blog-empty]')?.hasAttribute('hidden')).toBe(false);
      } finally {
        win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('Fix 5: removes Work Detail language filter pills while keeping clickable sort bar and 5-tier filter links preserving active sort', async () => {
    const { app, cleanup } = createIsolatedApp(null);
    try {
      const workHtml = await (await app.request('/works/disco-elysium?sort=popular&tier=5')).text();
      const win = new Window();
      try {
        win.document.body.innerHTML = workHtml;
        expect(win.document.querySelector('[data-work-lang-filter]')).toBeNull();

        const sortBar = win.document.querySelector('[data-work-sort-bar]');
        expect(sortBar).not.toBeNull();
        expect(sortBar?.closest('.sr-only')).toBeNull();
        const sortLinks = Array.from(sortBar?.querySelectorAll('a.pill') ?? []);
        expect(sortLinks).toHaveLength(3);
        const activeSort = sortLinks.find((a) => a.getAttribute('aria-current') === 'true');
        expect(activeSort?.getAttribute('data-work-sort')).toBe('top');
        expect(activeSort?.getAttribute('href')).toContain('sort=top');

        const tierNav = win.document.querySelector('[data-work-tier-filter]');
        expect(tierNav).not.toBeNull();
        expect(tierNav?.closest('.sr-only')).toBeNull();
        const links = Array.from(tierNav?.querySelectorAll('a.pill') ?? []);
        expect(links).toHaveLength(6);
        expect(links.every((a) => (a.getAttribute('href') || '').includes('sort=top'))).toBe(true);
        const activeLink = links.find((a) => a.getAttribute('aria-current') === 'true');
        expect(activeLink?.getAttribute('data-work-tier-pill')).toBe('5');
        expect(activeLink?.getAttribute('href')).toContain('tier=5');
      } finally {
        win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });
});
