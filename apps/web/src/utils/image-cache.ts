import { createHash, randomBytes } from 'node:crypto';
import { mkdir, readdir, readFile, rename, stat, unlink, utimes, writeFile } from 'node:fs/promises';
import { isIP } from 'node:net';
import { join } from 'node:path';
import type { Context } from 'hono';
import { isAllowedBaseProxyUrl as sharedIsAllowedBaseProxyUrl, isVerifiedImageHostUrl } from '@touched/shared';
import type { FetchPublicOptions, PinnedHttpsTransport } from '../persistence-net.js';
import { extractClientIp, parsePositiveIntEnv, SlidingWindowRateLimiter } from './rate-limit.js';

export interface ImageCacheOptions { dir?: string; ttlMs?: number; maxBytes?: number; maxEntries?: number; maxItemBytes?: number }
export interface CachedImageMeta { contentType: string; etag: string; cachedAt: number; bytes: number; provenanceUrls?: string[] }
export interface CachedImageEntry { meta: CachedImageMeta; body: Buffer }

function canonicalizeProxyUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    parsed.hash = '';
    return parsed.href;
  } catch (error) {
    console.warn('[touched.page] Invalid proxy URL during canonicalization:', error);
    return undefined;
  }
}

export function isAllowedBaseProxyUrl(rawUrl: string): boolean {
  if (!sharedIsAllowedBaseProxyUrl(rawUrl)) return false;
  const bare = new URL(rawUrl.trim()).hostname.toLowerCase().replace(/\.$/, '').replace(/^\[|\]$/g, '');
  return isIP(bare) === 0;
}

const CACHE_CONTROL_VALUE = 'public, max-age=604800, immutable';
const META_SUFFIX = '.meta.json';
const TRANSIENT_UPSTREAM_STATUSES = new Set([500, 502, 503, 504, 520, 521, 522, 523, 524]);
const GENERIC_BINARY_MIMES = new Set(['', 'application/octet-stream', 'binary/octet-stream', 'application/binary']);
const EXPLICIT_NON_IMAGE_MIMES = new Set([
  'text/html',
  'application/xhtml+xml',
  'application/json',
  'text/xml',
  'application/xml',
  'image/svg+xml',
  'text/javascript',
  'application/javascript',
]);

function matchesFourCc(buf: Uint8Array, offset: number, code: string): boolean {
  return (
    offset + 4 <= buf.length &&
    buf[offset] === code.charCodeAt(0) &&
    buf[offset + 1] === code.charCodeAt(1) &&
    buf[offset + 2] === code.charCodeAt(2) &&
    buf[offset + 3] === code.charCodeAt(3)
  );
}

/**
 * Sniff real raster image magic bytes for upstream CDNs (e.g. Novelpia `.file`
 * served as `application/octet-stream`). Rejects HTML, JSON, SVG, XML, and text.
 */
export function sniffImageContentType(buf: Uint8Array): string | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (buf.length >= 12 && matchesFourCc(buf, 0, 'RIFF') && matchesFourCc(buf, 8, 'WEBP')) {
    return 'image/webp';
  }
  if (
    buf.length >= 6 &&
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return 'image/gif';
  }
  if (buf.length >= 12 && matchesFourCc(buf, 4, 'ftyp')) {
    if (matchesFourCc(buf, 8, 'avif') || matchesFourCc(buf, 8, 'avis')) return 'image/avif';
    const boxSize = ((buf[0]! << 24) | (buf[1]! << 16) | (buf[2]! << 8) | buf[3]!) >>> 0;
    const scanEnd = Math.min(buf.length, boxSize >= 16 ? boxSize : 64, 64);
    for (let offset = 16; offset + 4 <= scanEnd; offset += 4) {
      if (matchesFourCc(buf, offset, 'avif') || matchesFourCc(buf, offset, 'avis')) return 'image/avif';
    }
  }
  return null;
}

function normalizeMimeType(raw: string | null): string {
  return (raw ?? '').split(';')[0]!.trim().toLowerCase();
}

function shouldSniffImagePayload(url: string, mime: string): boolean {
  if (EXPLICIT_NON_IMAGE_MIMES.has(mime)) return false;
  if (GENERIC_BINARY_MIMES.has(mime)) return true;
  return isVerifiedImageHostUrl(url);
}

function isDeterministicFetchRejection(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return msg.includes('地址不可访问') || msg.includes('无效跳转') || msg.includes('跳转过多');
}

async function fetchUpstreamImageWithRetry(
  fetchPublic: (url: string, options?: FetchPublicOptions) => Promise<Response>,
  url: string,
  retryDelayMs: number,
  validateHop: (candidateUrl: string) => Promise<boolean>,
  pinnedTransport?: PinnedHttpsTransport,
): Promise<{ response: Response; visitedUrls: string[] }> {
  const waitRetry = () => (retryDelayMs > 0 ? new Promise<void>(r => setTimeout(r, retryDelayMs)) : Promise.resolve());
  const makeOpts = (visitedUrls: string[]): FetchPublicOptions => ({
    validateUrl: validateHop,
    visitedUrls,
    pinDns: true,
    ...(pinnedTransport ? { pinnedTransport } : {}),
  });
  for (let attempt = 0; attempt < 2; attempt++) {
    const visitedUrls: string[] = [];
    try {
      const response = await fetchPublic(url, makeOpts(visitedUrls));
      if (response.ok || attempt === 1 || !TRANSIENT_UPSTREAM_STATUSES.has(response.status)) {
        return { response, visitedUrls };
      }
      await response.body?.cancel().catch(err => console.warn('[touched.page] Body cancel failed:', err));
      await waitRetry();
    } catch (error) {
      if (attempt === 1 || isDeterministicFetchRejection(error)) throw error;
      await waitRetry();
    }
  }
  const visitedUrls: string[] = [];
  const response = await fetchPublic(url, makeOpts(visitedUrls));
  return { response, visitedUrls };
}

function isEnoent(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && (error as { code?: unknown }).code === 'ENOENT';
}
function warnIfNotEnoent(label: string, error: unknown): void {
  if (!isEnoent(error)) console.warn(`[touched.page] ${label}:`, error);
}
function isValidMeta(value: unknown): value is CachedImageMeta {
  if (typeof value !== 'object' || value === null) return false;
  const m = value as Record<string, unknown>;
  return (
    typeof m.contentType === 'string' && m.contentType.length > 0 &&
    typeof m.etag === 'string' && m.etag.length > 0 &&
    typeof m.cachedAt === 'number' && Number.isFinite(m.cachedAt) &&
    typeof m.bytes === 'number' && Number.isFinite(m.bytes) && m.bytes >= 0 &&
    (m.provenanceUrls === undefined || (Array.isArray(m.provenanceUrls) && m.provenanceUrls.every(u => typeof u === 'string')))
  );
}
function computeEtag(body: Buffer): string {
  return `"${createHash('sha256').update(body).digest('hex').slice(0, 32)}"`;
}

export class DiskImageCache {
  readonly dir: string;
  readonly ttlMs: number;
  readonly maxBytes: number;
  readonly maxEntries: number;
  readonly maxItemBytes: number;

  constructor(options: ImageCacheOptions = {}) {
    this.dir = options.dir || process.env.TOUCHED_IMAGE_CACHE_DIR || '/tmp/touched-image-cache';
    this.ttlMs = options.ttlMs ?? parsePositiveIntEnv('TOUCHED_IMAGE_CACHE_TTL_MS', 7 * 24 * 60 * 60 * 1000);
    this.maxBytes = options.maxBytes ?? parsePositiveIntEnv('TOUCHED_IMAGE_CACHE_MAX_BYTES', 500 * 1024 * 1024);
    this.maxEntries = options.maxEntries ?? parsePositiveIntEnv('TOUCHED_IMAGE_CACHE_MAX_ENTRIES', 5000);
    this.maxItemBytes = options.maxItemBytes ?? 15 * 1024 * 1024;
  }

  private pathsFor(url: string) {
    const key = createHash('sha256').update(url).digest('hex');
    return { key, binPath: join(this.dir, `${key}.bin`), metaPath: join(this.dir, `${key}${META_SUFFIX}`) };
  }

  private async removePair(binPath: string, metaPath: string): Promise<void> {
    for (const target of [binPath, metaPath]) {
      try { await unlink(target); } catch (error) { warnIfNotEnoent(`Image cache unlink failed (${target})`, error); }
    }
  }

  private async touchMeta(metaPath: string, now: number): Promise<void> {
    const touch = new Date(now);
    try { await utimes(metaPath, touch, touch); } catch (error) { warnIfNotEnoent('Image cache utimes failed', error); }
  }

  private async resolveEntrySize(metaPath: string, binPath: string): Promise<number> {
    try {
      const parsed = JSON.parse(await readFile(metaPath, 'utf8')) as unknown;
      if (isValidMeta(parsed)) return parsed.bytes;
    } catch (error) { warnIfNotEnoent('Image cache prune meta read failed', error); }
    try { return (await stat(binPath)).size; } catch (error) {
      warnIfNotEnoent('Image cache prune bin stat failed', error);
      return 0;
    }
  }

  async get(url: string, now = Date.now()): Promise<CachedImageEntry | null> {
    const { binPath, metaPath } = this.pathsFor(url);
    let rawMeta: string;
    let body: Buffer;
    try {
      [rawMeta, body] = await Promise.all([readFile(metaPath, 'utf8'), readFile(binPath)]);
    } catch (error) {
      warnIfNotEnoent('Image cache read failed', error);
      return null;
    }
    let parsed: unknown;
    try { parsed = JSON.parse(rawMeta); } catch (error) {
      console.warn('[touched.page] Image cache meta parse failed:', error);
      await this.removePair(binPath, metaPath);
      return null;
    }
    if (!isValidMeta(parsed)) {
      console.warn('[touched.page] Image cache meta invalid:', metaPath);
      await this.removePair(binPath, metaPath);
      return null;
    }
    if (now - parsed.cachedAt > this.ttlMs) {
      await this.removePair(binPath, metaPath);
      return null;
    }
    await this.touchMeta(metaPath, now);
    return { meta: parsed, body };
  }

  async delete(url: string): Promise<void> {
    const { binPath, metaPath } = this.pathsFor(url);
    await this.removePair(binPath, metaPath);
  }

  async set(url: string, body: Buffer, contentType: string, now = Date.now(), provenanceUrls: string[] = []): Promise<CachedImageMeta> {
    const meta: CachedImageMeta = { contentType, etag: computeEtag(body), cachedAt: now, bytes: body.byteLength, provenanceUrls };
    if (body.byteLength > this.maxItemBytes) return meta;
    await mkdir(this.dir, { recursive: true });
    const { key, binPath, metaPath } = this.pathsFor(url);
    const suffix = `${process.pid}.${randomBytes(4).toString('hex')}`;
    const tmpBin = join(this.dir, `.${key}.${suffix}.tmp.bin`);
    const tmpMeta = join(this.dir, `.${key}.${suffix}.tmp.meta.json`);
    try {
      await writeFile(tmpBin, body);
      await rename(tmpBin, binPath);
      await writeFile(tmpMeta, JSON.stringify(meta), 'utf8');
      await rename(tmpMeta, metaPath);
    } catch (error) {
      await this.removePair(tmpBin, tmpMeta);
      throw error;
    }
    await this.touchMeta(metaPath, now);
    await this.prune();
    return meta;
  }

  async prune(): Promise<number> {
    let names: string[];
    try { names = await readdir(this.dir); } catch (error) {
      warnIfNotEnoent('Image cache readdir failed', error);
      return 0;
    }
    const entries: Array<{ binPath: string; metaPath: string; mtimeMs: number; bytes: number }> = [];
    let totalBytes = 0;
    for (const name of names) {
      if (!name.endsWith(META_SUFFIX) || name.startsWith('.')) continue;
      const binPath = join(this.dir, `${name.slice(0, -META_SUFFIX.length)}.bin`);
      const metaPath = join(this.dir, name);
      try {
        const metaStat = await stat(metaPath);
        const bytes = await this.resolveEntrySize(metaPath, binPath);
        totalBytes += bytes;
        entries.push({ binPath, metaPath, mtimeMs: metaStat.mtimeMs, bytes });
      } catch (error) { warnIfNotEnoent('Image cache prune stat failed', error); }
    }
    entries.sort((a, b) => a.mtimeMs - b.mtimeMs);
    let evicted = 0;
    let remaining = entries.length;
    for (const item of entries) {
      if (remaining <= this.maxEntries && totalBytes <= this.maxBytes) break;
      await this.removePair(item.binPath, item.metaPath);
      remaining -= 1;
      totalBytes -= item.bytes;
      evicted += 1;
    }
    return evicted;
  }
}

export function matchesIfNoneMatch(headerValue: string | undefined, etag: string): boolean {
  if (!headerValue) return false;
  const trimmed = headerValue.trim();
  if (!trimmed) return false;
  if (trimmed === '*') return true;
  const normalize = (tag: string) => tag.trim().replace(/^W\//i, '');
  const target = normalize(etag);
  return Boolean(target) && trimmed.split(',').some(part => {
    const token = part.trim();
    return token === '*' || normalize(token) === target;
  });
}

function buildImageResponse(
  body: Buffer | null,
  status: 200 | 304,
  etag: string,
  cacheStatus: 'HIT' | 'MISS',
  contentType?: string,
  rateHeaders?: Record<string, string>,
): Response {
  const headers: Record<string, string> = {
    ETag: etag,
    'Cache-Control': CACHE_CONTROL_VALUE,
    'Access-Control-Allow-Origin': '*',
    'X-Image-Cache': cacheStatus,
    ...(rateHeaders ?? {}),
  };
  if (status === 200 && contentType) {
    headers['Content-Type'] = contentType;
    headers['X-Content-Type-Options'] = 'nosniff';
  }
  return new Response(body ? new Uint8Array(body) : null, { status, headers });
}

export function createImageProxyHandler(deps: {
  fetchPublic: (url: string, options?: FetchPublicOptions) => Promise<Response>;
  validateUrl: (raw?: string) => string | undefined;
  allowUrl?: (url: string) => Promise<boolean> | boolean;
  pinnedTransport?: PinnedHttpsTransport;
  cache?: DiskImageCache;
  cacheOptions?: ImageCacheOptions;
  rateLimiter?: SlidingWindowRateLimiter;
  rateLimit?: { limit: number; windowMs: number; trustProxy?: boolean };
  retryDelayMs?: number;
}): (c: Context) => Promise<Response> {
  const cache = deps.cache ?? new DiskImageCache(deps.cacheOptions);
  const retryDelayMs = deps.retryDelayMs ?? (process.env.VITEST === 'true' ? 0 : 150);
  const limit = deps.rateLimit?.limit ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_IMAGE_PROXY_MAX', 240);
  const limiter = deps.rateLimiter ?? (limit > 0 ? new SlidingWindowRateLimiter({ limit, windowMs: deps.rateLimit?.windowMs ?? 60_000 }) : null);
  const isAllowedHop = async (candidateUrl: string): Promise<boolean> => {
    if (!isAllowedBaseProxyUrl(candidateUrl)) return false;
    return deps.allowUrl ? Boolean(await deps.allowUrl(candidateUrl)) : isVerifiedImageHostUrl(candidateUrl);
  };

  return async c => {
    let rateHeaders: Record<string, string> | undefined;
    if (limiter) {
      const rl = limiter.check(`image-proxy:${extractClientIp(c, { trustProxy: deps.rateLimit?.trustProxy })}`);
      const resetEpochSec = String(Math.ceil(rl.resetAt / 1000));
      rateHeaders = {
        'X-RateLimit-Limit': String(rl.limit),
        'X-RateLimit-Remaining': String(rl.remaining),
        'X-RateLimit-Reset': resetEpochSec,
      };
      c.header('X-RateLimit-Limit', String(rl.limit));
      c.header('X-RateLimit-Remaining', String(rl.remaining));
      c.header('X-RateLimit-Reset', resetEpochSec);
      if (!rl.allowed) {
        c.header('Retry-After', String(rl.retryAfterSec));
        return c.json({ error: 'rate_limited', retryAfterSec: rl.retryAfterSec }, 429);
      }
    }
    const url = canonicalizeProxyUrl(deps.validateUrl(c.req.query('url')));
    if (!url) return c.json({ error: 'Invalid image URL' }, 400);
    if (!(await isAllowedHop(url))) return c.json({ error: 'image_host_not_allowed' }, 403);

    const ifNoneMatch = c.req.header('if-none-match');
    let hit: CachedImageEntry | null = null;
    try { hit = await cache.get(url); } catch (error) { console.warn('[touched.page] Image cache lookup failed:', error); }
    if (hit) {
      if (!Array.isArray(hit.meta.provenanceUrls)) {
        try { await cache.delete(url); } catch (error) { console.warn('[touched.page] Image cache delete failed:', error); }
        hit = null;
      } else {
        for (const provUrl of hit.meta.provenanceUrls) {
          if (!(await isAllowedHop(provUrl))) {
            try { await cache.delete(url); } catch (error) { console.warn('[touched.page] Image cache delete failed:', error); }
            return c.json({ error: 'image_host_not_allowed' }, 403);
          }
        }
      }
    }
    if (hit) {
      return matchesIfNoneMatch(ifNoneMatch, hit.meta.etag)
        ? buildImageResponse(null, 304, hit.meta.etag, 'HIT', undefined, rateHeaders)
        : buildImageResponse(hit.body, 200, hit.meta.etag, 'HIT', hit.meta.contentType, rateHeaders);
    }
    try {
      const { response, visitedUrls } = await fetchUpstreamImageWithRetry(
        deps.fetchPublic,
        url,
        retryDelayMs,
        isAllowedHop,
        deps.pinnedTransport,
      );
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        await response.body?.cancel().catch(err => console.warn('[touched.page] Body cancel failed:', err));
        return c.json({ error: 'image_host_not_allowed' }, 403);
      }
      if (!response.ok) {
        await response.body?.cancel().catch(err => console.warn('[touched.page] Body cancel failed:', err));
        console.warn('[touched.page] Image upstream status:', response.status);
        return c.json({ error: 'Image unavailable' }, 502);
      }
      const canonicalInputUrl = new URL(url.trim()).href;
      const finalUrl = canonicalizeProxyUrl(response.url?.trim());
      if (finalUrl && finalUrl !== canonicalInputUrl) {
        if (!(await isAllowedHop(finalUrl))) {
          await response.body?.cancel().catch(err => console.warn('[touched.page] Body cancel failed:', err));
          return c.json({ error: 'image_host_not_allowed' }, 403);
        }
        visitedUrls.push(finalUrl);
      }
      const rawContentType = response.headers.get('content-type') || '';
      const mime = normalizeMimeType(rawContentType);
      const isDirectImage = mime.startsWith('image/') && mime !== 'image/svg+xml';
      const needsSniff = !isDirectImage;
      if (needsSniff && !shouldSniffImagePayload(url, mime)) {
        await response.body?.cancel().catch(err => console.warn('[touched.page] Body cancel failed:', err));
        return c.json({ error: 'Not an image' }, 400);
      }
      if (needsSniff) {
        const declaredLen = Number(response.headers.get('content-length') || '0');
        if (Number.isFinite(declaredLen) && declaredLen > cache.maxItemBytes) {
          await response.body?.cancel().catch(err => console.warn('[touched.page] Body cancel failed:', err));
          return c.json({ error: 'Not an image' }, 400);
        }
      }
      const buf = Buffer.from(await response.arrayBuffer());
      let resolvedContentType = rawContentType;
      if (needsSniff) {
        if (buf.byteLength > cache.maxItemBytes) return c.json({ error: 'Not an image' }, 400);
        const sniffed = sniffImageContentType(buf);
        if (!sniffed) return c.json({ error: 'Not an image' }, 400);
        resolvedContentType = sniffed;
      }
      const provenanceUrls = [...new Set(visitedUrls.filter(v => v && v !== canonicalInputUrl))];
      if (!(await isAllowedHop(url))) {
        try { await cache.delete(url); } catch (error) { console.warn('[touched.page] Image cache delete failed:', error); }
        return c.json({ error: 'image_host_not_allowed' }, 403);
      }
      for (const provUrl of provenanceUrls) {
        if (!(await isAllowedHop(provUrl))) {
          try { await cache.delete(url); } catch (error) { console.warn('[touched.page] Image cache delete failed:', error); }
          return c.json({ error: 'image_host_not_allowed' }, 403);
        }
      }
      let etag = computeEtag(buf);
      try { etag = (await cache.set(url, buf, resolvedContentType, Date.now(), provenanceUrls)).etag; } catch (error) { console.warn('[touched.page] Image cache write failed:', error); }
      return matchesIfNoneMatch(ifNoneMatch, etag)
        ? buildImageResponse(null, 304, etag, 'MISS', undefined, rateHeaders)
        : buildImageResponse(buf, 200, etag, 'MISS', resolvedContentType, rateHeaders);
    } catch (error) {
      console.warn('[touched.page] Image proxy failed:', error);
      if (isDeterministicFetchRejection(error)) {
        return c.json({ error: 'image_host_not_allowed' }, 403);
      }
      return c.json({ error: 'Image unavailable' }, 502);
    }
  };
}
