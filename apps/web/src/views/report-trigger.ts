import { escapeHtml } from '@touched/widgets';
import { formatWorkTitleRef, t } from '../i18n.js';
import { currentPersonalNodeState } from '../utils/auth-path.js';

export type ReportTargetType = 'work' | 'review' | 'article' | 'user' | 'comment';

export function renderReportFlagSvg(size: 13 | 14 = 14): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`;
}

export const REPORT_FLAG_SVG = renderReportFlagSvg(14);

export function canRenderPlatformReportTriggers(): boolean {
  return !currentPersonalNodeState();
}

export function buildReviewReportLabel(authorHandle: string, workCleanTitle: string): string {
  const author = authorHandle ? `@${authorHandle.replace(/^@+/, '')}` : '';
  const workRef = formatWorkTitleRef(workCleanTitle);
  return author ? t('guardrails.targetLabelReview', { author, work: workRef }) : workRef;
}

export function buildCommentReportLabel(authorHandle: string | undefined, cleanAuthor: string): string {
  const cleanHandle = (authorHandle || '').replace(/^@+/, '').trim();
  const author = cleanHandle && cleanHandle !== 'deleted' ? `@${cleanHandle}` : cleanAuthor.trim();
  return author ? t('guardrails.targetLabelComment', { author }) : '';
}

export function renderReportTriggerButton(opts: {
  targetType: ReportTargetType;
  targetId: string;
  label: string;
  workId?: string;
  className: string;
  iconSize?: 13 | 14;
  extraAttrs?: string;
}): string {
  if (!canRenderPlatformReportTriggers() || !opts.targetId) return '';
  const actionLabel = t('guardrails.reportAction');
  const includeWorkId = (opts.targetType === 'work' || opts.targetType === 'review') && opts.workId;
  const workIdAttr = includeWorkId ? ` data-report-work-id="${escapeHtml(opts.workId!)}"` : '';
  const extraAttrs = opts.extraAttrs ? ` ${opts.extraAttrs.trim()}` : '';
  return `<button type="button" class="${escapeHtml(opts.className)}" data-report-trigger data-report-target-type="${escapeHtml(opts.targetType)}" data-report-target-id="${escapeHtml(opts.targetId)}"${workIdAttr} data-report-label="${escapeHtml(opts.label.trim())}" title="${escapeHtml(actionLabel)}" aria-label="${escapeHtml(actionLabel)}"${extraAttrs}>${renderReportFlagSvg(opts.iconSize ?? 14)}<span class="sr-only">${escapeHtml(actionLabel)}</span></button>`;
}
