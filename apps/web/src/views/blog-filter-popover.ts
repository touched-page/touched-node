import { escapeHtml } from '@touched/widgets';
import type { DemoArticle, DemoWork } from '../data.js';
import { cleanWorkTitle, localizedWorkTitle, t } from '../i18n.js';
import { formatArticleDate } from './cards.view.js';

export interface BlogFilterPopoverInput {
  mode: 'pc' | 'mobile';
  articles: DemoArticle[];
  works: Record<string, DemoWork>;
  isOwner: boolean;
  activeTime: string;
  activeWork: string;
  activeVis: string;
  sortOrder: 'desc' | 'asc';
  matchedCount: number;
}

export function getArticleLinkedWorkIds(art: DemoArticle, works: Record<string, DemoWork>): string[] {
  return Array.from(
    new Set([art.workId, ...(art.workIds ?? [])].filter((id): id is string => Boolean(id && works[id]))),
  );
}

export function renderBlogFilterPopover(input: BlogFilterPopoverInput): {
  popoverHtml: string;
  initialFilterCount: number;
} {
  const { mode, articles, works, isOwner, activeTime, activeWork, activeVis, sortOrder, matchedCount } = input;
  const totalCount = articles.length;
  const isMobile = mode === 'mobile';
  const popoverId = isMobile ? 'pn-blog-mob-filter-popover' : 'pn-blog-pc-filter-popover';
  const popoverAttr = isMobile ? 'data-blog-mob-filter-popover' : 'data-blog-pc-filter-popover';
  const summaryAttr = isMobile ? 'data-blog-mob-filter-summary' : 'data-blog-pc-filter-summary';

  const ymCounts = new Map<string, number>();
  const workCounts = new Map<string, { id: string; title: string; count: number }>();
  let unlinkedCount = 0;
  let publicCount = 0;
  let privateCount = 0;

  for (const art of articles) {
    const ym = (formatArticleDate(art.publishedAt) || '2026-01-01').slice(0, 7);
    ymCounts.set(ym, (ymCounts.get(ym) || 0) + 1);
    const linked = getArticleLinkedWorkIds(art, works);
    if (linked.length === 0) {
      unlinkedCount += 1;
    } else {
      for (const id of linked) {
        const cur = workCounts.get(id);
        if (cur) {
          cur.count += 1;
        } else {
          const w = works[id];
          workCounts.set(id, {
            id,
            title: cleanWorkTitle(localizedWorkTitle(w)),
            count: 1,
          });
        }
      }
    }
    if (art.visibility === 'private') privateCount += 1;
    else publicCount += 1;
  }

  const ymEntries = Array.from(ymCounts.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  const linkedWorkEntries = Array.from(workCounts.values()).sort(
    (a, b) => b.count - a.count || a.title.localeCompare(b.title),
  );

  const effectiveVis = isOwner ? activeVis : 'all';
  const baseCount =
    (activeTime !== 'all' ? 1 : 0) +
    (activeWork !== 'all' ? 1 : 0) +
    (effectiveVis !== 'all' ? 1 : 0);
  const initialFilterCount = baseCount + (isMobile && sortOrder === 'asc' ? 1 : 0);

  const summaryTplAll = t('sidebar.blogFilterSummaryAll', { total: '{total}' });
  const summaryTplActive = t('sidebar.blogFilterSummaryActive', { selected: '{selected}', matched: '{matched}' });
  const initialSummaryText =
    initialFilterCount > 0
      ? t('sidebar.blogFilterSummaryActive', { selected: initialFilterCount, matched: matchedCount })
      : t('sidebar.blogFilterSummaryAll', { total: totalCount });

  const sortSectionHtml = isMobile
    ? `<div class="pn-filter-section" data-blog-filter-sort-sec>
        <div class="pn-filter-sec-label">${t('sidebar.filterSort')}</div>
        <div class="pn-filter-pills">
          <button type="button" class="pn-filter-pill${sortOrder === 'desc' ? ' is-selected' : ''}" data-blog-filter-sort="desc" aria-pressed="${sortOrder === 'desc' ? 'true' : 'false'}"><span>${t('sidebar.filterSortNewest')}</span></button>
          <button type="button" class="pn-filter-pill${sortOrder === 'asc' ? ' is-selected' : ''}" data-blog-filter-sort="asc" aria-pressed="${sortOrder === 'asc' ? 'true' : 'false'}"><span>${t('sidebar.filterSortOldest')}</span></button>
        </div>
      </div>`
    : '';

  const timeSectionHtml =
    ymEntries.length > 0
      ? `<div class="pn-filter-section" data-blog-filter-time-sec>
          <div class="pn-filter-sec-label">${t('sidebar.filterTime')}</div>
          <div class="pn-filter-pills pn-filter-topics-wrap">
            ${ymEntries
              .map(([ym, count]) => {
                const isSel = activeTime === ym;
                return `<button type="button" class="pn-filter-pill${isSel ? ' is-selected' : ''}${count === 0 && !isSel ? ' is-zero' : ''}" data-blog-filter-time="${escapeHtml(ym)}" aria-pressed="${isSel ? 'true' : 'false'}"><span class="tp-blog-ym-pill-text">${escapeHtml(ym)}</span><span class="pn-filter-pill-count" data-blog-pill-count>${count}</span></button>`;
              })
              .join('')}
          </div>
        </div>`
      : '';

  const worksSectionHtml =
    linkedWorkEntries.length > 0
      ? `<div class="pn-filter-section" data-blog-filter-works-sec>
          <div class="pn-filter-sec-label">${t('sidebar.filterLinkedWorks')}</div>
          <div class="pn-filter-pills pn-filter-topics-wrap">
            ${linkedWorkEntries
              .map((entry) => {
                const isSel = activeWork === entry.id;
                return `<button type="button" class="pn-filter-pill${isSel ? ' is-selected' : ''}${entry.count === 0 && !isSel ? ' is-zero' : ''}" data-blog-filter-work="${escapeHtml(entry.id)}" aria-pressed="${isSel ? 'true' : 'false'}"><span>${escapeHtml(entry.title)}</span><span class="pn-filter-pill-count" data-blog-pill-count>${entry.count}</span></button>`;
              })
              .join('')}
            ${
              unlinkedCount > 0
                ? `<button type="button" class="pn-filter-pill${activeWork === '__none__' ? ' is-selected' : ''}" data-blog-filter-work="__none__" aria-pressed="${activeWork === '__none__' ? 'true' : 'false'}"><span>${t('sidebar.filterUnlinkedPosts')}</span><span class="pn-filter-pill-count" data-blog-pill-count>${unlinkedCount}</span></button>`
                : ''
            }
          </div>
        </div>`
      : '';

  const visSectionHtml = isOwner
    ? `<div class="pn-filter-section" data-blog-filter-vis-sec>
        <div class="pn-filter-sec-label">${t('sidebar.filterVisibility')}</div>
        <div class="pn-filter-pills">
          <button type="button" class="pn-filter-pill${effectiveVis === 'public' ? ' is-selected' : ''}${publicCount === 0 && effectiveVis !== 'public' ? ' is-zero' : ''}" data-blog-filter-vis="public" aria-pressed="${effectiveVis === 'public' ? 'true' : 'false'}"><span>${t('sidebar.filterVisPublic')}</span><span class="pn-filter-pill-count" data-blog-pill-count>${publicCount}</span></button>
          <button type="button" class="pn-filter-pill${effectiveVis === 'private' ? ' is-selected' : ''}${privateCount === 0 && effectiveVis !== 'private' ? ' is-zero' : ''}" data-blog-filter-vis="private" aria-pressed="${effectiveVis === 'private' ? 'true' : 'false'}"><span>${t('sidebar.filterVisPrivate')}</span><span class="pn-filter-pill-count" data-blog-pill-count>${privateCount}</span></button>
        </div>
      </div>`
    : '';

  const extraClass = isMobile ? ' tp-mob-filter-popover' : ' tp-blog-pc-filter-popover';
  const popoverHtml = `<div id="${popoverId}" class="pn-filter-popover${extraClass}" ${popoverAttr} role="dialog" aria-label="${escapeHtml(t('sidebar.filterTitle'))}">
      <div class="pn-filter-popover-head">
        <div class="pn-filter-head-left">
          <span class="pn-filter-popover-title">${t('sidebar.filterTitle')}</span>
          <span class="pn-filter-summary-badge${initialFilterCount > 0 ? ' is-active' : ''}" ${summaryAttr} data-tpl-all="${escapeHtml(summaryTplAll)}" data-tpl-active="${escapeHtml(summaryTplActive)}" data-total="${totalCount}">${escapeHtml(initialSummaryText)}</span>
        </div>
        <button type="button" class="pn-filter-reset-btn${initialFilterCount > 0 ? ' is-active' : ''}" data-blog-filter-reset${initialFilterCount > 0 ? '' : ' disabled'}>${t('library.reset')}</button>
      </div>
      <div class="pn-filter-body">
        ${sortSectionHtml}
        ${timeSectionHtml}
        ${worksSectionHtml}
        ${visSectionHtml}
      </div>
    </div>`;

  return { popoverHtml, initialFilterCount };
}
