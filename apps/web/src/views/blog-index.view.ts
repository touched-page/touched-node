import { escapeHtml } from '@touched/widgets';
import { type DemoArticle, type DemoUserStudy, type DemoWork } from '../data.js';
import { cleanPersonName, cleanWorkTitle, formatWorkTitleRef, localizedWorkTitle, workImageUrl, t } from '../i18n.js';
import { isArticleNsfw, isWorkNsfw, renderNsfwMiniThumbHtml, shouldBlurNsfwCover } from '../utils/nsfw.js';
import { getAllWorkTitleAliases } from '../utils/work-titles.js';
import { decodeBasicEntities, deriveNoteExcerpt, isTitlelessArticle } from '../utils/article-text.js';
import type { RenderArticleMarkdownOptions } from '../utils/article-markdown.js';
import { formatArticleDate, renderArticleCard, renderArticleMarkdownHtml } from './cards.view.js';
import { FILTER_SLIDERS_SVG, MOBILE_TOOLBAR_PLUS_SVG, renderMobileToolbar } from './mobile-toolbar.js';
import { getArticleLinkedWorkIds, renderBlogFilterPopover } from './blog-filter-popover.js';

export interface BlogQueryOptions { q?: string; time?: string; sort?: 'desc' | 'asc'; page?: number; perPage?: number; }
export interface ArticleTocItem { id: string; text: string; level: 2 | 3; }
export interface BlogWorkbenchInput {
  study: DemoUserStudy;
  works: Record<string, DemoWork>;
  viewerHandle: string | null;
  query?: BlogQueryOptions;
}

function buildPageWindow(currentPage: number, totalPages: number): Array<number | '...'> {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const pages = new Set<number>([1, totalPages, currentPage, currentPage - 1, currentPage + 1]);
  if (currentPage <= 3) { pages.add(2); pages.add(3); pages.add(4); }
  if (currentPage >= totalPages - 2) { pages.add(totalPages - 1); pages.add(totalPages - 2); pages.add(totalPages - 3); }
  const sorted = Array.from(pages).filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const result: Array<number | '...'> = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) result.push('...');
    result.push(sorted[i]);
  }
  return result;
}

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatBlogMonthLabels(year: string, monthNum: number): { rawHeading: string; fullLabel: string; subLabel: string } {
  const mIdx = Math.min(11, Math.max(0, (Number(monthNum) || 1) - 1));
  const rawHeading = t('monthHeading', { year, month: mIdx + 1 });
  if (/^\d{4}-\d{1,2}$/.test(rawHeading.trim())) {
    const mShort = EN_MONTHS[mIdx];
    return { rawHeading, fullLabel: `${mShort} ${year}`, subLabel: mShort };
  }
  const subLabel = rawHeading.replace(new RegExp(`^${year}\\s*(?:年|년|-)?\\s*`), '').trim() || `${mIdx + 1}月`;
  return { rawHeading, fullLabel: rawHeading, subLabel };
}

function unescapeText(html: string): string {
  return decodeBasicEntities(html.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
}

export function buildArticleSearchText(art: DemoArticle, works: Record<string, DemoWork>): string {
  const workIds = Array.from(new Set([art.workId, ...(art.workIds ?? [])].filter(Boolean)));
  const workTitles = workIds
    .map(id => works[id])
    .filter((w): w is DemoWork => Boolean(w))
    .map(w => `${getAllWorkTitleAliases(w).join(' ')} ${localizedWorkTitle(w)} ${cleanWorkTitle(localizedWorkTitle(w))}`)
    .join(' ');
  const rawBody = (art.contentMarkdown || '')
    .replace(/<touched-work-card\b[\s\S]*?<\/touched-work-card\s*>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[#>*`~\-\s]+/g, ' ');
  return `${decodeBasicEntities(art.title || '')} ${decodeBasicEntities(art.summary || '')} ${rawBody} ${workTitles}`
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function renderSidebarPostRow(art: DemoArticle, works: Record<string, DemoWork>, searchText: string): string {
  const linkedWorkIds = getArticleLinkedWorkIds(art, works);
  const firstWorkId = linkedWorkIds[0] || '';
  const w = firstWorkId ? works[firstWorkId] : undefined;
  const dStr = formatArticleDate(art.publishedAt) || '2026-01-01';
  const year = dStr.slice(0, 4);
  const ym = dStr.slice(0, 7);
  const mdPart = dStr.length >= 10 ? dStr.slice(5) : dStr;
  const vis = art.visibility === 'private' ? 'private' : 'public';
  const titleless = isTitlelessArticle(art);
  const displayLabel = titleless ? deriveNoteExcerpt(art, 28) || t('notes.tab') : decodeBasicEntities(art.title || '').trim();
  const wNsfw = isWorkNsfw(w) || isArticleNsfw(art);
  const blurThumb = wNsfw && shouldBlurNsfwCover();
  const thumbHtml = w?.coverUrl
    ? blurThumb
      ? renderNsfwMiniThumbHtml('pn-list-thumb')
      : `<img referrerpolicy="no-referrer" src="${escapeHtml(workImageUrl(w.coverUrl, wNsfw))}" alt="" class="pn-list-thumb"${wNsfw ? ' data-no-proxy="1" data-nsfw-img="1"' : ''} />`
    : `<span class="tp-blog-row-dot" aria-hidden="true"></span>`;
  return `<a href="/articles/${escapeHtml(art.id)}" class="pn-list-item tp-blog-time-post-link${titleless ? ' is-quick-note' : ''}" data-blog-tree-item="${escapeHtml(art.id)}" data-blog-ym="${escapeHtml(ym)}" data-blog-year="${escapeHtml(year)}" data-blog-works="${escapeHtml(JSON.stringify(linkedWorkIds))}" data-blog-vis="${vis}" data-blog-search="${escapeHtml(searchText)}" title="${escapeHtml(displayLabel)}">${thumbHtml}<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;">${escapeHtml(displayLabel)}</span><time class="tp-blog-row-date">${escapeHtml(mdPart)}</time></a>`;
}

export function renderBlogStreamItemWrap(
  art: DemoArticle,
  works: Record<string, DemoWork>,
  options: {
    viewerHandle?: string | null;
    visible?: boolean;
    showMonthDivider?: boolean;
    isLastVisible?: boolean;
    searchText?: string;
  } = {},
): string {
  const dateStr = formatArticleDate(art.publishedAt) || '2026-01-01';
  const year = dateStr.slice(0, 4);
  const ym = dateStr.slice(0, 7);
  const [, monthStr] = ym.split('-');
  const monthLabel = t('monthHeading', { year, month: Number(monthStr || 1) });
  const linkedWorkIds = getArticleLinkedWorkIds(art, works);
  const vis = art.visibility === 'private' ? 'private' : 'public';
  const searchText = options.searchText ?? buildArticleSearchText(art, works);
  const isVisible = options.visible !== false;
  const showMonthDivider = Boolean(options.showMonthDivider);
  return `
        <div class="tp-blog-item-wrap ${options.isLastVisible ? 'is-last-visible' : ''}" data-blog-item data-blog-id="${escapeHtml(art.id)}" data-blog-date="${escapeHtml(dateStr)}" data-blog-ym="${escapeHtml(ym)}" data-blog-year="${escapeHtml(year)}" data-blog-works="${escapeHtml(JSON.stringify(linkedWorkIds))}" data-blog-vis="${vis}" data-blog-search="${escapeHtml(searchText)}" style="${isVisible ? '' : 'display:none;'}">
          <div class="tp-blog-month-divider sr-only" data-blog-month-header="${escapeHtml(ym)}" style="${showMonthDivider ? '' : 'display:none;'}">
            <span class="tp-blog-month-label">${escapeHtml(monthLabel)}</span>
          </div>
          ${renderArticleCard(art, works, { compactAuthor: true, showCommentMeta: true, viewerHandle: options.viewerHandle ?? null, returnTo: `/@${encodeURIComponent(art.userHandle)}?tab=blog` })}
        </div>`;
}

export function renderBlogWorkbench(input: BlogWorkbenchInput): string {
  const { study, works, viewerHandle } = input;
  const query = input.query ?? {};
  const isOwner = viewerHandle === study.handle;
  const blogSearchQuery = (query.q || '').trim();
  const qLower = blogSearchQuery.toLowerCase();
  const activeTime = (query.time || 'all').trim() || 'all';
  const sortOrder: 'desc' | 'asc' = query.sort === 'asc' ? 'asc' : 'desc';
  const perPage = Math.min(50, Math.max(1, Number(query.perPage) || 5));

  const chronoArticles = [...study.articles].sort((a, b) => formatArticleDate(b.publishedAt).localeCompare(formatArticleDate(a.publishedAt)));
  const searchByArtId = new Map<string, string>();
  const yearMap = new Map<string, Map<string, DemoArticle[]>>();
  for (const art of chronoArticles) {
    searchByArtId.set(art.id, buildArticleSearchText(art, works));
    const dateStr = formatArticleDate(art.publishedAt) || '2026-01-01';
    const year = dateStr.slice(0, 4);
    const ym = dateStr.slice(0, 7);
    if (!yearMap.has(year)) yearMap.set(year, new Map());
    const mMap = yearMap.get(year)!;
    if (!mMap.has(ym)) mMap.set(ym, []);
    mMap.get(ym)!.push(art);
  }

  const orderedArticles = [...chronoArticles];
  if (sortOrder === 'asc') orderedArticles.reverse();

  const itemDescriptors = orderedArticles.map((art) => {
    const dateStr = formatArticleDate(art.publishedAt) || '2026-01-01';
    const year = dateStr.slice(0, 4);
    const ym = dateStr.slice(0, 7);
    const searchText = searchByArtId.get(art.id) || '';
    const matchesQuery = !qLower || searchText.includes(qLower);
    const matchesTime = activeTime === 'all' || (activeTime.length === 4 ? year === activeTime : ym === activeTime);
    return { art, dateStr, year, ym, searchText, matched: matchesQuery && matchesTime };
  });

  const matchedDescriptors = itemDescriptors.filter((d) => d.matched);
  const totalPages = Math.max(1, Math.ceil(matchedDescriptors.length / perPage));
  const currentPage = Math.min(totalPages, Math.max(1, Number(query.page) || 1));
  const pageStart = (currentPage - 1) * perPage;
  const pageSlice = matchedDescriptors.slice(pageStart, pageStart + perPage);
  const visibleIds = new Set(pageSlice.map((d) => d.art.id));
  const lastVisibleId = pageSlice[pageSlice.length - 1]?.art.id || '';

  let lastVisibleYm = '';
  const streamItemsHtml = itemDescriptors
    .map((d) => {
      const isVisible = visibleIds.has(d.art.id);
      const showMonthDivider = isVisible && d.ym !== lastVisibleYm;
      if (isVisible) lastVisibleYm = d.ym;
      return renderBlogStreamItemWrap(d.art, works, {
        viewerHandle,
        visible: isVisible,
        showMonthDivider,
        isLastVisible: d.art.id === lastVisibleId,
        searchText: d.searchText,
      });
    })
    .join('');

  const filterSvg = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>`;
  let globalMonthIdx = 0;
  const timeTreeGroupsHtml = Array.from(yearMap.entries())
    .map(([year, monthMap]) => {
      const yearTotal = Array.from(monthMap.values()).reduce((sum, l) => sum + l.length, 0);
      const isActiveYear = activeTime === year;
      const monthsHtml = Array.from(monthMap.entries())
        .map(([ym, list]) => {
          const [, m] = ym.split('-');
          const { rawHeading, fullLabel, subLabel } = formatBlogMonthLabels(year, Number(m || 1));
          const isActiveMonth = activeTime === ym;
          const isOpen = isActiveMonth || (activeTime === 'all' && globalMonthIdx === 0);
          globalMonthIdx += 1;
          return `
            <details class="pn-tree-group tp-blog-month-group ${isOpen ? 'is-expanded' : ''}" data-blog-month-group="${escapeHtml(ym)}" ${isOpen ? 'open' : ''}>
              <summary class="pn-group-title tp-blog-month-title">
                <span class="pn-tree-sign" aria-hidden="true"></span>
                <span class="pn-group-name">${escapeHtml(subLabel)}<span class="sr-only"> ${escapeHtml(rawHeading)}</span></span>
                <span class="pn-group-count" data-pn-group-count>(${list.length})</span>
                <span class="pn-group-actions"><button type="button" class="pn-topic-rank-link tp-blog-time-month ${isActiveMonth ? 'is-active' : ''}" data-blog-time-filter="${escapeHtml(ym)}" title="${escapeHtml(fullLabel)}" aria-label="${escapeHtml(fullLabel)}">${filterSvg}</button></span>
              </summary>
              <div class="pn-group-items">${list.map((art) => renderSidebarPostRow(art, works, searchByArtId.get(art.id) || '')).join('')}</div>
            </details>`;
        })
        .join('');
      return `
        <details class="pn-tree-group tp-blog-year-group" data-blog-year-group="${escapeHtml(year)}" open>
          <summary class="pn-group-title tp-blog-year-title">
            <span class="pn-tree-sign" aria-hidden="true"></span>
            <span class="pn-group-name">${escapeHtml(year)}</span>
            <span class="pn-group-count" data-pn-year-count>(${yearTotal})</span>
            <span class="pn-group-actions"><button type="button" class="pn-topic-rank-link tp-blog-time-year ${isActiveYear ? 'is-active' : ''}" data-blog-time-filter="${escapeHtml(year)}" title="${escapeHtml(year)}" aria-label="${escapeHtml(year)}">${filterSvg}</button></span>
          </summary>
          <div class="tp-blog-year-months">${monthsHtml}</div>
        </details>`;
    })
    .join('');

  const workBuckets = new Map<string, { label: string; list: DemoArticle[] }>();
  for (const art of chronoArticles) {
    const linked = getArticleLinkedWorkIds(art, works);
    if (linked.length === 0) {
      if (!workBuckets.has('__life__')) workBuckets.set('__life__', { label: t('lifeEssay'), list: [] });
      workBuckets.get('__life__')!.list.push(art);
    } else {
      for (const workId of linked) {
        const w = works[workId];
        if (!w) continue;
        const label = formatWorkTitleRef(cleanWorkTitle(localizedWorkTitle(w)));
        if (!workBuckets.has(workId)) workBuckets.set(workId, { label, list: [] });
        workBuckets.get(workId)!.list.push(art);
      }
    }
  }
  const workTreeGroupsHtml = Array.from(workBuckets.entries())
    .map(([, group], idx) => `
      <details class="pn-tree-group" data-blog-work-group ${idx < 3 ? 'open' : ''}>
        <summary class="pn-group-title"><span class="pn-tree-sign" aria-hidden="true"></span><span class="pn-group-name">${escapeHtml(group.label)}</span><span class="pn-group-count" data-pn-group-count>(${group.list.length})</span></summary>
        <div class="pn-group-items">${group.list.map((art) => renderSidebarPostRow(art, works, searchByArtId.get(art.id) || '')).join('')}</div>
      </details>`)
    .join('');

  const pcBlogFilter = renderBlogFilterPopover({
    mode: 'pc',
    articles: chronoArticles,
    works,
    isOwner,
    activeTime,
    activeWork: 'all',
    activeVis: 'all',
    sortOrder,
    matchedCount: matchedDescriptors.length,
  });
  const mobBlogFilter = renderBlogFilterPopover({
    mode: 'mobile',
    articles: chronoArticles,
    works,
    isOwner,
    activeTime,
    activeWork: 'all',
    activeVis: 'all',
    sortOrder,
    matchedCount: matchedDescriptors.length,
  });

  const pageNumbersHtml = buildPageWindow(currentPage, totalPages)
    .map((p) => p === '...' ? `<span class="tp-blog-page-ellipsis" aria-hidden="true">…</span>` : `<button type="button" class="tp-blog-page-num ${p === currentPage ? 'is-active' : ''}" data-blog-page="${p}" aria-current="${p === currentPage ? 'page' : 'false'}">${p}</button>`)
    .join('');

  const pageSizes = [...(perPage !== 5 && perPage !== 10 && perPage !== 20 ? [perPage] : []), 5, 10, 20];
  const statusTemplate = t('blog.pageStatus', { page: '{page}', totalPages: '{totalPages}', total: '{total}' });
  const singleStatusTemplate = t('blog.singlePageStatus', { total: '{total}' });
  const initialPageStatus = totalPages <= 1
    ? t('blog.singlePageStatus', { total: matchedDescriptors.length })
    : t('blog.pageStatus', { page: currentPage, totalPages, total: matchedDescriptors.length });
  const rssIconSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/></svg>`;
  const collapseSidebarSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2.5"/><line x1="9" y1="3" x2="9" y2="21"/><path d="m16 15-3-3 3-3"/></svg>`;
  const expandSidebarSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2.5"/><line x1="9" y1="3" x2="9" y2="21"/><path d="m14 9 3 3-3 3"/></svg>`;
  const newPostHref = `/@${encodeURIComponent(study.handle)}/blog/new`;
  const newPostLabel = `+ ${t('notes.newPost')}`;

  const hasZeroNotes = study.articles.length === 0;
  const isEmptyVisitor = hasZeroNotes && !isOwner;
  const isBlogFiltered = Boolean(blogSearchQuery) || activeTime !== 'all';
  const isBlogMultiPage = totalPages > 1;

  if (isEmptyVisitor) {
    return `
    <div class="pn-workbench tp-blog-workbench is-zero-notes is-empty-visitor" data-blog-workbench data-blog-is-owner="false" data-blog-per-page="${perPage}" data-blog-current-page="1" data-blog-active-time="all" data-blog-active-work="all" data-blog-active-vis="all" data-blog-sort-order="${sortOrder}" data-blog-page-status-tpl="${escapeHtml(statusTemplate)}" data-blog-single-status-tpl="${escapeHtml(singleStatusTemplate)}">
      <div class="pn-stage tp-blog-stage is-empty-visitor-stage">
        <div class="tp-blog-zero-empty" data-blog-zero-empty>
          <h2 class="serif-heading tp-blog-zero-title">${escapeHtml(t('authorBlog', { name: cleanPersonName(study.displayName) }))}</h2>
          <p>${escapeHtml(t('notes.emptyVisitor'))}</p>
        </div>
      </div>
    </div>`;
  }

  return `
    <div class="pn-workbench tp-blog-workbench${hasZeroNotes ? ' is-zero-notes' : ''}${isBlogFiltered ? ' is-blog-filtered' : ''}${isBlogMultiPage ? ' is-blog-multipage' : ''}" data-blog-workbench data-blog-is-owner="${isOwner ? 'true' : 'false'}" data-blog-per-page="${perPage}" data-blog-current-page="${currentPage}" data-blog-active-time="${escapeHtml(activeTime)}" data-blog-active-work="all" data-blog-active-vis="all" data-blog-sort-order="${sortOrder}" data-blog-page-status-tpl="${escapeHtml(statusTemplate)}" data-blog-single-status-tpl="${escapeHtml(singleStatusTemplate)}">
      <aside class="pn-sidebar tp-blog-time-rail" data-blog-time-rail aria-label="${escapeHtml(t('blog.timeIndex'))}">
        <div class="pn-sidebar-header">
          <div class="pn-sidebar-toprow">
            <div class="pn-sidebar-heading">
              <span class="pn-sidebar-title">${t('notes.tab')}</span>
              <span class="pn-sidebar-count" data-blog-sidebar-count>${study.articles.length}</span>
            </div>
            <div class="pn-sidebar-actions">
              <a href="/@${escapeHtml(study.handle)}/rss.xml" class="pn-sidebar-ghost-btn" title="${escapeHtml(t('rssFeed'))}" aria-label="${escapeHtml(t('rssFeed'))}">${rssIconSvg}<span class="sr-only">${t('rssFeed')}</span></a>
              <button type="button" class="pn-sidebar-ghost-btn" data-blog-sidebar-toggle aria-expanded="true" title="${escapeHtml(t('sidebar.collapse'))}" aria-label="${escapeHtml(t('sidebar.collapse'))}">${collapseSidebarSvg}<span class="sr-only">${t('sidebar.collapse')}</span></button>
            </div>
          </div>
          <div class="pn-sidebar-searchrow">
            <div class="pn-search-box">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <input type="search" name="q" data-blog-search value="${escapeHtml(blogSearchQuery)}" placeholder="${escapeHtml(t('blog.searchPlaceholder'))}" aria-label="${escapeHtml(t('blog.searchPlaceholder'))}" />
              <button type="button" class="pn-search-clear" data-blog-search-clear ${blogSearchQuery ? '' : 'hidden'} aria-label="${escapeHtml(t('common.close'))}">✕</button>
            </div>
            <button type="button" class="pn-filter-trigger${pcBlogFilter.initialFilterCount > 0 ? ' is-active' : ''}" data-blog-pc-filter-toggle aria-expanded="false" aria-controls="pn-blog-pc-filter-popover" title="${escapeHtml(t('sidebar.filterTitle'))}" aria-label="${escapeHtml(t('sidebar.filterTitle'))}">
              ${FILTER_SLIDERS_SVG}
              <span class="pn-filter-badge" data-blog-pc-filter-count${pcBlogFilter.initialFilterCount > 0 ? '' : ' hidden'}>${pcBlogFilter.initialFilterCount}</span>
            </button>
            ${pcBlogFilter.popoverHtml}
          </div>
          <div class="pn-group-tabs is-two-tabs" role="tablist">
            <button type="button" class="pn-group-tab is-active" data-blog-group-mode="time" role="tab" aria-selected="true">${t('library.groupByTimeShort')}</button>
            <button type="button" class="pn-group-tab" data-blog-group-mode="work" role="tab" aria-selected="false">${t('sidebar.groupByWork')}</button>
          </div>
        </div>

        <div class="pn-sidebar-scroll">
          <div data-blog-groups-panel="time">
            <button type="button" class="pn-list-item tp-blog-all-row sr-only ${activeTime === 'all' ? 'is-active' : ''}" data-blog-time-filter="all">
              <span>${t('blog.allTime')}</span>
              <span class="pn-group-count" style="margin-left:auto;">(${study.articles.length})</span>
            </button>
            ${timeTreeGroupsHtml}
          </div>
          <div data-blog-groups-panel="work" style="display:none;">${workTreeGroupsHtml}</div>
        </div>
      </aside>

      <div class="pn-stage tp-blog-stage">
        ${hasZeroNotes ? '' : `<div class="tp-blog-stage-head">
          <div class="tp-blog-stage-title-group">
            <button type="button" class="pn-sidebar-ghost-btn tp-blog-expand-rail-btn" data-blog-sidebar-toggle aria-expanded="false" title="${escapeHtml(t('sidebar.expand'))}" aria-label="${escapeHtml(t('sidebar.expand'))}">${expandSidebarSvg}<span class="sr-only">${t('sidebar.expand')}</span></button>
            <h2 class="serif-heading tp-blog-stage-heading" data-blog-stage-heading style="font-size:1.18rem;margin:0;">${t('notes.tab')} (${study.articles.length})</h2>
            <span class="badge-mono" data-blog-page-status>${escapeHtml(initialPageStatus)}</span>
          </div>
          <div class="tp-blog-stage-actions">
            <div class="tp-segmented-control tp-blog-sort-switch" role="group" aria-label="${escapeHtml(t('latest'))}">
              <button type="button" class="tp-seg-btn ${sortOrder === 'desc' ? 'is-active' : ''}" data-blog-sort="desc">${t('comments.sortLatest')}</button>
              <button type="button" class="tp-seg-btn ${sortOrder === 'asc' ? 'is-active' : ''}" data-blog-sort="asc">${t('comments.sortOldest')}</button>
            </div>
            ${isOwner ? `<a href="${escapeHtml(newPostHref)}" class="tp-btn-solid tp-btn-sm tp-blog-write-cta" data-blog-write-btn>${escapeHtml(newPostLabel)}</a>` : ''}
          </div>
        </div>`}

        <div class="pn-mobile-stream tp-blog-mobile-stream">
          ${hasZeroNotes ? '' : renderMobileToolbar({
            kind: 'blog',
            rowExtraClass: 'tp-blog-mobile-bar',
            searchExtraClass: 'tp-blog-mobile-search',
            filter: {
              triggerAttr: 'data-blog-mob-filter-toggle',
              badgeAttr: 'data-blog-mob-filter-count',
              popoverId: 'pn-blog-mob-filter-popover',
              label: t('sidebar.filterTitle'),
              initialCount: mobBlogFilter.initialFilterCount,
              popoverHtml: mobBlogFilter.popoverHtml,
            },
            actionsHtml: `${isOwner ? `<a href="${escapeHtml(newPostHref)}" class="tp-mobile-toolbar-btn pn-mob-action-btn tp-icon-btn" data-blog-write-btn title="${escapeHtml(t('notes.newPost'))}" aria-label="${escapeHtml(t('notes.newPost'))}">${MOBILE_TOOLBAR_PLUS_SVG}<span class="sr-only">${escapeHtml(t('notes.newPost'))}</span></a>` : ''}<a href="/@${escapeHtml(study.handle)}/rss.xml" class="tp-mobile-toolbar-btn pn-mob-action-btn tp-icon-btn" title="${escapeHtml(t('rssFeed'))}" aria-label="${escapeHtml(t('rssFeed'))}">${rssIconSvg}<span class="sr-only">${t('rssFeed')}</span></a>`,
            search: {
              name: 'q',
              value: blogSearchQuery,
              inputAttr: 'data-blog-search',
              clearAttr: 'data-blog-search-clear',
              placeholder: t('blog.searchPlaceholder'),
              clearLabel: t('common.close'),
            },
          })}
        </div>

        <div class="blog-column" data-blog-list>${streamItemsHtml}</div>

        <div class="tp-blog-zero-empty" data-blog-zero-empty ${hasZeroNotes ? '' : 'hidden'}>
          <h2 class="serif-heading tp-blog-zero-title">${escapeHtml(t('notes.tab'))}</h2>
          <p>${escapeHtml(isOwner ? t('notes.emptyOwnerHint') : t('notes.emptyVisitor'))}</p>
          ${isOwner ? `<a href="${escapeHtml(newPostHref)}" class="tp-btn-solid tp-blog-write-first-cta" data-blog-write-btn>${escapeHtml(newPostLabel)}</a>` : ''}
        </div>

        <div class="tp-blog-empty" data-blog-empty ${!hasZeroNotes && matchedDescriptors.length === 0 ? '' : 'hidden'}>
          <p>${t('blog.emptyFiltered')}</p>
          <button type="button" class="pill" data-blog-reset>${t('library.reset')}</button>
        </div>

        <nav class="tp-blog-pagination" data-blog-pagination aria-label="${escapeHtml(t('blog.paginationAria'))}" ${matchedDescriptors.length === 0 || totalPages <= 1 ? 'hidden' : ''}>
          <div class="tp-blog-page-controls">
            <button type="button" class="tp-icon-btn tp-blog-page-btn" data-blog-page-prev ${currentPage <= 1 ? 'disabled' : ''} aria-label="${escapeHtml(t('previous'))}">‹</button>
            <div class="tp-blog-page-numbers" data-blog-page-numbers>${pageNumbersHtml}</div>
            <button type="button" class="tp-icon-btn tp-blog-page-btn" data-blog-page-next ${currentPage >= totalPages ? 'disabled' : ''} aria-label="${escapeHtml(t('next'))}">›</button>
          </div>
          <div class="tp-blog-page-jump-group">
            <label class="tp-blog-page-jump">
              <span>${t('blog.jumpToPage')}</span>
              <input type="number" min="1" max="${totalPages}" value="${currentPage}" class="tp-input tp-blog-page-input" data-blog-page-jump aria-label="${escapeHtml(t('blog.jumpToPage'))}" />
            </label>
            <div class="tp-segmented-control tp-blog-per-page-switch" role="group" aria-label="${escapeHtml(t('blog.paginationAria'))}">
              ${pageSizes.map((size) => `<button type="button" class="tp-seg-btn ${size === perPage ? 'is-active' : ''}" data-blog-page-size="${size}">${escapeHtml(t('blog.perPage', { count: size }))}</button>`).join('')}
            </div>
          </div>
        </nav>
      </div>
    </div>
  `;
}

export function renderArticleBodyWithToc(
  markdown: string,
  worksMap: Record<string, DemoWork>,
  _articleTitle: string,
  displayMode: DemoArticle['displayMode'] = 'full_text',
  summary = '',
  opts?: RenderArticleMarkdownOptions,
): { html: string; tocItems: ArticleTocItem[] } {
  if (displayMode === 'title_only') return { html: '', tocItems: [] };
  const rawHtml = displayMode === 'summary' ? `<p class="essay-p">${escapeHtml(summary)}</p>` : renderArticleMarkdownHtml(markdown || summary, worksMap, opts);
  const tocItems: ArticleTocItem[] = [];
  let sectionIndex = 0;
  const annotatedHtml = rawHtml.replace(/<h([23]) class="essay-h[23]">([\s\S]*?)<\/h\1>/g, (fullMatch, levelStr: string, innerHtml: string) => {
    const text = unescapeText(innerHtml);
    if (!text) return fullMatch;
    sectionIndex += 1;
    const anchorId = `section-${sectionIndex}`;
    const level: 2 | 3 = levelStr === '3' ? 3 : 2;
    tocItems.push({ id: anchorId, text, level });
    return `<span id="${anchorId}" class="essay-toc-anchor" data-toc-anchor="${anchorId}" data-toc-level="${level}" aria-hidden="true"></span>${fullMatch}`;
  });
  return { html: annotatedHtml, tocItems };
}

export function renderArticleTocSidebar(tocItems: ArticleTocItem[], articleId: string, commentCount: number, allowComments = true): string {
  if (tocItems.length === 0) return '';
  const listHtml = tocItems.map((item, idx) => `<li class="essay-toc-item is-level-${item.level}"><a href="#${escapeHtml(item.id)}" class="essay-toc-link ${idx === 0 ? 'is-active' : ''}" data-toc-link="${escapeHtml(item.id)}">${escapeHtml(item.text)}</a></li>`).join('');
  return `
    <aside class="essay-toc-sidebar" data-essay-toc aria-label="${escapeHtml(t('blog.tocTitle'))}">
      <div class="essay-toc-head">
        <span class="essay-toc-title"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg><span>${t('blog.tocTitle')}</span></span>
        <span class="badge-mono essay-toc-progress" data-toc-progress>0%</span>
      </div>
      <nav class="essay-toc-nav" aria-label="${escapeHtml(t('blog.tocTitle'))}"><ol class="essay-toc-list">${listHtml}</ol></nav>
      <div class="essay-toc-foot">
        <button type="button" class="essay-toc-top-btn" data-toc-scroll-top>↑ ${t('blog.backToTop')}</button>
        ${allowComments ? `<a href="/articles/${encodeURIComponent(articleId)}?tab=comments" class="essay-toc-comments-link" data-np-tab-btn="comments">${t('reader.pillReplies')}${commentCount > 0 ? ` (${commentCount})` : ''}</a>` : ''}
      </div>
    </aside>`;
}

export function renderArticleTocMobile(tocItems: ArticleTocItem[]): string {
  if (tocItems.length === 0) return '';
  const listHtml = tocItems.map((item, idx) => `<li class="essay-toc-item is-level-${item.level}"><a href="#${escapeHtml(item.id)}" class="essay-toc-link ${idx === 0 ? 'is-active' : ''}" data-toc-link="${escapeHtml(item.id)}">${escapeHtml(item.text)}</a></li>`).join('');
  return `
    <details class="essay-toc-mobile" data-essay-toc-mobile>
      <summary class="essay-toc-mobile-summary">
        <span class="essay-toc-title"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg><span>${t('blog.tocTitle')}</span></span>
        <span class="badge-mono">${tocItems.length}</span>
      </summary>
      <nav class="essay-toc-nav" aria-label="${escapeHtml(t('blog.tocTitle'))}"><ol class="essay-toc-list">${listHtml}</ol></nav>
    </details>`;
}
