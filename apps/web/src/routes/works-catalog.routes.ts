import { currentLocale, t } from '../i18n.js';
import type { CatalogMediaFilter } from '../views/library-add-work.js';
import type { WebAppContext } from '../context.js';
import { httpUrl } from '../data/memory-repository.js';
import { matchesCatalogSourceIdentity } from '../utils/catalog-source-identity.js';
import { codePointLength, truncateCodePoints, URL_MAX, WORK_TITLE_MAX } from '../utils/limits.js';
import { createRateLimitMiddleware, parsePositiveIntEnv } from '../utils/rate-limit.js';
import { isWorkNsfw } from '../utils/nsfw.js';
import { sanitizeGlobalCoverUrl } from '../utils/verified-image-hosts.js';
import { isVerifiedSourceUrl } from '../utils/verified-sources.js';

export const CATALOG_MATERIALIZE_NAMESPACES = new Set([
  'bangumi',
  'steam',
  'vndb',
  'applemusic',
  'googlebooks',
  'tmdb',
  'imdb',
  'igdb',
]);

const KNOWN_CATALOG_PROVIDERS = new Set([
  'bangumi',
  'steam',
  'vndb',
  'itunes',
  'googlebooks',
  'tmdb',
  'igdb',
]);

const CATALOG_TITLE_LOCALES = new Set(['zh-CN', 'zh-TW', 'ja', 'ko', 'en']);
const CATALOG_ALLOWED_MEDIA_INPUT = new Set(['game', 'film', 'book', 'audio', 'screen', 'music']);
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

function parseProvidersQueryParam(raw?: string | null): { valid: true; providers?: string[] } | { valid: false; invalid: string } {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return { valid: true };
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of trimmed.split(',')) {
    const rawToken = part.trim().toLowerCase();
    if (!rawToken) continue;
    const token = rawToken === 'applemusic' || rawToken === 'apple_music' || rawToken === 'apple-music' ? 'itunes' : rawToken;
    if (!KNOWN_CATALOG_PROVIDERS.has(token)) {
      return { valid: false, invalid: rawToken };
    }
    if (!seen.has(token)) {
      seen.add(token);
      out.push(token);
    }
  }
  return { valid: true, providers: out.length > 0 ? out : undefined };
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
      const trimmed = item.trim();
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
      creatorText?: string;
      releaseYear?: number;
      category?: string;
      isNsfw: boolean;
    }
  | { ok: false; error: string } {
  const rawTitle = typeof body.title === 'string' ? body.title.trim() : '';
  if (opts.requireTitle && !rawTitle) {
    return { ok: false, error: t('wave2.titleRequired') };
  }
  if (rawTitle && codePointLength(rawTitle) > WORK_TITLE_MAX) {
    return { ok: false, error: 'Title exceeds maximum length' };
  }
  const rawOriginal = typeof body.originalTitle === 'string' ? body.originalTitle.trim() : '';
  if (rawOriginal && codePointLength(rawOriginal) > WORK_TITLE_MAX) {
    return { ok: false, error: 'Original title exceeds maximum length' };
  }
  const rawCover = typeof body.coverUrl === 'string' ? body.coverUrl.trim() : '';
  if (rawCover.length > URL_MAX) {
    return { ok: false, error: 'Cover URL exceeds maximum length' };
  }
  const coverUrl = rawCover ? sanitizeGlobalCoverUrl(httpUrl(rawCover)) : undefined;
  const rawCreator =
    typeof body.creator === 'string'
      ? body.creator.trim()
      : typeof body.creatorText === 'string'
        ? body.creatorText.trim()
        : '';
  const creatorText = rawCreator ? truncateCodePoints(rawCreator, MAX_CREATOR_CODE_POINTS) : undefined;
  const parsedYear = Number(body.releaseYear);
  const releaseYear =
    Number.isInteger(parsedYear) && parsedYear >= 1800 && parsedYear <= 2200 ? parsedYear : undefined;
  let category: string | undefined;
  if (body.mediaType !== undefined || body.category !== undefined) {
    const rawMedia = String(body.mediaType ?? body.category ?? 'game').trim().toLowerCase();
    if (!CATALOG_ALLOWED_MEDIA_INPUT.has(rawMedia)) {
      return { ok: false, error: 'Unsupported catalog mediaType' };
    }
    category = rawMedia === 'film' ? 'screen' : rawMedia === 'music' ? 'audio' : rawMedia;
  }
  const localizedTitles = sanitizeCatalogLocalizedTitles(body.localizedTitles ?? body.altTitles);
  return {
    ok: true,
    title: rawTitle || undefined,
    originalTitle: rawOriginal || undefined,
    localizedTitles,
    coverUrl,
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

  app.get('/works/catalog-search', async c => {
    const viewer = currentHandle();
    if (!viewer) return rejectUnauthenticated(c);
    const q = String(c.req.query('q') || '').trim();
    if (!q || q.length > 120) {
      return c.json({ error: !q ? t('catalog.externalQueryRequired') : 'Query too long' }, 400);
    }
    const parsedProviders = parseProvidersQueryParam(c.req.query('providers'));
    if (!parsedProviders.valid) {
      return c.json({ error: `Unsupported catalog provider: ${parsedProviders.invalid}` }, 400);
    }
    const media = normalizeCatalogMedia(c.req.query('media'));
    const limit = Math.min(24, Math.max(1, Number(c.req.query('limit')) || 16));
    const locale = String(c.req.query('locale') || currentLocale()).trim() || currentLocale();
    if (!ctx.catalogEdgeUrl && ctx.options.apiFetch) {
      const qsParams = new URLSearchParams({ q, media, limit: String(limit), locale });
      if (parsedProviders.providers?.length) qsParams.set('providers', parsedProviders.providers.join(','));
      const upstreamReq = new Request(`http://127.0.0.1/api/catalog/search?${qsParams.toString()}`, {
        method: 'GET',
        headers: buildForwardedApiHeaders(c, { accept: 'application/json' }),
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
    if (!ctx.catalogEdgeUrl && ctx.options.catalogSearch) {
      const viewerSummary = await repo.getViewerSummary(viewer);
      const nsfwMode = viewerSummary?.nsfwMode ?? 'blur';
      const payload = await ctx.options.catalogSearch({
        q,
        media,
        locale,
        limit,
        ...(parsedProviders.providers ? { providers: parsedProviders.providers } : {}),
        viewerHandle: viewer,
        nsfwMode,
      });
      c.header('Cache-Control', 'private, no-store');
      return c.json(payload, 200);
    }
    c.header('Cache-Control', 'private, no-store');
    return c.json({
      query: q,
      media,
      candidates: [],
      providersUsed: [],
      degradedProviders: [],
      cached: false,
      unavailable: true,
    });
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
      isNsfw: meta.isNsfw,
    });
    c.header('Cache-Control', 'private, no-store');
    return c.json(res, (res.ok ? 200 : res.status) as 200);
  });
}
