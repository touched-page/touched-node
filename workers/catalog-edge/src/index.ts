import {
  FALLBACK_PROVIDERS, LOCALES, MEDIA, RESULTS_PER_PROVIDER, signCandidates,
  type Candidate, type Env, type Locale, type Media, type Provider,
} from './catalog.ts';
import { PROVIDERS } from './providers.ts';

const ROUTES: ReadonlyMap<string, Provider | 'fallback'> = new Map([
  ['/v1/steam/search', 'steam'],
  ['/v1/tmdb/search', 'tmdb'],
  ['/v1/igdb/search', 'igdb'],
  ['/v1/fallback/search', 'fallback'],
]);
const CACHE_CONTROL = 'public, max-age=86400';
const DEFAULT_ORIGIN = 'https://touched.page';

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

interface Query {
  query: string;
  media: Media;
  locale: Locale;
  limit: number;
  providers: readonly Provider[];
}

function isAllowedOrigin(origin: string | null, env: Env): origin is string {
  if (!origin) return false;
  if (origin === DEFAULT_ORIGIN) return true;
  if (!/^https?:\/\/[^/?#\\\s@]+$/.test(origin) || !URL.canParse(origin) || new URL(origin).origin !== origin) return false;
  return (env.ALLOWED_ORIGINS ?? '').split(',').some(allowed => allowed.trim() === origin);
}

function parseQuery(url: URL, route: Provider | 'fallback'): Query | undefined {
  if (url.search.length > 4096) return;
  const params = url.searchParams;
  const allowed = new Set(['q', 'media', 'locale', 'limit', ...(route === 'fallback' ? ['providers', 'provider'] : [])]);
  const encountered = new Set<string>();
  for (const key of params.keys()) {
    if (!allowed.has(key) || encountered.has(key)) return;
    encountered.add(key);
  }
  const query = (params.get('q') ?? '').trim().replace(/\s+/gu, ' ');
  if (!query || Array.from(query).length > 120 || /[\u0000-\u001f\u007f]/u.test(query)) return;
  const media = (params.get('media') ?? 'all') as Media;
  const locale = (params.get('locale') ?? 'zh-CN') as Locale;
  if (!MEDIA.includes(media) || !LOCALES.includes(locale)) return;
  const rawLimit = params.get('limit');
  const limit = rawLimit === null ? 16 : Number(rawLimit);
  if (rawLimit !== null && (!/^\d{1,2}$/.test(rawLimit) || limit < 1 || limit > 24)) return;
  if (route !== 'fallback') return { query, media, locale, limit, providers: [route] };
  const rawProviders = params.get('providers');
  const rawProvider = params.get('provider');
  if (rawProviders !== null && rawProvider !== null) return;
  const selection = rawProviders ?? rawProvider;
  if (selection === null) return { query, media, locale, limit, providers: FALLBACK_PROVIDERS };
  const providers = selection.split(',').map(value => value.trim());
  if (providers.some(value => !(FALLBACK_PROVIDERS as readonly string[]).includes(value))) return;
  return { query, media, locale, limit, providers: [...new Set(providers)] as Provider[] };
}

function providerEnabled(provider: Provider, env: Env): boolean {
  if (provider === 'tmdb') return Boolean(env.TMDB_API_TOKEN?.trim());
  if (provider === 'igdb') return Boolean(env.IGDB_CLIENT_ID?.trim() && env.IGDB_CLIENT_SECRET?.trim());
  return true;
}

async function fetchCandidates(origin: string, provider: Provider, query: Query, env: Env, ctx: ExecutionContext) {
  // Dedicated versioned key uses only normalized public fields; never clone incoming headers.
  const key = new URL('/__catalog-cache/v1/' + provider, origin);
  key.search = new URLSearchParams({ q: query.query, locale: query.locale, media: query.media }).toString();
  const cache = (globalThis.caches as (CacheStorage & { default?: Cache }) | undefined)?.default;
  if (cache) {
    try {
      const hit = await cache.match(key.href);
      if (hit?.ok) return { candidates: await hit.json() as Candidate[], cached: true };
    } catch {
      console.warn('[catalog-edge] Cache read failed');
    }
  }
  const candidates = (await PROVIDERS[provider].search({
    query: query.query, media: query.media, locale: query.locale, env, signal: AbortSignal.timeout(3500),
  })).slice(0, RESULTS_PER_PROVIDER);
  if (cache) {
    const entry = Response.json(candidates, { headers: { 'Cache-Control': CACHE_CONTROL } });
    ctx.waitUntil(cache.put(key.href, entry).catch(() => console.warn('[catalog-edge] Cache write failed')));
  }
  return { candidates, cached: false };
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const route = ROUTES.get(url.pathname);
    const headers = new Headers({
      Vary: 'Origin',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    if (!route) return Response.json({ error: 'not_found' }, { status: 404, headers });
    const origin = request.headers.get('origin');
    if (!isAllowedOrigin(origin, env)) return Response.json({ error: 'origin_not_allowed' }, { status: 403, headers });
    headers.set('Access-Control-Allow-Origin', origin);
    if (request.method === 'OPTIONS') {
      headers.set('Vary', 'Origin, Access-Control-Request-Method, Access-Control-Request-Headers');
      const askedHeaders = (request.headers.get('Access-Control-Request-Headers') ?? '').toLowerCase().split(',')
        .map(header => header.trim()).filter(Boolean);
      if (request.headers.get('Access-Control-Request-Method') !== 'GET' || askedHeaders.some(header => header !== 'accept')) {
        return Response.json({ error: 'preflight_not_allowed' }, { status: 403, headers });
      }
      headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
      headers.set('Access-Control-Allow-Headers', 'Accept');
      headers.set('Access-Control-Max-Age', '600');
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== 'GET') {
      headers.set('Allow', 'GET, OPTIONS');
      return Response.json({ error: 'method_not_allowed' }, { status: 405, headers });
    }
    const input = parseQuery(url, route);
    if (!input) return Response.json({ error: 'invalid_query' }, { status: 400, headers });

    const providers = input.providers.filter(provider => {
      const media = PROVIDERS[provider].media;
      return (input.media === 'all' || !media || media === input.media) && providerEnabled(provider, env);
    });
    const settled = await Promise.allSettled(providers.map(provider => fetchCandidates(url.origin, provider, input, env, ctx)));
    const providersUsed: Provider[] = [], degradedProviders: Provider[] = [];
    const lists: Candidate[][] = [];
    let cacheHits = 0;
    settled.forEach((result, index) => {
      const provider = providers[index];
      if (result.status === 'fulfilled') {
        providersUsed.push(provider);
        lists.push(result.value.candidates);
        if (result.value.cached) cacheHits++;
      } else {
        console.warn(`[catalog-edge] ${provider} unavailable`);
        degradedProviders.push(provider);
      }
    });
    const candidates: Candidate[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < RESULTS_PER_PROVIDER && candidates.length < input.limit; i++) {
      for (const list of lists) {
        const item = list[i];
        if (!item || candidates.length >= input.limit) continue;
        const key = `${item.namespace}:${item.externalId}`;
        if (seen.has(key)) continue;
        seen.add(key);
        candidates.push(item);
      }
    }
    const secret = env.CATALOG_EDGE_HMAC_SECRET?.trim();
    return Response.json({
      query: input.query, media: input.media,
      candidates: secret && candidates.length ? await signCandidates(candidates, secret) : candidates,
      providersUsed, degradedProviders, cached: cacheHits > 0 && cacheHits === providers.length,
    }, { headers });
  },
};
