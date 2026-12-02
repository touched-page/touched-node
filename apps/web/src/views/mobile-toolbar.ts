import { escapeHtml } from '@touched/widgets';

export interface MobileToolbarFilterOptions {
  triggerAttr: string;
  badgeAttr: string;
  popoverId: string;
  label: string;
  initialCount: number;
  popoverHtml: string;
}

export interface MobileToolbarOptions {
  kind: 'library' | 'blog';
  rowExtraClass?: string;
  searchExtraClass?: string;
  actionsHtml: string;
  filter: MobileToolbarFilterOptions;
  search: {
    inputAttr: string;
    clearAttr: string;
    name?: string;
    value?: string;
    placeholder: string;
    clearLabel: string;
  };
}

export const MOBILE_TOOLBAR_PLUS_SVG =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';

export const FILTER_SLIDERS_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>';

const MOBILE_TOOLBAR_SEARCH_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';

export function renderMobileToolbar(options: MobileToolbarOptions): string {
  const { kind, rowExtraClass = '', searchExtraClass = '', actionsHtml, filter, search } = options;
  const val = search.value ?? '';
  const rowClasses = ['tp-mobile-toolbar-row', 'pn-mobile-toolbar', rowExtraClass].filter(Boolean).join(' ');
  const searchClasses = ['pn-search-box', 'tp-mobile-toolbar-search', searchExtraClass].filter(Boolean).join(' ');
  const nameAttr = search.name ? ` name="${escapeHtml(search.name)}"` : '';
  const valueAttr = val ? ` value="${escapeHtml(val)}"` : '';
  const clearHidden = val ? '' : ' hidden';
  const activeCount = Math.max(0, Number(filter.initialCount) || 0);
  const filterActiveClass = activeCount > 0 ? ' is-active' : '';
  return `<div class="tp-mobile-toolbar tp-mobile-smart-sticky" data-mobile-toolbar="${escapeHtml(kind)}" data-mobile-smart-sticky>
    <div class="${rowClasses}">
      <div class="${searchClasses}">
        ${MOBILE_TOOLBAR_SEARCH_SVG}
        <input type="search"${nameAttr} ${search.inputAttr}${valueAttr} placeholder="${escapeHtml(search.placeholder)}" aria-label="${escapeHtml(search.placeholder)}" />
        <button type="button" class="pn-search-clear" ${search.clearAttr}${clearHidden} aria-label="${escapeHtml(search.clearLabel)}">✕</button>
      </div>
      <button type="button" class="tp-mobile-toolbar-btn pn-mob-action-btn tp-icon-btn pn-filter-trigger${filterActiveClass}" ${filter.triggerAttr} aria-expanded="false" aria-controls="${escapeHtml(filter.popoverId)}" title="${escapeHtml(filter.label)}" aria-label="${escapeHtml(filter.label)}">
        ${FILTER_SLIDERS_SVG}
        <span class="pn-filter-badge" ${filter.badgeAttr}${activeCount > 0 ? '' : ' hidden'}>${activeCount}</span>
        <span class="sr-only">${escapeHtml(filter.label)}</span>
      </button>
      ${actionsHtml}
    </div>
    ${filter.popoverHtml}
  </div>`;
}
