import { escapeHtml } from '@touched/widgets';
import type { DemoUserState, DemoUserStudy } from '../data.js';
import { getSystemList, t } from '../i18n.js';

export interface MobileLibraryFilterInput {
  study: DemoUserStudy;
  isOwner: boolean;
  hasViewer: boolean;
  categoryFilter: string;
  resonanceFilter: string;
  activeTopicObj?: DemoUserStudy['topics'][number];
  requestedTagParam?: string;
  visibleStudyStates: DemoUserState[];
  filteredStates: DemoUserState[];
  sharedStates: DemoUserState[];
  unseenStates: DemoUserState[];
  allStudyTags: string[];
  getGlobalTierLabel: (tier: number) => string;
}

export function renderMobileLibraryFilterPopover(input: MobileLibraryFilterInput): {
  popoverHtml: string;
  initialFilterCount: number;
} {
  const {
    study,
    isOwner,
    hasViewer,
    categoryFilter,
    resonanceFilter,
    activeTopicObj,
    requestedTagParam = '',
    visibleStudyStates,
    filteredStates,
    sharedStates,
    unseenStates,
    allStudyTags,
    getGlobalTierLabel,
  } = input;

  const activeTopicId = activeTopicObj?.id || '';
  const activeTopicMap = activeTopicObj
    ? new Map(
        activeTopicObj.items.map((item) => {
          const sc = Number(item.topicScore || 0);
          return [item.workId, sc >= 1 && sc <= 5 ? String(sc) : 'ready'] as const;
        }),
      )
    : null;

  const validCatSelected = ['game', 'screen', 'book', 'audio'].includes(categoryFilter);
  const validResSelected = !isOwner && hasViewer && (resonanceFilter === 'shared' || resonanceFilter === 'unseen');
  const validTagSelected = Boolean(requestedTagParam && allStudyTags.includes(requestedTagParam));
  const initialFilterCount =
    (activeTopicId ? 1 : 0) + (validCatSelected ? 1 : 0) + (validResSelected ? 1 : 0) + (validTagSelected ? 1 : 0);

  const sharedIdSet = new Set(sharedStates.map((st) => st.workId));
  const unseenIdSet = new Set(unseenStates.map((st) => st.workId));
  const resOf = (workId: string) => (sharedIdSet.has(workId) ? 'shared' : unseenIdSet.has(workId) ? 'unseen' : 'collected');
  const initialMatched = visibleStudyStates.filter((st) => {
    if (validCatSelected && st.category !== categoryFilter) return false;
    if (activeTopicMap && !activeTopicMap.has(st.workId)) return false;
    if (validTagSelected && !(st.tags || []).includes(requestedTagParam)) return false;
    if (validResSelected) {
      const res = resOf(st.workId);
      if (res !== resonanceFilter) return false;
    }
    return true;
  });

  const tierCounts = new Map<string, number>([['5', 0], ['4', 0], ['3', 0], ['2', 0], ['1', 0], ['ready', 0]]);
  const catCounts = new Map<string, number>([['game', 0], ['screen', 0], ['book', 0], ['audio', 0]]);
  const tagCounts = new Map<string, number>();

  for (const st of visibleStudyStates) {
    const res = resOf(st.workId);
    const matchRes = !validResSelected || res === resonanceFilter;
    const matchTopic = !activeTopicMap || activeTopicMap.has(st.workId);
    const matchCat = !validCatSelected || st.category === categoryFilter;
    if (matchRes && matchTopic && matchCat) {
      const effTier = activeTopicMap ? activeTopicMap.get(st.workId) || '' : getSystemList(st);
      if (tierCounts.has(effTier)) tierCounts.set(effTier, (tierCounts.get(effTier) || 0) + 1);
    }
    if (matchRes && matchTopic) {
      if (catCounts.has(st.category)) catCounts.set(st.category, (catCounts.get(st.category) || 0) + 1);
    }
    if (matchRes && matchTopic && matchCat) {
      for (const tg of st.tags || []) {
        tagCounts.set(tg, (tagCounts.get(tg) || 0) + 1);
      }
    }
  }

  const sortedTags = allStudyTags
    .map((tag) => ({ tag, count: tagCounts.get(tag) || 0 }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));

  const summaryTplAll = t('sidebar.filterSummaryAll', { total: '{total}' });
  const summaryTplActive = t('sidebar.filterSummaryActive', { selected: '{selected}', matched: '{matched}' });
  const initialSummaryText =
    initialFilterCount > 0
      ? t('sidebar.filterSummaryActive', {
          selected: initialFilterCount,
          matched: initialMatched.length,
        })
      : t('sidebar.filterSummaryAll', { total: visibleStudyStates.length });

  const topicsSectionHtml =
    study.topics.length > 0
      ? `<div class="pn-filter-section" data-mob-filter-topics-sec>
          <div class="pn-filter-sec-label">${t('sidebar.filterThemes')}</div>
          <div class="pn-filter-pills pn-filter-topics-wrap">
            ${study.topics
              .map((tp) => {
                const count = visibleStudyStates.filter((st) => tp.items.some((i) => i.workId === st.workId)).length;
                const isSel = activeTopicId === tp.id;
                return `<button type="button" class="pn-filter-pill${isSel ? ' is-selected' : ''}${count === 0 && !isSel ? ' is-zero' : ''}" data-mob-filter-topic="${escapeHtml(tp.id)}" aria-pressed="${isSel ? 'true' : 'false'}"><span>${escapeHtml(tp.title)}</span><span class="pn-filter-pill-count" data-mob-pill-count>${count}</span></button>`;
              })
              .join('')}
          </div>
        </div>`
      : '';

  const tierPillsHtml = (
    [
      ['5', getGlobalTierLabel(5)],
      ['4', getGlobalTierLabel(4)],
      ['3', getGlobalTierLabel(3)],
      ['2', getGlobalTierLabel(2)],
      ['1', getGlobalTierLabel(1)],
      ['ready', t('saved')],
    ] as const
  )
    .map(([val, defLabel]) => {
      const displayLabel =
        activeTopicObj && val !== 'ready' && activeTopicObj.tierLabels?.[val]
          ? activeTopicObj.tierLabels[val]!
          : defLabel;
      const count = tierCounts.get(val) || 0;
      return `<button type="button" class="pn-filter-pill${count === 0 ? ' is-zero' : ''}" data-mob-filter-tier="${val}" data-default-label="${escapeHtml(defLabel)}" aria-pressed="false"><span class="pn-filter-dot" data-tier="${val}" aria-hidden="true"></span><span data-mob-pill-label>${escapeHtml(displayLabel)}</span><span class="pn-filter-pill-count" data-mob-pill-count>${count}</span></button>`;
    })
    .join('');

  const catPillsHtml = (
    [
      ['game', t('library.games')],
      ['screen', t('library.screen')],
      ['book', t('library.books')],
      ['audio', t('library.audio')],
    ] as const
  )
    .map(([val, label]) => {
      const count = catCounts.get(val) || 0;
      const isSel = categoryFilter === val;
      return `<button type="button" class="pn-filter-pill${isSel ? ' is-selected' : ''}${count === 0 && !isSel ? ' is-zero' : ''}" data-mob-filter-cat="${val}" aria-pressed="${isSel ? 'true' : 'false'}"><span>${escapeHtml(label)}</span><span class="pn-filter-pill-count" data-mob-pill-count>${count}</span></button>`;
    })
    .join('');

  const resonanceSectionHtml =
    !isOwner && hasViewer
      ? `<div class="pn-filter-section" data-mob-filter-resonance-sec>
          <div class="pn-filter-sec-label">${t('sidebar.filterResonance')}</div>
          <div class="pn-filter-pills">
            <button type="button" class="pn-filter-pill${resonanceFilter === 'shared' ? ' is-selected' : ''}${sharedStates.length === 0 && resonanceFilter !== 'shared' ? ' is-zero' : ''}" data-mob-filter-resonance="shared" aria-pressed="${resonanceFilter === 'shared' ? 'true' : 'false'}"><span>${t('library.sharedTaste')}</span><span class="pn-filter-pill-count" data-mob-pill-count>${sharedStates.length}</span></button>
            <button type="button" class="pn-filter-pill${resonanceFilter === 'unseen' ? ' is-selected' : ''}${unseenStates.length === 0 && resonanceFilter !== 'unseen' ? ' is-zero' : ''}" data-mob-filter-resonance="unseen" aria-pressed="${resonanceFilter === 'unseen' ? 'true' : 'false'}"><span>${t('library.unseenGems')}</span><span class="pn-filter-pill-count" data-mob-pill-count>${unseenStates.length}</span></button>
          </div>
        </div>`
      : '';

  const MOBILE_TAG_SEARCH_MIN = 6;
  const tagSearchHtml =
    sortedTags.length >= MOBILE_TAG_SEARCH_MIN
      ? `<input type="search" class="pn-tag-search-input" data-mob-filter-tag-input placeholder="${escapeHtml(t('library.typeATagToFilter'))}" aria-label="${escapeHtml(t('library.typeATagToFilter'))}" />`
      : '';

  const tagsSectionHtml =
    sortedTags.length > 0
      ? `<div class="pn-filter-section pn-filter-tags-sec" data-mob-filter-tags-sec>
          <div class="pn-filter-sec-label">${t('sidebar.filterTags')}</div>
          ${tagSearchHtml}
          <div class="pn-filter-pills pn-tag-pills-wrap">
            ${sortedTags
              .map(({ tag, count }) => {
                const isSel = validTagSelected && requestedTagParam === tag;
                return `<button type="button" class="pn-filter-pill pn-filter-tag-pill${isSel ? ' is-selected' : ''}${count === 0 && !isSel ? ' is-zero' : ''}" data-mob-filter-tag="${escapeHtml(tag)}" aria-pressed="${isSel ? 'true' : 'false'}"><span>#${escapeHtml(tag)}</span><span class="pn-filter-pill-count" data-mob-pill-count>${count}</span></button>`;
              })
              .join('')}
          </div>
        </div>`
      : '';

  const popoverHtml = `<div id="pn-mob-lib-filter-popover" class="pn-filter-popover tp-mob-filter-popover" data-mob-lib-filter-popover role="dialog" tabindex="-1" aria-label="${escapeHtml(t('sidebar.filterTitle'))}">
      <div class="pn-filter-popover-head">
        <div class="pn-filter-head-left">
          <span class="pn-filter-popover-title">${t('sidebar.filterTitle')}</span>
          <span class="pn-filter-summary-badge${initialFilterCount > 0 ? ' is-active' : ''}" data-mob-lib-filter-summary data-tpl-all="${escapeHtml(summaryTplAll)}" data-tpl-active="${escapeHtml(summaryTplActive)}" data-total="${visibleStudyStates.length}">${escapeHtml(initialSummaryText)}</span>
        </div>
        <button type="button" class="pn-filter-reset-btn${initialFilterCount > 0 ? ' is-active' : ''}" data-mob-filter-reset${initialFilterCount > 0 ? '' : ' disabled'}>${t('library.reset')}</button>
      </div>
      <div class="pn-filter-body">
        ${resonanceSectionHtml}
        ${topicsSectionHtml}
        <div class="pn-filter-section" data-mob-filter-rating-sec>
          <div class="pn-filter-sec-label">${t('sidebar.filterRating')}</div>
          <div class="pn-filter-pills">${tierPillsHtml}</div>
        </div>
        <div class="pn-filter-section" data-mob-filter-type-sec>
          <div class="pn-filter-sec-label">${t('sidebar.filterType')}</div>
          <div class="pn-filter-pills">${catPillsHtml}</div>
        </div>
        ${tagsSectionHtml}
      </div>
    </div>`;

  void filteredStates;
  return { popoverHtml, initialFilterCount };
}
