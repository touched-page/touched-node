import { OFFICIAL_NODE_ORIGIN, normalizeClientNodeOrigin } from './app-node-switcher.js';

export const OFFLINE_SYNC_AT_KEY = 'tp-offline-sync-at';
export const OFFLINE_SYNC_INTERVAL_MS = 15 * 60 * 1000;
export const OFFLINE_SNAPSHOT_VERSION = 1;

export interface OfflineSnapshotWork {
  publicId: string;
  title: string;
  category: string;
  rating: number | null;
  tierLabel: string;
  statusText: string;
  summaryNote: string;
  updatedAt: string;
}

export interface OfflineSnapshotPost {
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
  bodyMarkdown: string;
}

export interface OfflineSnapshotPayloadV1 {
  version: 1;
  syncedAt: string;
  nodeOrigin: string;
  profile: {
    handle: string;
    displayName: string;
    bio: string;
  };
  works: OfflineSnapshotWork[];
  posts: OfflineSnapshotPost[];
}

function resolveTierLabel(
  rating: number | null,
  tierLabels: Record<string, string | undefined> | null | undefined,
  fallbackTierNames: Record<string, string | undefined> | null | undefined,
): string {
  if (rating === null) {
    return String(fallbackTierNames?.ready || '').trim();
  }
  const key = String(rating);
  return String(tierLabels?.[key] || fallbackTierNames?.[key] || key).trim();
}

function cleanRating(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 1 && raw <= 5) return raw;
  return null;
}

/**
 * Pure whitelisted mapper from `/api/me/export.json` (`touched.page/backup/v1`)
 * into the compact offline reader snapshot v1. Strips mutes, topics, bindings,
 * tokens, and archived works.
 */
export function buildOfflineSnapshotFromBackup(
  raw: unknown,
  opts: {
    nodeOrigin: string;
    syncedAt?: string;
    fallbackTierNames?: Record<string, string | undefined>;
  },
): OfflineSnapshotPayloadV1 | null {
  if (!raw || typeof raw !== 'object') return null;
  const doc = raw as Record<string, unknown>;
  const profileRaw = doc.profile && typeof doc.profile === 'object' ? (doc.profile as Record<string, unknown>) : null;
  const handle = String(profileRaw?.handle || '').trim();
  if (!handle) return null;

  const tierLabels =
    profileRaw?.tierLabels && typeof profileRaw.tierLabels === 'object'
      ? (profileRaw.tierLabels as Record<string, string | undefined>)
      : undefined;

  const worksArr = Array.isArray(doc.works) ? doc.works : [];
  const workByPublicId = new Map<string, Record<string, unknown>>();
  for (const entry of worksArr) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const pubId = String(rec.publicId || '').trim();
    if (pubId) workByPublicId.set(pubId, rec);
  }

  const statesArr = Array.isArray(doc.states) ? doc.states : [];
  const works: OfflineSnapshotWork[] = [];
  for (const entry of statesArr) {
    if (!entry || typeof entry !== 'object') continue;
    const st = entry as Record<string, unknown>;
    if (String(st.systemList || '') === 'archive') continue;
    const pubId = String(st.workPublicId || '').trim();
    if (!pubId) continue;
    const w = workByPublicId.get(pubId);
    const title = String(st.customTitle || w?.primaryTitle || '').trim();
    if (!title) continue;
    const rating = cleanRating(st.rating);
    works.push({
      publicId: pubId,
      title,
      category: String(st.customCategory || w?.category || 'other').trim() || 'other',
      rating,
      tierLabel: resolveTierLabel(rating, tierLabels, opts.fallbackTierNames),
      statusText: String(st.statusText || '').trim(),
      summaryNote: String(st.summaryNote || '').trim(),
      updatedAt: String(st.updatedAt || '').trim(),
    });
  }

  const articlesArr = Array.isArray(doc.articles) ? doc.articles : [];
  const posts: OfflineSnapshotPost[] = [];
  for (const entry of articlesArr) {
    if (!entry || typeof entry !== 'object') continue;
    const art = entry as Record<string, unknown>;
    const slug = String(art.slug || art.id || '').trim();
    const title = String(art.title || '').trim();
    if (!slug && !title) continue;
    const summary = String(art.summary || '').trim();
    const bodyMarkdown = String(art.contentMarkdown || summary || '').trim();
    posts.push({
      slug,
      title,
      summary,
      publishedAt: String(art.publishedAt || art.updatedAt || '').trim(),
      bodyMarkdown,
    });
  }

  return {
    version: OFFLINE_SNAPSHOT_VERSION,
    syncedAt: opts.syncedAt || new Date().toISOString(),
    nodeOrigin: normalizeClientNodeOrigin(opts.nodeOrigin) || OFFICIAL_NODE_ORIGIN,
    profile: {
      handle,
      displayName: String(profileRaw?.displayName || '').trim(),
      bio: String(profileRaw?.bio || '').trim(),
    },
    works,
    posts,
  };
}

/**
 * Pure whitelisted mapper from `/@:handle/touched.json` (`touched.page/v1`)
 * as fallback when `/api/me/export.json` is unavailable.
 */
export function buildOfflineSnapshotFromTouchedJson(
  raw: unknown,
  opts: {
    nodeOrigin: string;
    syncedAt?: string;
    fallbackTierNames?: Record<string, string | undefined>;
  },
): OfflineSnapshotPayloadV1 | null {
  if (!raw || typeof raw !== 'object') return null;
  const doc = raw as Record<string, unknown>;
  const profileRaw = doc.profile && typeof doc.profile === 'object' ? (doc.profile as Record<string, unknown>) : null;
  const handle = String(profileRaw?.handle || '').trim();
  if (!handle) return null;

  const tierLabels =
    profileRaw?.tierLabels && typeof profileRaw.tierLabels === 'object'
      ? (profileRaw.tierLabels as Record<string, string | undefined>)
      : undefined;

  const reviewsArr = Array.isArray(doc.reviews) ? doc.reviews : [];
  const works: OfflineSnapshotWork[] = [];
  for (const entry of reviewsArr) {
    if (!entry || typeof entry !== 'object') continue;
    const rev = entry as Record<string, unknown>;
    const w = rev.work && typeof rev.work === 'object' ? (rev.work as Record<string, unknown>) : null;
    const pubId = String(w?.publicId || rev.id || '').trim();
    const title = String(w?.title || '').trim();
    if (!pubId || !title) continue;
    const rating = cleanRating(rev.rating);
    works.push({
      publicId: pubId,
      title,
      category: String(w?.category || 'other').trim() || 'other',
      rating,
      tierLabel: String(rev.tierLabel || '').trim() || resolveTierLabel(rating, tierLabels, opts.fallbackTierNames),
      statusText: String(rev.statusText || '').trim(),
      summaryNote: String(rev.note || '').trim(),
      updatedAt: String(rev.updatedAt || '').trim(),
    });
  }

  const postsArr = Array.isArray(doc.posts) ? doc.posts : [];
  const posts: OfflineSnapshotPost[] = [];
  for (const entry of postsArr) {
    if (!entry || typeof entry !== 'object') continue;
    const p = entry as Record<string, unknown>;
    const slug = String(p.slug || p.id || '').trim();
    const title = String(p.title || '').trim();
    if (!slug && !title) continue;
    const summary = String(p.summary || '').trim();
    posts.push({
      slug,
      title,
      summary,
      publishedAt: String(p.publishedAt || p.updatedAt || '').trim(),
      bodyMarkdown: summary,
    });
  }

  return {
    version: OFFLINE_SNAPSHOT_VERSION,
    syncedAt: opts.syncedAt || new Date().toISOString(),
    nodeOrigin: normalizeClientNodeOrigin(opts.nodeOrigin) || OFFICIAL_NODE_ORIGIN,
    profile: {
      handle,
      displayName: String(profileRaw?.displayName || '').trim(),
      bio: String(profileRaw?.bio || '').trim(),
    },
    works,
    posts,
  };
}
