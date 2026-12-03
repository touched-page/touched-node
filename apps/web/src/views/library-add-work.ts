import { escapeHtml } from '@touched/widgets';
import { t } from '../i18n.js';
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
      ${!isOwner ? `<a href="/@${encodeURIComponent(handle)}?tab=library&view=tiermaker${activeTopic ? `&amp;topic=${encodeURIComponent(activeTopic.id)}` : ''}" class="tp-mob-more-item" role="menuitem">${posterSvg}<span class="tp-mob-more-label">${escapeHtml(t('library.rankShort'))}</span></a>` : ''}
      <a href="${escapeHtml(posterHref)}" class="tp-mob-more-item" role="menuitem" data-open-poster-page data-mob-more-poster>${posterSvg}<span class="tp-mob-more-label">${escapeHtml(t('wave2.mobMenuPoster'))}</span></a>
      ${hasPublicExport ? `<button type="button" class="tp-mob-more-item tp-copy-md-btn" role="menuitem" data-copy-discourse-md="mobile" data-copy-md-menu-item="true">${copySvg}<span class="tp-mob-more-label">${escapeHtml(t('wave2.mobMenuCopyMd'))}</span></button>` : ''}
      ${isOwner ? `<button type="button" class="tp-mob-more-item" role="menuitem" data-library-view-btn="inbox" data-mob-more-archive>${archiveSvg}<span class="tp-mob-more-label">${escapeHtml(t('wave2.mobMenuArchive'))}</span><span class="tp-mob-more-count">${archiveCount}</span></button>` : ''}
    </div>
  </div>`;
}
