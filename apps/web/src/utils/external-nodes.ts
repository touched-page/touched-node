import {
  isTouchedPublicNodeV1,
  TOUCHED_PROTOCOL_VERSION,
  type TouchedExternalSourceRef,
  type TouchedPublicNodeV1,
} from '@touched/shared';
import { sanitizeEditorialStatus } from './format-editorial.js';
import { normalizeExternalNodeUrl, sanitizeExternalHttpUrl } from './node-url.js';
import { isAdultNamespace } from './nsfw.js';
import {
  normalizeIsoTimestamp,
  type TouchedProtocolSource,
} from './touched-protocol.js';

export { deriveNodeSpaceUrl, normalizeExternalNodeUrl, sanitizeExternalHttpUrl } from './node-url.js';

export const EXTERNAL_NODES_STORAGE_KEY = 'tp-external-nodes-v1';
export const EXTERNAL_NODES_CACHE_KEY = 'tp-external-nodes-cache-v1';
export const EXTERNAL_NODES_MAX = 50;
export const EXTERNAL_NODE_ITEMS_MAX = 50;
export const EXTERNAL_NODE_CACHE_TTL_MS = 5 * 60 * 1000;
export const EXTERNAL_NODE_FETCH_TIMEOUT_MS = 5000;

export interface ExternalNodeProfile {
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  spaceUrl: string;
  rssUrl: string;
  touchedJsonUrl: string;
  host: string;
  tierLabels?: Partial<Record<'5' | '4' | '3' | '2' | '1', string>>;
}

export interface ExternalNodeReview {
  id: string;
  rating: 1 | 2 | 3 | 4 | 5 | null;
  tierLabel: string | null;
  statusText: string;
  note: string;
  updatedAt: string;
  contentWarning?: 'nsfw';
  isNsfw?: boolean;
  work: {
    publicId: string;
    title: string;
    titlesI18n: Record<string, string[]>;
    category: string;
    coverUrl: string | null;
    workUrl: string | null;
    sources: TouchedProtocolSource[];
  };
}

export interface ExternalNodePost {
  id: string;
  slug?: string | null;
  title: string;
  summary: string;
  url: string;
  publishedAt: string;
  contentWarning?: 'nsfw';
  isNsfw?: boolean;
  workSources?: TouchedProtocolSource[];
}

export {
  isTouchedPublicNodeV1,
  TOUCHED_PROTOCOL_VERSION,
  type TouchedExternalSourceRef,
  type TouchedPublicNodeV1,
};

export interface ParsedExternalNodePayload {
  protocol: typeof TOUCHED_PROTOCOL_VERSION;
  fetchedFromUrl: string;
  profile: ExternalNodeProfile;
  reviews: ExternalNodeReview[];
  posts: ExternalNodePost[];
}

export interface StoredExternalNode {
  url: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  spaceUrl: string;
  rssUrl: string;
  host: string;
  addedAt: string;
}

export interface CachedExternalNodeEntry {
  fetchedAt: number;
  payload: ParsedExternalNodePayload;
}

export type ExternalNodesCacheMap = Record<string, CachedExternalNodeEntry>;

export interface ExternalFeedItem {
  id: string;
  kind: 'review' | 'article';
  source: 'external';
  nodeUrl: string;
  host: string;
  sortTs: string;
  searchText: string;
  isNsfw?: boolean;
  profile: ExternalNodeProfile;
  review?: ExternalNodeReview;
  post?: ExternalNodePost;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function asObj(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function cleanStr(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen).trim() : trimmed;
}

function deriveHandleFromUrl(urlStr: string): string {
  const safe = sanitizeExternalHttpUrl(urlStr);
  if (!safe) return 'node';
  const parsed = new URL(safe);
  const match = /\/@([^/]+)/.exec(parsed.pathname);
  if (!match?.[1]) return 'node';
  try {
    return cleanStr(decodeURIComponent(match[1]), 64) || 'node';
  } catch (error) {
    console.warn('[touched.page] Failed to decode external handle:', error);
    return cleanStr(match[1], 64) || 'node';
  }
}

function deriveSiblingNodeUrl(sourceUrl: string, suffix: '' | '/rss.xml'): string {
  const safe = sanitizeExternalHttpUrl(sourceUrl);
  if (!safe) return sourceUrl;
  const parsed = new URL(safe);
  const basePath = parsed.pathname.replace(/\/touched\.json$/i, '').replace(/\/+$/, '');
  parsed.pathname = `${basePath}${suffix}` || '/';
  parsed.search = '';
  parsed.hash = '';
  return parsed.toString();
}

function sanitizeTitlesI18n(raw: unknown): Record<string, string[]> {
  const obj = asObj(raw);
  if (!obj) return {};
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(obj).slice(0, 12)) {
    const cleanKey = cleanStr(key, 16);
    if (!cleanKey || !Array.isArray(value)) continue;
    const list = value.map(item => cleanStr(item, 300)).filter(Boolean).slice(0, 8);
    if (list.length > 0) out[cleanKey] = list;
  }
  return out;
}

function sanitizeTierLabels(raw: unknown): Partial<Record<'5' | '4' | '3' | '2' | '1', string>> | undefined {
  const obj = asObj(raw);
  if (!obj) return undefined;
  const out: Partial<Record<'5' | '4' | '3' | '2' | '1', string>> = {};
  for (const key of ['5', '4', '3', '2', '1'] as const) {
    const val = cleanStr(obj[key], 24);
    if (val) out[key] = val;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeSources(raw: unknown): TouchedProtocolSource[] {
  if (!Array.isArray(raw)) return [];
  const out: TouchedProtocolSource[] = [];
  for (const entry of raw) {
    if (out.length >= 10) break;
    const obj = asObj(entry);
    const canonicalUrl = obj ? sanitizeExternalHttpUrl(obj.canonicalUrl) : null;
    if (!obj || !canonicalUrl) continue;
    const namespace = cleanStr(obj.namespace, 40) || 'web';
    const ref: TouchedExternalSourceRef = {
      namespace,
      externalId: cleanStr(obj.externalId, 120),
      canonicalUrl,
      label: cleanStr(obj.label, 40) || namespace,
    };
    out.push({
      ...ref,
      label: ref.label || namespace,
    });
  }
  return out;
}

/** Validates and sanitizes an untrusted external touched.page/v1 payload. */
export function parseExternalTouchedPayload(raw: unknown, sourceUrl: string): ParsedExternalNodePayload | null {
  const safeSourceUrl = sanitizeExternalHttpUrl(sourceUrl);
  const root = asObj(raw);
  const rawProfile = root?.protocol === TOUCHED_PROTOCOL_VERSION ? asObj(root.profile) : null;
  if (!safeSourceUrl || !root || !rawProfile) return null;

  const host = new URL(safeSourceUrl).host;
  const handle = cleanStr(rawProfile.handle, 64).replace(/^@+/, '') || deriveHandleFromUrl(safeSourceUrl);
  const displayName = cleanStr(rawProfile.displayName, 80) || handle;
  const tierLabels = sanitizeTierLabels(rawProfile.tierLabels);
  const profile: ExternalNodeProfile = {
    handle,
    displayName,
    avatarUrl: sanitizeExternalHttpUrl(rawProfile.avatarUrl),
    spaceUrl: sanitizeExternalHttpUrl(rawProfile.spaceUrl) ?? deriveSiblingNodeUrl(safeSourceUrl, ''),
    rssUrl: sanitizeExternalHttpUrl(rawProfile.rssUrl) ?? deriveSiblingNodeUrl(safeSourceUrl, '/rss.xml'),
    touchedJsonUrl: sanitizeExternalHttpUrl(rawProfile.touchedJsonUrl) ?? safeSourceUrl,
    host,
    ...(tierLabels ? { tierLabels } : {}),
  };

  const reviews: ExternalNodeReview[] = [];
  for (const item of Array.isArray(root.reviews) ? root.reviews : []) {
    if (reviews.length >= EXTERNAL_NODE_ITEMS_MAX) break;
    const obj = asObj(item);
    const rawWork = obj ? asObj(obj.work) : null;
    const workTitle = rawWork ? cleanStr(rawWork.title, 300) : '';
    if (!obj || !rawWork || !workTitle) continue;
    const rating =
      typeof obj.rating === 'number' && Number.isInteger(obj.rating) && obj.rating >= 1 && obj.rating <= 5
        ? (obj.rating as 1 | 2 | 3 | 4 | 5)
        : null;
    const note = cleanStr(obj.note, 4000);
    if (rating === null) continue;
    const updatedAt = normalizeIsoTimestamp(typeof obj.updatedAt === 'string' ? obj.updatedAt : '');
    const publicId = cleanStr(rawWork.publicId, 64);
    const sources = sanitizeSources(rawWork.sources);
    const rawCw = cleanStr(obj.contentWarning, 32).toLowerCase();
    const isNsfw = rawCw === 'nsfw' || sources.some(src => isAdultNamespace(src.namespace));
    reviews.push({
      id: cleanStr(obj.id, 120) || `ext-rev-${publicId || workTitle}-${updatedAt}`,
      rating,
      tierLabel: cleanStr(obj.tierLabel, 24) || (rating ? tierLabels?.[String(rating) as '5'] ?? null : null),
      statusText: sanitizeEditorialStatus(cleanStr(obj.statusText, 120)),
      note,
      updatedAt,
      ...(isNsfw ? { contentWarning: 'nsfw' as const, isNsfw: true } : {}),
      work: {
        publicId,
        title: workTitle,
        titlesI18n: sanitizeTitlesI18n(rawWork.titlesI18n),
        category: cleanStr(rawWork.category, 32) || 'other',
        coverUrl: sanitizeExternalHttpUrl(rawWork.coverUrl),
        workUrl: sanitizeExternalHttpUrl(rawWork.workUrl),
        sources,
      },
    });
  }

  const posts: ExternalNodePost[] = [];
  for (const item of Array.isArray(root.posts) ? root.posts : []) {
    if (posts.length >= EXTERNAL_NODE_ITEMS_MAX) break;
    const obj = asObj(item);
    const title = obj ? cleanStr(obj.title, 240) : '';
    const url = obj ? sanitizeExternalHttpUrl(obj.url) : null;
    if (!obj || !title || !url) continue;
    const rawDate =
      typeof obj.publishedAt === 'string' && obj.publishedAt.trim()
        ? obj.publishedAt
        : typeof obj.updatedAt === 'string'
          ? obj.updatedAt
          : '';
    const postSources = sanitizeSources(obj.workSources);
    const postCw = cleanStr(obj.contentWarning, 32).toLowerCase();
    const postIsNsfw = postCw === 'nsfw' || postSources.some(src => isAdultNamespace(src.namespace));
    const slug = cleanStr(obj.slug, 120) || null;
    posts.push({
      id: cleanStr(obj.id, 120) || slug || url,
      ...(slug ? { slug } : {}),
      title,
      summary: cleanStr(obj.summary, 600),
      url,
      publishedAt: normalizeIsoTimestamp(rawDate),
      ...(postIsNsfw ? { contentWarning: 'nsfw' as const, isNsfw: true } : {}),
      ...(postSources.length > 0 ? { workSources: postSources } : {}),
    });
  }

  return { protocol: TOUCHED_PROTOCOL_VERSION, fetchedFromUrl: safeSourceUrl, profile, reviews, posts };
}

export function createStoredExternalNode(payload: ParsedExternalNodePayload, addedAt?: string): StoredExternalNode {
  return {
    url: payload.fetchedFromUrl,
    handle: payload.profile.handle,
    displayName: payload.profile.displayName,
    avatarUrl: payload.profile.avatarUrl,
    spaceUrl: payload.profile.spaceUrl,
    rssUrl: payload.profile.rssUrl,
    host: payload.profile.host,
    addedAt: normalizeIsoTimestamp(addedAt ?? new Date().toISOString()),
  };
}

export function readExternalNodesStore(storage: StorageLike | null | undefined): StoredExternalNode[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(EXTERNAL_NODES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(parsed)) return [];
    const out: StoredExternalNode[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (out.length >= EXTERNAL_NODES_MAX) break;
      const obj = asObj(item);
      const url = obj ? normalizeExternalNodeUrl(String(obj.url ?? '')) : null;
      if (!obj || !url || seen.has(url)) continue;
      seen.add(url);
      const handle = cleanStr(obj.handle, 64).replace(/^@+/, '') || deriveHandleFromUrl(url);
      out.push({
        url,
        handle,
        displayName: cleanStr(obj.displayName, 80) || handle,
        avatarUrl: sanitizeExternalHttpUrl(obj.avatarUrl),
        spaceUrl: sanitizeExternalHttpUrl(obj.spaceUrl) ?? deriveSiblingNodeUrl(url, ''),
        rssUrl: sanitizeExternalHttpUrl(obj.rssUrl) ?? deriveSiblingNodeUrl(url, '/rss.xml'),
        host: new URL(url).host,
        addedAt: normalizeIsoTimestamp(typeof obj.addedAt === 'string' ? obj.addedAt : new Date().toISOString()),
      });
    }
    return out;
  } catch (error) {
    console.warn('[touched.page] Failed to read external nodes store:', error);
    return [];
  }
}

export function writeExternalNodesStore(storage: StorageLike | null | undefined, nodes: StoredExternalNode[]): boolean {
  if (!storage) return false;
  try {
    storage.setItem(EXTERNAL_NODES_STORAGE_KEY, JSON.stringify(nodes.slice(0, EXTERNAL_NODES_MAX)));
    return true;
  } catch (error) {
    console.warn('[touched.page] Failed to persist external nodes store:', error);
    return false;
  }
}

export function upsertStoredExternalNode(
  list: StoredExternalNode[],
  nextNode: StoredExternalNode,
): { ok: true; list: StoredExternalNode[]; updated: boolean } | { ok: false; reason: 'limit_reached' } {
  const idx = list.findIndex(item => item.url === nextNode.url);
  if (idx >= 0) {
    const copy = [...list];
    copy[idx] = { ...nextNode, addedAt: copy[idx].addedAt || nextNode.addedAt };
    return { ok: true, list: copy, updated: true };
  }
  if (list.length >= EXTERNAL_NODES_MAX) return { ok: false, reason: 'limit_reached' };
  return { ok: true, list: [nextNode, ...list], updated: false };
}

export function removeStoredExternalNode(list: StoredExternalNode[], url: string): StoredExternalNode[] {
  return list.filter(item => item.url !== url);
}

export function readExternalNodeCache(
  storage: StorageLike | null | undefined,
  url: string,
  nowMs = Date.now(),
): ParsedExternalNodePayload | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(EXTERNAL_NODES_CACHE_KEY);
    const map = raw ? asObj(JSON.parse(raw)) : null;
    const entry = map ? asObj(map[url]) : null;
    if (!entry || typeof entry.fetchedAt !== 'number') return null;
    if (nowMs - entry.fetchedAt > EXTERNAL_NODE_CACHE_TTL_MS) return null;
    return parseExternalTouchedPayload(entry.payload, url);
  } catch (error) {
    console.warn('[touched.page] Failed to read external node cache:', error);
    return null;
  }
}

export function writeExternalNodeCache(
  storage: StorageLike | null | undefined,
  url: string,
  payload: ParsedExternalNodePayload,
  nowMs = Date.now(),
): boolean {
  if (!storage) return false;
  try {
    const raw = storage.getItem(EXTERNAL_NODES_CACHE_KEY);
    const parsed = raw ? asObj(JSON.parse(raw)) : null;
    const nextMap: Record<string, CachedExternalNodeEntry> = {};
    if (parsed) {
      for (const [key, val] of Object.entries(parsed)) {
        const entry = asObj(val);
        if (entry && typeof entry.fetchedAt === 'number' && nowMs - entry.fetchedAt <= EXTERNAL_NODE_CACHE_TTL_MS) {
          nextMap[key] = entry as unknown as CachedExternalNodeEntry;
        }
      }
    }
    nextMap[url] = { fetchedAt: nowMs, payload };
    storage.setItem(EXTERNAL_NODES_CACHE_KEY, JSON.stringify(nextMap));
    return true;
  } catch (error) {
    console.warn('[touched.page] Failed to write external node cache:', error);
    return false;
  }
}

export function buildExternalFeedItems(payload: ParsedExternalNodePayload): ExternalFeedItem[] {
  const { profile, fetchedFromUrl } = payload;
  const reviews: ExternalFeedItem[] = payload.reviews.map(review => ({
    id: `${fetchedFromUrl}#review:${review.id}`,
    kind: 'review',
    source: 'external',
    nodeUrl: fetchedFromUrl,
    host: profile.host,
    sortTs: review.updatedAt,
    searchText: `${profile.displayName} ${profile.handle} ${profile.host} ${review.work.title} ${Object.values(review.work.titlesI18n).flat().join(' ')} ${review.statusText} ${review.note}`.toLowerCase(),
    ...(review.isNsfw ? { isNsfw: true } : {}),
    profile,
    review,
  }));
  const posts: ExternalFeedItem[] = payload.posts.map(post => ({
    id: `${fetchedFromUrl}#post:${post.id}`,
    kind: 'article',
    source: 'external',
    nodeUrl: fetchedFromUrl,
    host: profile.host,
    sortTs: post.publishedAt,
    searchText: `${profile.displayName} ${profile.handle} ${profile.host} ${post.title} ${post.summary}`.toLowerCase(),
    ...(post.isNsfw ? { isNsfw: true } : {}),
    profile,
    post,
  }));
  return [...reviews, ...posts];
}

export function mergeFeedItemsChronologically<T extends { sortTs: string }>(nativeItems: T[], externalItems: T[]): T[] {
  return [...nativeItems, ...externalItems].sort((a, b) => {
    const ta = Date.parse(a.sortTs);
    const tb = Date.parse(b.sortTs);
    if (!Number.isNaN(ta) && !Number.isNaN(tb) && ta !== tb) return tb - ta;
    return String(b.sortTs || '').localeCompare(String(a.sortTs || ''));
  });
}

export function filterFeedItems<T extends { kind: 'review' | 'article'; searchText: string }>(
  items: T[],
  opts: { kind: 'all' | 'review' | 'article'; query?: string },
): T[] {
  const q = (opts.query || '').trim().toLowerCase();
  const qCompact = q.replace(/\s+/g, '');
  return items.filter(item => {
    if (opts.kind !== 'all' && item.kind !== opts.kind) return false;
    if (!q) return true;
    const hay = item.searchText.toLowerCase();
    return hay.includes(q) || (Boolean(qCompact) && hay.replace(/\s+/g, '').includes(qCompact));
  });
}

export {
  mergeFollowingJsonWithExternalNodes,
  mergeFollowingOpmlWithExternalNodes,
} from './external-nodes-export.js';
export {
  normalizeDedupTitle,
  collectDedupWorkTitles,
  extractNormalizedSourceKeys,
  sanitizeFollowedDirectNodes,
  isDirectItemMatchingHubCard,
  computeDirectNodeMergePlan,
  type FollowedDirectNode,
  type DirectNodeDedupHubCard,
  type DirectNodeDedupIncoming,
  type DirectNodeMuteFilter,
  type DirectNodeMergePlan,
} from './direct-node-dedup.js';
