import { escapeHtml } from '@touched/widgets';
import {
  normalizeTopicVisibility,
  type DemoTopic,
  type DemoUserStudy,
  type DemoWork,
} from '../data.js';
import {
  cleanWorkTitle,
  currentLocale,
  getBaseRatingSemanticLabel,
  getCategoryBadgeLabel,
  getRatingSemanticLabel,
  getSystemList,
  localizedWorkTitle,
  t,
  withDisplayContext,
} from '../i18n.js';
import { isWorkNsfw, renderNsfwBadgeHtml, shouldBlurNsfwCover } from '../utils/nsfw.js';
import {
  resolvePersonalCategory,
  resolvePersonalNsfw,
  resolvePersonalSubtype,
  resolvePersonalTitle,
} from '../utils/personal-overlay.js';
import { renderPageLayout, type CustomSpaceTabItem, type RenderDisplayContext } from '../layout.js';
import { renderWorkCoverImg, resolveWorkCoverUrl } from './work-cover.js';
import { currentPersonalNodeState } from '../utils/auth-path.js';
import { sanitizeEditorialStatus } from '../utils/format-editorial.js';
import { resolveTopicEditReturnContext } from '../utils/return-context.js';
import {
  REVIEW_NOTE_MAX_WEIGHT,
  TIER_LABEL_MAX_WEIGHT,
  TOPIC_CONTEXT_NOTE_MAX,
  TOPIC_DESC_MAX,
  TOPIC_TITLE_MAX,
} from '../utils/limits.js';
import { renderEditConfirmDialog } from './work-edit.view.js';
import { getAllWorkTitleAliases } from '../utils/work-titles.js';

export interface TopicEditViewModel {
  display: RenderDisplayContext;
  handle: string;
  study: DemoUserStudy;
  works: Record<string, DemoWork>;
  topic?: DemoTopic;
  preselectWorkId?: string;
  from?: string;
  referer?: string;
  requestOrigin?: string;
}

export function renderTopicEditPage(vm: TopicEditViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { handle, study, works, topic, preselectWorkId = '' } = vm;
    const isGlobalTopic = Boolean(topic?.isSystem || topic?.id === 'global');
    const topicVisibility = normalizeTopicVisibility(topic?.visibility);
    const shareLinkSvg =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
    const mainLibStates = isGlobalTopic
      ? (study?.states ?? [])
      : (study?.states ?? []).filter((st) => getSystemList(st) !== 'archive');
    const returnCtx = resolveTopicEditReturnContext({
      from: vm.from,
      referer: vm.referer,
      requestOrigin: vm.requestOrigin,
      handle,
      topicId: topic?.id,
      isGlobalTopic,
      isPersonalNode: Boolean(currentPersonalNodeState()),
    });
    const backHref = returnCtx.href;
    const customSpaceTabs: CustomSpaceTabItem[] = [
      {
        id: 'return',
        label: returnCtx.label,
        href: returnCtx.href,
        active: false,
        attrs: `data-pill-return-link="topic-edit" data-return-kind="${escapeHtml(returnCtx.kind)}"`,
      },
      {
        id: returnCtx.kind === 'topic' ? 'edit' : 'topic',
        label: returnCtx.activeLabel,
        active: true,
        attrs: 'aria-current="page" data-topic-edit-pill-current',
      },
    ];
    const formAction = topic
      ? `/@${escapeHtml(handle)}/topics/${escapeHtml(topic.id)}/edit`
      : `/@${escapeHtml(handle)}/topics`;

    const preparedWorks = mainLibStates.map((st) => {
      const w = works[st.workId];
    const fullTitle = localizedWorkTitle(w) || st.workTitle;
    const cleanTitle = resolvePersonalTitle(st, cleanWorkTitle(fullTitle));
    const effCat = resolvePersonalCategory(st, w);
    const effSubtype = resolvePersonalSubtype(st, w);
    const effNsfw = resolvePersonalNsfw({ state: st, work: w, isOwner: true });
    const resolvedCov = resolveWorkCoverUrl({ customCoverUrl: st.customCoverUrl, coverUrl: w?.coverUrl, isOwner: true, fallbackTitle: cleanTitle, fallbackCategory: effCat, isNsfw: effNsfw, noProxy: isWorkNsfw(w) });
    const cov = resolvedCov.rawUrl;
    const covSrc = resolvedCov.src;
    const noProxy = resolvedCov.noProxy;
    const member = topic?.items.find((i) => i.workId === st.workId);
    const isChecked = Boolean(member) || (!topic && preselectWorkId === st.workId);
    const ratingTier = st.rating ? String(st.rating) : 'ready';
    const tierLabel = st.rating
      ? (getRatingSemanticLabel(st.rating) ?? t('saved'))
      : t('saved');
    const statusVal = sanitizeEditorialStatus(st.statusText) || sanitizeEditorialStatus(st.partContext);
    const catLabel = getCategoryBadgeLabel(effCat, effSubtype);
    const searchTitle = `${cleanTitle} ${getAllWorkTitleAliases(w).join(' ')}`.toLowerCase();
    return {
      st,
      cleanTitle,
      searchTitle,
      effCat,
      cov,
      covSrc,
      nsfw: effNsfw,
      noProxy,
      member,
      isChecked,
      ratingTier,
      tierLabel,
      statusVal,
      catLabel,
    };
  });

  const selectedWorks = preparedWorks.filter((item) => item.isChecked);
  const renderTopicThumbImg = (item: (typeof preparedWorks)[number]) =>
    renderWorkCoverImg({ src: item.covSrc, alt: item.cleanTitle, loading: 'lazy', className: item.nsfw && shouldBlurNsfwCover() ? 'is-nsfw-thumb-blur' : undefined, isNsfw: item.nsfw, noProxy: item.noProxy });
  const collageSlotsHtml = [0, 1, 2, 3]
    .map((idx) => {
      const sel = selectedWorks[idx];
      if (sel) {
        return `<div class="pn-topic-collage-slot">${renderTopicThumbImg(sel)}</div>`;
      }
      return `<div class="pn-topic-collage-slot is-empty" aria-hidden="true"></div>`;
    })
    .join('');

  const filterPills: Array<[string, string]> = [
    ['all', t('all')],
    ['selected', t('topicEdit.selectedFilter')],
    ['game', t('games')],
    ['screen', t('screen')],
    ['book', t('books')],
    ['audio', t('audio')],
  ];

  const topicActionsHtml = topic
    ? `<div class="pn-topic-edit-actions-bar">
                ${
                  !isGlobalTopic
                    ? `<button type="button" class="pill tp-icon-pill tp-icon-btn" data-copy-topic-url="/t/${escapeHtml(topic.id)}" title="${escapeHtml(t('topicPage.shareTopic'))}" aria-label="${escapeHtml(t('topicPage.shareTopic'))}">${shareLinkSvg}<span class="sr-only">${escapeHtml(t('topicPage.shareTopic'))}</span></button>
                       <a href="/t/${escapeHtml(topic.id)}" class="pill">${escapeHtml(t('topicPage.viewTopicPage'))}</a>`
                    : ''
                }
                <a href="/@${escapeHtml(handle)}?tab=library&view=tiermaker&topic=${escapeHtml(topic.id)}" class="pill pn-topic-tiermaker-link" data-topic-tiermaker-link>${t('library.tiermakerRankings')}</a>
              </div>`
    : '';

  const bodyHtml = `
    <div class="pn-edit-shell">
      <h1 class="sr-only">${topic ? t('topicEdit.editTitle') : t('topicEdit.newTitle')}</h1>

      <form id="pn-topic-edit-form" method="POST" action="${formAction}" class="pn-topic-studio-layout" data-topic-edit-form data-topic-mobile-tab="basics">
        <input type="hidden" name="returnTo" value="${escapeHtml(backHref)}" />

        <header class="pn-topic-card-bar tp-mobile-smart-sticky" data-topic-edit-bar data-mobile-smart-sticky>
          <div class="pn-topic-card-tabs pn-edit-card-tabs" role="tablist" aria-label="${escapeHtml(topic ? t('topicEdit.editTitle') : t('topicEdit.newTitle'))}" data-topic-edit-tablist>
            <button type="button" class="pn-edit-card-tab is-active" role="tab" aria-selected="true" data-topic-edit-tab="basics">${escapeHtml(t('topicEdit.tabBasics'))}</button>
            <button type="button" class="pn-edit-card-tab" role="tab" aria-selected="false" data-topic-edit-tab="works">${escapeHtml(t('topicEdit.tabWorks'))}<span class="pn-topic-tab-count" data-topic-tab-count>${selectedWorks.length}</span></button>
          </div>
          <div class="pn-topic-card-bar-actions">
            <button type="submit" name="afterSave" value="library" class="tp-btn-solid tp-btn-sm pn-topic-save-only-btn" data-topic-save-only-btn>${t('save')}</button>
            <button type="submit" name="afterSave" value="tiermaker" class="tp-btn-outline tp-btn-sm pn-topic-save-rank-btn" data-topic-save-rank-btn>${t('topicEdit.createAndRank')}</button>
          </div>
        </header>

        <aside class="pn-topic-studio-sidebar">
          <div class="pn-topic-collage-wrap">
            <div class="pn-topic-collage" data-topic-collage>
              ${collageSlotsHtml}
            </div>
            <span class="pn-topic-count-pill" data-topic-selected-count data-unit="${escapeHtml(t('items'))}">${selectedWorks.length} ${escapeHtml(t('items'))}</span>
          </div>

          <div class="pn-topic-studio-fields">
            <label class="pn-edit-field">
              <span class="pn-edit-label">${t('topicEdit.titleLabel')}</span>
              <input type="text" name="title" required maxlength="${TOPIC_TITLE_MAX}" ${isGlobalTopic ? 'readonly' : ''} value="${escapeHtml(topic?.title || '')}" placeholder="${t('topicEdit.titlePlaceholder')}" class="pn-edit-input" />
            </label>

            ${isGlobalTopic ? '' : `<label class="pn-edit-field">
              <span class="pn-edit-label">${t('topicEdit.descLabel')}</span>
              <textarea name="description" rows="4" maxlength="${TOPIC_DESC_MAX}" placeholder="${t('topicEdit.descPlaceholder')}" class="pn-edit-textarea">${escapeHtml(topic?.description || '')}</textarea>
            </label>
            <div class="pn-edit-field" data-topic-visibility-field>
              <span class="pn-edit-label">${escapeHtml(t('topicPage.visibilityLabel'))}</span>
              <div class="tp-topic-vis-group" role="radiogroup" aria-label="${escapeHtml(t('topicPage.visibilityLabel'))}">
                ${(
                  [
                    ['public', t('topicPage.visPublic'), t('topicPage.visPublicHint')],
                    ['unlisted', t('topicPage.visUnlisted'), t('topicPage.visUnlistedHint')],
                    ['private', t('topicPage.visPrivate'), t('topicPage.visPrivateHint')],
                  ] as const
                )
                  .map(
                    ([val, label, hint]) => `<label class="tp-topic-vis-option" data-topic-vis-opt="${val}">
                  <input type="radio" name="visibility" value="${val}" ${topicVisibility === val ? 'checked' : ''} />
                  <span class="tp-topic-vis-copy">
                    <span class="tp-topic-vis-title">${escapeHtml(label)}</span>
                    <span class="tp-topic-vis-hint">${escapeHtml(hint)}</span>
                  </span>
                </label>`,
                  )
                  .join('')}
              </div>
            </div>`}

            <div class="pn-edit-field pn-topic-tier-labels-field">
              <div class="pn-topic-tier-labels-head">
                <span class="pn-edit-label">${t('topicEdit.tierLabelsTitle')}</span>
                <div class="pn-tier-preset-pills" role="group" aria-label="${t('topicEdit.tierLabelsTitle')}">
                  <button type="button" class="pn-tier-preset-pill" data-tier-preset="default">${t('topicEdit.presetDefault')}</button>
                  <button type="button" class="pn-tier-preset-pill" data-tier-preset="literary">${t('topicEdit.presetLiterary')}</button>
                  ${currentLocale().startsWith('zh')
                    ? `<button type="button" class="pn-tier-preset-pill" data-tier-preset="sd">${t('topicEdit.presetSD')}</button>`
                    : `<button type="button" class="pn-tier-preset-pill" data-tier-preset="hang">${t('topicEdit.presetHang')}</button>`}
                </div>
              </div>
              <div class="pn-tier-label-edit-list">
                ${(['5', '4', '3', '2', '1'] as const)
                  .map((r) => {
                    const defLabel = getBaseRatingSemanticLabel(Number(r)) || '';
                    const curLabel = (isGlobalTopic ? study?.tierLabels?.[r] : topic?.tierLabels?.[r]) || defLabel;
                    return `<label class="pn-tier-label-edit-row">
                      <span class="pn-tier-dot" data-tier="${r}">${r}</span>
                      <input type="text" name="tierLabel_${r}" maxlength="${TIER_LABEL_MAX_WEIGHT}" value="${escapeHtml(curLabel)}" placeholder="${escapeHtml(defLabel)}" class="pn-edit-input pn-tier-label-input" data-tier-label-input="${r}" data-default-label="${escapeHtml(defLabel)}" />
                    </label>`;
                  })
                  .join('')}
              </div>
            </div>
          </div>
        </aside>

        <div class="pn-topic-studio-main">
          <div class="pn-topic-picker-head">
            <div class="pn-topic-picker-titles">
              <h2 class="pn-topic-picker-title">${t('topicEdit.worksLabel')}</h2>
              ${topicActionsHtml}
            </div>
            <div class="pn-topic-picker-controls">
              <input type="search" class="pn-edit-input pn-topic-search-input" data-topic-work-search placeholder="${t('library.searchByTitleOrTag')}" aria-label="${t('library.searchByTitleOrTag')}" />
              <div class="pn-topic-filter-pills" role="group" aria-label="${t('filter')}">
                ${filterPills
                  .map(
                    ([val, label], idx) =>
                      `<button type="button" class="pn-topic-filter-pill ${idx === 0 ? 'is-active' : ''}" data-topic-work-filter="${val}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${escapeHtml(label)}</button>`,
                  )
                  .join('')}
              </div>
            </div>
          </div>

          <div class="pn-topic-work-grid">
            ${preparedWorks
              .map(
                (item) => {
                  const { st, cleanTitle, searchTitle, effCat, cov, covSrc, nsfw, noProxy, member, isChecked, ratingTier, tierLabel, statusVal, catLabel } = item;
                  return `<div class="pn-topic-work-card ${isChecked ? 'is-selected' : ''}" data-topic-work-card data-work-category="${escapeHtml(effCat)}" data-work-title="${escapeHtml(searchTitle)}" data-work-cover="${escapeHtml(noProxy ? covSrc : cov)}" data-work-nsfw="${nsfw}">
                  <label class="pn-topic-work-card-head">
                    <span class="pn-topic-work-thumb">
                       ${renderTopicThumbImg(item)}
                    </span>
                    <span class="pn-topic-work-info">
                       <strong class="pn-topic-work-title">${escapeHtml(cleanTitle)}</strong>${renderNsfwBadgeHtml(nsfw)}
                      <span class="pn-topic-work-meta">
                        <span class="np-ruby-badge" data-tier="${escapeHtml(ratingTier)}">${escapeHtml(tierLabel)}</span>
                        <span class="pn-topic-work-cat">${escapeHtml(catLabel)}</span>
                        ${statusVal ? `<span class="pn-topic-work-status">${escapeHtml(statusVal)}</span>` : ''}
                      </span>
                    </span>
                    <input type="checkbox" name="workIds" value="${escapeHtml(st.workId)}" ${isChecked ? 'checked' : ''} data-topic-membership-toggle />
                    <span class="pn-topic-check-badge" aria-hidden="true">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    </span>
                  </label>
                  <input type="hidden" name="topicScore_${escapeHtml(st.workId)}" value="${member?.topicScore ?? 0}" />
                  <div class="pn-topic-work-card-curation">
                    <input type="text" name="topicNote_${escapeHtml(st.workId)}" maxlength="${isGlobalTopic ? REVIEW_NOTE_MAX_WEIGHT : TOPIC_CONTEXT_NOTE_MAX}" value="${escapeHtml(member?.contextNote || '')}" placeholder="${t('library.themeNote')}" class="pn-edit-input" />
                  </div>
                </div>`;
                },
              )
              .join('')}
          </div>
        </div>
        ${
          topic && !topic.isSystem
            ? `<footer class="pn-edit-footer pn-topic-edit-footer" data-topic-edit-footer>
          <button type="submit" formaction="/@${escapeHtml(handle)}/topics/${escapeHtml(topic.id)}/delete" formnovalidate class="tp-btn-outline pn-btn-danger pn-delete-work-btn" data-delete-topic-btn>${t('topicEdit.deleteBtn')}</button>
        </footer>`
            : ''
        }
      </form>
      ${renderEditConfirmDialog()}
    </div>
  `;

    return renderPageLayout({
      title: `${topic ? t('topicEdit.editTitle') : t('topicEdit.newTitle')}${topic ? ` · ${topic.title}` : ''}`,
      activeNav: 'work',
      customSpaceTabs,
      customSpaceTabsLabel: topic ? t('topicEdit.editTitle') : t('topicEdit.newTitle'),
      bodyHtml,
      locale: vm.display.locale,
      currentUser: vm.display.viewer,
      tierLabels: vm.display.tierLabels,
      avatars: vm.display.avatars,
      hideFooter: true,
    });
  });
}
