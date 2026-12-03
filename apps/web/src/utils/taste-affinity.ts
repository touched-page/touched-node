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

export interface PeerTasteDistribution {
  totalRatedCount: number;
  maxSingleTierCount: number;
  tierCounts?: ReadonlyArray<number>;
}

const LOG_5 = Math.log(5);

function computeNormalizedEntropy(peer: PeerTasteDistribution, totalRated: number): number {
  const hasTierCounts =
    Array.isArray(peer.tierCounts) && peer.tierCounts.some(count => count > 0);
  const buckets = hasTierCounts
    ? peer.tierCounts!
    : [peer.maxSingleTierCount, Math.max(0, totalRated - peer.maxSingleTierCount)];
  const total = buckets.reduce((sum, count) => sum + (count > 0 ? count : 0), 0);
  if (total <= 0) return 0;
  let entropy = 0;
  for (const count of buckets) {
    if (count <= 0) continue;
    const p = count / total;
    entropy -= p * Math.log(p);
  }
  return Math.max(0, Math.min(1, entropy / LOG_5));
}

export function computePeerTasteDamping(input: {
  sharedCount: number;
  viewerRatedCount?: number;
  peer?: PeerTasteDistribution | null;
}): number {
  if (!input.peer || input.peer.totalRatedCount <= 0) return 1;
  const n = input.peer.totalRatedCount;
  const topShare = Math.max(0, Math.min(1, input.peer.maxSingleTierCount / n));
  const hNorm = computeNormalizedEntropy(input.peer, n);

  let entropyFactor: number;
  if (n < 5) {
    entropyFactor = 1;
  } else if (topShare >= 0.9) {
    entropyFactor = n >= 10 ? 0.08 : 0.14;
  } else if (topShare >= 0.75) {
    entropyFactor = Math.max(0.3, Math.min(0.85, 0.32 + 0.52 * hNorm));
  } else {
    entropyFactor = Math.min(1, 0.78 + 0.32 * hNorm);
  }

  let coverageFactor = 1;
  if (input.viewerRatedCount && input.viewerRatedCount > 0) {
    const unionCount = Math.max(1, input.viewerRatedCount + n - input.sharedCount);
    const jaccard = Math.min(1, Math.max(0, input.sharedCount / unionCount));
    coverageFactor = 0.55 + 0.45 * Math.sqrt(Math.min(1, jaccard * 2.5));
  }

  return Math.max(0.05, Math.min(1, entropyFactor * coverageFactor));
}

export function computeTasteAffinityScore(input: {
  isFollowing: boolean;
  pairSum: number;
  sharedOtherCount: number;
  viewerRatedCount?: number;
  peerDistribution?: PeerTasteDistribution | null;
}): number {
  let smoothedTaste =
    input.sharedOtherCount > 0 ? input.pairSum / (Math.sqrt(input.sharedOtherCount) + 2) : 0;
  if (smoothedTaste > 0 && input.peerDistribution) {
    smoothedTaste *= computePeerTasteDamping({
      sharedCount: input.sharedOtherCount,
      viewerRatedCount: input.viewerRatedCount,
      peer: input.peerDistribution,
    });
  }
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
