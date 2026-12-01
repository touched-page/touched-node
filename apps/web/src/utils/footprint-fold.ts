import { escapeHtml } from '@touched/widgets';
import type { DemoFootprint } from '../data/types.js';
import { getRatingSemanticLabel, t } from '../i18n.js';
import { formatEditorialDate, resolveFootprintBadges } from './format-editorial.js';

export interface FoldedFootprintGroup {
  latest: DemoFootprint;
  earlier: DemoFootprint[];
}

/**
 * Collapse multiple historical footprints from the same (userHandle, workId)
 * into one representative latest card while preserving their input ordering.
 */
export function foldFootprintsByUserWork(footprints: DemoFootprint[]): FoldedFootprintGroup[] {
  const groups: FoldedFootprintGroup[] = [];
  const byKey = new Map<string, FoldedFootprintGroup>();
  for (const fp of footprints) {
    const key = `${(fp.userHandle || '').toLowerCase()}::${fp.workId}`;
    const existing = byKey.get(key);
    if (!existing) {
      const group: FoldedFootprintGroup = { latest: fp, earlier: [] };
      byKey.set(key, group);
      groups.push(group);
    } else {
      existing.earlier.push(fp);
    }
  }
  return groups;
}

/**
 * Quiet expandable drawer rendered inside a footprint card when older logs
 * from the same user on the same work were folded into it.
 */
export function renderFoldedEarlierLogsHtml(
  earlier?: DemoFootprint[],
  renderRowComments?: (fp: DemoFootprint) => string,
): string {
  if (!earlier || earlier.length === 0) return '';
  const summaryLabel = t('wave2.earlierLogsCount', { count: earlier.length });
  const rows = earlier
    .map(old => {
      const tierLabel = old.ratingAtLog ? getRatingSemanticLabel(old.ratingAtLog) : undefined;
      const { statusText } = resolveFootprintBadges(old, tierLabel, t('saved4'));
      const dateStr = formatEditorialDate(old.createdAt);
      const bodyText = (old.content || '').trim();
      const commentsHtml = renderRowComments && old.comments?.length ? renderRowComments(old) : '';
      return `<div class="tp-folded-log-row" data-folded-log-id="${escapeHtml(old.id)}">
        <div class="tp-folded-log-meta">
          <span class="badge-mono">${escapeHtml(dateStr)}</span>
          ${statusText ? `<span class="badge-mono badge-accent">${escapeHtml(statusText)}</span>` : ''}
          ${tierLabel ? `<span class="badge-tier" data-tier="${old.ratingAtLog}">${escapeHtml(tierLabel)}</span>` : ''}
        </div>
        ${bodyText ? `<p class="tp-folded-log-body">${escapeHtml(bodyText)}</p>` : ''}
        ${commentsHtml}
      </div>`;
    })
    .join('');
  return `<details class="tp-folded-logs-drawer" data-folded-logs-count="${earlier.length}">
    <summary class="tp-folded-logs-summary">${escapeHtml(summaryLabel)}</summary>
    <div class="tp-folded-logs-list">${rows}</div>
  </details>`;
}

/** Map the 6 Web Add-Work media types cleanly onto WorkCategory + subtype. */
export function resolveMediaTypeSelection(raw: string | undefined): {
  category: 'game' | 'screen' | 'book' | 'audio' | 'other';
  subtype: string;
} {
  switch ((raw || '').trim().toLowerCase()) {
    case 'game':
      return { category: 'game', subtype: '' };
    case 'anime':
      return { category: 'screen', subtype: 'anime' };
    case 'book':
      return { category: 'book', subtype: '' };
    case 'movie':
    case 'screen':
      return { category: 'screen', subtype: 'movie' };
    case 'music':
    case 'audio':
      return { category: 'audio', subtype: 'music' };
    default:
      return { category: 'other', subtype: '' };
  }
}

/** True when a mark call is a pure 1-click silent collect without rating/note/status. */
export function isSilentCollectInput(input: {
  note?: string;
  rating?: number;
  status?: string;
  systemList?: string;
}): boolean {
  const hasNote = Boolean((input.note || '').trim());
  const hasRating = typeof input.rating === 'number' && input.rating >= 1 && input.rating <= 5;
  const hasStatus = Boolean((input.status || '').trim());
  const list = (input.systemList || '').trim();
  return !hasNote && !hasRating && !hasStatus && (list === '' || list === 'ready' || list === 'archive');
}
