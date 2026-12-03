import { escapeHtml } from '@touched/widgets';
import { currentLocale, getRatingSemanticLabel, t } from '../i18n.js';
import { formatReviewCounter, REVIEW_NOTE_MAX_WEIGHT, REVIEW_QUOTE_MAX_WEIGHT, URL_MAX, WORK_TITLE_MAX } from '../utils/limits.js';
import { renderEditActiveTopicMenuItem, renderManageTopicsMenuItem, type ActiveTopicRef } from './library-manage-topics.js';

export type CatalogMediaFilter = 'all' | 'game' | 'film' | 'book' | 'audio';

export const CATALOG_GLOBE_ICON =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';

export function renderCatalogMediaPills(activeMedia: CatalogMediaFilter, dataAttr: string): string {
  const options: ReadonlyArray<readonly [CatalogMediaFilter, string]> = [
    ['all', t('catalog.mediaAll')],
    ['game', t('catalog.mediaGame')],
    ['film', t('catalog.mediaFilm')],
    ['book', t('catalog.mediaBook')],
    ['audio', t('catalog.mediaAudio')],
  ];
  return `<div class="tp-catalog-media-pills" role="group" aria-label="${escapeHtml(t('wave2.mediaTypeLabel'))}">${options
    .map(([key, label]) => {
      const active = key === activeMedia;
      return `<button type="button" class="tp-catalog-media-pill${active ? ' is-active' : ''}" ${dataAttr}="${key}" aria-pressed="${active ? 'true' : 'false'}">${escapeHtml(label)}</button>`;
    })
    .join('')}</div>`;
}

export function renderCatalogSkeletonRows(count = 3): string {
  return Array.from({ length: count })
    .map(
      () =>
        '<div class="tp-catalog-skel-row"><div class="tp-catalog-skel-block tp-catalog-skel-thumb"></div><div class="tp-catalog-skel-meta"><div class="tp-catalog-skel-block tp-catalog-skel-line"></div><div class="tp-catalog-skel-block tp-catalog-skel-line is-short"></div></div><div class="tp-catalog-skel-block tp-catalog-skel-btn"></div></div>',
    )
    .join('');
}

export function renderAddWorkDialog(
  studyHandle: string,
  tierLabels?: Partial<Record<'5' | '4' | '3' | '2' | '1', string>>,
): string {
  const activeLocale = currentLocale();
  const emptyCounter = formatReviewCounter('', activeLocale);
  const tierLabel = (tier: 5 | 4 | 3 | 2 | 1) =>
    tierLabels?.[String(tier) as '5'] || getRatingSemanticLabel(tier) || String(tier);
  const searchIcon =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
  return `
<dialog id="pn-add-work-dialog" class="pn-modal-dialog tp-add-work-dialog" data-add-work-dialog data-add-work-active-media="all" data-ext-active="0" data-study-handle="${escapeHtml(studyHandle)}" aria-labelledby="pn-add-work-title">
  <div class="tp-add-work-head">
    <h3 id="pn-add-work-title" class="serif-heading tp-add-work-title">${escapeHtml(t('wave2.addWorkTitle'))}</h3>
    <button type="button" class="tp-close-btn tp-add-work-close" data-close-stage-dialog aria-label="${escapeHtml(t('common.close'))}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
  </div>
  <div class="tp-segmented-control tp-add-work-tabs" role="tablist" aria-label="${escapeHtml(t('wave2.addWork'))}">
    <button type="button" class="tp-seg-btn is-active" role="tab" aria-selected="true" data-add-work-tab="search">${escapeHtml(t('wave2.searchExistingTab'))}</button>
    <button type="button" class="tp-seg-btn" role="tab" aria-selected="false" data-add-work-tab="create">${escapeHtml(t('wave2.createNewTab'))}</button>
  </div>
  <div class="tp-add-work-panel" data-add-work-panel="search">
    <div class="tp-catalog-search-row">
      <div class="pn-search-box tp-add-work-search-box">
        ${searchIcon}
        <input type="search" data-add-work-search placeholder="${escapeHtml(t('wave2.searchWorksPlaceholder'))}" aria-label="${escapeHtml(t('wave2.searchWorksPlaceholder'))}" autocomplete="off" />
      </div>
      <button type="button" class="tp-btn-solid tp-btn-sm tp-catalog-search-btn" data-add-work-external-btn>
        ${CATALOG_GLOBE_ICON}
        <span data-catalog-btn-label>${escapeHtml(t('catalog.searchExternalBtn'))}</span>
      </button>
    </div>
    ${renderCatalogMediaPills('all', 'data-add-work-media')}
    <p class="tp-catalog-inline-hint" data-add-work-hint role="status" hidden></p>
    <div class="tp-add-work-scroll-area" data-add-work-scroll-area data-has-local="0">
      <div class="tp-catalog-sec-head" data-add-work-local-head hidden>
        <span class="tp-catalog-sec-title">${escapeHtml(t('catalog.localSectionTitle'))}</span>
      </div>
      <div class="tp-add-work-results" data-add-work-results role="list"></div>
      <div class="tp-add-work-empty" data-add-work-empty hidden>
        <p>${escapeHtml(t('wave2.searchWorksEmpty'))}</p>
        <div class="tp-add-work-empty-actions">
          <button type="button" class="tp-btn-solid tp-btn-sm" data-add-work-empty-external hidden>${CATALOG_GLOBE_ICON}<span>${escapeHtml(t('catalog.searchExternalBtn'))}</span></button>
          <button type="button" class="tp-btn-outline tp-btn-sm" data-add-work-switch-create>${escapeHtml(t('wave2.switchToCreateCta'))}</button>
        </div>
      </div>
      <section class="tp-catalog-ext-section" data-add-work-external-section aria-live="polite" hidden>
        <div class="tp-catalog-sec-head tp-catalog-ext-head">
          <div class="tp-catalog-sec-head-main">
            <span class="tp-catalog-sec-title">${escapeHtml(t('catalog.externalSectionTitle'))}</span>
            <div class="tp-catalog-source-chips" data-add-work-external-chips data-catalog-source-chips role="group" aria-label="${escapeHtml(t('catalog.sourceChipsAria'))}" hidden></div>
          </div>
          <span class="tp-catalog-sec-note" data-add-work-external-note hidden></span>
        </div>
        <div class="tp-catalog-skeleton-list" data-add-work-external-loading aria-hidden="true" hidden>
          ${renderCatalogSkeletonRows(3)}
        </div>
        <div class="tp-catalog-results" data-add-work-external-results role="list"></div>
        <p class="tp-catalog-status" data-add-work-external-status hidden></p>
        <div class="tp-catalog-ext-create-row" data-add-work-ext-create hidden>
          <button type="button" class="tp-catalog-ext-create-link" data-add-work-switch-create>${escapeHtml(t('wave2.switchToCreateCta'))}</button>
        </div>
      </section>
    </div>
  </div>
  <div class="tp-add-work-panel" data-add-work-panel="create" hidden>
    <form method="POST" action="/works/create" class="tp-add-work-form" data-add-work-create-form>
      <label class="tp-field-compact">
        <span>${escapeHtml(t('wave2.workTitleLabel'))}</span>
        <input type="text" name="title" required maxlength="${WORK_TITLE_MAX}" class="tp-input" data-add-work-title-input placeholder="${escapeHtml(t('wave2.workTitlePlaceholder'))}" />
      </label>
      <div class="tp-control-grid-2">
        <label class="tp-field-compact">
          <span>${escapeHtml(t('wave2.mediaTypeLabel'))}</span>
          <select name="mediaType" class="tp-input tp-add-work-select" data-tp-select>
            <option value="game">${escapeHtml(t('wave2.mediaTypeGame'))}</option>
            <option value="anime">${escapeHtml(t('wave2.mediaTypeAnime'))}</option>
            <option value="book">${escapeHtml(t('wave2.mediaTypeBook'))}</option>
            <option value="movie">${escapeHtml(t('wave2.mediaTypeMovie'))}</option>
            <option value="music">${escapeHtml(t('wave2.mediaTypeMusic'))}</option>
            <option value="other">${escapeHtml(t('wave2.mediaTypeOther'))}</option>
          </select>
        </label>
        <label class="tp-field-compact">
          <span>${escapeHtml(t('wave2.initialTierLabel'))}</span>
          <select name="rating" class="tp-input tp-add-work-select" data-tp-select>
            <option value="ready">${escapeHtml(t('wave2.initialTierReady'))}</option>
            <option value="5">${escapeHtml(tierLabel(5))}</option>
            <option value="4">${escapeHtml(tierLabel(4))}</option>
            <option value="3">${escapeHtml(tierLabel(3))}</option>
            <option value="2">${escapeHtml(tierLabel(2))}</option>
            <option value="1">${escapeHtml(tierLabel(1))}</option>
          </select>
        </label>
      </div>
      <label class="tp-field-compact">
        <span>${escapeHtml(t('wave2.sourceUrlLabel'))}</span>
        <input type="url" name="sourceUrl" maxlength="${URL_MAX}" class="tp-input" placeholder="${escapeHtml(t('wave2.sourceUrlPlaceholder'))}" />
      </label>
      <div class="tp-field-compact">
        <div class="tp-field-label-row">
          <label for="pn-add-work-note">${escapeHtml(t('wave2.initialNoteLabel'))}</label>
          <span class="tp-review-char-count" data-review-char-count data-for-input="pn-add-work-note" aria-live="polite">${emptyCounter.text}</span>
        </div>
        <textarea id="pn-add-work-note" name="note" rows="3" maxlength="${REVIEW_NOTE_MAX_WEIGHT}" data-review-note-input="${REVIEW_NOTE_MAX_WEIGHT}" data-review-quote-max="${REVIEW_QUOTE_MAX_WEIGHT}" data-review-note-locale="${escapeHtml(activeLocale)}" data-review-note-err="${escapeHtml(t('limits.reviewNoteTooLong'))}" class="tp-textarea" placeholder="${escapeHtml(t('wave2.initialNotePlaceholder'))}"></textarea>
        <p class="tp-review-quote-hint" data-review-quote-hint-el data-for-input="pn-add-work-note" role="status" hidden>${escapeHtml(t('limits.reviewQuoteTruncateHint'))}</p>
      </div>
      <p class="tp-add-work-error" data-add-work-error role="alert" hidden></p>
      <div class="tp-add-work-form-actions">
        <button type="button" class="tp-btn-outline" data-close-stage-dialog>${escapeHtml(t('common.cancel'))}</button>
        <button type="submit" class="tp-btn-solid" data-add-work-submit>${escapeHtml(t('wave2.createSubmitBtn'))}</button>
      </div>
    </form>
  </div>
  <div class="tp-add-work-footer tp-desktop-only-ext">
    <span>${escapeHtml(t('wave2.extensionQuickTip'))}</span>
    <a href="/extension.zip" download="touched-page-extension.zip" class="tp-inline-link">${escapeHtml(t('wave2.extensionQuickLink'))}</a>
  </div>
</dialog>`;
}

export function renderTiermakerWave2Overlays(
  isOwner: boolean,
  getTmTierLabel: (tier: number) => string,
): string {
  const toastHtml = `<div class="tp-tm-toast" data-tm-toast role="status" aria-live="polite" hidden><span class="tp-tm-toast-dot" aria-hidden="true"></span><span class="tp-tm-toast-text" data-tm-toast-text></span><button type="button" class="tp-tm-toast-undo" data-tm-undo-btn hidden>${escapeHtml(t('wave2.undo'))}</button></div>`;
  if (!isOwner) return toastHtml;
  const tierButtons = [5, 4, 3, 2, 1]
    .map(
      tier =>
        `<button type="button" class="tp-tm-quick-opt" role="menuitem" data-tm-quick-tier="${tier}"><span class="tp-tm-quick-swatch" data-tier="${tier}" aria-hidden="true"></span><span data-tm-quick-label="${tier}">${escapeHtml(getTmTierLabel(tier))}</span></button>`,
    )
    .join('');
  return `${toastHtml}
<div class="tp-tm-quick-popover" data-tm-quick-popover role="menu" aria-label="${escapeHtml(t('wave2.quickMoveTier'))}" hidden>
  <div class="tp-tm-quick-head" data-tm-quick-title></div>
  <div class="tp-tm-quick-list">
    ${tierButtons}
    <div class="tp-tm-quick-sep" role="separator"></div>
    <button type="button" class="tp-tm-quick-opt tp-tm-quick-opt-pool" role="menuitem" data-tm-quick-tier="ready"><span class="tp-tm-quick-icon" data-tier="ready" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/></svg></span><span>${escapeHtml(t('wave2.moveToPool'))}</span></button>
  </div>
  <div class="tp-tm-quick-foot">
    <a href="#" class="tp-tm-quick-open-link" data-tm-quick-open>${escapeHtml(t('wave2.openWorkDetail'))} →</a>
  </div>
</div>`;
}

export function injectTiermakerQuickBtn(cardHtml: string, workId: string): string {
  const label = escapeHtml(t('wave2.quickMoveTier'));
  const btn = `<button type="button" class="tp-tm-quick-btn" data-tm-quick-trigger="${escapeHtml(workId)}" title="${label}" aria-label="${label}" aria-haspopup="menu"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/></svg></button>`;
  return cardHtml.replace('</article>', `${btn}</article>`);
}

export function renderMobileLibraryMoreMenu(input: {
  handle: string;
  isOwner: boolean;
  hasPublicExport: boolean;
  archiveCount: number;
  activeTopic?: ActiveTopicRef;
}): string {
  const { handle, isOwner, hasPublicExport, archiveCount, activeTopic } = input;
  const moreLabel = escapeHtml(t('wave2.mobMoreActions'));
  const posterHref = `/@${encodeURIComponent(handle)}/poster`;
  const ellipsisSvg =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="5" cy="12" r="1.65" fill="currentColor"/><circle cx="12" cy="12" r="1.65" fill="currentColor"/><circle cx="19" cy="12" r="1.65" fill="currentColor"/></svg>';
  const posterSvg =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  const copySvg =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const archiveSvg =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>';

  return `<div class="tp-mob-more-wrap" data-mob-more-wrap>
    <button type="button" class="tp-mobile-toolbar-btn pn-mob-action-btn tp-icon-btn tp-mob-more-trigger" data-mob-more-trigger aria-haspopup="menu" aria-expanded="false" aria-controls="pn-mob-more-menu" title="${moreLabel}" aria-label="${moreLabel}">${ellipsisSvg}<span class="sr-only">${moreLabel}</span></button>
    <div id="pn-mob-more-menu" class="tp-select-popover tp-mob-more-popover" data-mob-more-menu="mobile" role="menu" aria-label="${moreLabel}" hidden>
      ${isOwner ? `${renderEditActiveTopicMenuItem({ handle, scope: 'mobile', activeTopic })}
      ${renderManageTopicsMenuItem('mobile')}
      <div class="tp-mob-more-sep" role="separator"></div>` : ''}
      <a href="${escapeHtml(posterHref)}" class="tp-mob-more-item" role="menuitem" data-open-poster-page data-mob-more-poster>${posterSvg}<span class="tp-mob-more-label">${escapeHtml(t('wave2.mobMenuPoster'))}</span></a>
      ${hasPublicExport ? `<button type="button" class="tp-mob-more-item tp-copy-md-btn" role="menuitem" data-copy-discourse-md="mobile" data-copy-md-menu-item="true">${copySvg}<span class="tp-mob-more-label">${escapeHtml(t('wave2.mobMenuCopyMd'))}</span></button>` : ''}
      ${isOwner ? `<button type="button" class="tp-mob-more-item" role="menuitem" data-library-view-btn="inbox" data-mob-more-archive>${archiveSvg}<span class="tp-mob-more-label">${escapeHtml(t('wave2.mobMenuArchive'))}</span><span class="tp-mob-more-count">${archiveCount}</span></button>` : ''}
    </div>
  </div>`;
}
