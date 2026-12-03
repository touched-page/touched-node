import { escapeHtml } from '@touched/widgets';
import { makeEditorialCoverDataUri, type DemoUserState, type DemoUserStudy, type DemoWork } from '../data.js';
import {
  cleanWorkTitle,
  workImageUrl,
  getCategoryBadgeLabel,
  getRatingSemanticLabel,
  getSystemList,
  localizedCreator,
  localizedWorkTitle,
  t,
  withDisplayContext,
} from '../i18n.js';
import { buildNsfwCoverPresentation, isWorkNsfw } from '../utils/nsfw.js';
import {
  resolvePersonalCategory,
  resolvePersonalCoverUrl,
  resolvePersonalNsfw,
  resolvePersonalTitle,
} from '../utils/personal-overlay.js';
import { renderPageLayout, type CustomSpaceTabItem, type RenderDisplayContext } from '../layout.js';
import { currentPersonalNodeState } from '../utils/auth-path.js';
import { sanitizeEditorialStatus } from '../utils/format-editorial.js';
import { resolveWorkEditLibraryTarget } from '../utils/return-context.js';
import {
  formatReviewCounter,
  REVIEW_NOTE_MAX_WEIGHT,
  REVIEW_QUOTE_MAX_WEIGHT,
  SORT_TITLE_MAX,
  STATUS_TEXT_MAX,
  URL_MAX,
} from '../utils/limits.js';
import { renderSourcePillHtml } from './space-library.view.js';
import { renderWorkEditAliasField, renderWorkEditCoverPicker, renderWorkEditCurationPanel } from './work-edit-sections.js';
import { renderWorkEditSourcesSection, type WorkEditSourceFeedback } from './work-edit-sources.js';
import { renderWorkEditMergeDialog, renderWorkEditMergeRegion } from './work-edit-merge.js';

export type WorkEditTab = 'general' | 'curation' | 'media';

const VALID_EDIT_TABS: readonly WorkEditTab[] = ['general', 'curation', 'media'];

export function renderEditConfirmDialog(): string {
  return `
      <dialog class="pn-modal-dialog pn-confirm-dialog" id="pn-edit-confirm-dialog" data-edit-confirm-dialog
        data-unsaved-title="${escapeHtml(t('workEdit.unsavedTabTitle'))}"
        data-unsaved-desc="${escapeHtml(t('workEdit.unsavedTabDesc'))}"
        data-discard-label="${escapeHtml(t('workEdit.discardAndSwitch'))}"
        data-save-switch-label="${escapeHtml(t('workEdit.saveAndSwitch'))}"
        data-del-title="${escapeHtml(t('workEdit.confirmDeleteTitle'))}"
        data-del-fp-desc="${escapeHtml(t('workEdit.confirmDeleteFootprintDesc'))}"
        data-del-topic-desc="${escapeHtml(t('workEdit.confirmDeleteTopicDesc'))}"
        data-del-work-desc="${escapeHtml(t('workEdit.confirmDeleteWorkDesc'))}"
        data-del-key-desc="${escapeHtml(t('settings.confirmRevokeKey'))}"
        data-revoke-label="${escapeHtml(t('revoke'))}"
        data-del-btn="${escapeHtml(t('workEdit.confirmDeleteBtn'))}"
        data-restore-title="${escapeHtml(t('library.moveToMainLib'))}"
        data-restore-desc="${escapeHtml(t('library.confirmMoveToMainLibDesc'))}"
        data-restore-btn="${escapeHtml(t('library.moveToMainLib'))}"
        data-cancel-label="${escapeHtml(t('common.cancel'))}">
        <div class="pn-modal-head">
          <h3 class="serif-heading pn-modal-title" data-confirm-title>${t('workEdit.unsavedTabTitle')}</h3>
          <button type="button" class="pn-modal-close tp-close-btn tp-ctrl-xs" data-confirm-cancel aria-label="${t('common.close')}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
        <div class="pn-modal-body">
          <p class="pn-confirm-desc" data-confirm-desc>${t('workEdit.unsavedTabDesc')}</p>
          <div class="pn-confirm-actions">
            <button type="button" class="tp-btn-outline pn-btn-danger" data-confirm-discard>${t('workEdit.discardAndSwitch')}</button>
            <button type="button" class="tp-btn-solid" data-confirm-primary>${t('workEdit.saveAndSwitch')}</button>
          </div>
        </div>
      </dialog>`;
}

export interface WorkEditViewModel {
  display: RenderDisplayContext;
  handle: string;
  study: DemoUserStudy;
  work: DemoWork;
  activeTab?: string;
  fromPage?: string;
  referer?: string;
  requestOrigin?: string;
  saved?: boolean;
  sourceFeedback?: WorkEditSourceFeedback;
  duplicateDismissedWorkIds?: string[];
  mergeBlockedWorkIds?: string[];
  hasMergeSnapshot?: boolean;
  mergeLibraryWorks?: readonly DemoWork[];
  workMergeEnabled?: boolean;
  mergeLibraryStates?: readonly DemoUserState[];
  workEditGuard?: {
    isSharedWork: boolean;
    canManageGlobalMeta: boolean;
  };
}

export function renderWorkEditPage(vm: WorkEditViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { handle, study, work, activeTab = 'general', fromPage = '', saved = false } = vm;
    const canManageGlobalMeta = vm.workEditGuard?.canManageGlobalMeta ?? true;
    const isSharedWork = Boolean(vm.workEditGuard?.isSharedWork);
    const workNsfw = isWorkNsfw(work);
    const normalizedTab: WorkEditTab = (VALID_EDIT_TABS as readonly string[]).includes(activeTab)
      ? (activeTab as WorkEditTab)
      : 'general';

    const existingState = study?.states.find((st) => st.workId === work.id);
  const userState: DemoUserState = existingState ?? {
    id: `st-preview-${work.id}`,
    workId: work.id,
    workTitle: work.primaryTitle,
    category: work.category,
    subtype: work.subtype,
    systemList: 'ready',
    status: '',
    statusText: '',
    summaryNote: '',
    tags: [],
    visibility: vm.display.viewer?.defaultWorkVisibility === 'private' ? 'private' : 'public',
    allowComments: true,
    workUrl: work.sourceRefs[0]?.canonicalUrl || `/works/${work.id}`,
    discussUrl: `/works/${work.id}`,
    reconsumeCount: 0,
    updatedAt: '2026-11-06',
  };

  const libraryTarget = resolveWorkEditLibraryTarget({
    handle,
    workId: work.id,
    isPersonalNode: Boolean(currentPersonalNodeState()),
  });
  const backHref = fromPage === 'work' ? `/works/${encodeURIComponent(work.id)}` : libraryTarget.href;
  const resolvedFrom = fromPage || 'library';

  const fullTitle = localizedWorkTitle(work) || work.primaryTitle;
  const cleanTitle = cleanWorkTitle(fullTitle);
  const sysTier = getSystemList(userState);
  const getStudyTierLabel = (r: number) =>
    study?.tierLabels?.[String(r) as '5'] || getRatingSemanticLabel(r)!;
  const ratingChoiceVal = userState.rating ? String(userState.rating) : 'ready';
  const tierLabel = userState.rating
    ? (getStudyTierLabel(userState.rating) ?? t('saved'))
    : t('saved');
  const statusVal = sanitizeEditorialStatus(userState.statusText) || sanitizeEditorialStatus(userState.partContext);
  const noteCounter = formatReviewCounter(userState.summaryNote || '', vm.display.locale || 'zh-CN');
  const effectiveCategory = resolvePersonalCategory(userState, work);
  const effectiveSubtype = effectiveCategory === work.category ? work.subtype : undefined;
  const defaultCategoryLabel = getCategoryBadgeLabel(work.category, work.subtype).trim() || t('wave2.mediaTypeOther');
  const effectiveNsfw = resolvePersonalNsfw({ state: userState, work, isOwner: true });
  const coverNoProxy = workNsfw || effectiveNsfw;
  const nc = buildNsfwCoverPresentation(effectiveNsfw, { revealLabel: t('nsfw.veilRevealAria'), hideLabel: t('nsfw.veilHideAria') });
  const coverSrc =
    resolvePersonalCoverUrl({ customCoverUrl: userState.customCoverUrl, globalCoverUrl: work.coverUrl, isOwner: true }) ||
    makeEditorialCoverDataUri(cleanTitle, effectiveCategory.toUpperCase());
  const customTitleValue = (userState.customTitle || userState.sortTitle || '').trim();
  const displaySidebarTitle = resolvePersonalTitle(userState, cleanTitle);
  const customCategoryVal = userState.customCategory || '';
  const oppositeNsfwVal = workNsfw ? 'false' : 'true';
  const defaultNsfwLabel = workNsfw ? t('workEdit.customNsfwDefaultNsfw') : t('workEdit.customNsfwDefaultSafe');
  const oppositeNsfwLabel = workNsfw ? t('workEdit.customNsfwForceFalse') : t('workEdit.customNsfwForceTrue');
  const customNsfwVal =
    (workNsfw && userState.customNsfw === false)
      ? 'false'
      : (!workNsfw && userState.customNsfw === true)
        ? 'true'
        : '';
  const sanitizeEditableMediaUrl = (raw?: string | null): string => {
    const trimmed = (raw || '').trim();
    return trimmed && !/^data:image\//i.test(trimmed) ? trimmed : '';
  };
  const defaultCoverUrl = sanitizeEditableMediaUrl(work.coverUrl);
  const customCoverUrl = sanitizeEditableMediaUrl(userState.customCoverUrl);
  const defaultBackdropUrl = sanitizeEditableMediaUrl(work.backdropUrl);
  const customBackdropUrl = sanitizeEditableMediaUrl(userState.customBackdropUrl);
  const previewFallbackUrl = defaultCoverUrl
    ? workImageUrl(defaultCoverUrl, coverNoProxy)
    : makeEditorialCoverDataUri(cleanTitle, effectiveCategory.toUpperCase());
  const coverPlaceholder = defaultCoverUrl
    ? t('workEdit.followDefaultSimple')
    : t('workEdit.mediaEmptyPlaceholder');
  const backdropPlaceholder = defaultBackdropUrl
    ? t('workEdit.followDefaultSimple')
    : t('workEdit.mediaEmptyPlaceholder');
  const sharedMetaNoticeHtml = isSharedWork && !canManageGlobalMeta
    ? `<p class="pn-edit-shared-notice" data-work-shared-meta-notice role="note">${escapeHtml(t('workEdit.sharedMetaNotice'))} <a href="/guidelines" class="pn-edit-shared-link" data-work-edit-leave-link>${escapeHtml(t('workEdit.guidelinesLink'))}</a></p>`
    : '';
  const resetIconSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`;

  const tierChoices: Array<[string, string]> = [
    ['5', getStudyTierLabel(5)],
    ['4', getStudyTierLabel(4)],
    ['3', getStudyTierLabel(3)],
    ['2', getStudyTierLabel(2)],
    ['1', getStudyTierLabel(1)],
    ['ready', t('saved')],
  ];

  const baseWorkHref = `/@${encodeURIComponent(handle)}/works/${encodeURIComponent(work.id)}`;
  const baseEditHref = `${baseWorkHref}/edit`;
  const isEditorOwner = vm.display.viewer?.handle === handle;
  const mergeEnabled = isEditorOwner && vm.workMergeEnabled !== false;
  const canMerge = Boolean(existingState && mergeEnabled);
  const fromQs = resolvedFrom && resolvedFrom !== 'library' ? `&from=${encodeURIComponent(resolvedFrom)}` : '';
  const customSpaceTabs: CustomSpaceTabItem[] = [
    {
      id: 'return',
      label: libraryTarget.label,
      href: libraryTarget.href,
      active: false,
      attrs: 'data-pill-return-link="work-edit" data-return-kind="library" data-work-edit-leave-link',
    },
    {
      id: 'general',
      label: t('workEdit.pillReview'),
      href: `${baseEditHref}?tab=general${fromQs}`,
      active: normalizedTab === 'general',
      role: 'tab',
      ariaSelected: normalizedTab === 'general',
      attrs: 'data-work-edit-tab="general"',
    },
    {
      id: 'curation',
      label: t('workEdit.pillThemes'),
      href: `${baseEditHref}?tab=curation${fromQs}`,
      active: normalizedTab === 'curation',
      role: 'tab',
      ariaSelected: normalizedTab === 'curation',
      attrs: 'data-work-edit-tab="curation"',
    },
    {
      id: 'media',
      label: t('workEdit.pillMedia'),
      href: `${baseEditHref}?tab=media${fromQs}`,
      active: normalizedTab === 'media',
      role: 'tab',
      ariaSelected: normalizedTab === 'media',
      attrs: 'data-work-edit-tab="media"',
    },
  ];

  const effectiveCatLabel = getCategoryBadgeLabel(effectiveCategory, effectiveSubtype).trim();
  const workMetaTail = [
    localizedCreator(work).trim(),
    work.releaseYear && work.releaseYear > 0 ? String(work.releaseYear) : '',
  ].filter(Boolean);
  const workMetaHtml = [
    effectiveCatLabel ? `<span data-edit-cat-text data-default-cat="${escapeHtml(defaultCategoryLabel)}">${escapeHtml(effectiveCatLabel)}</span>` : '',
    ...workMetaTail.map((part) => escapeHtml(part)),
  ]
    .filter(Boolean)
    .join(' · ');

  const bodyHtml = `
    <div class="pn-edit-shell">
      <form id="pn-work-edit-form" method="POST" action="/@${escapeHtml(handle)}/works/${escapeHtml(work.id)}/edit" class="pn-edit-layout" data-work-edit-form data-work-is-nsfw="${workNsfw}">
        <input type="hidden" name="returnTo" value="${escapeHtml(backHref)}" />
        <input type="hidden" name="from" value="${escapeHtml(resolvedFrom)}" />
        <input type="hidden" name="activeTab" value="${escapeHtml(normalizedTab)}" data-work-edit-active-tab />
        <input type="hidden" name="switchToTab" value="" data-work-edit-switch-tab />

        <aside class="pn-edit-sidebar">
          <a href="/works/${escapeHtml(work.id)}" class="pn-edit-poster-wrap pn-edit-work-link${nc.wrapClass}"${nc.wrapAttrs} data-work-edit-leave-link${nc.blurred ? '' : ` title="${escapeHtml(t('library.openWorkPage'))}"`}>
            <img referrerpolicy="no-referrer" id="pn-edit-cover-preview" src="${escapeHtml(workImageUrl(coverSrc, coverNoProxy))}" alt="${escapeHtml(fullTitle)}"${nc.imgAttrs}${coverNoProxy && !nc.isNsfw ? ' data-no-proxy="1"' : ''} />${nc.veilHtml}
          </a>
          <div class="pn-edit-sidebar-info">
            <h2 class="serif-heading pn-edit-work-title" data-edit-title-preview><a href="/works/${escapeHtml(work.id)}" class="pn-edit-title-link" data-work-edit-leave-link title="${escapeHtml(t('library.openWorkPage'))}"><span data-edit-title-text>${escapeHtml(displaySidebarTitle)}</span>${displaySidebarTitle !== fullTitle ? `<span class="sr-only"> ${escapeHtml(fullTitle)}</span>` : ''}<svg class="pn-edit-title-ext-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg></a></h2>
            ${workMetaHtml ? `<div class="pn-edit-work-sub">${workMetaHtml}</div>` : ''}
            <div class="pn-edit-live-badges">
              <span id="pn-edit-tier-preview" class="np-ruby-badge" data-tier="${escapeHtml(ratingChoiceVal)}">${escapeHtml(tierLabel)}</span>
              <span id="pn-edit-placement-preview" class="pn-meta-pill"${sysTier === 'archive' ? '' : ' hidden'}>${t('archive')}</span>
              <span id="pn-edit-status-preview" class="pn-meta-pill"${statusVal ? '' : ' hidden'}>${escapeHtml(statusVal)}</span>
            </div>
            <div class="pn-edit-sidebar-sources" data-edit-sidebar-sources>
              ${work.sourceRefs.map((sr) => renderSourcePillHtml(sr)).join('')}
              <button type="button" class="pn-sidebar-source-add-btn" data-work-edit-tab="media" data-focus-source-input title="${escapeHtml(t('sources.manageSources'))}" aria-label="${escapeHtml(t('sources.manageSources'))}"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg><span class="sr-only">${escapeHtml(t('sources.manageSources'))}</span></button>
            </div>
          </div>
        </aside>

        <div class="pn-edit-main">
          <header class="pn-edit-card-bar" data-work-edit-bar>
            <div class="pn-edit-card-bar-left">
              <h1 class="pn-edit-card-title" data-work-edit-panel-title>
                <span data-work-edit-title-for="general"${normalizedTab === 'general' ? '' : ' hidden'}>${t('workEdit.pillReview')}</span>
                <span data-work-edit-title-for="curation"${normalizedTab === 'curation' ? '' : ' hidden'}>${t('workEdit.pillThemes')}</span>
                <span data-work-edit-title-for="media"${normalizedTab === 'media' ? '' : ' hidden'}>${t('workEdit.pillMedia')}</span>
              </h1>
              ${saved ? `<span class="pn-edit-saved-toast" role="status" data-work-edit-saved>✓ ${t('workEdit.savedToast')}</span>` : ''}
            </div>
            <div class="pn-edit-card-bar-right">
              <span class="pn-edit-dirty-hint" role="status" data-work-edit-dirty-hint hidden>${t('workEdit.unsavedHint')}</span>
              <button type="submit" form="pn-work-edit-form" class="tp-btn-solid tp-btn-sm pn-edit-save-btn" data-work-edit-save-btn><span class="pn-save-dirty-dot" data-work-edit-dirty-dot aria-hidden="true" hidden></span><span>${t('save')}</span></button>
            </div>
          </header>
          <section class="pn-edit-panel" data-work-edit-panel="general"${normalizedTab === 'general' ? '' : ' hidden'}>
            <div class="pn-edit-meta-cluster">
              <div class="pn-edit-field">
                <span class="pn-edit-label">${t('rating')}</span>
                <div class="pn-tier-radio-grid" role="radiogroup" aria-label="${t('rating')}">
                  ${tierChoices
                    .map(
                      ([val, label]) =>
                        `<label class="pn-tier-choice ${ratingChoiceVal === val ? 'is-selected' : ''}" data-tier="${val}"><input type="radio" name="rating" value="${val}" ${ratingChoiceVal === val ? 'checked' : ''} /><span>${escapeHtml(label)}</span></label>`,
                    )
                    .join('')}
                </div>
              </div>

              <div class="pn-edit-status-placement-row">
                <label class="pn-edit-field pn-edit-status-col">
                  <span class="pn-edit-label">${t('library.currentStatus')}</span>
                  <input type="text" name="statusText" maxlength="${STATUS_TEXT_MAX}" value="${escapeHtml(statusVal)}" class="pn-edit-input" data-edit-status-input />
                </label>

                <div class="pn-edit-field pn-edit-placement-col">
                  <span class="pn-edit-label">${t('workEdit.placementLabel')}</span>
                  <div class="pn-placement-grid" role="radiogroup" aria-label="${t('workEdit.placementLabel')}">
                    <label class="pn-tier-choice ${sysTier !== 'archive' ? 'is-selected' : ''}" data-placement="library"><input type="radio" name="placement" value="library" ${sysTier !== 'archive' ? 'checked' : ''} /><span>${t('workEdit.placeInLibrary')}</span></label>
                    <label class="pn-tier-choice ${sysTier === 'archive' ? 'is-selected' : ''}" data-placement="inbox"><input type="radio" name="placement" value="inbox" ${sysTier === 'archive' ? 'checked' : ''} /><span>${t('workEdit.placeInHistory')}</span></label>
                  </div>
                </div>
              </div>
            </div>

            <div class="pn-edit-writing-sec">
              <div class="pn-edit-sec-head">
                <div class="pn-edit-sec-label-group">
                  <label class="pn-edit-label" for="pn-edit-review-note">${t('thoughts')}</label>
                  <span class="tp-review-char-count${noteCounter.over ? ' is-over' : noteCounter.quoteOver ? ' is-quote-over' : ''}" data-review-char-count data-for-input="pn-edit-review-note" aria-live="polite">${noteCounter.text}</span>
                </div>
                <a href="/@${escapeHtml(handle)}/blog/new?workId=${encodeURIComponent(work.id)}" class="tp-link-muted tp-write-post-bridge" data-work-edit-leave-link>${t('workEdit.writeLongEssay')}</a>
              </div>
              <textarea id="pn-edit-review-note" name="note" rows="5" maxlength="${REVIEW_NOTE_MAX_WEIGHT}" data-review-note-input="${REVIEW_NOTE_MAX_WEIGHT}" data-review-quote-max="${REVIEW_QUOTE_MAX_WEIGHT}" data-review-note-locale="${escapeHtml(vm.display.locale || 'zh-CN')}" data-review-note-err="${escapeHtml(t('limits.reviewNoteTooLong'))}" placeholder="${t('writeYourThoughts')}" class="pn-edit-textarea pn-edit-note-canvas">${escapeHtml(userState.summaryNote || '')}</textarea>
              <p class="tp-review-quote-hint" data-review-quote-hint-el data-for-input="pn-edit-review-note" role="status"${noteCounter.quoteOver && !noteCounter.over ? '' : ' hidden'}>${escapeHtml(t('limits.reviewQuoteTruncateHint'))}</p>
            </div>

            <div class="pn-edit-visibility-row" data-work-edit-visibility>
              <span class="pn-edit-label">${t('visibility')}</span>
              <div class="pn-visibility-grid" role="radiogroup" aria-label="${escapeHtml(t('visibility'))}">
                <label class="pn-tier-choice ${userState.visibility !== 'private' ? 'is-selected' : ''}" data-visibility="public"><input type="radio" name="visibility" value="public" ${userState.visibility !== 'private' ? 'checked' : ''} /><span>${t('public')}</span></label>
                <label class="pn-tier-choice ${userState.visibility === 'private' ? 'is-selected' : ''}" data-visibility="private"><input type="radio" name="visibility" value="private" ${userState.visibility === 'private' ? 'checked' : ''} /><span>${t('private')}</span></label>
              </div>
            </div>
          </section>

          ${renderWorkEditCurationPanel({ handle, work, study, userState, normalizedTab, getStudyTierLabel })}

          <section class="pn-edit-panel" data-work-edit-panel="media"${normalizedTab === 'media' ? '' : ' hidden'}>
            <div class="pn-edit-global-meta-sec">
              ${renderWorkEditAliasField({ handle, work, canManageGlobalMeta })}
            </div>

            <div class="pn-edit-meta-cluster">
              <p class="pn-edit-overlay-hint">${escapeHtml(t('workEdit.overlayScopeHint'))}</p>

              <div class="pn-edit-overlay-grid">
                <div class="pn-edit-field">
                  <label class="pn-edit-label" for="pn-edit-custom-title">${escapeHtml(t('workEdit.customTitleLabel'))}</label>
                  <div class="pn-edit-input-with-reset">
                    <input id="pn-edit-custom-title" type="text" name="customTitle" maxlength="${SORT_TITLE_MAX}" value="${escapeHtml(customTitleValue)}" data-default-value="" data-fallback-title="${escapeHtml(cleanTitle)}" placeholder="${escapeHtml(t('workEdit.followDefaultPrefix', { value: cleanTitle }))}" class="pn-edit-input" data-edit-custom-title-input />
                    <button type="button" class="pn-input-reset-btn" data-reset-field-btn title="${escapeHtml(t('library.reset'))}" aria-label="${escapeHtml(t('library.reset'))}">${resetIconSvg}</button>
                  </div>
                </div>

                <div class="pn-edit-field">
                  <label class="pn-edit-label" for="pn-edit-custom-category">${escapeHtml(t('workEdit.customCategoryLabel'))}</label>
                  <select id="pn-edit-custom-category" name="customCategory" class="pn-edit-select" data-tp-select data-edit-custom-category aria-label="${escapeHtml(t('workEdit.customCategoryLabel'))}">
                    <option value=""${!customCategoryVal ? ' selected' : ''}>${escapeHtml(t('workEdit.followDefaultPrefix', { value: defaultCategoryLabel }))}</option>
                    <option value="game"${customCategoryVal === 'game' ? ' selected' : ''}>${escapeHtml(t('games'))}</option>
                    <option value="screen"${customCategoryVal === 'screen' ? ' selected' : ''}>${escapeHtml(t('screen'))}</option>
                    <option value="book"${customCategoryVal === 'book' ? ' selected' : ''}>${escapeHtml(t('books'))}</option>
                    <option value="audio"${customCategoryVal === 'audio' ? ' selected' : ''}>${escapeHtml(t('audio'))}</option>
                    <option value="other"${customCategoryVal === 'other' ? ' selected' : ''}>${escapeHtml(t('wave2.mediaTypeOther'))}</option>
                  </select>
                </div>
              </div>

              <div class="pn-edit-media-url-grid">
                <div class="pn-edit-field">
                  <label class="pn-edit-label" for="pn-edit-custom-cover">${t('workEdit.customCoverUrl')}</label>
                  <div class="pn-edit-input-with-reset">
                    <input id="pn-edit-custom-cover" type="url" name="customCoverUrl" maxlength="${URL_MAX}" value="${escapeHtml(customCoverUrl)}" data-default-value="${escapeHtml(defaultCoverUrl)}" data-preview-fallback="${escapeHtml(previewFallbackUrl)}" placeholder="${escapeHtml(coverPlaceholder)}" class="pn-edit-input" data-edit-cover-input />
                    <button type="button" class="pn-input-reset-btn" data-reset-field-btn title="${escapeHtml(t('library.reset'))}" aria-label="${escapeHtml(t('library.reset'))}">${resetIconSvg}</button>
                  </div>
                  ${renderWorkEditCoverPicker({ work, customCoverUrl, defaultCoverUrl, effectiveNsfw, coverNoProxy })}
                </div>

                <div class="pn-edit-field">
                  <label class="pn-edit-label" for="pn-edit-custom-backdrop">${t('workEdit.customBackdropUrl')}</label>
                  <div class="pn-edit-input-with-reset">
                    <input id="pn-edit-custom-backdrop" type="url" name="customBackdropUrl" maxlength="${URL_MAX}" value="${escapeHtml(customBackdropUrl)}" data-default-value="${escapeHtml(defaultBackdropUrl)}" data-official-backdrop="${escapeHtml(defaultBackdropUrl)}" placeholder="${escapeHtml(backdropPlaceholder)}" class="pn-edit-input" />
                    <button type="button" class="pn-input-reset-btn" data-reset-field-btn title="${escapeHtml(t('library.reset'))}" aria-label="${escapeHtml(t('library.reset'))}">${resetIconSvg}</button>
                  </div>
                </div>
              </div>

              <div class="pn-edit-field pn-edit-nsfw-field" data-work-nsfw-field>
                <label class="pn-edit-label" for="pn-edit-custom-nsfw">${escapeHtml(t('workEdit.customNsfwLabel'))}</label>
                <select id="pn-edit-custom-nsfw" name="customNsfw" class="pn-edit-select" data-tp-select data-edit-custom-nsfw aria-label="${escapeHtml(t('workEdit.customNsfwLabel'))}">
                  <option value=""${customNsfwVal === '' ? ' selected' : ''}>${escapeHtml(defaultNsfwLabel)}</option>
                  <option value="${oppositeNsfwVal}"${customNsfwVal === oppositeNsfwVal ? ' selected' : ''}>${escapeHtml(oppositeNsfwLabel)}</option>
                </select>
                ${sharedMetaNoticeHtml}
              </div>
            </div>

            ${canMerge ? renderWorkEditMergeRegion({
              handle, work, state: userState, libraryWorks: vm.mergeLibraryWorks,
              libraryStates: vm.mergeLibraryStates ?? study.states, dismissed: vm.duplicateDismissedWorkIds,
              blocked: vm.mergeBlockedWorkIds, hasSnapshot: vm.hasMergeSnapshot,
              active: normalizedTab === 'media', tierLabel: getStudyTierLabel,
            }) : ''}
            ${renderWorkEditSourcesSection({ handle, work, feedback: vm.sourceFeedback, canMerge })}
          </section>

          ${existingState ? `<footer class="pn-edit-footer" data-work-edit-footer>
            <button type="submit" formaction="/@${escapeHtml(handle)}/works/${escapeHtml(work.id)}/delete" formnovalidate class="tp-btn-outline pn-btn-danger pn-delete-work-btn" data-delete-work-btn>${t('workEdit.deleteWorkBtn')}</button>
          </footer>` : ''}
        </div>
      </form>
      ${renderEditConfirmDialog()}
      ${mergeEnabled ? renderWorkEditMergeDialog(baseWorkHref) : ''}
    </div>
  `;

    return renderPageLayout({
      title: `${t('workEdit.pageTitle')} · ${fullTitle}`,
      activeNav: 'work',
      customSpaceTabs,
      customSpaceTabsLabel: t('workEdit.pageTitle'),
      bodyHtml,
      locale: vm.display.locale,
      currentUser: vm.display.viewer,
      tierLabels: vm.display.tierLabels,
      avatars: vm.display.avatars,
      hideFooter: true,
    });
  });
}
