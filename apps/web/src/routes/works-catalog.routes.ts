import { sanitizeCreatorText } from '@touched/shared';
import { t } from '../i18n.js';
import type { CatalogMediaFilter } from '../views/library-add-work.js';
import type { WebAppContext } from '../context.js';
import type { LinkWorkSourceInput } from '../data/repository.js';
import { httpUrl } from '../data/memory-repository.js';
import { matchesCatalogSourceIdentity } from '../utils/catalog-source-identity.js';
import { codePointLength, truncateCodePoints, URL_MAX, WORK_TITLE_MAX } from '../utils/limits.js';
import { createRateLimitMiddleware, parsePositiveIntEnv } from '../utils/rate-limit.js';
import { isWorkNsfw } from '../utils/nsfw.js';
import { sanitizeGlobalCoverUrl } from '../utils/verified-image-hosts.js';
import { isVerifiedSourceUrl, VERIFIED_SOURCE_NAMESPACES } from '../utils/verified-sources.js';
import { stripOuterBookQuotes } from '../utils/work-titles.js';

export const CATALOG_MATERIALIZE_NAMESPACES = new Set(
  VERIFIED_SOURCE_NAMESPACES.map(ns => ns.toLowerCase()),
);

const CATALOG_TITLE_LOCALES = new Set(['zh-CN', 'zh-TW', 'ja', 'ko', 'en']);
const MAX_OVERLAY_KEYS = 60;
const MAX_TITLES_PER_LOCALE = 8;
const MAX_CREATOR_CODE_POINTS = 200;

export function normalizeCatalogMedia(raw?: string | null): CatalogMediaFilter {
  const v = String(raw || '').trim().toLowerCase();
  if (v === 'game' || v === 'film' || v === 'book' || v === 'audio') return v;
  if (v === 'screen' || v === 'movie' || v === 'anime') return 'film';
  if (v === 'music') return 'audio';
  return 'all';
}

export function catalogMediaToCategory(media: CatalogMediaFilter): string | undefined {
  if (media === 'all') return undefined;
  return media === 'film' ? 'screen' : media;
}

function sanitizeCatalogLocalizedTitles(raw: unknown): Record<string, string[]> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, string[]> = {};
  for (const [localeKey, rawList] of Object.entries(raw as Record<string, unknown>)) {
    if (!CATALOG_TITLE_LOCALES.has(localeKey) || !Array.isArray(rawList)) continue;
    const cleaned: string[] = [];
    const seen = new Set<string>();
    for (const item of rawList) {
      if (typeof item !== 'string') continue;
      const trimmed = stripOuterBookQuotes(item);
      if (!trimmed || codePointLength(trimmed) > WORK_TITLE_MAX || /https?:\/\//i.test(trimmed)) continue;
      const dedupKey = trimmed.toLowerCase();
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);
      cleaned.push(trimmed);
      if (cleaned.length >= MAX_TITLES_PER_LOCALE) break;
    }
    if (cleaned.length > 0) out[localeKey] = cleaned;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function parseVerifiedCatalogIdentity(
  body: Record<string, unknown>,
): { ok: true; namespace: string; externalId: string; canonicalUrl: string } | { ok: false; error: string } {
  const namespace = typeof body.namespace === 'string' ? body.namespace.trim().toLowerCase() : '';
  if (!CATALOG_MATERIALIZE_NAMESPACES.has(namespace)) {
    return { ok: false, error: 'Unsupported catalog namespace' };
  }
  const externalId = typeof body.externalId === 'string' ? body.externalId.trim() : '';
  if (!externalId || externalId.length > 200) {
    return { ok: false, error: 'Invalid catalog externalId' };
  }
  const rawCanonical = typeof body.canonicalUrl === 'string' ? body.canonicalUrl.trim() : '';
  if (!rawCanonical || rawCanonical.length > URL_MAX) {
    return { ok: false, error: 'Invalid or unverified catalog URL' };
  }
  const canonicalUrl = httpUrl(rawCanonical);
  if (
    !canonicalUrl ||
    !isVerifiedSourceUrl(canonicalUrl) ||
    !matchesCatalogSourceIdentity(namespace, externalId, canonicalUrl)
  ) {
    return { ok: false, error: 'Invalid or unverified catalog source identity' };
  }
  return { ok: true, namespace, externalId, canonicalUrl };
}

function parseCatalogMetadata(
  body: Record<string, unknown>,
  opts: { requireTitle: boolean },
):
  | {
      ok: true;
      title?: string;
      originalTitle?: string;
      localizedTitles?: Record<string, string[]>;
      coverUrl?: string;
      backdropUrl?: string;
      subtype?: string;
      creatorText?: string;
      releaseYear?: number;
      category?: LinkWorkSourceInput['category'];
      isNsfw: boolean;
    }
  | { ok: false; error: string } {
  const rawTitle = typeof body.title === 'string' ? stripOuterBookQuotes(body.title) : '';
  if (opts.requireTitle && !rawTitle) {
    return { ok: false, error: t('wave2.titleRequired') };
  }
  if (rawTitle && codePointLength(rawTitle) > WORK_TITLE_MAX) {
    return { ok: false, error: 'Title exceeds maximum length' };
  }
  const rawOriginal = typeof body.originalTitle === 'string' ? stripOuterBookQuotes(body.originalTitle) : '';
  if (rawOriginal && codePointLength(rawOriginal) > WORK_TITLE_MAX) {
    return { ok: false, error: 'Original title exceeds maximum length' };
  }
  const rawCover = typeof body.coverUrl === 'string' ? body.coverUrl.trim() : '';
  if (rawCover.length > URL_MAX) {
    return { ok: false, error: 'Cover URL exceeds maximum length' };
  }
  const coverUrl = rawCover ? sanitizeGlobalCoverUrl(httpUrl(rawCover)) : undefined;
  const rawBackdrop = typeof body.backdropUrl === 'string' ? body.backdropUrl.trim() : '';
  if (rawBackdrop.length > URL_MAX) {
    return { ok: false, error: 'Backdrop URL exceeds maximum length' };
  }
  const backdropUrl = sanitizeGlobalCoverUrl(rawBackdrop);
  const subtype = typeof body.subtype === 'string' ? body.subtype.trim().slice(0, 60) || undefined : undefined;
  const rawCreator =
    typeof body.creator === 'string'
      ? body.creator.trim()
      : typeof body.creatorText === 'string'
        ? body.creatorText.trim()
        : '';
  const sanitizedCreator = sanitizeCreatorText(rawCreator, MAX_CREATOR_CODE_POINTS);
  const creatorText = sanitizedCreator ? truncateCodePoints(sanitizedCreator, MAX_CREATOR_CODE_POINTS) : undefined;
  const parsedYear = Number(body.releaseYear);
  const releaseYear =
    Number.isInteger(parsedYear) && parsedYear >= 1800 && parsedYear <= 2200 ? parsedYear : undefined;
  let category: LinkWorkSourceInput['category'];
  if (body.mediaType !== undefined || body.category !== undefined) {
    const rawMedia = String(body.mediaType ?? body.category ?? 'game').trim().toLowerCase();
    if (rawMedia === 'film' || rawMedia === 'screen') category = 'screen';
    else if (rawMedia === 'music' || rawMedia === 'audio') category = 'audio';
    else if (rawMedia === 'game' || rawMedia === 'book' || rawMedia === 'other') category = rawMedia;
    else return { ok: false, error: 'Unsupported catalog mediaType' };
  }
  const localizedTitles = sanitizeCatalogLocalizedTitles(body.localizedTitles ?? body.altTitles);
  return {
    ok: true,
    title: rawTitle || undefined,
    originalTitle: rawOriginal || undefined,
    localizedTitles,
    coverUrl,
    backdropUrl,
    subtype,
    creatorText,
    releaseYear,
    category,
    isNsfw: body.isNsfw === true,
  };
}

function buildForwardedApiHeaders(c: any, extra: Record<string, string> = {}): Headers {
  const headers = new Headers(extra);
  for (const key of ['cookie', 'authorization', 'x-user-id', 'x-forwarded-for', 'cf-connecting-ip']) {
    const val = c.req.header(key);
    if (val) headers.set(key, val);
  }
  return headers;
}

export function registerWorksCatalogRoutes(ctx: WebAppContext) {
  const { app, repo, currentHandle, rejectUnauthenticated } = ctx;
  const windowMs = ctx.options.rateLimits?.write?.windowMs ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_WINDOW_MS', 60_000);
  const writeRateLimit = createRateLimitMiddleware({
    keyPrefix: 'web-catalog-materialize',
    limit: ctx.options.rateLimits?.write?.limit ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_WRITE_MAX', 30),
    windowMs,
    trustProxy: ctx.options.rateLimits?.trustProxy,
  });
  const readRateLimit = createRateLimitMiddleware({
    keyPrefix: 'web-catalog-overlay',
    limit: ctx.options.rateLimits?.read?.limit ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_READ_MAX', 120),
    windowMs: ctx.options.rateLimits?.read?.windowMs ?? windowMs,
    trustProxy: ctx.options.rateLimits?.trustProxy,
  });

  app.get('/works/catalog-token', readRateLimit, c => {
    c.header('Cache-Control', 'private, no-store');
    const viewer = currentHandle();
    if (!viewer) return c.json({ error: 'unauthorized' }, 401);
    const minted = ctx.mintCatalogEdgeToken(viewer);
    if (!minted) return c.json({ error: 'catalog_edge_not_configured' }, 503);
    return c.json({
      token: minted.token,
      exp: minted.exp,
      expiresAt: minted.expiresAt,
    });
  });

  app.get('/works/catalog-search', c => {
    c.header('Cache-Control', 'no-store');
    return c.json(
      {
        error: 'catalog_search_removed',
        message: 'External catalog search moved to browser direct providers and CATALOG_EDGE_URL.',
      },
      410,
    );
  });

  app.post('/works/catalog-overlay', readRateLimit, async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    if (ctx.options.apiFetch) {
      const rawBody = await c.req.text();
      const upstreamReq = new Request('http://127.0.0.1/api/catalog/overlay', {
        method: 'POST',
        headers: buildForwardedApiHeaders(c, {
          'content-type': 'application/json',
          accept: 'application/json',
        }),
        body: rawBody,
      });
      const upstreamRes = await ctx.options.apiFetch(upstreamReq);
      const text = await upstreamRes.text();
      return new Response(text, {
        status: upstreamRes.status,
        headers: {
          'content-type': upstreamRes.headers.get('content-type') || 'application/json; charset=utf-8',
          'cache-control': 'private, no-store',
        },
      });
    }
    const raw: Record<string, unknown> = await c.req.json().catch((error: unknown) => {
      console.warn('[touched.page] Invalid JSON catalog-overlay payload:', error);
      return {};
    });
    if (!Array.isArray(raw.keys)) {
      return c.json({ error: 'keys array is required' }, 400);
    }
    if (raw.keys.length > MAX_OVERLAY_KEYS) {
      return c.json({ error: `keys must contain at most ${MAX_OVERLAY_KEYS} entries` }, 400);
    }
    const keys = raw.keys
      .map(k => (typeof k === 'string' ? k.trim() : ''))
      .filter(k => k.length >= 3 && k.length <= 240);
    if (ctx.options.catalogOverlay) {
      const payload = await ctx.options.catalogOverlay({ viewerHandle: viewer, keys });
      c.header('Cache-Control', 'private, no-store');
      return c.json(payload, 200);
    }
    const overlay = repo.lookupCatalogOverlay ? await repo.lookupCatalogOverlay(viewer, keys) : {};
    c.header('Cache-Control', 'private, no-store');
    return c.json({ overlay }, 200);
  });

  app.post('/works/catalog-materialize', writeRateLimit, async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    if (ctx.options.apiFetch) {
      const rawBody = await c.req.text();
      const upstreamReq = new Request('http://127.0.0.1/api/catalog/materialize', {
        method: 'POST',
        headers: buildForwardedApiHeaders(c, {
          'content-type': 'application/json',
          accept: 'application/json',
        }),
        body: rawBody,
      });
      const upstreamRes = await ctx.options.apiFetch(upstreamReq);
      const text = await upstreamRes.text();
      return new Response(text, {
        status: upstreamRes.status,
        headers: {
          'content-type': upstreamRes.headers.get('content-type') || 'application/json; charset=utf-8',
          'cache-control': 'private, no-store',
        },
      });
    }
    const body: Record<string, unknown> = await c.req.json().catch((error: unknown) => {
      console.warn('[touched.page] Invalid JSON catalog-materialize payload:', error);
      return {};
    });
    if (ctx.options.catalogMaterialize) {
      const catalogSig = typeof body.catalogSig === 'string' && body.catalogSig.trim() ? body.catalogSig.trim() : undefined;
      const res = await ctx.options.catalogMaterialize({
        viewerHandle: viewer,
        payload: catalogSig ? { ...body, catalogSig } : body,
      });
      c.header('Cache-Control', 'private, no-store');
      return c.json(res.body, (res.status ?? 200) as 200);
    }
    const identity = parseVerifiedCatalogIdentity(body);
    if (!identity.ok) return c.json({ error: identity.error }, 400);
    const meta = parseCatalogMetadata(body, { requireTitle: true });
    if (!meta.ok) return c.json({ error: meta.error }, 400);
    const res = await repo.createOrResolveWorkAndMark(viewer, {
      title: meta.title!,
      originalTitle: meta.originalTitle,
      localizedTitles: meta.localizedTitles,
      mediaType: meta.category ?? 'game',
      subtype: meta.subtype,
      sourceUrl: identity.canonicalUrl,
      sourceNamespace: identity.namespace,
      sourceExternalId: identity.externalId,
      coverUrl: meta.coverUrl,
      releaseYear: meta.releaseYear,
      creatorText: meta.creatorText,
      isNsfw: meta.isNsfw,
      allowLiveFetch: false,
      justNowLabel: t('justNow'),
    });
    if (res.kind === 'error') return c.json({ error: res.error }, res.status);
    c.header('Cache-Control', 'private, no-store');
    return c.json({
      ok: true,
      workId: res.work.id,
      publicId: res.work.id,
      canonicalPath: '/works/' + encodeURIComponent(res.work.id),
      created: res.created,
      inLibrary: true,
      isNsfw: isWorkNsfw(res.work),
    });
  });

  app.post('/works/:workId/link-source', writeRateLimit, async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const workId = (c.req.param('workId') ?? '').trim();
    if (!workId || workId.length > 120) {
      return c.json({ error: 'Invalid workId' }, 400);
    }
    const body: Record<string, unknown> = await c.req.json().catch((error: unknown) => {
      console.warn('[touched.page] Invalid JSON link-source payload:', error);
      return {};
    });
    const identity = parseVerifiedCatalogIdentity(body);
    if (!identity.ok) return c.json({ error: identity.error }, 400);
    const meta = parseCatalogMetadata(body, { requireTitle: false });
    if (!meta.ok) return c.json({ error: meta.error }, 400);
    const res = await repo.linkWorkSource(viewer, workId, {
      namespace: identity.namespace,
      externalId: identity.externalId,
      canonicalUrl: identity.canonicalUrl,
      title: meta.title,
      originalTitle: meta.originalTitle,
      localizedTitles: meta.localizedTitles,
      coverUrl: meta.coverUrl,
      backdropUrl: meta.backdropUrl,
      category: meta.category,
      subtype: meta.subtype,
      creatorText: meta.creatorText,
      releaseYear: meta.releaseYear,
      isNsfw: meta.isNsfw,
    });
    c.header('Cache-Control', 'private, no-store');
    return c.json(res, (res.ok ? 200 : res.status) as 200);
  });
}
