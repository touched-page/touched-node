import { normalizeExternalNodeUrl } from './node-url.js';

export interface FollowedDirectNode {
  handle: string;
  displayName: string;
  nodeUrl: string;
  host: string;
}

export interface DirectNodeDedupHubCard {
  id: string;
  kind: 'review' | 'article';
  authorHandle: string;
  sourceKeys?: string[];
  workNormTitles?: string[];
  postSlug?: string;
  postTitleNorm?: string;
  tsMs: number;
}

export interface DirectNodeDedupIncoming {
  id: string;
  kind: 'review' | 'article';
  authorHandles: string[];
  sourceKeys?: string[];
  workNormTitles?: string[];
  postSlug?: string;
  postTitleNorm?: string;
  tsMs: number;
  isNsfw?: boolean;
}

export interface DirectNodeMuteFilter {
  handles?: Iterable<string>;
  sourceKeys?: Iterable<string>;
}

export interface DirectNodeMergePlan {
  supersededHubIds: Set<string>;
  keptIncomingIds: Set<string>;
  mergedOrder: Array<{ source: 'hub' | 'direct'; id: string; tsMs: number }>;
}

const FRESHNESS_SKEW_MS = 1000;
const FOLLOWED_DIRECT_NODES_MAX = 50;

/** Normalizes a work or post title for cross-origin deduplication. */
export function normalizeDedupTitle(raw?: string | null): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\u3000《》「」『』【】()（）[\]{}<>·•・:：\-—–_.,，。!！?？'"“”‘’/\\]+/g, '');
}

/** Collects deduplicated normalized title keys for a work across primary title + aliases. */
export function collectDedupWorkTitles(
  primaryTitle?: string | null,
  titlesI18n?: Record<string, string[]> | null,
): string[] {
  const set = new Set<string>();
  const add = (raw?: string | null) => {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) return;
    const full = normalizeDedupTitle(trimmed);
    if (full) set.add(full);
    const stripped = trimmed.replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (stripped && stripped !== trimmed) {
      const clean = normalizeDedupTitle(stripped);
      if (clean) set.add(clean);
    }
  };
  add(primaryTitle);
  if (titlesI18n && typeof titlesI18n === 'object') {
    for (const list of Object.values(titlesI18n)) {
      if (!Array.isArray(list)) continue;
      for (const alias of list) add(alias);
    }
  }
  return [...set].slice(0, 24);
}

/** Extracts normalized lowercase `namespace:externalId` keys from source references. */
export function extractNormalizedSourceKeys(
  sources?: ReadonlyArray<{ namespace?: string | null; externalId?: string | null }> | null,
): string[] {
  if (!Array.isArray(sources) || sources.length === 0) return [];
  const out = new Set<string>();
  for (const src of sources) {
    const ns = String(src?.namespace ?? '').trim().toLowerCase();
    const ext = String(src?.externalId ?? '').trim().toLowerCase();
    if (!ns || !ext) continue;
    out.add(`${ns}:${ext}`);
  }
  return [...out];
}

/** Validates and sanitizes an untrusted array of followed direct-node records. */
export function sanitizeFollowedDirectNodes(raw: unknown): FollowedDirectNode[] {
  if (!Array.isArray(raw)) return [];
  const out: FollowedDirectNode[] = [];
  const seenUrls = new Set<string>();
  for (const entry of raw) {
    if (out.length >= FOLLOWED_DIRECT_NODES_MAX) break;
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const obj = entry as Record<string, unknown>;
    const rawUrl = typeof obj.nodeUrl === 'string' ? obj.nodeUrl : '';
    const nodeUrl = normalizeExternalNodeUrl(rawUrl);
    if (!nodeUrl || seenUrls.has(nodeUrl)) continue;
    const handle = String(obj.handle ?? '').replace(/^@+/, '').trim().slice(0, 64);
    if (!handle) continue;
    const displayName = String(obj.displayName ?? '').trim().slice(0, 80) || handle;
    seenUrls.add(nodeUrl);
    out.push({
      handle,
      displayName,
      nodeUrl,
      host: new URL(nodeUrl).host,
    });
  }
  return out;
}

function normLowerList(list?: ReadonlyArray<string>): string[] {
  if (!list || list.length === 0) return [];
  const set = new Set<string>();
  for (const item of list) {
    const v = String(item ?? '').trim().toLowerCase();
    if (v) set.add(v);
  }
  return [...set];
}

function listsOverlap(a: ReadonlyArray<string>, b: ReadonlyArray<string>): boolean {
  if (a.length === 0 || b.length === 0) return false;
  const setA = new Set(a);
  return b.some(item => setA.has(item));
}

function postSlugsMatch(a?: string, b?: string): boolean {
  const sa = String(a ?? '').trim().toLowerCase();
  const sb = String(b ?? '').trim().toLowerCase();
  if (!sa || !sb) return false;
  if (sa === sb) return true;
  // Handle deterministic user-scoped import slugs (`slug-a1b2c3d4`).
  return (
    (sa.length === sb.length + 9 && sa.startsWith(`${sb}-`) && /^[a-f0-9]{8}$/.test(sa.slice(-8))) ||
    (sb.length === sa.length + 9 && sb.startsWith(`${sa}-`) && /^[a-f0-9]{8}$/.test(sb.slice(-8)))
  );
}

/** Checks whether a direct-pulled item represents the same author + entity as a hub card. */
export function isDirectItemMatchingHubCard(
  hub: DirectNodeDedupHubCard,
  incoming: DirectNodeDedupIncoming,
): boolean {
  if (hub.kind !== incoming.kind) return false;
  const hubAuthor = hub.authorHandle.trim().toLowerCase();
  if (!hubAuthor) return false;
  const incAuthors = normLowerList(incoming.authorHandles);
  if (!incAuthors.includes(hubAuthor)) return false;

  if (hub.kind === 'review') {
    const hubSources = normLowerList(hub.sourceKeys);
    const incSources = normLowerList(incoming.sourceKeys);
    if (listsOverlap(hubSources, incSources)) return true;
    const hubTitles = normLowerList(hub.workNormTitles);
    const incTitles = normLowerList(incoming.workNormTitles);
    return listsOverlap(hubTitles, incTitles);
  }

  if (postSlugsMatch(hub.postSlug, incoming.postSlug)) return true;
  const hubTitle = String(hub.postTitleNorm ?? '').trim().toLowerCase();
  const incTitle = String(incoming.postTitleNorm ?? '').trim().toLowerCase();
  return Boolean(hubTitle && incTitle && hubTitle === incTitle);
}

/**
 * Computes smart deduplication & chronological merge between Cloud hub cards and direct-pulled peer items.
 * - Filters muted authors/works and NSFW items when `nsfwMode === 'hide'`.
 * - Deduplicates matching same-author reviews (sourceKey or normalized work title) and posts (slug or normalized title).
 * - Direct node wins when fresher or equal (`incoming.tsMs >= hub.tsMs - 1000`), replacing/hiding stale hub cards.
 */
export function computeDirectNodeMergePlan(opts: {
  hubCards: ReadonlyArray<DirectNodeDedupHubCard>;
  incomingItems: ReadonlyArray<DirectNodeDedupIncoming>;
  nsfwMode?: 'hide' | 'blur' | 'show';
  mutes?: DirectNodeMuteFilter;
}): DirectNodeMergePlan {
  const nsfwMode = opts.nsfwMode ?? 'blur';
  const mutedHandles = new Set(
    Array.from(opts.mutes?.handles ?? [], h => String(h).trim().toLowerCase()).filter(Boolean),
  );
  const mutedSources = new Set(
    Array.from(opts.mutes?.sourceKeys ?? [], k => String(k).trim().toLowerCase()).filter(Boolean),
  );

  const supersededHubIds = new Set<string>();
  const keptIncomingIds = new Set<string>();
  const seenIncomingEntities: DirectNodeDedupIncoming[] = [];
  const mergedOrder: Array<{ source: 'hub' | 'direct'; id: string; tsMs: number }> = [];

  for (const item of opts.incomingItems) {
    if (nsfwMode === 'hide' && item.isNsfw === true) continue;
    const authors = normLowerList(item.authorHandles);
    if (authors.some(h => mutedHandles.has(h))) continue;
    const srcKeys = normLowerList(item.sourceKeys);
    if (srcKeys.some(k => mutedSources.has(k))) continue;

    // Deduplicate across duplicate direct/manual node feeds for the same peer.
    const dupOfKept = seenIncomingEntities.some(prev => {
      if (prev.kind !== item.kind) return false;
      if (!listsOverlap(normLowerList(prev.authorHandles), authors)) return false;
      if (item.kind === 'review') {
        return (
          listsOverlap(normLowerList(prev.sourceKeys), srcKeys) ||
          listsOverlap(normLowerList(prev.workNormTitles), normLowerList(item.workNormTitles))
        );
      }
      return (
        postSlugsMatch(prev.postSlug, item.postSlug) ||
        Boolean(prev.postTitleNorm && item.postTitleNorm && prev.postTitleNorm === item.postTitleNorm)
      );
    });
    if (dupOfKept) continue;

    const matchingHubs = opts.hubCards.filter(hub => isDirectItemMatchingHubCard(hub, item));
    if (matchingHubs.length > 0) {
      const newestHubTs = Math.max(...matchingHubs.map(h => h.tsMs));
      if (item.tsMs >= newestHubTs - FRESHNESS_SKEW_MS) {
        for (const hub of matchingHubs) supersededHubIds.add(hub.id);
        keptIncomingIds.add(item.id);
        seenIncomingEntities.push(item);
        mergedOrder.push({ source: 'direct', id: item.id, tsMs: item.tsMs });
      }
      // If hub is strictly fresher, leave hub visible and suppress stale duplicate.
      continue;
    }

    keptIncomingIds.add(item.id);
    seenIncomingEntities.push(item);
    mergedOrder.push({ source: 'direct', id: item.id, tsMs: item.tsMs });
  }

  for (const hub of opts.hubCards) {
    if (supersededHubIds.has(hub.id)) continue;
    mergedOrder.push({ source: 'hub', id: hub.id, tsMs: hub.tsMs });
  }

  mergedOrder.sort((a, b) => b.tsMs - a.tsMs || b.id.localeCompare(a.id));
  return { supersededHubIds, keptIncomingIds, mergedOrder };
}
