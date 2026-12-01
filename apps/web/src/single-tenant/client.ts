import type { SpacePayload } from './types.js';

export type PersonalSpaceErrorCode =
  | 'MISSING_KEY'
  | 'INVALID_KEY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'UPSTREAM_ERROR';

export class PersonalSpaceError extends Error {
  readonly code: PersonalSpaceErrorCode;
  readonly status?: number;

  constructor(code: PersonalSpaceErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'PersonalSpaceError';
    this.code = code;
    this.status = status;
  }
}

export interface PersonalSpaceOptions {
  apiUrl?: string;
  apiKey: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface PersonalSpaceLoaderOptions {
  space?: SpacePayload;
  apiUrl?: string;
  apiKey?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  cacheTtlMs?: number;
  staleWhileRevalidateMs?: number;
  now?: () => number;
}

export type SpaceCacheStatus = 'STATIC' | 'BYPASS' | 'MISS' | 'HIT' | 'STALE' | 'STALE_FALLBACK';

export interface LoadedPersonalSpace {
  space: SpacePayload;
  cacheStatus: SpaceCacheStatus;
}

function normalizeApiUrl(rawUrl: string): string {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch (error) {
    console.warn('[touched.page/single-tenant] Invalid API base URL:', error instanceof Error ? error.message : String(error));
    throw new PersonalSpaceError('UPSTREAM_ERROR', 'Invalid personal space API URL');
  }
  const isLocalHttp = url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !isLocalHttp) {
    throw new PersonalSpaceError('UPSTREAM_ERROR', 'Use HTTPS for the personal space API');
  }
  return url.toString().replace(/\/$/, '');
}

function isValidSpacePayload(value: unknown): value is SpacePayload {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<SpacePayload>;
  return Boolean(
    candidate.user &&
    typeof candidate.user === 'object' &&
    typeof candidate.user.handle === 'string' &&
    Array.isArray(candidate.works) &&
    Array.isArray(candidate.articles) &&
    Array.isArray(candidate.topics) &&
    Array.isArray(candidate.footprints),
  );
}

/** Server-only: never serialize these options or pass them to browser components. */
export async function fetchPersonalSpace({
  apiUrl = 'https://touched.page',
  apiKey,
  fetchImpl = fetch,
  timeoutMs = 10_000,
}: PersonalSpaceOptions): Promise<SpacePayload> {
  const trimmedKey = (apiKey ?? '').trim();
  if (!trimmedKey) {
    throw new PersonalSpaceError('MISSING_KEY', 'A scoped touched.page API key is required');
  }
  if (!trimmedKey.startsWith('tp_live_') || trimmedKey.length <= 8) {
    throw new PersonalSpaceError('INVALID_KEY', 'A scoped touched.page API key is required');
  }
  const baseUrl = normalizeApiUrl(apiUrl);
  const requestInit: RequestInit = {
    headers: { Authorization: `Bearer ${trimmedKey}` },
    redirect: 'error',
    cache: 'no-store',
  };
  if (timeoutMs > 0 && typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    requestInit.signal = AbortSignal.timeout(timeoutMs);
  }

  let response: Response;
  try {
    response = await fetchImpl(`${baseUrl}/api/me/space`, requestInit);
  } catch (error) {
    console.warn('[touched.page/single-tenant] Upstream fetch failed:', error instanceof Error ? error.name : 'network_error');
    throw new PersonalSpaceError('UPSTREAM_ERROR', 'Personal space upstream request failed', 502);
  }

  if (response.status === 401) {
    throw new PersonalSpaceError('UNAUTHORIZED', 'Personal space API key was rejected (401)', 401);
  }
  if (response.status === 403) {
    throw new PersonalSpaceError('FORBIDDEN', 'Personal space API key lacks required scope (403)', 403);
  }
  if (!response.ok) {
    throw new PersonalSpaceError('UPSTREAM_ERROR', `Personal space request failed (${response.status})`, response.status);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.warn('[touched.page/single-tenant] Invalid JSON from /api/me/space:', error instanceof Error ? error.name : 'parse_error');
    throw new PersonalSpaceError('UPSTREAM_ERROR', 'Personal space response was not valid JSON', 502);
  }

  if (!isValidSpacePayload(payload)) {
    throw new PersonalSpaceError('UPSTREAM_ERROR', 'Personal space response shape was invalid', 502);
  }
  return payload;
}

export function createPersonalSpaceLoader(options: PersonalSpaceLoaderOptions) {
  const cacheTtlMs = Math.max(0, options.cacheTtlMs ?? 0);
  const staleWhileRevalidateMs = Math.max(0, options.staleWhileRevalidateMs ?? 0);
  const now = options.now ?? (() => Date.now());
  const useCache = cacheTtlMs > 0 || staleWhileRevalidateMs > 0;

  let cached: { space: SpacePayload; fetchedAt: number } | null = null;
  let inflight: Promise<SpacePayload> | null = null;

  const runFetch = (): Promise<SpacePayload> => {
    if (inflight) return inflight;
    const task = fetchPersonalSpace({
      apiUrl: options.apiUrl,
      apiKey: options.apiKey ?? '',
      fetchImpl: options.fetchImpl,
      timeoutMs: options.timeoutMs,
    })
      .then((fresh) => {
        if (useCache) {
          cached = { space: fresh, fetchedAt: now() };
        }
        return fresh;
      })
      .catch((error) => {
        if (error instanceof PersonalSpaceError && (error.code === 'UNAUTHORIZED' || error.code === 'FORBIDDEN' || error.code === 'MISSING_KEY' || error.code === 'INVALID_KEY')) {
          cached = null;
        }
        throw error;
      })
      .finally(() => {
        inflight = null;
      });
    inflight = task;
    return task;
  };

  return async function loadPersonalSpace(): Promise<LoadedPersonalSpace> {
    if (options.space) {
      return { space: options.space, cacheStatus: 'STATIC' };
    }
    if (!useCache) {
      return { space: await runFetch(), cacheStatus: 'BYPASS' };
    }

    const currentTime = now();
    if (cached) {
      const age = currentTime - cached.fetchedAt;
      if (age < cacheTtlMs) {
        return { space: cached.space, cacheStatus: 'HIT' };
      }
      if (age < cacheTtlMs + staleWhileRevalidateMs) {
        void runFetch().catch((error) => {
          console.warn(
            '[touched.page/single-tenant] Background revalidation failed:',
            error instanceof PersonalSpaceError ? error.code : 'upstream_error',
          );
        });
        return { space: cached.space, cacheStatus: 'STALE' };
      }
    }

    try {
      const fresh = await runFetch();
      return { space: fresh, cacheStatus: 'MISS' };
    } catch (error) {
      if (
        cached &&
        staleWhileRevalidateMs > 0 &&
        error instanceof PersonalSpaceError &&
        error.code === 'UPSTREAM_ERROR'
      ) {
        return { space: cached.space, cacheStatus: 'STALE_FALLBACK' };
      }
      throw error;
    }
  };
}
