export interface CatalogMergeCandidateLike {
  namespace: string;
  externalId: string;
  title?: string;
  primaryTitle?: string;
  originalTitle?: string;
  altTitles?: Record<string, string[] | string> | string[];
  localizedTitles?: Record<string, string[] | string> | string[];
  existingWorkId?: string;
  existingPublicId?: string;
  inLibrary?: boolean;
  isNsfw?: boolean;
  overlayIsNsfw?: boolean;
  catalogSig?: string;
  coverUrl?: string;
  sourceName?: string;
  badge?: unknown;
  [key: string]: unknown;
}

export interface CatalogMergeOptions {
  hideNsfw?: boolean;
  localIds?: Set<string> | null;
  query?: string;
}

export function normalizeCatalogExactTrim(raw: unknown): string {
  return String(raw || '').normalize('NFKC').trim().toLowerCase();
}

export function normalizeCatalogExactCompact(raw: unknown): string {
  return normalizeCatalogExactTrim(raw).replace(/[\p{P}\p{S}\s]+/gu, '');
}

export function collectCatalogCandidateTitles(item: CatalogMergeCandidateLike): string[] {
  const titles: string[] = [];
  if (typeof item.title === 'string' && item.title.trim()) titles.push(item.title);
  if (typeof item.primaryTitle === 'string' && item.primaryTitle.trim()) titles.push(item.primaryTitle);
  if (typeof item.originalTitle === 'string' && item.originalTitle.trim()) titles.push(item.originalTitle);
  const alt = item.altTitles || item.localizedTitles;
  if (Array.isArray(alt)) {
    for (const v of alt) {
      if (typeof v === 'string' && v.trim()) titles.push(v);
    }
  } else if (alt && typeof alt === 'object') {
    for (const val of Object.values(alt)) {
      if (Array.isArray(val)) {
        for (const v of val) {
          if (typeof v === 'string' && v.trim()) titles.push(v);
        }
      } else if (typeof val === 'string' && val.trim()) {
        titles.push(val);
      }
    }
  }
  return titles;
}

export function isCatalogCandidateExactMatch(item: CatalogMergeCandidateLike, query: string): boolean {
  const normTrim = normalizeCatalogExactTrim(query);
  if (!normTrim) return false;
  const normCompact = normalizeCatalogExactCompact(query);
  for (const title of collectCatalogCandidateTitles(item)) {
    const tTrim = normalizeCatalogExactTrim(title);
    if (!tTrim) continue;
    if (tTrim === normTrim) return true;
    if (normCompact) {
      const tCompact = normalizeCatalogExactCompact(title);
      if (tCompact && tCompact === normCompact) return true;
    }
  }
  return false;
}

function interleaveByNamespace<T extends { namespace: string }>(items: T[], limit: number): T[] {
  if (limit <= 0 || items.length === 0) return [];
  const buckets = new Map<string, T[]>();
  for (const item of items) {
    let bucket = buckets.get(item.namespace);
    if (!bucket) {
      bucket = [];
      buckets.set(item.namespace, bucket);
    }
    bucket.push(item);
  }
  const bucketLists = Array.from(buckets.values());
  const maxLen = bucketLists.reduce((m, b) => Math.max(m, b.length), 0);
  const out: T[] = [];
  for (let i = 0; i < maxLen && out.length < limit; i += 1) {
    for (const b of bucketLists) {
      if (b[i] && out.length < limit) out.push(b[i]);
    }
  }
  return out;
}

export function mergeAndInterleaveCatalogCandidates<T extends CatalogMergeCandidateLike>(
  lists: readonly (readonly T[])[],
  opts?: CatalogMergeOptions,
): T[] {
  const hideNsfw = Boolean(opts?.hideNsfw);
  const localIds = opts?.localIds ?? null;
  const query = typeof opts?.query === 'string' ? opts.query : '';
  const byKey = new Map<string, T>();
  const order: T[] = [];

  for (const list of lists || []) {
    for (const raw of list || []) {
      if (!raw || !raw.namespace || !raw.externalId) continue;
      const ns = String(raw.namespace).trim().toLowerCase();
      const extId = String(raw.externalId).trim();
      const key = `${ns}:${extId}`;
      const prev = byKey.get(key);
      if (prev) {
        if (!prev.existingWorkId && raw.existingWorkId) prev.existingWorkId = raw.existingWorkId;
        if (!prev.existingPublicId && raw.existingPublicId) prev.existingPublicId = raw.existingPublicId;
        if (!prev.inLibrary && raw.inLibrary) prev.inLibrary = true;
        if (raw.isNsfw || raw.overlayIsNsfw) {
          if (prev.catalogSig) prev.overlayIsNsfw = true;
          else prev.isNsfw = true;
        }
        if (!prev.coverUrl && raw.coverUrl) prev.coverUrl = raw.coverUrl;
        if (!prev.originalTitle && raw.originalTitle) prev.originalTitle = raw.originalTitle;
        if (!prev.altTitles && raw.altTitles) prev.altTitles = raw.altTitles;
        continue;
      }
      const item = { ...raw, namespace: ns, externalId: extId } as T;
      byKey.set(key, item);
      order.push(item);
    }
  }

  const exactItems: T[] = [];
  const partialItems: T[] = [];
  for (const item of order) {
    if (hideNsfw && Boolean(item.isNsfw || item.overlayIsNsfw)) continue;
    const eid = String(item.existingPublicId || item.existingWorkId || '').trim();
    if (localIds && eid && localIds.has(eid)) continue;
    if (query && isCatalogCandidateExactMatch(item, query)) {
      exactItems.push(item);
    } else {
      partialItems.push(item);
    }
  }

  const exactOut = interleaveByNamespace(exactItems, 32);
  const partialOut = interleaveByNamespace(partialItems, Math.max(0, 32 - exactOut.length));
  return exactOut.concat(partialOut);
}

export function renderCatalogMergeScript(): string {
  return `    const normalizeCatalogExactTrim = (s) => String(s || '').normalize('NFKC').trim().toLowerCase();
    const normalizeCatalogExactCompact = (s) => normalizeCatalogExactTrim(s).replace(/[\\p{P}\\p{S}\\s]+/gu, '');
    const collectCatalogCandidateTitles = (item) => {
      const titles = [];
      if (typeof item.title === 'string' && item.title.trim()) titles.push(item.title);
      if (typeof item.primaryTitle === 'string' && item.primaryTitle.trim()) titles.push(item.primaryTitle);
      if (typeof item.originalTitle === 'string' && item.originalTitle.trim()) titles.push(item.originalTitle);
      const alt = item.altTitles || item.localizedTitles;
      if (Array.isArray(alt)) {
        for (const v of alt) { if (typeof v === 'string' && v.trim()) titles.push(v); }
      } else if (alt && typeof alt === 'object') {
        for (const val of Object.values(alt)) {
          if (Array.isArray(val)) {
            for (const v of val) { if (typeof v === 'string' && v.trim()) titles.push(v); }
          } else if (typeof val === 'string' && val.trim()) {
            titles.push(val);
          }
        }
      }
      return titles;
    };
    const isCatalogExactQueryMatch = (item, normTrim, normCompact) => {
      if (!normTrim) return false;
      for (const title of collectCatalogCandidateTitles(item)) {
        const tTrim = normalizeCatalogExactTrim(title);
        if (!tTrim) continue;
        if (tTrim === normTrim) return true;
        if (normCompact) {
          const tCompact = normalizeCatalogExactCompact(title);
          if (tCompact && tCompact === normCompact) return true;
        }
      }
      return false;
    };
    const interleaveCatalogBuckets = (items, limit) => {
      if (limit <= 0 || !items.length) return [];
      const buckets = new Map();
      for (const item of items) {
        if (!buckets.has(item.namespace)) buckets.set(item.namespace, []);
        buckets.get(item.namespace).push(item);
      }
      const bucketLists = Array.from(buckets.values());
      const maxLen = bucketLists.reduce((m, b) => Math.max(m, b.length), 0);
      const out = [];
      for (let i = 0; i < maxLen && out.length < limit; i += 1) {
        for (const b of bucketLists) {
          if (b[i] && out.length < limit) out.push(b[i]);
        }
      }
      return out;
    };
    const mergeAndInterleaveCatalogCandidates = (lists, opts) => {
      const hideNsfw = Boolean(opts && opts.hideNsfw);
      const localIds = (opts && opts.localIds) || null;
      const queryRaw = opts && typeof opts.query === 'string' ? opts.query : '';
      const normQueryTrim = normalizeCatalogExactTrim(queryRaw);
      const normQueryCompact = normalizeCatalogExactCompact(queryRaw);
      const byKey = new Map();
      const order = [];
      for (const list of lists || []) {
        for (const raw of list || []) {
          if (!raw || !raw.namespace || !raw.externalId) continue;
          const ns = String(raw.namespace).trim().toLowerCase();
          const extId = String(raw.externalId).trim();
          const key = ns + ':' + extId;
          const prev = byKey.get(key);
          if (prev) {
            if (!prev.existingWorkId && raw.existingWorkId) prev.existingWorkId = raw.existingWorkId;
            if (!prev.existingPublicId && raw.existingPublicId) prev.existingPublicId = raw.existingPublicId;
            if (!prev.inLibrary && raw.inLibrary) prev.inLibrary = true;
            if (isCatalogCandidateNsfw(raw)) markCatalogCandidateNsfw(prev);
            if (!prev.coverUrl && raw.coverUrl) prev.coverUrl = raw.coverUrl;
            if (!prev.originalTitle && raw.originalTitle) prev.originalTitle = raw.originalTitle;
            if (!prev.altTitles && raw.altTitles) prev.altTitles = raw.altTitles;
            continue;
          }
          const meta = TP_CATALOG_SOURCE_META[ns];
          const mat = typeof tpCatalogMaterialized === 'object' && tpCatalogMaterialized ? tpCatalogMaterialized.get(key) : null;
          const item = {
            ...raw,
            namespace: ns,
            externalId: extId,
            ...(mat ? { inLibrary: true, ...(mat.existingPublicId ? { existingPublicId: mat.existingPublicId } : {}) } : {}),
            sourceName: resolveCatalogSourceName(ns, raw.sourceName),
            badge: raw.badge || meta?.badge,
          };
          byKey.set(key, item);
          order.push(item);
        }
      }
      const exactItems = [];
      const partialItems = [];
      for (const item of order) {
        if (hideNsfw && isCatalogCandidateNsfw(item)) continue;
        const eid = String(item.existingPublicId || item.existingWorkId || '').trim();
        if (localIds && eid && localIds.has(eid)) continue;
        if (normQueryTrim && isCatalogExactQueryMatch(item, normQueryTrim, normQueryCompact)) {
          exactItems.push(item);
        } else {
          partialItems.push(item);
        }
      }
      const exactOut = interleaveCatalogBuckets(exactItems, 32);
      const partialOut = interleaveCatalogBuckets(partialItems, Math.max(0, 32 - exactOut.length));
      return exactOut.concat(partialOut);
    };
`;
}
