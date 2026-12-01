import { createHash, randomBytes } from 'node:crypto';
import { mkdir, readdir, readFile, rename, stat, unlink, utimes, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Context } from 'hono';
import { extractClientIp, parsePositiveIntEnv, SlidingWindowRateLimiter } from './rate-limit.js';

export interface ImageCacheOptions { dir?: string; ttlMs?: number; maxBytes?: number; maxEntries?: number; maxItemBytes?: number }
export interface CachedImageMeta { contentType: string; etag: string; cachedAt: number; bytes: number }
export interface CachedImageEntry { meta: CachedImageMeta; body: Buffer }

const CACHE_CONTROL_VALUE = 'public, max-age=604800, immutable';
const META_SUFFIX = '.meta.json';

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
    typeof m.bytes === 'number' && Number.isFinite(m.bytes) && m.bytes >= 0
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

  async set(url: string, body: Buffer, contentType: string, now = Date.now()): Promise<CachedImageMeta> {
    const meta: CachedImageMeta = { contentType, etag: computeEtag(body), cachedAt: now, bytes: body.byteLength };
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
  fetchPublic: (url: string) => Promise<Response>;
  validateUrl: (raw?: string) => string | undefined;
  allowUrl?: (url: string) => Promise<boolean> | boolean;
  cache?: DiskImageCache;
  cacheOptions?: ImageCacheOptions;
  rateLimiter?: SlidingWindowRateLimiter;
  rateLimit?: { limit: number; windowMs: number; trustProxy?: boolean };
}): (c: Context) => Promise<Response> {
  const cache = deps.cache ?? new DiskImageCache(deps.cacheOptions);
  const limit = deps.rateLimit?.limit ?? parsePositiveIntEnv('TOUCHED_RATE_LIMIT_IMAGE_PROXY_MAX', 240);
  const limiter = deps.rateLimiter ?? (limit > 0 ? new SlidingWindowRateLimiter({ limit, windowMs: deps.rateLimit?.windowMs ?? 60_000 }) : null);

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
    const url = deps.validateUrl(c.req.query('url'));
    if (!url) return c.json({ error: 'Invalid image URL' }, 400);
    if (deps.allowUrl && !await deps.allowUrl(url)) return c.notFound();

    const ifNoneMatch = c.req.header('if-none-match');
    let hit: CachedImageEntry | null = null;
    try { hit = await cache.get(url); } catch (error) { console.warn('[touched.page] Image cache lookup failed:', error); }
    if (hit) {
      return matchesIfNoneMatch(ifNoneMatch, hit.meta.etag)
        ? buildImageResponse(null, 304, hit.meta.etag, 'HIT', undefined, rateHeaders)
        : buildImageResponse(hit.body, 200, hit.meta.etag, 'HIT', hit.meta.contentType, rateHeaders);
    }
    try {
      const response = await deps.fetchPublic(url);
      if (!response.ok) {
        await response.body?.cancel().catch(err => console.warn('[touched.page] Body cancel failed:', err));
        console.warn('[touched.page] Image upstream status:', response.status);
        return c.json({ error: 'Image unavailable' }, 502);
      }
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.toLowerCase().startsWith('image/')) {
        await response.body?.cancel().catch(err => console.warn('[touched.page] Body cancel failed:', err));
        return c.json({ error: 'Not an image' }, 400);
      }
      const buf = Buffer.from(await response.arrayBuffer());
      let etag = computeEtag(buf);
      try { etag = (await cache.set(url, buf, contentType)).etag; } catch (error) { console.warn('[touched.page] Image cache write failed:', error); }
      return matchesIfNoneMatch(ifNoneMatch, etag)
        ? buildImageResponse(null, 304, etag, 'MISS', undefined, rateHeaders)
        : buildImageResponse(buf, 200, etag, 'MISS', contentType, rateHeaders);
    } catch (error) {
      console.warn('[touched.page] Image proxy failed:', error);
      return c.json({ error: 'Image unavailable' }, 502);
    }
  };
}
