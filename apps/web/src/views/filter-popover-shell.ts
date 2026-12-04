import { escapeHtml } from '@touched/widgets';
import { t } from '../i18n.js';

export interface FilterPopoverShellOptions {
  id: string;
  className?: string;
  attrs?: string;
  tabindex?: number;
  title?: string;
  ariaLabel?: string;
  summaryAttr: string;
  resetAttr: string;
  resetLabel?: string;
  summaryAllKey?: 'sidebar.filterSummaryAll' | 'sidebar.blogFilterSummaryAll';
  summaryActiveKey?: 'sidebar.filterSummaryActive' | 'sidebar.blogFilterSummaryActive';
  activeCount: number;
  totalCount: number;
  matchedCount: number;
  bodyHtml: string;
}

export function renderFilterPopoverShell(opts: FilterPopoverShellOptions): string {
  const title = opts.title ?? t('sidebar.filterTitle');
  const resetLabel = opts.resetLabel ?? t('library.reset');
  const allKey = opts.summaryAllKey ?? 'sidebar.filterSummaryAll';
  const activeKey = opts.summaryActiveKey ?? 'sidebar.filterSummaryActive';
  const isActive = opts.activeCount > 0;
  const tplAll = t(allKey, { total: '{total}' });
  const tplActive = t(activeKey, { selected: '{selected}', matched: '{matched}' });
  const summaryText = isActive
    ? t(activeKey, { selected: opts.activeCount, matched: opts.matchedCount })
    : t(allKey, { total: opts.totalCount });
  const cls = opts.className ? `pn-filter-popover ${opts.className}` : 'pn-filter-popover';
  const extraAttrs = opts.attrs ? ` ${opts.attrs}` : '';
  const tabAttr = typeof opts.tabindex === 'number' ? ` tabindex="${opts.tabindex}"` : '';
  const activeCls = isActive ? ' is-active' : '';
  return `<div id="${escapeHtml(opts.id)}" class="${escapeHtml(cls)}"${extraAttrs} role="dialog"${tabAttr} aria-label="${escapeHtml(opts.ariaLabel ?? title)}">
      <div class="pn-filter-popover-head">
        <div class="pn-filter-head-left">
          <span class="pn-filter-popover-title">${title}</span>
          <span class="pn-filter-summary-badge${activeCls}" ${opts.summaryAttr} data-tpl-all="${escapeHtml(tplAll)}" data-tpl-active="${escapeHtml(tplActive)}" data-total="${opts.totalCount}">${escapeHtml(summaryText)}</span>
        </div>
        <button type="button" class="pn-filter-reset-btn${activeCls}" ${opts.resetAttr}${isActive ? '' : ' disabled'}>${resetLabel}</button>
      </div>
      <div class="pn-filter-body">
        ${opts.bodyHtml}
      </div>
    </div>`;
}
