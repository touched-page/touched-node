import { escapeHtml } from '@touched/widgets';
import type { DemoFootprint } from '../data/types.js';
import type { ReviewerSocialContext } from '../data/repository.js';
import { getBaseRatingSemanticLabel, t } from '../i18n.js';
import type { FoldedFootprintGroup } from './footprint-fold.js';
import { buildLoginHref, sanitizeSafeRelativePath } from './auth-path.js';

export { sanitizeSafeRelativePath };

export type WorkTierFilter = 'all' | '5' | '4' | '3' | '2' | '1';
export type WorkDetailTab = 'reviews' | 'posts';
export const WORK_TIER_LEVELS = [5, 4, 3, 2, 1] as const;

export function parseWorkTierParam(raw?: string | null): WorkTierFilter {
  const val = (raw ?? '').trim();
  if (val === '5' || val === '4' || val === '3' || val === '2' || val === '1') return val;
  return 'all';
}

export function parseWorkTabParam(raw?: string | null): WorkDetailTab {
  const val = (raw ?? '').trim().toLowerCase();
  return val === 'posts' || val === 'articles' ? 'posts' : 'reviews';
}

export function effectiveReviewTier(item: DemoFootprint | FoldedFootprintGroup): 1 | 2 | 3 | 4 | 5 | undefined {
  if ('latest' in item) {
    const latest = item.latest.ratingAtLog;
    if (typeof latest === 'number' && latest >= 1 && latest <= 5) return latest as 1 | 2 | 3 | 4 | 5;
    for (const old of item.earlier) {
      if (typeof old.ratingAtLog === 'number' && old.ratingAtLog >= 1 && old.ratingAtLog <= 5) {
        return old.ratingAtLog as 1 | 2 | 3 | 4 | 5;
      }
    }
    return undefined;
  }
  const rating = item.ratingAtLog;
  return typeof rating === 'number' && rating >= 1 && rating <= 5 ? (rating as 1 | 2 | 3 | 4 | 5) : undefined;
}

export const effectiveGroupTier = effectiveReviewTier;

export function computeWorkTierBreakdown(items: Array<DemoFootprint | FoldedFootprintGroup>): {
  total: number;
  counts: Record<'5' | '4' | '3' | '2' | '1', number>;
} {
  const counts: Record<'5' | '4' | '3' | '2' | '1', number> = { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 };
  for (const item of items) {
    const tier = effectiveReviewTier(item);
    if (tier) counts[String(tier) as '5' | '4' | '3' | '2' | '1'] += 1;
  }
  return { total: items.length, counts };
}

export function buildWorkFilterHref(
  workId: string,
  opts: { sort: string; lang?: string; tier: WorkTierFilter; tab?: WorkDetailTab },
): string {
  const params = new URLSearchParams();
  const normalizedSort =
    opts.sort === 'taste'
      ? 'taste'
      : opts.sort === 'top' || opts.sort === 'popular'
        ? 'top'
        : 'latest';
  if (opts.tab === 'posts') params.set('tab', 'posts');
  params.set('sort', normalizedSort);
  if (opts.lang && opts.lang !== 'all') params.set('lang', opts.lang);
  if (opts.tab !== 'posts' && opts.tier !== 'all') params.set('tier', opts.tier);
  return `/works/${encodeURIComponent(workId)}?${params.toString()}`;
}

const PLUS_ICON_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
const CHECK_ICON_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const OVERLAP_ICON_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/></svg>';

export interface ReviewerCardSocialOptions {
  context?: ReviewerSocialContext;
  returnTo?: string;
  showInlineSubscribe?: boolean;
}

export function renderReviewerSubscribeHtml(opts: {
  authorHandle: string;
  viewerHandle: string | null;
  social?: ReviewerCardSocialOptions;
}): string {
  const { authorHandle, viewerHandle, social } = opts;
  if (!social?.showInlineSubscribe || !authorHandle) return '';
  if (viewerHandle && viewerHandle === authorHandle) return '';

  const safeReturnTo = sanitizeSafeRelativePath(social.returnTo);
  if (!viewerHandle) {
    const loginHref = buildLoginHref(safeReturnTo);
    return `<a href="${escapeHtml(loginHref)}" class="tp-inline-sub-btn tp-inline-sub-guest" data-guest-subscribe-link data-target-handle="${escapeHtml(authorHandle)}">${PLUS_ICON_SVG}<span>${escapeHtml(t('work.subscribe'))}</span></a>`;
  }

  const isFollowing = Boolean(social.context?.isFollowing);
  return `<form method="POST" action="/@${escapeHtml(authorHandle)}/follow" class="tp-inline-sub-form" data-inline-subscribe-form data-target-handle="${escapeHtml(authorHandle)}">
    ${safeReturnTo ? `<input type="hidden" name="returnTo" value="${escapeHtml(safeReturnTo)}" />` : ''}
    <button type="submit" class="tp-inline-sub-btn${isFollowing ? ' is-subscribed' : ''}" data-inline-subscribe-btn data-target-handle="${escapeHtml(authorHandle)}" data-following="${isFollowing ? 'true' : 'false'}" data-unfollow-label="${escapeHtml(t('social.unfollow'))}" aria-pressed="${isFollowing ? 'true' : 'false'}">
      <span class="tp-inline-sub-icon" data-sub-icon>${isFollowing ? CHECK_ICON_SVG : PLUS_ICON_SVG}</span>
      <span data-sub-label>${escapeHtml(isFollowing ? t('work.subscribed') : t('work.subscribe'))}</span>
    </button>
  </form>`;
}

export function renderReviewerOverlapHtml(opts: {
  authorHandle: string;
  viewerHandle: string | null;
  social?: ReviewerCardSocialOptions;
}): string {
  const { authorHandle, viewerHandle, social } = opts;
  if (!social?.showInlineSubscribe || !viewerHandle || !authorHandle || viewerHandle === authorHandle) return '';
  const shared = social.context?.sharedRatedCount ?? 0;
  if (shared < 1) return '';
  const tier5 = social.context?.sharedTier5Count ?? 0;
  const label =
    tier5 > 0
      ? t('work.overlapBoth', { shared, tier5, tier5Label: getBaseRatingSemanticLabel(5) || 'S' })
      : t('work.overlapRated', { shared });
  return `<a href="/@${escapeHtml(authorHandle)}?tab=library&amp;resonance=shared" class="tp-reviewer-overlap-link" data-reviewer-overlap="${escapeHtml(authorHandle)}" data-shared-count="${shared}" data-shared-tier5="${tier5}">${OVERLAP_ICON_SVG}<span>${escapeHtml(label)}<span class="tp-reviewer-overlap-arrow" aria-hidden="true">→</span></span></a>`;
}
