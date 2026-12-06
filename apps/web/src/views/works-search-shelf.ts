import { escapeHtml } from '@touched/widgets';
import { t } from '../i18n.js';
import { matchVerifiedSourceByNamespace, renderSourceBadgeSvg } from '../utils/verified-sources.js';
import { renderCatalogSkeletonRows } from './library-add-work.js';

const CLEAR_ICON_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

export const SHELF_MONO_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>';

export function renderWorksSearchShelfTrigger(): string {
  return `<button type="button" class="tp-btn-outline tp-btn-sm tp-ws-shelf-trigger" data-ws-shelf-trigger aria-expanded="false">${SHELF_MONO_ICON_SVG}<span>${escapeHtml(t('shelfPicker.triggerBtn'))}</span></button>`;
}

export function renderWorksSearchShelfSection(): string {
  const bgmBadge = matchVerifiedSourceByNamespace('bangumi')?.badge;
  const alBadge = matchVerifiedSourceByNamespace('anilist')?.badge;
  const bgmBadgeSvg = bgmBadge ? renderSourceBadgeSvg(bgmBadge, { size: 14 }) : '';
  const alBadgeSvg = alBadge ? renderSourceBadgeSvg(alBadge, { size: 14 }) : '';

  const i18nBlob = JSON.stringify({
    sectionTitle: t('shelfPicker.sectionTitle'),
    usernamePlaceholderBangumi: t('shelfPicker.usernamePlaceholderBangumi'),
    usernamePlaceholderAnilist: t('shelfPicker.usernamePlaceholderAnilist'),
    loadBtn: t('shelfPicker.loadBtn'),
    loadingBtn: t('shelfPicker.loadingBtn'),
    scoreHigh: t('shelfPicker.scoreHigh'),
    scoreAll: t('shelfPicker.scoreAll'),
    tabUnimported: t('shelfPicker.tabUnimported'),
    tabInLibrary: t('shelfPicker.tabInLibrary'),
    scoreRefBangumi: t('shelfPicker.scoreRefBangumi'),
    scoreRefAnilist: t('shelfPicker.scoreRefAnilist'),
    loadMoreBtn: t('shelfPicker.loadMoreBtn'),
    metaLoadedTpl: t('shelfPicker.metaLoadedTpl'),
    metaLoadedTotalTpl: t('shelfPicker.metaLoadedTotalTpl'),
    usernameRequired: t('shelfPicker.usernameRequired'),
    notFound: t('shelfPicker.notFound'),
    fetchFailed: t('shelfPicker.fetchFailed'),
    emptyShelf: t('shelfPicker.emptyShelf'),
    emptyHighScore: t('shelfPicker.emptyHighScore'),
    emptyAllInLibrary: t('shelfPicker.emptyAllInLibrary'),
    emptyNoneInLibrary: t('shelfPicker.emptyNoneInLibrary'),
    showAllBtn: t('shelfPicker.showAllBtn'),
    viewInLibraryBtn: t('shelfPicker.viewInLibraryBtn'),
    quotaReachedToast: t('shelfPicker.quotaReachedToast'),
  })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');

  const defaultPlaceholder = t('shelfPicker.usernamePlaceholderBangumi');

  return `<section class="tp-ws-section tp-ws-shelf-section" data-ws-shelf-section aria-live="polite" hidden>
        <script type="application/json" data-ws-shelf-i18n>${i18nBlob}</script>
        <div class="tp-ws-steam-head">
          <div class="tp-ws-steam-head-left">
            <div class="tp-ws-steam-title-row">
              <h2 class="tp-ws-steam-title">${escapeHtml(t('shelfPicker.sectionTitle'))}</h2>
            </div>
            <p class="tp-ws-steam-meta tp-ws-shelf-meta" data-ws-shelf-meta hidden></p>
          </div>
          <div class="tp-ws-steam-actions">
            <button type="button" class="tp-btn-outline tp-btn-sm tp-icon-btn" data-ws-shelf-close title="${escapeHtml(t('shelfPicker.closeAria'))}" aria-label="${escapeHtml(t('shelfPicker.closeAria'))}">${CLEAR_ICON_SVG}<span class="sr-only">${escapeHtml(t('shelfPicker.closeAria'))}</span></button>
          </div>
        </div>
        <div class="tp-ws-shelf-query-bar">
          <div class="tp-ws-shelf-source-seg" role="group" aria-label="${escapeHtml(t('shelfPicker.sourceAria'))}">
            <button type="button" class="tp-ws-shelf-source-btn is-active" data-ws-shelf-source="bangumi" aria-pressed="true">${bgmBadgeSvg}<span>Bangumi</span></button>
            <button type="button" class="tp-ws-shelf-source-btn" data-ws-shelf-source="anilist" aria-pressed="false">${alBadgeSvg}<span>AniList</span></button>
          </div>
          <form class="tp-ws-shelf-form" data-ws-shelf-form>
            <input type="text" class="tp-ws-shelf-input" data-ws-shelf-username placeholder="${escapeHtml(defaultPlaceholder)}" aria-label="${escapeHtml(defaultPlaceholder)}" autocomplete="off" spellcheck="false" />
            <button type="submit" class="tp-btn-solid tp-btn-sm tp-ws-shelf-load-btn" data-ws-shelf-load>${escapeHtml(t('shelfPicker.loadBtn'))}</button>
          </form>
        </div>
        <div class="tp-ws-shelf-controls" data-ws-shelf-controls hidden>
          <div class="tp-ws-shelf-score-seg" role="group" aria-label="${escapeHtml(t('shelfPicker.sectionTitle'))}">
            <button type="button" class="tp-ws-shelf-score-btn is-active" data-ws-shelf-score="high" aria-pressed="true">${escapeHtml(t('shelfPicker.scoreHigh', { count: 0 }))}</button>
            <button type="button" class="tp-ws-shelf-score-btn" data-ws-shelf-score="all" aria-pressed="false">${escapeHtml(t('shelfPicker.scoreAll', { count: 0 }))}</button>
          </div>
          <span class="tp-ws-shelf-controls-sep" aria-hidden="true"></span>
          <div class="tp-ws-shelf-tab-group" role="group" aria-label="${escapeHtml(t('shelfPicker.sectionTitle'))}">
            <button type="button" class="tp-ws-steam-tab is-active" data-ws-shelf-tab="unimported" aria-pressed="true">${escapeHtml(t('shelfPicker.tabUnimported', { count: 0 }))}</button>
            <button type="button" class="tp-ws-steam-tab" data-ws-shelf-tab="in_library" aria-pressed="false">${escapeHtml(t('shelfPicker.tabInLibrary', { count: 0 }))}</button>
          </div>
        </div>
        <div class="tp-catalog-skeleton-list" data-ws-shelf-loading aria-hidden="true" hidden>
          ${renderCatalogSkeletonRows(3)}
        </div>
        <div class="tp-ws-results tp-catalog-results" data-ws-shelf-results role="list"></div>
        <div class="tp-ws-steam-empty tp-ws-shelf-empty" data-ws-shelf-empty hidden>
          <p data-ws-shelf-empty-text></p>
          <div class="tp-ws-shelf-empty-actions">
            <button type="button" class="tp-btn-outline tp-btn-sm" data-ws-shelf-show-all hidden>${escapeHtml(t('shelfPicker.showAllBtn'))}</button>
            <button type="button" class="tp-btn-outline tp-btn-sm" data-ws-shelf-view-in-lib hidden>${escapeHtml(t('shelfPicker.viewInLibraryBtn'))}</button>
          </div>
        </div>
        <div class="tp-ws-shelf-more-wrap" data-ws-shelf-more-wrap hidden>
          <button type="button" class="tp-btn-outline tp-btn-sm tp-ws-shelf-more-btn" data-ws-shelf-more>${escapeHtml(t('shelfPicker.loadMoreBtn'))}</button>
        </div>
      </section>`;
}
