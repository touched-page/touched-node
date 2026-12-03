import { currentLocale, t } from '../i18n.js';
import type { CatalogMediaFilter } from '../views/library-add-work.js';
import type { WebAppContext } from '../context.js';
import { httpUrl } from '../data/memory-repository.js';
import { createRateLimitMiddleware, parsePositiveIntEnv } from '../utils/rate-limit.js';
import { isWorkNsfw } from '../utils/nsfw.js';
import { isVerifiedSourceUrl, matchVerifiedSourceByUrl } from '../utils/verified-sources.js';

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

const MAX_OVERLAY_KEYS = 60;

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
    if (ctx.options.apiFetch) {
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
    if (ctx.options.catalogSearch) {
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
      const res = await ctx.options.catalogMaterialize({ viewerHandle: viewer, payload: body });
      c.header('Cache-Control', 'private, no-store');
      return c.json(res.body, (res.status ?? 200) as 200);
    }
    const namespace = String(body.namespace ?? '').trim().toLowerCase();
    if (!CATALOG_MATERIALIZE_NAMESPACES.has(namespace)) {
      return c.json({ error: 'Unsupported catalog namespace' }, 400);
    }
    const canonicalUrl = httpUrl(body.canonicalUrl);
    if (
      !canonicalUrl ||
      !/^https:\/\//i.test(canonicalUrl) ||
      !isVerifiedSourceUrl(canonicalUrl) ||
      matchVerifiedSourceByUrl(canonicalUrl)?.namespace !== namespace
    ) {
      return c.json({ error: 'Invalid or unverified catalog URL' }, 400);
    }
    const title = String(body.title ?? '').trim();
    if (!title) {
      return c.json({ error: t('wave2.titleRequired') }, 400);
    }
    const externalId = typeof body.externalId === 'string' ? body.externalId.trim() : '';
    const rawMedia = String(body.mediaType ?? body.category ?? 'game').trim().toLowerCase();
    const category = rawMedia === 'film' ? 'screen' : rawMedia === 'music' ? 'audio' : rawMedia;
    const coverUrl = httpUrl(body.coverUrl);
    const parsedYear = Number(body.releaseYear);
    const releaseYear = Number.isFinite(parsedYear) && parsedYear > 0 ? Math.trunc(parsedYear) : undefined;
    const creatorText =
      typeof body.creator === 'string'
        ? body.creator.trim()
        : typeof body.creatorText === 'string'
          ? body.creatorText.trim()
          : undefined;
    const originalTitle = typeof body.originalTitle === 'string' ? body.originalTitle.trim() : undefined;
    const altTitles =
      body.altTitles && typeof body.altTitles === 'object' && !Array.isArray(body.altTitles)
        ? (body.altTitles as Record<string, string[]>)
        : undefined;
    const res = await repo.createOrResolveWorkAndMark(viewer, {
      title,
      originalTitle,
      localizedTitles: altTitles,
      mediaType: category,
      sourceUrl: canonicalUrl,
      sourceNamespace: namespace,
      sourceExternalId: externalId || undefined,
      coverUrl,
      releaseYear,
      creatorText,
      isNsfw: Boolean(body.isNsfw),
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
}
