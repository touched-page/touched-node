import { escapeHtml } from '@touched/widgets';
import type { DemoUserState, DemoUserStudy, DemoWork, WorkEditCommunityCandidates } from '../data.js';
import type { WorkPendingConsensusProposal } from '../data/work-merge.js';
import {
  cleanWorkTitle,
  getRatingSemanticLabel,
  getSystemList,
  localizedWorkTitle,
  t,
  type CustomTierLabels,
} from '../i18n.js';
import type { RenderDisplayContext } from '../layout.js';
import { sanitizeEditorialStatus } from '../utils/format-editorial.js';
import {
  formatReviewCounter,
  REVIEW_NOTE_MAX_WEIGHT,
  REVIEW_QUOTE_MAX_WEIGHT,
  STATUS_TEXT_MAX,
} from '../utils/limits.js';
import { isWorkNsfw } from '../utils/nsfw.js';
import { normalizeKnownHdCoverUrl } from '../utils/verified-image-hosts.js';
import {
  resolvePersonalCategory,
  resolvePersonalNsfw,
  resolvePersonalTitle,
} from '../utils/personal-overlay.js';
import { renderGroupedSourcePillsHtml } from './space-library.view.js';
import { renderWorkCoverBox, renderWorkCoverImg, resolveWorkCoverUrl } from './work-cover.js';
import { renderWorkEditConsensusSlot } from './work-edit-consensus.js';
import { renderWorkEditMergeRegion } from './work-edit-merge.js';
import {
  buildWorkEditMetaPreview,
  renderWorkCreateBasicInfoCluster,
  renderWorkEditMediaOverlayCluster,
} from './work-edit-metadata.js';
import {
  renderWorkEditAliasField,
  renderWorkEditBackdropPicker,
  renderWorkEditCoverPicker,
  renderWorkEditCurationPanel,
} from './work-edit-sections.js';
import { renderWorkEditSourcesSection, type WorkEditSourceFeedback } from './work-edit-sources.js';

export type WorkEditorMode = 'create' | 'edit';
export type WorkEditTab = 'general' | 'curation' | 'media';

const RESET_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>';

const CHECK_ICON_SVG =
  '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

const EXT_LINK_ICON_SVG =
  '<svg class="pn-edit-title-ext-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>';

const PLUS_SOURCE_ICON_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';

export interface WorkEditorEditOptions {
  mode: 'edit';
  display: RenderDisplayContext;
  handle: string;
  study: DemoUserStudy;
  work: DemoWork;
  userState: DemoUserState;
  existingState: boolean;
  normalizedTab: WorkEditTab;
  backHref: string;
  resolvedFrom: string;
  saved: boolean;
  canManageGlobalMeta: boolean;
  isSharedWork: boolean;
  canMerge: boolean;
  sourceFeedback?: WorkEditSourceFeedback;
  duplicateDismissedWorkIds?: string[];
  mergeBlockedWorkIds?: string[];
  hasMergeSnapshot?: boolean;
  pendingConsensusProposals?: readonly WorkPendingConsensusProposal[];
  mergeLibraryWorks?: readonly DemoWork[];
  mergeLibraryStates?: readonly DemoUserState[];
  communityCandidates?: WorkEditCommunityCandidates;
  ownerSearchAliasKeys?: readonly string[];
  catalogEdgeUrl?: string;
  catalogEdgeToken?: string;
  catalogEdgeTokenExp?: number;
}

export interface WorkEditorCreateOptions {
  mode: 'create';
  display: RenderDisplayContext;
  handle: string;
  study?: DemoUserStudy | null;
  tierLabels?: CustomTierLabels;
  initialQuery: string;
  initialSourceUrl?: string;
}

export type WorkEditorWorkspaceOptions = WorkEditorEditOptions | WorkEditorCreateOptions;

function sanitizeEditableMediaUrl(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  return trimmed && !/^data:image\//i.test(trimmed) ? normalizeKnownHdCoverUrl(trimmed) : '';
}

export function renderUnpublishedInlineNoticeHtml(canPublishPublicly: boolean | undefined, extraLinkAttrs = ''): string {
  if (canPublishPublicly !== false) return '';
  const attrs = extraLinkAttrs ? ` ${extraLinkAttrs.trim()}` : '';
  return `<p class="tp-unpublished-inline-notice" data-unpublished-inline-notice role="note">${escapeHtml(t('publishUnlock.inlinePrefix'))}<a href="/settings#settings-account" class="tp-unpublished-inline-link" data-unpublished-settings-link${attrs}>${escapeHtml(t('publishUnlock.settingsLink'))}</a><span class="tp-unpublished-inline-sep" aria-hidden="true"> · </span><a href="/guidelines#publish-unlock" class="tp-unpublished-inline-link" data-unpublished-faq-link${attrs}>${escapeHtml(t('publishUnlock.faqLink'))}</a></p>`;
}

function renderSharedReviewPanel(opts: {
  mode: WorkEditorMode;
  active: boolean;
  locale: string;
  handle: string;
  workId?: string;
  tierChoices: Array<[string, string]>;
  ratingChoiceVal: string;
  statusVal: string;
  sysTier: string;
  summaryNote: string;
  visibility: 'public' | 'private';
  canPublishPublicly?: boolean;
}): string {
  const { mode, active, locale, handle, workId, tierChoices, ratingChoiceVal, statusVal, sysTier, summaryNote, visibility, canPublishPublicly } = opts;
  const noteId = mode === 'create' ? 'pn-create-review-note' : 'pn-edit-review-note';
  const noteCounter = formatReviewCounter(summaryNote, locale);
  const placementColHtml =
    mode === 'edit'
      ? `
                <div class="pn-edit-field pn-edit-placement-col">
                  <span class="pn-edit-label">${t('workEdit.placementLabel')}</span>
                  <div class="pn-placement-grid" role="radiogroup" aria-label="${t('workEdit.placementLabel')}">
                    <label class="pn-tier-choice ${sysTier !== 'archive' ? 'is-selected' : ''}" data-placement="library"><input type="radio" name="placement" value="library" ${sysTier !== 'archive' ? 'checked' : ''} /><span>${t('workEdit.placeInLibrary')}</span></label>
                    <label class="pn-tier-choice ${sysTier === 'archive' ? 'is-selected' : ''}" data-placement="inbox"><input type="radio" name="placement" value="inbox" ${sysTier === 'archive' ? 'checked' : ''} /><span>${t('workEdit.placeInHistory')}</span></label>
                  </div>
                </div>`
      : '';
  const writeBridgeHtml =
    mode === 'edit' && workId
      ? `<a href="/@${escapeHtml(handle)}/blog/new?workId=${encodeURIComponent(workId)}" class="tp-link-muted tp-write-post-bridge" data-work-edit-leave-link>${t('workEdit.writeLongEssay')}</a>`
      : '';

  return `          <section class="pn-edit-panel" data-work-edit-panel="general"${active ? '' : ' hidden'}>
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
                </label>${placementColHtml}
              </div>
            </div>

            <div class="pn-edit-writing-sec">
              <div class="pn-edit-sec-head">
                <div class="pn-edit-sec-label-group">
                  <label class="pn-edit-label" for="${noteId}">${t('thoughts')}</label>
                  <span class="tp-review-char-count${noteCounter.over ? ' is-over' : noteCounter.quoteOver ? ' is-quote-over' : ''}" data-review-char-count data-for-input="${noteId}" aria-live="polite">${noteCounter.text}</span>
                </div>
                ${writeBridgeHtml}
              </div>
              <textarea id="${noteId}" name="note" rows="5" maxlength="${REVIEW_NOTE_MAX_WEIGHT}" data-review-note-input="${REVIEW_NOTE_MAX_WEIGHT}" data-review-quote-max="${REVIEW_QUOTE_MAX_WEIGHT}" data-review-note-locale="${escapeHtml(locale)}" data-review-note-err="${escapeHtml(t('limits.reviewNoteTooLong'))}" placeholder="${escapeHtml(t('writeYourThoughts'))}" class="pn-edit-textarea pn-edit-note-canvas">${escapeHtml(summaryNote)}</textarea>
              <p class="tp-review-quote-hint" data-review-quote-hint-el data-for-input="${noteId}" role="status"${noteCounter.quoteOver && !noteCounter.over ? '' : ' hidden'}>${escapeHtml(t('limits.reviewQuoteTruncateHint'))}</p>
            </div>

            <div class="pn-edit-visibility-row" data-work-edit-visibility>
              <span class="pn-edit-label">${t('visibility')}</span>
              <div class="pn-visibility-grid" role="radiogroup" aria-label="${escapeHtml(t('visibility'))}">
                <label class="pn-tier-choice ${visibility !== 'private' ? 'is-selected' : ''}" data-visibility="public"><input type="radio" name="visibility" value="public" ${visibility !== 'private' ? 'checked' : ''} /><span>${t('public')}</span></label>
                <label class="pn-tier-choice ${visibility === 'private' ? 'is-selected' : ''}" data-visibility="private"><input type="radio" name="visibility" value="private" ${visibility === 'private' ? 'checked' : ''} /><span>${t('private')}</span></label>
              </div>
            </div>
            ${renderUnpublishedInlineNoticeHtml(canPublishPublicly, mode === 'edit' ? 'data-work-edit-leave-link' : '')}
          </section>`;
}

function renderCardTabs(mode: WorkEditorMode, activeTab: WorkEditTab): string {
  const tabs: Array<{ id: WorkEditTab; label: string; reqDot?: boolean }> =
    mode === 'create'
      ? [
          { id: 'media', label: t('workEdit.tabBasicInfo'), reqDot: true },
          { id: 'general', label: t('workEdit.pillReview') },
          { id: 'curation', label: t('workEdit.pillThemes') },
        ]
      : [
          { id: 'general', label: t('workEdit.pillReview') },
          { id: 'curation', label: t('workEdit.pillThemes') },
          { id: 'media', label: t('workEdit.pillMedia') },
        ];
  return `<div class="pn-edit-card-tabs" role="tablist" aria-label="${escapeHtml(t('workEdit.tabsAria'))}" data-work-edit-tablist>
              ${tabs
                .map((tab) => {
                  const isActive = tab.id === activeTab;
                  const dotHtml = tab.reqDot ? '<span class="pn-create-req-dot" data-create-req-dot aria-hidden="true"></span>' : '';
                  return `<button type="button" role="tab" class="pn-edit-card-tab${isActive ? ' is-active' : ''}" aria-selected="${isActive ? 'true' : 'false'}" data-work-edit-tab="${tab.id}"><span>${escapeHtml(tab.label)}</span>${dotHtml}</button>`;
                })
                .join('')}
            </div>`;
}

export function renderWorkEditorWorkspace(opts: WorkEditorWorkspaceOptions): string {
  const locale = opts.display.locale || 'zh-CN';
  const tierLabelsMap = opts.mode === 'edit' ? opts.study?.tierLabels : (opts.tierLabels ?? opts.study?.tierLabels ?? opts.display.tierLabels);
  const getStudyTierLabel = (r: number) =>
    tierLabelsMap?.[String(r) as '5'] || getRatingSemanticLabel(r)!;
  const tierChoices: Array<[string, string]> = [
    ['5', getStudyTierLabel(5)],
    ['4', getStudyTierLabel(4)],
    ['3', getStudyTierLabel(3)],
    ['2', getStudyTierLabel(2)],
    ['1', getStudyTierLabel(1)],
    ['ready', t('saved')],
  ];

  if (opts.mode === 'create') {
    const rawQuery = (opts.initialQuery || '').trim();
    const isUrlQuery = /^https?:\/\/\S+$/i.test(rawQuery);
    const initialSourceUrl = (opts.initialSourceUrl || '').trim() || (isUrlQuery ? rawQuery : '');
    const initialTitle = isUrlQuery ? '' : rawQuery;
    const hasInitialTitle = Boolean(initialTitle);
    const untitledLabel = t('workEdit.createUntitledPreview');
    const fallbackCover = resolveWorkCoverUrl({ fallbackTitle: initialTitle || untitledLabel, fallbackCategory: 'NEW' }).rawUrl;
    const defaultVisibility: 'public' | 'private' =
      opts.display.viewer?.defaultWorkVisibility === 'private' ? 'private' : 'public';
    const missingParts = [
      ...(hasInitialTitle ? [] : [t('workEdit.createMissingTitle')]),
      t('workEdit.createMissingType'),
    ];
    const initialMissingText = `${t('workEdit.createMissingPrefix')}${missingParts.join(t('workEdit.createMissingSep'))}`;

    const reviewPanelHtml = renderSharedReviewPanel({
      mode: 'create',
      active: false,
      locale,
      handle: opts.handle,
      tierChoices,
      ratingChoiceVal: 'ready',
      statusVal: '',
      sysTier: 'ready',
      summaryNote: '',
      visibility: defaultVisibility,
      canPublishPublicly: opts.display.viewer?.canPublishPublicly,
    });
    const curationPanelHtml = renderWorkEditCurationPanel({
      mode: 'create',
      handle: opts.handle,
      study: opts.study,
      normalizedTab: 'media',
      getStudyTierLabel,
    });
    const basicInfoHtml = renderWorkCreateBasicInfoCluster({
      initialTitle,
      initialSourceUrl,
      fallbackCoverUrl: fallbackCover,
      resetIconSvg: RESET_ICON_SVG,
    });

    return `
    <div class="pn-edit-shell pn-edit-shell-create" data-work-editor-shell="create">
      <form id="pn-work-create-form" method="POST" action="/works/create" class="pn-edit-layout" data-work-edit-form data-add-work-create-form data-work-editor-mode="create" data-work-is-nsfw="false" data-media-required-msg="${escapeHtml(t('workEdit.createMediaTypeRequired'))}">
        <input type="hidden" name="activeTab" value="media" data-work-edit-active-tab />

        <aside class="pn-edit-sidebar">
          <div class="pn-edit-poster-wrap" data-create-poster-wrap>
            ${renderWorkCoverImg({ id: 'pn-edit-cover-preview', src: fallbackCover, alt: initialTitle || untitledLabel, attrs: `data-default-cover="${escapeHtml(fallbackCover)}"` })}
          </div>
          <div class="pn-edit-sidebar-info">
            <h2 class="serif-heading pn-edit-work-title" data-edit-title-preview><span data-edit-title-text class="${hasInitialTitle ? '' : 'is-placeholder'}" data-placeholder-title="${escapeHtml(untitledLabel)}">${escapeHtml(initialTitle || untitledLabel)}</span></h2>
            <div class="pn-edit-work-sub" data-edit-meta-preview hidden></div>
            <div class="pn-edit-live-badges">
              <span id="pn-edit-tier-preview" class="np-ruby-badge" data-tier="ready">${escapeHtml(t('saved'))}</span>
              <span class="pn-meta-pill" data-create-vis-preview data-label-public="${escapeHtml(t('public'))}" data-label-private="${escapeHtml(t('private'))}">${escapeHtml(defaultVisibility === 'private' ? t('private') : t('public'))}</span>
              <span id="pn-edit-status-preview" class="pn-meta-pill" hidden></span>
            </div>
            <ul class="pn-create-checklist" data-create-checklist>
              <li class="pn-create-check-item${hasInitialTitle ? ' is-done' : ''}" data-req-item="title"><span class="pn-create-check-icon" aria-hidden="true">${CHECK_ICON_SVG}</span><span>${escapeHtml(t('wave2.workTitleLabel'))}</span></li>
              <li class="pn-create-check-item" data-req-item="mediaType"><span class="pn-create-check-icon" aria-hidden="true">${CHECK_ICON_SVG}</span><span>${escapeHtml(t('wave2.mediaTypeLabel'))}</span></li>
            </ul>
          </div>
        </aside>

        <div class="pn-edit-main">
          <header class="pn-edit-card-bar" data-work-edit-bar>
            <div class="pn-edit-card-bar-left">
              ${renderCardTabs('create', 'media')}
            </div>
            <div class="pn-edit-card-bar-right">
              <span class="pn-create-missing-hint" role="status" aria-live="polite" data-create-missing-hint data-prefix="${escapeHtml(t('workEdit.createMissingPrefix'))}" data-sep="${escapeHtml(t('workEdit.createMissingSep'))}" data-label-title="${escapeHtml(t('workEdit.createMissingTitle'))}" data-label-type="${escapeHtml(t('workEdit.createMissingType'))}">${escapeHtml(initialMissingText)}</span>
              <button type="submit" class="tp-btn-solid tp-btn-sm pn-edit-save-btn" data-add-work-submit disabled>${escapeHtml(t('wave2.createSubmitBtn'))}</button>
            </div>
          </header>
          <div class="pn-edit-main-scroll" data-work-edit-scroll>
            <p class="tp-add-work-error pn-create-error" data-add-work-error role="alert" hidden></p>
            <section class="pn-edit-panel" data-work-edit-panel="media">
              ${basicInfoHtml}
            </section>
            ${reviewPanelHtml}
            ${curationPanelHtml}
          </div>
        </div>
      </form>
    </div>`;
  }

  // Edit Mode
  const { handle, study, work, userState, existingState, normalizedTab, backHref, resolvedFrom, saved, canManageGlobalMeta, isSharedWork, canMerge } = opts;
  const workNsfw = isWorkNsfw(work);
  const fullTitle = localizedWorkTitle(work) || work.primaryTitle;
  const cleanTitle = cleanWorkTitle(fullTitle);
  const sysTier = getSystemList(userState);
  const ratingChoiceVal = userState.rating ? String(userState.rating) : 'ready';
  const tierLabel = userState.rating ? (getStudyTierLabel(userState.rating) ?? t('saved')) : t('saved');
  const statusVal = sanitizeEditorialStatus(userState.statusText) || sanitizeEditorialStatus(userState.partContext);
  const effectiveCategory = resolvePersonalCategory(userState, work);
  const { metaHtml: workMetaHtml } = buildWorkEditMetaPreview(work, userState);
  const effectiveNsfw = resolvePersonalNsfw({ state: userState, work, isOwner: true });
  const coverNoProxy = workNsfw || effectiveNsfw;
  const displaySidebarTitle = resolvePersonalTitle(userState, cleanTitle);
  const oppositeNsfwVal = workNsfw ? 'false' : 'true';
  const defaultNsfwLabel = workNsfw ? t('workEdit.customNsfwDefaultNsfw') : t('workEdit.customNsfwDefaultSafe');
  const oppositeNsfwLabel = workNsfw ? t('workEdit.customNsfwForceFalse') : t('workEdit.customNsfwForceTrue');
  const customNsfwVal =
    workNsfw && userState.customNsfw === false ? 'false' : !workNsfw && userState.customNsfw === true ? 'true' : '';
  const defaultCoverUrl = sanitizeEditableMediaUrl(work.coverUrl);
  const customCoverUrl = sanitizeEditableMediaUrl(userState.customCoverUrl);
  const defaultBackdropUrl = sanitizeEditableMediaUrl(work.backdropUrl);
  const customBackdropUrl = sanitizeEditableMediaUrl(userState.customBackdropUrl);
  const previewFallbackUrl = resolveWorkCoverUrl({ coverUrl: defaultCoverUrl, fallbackTitle: cleanTitle, fallbackCategory: effectiveCategory, isNsfw: effectiveNsfw, noProxy: coverNoProxy }).src;
  const coverPlaceholder = defaultCoverUrl ? t('workEdit.followDefaultSimple') : t('workEdit.mediaEmptyPlaceholder');
  const backdropPlaceholder = defaultBackdropUrl ? t('workEdit.followDefaultSimple') : t('workEdit.mediaEmptyPlaceholder');
  const sharedMetaNoticeHtml = isSharedWork && !canManageGlobalMeta
    ? `<p class="pn-edit-shared-notice" data-work-shared-meta-notice role="note">${escapeHtml(t('workEdit.sharedMetaNotice'))} <a href="/guidelines" class="pn-edit-shared-link" data-work-edit-leave-link>${escapeHtml(t('workEdit.guidelinesLink'))}</a></p>`
    : '';

  const reviewPanelHtml = renderSharedReviewPanel({
    mode: 'edit',
    active: normalizedTab === 'general',
    locale,
    handle,
    workId: work.id,
    tierChoices,
    ratingChoiceVal,
    statusVal,
    sysTier,
    summaryNote: userState.summaryNote || '',
    visibility: userState.visibility === 'private' ? 'private' : 'public',
    canPublishPublicly: opts.display.viewer?.canPublishPublicly,
  });
  const curationPanelHtml = renderWorkEditCurationPanel({
    mode: 'edit',
    handle,
    work,
    study,
    userState,
    normalizedTab,
    getStudyTierLabel,
  });

  return `
      <form id="pn-work-edit-form" method="POST" action="/@${escapeHtml(handle)}/works/${escapeHtml(work.id)}/edit" class="pn-edit-layout" data-work-edit-form data-work-editor-mode="edit" data-work-is-nsfw="${workNsfw}">
        <input type="hidden" name="returnTo" value="${escapeHtml(backHref)}" />
        <input type="hidden" name="from" value="${escapeHtml(resolvedFrom)}" />
        <input type="hidden" name="activeTab" value="${escapeHtml(normalizedTab)}" data-work-edit-active-tab />
        <input type="hidden" name="switchToTab" value="" data-work-edit-switch-tab />

        <aside class="pn-edit-sidebar">
          ${renderWorkCoverBox({ tag: 'a', href: `/works/${work.id}`, wrapClass: 'pn-edit-poster-wrap pn-edit-work-link', wrapAttrs: 'data-work-edit-leave-link', unblurredWrapAttrs: `title="${escapeHtml(t('library.openWorkPage'))}"`, id: 'pn-edit-cover-preview', customCoverUrl: userState.customCoverUrl, coverUrl: work.coverUrl, isOwner: true, fallbackTitle: cleanTitle, fallbackCategory: effectiveCategory, alt: fullTitle, isNsfw: effectiveNsfw, noProxy: coverNoProxy })}
          <div class="pn-edit-sidebar-info">
            <h2 class="serif-heading pn-edit-work-title" data-edit-title-preview><a href="/works/${escapeHtml(work.id)}" class="pn-edit-title-link" data-work-edit-leave-link title="${escapeHtml(t('library.openWorkPage'))}"><span data-edit-title-text>${escapeHtml(displaySidebarTitle)}</span>${displaySidebarTitle !== fullTitle ? `<span class="sr-only"> ${escapeHtml(fullTitle)}</span>` : ''}${EXT_LINK_ICON_SVG}</a></h2>
            <div class="pn-edit-work-sub" data-edit-meta-preview${workMetaHtml ? '' : ' hidden'}>${workMetaHtml}</div>
            <div class="pn-edit-live-badges">
              <span id="pn-edit-tier-preview" class="np-ruby-badge" data-tier="${escapeHtml(ratingChoiceVal)}">${escapeHtml(tierLabel)}</span>
              <span id="pn-edit-placement-preview" class="pn-meta-pill"${sysTier === 'archive' ? '' : ' hidden'}>${t('archive')}</span>
              <span id="pn-edit-status-preview" class="pn-meta-pill"${statusVal ? '' : ' hidden'}>${escapeHtml(statusVal)}</span>
            </div>
            <div class="pn-edit-sidebar-sources" data-edit-sidebar-sources>
              ${renderGroupedSourcePillsHtml(work.sourceRefs)}
              <button type="button" class="pn-sidebar-source-add-btn" data-work-edit-tab="media" data-focus-source-input title="${escapeHtml(t('sources.manageSources'))}" aria-label="${escapeHtml(t('sources.manageSources'))}">${PLUS_SOURCE_ICON_SVG}<span class="sr-only">${escapeHtml(t('sources.manageSources'))}</span></button>
            </div>
          </div>
        </aside>

        <div class="pn-edit-main">
          <header class="pn-edit-card-bar" data-work-edit-bar>
            <div class="pn-edit-card-bar-left">
              ${renderCardTabs('edit', normalizedTab)}
            </div>
            <div class="pn-edit-card-bar-right">
              ${saved ? `<span class="pn-edit-saved-toast" role="status" data-work-edit-saved>✓ ${t('workEdit.savedToast')}</span>` : ''}
              <span class="pn-edit-dirty-hint" role="status" data-work-edit-dirty-hint hidden>${t('workEdit.unsavedHint')}</span>
              <button type="submit" form="pn-work-edit-form" class="tp-btn-solid tp-btn-sm pn-edit-save-btn" data-work-edit-save-btn><span class="pn-save-dirty-dot" data-work-edit-dirty-dot aria-hidden="true" hidden></span><span>${t('save')}</span></button>
            </div>
          </header>
          <div class="pn-edit-main-scroll" data-work-edit-scroll>
          ${reviewPanelHtml}
          ${curationPanelHtml}
          <section class="pn-edit-panel" data-work-edit-panel="media"${normalizedTab === 'media' ? '' : ' hidden'}>
            ${renderWorkEditMediaOverlayCluster({
              work,
              userState,
              resetIconSvg: RESET_ICON_SVG,
              defaultCoverUrl,
              customCoverUrl,
              previewFallbackUrl,
              coverPlaceholder,
              defaultBackdropUrl,
              customBackdropUrl,
              backdropPlaceholder,
              coverPickerHtml: renderWorkEditCoverPicker({ work, customCoverUrl, defaultCoverUrl, effectiveNsfw, coverNoProxy }),
              backdropPickerHtml: renderWorkEditBackdropPicker({ work, customBackdropUrl, defaultBackdropUrl, effectiveNsfw, coverNoProxy }),
              communityCandidates: opts.communityCandidates,
              customNsfwVal,
              defaultNsfwLabel,
              oppositeNsfwVal,
              oppositeNsfwLabel,
              sharedMetaNoticeHtml,
            })}

            <div class="pn-edit-aliases-sec">
              ${renderWorkEditAliasField({
                handle,
                work,
                canManageGlobalMeta,
                ownerSearchAliasKeys: opts.ownerSearchAliasKeys,
                communitySearchAliases: opts.communityCandidates?.searchAliases,
              })}
            </div>

            ${canMerge ? renderWorkEditMergeRegion({
              handle, work, state: userState, libraryWorks: opts.mergeLibraryWorks,
              libraryStates: opts.mergeLibraryStates ?? study.states, dismissed: opts.duplicateDismissedWorkIds,
              blocked: opts.mergeBlockedWorkIds, hasSnapshot: opts.hasMergeSnapshot,
              active: normalizedTab === 'media', tierLabel: getStudyTierLabel,
            }) : ''}
            ${renderWorkEditSourcesSection({
              handle,
              work,
              feedback: opts.sourceFeedback,
              canMerge,
              pendingProposals: opts.pendingConsensusProposals,
              catalogEdgeUrl: opts.catalogEdgeUrl,
              catalogEdgeToken: opts.catalogEdgeToken,
              catalogEdgeTokenExp: opts.catalogEdgeTokenExp,
            })}
            ${canMerge ? renderWorkEditConsensusSlot({ handle, workId: work.id, proposals: opts.pendingConsensusProposals }) : ''}
          </section>

          ${existingState ? `<footer class="pn-edit-footer" data-work-edit-footer>
            <button type="submit" formaction="/@${escapeHtml(handle)}/works/${escapeHtml(work.id)}/delete" formnovalidate class="tp-btn-outline pn-btn-danger pn-delete-work-btn" data-delete-work-btn>${t('workEdit.deleteWorkBtn')}</button>
          </footer>` : ''}
          </div>
        </div>
      </form>`;
}
