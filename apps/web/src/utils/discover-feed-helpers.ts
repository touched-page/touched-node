import type {
  DemoArticle,
  DemoFootprint,
  DemoWork,
  DiscoverBatchRatingItem,
  DiscoverFeedEntry,
  DiscoverFeedKind,
  DiscoverFeedReason,
  DiscoverFeedTab,
  DiscoverViewerWorkState,
} from '../data/types.js';
import { cleanWorkTitle, getBaseRatingSemanticLabel, localizedWorkTitle, t } from '../i18n.js';
import { formatEditorialDate } from './format-editorial.js';
import { isWorkNsfw } from './nsfw.js';
import { normalizeIsoTimestamp } from './touched-protocol.js';

export const DISCOVER_FEED_DEFAULT_LIMIT = 20;
export const DISCOVER_FEED_MAX_LIMIT = 20;

export interface DecodedFeedCursor {
  mode: 'chrono' | 'rec';
  ts?: string;
  id?: string;
  skip?: string[];
  offset?: number;
}

export interface TastePeerProfile {
  score: number;
  sharedCount: number;
  sharedTier5Count: number;
  topSharedWorkTitle?: string;
}

export function clampDiscoverFeedLimit(raw?: number | string | null): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n) || n <= 0) return DISCOVER_FEED_DEFAULT_LIMIT;
  return Math.min(DISCOVER_FEED_MAX_LIMIT, Math.max(1, Math.floor(n)));
}

export function parseDiscoverFeedTab(raw?: string | null): DiscoverFeedTab {
  const v = (raw ?? '').trim().toLowerCase();
  if (v === 'following') return 'following';
  return 'recommended';
}

export function parseDiscoverFeedKind(raw?: string | null): DiscoverFeedKind {
  const v = (raw ?? '').trim().toLowerCase();
  if (v === 'reviews' || v === 'review' || v === 'footprint') return 'reviews';
  if (v === 'posts' || v === 'post' || v === 'article' || v === 'articles') return 'posts';
  return 'all';
}

export function parseExcludeIdsParam(raw?: string | null): string[] {
  if (!raw) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of raw.split(',')) {
    const clean = part.trim();
    if (!clean || clean.length > 140 || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= 500) break;
  }
  return out;
}

export function encodeFeedCursor(payload: DecodedFeedCursor): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeFeedCursor(raw?: string | null): DecodedFeedCursor | null {
  if (!raw || raw.length > 2048) return null;
  try {
    const parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as Partial<DecodedFeedCursor>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.mode === 'rec') {
      const offset = typeof parsed.offset === 'number' && Number.isFinite(parsed.offset) && parsed.offset >= 0
        ? Math.floor(parsed.offset)
        : 0;
      return { mode: 'rec', offset };
    }
    if (parsed.mode === 'chrono' && typeof parsed.ts === 'string' && typeof parsed.id === 'string') {
      const skip = Array.isArray(parsed.skip)
        ? parsed.skip.filter((s): s is string => typeof s === 'string' && s.length <= 120).slice(0, 40)
        : undefined;
      return { mode: 'chrono', ts: parsed.ts, id: parsed.id, ...(skip?.length ? { skip } : {}) };
    }
    return null;
  } catch (error) {
    console.warn('[touched.page] Invalid discover feed cursor:', error);
    return null;
  }
}

export function feedDayKeyFromIso(raw?: string): string {
  const iso = formatEditorialDate(raw);
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : '';
}

export function compareChronoEntriesDesc(
  a: { timestamp: string; id: string },
  b: { timestamp: string; id: string },
): number {
  const ta = Date.parse(normalizeIsoTimestamp(a.timestamp));
  const tb = Date.parse(normalizeIsoTimestamp(b.timestamp));
  const msA = Number.isNaN(ta) ? 0 : ta;
  const msB = Number.isNaN(tb) ? 0 : tb;
  if (msB !== msA) return msB - msA;
  return b.id.localeCompare(a.id);
}

export function workSourceKeys(work?: DemoWork): string[] {
  if (!work?.sourceRefs?.length) return [];
  return Array.from(
    new Set(
      work.sourceRefs
        .map(ref => `${ref.namespace}:${ref.externalId}`.trim())
        .filter(Boolean),
    ),
  );
}

/**
 * Collapses >= 2 rating-only (empty summaryNote/content) reviews by the same author
 * on the same calendar day (YYYY-MM-DD) into ONE `batch_ratings` entry.
 * Written reviews always stay individual `review` cards.
 */
export function collapseSameDayBatchRatings(opts: {
  reviews: DemoFootprint[];
  works: Record<string, DemoWork>;
  avatars?: Record<string, string>;
  viewerStatesByWorkId?: Record<string, DiscoverViewerWorkState>;
}): DiscoverFeedEntry[] {
  const { reviews, works, avatars = {}, viewerStatesByWorkId = {} } = opts;
  const entries: DiscoverFeedEntry[] = [];
  const ratingOnlyGroups = new Map<string, DemoFootprint[]>();

  for (const rev of reviews) {
    const hasText = Boolean((rev.content || '').trim());
    const hasRating = typeof rev.ratingAtLog === 'number' && rev.ratingAtLog >= 1 && rev.ratingAtLog <= 5;
    const dayKey = feedDayKeyFromIso(rev.createdAt);
    if (hasText || !hasRating || !dayKey) {
      const ts = normalizeIsoTimestamp(rev.createdAt);
      entries.push({
        id: `review:${rev.id}`,
        kind: 'review',
        timestamp: ts,
        dayKey,
        review: rev,
        sourceKeys: workSourceKeys(works[rev.workId]),
      });
      continue;
    }
    const groupKey = `${rev.userHandle.toLowerCase()}::${dayKey}`;
    const list = ratingOnlyGroups.get(groupKey) ?? [];
    list.push(rev);
    ratingOnlyGroups.set(groupKey, list);
  }

  for (const group of ratingOnlyGroups.values()) {
    group.sort((a, b) => compareChronoEntriesDesc(
      { timestamp: normalizeIsoTimestamp(a.createdAt), id: a.id },
      { timestamp: normalizeIsoTimestamp(b.createdAt), id: b.id },
    ));
    if (group.length === 1) {
      const only = group[0];
      entries.push({
        id: `review:${only.id}`,
        kind: 'review',
        timestamp: normalizeIsoTimestamp(only.createdAt),
        dayKey: feedDayKeyFromIso(only.createdAt),
        review: only,
        sourceKeys: workSourceKeys(works[only.workId]),
      });
      continue;
    }
    const lead = group[0];
    const dateKey = feedDayKeyFromIso(lead.createdAt);
    const items: DiscoverBatchRatingItem[] = group.map(rev => {
      const work = works[rev.workId];
      return {
        stateId: rev.id,
        workId: rev.workId,
        workTitle: work?.primaryTitle || rev.workTitle,
        category: work?.category || rev.category,
        coverUrl: work?.coverUrl,
        isNsfw: isWorkNsfw(work),
        rating: rev.ratingAtLog!,
        statusText: rev.partProgressText || rev.statusAtLog || '',
        updatedAt: normalizeIsoTimestamp(rev.createdAt),
        sourceKeys: workSourceKeys(work),
        viewerState: viewerStatesByWorkId[rev.workId],
      };
    });
    entries.push({
      id: `batch:${lead.userHandle.toLowerCase()}:${dateKey}`,
      kind: 'batch_ratings',
      userHandle: lead.userHandle,
      userName: lead.userName,
      avatarUrl: avatars[lead.userHandle.toLowerCase()],
      dateKey,
      dayKey: dateKey,
      timestamp: normalizeIsoTimestamp(lead.createdAt),
      items,
    });
  }

  entries.sort(compareChronoEntriesDesc);
  return entries;
}

export function articleToFeedEntry(art: DemoArticle, works: Record<string, DemoWork>): DiscoverFeedEntry {
  const ts = normalizeIsoTimestamp(art.publishedAt);
  const linkedWorkIds = Array.from(new Set([art.workId, ...(art.workIds ?? [])].filter(Boolean)));
  const sourceKeys = Array.from(
    new Set(linkedWorkIds.flatMap(id => workSourceKeys(works[id]))),
  );
  return {
    id: `post:${art.id}`,
    kind: 'post',
    timestamp: ts,
    dayKey: feedDayKeyFromIso(art.publishedAt),
    article: art,
    sourceKeys,
  };
}

export function scoreRecommendedCandidate(input: {
  kind: 'review' | 'post';
  peer?: TastePeerProfile;
  isSelf: boolean;
  rating?: number;
  textLength: number;
  viewerHasSeenWork: boolean;
  timestampMs: number;
  nowMs?: number;
}): number {
  const nowMs = input.nowMs ?? Date.now();
  const ageDays = Math.max(0, (nowMs - input.timestampMs) / 86_400_000);
  const freshnessDecay = 1 / Math.pow(1 + ageDays / 14, 0.75);
  const peerScore = input.peer?.score ?? 0;
  const authorAffinityScore = peerScore > 0 ? peerScore * 6.5 : peerScore < 0 ? peerScore * 4.0 : 0;
  let unseenGemBonus = 0;
  if (input.kind === 'review') {
    if (input.viewerHasSeenWork) {
      unseenGemBonus = -2.5;
    } else if (input.rating === 5) {
      unseenGemBonus = 3.0;
    } else if (input.rating === 4) {
      unseenGemBonus = 1.8;
    } else {
      unseenGemBonus = 0.5;
    }
  } else {
    unseenGemBonus = input.viewerHasSeenWork ? -0.6 : 1.2;
  }
  const textRichnessBonus =
    input.kind === 'post'
      ? 2.0
      : input.textLength >= 36
        ? 1.6
        : input.textLength >= 12
          ? 1.0
          : 0.4;
  const selfPenalty = input.isSelf ? -7.5 : 0;
  const base = 1.8 + authorAffinityScore + unseenGemBonus + textRichnessBonus + selfPenalty;
  return base * freshnessDecay;
}

export function buildWhiteBoxReason(input: {
  peer?: TastePeerProfile;
  isSelf: boolean;
  kind: 'review' | 'post';
  rating?: number;
}): DiscoverFeedReason | undefined {
  if (input.isSelf || !input.peer || input.peer.score <= 0 || input.peer.sharedCount < 1) {
    return undefined;
  }
  if (input.peer.sharedTier5Count >= 1) {
    return {
      code: 'shared_works',
      sharedCount: input.peer.sharedCount,
      sharedTier5Count: input.peer.sharedTier5Count,
    };
  }
  if (input.peer.sharedCount >= 2) {
    return {
      code: 'shared_works',
      sharedCount: input.peer.sharedCount,
      sharedTier5Count: 0,
    };
  }
  if (input.peer.topSharedWorkTitle) {
    return {
      code: 'because_liked_work',
      workTitle: cleanWorkTitle(input.peer.topSharedWorkTitle),
    };
  }
  if (input.kind === 'review' && input.rating === 5) {
    return { code: 'taste_peer_tier5', tier: 5 };
  }
  return { code: 'shared_works', sharedCount: input.peer.sharedCount, sharedTier5Count: 0 };
}

export function formatFeedReasonText(reason?: DiscoverFeedReason): string {
  if (!reason) return '';
  if (reason.code === 'shared_works') {
    const shared = Math.max(1, reason.sharedCount ?? 1);
    const tier5 = Math.max(0, reason.sharedTier5Count ?? 0);
    if (tier5 >= 1) {
      return t('feed.reasonSharedBoth', {
        shared,
        tier5,
        tier5Label: getBaseRatingSemanticLabel(5) ?? 'S',
      });
    }
    return t('feed.reasonSharedWorks', { shared });
  }
  if (reason.code === 'because_liked_work' && reason.workTitle) {
    return t('feed.reasonBecauseLiked', { title: cleanWorkTitle(reason.workTitle) });
  }
  if (reason.code === 'taste_peer_tier5') {
    const tierLabel = getBaseRatingSemanticLabel(reason.tier ?? 5) ?? 'S';
    return t('feed.reasonTastePeerTier5', { tierLabel });
  }
  return '';
}

export function interleaveByAuthorDiversity<T>(
  ranked: readonly T[],
  getAuthor: (item: T) => string,
  lookahead = 10,
): T[] {
  const pool = [...ranked];
  const result: T[] = [];
  let prevAuthor = '';
  while (pool.length > 0) {
    let pickIdx = 0;
    if (prevAuthor && getAuthor(pool[0]) === prevAuthor) {
      const maxScan = Math.min(pool.length, lookahead);
      for (let i = 1; i < maxScan; i++) {
        if (getAuthor(pool[i]) !== prevAuthor) {
          pickIdx = i;
          break;
        }
      }
    }
    const [picked] = pool.splice(pickIdx, 1);
    result.push(picked);
    prevAuthor = getAuthor(picked);
  }
  return result;
}

export function formatBatchWorkTitle(work: DemoWork | undefined, fallbackTitle: string): string {
  return cleanWorkTitle(localizedWorkTitle(work) || fallbackTitle);
}
