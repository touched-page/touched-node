import { escapeHtml } from '@touched/widgets';
import type { DemoUserState, DemoUserStudy } from '../data.js';
import { getSystemList, t } from '../i18n.js';

export interface LibrarySidebarInput {
  study: DemoUserStudy;
  isOwner: boolean;
  hasViewer: boolean;
  libraryView: string;
  categoryFilter: string;
  resonanceFilter: string;
  activeTopicId?: string;
  requestedTagParam?: string;
  visibleStudyStates: DemoUserState[];
  filteredStates: DemoUserState[];
  archiveStates: DemoUserState[];
  sharedStates: DemoUserState[];
  unseenStates: DemoUserState[];
  tier5States: DemoUserState[];
  tier4States: DemoUserState[];
  tier3States: DemoUserState[];
  archivedStates: DemoUserState[];
  readyPoolStates: DemoUserState[];
  tier2Count: number;
  tier1Count: number;
  timeBuckets: Map<string, DemoUserState[]>;
  allStudyTags: string[];
  getGlobalTierLabel: (tier: number) => string;
  renderSidebarGroup: (groupTitle: string, list: DemoUserState[], defaultOpen?: boolean, compact?: boolean) => string;
}

const RANK_GRID_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/></svg>';
const ADD_PLUS_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
const SEARCH_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
const FILTER_SLIDERS_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>';
const ARCHIVE_BOX_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5" rx="1"/><line x1="10" y1="12" x2="14" y2="12"/></svg>';
const EDIT_PEN_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
const TOPIC_SHARE_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
const TOPIC_RANK_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>';
const NEW_TOPIC_PLUS_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';

export function renderLibrarySidebar(input: LibrarySidebarInput): string {
  const {
    study, isOwner, hasViewer, libraryView, categoryFilter, resonanceFilter,
    activeTopicId = '',
    requestedTagParam = '',
    visibleStudyStates, filteredStates, archiveStates, sharedStates, unseenStates,
    tier5States, tier4States, tier3States, archivedStates, readyPoolStates,
    tier2Count, tier1Count, timeBuckets, allStudyTags,
    getGlobalTierLabel, renderSidebarGroup,
  } = input;

  const handle = escapeHtml(study.handle);
  const tierCounts = new Map<string, number>([['5', 0], ['4', 0], ['3', 0], ['2', 0], ['1', 0], ['ready', 0]]);
  const catCounts = new Map<string, number>([['game', 0], ['screen', 0], ['book', 0], ['audio', 0]]);
  const tagCounts = new Map<string, number>();

  for (const st of visibleStudyStates) {
    const sys = getSystemList(st);
    if (tierCounts.has(sys)) tierCounts.set(sys, (tierCounts.get(sys) || 0) + 1);
    if (catCounts.has(st.category)) catCounts.set(st.category, (catCounts.get(st.category) || 0) + 1);
    for (const tg of st.tags || []) {
      tagCounts.set(tg, (tagCounts.get(tg) || 0) + 1);
    }
  }

  const sortedTags = allStudyTags
    .map((tag) => ({ tag, count: tagCounts.get(tag) || 0 }))
    .sort((a, b) => (b.count - a.count) || a.tag.localeCompare(b.tag));

  const validCatSelected = ['game', 'screen', 'book', 'audio'].includes(categoryFilter);
  const effectiveResonance =
    !isOwner && hasViewer && (resonanceFilter === 'shared' || resonanceFilter === 'unseen') ? resonanceFilter : 'all';
  const validResSelected = effectiveResonance !== 'all';
  const validTagSelected = Boolean(requestedTagParam && sortedTags.some((item) => item.tag === requestedTagParam));
  const initialFilterCount = (validCatSelected ? 1 : 0) + (activeTopicId ? 1 : 0) + (validResSelected ? 1 : 0) + (validTagSelected ? 1 : 0);
  const summaryTplAll = t('sidebar.filterSummaryAll', { total: '{total}' });
  const summaryTplActive = t('sidebar.filterSummaryActive', { selected: '{selected}', matched: '{matched}' });
  const initialSummaryText = initialFilterCount > 0
    ? t('sidebar.filterSummaryActive', { selected: initialFilterCount, matched: filteredStates.length })
    : t('sidebar.filterSummaryAll', { total: visibleStudyStates.length });

  const resonanceSectionHtml =
    !isOwner && hasViewer
      ? `<div class="pn-filter-section" data-pn-filter-resonance-sec>
          <div class="pn-filter-sec-label">${t('sidebar.filterResonance')}</div>
          <div class="pn-filter-pills" role="group" aria-label="${escapeHtml(t('sidebar.filterResonance'))}">
            <button type="button" class="pn-filter-pill${effectiveResonance === 'all' ? ' is-selected' : ''}" data-pn-filter-resonance="all" data-pn-resonance-btn="all" aria-pressed="${effectiveResonance === 'all' ? 'true' : 'false'}"><span>${t('all')}</span><span class="pn-filter-pill-count" data-pn-pill-count data-pn-res-count="all">${visibleStudyStates.length}</span></button>
            <button type="button" class="pn-filter-pill${effectiveResonance === 'shared' ? ' is-selected' : ''}${sharedStates.length === 0 && effectiveResonance !== 'shared' ? ' is-zero' : ''}" data-pn-filter-resonance="shared" data-pn-resonance-btn="shared" aria-pressed="${effectiveResonance === 'shared' ? 'true' : 'false'}"><span>${t('library.sharedTaste')}</span><span class="pn-filter-pill-count" data-pn-pill-count data-pn-res-count="shared">${sharedStates.length}</span></button>
            <button type="button" class="pn-filter-pill${effectiveResonance === 'unseen' ? ' is-selected' : ''}${unseenStates.length === 0 && effectiveResonance !== 'unseen' ? ' is-zero' : ''}" data-pn-filter-resonance="unseen" data-pn-resonance-btn="unseen" aria-pressed="${effectiveResonance === 'unseen' ? 'true' : 'false'}"><span>${t('library.unseenGems')}</span><span class="pn-filter-pill-count" data-pn-pill-count data-pn-res-count="unseen">${unseenStates.length}</span></button>
          </div>
        </div>`
      : '';

  const tierPillsHtml = ([
    ['5', getGlobalTierLabel(5)],
    ['4', getGlobalTierLabel(4)],
    ['3', getGlobalTierLabel(3)],
    ['2', getGlobalTierLabel(2)],
    ['1', getGlobalTierLabel(1)],
    ['ready', t('saved')],
  ] as const).map(([val, label]) => {
    const count = tierCounts.get(val) || 0;
    return `<button type="button" class="pn-filter-pill${count === 0 ? ' is-zero' : ''}" data-pn-filter-tier="${val}" data-default-label="${escapeHtml(label)}" aria-pressed="false"><span class="pn-filter-dot" data-tier="${val}" aria-hidden="true"></span><span data-pn-pill-label>${escapeHtml(label)}</span><span class="pn-filter-pill-count" data-pn-pill-count>${count}</span></button>`;
  }).join('');

  const catPillsHtml = ([
    ['game', t('library.games')],
    ['screen', t('library.screen')],
    ['book', t('library.books')],
    ['audio', t('library.audio')],
  ] as const).map(([val, label]) => {
    const count = catCounts.get(val) || 0;
    const isSel = categoryFilter === val;
    return `<button type="button" class="pn-filter-pill${isSel ? ' is-selected' : ''}${count === 0 && !isSel ? ' is-zero' : ''}" data-pn-filter-cat="${val}" aria-pressed="${isSel ? 'true' : 'false'}"><span>${escapeHtml(label)}</span><span class="pn-filter-pill-count" data-pn-pill-count>${count}</span></button>`;
  }).join('');

  const topicWorkSets = new Map(study.topics.map((tp) => [tp.id, new Set(tp.items.map((i) => i.workId))]));

  const topicsSectionHtml = study.topics.length > 0
    ? `<div class="pn-filter-section" data-pn-filter-topics-sec>
        <div class="pn-filter-sec-head">
          <div class="pn-filter-sec-label">${t('sidebar.filterThemes')}</div>
          ${isOwner ? `<button type="button" class="pn-filter-sec-action" data-open-manage-topics data-pc-filter-manage-topics title="${escapeHtml(t('topicPage.manageTopics'))}" aria-label="${escapeHtml(t('topicPage.manageTopics'))}">${escapeHtml(t('topicPage.manageShort'))}</button>` : ''}
        </div>
        <div class="pn-filter-pills pn-filter-topics-wrap">
          ${study.topics.map((tp) => {
            const tpSet = topicWorkSets.get(tp.id);
            const count = tpSet ? visibleStudyStates.filter((st) => tpSet.has(st.workId)).length : 0;
            const isSel = activeTopicId === tp.id;
            return `<button type="button" class="pn-filter-pill${isSel ? ' is-selected' : ''}${count === 0 && !isSel ? ' is-zero' : ''}" data-pn-filter-topic="${escapeHtml(tp.id)}" aria-pressed="${isSel ? 'true' : 'false'}"><span>${escapeHtml(tp.title)}</span><span class="pn-filter-pill-count" data-pn-pill-count>${count}</span></button>`;
          }).join('')}
        </div>
      </div>`
    : '';

  const tagsSectionHtml = sortedTags.length > 0
    ? `<div class="pn-filter-section pn-filter-tags-sec">
        <div class="pn-filter-sec-label">${t('sidebar.filterTags')}</div>
        <input type="search" class="pn-tag-search-input" data-pn-filter-tag-input placeholder="${escapeHtml(t('library.typeATagToFilter'))}" aria-label="${escapeHtml(t('library.typeATagToFilter'))}" />
        <div class="pn-filter-pills pn-tag-pills-wrap">
          ${sortedTags.map(({ tag, count }) => {
            const isSel = validTagSelected && requestedTagParam === tag;
            return `<button type="button" class="pn-filter-pill pn-filter-tag-pill${isSel ? ' is-selected' : ''}${count === 0 && !isSel ? ' is-zero' : ''}" data-pn-filter-tag="${escapeHtml(tag)}" aria-pressed="${isSel ? 'true' : 'false'}"><span>#${escapeHtml(tag)}</span><span class="pn-filter-pill-count" data-pn-pill-count>${count}</span></button>`;
          }).join('')}
        </div>
      </div>`
    : '';

  const emptyThemesFooterHtml = study.topics.length === 0 && isOwner
    ? `<div class="pn-filter-empty-themes-row"><span>${t('sidebar.noThemesHint')}</span><a href="/@${handle}/topics/new" class="pn-filter-new-theme-link">${escapeHtml(t('library.newThemeList'))}</a></div>`
    : '';

  const wrapGroupActions = (actionsHtml: string) =>
    actionsHtml ? `<span class="pn-group-actions">${actionsHtml}</span>` : '';
  const globalStates = visibleStudyStates.filter((st) => getSystemList(st) !== 'archive');
  const globalActions = wrapGroupActions(`${isOwner ? `<a href="/@${handle}/topics/global/edit" class="pn-topic-edit-link" title="${escapeHtml(t('topicEdit.editTitle'))}" aria-label="${escapeHtml(t('topicEdit.editTitle'))}">${EDIT_PEN_SVG}</a>` : ''}<span class="pn-topic-rank-link" data-open-topic-tier="" title="${escapeHtml(t('library.rankShort'))}" aria-label="${escapeHtml(t('library.rankShort'))}">${TOPIC_RANK_SVG}</span>`);

  const topicGroupsHtml = study.topics.map((tp) => {
    const tpSet = topicWorkSets.get(tp.id);
    const tpStates = tpSet ? visibleStudyStates.filter((st) => tpSet.has(st.workId)) : [];
    const topicActions = wrapGroupActions(`${isOwner ? `<button type="button" class="pn-topic-share-btn" data-copy-topic-url="/t/${escapeHtml(tp.id)}" title="${escapeHtml(t('topicPage.shareTopic'))}" aria-label="${escapeHtml(t('topicPage.shareTopic'))}">${TOPIC_SHARE_SVG}</button><a href="/@${handle}/topics/${escapeHtml(tp.id)}/edit" class="pn-topic-edit-link" title="${escapeHtml(t('topicEdit.editTitle'))}" aria-label="${escapeHtml(t('topicEdit.editTitle'))}">${EDIT_PEN_SVG}</a>` : `<a href="/t/${encodeURIComponent(tp.id)}" class="pn-topic-edit-link" title="${escapeHtml(t('topicPage.viewTopicPage'))}" aria-label="${escapeHtml(t('topicPage.viewTopicPage'))}">${TOPIC_SHARE_SVG}</a>`}<span class="pn-topic-rank-link" data-open-topic-tier="${escapeHtml(tp.id)}" title="${escapeHtml(t('library.rankShort'))}" aria-label="${escapeHtml(t('library.rankShort'))}">${TOPIC_RANK_SVG}</span>`);
    return `<div data-pn-topic-group="${escapeHtml(tp.id)}">${renderSidebarGroup(tp.title, tpStates, true, true).replace('</summary>', `${topicActions}</summary>`)}</div>`;
  }).join('');

  const tier2List = archivedStates.filter((st) => st.rating === 2);
  const tier1List = archivedStates.filter((st) => st.rating === 1);

  return `
            <div class="pn-sidebar">
              <div class="pn-sidebar-header">
                <div class="pn-sidebar-toprow">
                  <div class="pn-sidebar-heading">
                    <span class="pn-sidebar-title">${t('sidebar.libraryTitle')}</span>
                    <span class="pn-sidebar-count" data-pn-sidebar-total>${visibleStudyStates.length}</span>
                  </div>
                  <div class="pn-sidebar-actions">
                    <a href="/@${handle}?tab=library&view=tiermaker${activeTopicId ? `&topic=${encodeURIComponent(activeTopicId)}` : ''}" data-base-rank-href="/@${handle}?tab=library&view=tiermaker" class="pn-sidebar-rank-btn ${libraryView === 'tiermaker' ? 'is-active' : ''}" data-library-view-btn="tiermaker" title="${escapeHtml(t('library.tiermakerRankings'))}" aria-label="${escapeHtml(t('library.tiermakerRankings'))}">${RANK_GRID_SVG}<span>${t('library.rankShort')}</span></a>
                    ${isOwner ? `<a href="/works/search?from=library" class="pn-sidebar-add-btn" data-add-work-link title="${escapeHtml(t('wave2.addWork'))}" aria-label="${escapeHtml(t('wave2.addWork'))}">${ADD_PLUS_SVG}<span class="sr-only">${t('wave2.addWork')}</span></a>` : ''}
                  </div>
                </div>
                <div class="pn-sidebar-searchrow">
                  <div class="pn-search-box">
                    ${SEARCH_SVG}
                    <input type="search" data-pn-search placeholder="${escapeHtml(t('sidebar.searchWorksPlaceholder'))}" aria-label="${escapeHtml(t('sidebar.searchWorksPlaceholder'))}" />
                    <button type="button" class="pn-search-clear" data-pn-search-clear hidden aria-label="Clear">✕</button>
                  </div>
                  <button type="button" class="pn-filter-trigger${initialFilterCount > 0 ? ' is-active' : ''}" data-pn-filter-toggle aria-expanded="false" aria-controls="pn-filter-popover" title="${escapeHtml(t('sidebar.filterTitle'))}" aria-label="${escapeHtml(t('sidebar.filterTitle'))}">
                    ${FILTER_SLIDERS_SVG}
                    <span class="pn-filter-badge" data-pn-filter-count${initialFilterCount > 0 ? '' : ' hidden'}>${initialFilterCount}</span>
                  </button>
                  <div id="pn-filter-popover" class="pn-filter-popover" role="dialog" aria-label="${escapeHtml(t('sidebar.filterTitle'))}">
                    <div class="pn-filter-popover-head">
                      <div class="pn-filter-head-left">
                        <span class="pn-filter-popover-title">${t('sidebar.filterTitle')}</span>
                        <span class="pn-filter-summary-badge${initialFilterCount > 0 ? ' is-active' : ''}" data-pn-filter-summary data-tpl-all="${escapeHtml(summaryTplAll)}" data-tpl-active="${escapeHtml(summaryTplActive)}" data-total="${visibleStudyStates.length}">${escapeHtml(initialSummaryText)}</span>
                      </div>
                      <button type="button" class="pn-filter-reset-btn${initialFilterCount > 0 ? ' is-active' : ''}" data-pn-filter-reset${initialFilterCount > 0 ? '' : ' disabled'}>${t('library.reset')}</button>
                    </div>
                    <div class="pn-filter-body">
                      ${resonanceSectionHtml}
                      ${topicsSectionHtml}
                      <div class="pn-filter-section" data-pn-filter-rating-sec>
                        <div class="pn-filter-sec-label">${t('sidebar.filterRating')}</div>
                        <div class="pn-filter-pills">${tierPillsHtml}</div>
                      </div>
                      <div class="pn-filter-section" data-pn-filter-type-sec>
                        <div class="pn-filter-sec-label">${t('sidebar.filterType')}</div>
                        <div class="pn-filter-pills">${catPillsHtml}</div>
                      </div>
                      ${tagsSectionHtml}
                      ${emptyThemesFooterHtml}
                    </div>
                  </div>
                </div>
                <div class="pn-group-tabs" role="tablist">
                  <button type="button" class="pn-group-tab is-active" data-pn-group-mode="list" role="tab" aria-selected="true">${t('library.groupByRating')}</button>
                  <button type="button" class="pn-group-tab" data-pn-group-mode="topic" role="tab" aria-selected="false">${t('library.groupByTopic')}</button>
                  <button type="button" class="pn-group-tab" data-pn-group-mode="time" role="tab" aria-selected="false">${t('library.groupByTimeShort')}</button>
                </div>
              </div>

              <div class="pn-sidebar-scroll">
                <div data-pn-groups-panel="list">
                  <div data-pn-tier-group="5" data-default-label="${escapeHtml(getGlobalTierLabel(5))}" data-default-open="true" style="${!isOwner && tier5States.length === 0 ? 'display:none;' : ''}">${renderSidebarGroup(getGlobalTierLabel(5), tier5States, true)}</div>
                  <div data-pn-tier-group="4" data-default-label="${escapeHtml(getGlobalTierLabel(4))}" data-default-open="true" style="${!isOwner && tier4States.length === 0 ? 'display:none;' : ''}">${renderSidebarGroup(getGlobalTierLabel(4), tier4States, true)}</div>
                  <div data-pn-tier-group="3" data-default-label="${escapeHtml(getGlobalTierLabel(3))}" data-default-open="true" style="${!isOwner && tier3States.length === 0 ? 'display:none;' : ''}">${renderSidebarGroup(getGlobalTierLabel(3), tier3States, true)}</div>
                  <div data-pn-tier-group="2" data-default-label="${escapeHtml(getGlobalTierLabel(2))}" data-default-open="false" style="${!isOwner && tier2Count === 0 ? 'display:none;' : ''}">${renderSidebarGroup(getGlobalTierLabel(2), tier2List, false)}</div>
                  <div data-pn-tier-group="1" data-default-label="${escapeHtml(getGlobalTierLabel(1))}" data-default-open="false" style="${!isOwner && tier1Count === 0 ? 'display:none;' : ''}">${renderSidebarGroup(getGlobalTierLabel(1), tier1List, false)}</div>
                  <div data-pn-tier-group="ready" data-default-label="${escapeHtml(t('saved'))}" data-default-open="true" style="${!isOwner && readyPoolStates.length === 0 ? 'display:none;' : ''}">${renderSidebarGroup(t('saved'), readyPoolStates, true)}</div>
                  <div data-pn-topic-parked hidden style="display:none;"></div>
                </div>
                <div data-pn-groups-panel="topic" style="display:none;">
                  <div data-pn-topics-tree>
                    <div data-pn-topic-group="global">${renderSidebarGroup(t('library.globalRankings'), globalStates, false, true).replace('</summary>', `${globalActions}</summary>`)}</div>
                    ${topicGroupsHtml}
                    ${isOwner ? `<div class="pn-topics-tab-footer"><a href="/@${handle}/topics/new" class="pn-new-topic-inline-link" data-pn-new-topic-link>${NEW_TOPIC_PLUS_SVG}<span>${escapeHtml(t('topicEdit.newBtn').replace(/^\+\s*/, ''))}</span></a><button type="button" class="pn-manage-topics-inline-btn" data-open-manage-topics data-pc-tab-manage-topics title="${escapeHtml(t('topicPage.manageTopics'))}" aria-label="${escapeHtml(t('topicPage.manageTopics'))}">${escapeHtml(t('topicPage.manageShort'))}</button></div>` : ''}
                  </div>
                </div>
                <div data-pn-groups-panel="time" style="display:none;">
                  ${[...timeBuckets.entries()].map(([ymLabel, list]) => renderSidebarGroup(ymLabel, list, true, true)).join('')}
                </div>
                ${!isOwner && hasViewer ? `<div class="pn-sidebar-shared-empty" data-pn-sidebar-shared-empty${resonanceFilter === 'shared' && sharedStates.length === 0 ? '' : ' hidden'}><p>${escapeHtml(t('library.sharedEmptyHint'))}</p>${unseenStates.length > 0 ? `<button type="button" class="tp-btn-solid tp-btn-xs" data-pn-switch-unseen>${escapeHtml(t('library.switchToUnseenCta'))}</button>` : ''}</div>` : ''}
              </div>

              ${isOwner ? `<div class="pn-sidebar-footer">
                <a href="/@${handle}?tab=library&view=inbox" class="pn-sidebar-archive-link ${libraryView === 'inbox' ? 'is-active' : ''}" data-library-view-btn="inbox" title="${escapeHtml(t('library.historyViewTitle'))} (${archiveStates.length})">
                  <span class="pn-sidebar-archive-left">
                    ${ARCHIVE_BOX_SVG}
                    <span>${t('sidebar.archiveLabel')}</span>
                    <span class="pn-sidebar-archive-count">(${archiveStates.length})</span>
                  </span>
                  <span class="pn-sidebar-archive-arrow" aria-hidden="true">→</span>
                </a>
              </div>` : ''}
            </div>`;
}
