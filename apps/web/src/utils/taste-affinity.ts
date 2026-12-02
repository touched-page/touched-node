import type { DemoArticle, DemoFootprint } from '../data/types.js';

export type WorkSortMode = 'taste' | 'latest' | 'top';

export function resolveWorkSortParam(rawSort: string | undefined | null, hasViewer: boolean): WorkSortMode {
  const normalized = (rawSort ?? '').trim().toLowerCase();
  if (normalized === 'latest') return 'latest';
  if (normalized === 'top' || normalized === 'popular') return 'top';
  if (normalized === 'taste') return hasViewer ? 'taste' : 'top';
  return hasViewer ? 'taste' : 'top';
}

export function pairRatingAffinity(viewerRating: number, authorRating: number): number {
  const d = Math.abs(viewerRating - authorRating);
  if (d === 0) {
    if (viewerRating === 5) return 3.0;
    if (viewerRating === 1) return 2.5;
    return 2.0;
  }
  if (d === 1) return 1.0;
  if (d === 2) return 0;
  if (d === 3) return -1.5;
  return -2.5;
}

export function computeTasteAffinityScore(input: {
  isFollowing: boolean;
  pairSum: number;
  sharedOtherCount: number;
}): number {
  const smoothedTaste =
    input.sharedOtherCount > 0 ? input.pairSum / (Math.sqrt(input.sharedOtherCount) + 2) : 0;
  return (input.isFollowing ? 100 : 0) + smoothedTaste;
}

function hasReviewBody(fp: Pick<DemoFootprint, 'content'>): number {
  return (fp.content || '').trim().length > 0 ? 1 : 0;
}

export function sortWorkReviews<T extends DemoFootprint>(
  reviews: readonly T[],
  sort: WorkSortMode,
  affinityByHandle: Record<string, number> = {},
): T[] {
  const list = [...reviews];
  if (sort === 'latest') {
    return list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }
  if (sort === 'top') {
    return list.sort(
      (a, b) =>
        (b.likeCount ?? 0) - (a.likeCount ?? 0) ||
        hasReviewBody(b) - hasReviewBody(a) ||
        (b.createdAt || '').localeCompare(a.createdAt || ''),
    );
  }
  return list.sort((a, b) => {
    const scoreDiff = (affinityByHandle[b.userHandle] ?? 0) - (affinityByHandle[a.userHandle] ?? 0);
    if (Math.abs(scoreDiff) > 1e-9) return scoreDiff;
    return hasReviewBody(b) - hasReviewBody(a) || (b.createdAt || '').localeCompare(a.createdAt || '');
  });
}

export function sortWorkArticles<T extends DemoArticle>(
  articles: readonly T[],
  sort: WorkSortMode,
  affinityByHandle: Record<string, number> = {},
): T[] {
  const list = [...articles];
  if (sort === 'latest') {
    return list.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  }
  if (sort === 'top') {
    return list.sort(
      (a, b) =>
        (b.likeCount ?? 0) - (a.likeCount ?? 0) ||
        (b.publishedAt || '').localeCompare(a.publishedAt || ''),
    );
  }
  return list.sort((a, b) => {
    const scoreDiff = (affinityByHandle[b.userHandle] ?? 0) - (affinityByHandle[a.userHandle] ?? 0);
    if (Math.abs(scoreDiff) > 1e-9) return scoreDiff;
    return (
      (b.likeCount ?? 0) - (a.likeCount ?? 0) ||
      (b.publishedAt || '').localeCompare(a.publishedAt || '')
    );
  });
}
