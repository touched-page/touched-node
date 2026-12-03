import { escapeHtml } from '@touched/widgets';
import { currentLocale, getRatingSemanticLabel, t } from '../i18n.js';
import {
  formatReviewCounter,
  REVIEW_NOTE_MAX_WEIGHT,
  REVIEW_QUOTE_MAX_WEIGHT,
  URL_MAX,
  WORK_TITLE_MAX,
} from '../utils/limits.js';

export interface WorksSearchCreatePanelInput {
  active: boolean;
  initialQuery: string;
  tierLabels?: Partial<Record<'5' | '4' | '3' | '2' | '1', string>>;
}

export function renderWorksSearchCreatePanel(input: WorksSearchCreatePanelInput): string {
  const { active, initialQuery, tierLabels } = input;
  const activeLocale = currentLocale();
  const emptyCounter = formatReviewCounter('', activeLocale);
  const tierLabel = (tier: 5 | 4 | 3 | 2 | 1) =>
    tierLabels?.[String(tier) as '5'] || getRatingSemanticLabel(tier) || String(tier);

  return `<div class="tp-ws-panel tp-ws-create-panel" data-ws-panel="create"${active ? '' : ' hidden'}>
    <div class="tp-ws-create-card">
      <form method="POST" action="/works/create" class="tp-add-work-form tp-ws-create-form" data-add-work-create-form>
        <label class="tp-field-compact">
          <span>${escapeHtml(t('wave2.workTitleLabel'))}</span>
          <input type="text" name="title" value="${escapeHtml(initialQuery)}" required maxlength="${WORK_TITLE_MAX}" class="tp-input" data-add-work-title-input placeholder="${escapeHtml(t('wave2.workTitlePlaceholder'))}" autocomplete="off" />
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
            <label for="tp-ws-create-note">${escapeHtml(t('wave2.initialNoteLabel'))}</label>
            <span class="tp-review-char-count" data-review-char-count data-for-input="tp-ws-create-note" aria-live="polite">${emptyCounter.text}</span>
          </div>
          <textarea id="tp-ws-create-note" name="note" rows="4" maxlength="${REVIEW_NOTE_MAX_WEIGHT}" data-review-note-input="${REVIEW_NOTE_MAX_WEIGHT}" data-review-quote-max="${REVIEW_QUOTE_MAX_WEIGHT}" data-review-note-locale="${escapeHtml(activeLocale)}" data-review-note-err="${escapeHtml(t('limits.reviewNoteTooLong'))}" class="tp-textarea" placeholder="${escapeHtml(t('wave2.initialNotePlaceholder'))}"></textarea>
          <p class="tp-review-quote-hint" data-review-quote-hint-el data-for-input="tp-ws-create-note" role="status" hidden>${escapeHtml(t('limits.reviewQuoteTruncateHint'))}</p>
        </div>
        <p class="tp-add-work-error" data-add-work-error role="alert" hidden></p>
        <div class="tp-ws-create-actions">
          <button type="submit" class="tp-btn-solid" data-add-work-submit>${escapeHtml(t('wave2.createSubmitBtn'))}</button>
        </div>
      </form>
    </div>
    <div class="tp-ws-ext-tip tp-desktop-only-ext">
      <span>${escapeHtml(t('wave2.extensionQuickTip'))}</span>
      <a href="/extension.zip" download="touched-page-extension.zip" class="tp-inline-link">${escapeHtml(t('wave2.extensionQuickLink'))}</a>
    </div>
  </div>`;
}
