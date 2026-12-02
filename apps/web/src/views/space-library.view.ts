import { escapeHtml } from '@touched/widgets';
import { makeEditorialCoverDataUri, type DemoTopic, type DemoUserState } from '../data.js';
import { workImageUrl, cleanWorkTitle, t, getSystemList, localizedWorkTitle, localizedCreator, getRatingSemanticLabel, getCategoryBadgeLabel } from '../i18n.js';
import { buildNsfwCoverPresentation, isWorkNsfw } from '../utils/nsfw.js';
import { renderPosterCard } from './cards.view.js';
import { formatEditorialDate, sanitizeEditorialStatus } from '../utils/format-editorial.js';
import { buildDiscourseExportPayload } from '../utils/discourse-markdown.js';
import { renderTiermakerToolbar } from './tiermaker-toolbar.js';
import { renderEditConfirmDialog } from './work-edit.view.js';
import { injectTiermakerQuickBtn, renderAddWorkDialog, renderMobileLibraryMoreMenu, renderTiermakerWave2Overlays } from './library-add-work.js';
import { renderStageReviewBlock } from './review-display.js';
import { splitReviewQuoteAndBody } from '../utils/limits.js';
import { getAllWorkTitleAliases } from '../utils/work-titles.js';
import { resolveStageHeroBackdrop, type SpaceViewModel } from './space-panels.view.js';
import { renderLibrarySidebar } from './library-sidebar.view.js';
import { renderMobileLibraryFilterPopover } from './library-mobile-filter.js';
import { MOBILE_TOOLBAR_PLUS_SVG, renderMobileToolbar } from './mobile-toolbar.js';

export function getSourcePlatformName(ns: string): string | undefined {
  switch (ns) {
    case 'steam': return t('source.steam');
    case 'douban': return t('source.douban');
    case 'bangumi': return t('source.bangumi');
    case 'vndb': return t('source.vndb');
    case 'erogamescape': return t('source.erogamescape');
    case 'goodreads': return t('source.goodreads');
    case 'letterboxd': return t('source.letterboxd');
    case 'mal': return t('source.mal');
    case 'howlongtobeat': return t('source.howlongtobeat');
    case 'taptap': return t('source.taptap');
    case 'igdb': return t('source.igdb');
    case 'imdb': return t('source.imdb');
    case 'qidian': return t('source.qidian');
    case 'tmdb': return t('source.tmdb');
    case 'bilibili': return t('source.bilibili');
    case 'weread': return t('source.weread');
    case 'rym': return t('source.rym');
    case 'musicbrainz': return t('source.musicbrainz');
    default: return undefined;
  }
}

const SOURCE_PLATFORM_ICONS: Record<string, string> = {
  steam: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#132E53"/><path fill="#ffffff" d="M15.907 4.386c-2.496 0-4.524 2.029-4.524 4.524v.059l-2.861 4.142c-.063-.002-.125-.006-.188-.006-.709 0-1.367.219-1.912.59L.022 11.037C-.007 11.355 0 14.12 0 14.12l5.048 2.084c.315 1.554 1.696 2.727 3.331 2.727 1.875 0 3.39-1.521 3.39-3.396 0-.054-.004-.107-.004-.159l4.076-2.911h.105c2.494 0 4.524-2.028 4.524-4.525s-2.03-4.527-4.524-4.527zm-8.367 13.824l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012zm8.4-6.288c-1.665 0-3.015-1.35-3.015-3.015 0-1.662 1.35-3.015 3.015-3.015 1.662 0 3.015 1.353 3.015 3.015 0 1.665-1.352 3.015-3.015 3.015zm0-5.28c-1.252 0-2.265 1.014-2.265 2.266 0 1.251 1.012 2.265 2.265 2.265 1.249 0 2.266-1.014 2.266-2.265 0-1.252-1.017-2.266-2.266-2.266z"/></svg>',
  douban: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#00B51D"/><g fill="#FFFFFF" transform="translate(5.8, 5.8) scale(0.85)"><path d="M15.64 15.72l-.912 3.168H9.216l-.984-3.168h7.408zM21.6 3.6v2.4H2.4V3.6h19.2zm-2.184 4.104v7.992H18l-.888 3.192h4.488V21.6H2.4v-2.712h4.608l-.984-3.192H4.584V7.704h14.832zm-2.808 2.4H7.392v3.192h9.216v-3.192z"/></g></svg>',
  bangumi: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#F09199"/><path d="M11.5 6.8L14.6 10h2.8l3.1-3.2" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><rect x="7" y="10" width="18" height="14" rx="4.2" fill="#FFFFFF"/><rect x="9.5" y="12.4" width="13" height="9.2" rx="2.4" fill="#F09199"/><rect x="12.2" y="14.6" width="1.8" height="3.6" rx="0.9" fill="#FFFFFF"/><rect x="18" y="14.6" width="1.8" height="3.6" rx="0.9" fill="#FFFFFF"/></svg>',
  vndb: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#142841"/><path d="M7.2 11.2L11 21l3.8-9.8M17.2 21V11.2L23.8 21V11.2" fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  erogamescape: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#D97706"/><path d="M14 11H8.8v10H14M8.8 16h4.4M22.8 12.6c-.5-1-1.5-1.6-2.8-1.6h-1.4c-1.4 0-2.5 1-2.5 2.4 0 1.3 1 2.3 2.4 2.5l1.6.2c1.4.2 2.4 1.1 2.4 2.5 0 1.4-1.1 2.4-2.6 2.4h-1.6c-1.3 0-2.3-.6-2.8-1.6" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const DEFAULT_SOURCE_ICON = '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#334155"/><circle cx="16" cy="16" r="9" fill="none" stroke="#FFFFFF" stroke-width="1.8"/><path d="M7.6 13h16.8M7.6 19h16.8M16 7a14 14 0 0 1 0 18M16 7a14 14 0 0 0 0 18" fill="none" stroke="#FFFFFF" stroke-width="1.6"/></svg>';

export function renderSourcePillHtml(sr: { namespace: string; externalId: string; canonicalUrl: string; label?: string }, extraClass = '') {
  const ns = (sr.namespace || '').toLowerCase();
  const name = getSourcePlatformName(ns) || sr.label || sr.namespace;
  const icon = SOURCE_PLATFORM_ICONS[ns] || DEFAULT_SOURCE_ICON;
  const fullRef = `${sr.namespace}:${sr.externalId}`;
  const tooltip = `${sr.label && sr.label !== sr.namespace ? sr.label : name} · ${sr.externalId}`;
  return `<a href="${escapeHtml(sr.canonicalUrl)}" target="_blank" rel="noopener noreferrer" class="pn-source-pill pn-source-icon-only${extraClass ? ' ' + extraClass : ''}" data-source-ns="${escapeHtml(ns)}" data-source-namespace="${escapeHtml(sr.namespace)}" title="${escapeHtml(tooltip)}" aria-label="${escapeHtml(tooltip)}">${icon}<span class="sr-only">${escapeHtml(fullRef)}</span></a>`;
}

export function renderSpaceLibrary(model: SpaceViewModel): string {
  const { study, works, viewerHandle, viewerStudy, categoryFilter, activeProfileTab, libraryView, stageState, stageWork, renderSidebarGroup: rawRenderSidebarGroup, timeBuckets, allStudyTags, tier5States: rawTier5States, tier4States: rawTier4States, tier3States: rawTier3States, archivedStates: rawArchivedStates, archiveStates: rawArchiveStates, readyPoolStates: rawReadyPoolStates, filteredStates: rawFilteredStates, stageArticles } = model;
  const isOwner = viewerHandle === study.handle;
  const visibleStudyStates = isOwner ? study.states : study.states.filter(st => st.visibility !== 'private');
  const filteredStates = isOwner ? rawFilteredStates : rawFilteredStates.filter(st => st.visibility !== 'private');
  const archiveStates = isOwner ? rawArchiveStates : rawArchiveStates.filter(st => st.visibility !== 'private');
  const tier5States = isOwner ? rawTier5States : rawTier5States.filter(st => st.visibility !== 'private');
  const tier4States = isOwner ? rawTier4States : rawTier4States.filter(st => st.visibility !== 'private');
  const tier3States = isOwner ? rawTier3States : rawTier3States.filter(st => st.visibility !== 'private');
  const archivedStates = isOwner ? rawArchivedStates : rawArchivedStates.filter(st => st.visibility !== 'private');
  const readyPoolStates = isOwner ? rawReadyPoolStates : rawReadyPoolStates.filter(st => st.visibility !== 'private');
  const tier2Count = archivedStates.filter(st => st.rating === 2).length;
  const tier1Count = archivedStates.filter(st => st.rating === 1).length;
  const viewer = !isOwner && viewerHandle ? viewerStudy ?? undefined : undefined;
  const viewerWorkIds = new Set((viewer?.states ?? []).map(s => s.workId));
  const viewerRatedIds = new Set((viewer?.states ?? []).filter(s => /^[1-5]$/.test(getSystemList(s))).map(s => s.workId));
  const isSharedResonance = (st: DemoUserState) => /^[1-5]$/.test(getSystemList(st)) && viewerRatedIds.has(st.workId);
  const resonanceKindOf = (st: DemoUserState) =>
    isSharedResonance(st) ? 'shared' : viewerWorkIds.has(st.workId) ? 'collected' : 'unseen';
  const sharedStates = visibleStudyStates.filter(st => isSharedResonance(st));
  const unseenStates = visibleStudyStates.filter(st => !viewerWorkIds.has(st.workId));
  const resonanceFilter = model.resonanceFilter || 'all';
  const renderSidebarGroup = (groupTitle: string, list: DemoUserState[], defaultOpen = true, compact = false) => {
    const html = rawRenderSidebarGroup(groupTitle, list, defaultOpen, compact);
    if (html.includes('data-pn-resonance=') && html.includes('data-pn-in-my-lib=')) return html;
    return html.replace(/data-pn-work-select="([^"]+)"/g, (match, wId) => {
      const stObj = study.states.find(s => s.workId === wId);
      const resKind = stObj ? resonanceKindOf(stObj) : (viewerWorkIds.has(wId) ? 'collected' : 'unseen');
      return `${match} data-pn-resonance="${resKind}" data-pn-in-my-lib="${viewerWorkIds.has(wId) ? 'true' : 'false'}"`;
    });
  };
  const topicsByWork = new Map<string, Array<{ topic: DemoTopic; item: DemoTopic['items'][number] }>>();
  for (const tp of study.topics) {
    const seen = new Set<string>();
    for (const item of tp.items) {
      if (seen.has(item.workId)) continue;
      seen.add(item.workId);
      const list = topicsByWork.get(item.workId);
      if (list) list.push({ topic: tp, item });
      else topicsByWork.set(item.workId, [{ topic: tp, item }]);
    }
  }
  const articlesByWorkSet = new Set<string>();
  for (const art of study.articles) {
    if (art.workId) articlesByWorkSet.add(art.workId);
    for (const wid of art.workIds ?? []) if (wid) articlesByWorkSet.add(wid);
  }
  const renderWorkTopicsHtml = (workId: string) =>
    (topicsByWork.get(workId) ?? []).map(({ topic: tp, item }) => {
      const score = item.topicScore;
      const scoreLabel = score ? (tp.tierLabels?.[String(score) as '5'] || getRatingSemanticLabel(score)) : undefined;
      return `<div class="pn-topic-note-row">
        <button type="button" class="pn-topic-inline-link" data-open-topic-tier="${escapeHtml(tp.id)}">
          <span class="pn-topic-inline-prefix">${t('library.inThemePrefix')}</span>
          <strong class="pn-topic-inline-title">「${escapeHtml(tp.title)}」</strong>
          ${scoreLabel ? `<span class="pn-topic-inline-tier" data-tier="${score}" data-topic-score="${score}">${escapeHtml(scoreLabel)}</span>` : ''}
        </button>
        ${item.contextNote ? `<span class="pn-topic-inline-sep">—</span><span class="pn-topic-inline-note">${escapeHtml(item.contextNote)}</span>` : ''}
      </div>`;
    }).join('') || `<p class="pn-empty-hint">${t('library.noThemeListsYet')}</p>`;
  const stageTopicTitles = new Set((topicsByWork.get(stageWork.id) ?? []).map(({ topic }) => topic.title));
  const stageSystemTier = getSystemList(stageState);
  const stageTierLabel = stageSystemTier === 'archive'
    ? t('archive')
    : (stageState.rating ? (study.tierLabels?.[String(stageState.rating) as '5'] || getRatingSemanticLabel(stageState.rating) || t('saved')) : t('saved'));
  const stageStatusVal = sanitizeEditorialStatus(stageState.statusText) || sanitizeEditorialStatus(stageState.partContext);
  const stageCoverSrc = stageState.customCoverUrl || stageWork.coverUrl || makeEditorialCoverDataUri(cleanWorkTitle(localizedWorkTitle(stageWork)), stageState.category.toUpperCase());
  const nsfwLabels = { revealLabel: t('nsfw.veilRevealAria'), hideLabel: t('nsfw.veilHideAria') };
  const stageNsfw = isWorkNsfw(stageWork);
  const stageNc = buildNsfwCoverPresentation(stageNsfw, nsfwLabels);
  const { backdropSrc: stageBackdropSrc, hasDedicatedBackdrop: stageHasBackdrop } = resolveStageHeroBackdrop(stageState, stageWork, stageCoverSrc);
  const requestedTopicParam = model.requestedTopicParam || '';
  const activeTopicObj = requestedTopicParam
    ? study.topics.find(tp => tp.id === requestedTopicParam || tp.title === requestedTopicParam)
    : undefined;
  const activeTopicItemMap = activeTopicObj
    ? new Map(activeTopicObj.items.map(i => [i.workId, Number(i.topicScore ?? 0)]))
    : undefined;
  const tmTierList = (tier: number) => activeTopicItemMap
    ? visibleStudyStates.filter(st => activeTopicItemMap.get(st.workId) === tier)
    : visibleStudyStates.filter(st => getSystemList(st) === String(tier));
  const tmTier5States = tmTierList(5);
  const tmTier4States = tmTierList(4);
  const tmTier3States = tmTierList(3);
  const tmTier2States = tmTierList(2);
  const tmTier1States = tmTierList(1);
  const tmHasInitialOverflowRows = [tmTier5States, tmTier4States, tmTier3States, tmTier2States, tmTier1States].some(list => list.length > 8);
  const tmCandidatePoolStates = activeTopicItemMap
    ? visibleStudyStates.filter(st => activeTopicItemMap.has(st.workId) && ![1, 2, 3, 4, 5].includes(Number(activeTopicItemMap.get(st.workId) || 0)))
    : readyPoolStates;
  const tmHiddenPoolStates = activeTopicItemMap
    ? visibleStudyStates.filter(st => !activeTopicItemMap.has(st.workId))
    : [];
  const renderTmPosterCard = (st: DemoUserState, idx: number) => {
    const base = renderPosterCard(st, works, idx, { hideTierBadge: true, tierLabels: activeTopicObj?.tierLabels || study.tierLabels }).replace(
      '<article class="poster-card"',
      `<article class="poster-card" data-global-tier="${escapeHtml(getSystemList(st))}"`,
    );
    return isOwner ? injectTiermakerQuickBtn(base, st.workId) : base;
  };
  const getGlobalTierLabel = (tier: number) => study.tierLabels?.[String(tier) as '5'] || getRatingSemanticLabel(tier)!;
  const getTmTierLabel = (tier: number) => activeTopicObj
    ? (activeTopicObj.tierLabels?.[String(tier) as '5'] || getRatingSemanticLabel(tier)!)
    : getGlobalTierLabel(tier);
  const tierLenBucket = (label: string) => {
    const s = label.trim();
    if (/^[A-Za-z0-9]$/.test(s)) return 'letter';
    const n = Array.from(s).length;
    return n <= 1 ? '1' : n === 2 ? '2' : n <= 3 ? '3' : 'long';
  };
  const stageCatText = getCategoryBadgeLabel(stageState.category, stageState.subtype).trim();
  const stageCreatorText = localizedCreator(stageWork).trim();
  const stageUpdatedText = formatEditorialDate(stageState.updatedAt).trim();
  const showDotCreator = Boolean(stageCatText && stageCreatorText);
  const showDotUpdated = Boolean((stageCatText || stageCreatorText) && stageUpdatedText);
  const initialFilterEmpty = visibleStudyStates.length > 0 && !filteredStates.some(st => {
    const resType = resonanceKindOf(st);
    if (!isOwner && viewer && resonanceFilter !== 'all' && resonanceFilter !== resType) return false;
    if (activeTopicObj && !activeTopicObj.items.some(i => i.workId === st.workId)) return false;
    return true;
  });
  const initialSharedEmpty = Boolean(!isOwner && viewer && resonanceFilter === 'shared' && sharedStates.length === 0 && visibleStudyStates.length > 0);
  const canSwitchUnseen = Boolean(!isOwner && viewer && unseenStates.length > 0);
  const renderFilterEmptyHtml = (attr: string, resetAttr: string, unseenAttr: string) =>
    `<div class="pn-empty-stage pn-filter-empty-state" ${attr}${initialFilterEmpty ? '' : ' hidden'}><p class="pn-empty-stage-sub" data-filter-empty-msg data-default-msg="${escapeHtml(t('library.noMatchingWorks'))}" data-shared-msg="${escapeHtml(t('library.sharedEmptyHint'))}">${escapeHtml(initialSharedEmpty ? t('library.sharedEmptyHint') : t('library.noMatchingWorks'))}</p><div class="pn-empty-stage-actions">${canSwitchUnseen ? `<button type="button" class="tp-btn-solid tp-btn-sm" ${unseenAttr}${initialSharedEmpty ? '' : ' hidden'}>${escapeHtml(t('library.switchToUnseenCta'))}</button>` : ''}<button type="button" class="tp-btn-outline tp-btn-sm" ${resetAttr}>${t('library.viewAllWorks')}</button></div></div>`;
  const emptyStageHtml = isOwner
    ? `<div class="pn-empty-stage"><h3 class="serif-heading pn-empty-stage-title">${t('library.emptyTitle')}</h3><p class="pn-empty-stage-sub tp-desktop-only-ext">${t('library.emptyOwnerHint')}</p><p class="pn-empty-stage-sub tp-mobile-only-hint">${t('library.emptyMobileOwnerHint')}</p><div class="pn-empty-stage-actions"><button type="button" class="tp-btn-solid" data-open-add-work-dialog>+ ${t('wave2.addWork')}</button><a href="/extension.zip" class="tp-btn-outline tp-desktop-only-ext" download="touched-page-extension.zip">${t('downloadBrowserExtension')}</a><a href="/" class="tp-btn-outline">${t('discover')} →</a></div></div>`
    : `<div class="pn-empty-stage"><p class="pn-empty-stage-sub">${t('library.noWorksFound')}</p></div>`;
  const studyTopicsJson = JSON.stringify(study.topics.map(tp => ({
    id: tp.id,
    title: tp.title,
    ...(tp.tierLabels ? { tierLabels: tp.tierLabels } : {}),
    items: tp.items.map(i => ({
      workId: i.workId,
      topicScore: i.topicScore && i.topicScore >= 1 && i.topicScore <= 5 ? i.topicScore : null,
      ...(i.contextNote ? { contextNote: i.contextNote } : {}),
    })),
  })));
  const defaultTierLabelsJson = JSON.stringify({
    '5': getGlobalTierLabel(5),
    '4': getGlobalTierLabel(4),
    '3': getGlobalTierLabel(3),
    '2': getGlobalTierLabel(2),
    '1': getGlobalTierLabel(1),
    ready: t('saved'),
  });
  const activeTopicItemsByWork = activeTopicObj
    ? new Map(activeTopicObj.items.map((item, idx) => [item.workId, { item, idx }]))
    : undefined;
  const discoursePayload = buildDiscourseExportPayload({ study, works, origin: model.siteOrigin || 'https://touched.page' });
  const hasPublicExport = discoursePayload.items.length > 0;
  const mobileLibFilter = renderMobileLibraryFilterPopover({
    study,
    isOwner,
    hasViewer: Boolean(viewer),
    categoryFilter,
    resonanceFilter,
    activeTopicObj,
    visibleStudyStates,
    filteredStates,
    sharedStates,
    unseenStates,
    allStudyTags,
    getGlobalTierLabel,
  });
  return `
          <div data-np-tab-panel="library" data-discourse-export="${escapeHtml(JSON.stringify(discoursePayload))}" style="${activeProfileTab === 'library' ? '' : 'display:none;'}">

          <!-- Steam × Media Library Master-Detail Stage -->
          <section class="pn-workbench${visibleStudyStates.length === 0 ? ' is-empty-library' : ''}" data-library-view-panel="workbench" data-study-handle="${escapeHtml(study.handle)}" data-is-owner="${isOwner ? 'true' : 'false'}" data-study-topics="${escapeHtml(studyTopicsJson)}" style="${libraryView !== 'workbench' ? 'display:none;' : ''}" aria-label="${t('library.workbenchAria')}">
            <div class="pn-mobile-stream">
              ${visibleStudyStates.length === 0 ? '' : renderMobileToolbar({
                kind: 'library',
                searchExtraClass: 'tp-lib-mobile-search',
                filter: {
                  triggerAttr: 'data-mob-lib-filter-toggle',
                  badgeAttr: 'data-mob-lib-filter-count',
                  popoverId: 'pn-mob-lib-filter-popover',
                  label: t('sidebar.filterTitle'),
                  initialCount: mobileLibFilter.initialFilterCount,
                  popoverHtml: mobileLibFilter.popoverHtml,
                },
                actionsHtml: `${isOwner ? `<button type="button" class="tp-mobile-toolbar-btn pn-mob-action-btn tp-icon-btn" data-open-add-work-dialog title="${escapeHtml(t('wave2.addWork'))}" aria-label="${escapeHtml(t('wave2.addWork'))}">${MOBILE_TOOLBAR_PLUS_SVG}<span class="sr-only">${t('wave2.addWork')}</span></button>` : ''}${renderMobileLibraryMoreMenu({ handle: study.handle, isOwner, hasPublicExport, archiveCount: archiveStates.length })}`,
                search: {
                  inputAttr: 'data-mob-lib-search',
                  clearAttr: 'data-mob-lib-search-clear',
                  placeholder: t('wave2.mobSearchPlaceholder'),
                  clearLabel: t('common.close'),
                },
              })}
              <div class="pn-mobile-cards" data-default-tier-labels="${escapeHtml(defaultTierLabelsJson)}">
                ${visibleStudyStates.length === 0 ? emptyStageHtml : filteredStates.map((st, cardIdx) => {
                  const w = works[st.workId];
                  const fullWorkTitle = localizedWorkTitle(w) || st.workTitle;
                  const cleanedTitle = st.sortTitle || cleanWorkTitle(fullWorkTitle);
                   const cov = st.customCoverUrl || w?.coverUrl || makeEditorialCoverDataUri(cleanedTitle, st.category.toUpperCase());
                   const wNsfw = isWorkNsfw(w);
                   const nc = buildNsfwCoverPresentation(wNsfw, { ...nsfwLabels, compact: true });
                  const sysTier = getSystemList(st);
                  const tLabel = st.rating ? (getGlobalTierLabel(st.rating) ?? t('saved')) : t('saved');
                  const globalNoteQuote = splitReviewQuoteAndBody(st.summaryNote || '').quote;
                  const topicEntry = activeTopicItemsByWork?.get(st.workId)?.item;
                  const topicScoreNum = topicEntry && topicEntry.topicScore >= 1 && topicEntry.topicScore <= 5 ? topicEntry.topicScore : 0;
                  const dispTier = activeTopicObj && topicEntry ? (topicScoreNum ? String(topicScoreNum) : 'ready') : sysTier;
                  const dispTierLabel = activeTopicObj && topicEntry
                    ? (topicScoreNum ? (activeTopicObj.tierLabels?.[String(topicScoreNum) as '5'] || getGlobalTierLabel(topicScoreNum)) : t('saved'))
                    : tLabel;
                  const isTopicUnrated = Boolean(activeTopicObj && topicEntry && !topicScoreNum);
                  const dispNote = activeTopicObj && topicEntry && topicEntry.contextNote.trim()
                    ? splitReviewQuoteAndBody(topicEntry.contextNote).quote
                    : globalNoteQuote;
                  const stLabel = sanitizeEditorialStatus(st.statusText) || sanitizeEditorialStatus(st.partContext);
                  const stDate = formatEditorialDate(st.updatedAt);
                  const workTopics = (topicsByWork.get(st.workId) ?? []).map(({ topic }) => topic.id);
                  const isCollected = viewerWorkIds.has(st.workId);
                  const resType = resonanceKindOf(st);
                  const mobRightAction = isOwner
                    ? `<a href="/@${escapeHtml(study.handle)}/works/${escapeHtml(st.workId)}/edit" class="pn-mob-edit-trigger" aria-label="${t('library.editArchive')}"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg></a>`
                    : (!isOwner && viewer
                      ? (isCollected
                        ? `<span class="pn-mob-collected-tag" data-pn-collect-work="${escapeHtml(st.workId)}" data-collect-title="${escapeHtml(cleanedTitle)}" data-collect-surface="library" data-collected="true">✓ ${t('library.inMyLibShort')}</span>`
                        : `<button type="button" class="pn-mob-collect-btn" data-pn-collect-work="${escapeHtml(st.workId)}" data-collect-title="${escapeHtml(cleanedTitle)}" data-collect-surface="library" data-collected="false">+ ${t('library.collectShort')}</button>`)
                      : '');
                  const hideByRes = !isOwner && viewer && resonanceFilter !== 'all' && resonanceFilter !== resType;
                  const hideByTopic = Boolean(activeTopicObj && !workTopics.includes(activeTopicObj.id));
                  const mobSearchIndex = getAllWorkTitleAliases(w).join(' ');
                  return `<article class="pn-mobile-card" data-mob-orig-idx="${cardIdx}" data-mob-card-work="${escapeHtml(st.workId)}" data-mob-card-cat="${escapeHtml(st.category)}" data-mob-card-tier="${escapeHtml(sysTier)}" data-mob-global-tier="${escapeHtml(sysTier)}" data-mob-global-tier-label="${escapeHtml(tLabel)}" data-mob-global-note="${escapeHtml(globalNoteQuote)}" data-mob-card-topics="${escapeHtml(JSON.stringify(workTopics))}" data-mob-card-tags="${escapeHtml((st.tags || []).join(' '))}" data-mob-card-tags-json="${escapeHtml(JSON.stringify(st.tags || []))}" data-mob-card-status="${escapeHtml(stLabel)}" data-mob-card-resonance="${resType}" data-mob-search="${escapeHtml(mobSearchIndex)}"${hideByRes || hideByTopic ? ' style="display:none;"' : ''}>
                    <a href="/works/${escapeHtml(st.workId)}" class="pn-mob-cover${nc.wrapClass}"${nc.wrapAttrs}><img referrerpolicy="no-referrer" src="${escapeHtml(workImageUrl(cov, wNsfw))}" alt="${escapeHtml(fullWorkTitle)}" loading="lazy"${nc.imgAttrs} />${nc.veilHtml}</a>
                    <div class="pn-mob-body">
                      <div class="pn-mob-head">
                        <a href="/works/${escapeHtml(st.workId)}" class="pn-mob-title">${escapeHtml(cleanedTitle)}<span class="sr-only"> ${escapeHtml(fullWorkTitle)}</span></a>
                        ${mobRightAction}
                      </div>
                      <div class="pn-mob-submeta">
                        <span class="pn-mob-tier-badge${isTopicUnrated ? ' is-topic-unrated' : ''}" data-tier="${escapeHtml(dispTier)}" data-mob-card-tier-label>${escapeHtml(dispTierLabel)}</span>
                        ${isOwner && st.visibility === 'private' ? `<span class="tp-note-private-badge" data-work-visibility="private"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg><span>${escapeHtml(t('private'))}</span></span>` : ''}
                        <span class="pn-mob-meta-text" data-mob-card-meta data-updated-at="${escapeHtml(stDate)}">${escapeHtml(stLabel ? stLabel + ' · ' + stDate : stDate)}</span>
                      </div>
                      <p class="pn-mob-note" data-mob-card-note>${escapeHtml(dispNote)}</p>
                    </div>
                  </article>`;
                }).join('') + renderFilterEmptyHtml('data-mob-filter-empty', 'data-mob-filter-reset', 'data-mob-switch-unseen')}
              </div>
            </div>
            ${renderLibrarySidebar({
              study,
              isOwner,
              hasViewer: Boolean(viewer),
              libraryView,
              categoryFilter,
              resonanceFilter,
              activeTopicId: activeTopicObj?.id || '',
              visibleStudyStates,
              filteredStates,
              archiveStates,
              sharedStates,
              unseenStates,
              tier5States,
              tier4States,
              tier3States,
              archivedStates,
              readyPoolStates,
              tier2Count,
              tier1Count,
              timeBuckets,
              allStudyTags,
              getGlobalTierLabel,
              renderSidebarGroup,
            })}
            <div class="pn-stage" data-current-work-id="${escapeHtml(stageWork.id)}" data-empty-articles="${escapeHtml(`<p style="color:var(--tp-ink-muted);">${t('noPostsYet')}</p>`)}" data-empty-topics="${escapeHtml(`<p class="pn-empty-hint">${t('library.noThemeListsYet')}</p>`)}">
              ${visibleStudyStates.length === 0 ? emptyStageHtml : `${renderFilterEmptyHtml('data-pn-stage-filter-empty', 'data-pn-filter-reset', 'data-pn-switch-unseen')}<div class="pn-stage-content" data-pn-stage-content${initialFilterEmpty ? ' hidden' : ''}><div id="pn-stage-hero" class="pn-hero-banner" data-backdrop-mode="${stageHasBackdrop ? 'backdrop' : 'ambient'}">
                <div class="pn-hero-bg${stageNc.blurred ? ' is-nsfw-backdrop-blurred' : ''}" style="background-image:url(${escapeHtml(JSON.stringify(workImageUrl(stageBackdropSrc, stageNsfw)))});" aria-hidden="true"></div>
                <div class="pn-hero-shade" aria-hidden="true"></div>
                <div class="pn-hero-left">
                  <h2 id="pn-stage-title" class="serif-heading pn-stage-title">${escapeHtml(stageState.sortTitle || cleanWorkTitle(localizedWorkTitle(stageWork)))}<span class="sr-only"> ${escapeHtml(localizedWorkTitle(stageWork))}</span></h2>
                  <div class="pn-hero-meta-ribbon">
                    <span id="pn-stage-tier" class="np-ruby-badge" data-tier="${escapeHtml(stageSystemTier)}">${escapeHtml(stageTierLabel)}</span>
                    <span id="pn-stage-status" class="pn-meta-pill"${stageStatusVal ? '' : ' hidden'}>${escapeHtml(stageStatusVal)}</span>
                    <span id="pn-stage-cat" class="pn-meta-text"${stageCatText ? '' : ' hidden'}>${escapeHtml(stageCatText)}</span>
                    <span id="pn-stage-dot-creator" class="pn-meta-dot"${showDotCreator ? '' : ' hidden'}>${showDotCreator ? '·' : ''}</span>
                    <span id="pn-stage-creator" class="pn-meta-text"${stageCreatorText ? '' : ' hidden'}>${escapeHtml(stageCreatorText)}</span>
                    <span id="pn-stage-dot-updated" class="pn-meta-dot"${showDotUpdated ? '' : ' hidden'}>${showDotUpdated ? '·' : ''}</span>
                    <span id="pn-stage-updated" class="pn-meta-text"${stageUpdatedText ? '' : ' hidden'}>${escapeHtml(stageUpdatedText)}</span>
                  </div>
                  <div class="pn-hero-actions">
                    <a id="pn-stage-worklink" href="/works/${escapeHtml(stageWork.id)}" class="pn-btn-primary"><span>${t('library.openWorkPage')}</span><span aria-hidden="true">→</span></a>
                    ${isOwner ? `
                      <a id="pn-stage-editlink" href="/@${escapeHtml(study.handle)}/works/${escapeHtml(stageWork.id)}/edit" class="pn-btn-glass tp-icon-btn" title="${escapeHtml(t('library.editArchive'))}" aria-label="${escapeHtml(t('library.editArchive'))}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg><span class="sr-only">${t('library.editArchive')}</span></a>
                    ` : ''}
                    ${!isOwner && viewer ? `<button type="button" id="pn-stage-collect-btn" class="pn-btn-glass pn-stage-collect-btn" data-pn-collect-work="${escapeHtml(stageWork.id)}" data-collect-title="${escapeHtml(stageState.sortTitle || cleanWorkTitle(localizedWorkTitle(stageWork)))}" data-collect-surface="library" data-collected="${viewerWorkIds.has(stageWork.id) ? 'true' : 'false'}">${viewerWorkIds.has(stageWork.id) ? '✓ ' + t('library.inMyLibrary') : '+ ' + t('library.collectToMyLib')}</button>` : ''}
                    <span id="pn-stage-sources" class="pn-hero-sources"${stageWork.sourceRefs.length === 0 ? ' hidden' : ''}>${stageWork.sourceRefs.map((sr) => renderSourcePillHtml(sr)).join('')}</span>
                    ${isOwner ? `<span role="status" class="badge-mono badge-accent" data-pn-inline-feedback hidden></span>` : ''}
                  </div>
                </div>
                <div id="pn-stage-boxart-wrap" class="pn-hero-boxart-wrap${stageNc.wrapClass}"${stageNc.wrapAttrs}><img referrerpolicy="no-referrer" id="pn-stage-boxart" src="${escapeHtml(workImageUrl(stageCoverSrc, stageNsfw))}" alt="${escapeHtml(localizedWorkTitle(stageWork))}" class="pn-hero-boxart"${stageNc.imgAttrs} />${stageNc.veilHtml}</div>
              </div>

              <div class="pn-editorial-lead">
                ${renderStageReviewBlock(stageState.summaryNote)}
                <div class="pn-curation-strip">
                  <div id="pn-stage-topics" class="pn-curation-topics">${renderWorkTopicsHtml(stageWork.id)}</div>
                  <div id="pn-stage-tags" class="pill-bar pn-stage-tags-bar">${(stageState.tags || []).map((tag) => stageTopicTitles.has(tag) ? `<span class="sr-only">#${escapeHtml(tag)}</span>` : `<span class="pn-tag-chip"><a href="/pov/${encodeURIComponent(tag)}" class="badge-mono badge-topic">#${escapeHtml(tag)}</a></span>`).join('')}</div>
                </div>
              </div>

              <div class="pn-editorial-grid">
                <div class="pn-editorial-sec">
                  <div class="pn-sec-heading-row">
                    <h3 class="pn-sec-heading">${t('library.essaysHeading')}</h3>
                    ${isOwner ? `<a id="pn-stage-write-post-link" href="/@${escapeHtml(study.handle)}/blog/new?workId=${encodeURIComponent(stageWork.id)}" class="tp-link-muted tp-write-post-bridge">${t('workEdit.writeLongEssay')}</a>` : ''}
                  </div>
                  <div id="pn-stage-articles">${stageArticles(stageWork.id)}</div>
                </div>
              </div>
              </div>

              ${filteredStates.filter(st => articlesByWorkSet.has(st.workId) || topicsByWork.has(st.workId)).map(st => `<template id="pn-detail-${escapeHtml(st.workId)}"><div data-pn-detail-articles>${stageArticles(st.workId)}</div><div data-pn-detail-topics>${renderWorkTopicsHtml(st.workId)}</div></template>`).join('')}`}
            </div>
          </section>

          <section class="tm-workbench" data-library-view-panel="tiermaker" data-is-owner="${isOwner ? 'true' : 'false'}" style="${libraryView === 'tiermaker' ? '' : 'display:none;'}margin-bottom:1.25rem;" aria-label="${t('library.tiermakerRankings2')}">
            ${renderTiermakerToolbar({
              handle: study.handle,
              libraryView,
              isOwner,
              hasPublicExport,
              hasInitialOverflowRows: tmHasInitialOverflowRows,
              topics: study.topics,
              activeTopicId: activeTopicObj?.id,
            })}
            <div class="sr-only">
              <span>${t('library.tiermakerRankings2')}</span>
              <span>${t('library.collectionCategories')}</span>
            </div>

            <div data-shelf-mode-panel="tier" class="tm-studio-split ${isOwner ? '' : 'is-visitor-readonly'}">
              <div class="tm-board">
                <div class="tm-row" data-tier="5" data-tier-dropzone="5" style="${!isOwner && tmTier5States.length === 0 ? 'display:none;' : ''}">
                  <div class="tm-label tm-label-5">
                    <span class="tm-tier-name" data-default-label="${escapeHtml(getGlobalTierLabel(5))}" data-tier-len="${tierLenBucket(getTmTierLabel(5))}">${escapeHtml(getTmTierLabel(5))}</span>
                    <span class="tm-label-sub" data-tier-count>${tmTier5States.length} ${t('items')}</span>
                    <button type="button" class="tm-row-expand-btn" data-tm-row-toggle aria-expanded="false" ${tmTier5States.length <= 8 ? 'hidden' : ''} title="${t('library.expandRowsCollapseTo1Row')}"><span data-tm-row-toggle-label>${t('library.expand')}</span></button>
                  </div>
                  <div class="tm-track poster-grid">
                    ${tmTier5States.map((st, idx) => renderTmPosterCard(st, idx)).join('')}
                  </div>
                </div>

                <div class="tm-row" data-tier="4" data-tier-dropzone="4" style="${!isOwner && tmTier4States.length === 0 ? 'display:none;' : ''}">
                  <div class="tm-label tm-label-4">
                    <span class="tm-tier-name" data-default-label="${escapeHtml(getGlobalTierLabel(4))}" data-tier-len="${tierLenBucket(getTmTierLabel(4))}">${escapeHtml(getTmTierLabel(4))}</span>
                    <span class="tm-label-sub" data-tier-count>${tmTier4States.length} ${t('items')}</span>
                    <button type="button" class="tm-row-expand-btn" data-tm-row-toggle aria-expanded="false" ${tmTier4States.length <= 8 ? 'hidden' : ''} title="${t('library.expandRowsCollapseTo1Row')}"><span data-tm-row-toggle-label>${t('library.expand')}</span></button>
                  </div>
                  <div class="tm-track poster-grid">
                    ${tmTier4States.map((st, idx) => renderTmPosterCard(st, idx + 4)).join('')}
                  </div>
                </div>

                <div class="tm-row" data-tier="3" data-tier-dropzone="3" style="${!isOwner && tmTier3States.length === 0 ? 'display:none;' : ''}">
                  <div class="tm-label tm-label-3">
                    <span class="tm-tier-name" data-default-label="${escapeHtml(getGlobalTierLabel(3))}" data-tier-len="${tierLenBucket(getTmTierLabel(3))}">${escapeHtml(getTmTierLabel(3))}</span>
                    <span class="tm-label-sub" data-tier-count>${tmTier3States.length} ${t('items')}</span>
                    <button type="button" class="tm-row-expand-btn" data-tm-row-toggle aria-expanded="false" ${tmTier3States.length <= 8 ? 'hidden' : ''} title="${t('library.expandRowsCollapseTo1Row')}"><span data-tm-row-toggle-label>${t('library.expand')}</span></button>
                  </div>
                  <div class="tm-track poster-grid">
                    ${tmTier3States.map((st, idx) => renderTmPosterCard(st, idx + 8)).join('')}
                  </div>
                </div>
                ${([2, 1] as const).map(tier => { const list = tier === 2 ? tmTier2States : tmTier1States; const lbl = getTmTierLabel(tier); return `<div class="tm-row" data-tier="${tier}" data-tier-dropzone="${tier}" style="${!isOwner && list.length === 0 ? 'display:none;' : ''}"><div class="tm-label tm-label-${tier}"><span class="tm-tier-name" data-default-label="${escapeHtml(getGlobalTierLabel(tier))}" data-tier-len="${tierLenBucket(lbl)}">${escapeHtml(lbl)}</span><span class="tm-label-sub" data-tier-count>${list.length} ${t('items')}</span><button type="button" class="tm-row-expand-btn" data-tm-row-toggle aria-expanded="false" ${list.length <= 8 ? 'hidden' : ''} title="${t('library.expandRowsCollapseTo1Row')}"><span data-tm-row-toggle-label>${t('library.expand')}</span></button></div><div class="tm-track poster-grid">${list.map((st,i) => renderTmPosterCard(st,i)).join('')}</div></div>`; }).join('')}
              </div>

              ${isOwner ? `<!-- Right-Hand Puzzle-Stacked Unranked Pool Dock -->
              <aside class="tm-ready-pool" data-tier-dropzone="ready" aria-label="${t('library.readyPoolAria')}">
                <div class="tm-ready-header">
                  <div style="display:flex;align-items:center;gap:0.45rem;">
                    <span class="badge-mono badge-accent">${activeTopicObj ? t('library.candidatePoolForTopic') : t('library.unrankedSaved')}</span>
                    <span class="badge-mono" data-tier-count>${tmCandidatePoolStates.length} ${t('items')}</span>
                  </div>
                </div>
                <div class="tm-track poster-grid" data-empty-hint="${escapeHtml(t('library.allWorksRankedHint'))}">${tmCandidatePoolStates.map((st, idx) => renderTmPosterCard(st, idx)).join('')}</div>
              </aside>` : ''}
              <div data-tm-hidden-pool hidden style="display:none;">${tmHiddenPoolStates.map((st, idx) => renderTmPosterCard(st, idx)).join('')}</div>
            </div>
            ${renderTiermakerWave2Overlays(isOwner, getTmTierLabel)}
          </section>

          ${isOwner ? `<section class="pn-history-workbench" data-library-view-panel="inbox" style="${libraryView === 'inbox' ? '' : 'display:none;'}margin-bottom:1.25rem;" aria-label="${t('library.historyViewTitle')}">
            <div class="section-title-row">
              <div style="display:flex;align-items:center;gap:0.65rem;flex-wrap:wrap;">
                <a href="/@${escapeHtml(study.handle)}?tab=library" class="pill tp-icon-pill ${libraryView === 'workbench' ? 'is-active' : ''}" data-library-view-btn="workbench" title="${escapeHtml(t('library.backToLibrary'))}" aria-label="${escapeHtml(t('library.backToLibrary'))}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg><span class="sr-only">← ${t('library.backToLibrary')}</span></a>
                <h2 class="serif-heading pn-edit-heading">${t('sidebar.archiveLabel')} (<span data-inbox-count>${archiveStates.length}</span>)</h2>
              </div>
            </div>
            <p role="status" data-inbox-status hidden></p>
            <p class="sr-only">${t('library.historyViewSub')}</p>
            ${archiveStates.length === 0
              ? `<div class="pn-history-empty">${t('library.emptyHistory')}</div>`
              : `<div class="pn-history-list">
                ${archiveStates.map((st) => {
                  const w = works[st.workId];
                  const fullWorkTitle = localizedWorkTitle(w) || st.workTitle;
                  const cleanedTitle = st.sortTitle || cleanWorkTitle(fullWorkTitle);
                   const cov = st.customCoverUrl || w?.coverUrl || makeEditorialCoverDataUri(cleanedTitle, st.category.toUpperCase());
                   const wNsfw = isWorkNsfw(w);
                   const nc = buildNsfwCoverPresentation(wNsfw, { ...nsfwLabels, compact: true });
                  const ratingTier = st.rating ? String(st.rating) : 'ready';
                  const ratingLabel = st.rating ? (getGlobalTierLabel(st.rating) ?? t('saved')) : t('saved');
                  const rightAction = `<button type="button" class="pn-mob-edit-trigger pn-history-restore-btn" data-restore-to-lib="${escapeHtml(st.workId)}" title="${escapeHtml(t('library.moveToMainLib'))}" aria-label="${escapeHtml(t('library.moveToMainLib'))}"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></button><a href="/@${escapeHtml(study.handle)}/works/${escapeHtml(st.workId)}/edit" class="pn-mob-edit-trigger" aria-label="${t('library.editArchive')}"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg></a>`;
                  return `<article class="pn-history-row" data-inbox-work="${escapeHtml(st.workId)}">
                    <a href="/works/${escapeHtml(st.workId)}" class="pn-history-cover${nc.wrapClass}"${nc.wrapAttrs}><img referrerpolicy="no-referrer" src="${escapeHtml(workImageUrl(cov, wNsfw))}" alt="${escapeHtml(fullWorkTitle)}" loading="lazy"${nc.imgAttrs} />${nc.veilHtml}</a>
                    <div class="pn-history-main">
                      <div class="pn-history-top">
                        <a href="/works/${escapeHtml(st.workId)}" class="pn-history-title">${escapeHtml(cleanedTitle)}<span class="sr-only"> ${escapeHtml(fullWorkTitle)}</span></a>
                        <div class="pn-history-actions">${rightAction}</div>
                      </div>
                      <div class="pn-history-head">
                        <span class="np-ruby-badge" data-tier="${escapeHtml(ratingTier)}">${escapeHtml(ratingLabel)}</span>
                        ${st.visibility === 'private' ? `<span class="pn-meta-pill">${t('private')}</span>` : ''}
                        ${(sanitizeEditorialStatus(st.statusText) || sanitizeEditorialStatus(st.partContext)) ? `<span class="pn-history-status">${escapeHtml(sanitizeEditorialStatus(st.statusText) || sanitizeEditorialStatus(st.partContext))}</span>` : ''}
                        <span class="pn-history-date">${escapeHtml(formatEditorialDate(st.updatedAt))}</span>
                      </div>
                      <p class="pn-history-note">${escapeHtml(splitReviewQuoteAndBody(st.summaryNote || '').quote)}</p>
                    </div>
                  </article>`;
                }).join('')}
              </div>`}
          </section>` : ''}
          </div>
          ${isOwner ? renderAddWorkDialog(study.handle, study.tierLabels) : ''}
          ${renderEditConfirmDialog()}

`;
}
