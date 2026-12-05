import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createWebApp,
  DiskImageCache,
  extractClientIp,
  SlidingWindowRateLimiter,
  strictHttpsTransport,
} from '../src/index.js';

const tempDirs: string[] = [];
function makeTempCacheDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'touched-img-cache-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('Deliverable 2: /api/image-proxy disk cache & Cloudflare-aware rate limiting', () => {
  it('caches upstream image on disk (fetches upstream once), serves 304 Not Modified on ETag, and preserves SSRF guards', async () => {
    const cacheDir = makeTempCacheDir();
    const sampleBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4, 5]);
    const fetcher = vi
      .spyOn(strictHttpsTransport, 'request')
      .mockImplementation(async () => new Response(sampleBytes, { status: 200, headers: { 'Content-Type': 'image/png' } }));

    const app = createWebApp({
      defaultUserHandle: null,
      imageCache: { dir: cacheDir },
      rateLimits: { imageProxy: { limit: 10, windowMs: 60_000 } },
    });

    const targetUrl = 'https://img1.doubanio.com/view/subject/l/public/cache-hit-test.png';
    const first = await app.request(`/api/image-proxy?url=${encodeURIComponent(targetUrl)}`);
    expect(first.status).toBe(200);
    expect(first.headers.get('x-image-cache')).toBe('MISS');
    expect(first.headers.get('cache-control')).toBe('public, max-age=604800, immutable');
    const etag = first.headers.get('etag');
    expect(etag).toBeTruthy();
    expect(new Uint8Array(await first.arrayBuffer())).toEqual(sampleBytes);
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Second request served straight from disk cache; upstream NOT called again
    const second = await app.request(`/api/image-proxy?url=${encodeURIComponent(targetUrl)}`);
    expect(second.status).toBe(200);
    expect(second.headers.get('x-image-cache')).toBe('HIT');
    expect(second.headers.get('etag')).toBe(etag);
    expect(new Uint8Array(await second.arrayBuffer())).toEqual(sampleBytes);
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Conditional request with matching ETag returns 304 Not Modified
    const notMod = await app.request(`/api/image-proxy?url=${encodeURIComponent(targetUrl)}`, {
      headers: { 'if-none-match': `W/${etag}` },
    });
    expect(notMod.status).toBe(304);
    expect(notMod.headers.get('etag')).toBe(etag);
    expect(fetcher).toHaveBeenCalledTimes(1);

    // SSRF guard still blocks localhost / private IPs and never caches them
    const ssrf = await app.request(`/api/image-proxy?url=${encodeURIComponent('http://127.0.0.1:4100/secret.png')}`);
    expect(ssrf.status).toBe(403);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('evicts oldest-mtime cache entries when maxEntries or maxBytes is exceeded', async () => {
    const cacheDir = makeTempCacheDir();
    const cache = new DiskImageCache({ dir: cacheDir, maxEntries: 2, maxBytes: 1024 * 1024, ttlMs: 60_000 });
    const t0 = Date.now();
    await cache.set('https://example.com/a.png', Buffer.from('aaaa'), 'image/png', t0 - 3000);
    await cache.set('https://example.com/b.png', Buffer.from('bbbb'), 'image/png', t0 - 2000);
    await cache.set('https://example.com/c.png', Buffer.from('cccc'), 'image/png', t0 - 1000);

    expect(await cache.get('https://example.com/a.png', t0)).toBeNull();
    expect((await cache.get('https://example.com/b.png', t0))?.body.toString()).toBe('bbbb');
    expect((await cache.get('https://example.com/c.png', t0))?.body.toString()).toBe('cccc');
  });

  it('extracts CF-Connecting-IP > X-Forwarded-For > socket and enforces 429 + Retry-After per IP', async () => {
    const fakeCtx = (headers: Record<string, string>, remoteAddress?: string) =>
      ({
        req: { header: (name: string) => headers[name.toLowerCase()] },
        env: remoteAddress ? { incoming: { socket: { remoteAddress } } } : undefined,
      }) as any;

    expect(extractClientIp(fakeCtx({ 'cf-connecting-ip': '203.0.113.7', 'x-forwarded-for': '198.51.100.1, 10.0.0.1' }, '127.0.0.1'))).toBe('203.0.113.7');
    expect(extractClientIp(fakeCtx({ 'x-forwarded-for': '198.51.100.2, 10.0.0.1' }, '127.0.0.1'))).toBe('198.51.100.2');
    expect(extractClientIp(fakeCtx({}, '192.0.2.55'))).toBe('192.0.2.55');
    expect(extractClientIp(fakeCtx({ 'cf-connecting-ip': '203.0.113.7' }, '192.0.2.99'), { trustProxy: false })).toBe('192.0.2.99');

    const limiter = new SlidingWindowRateLimiter({ limit: 2, windowMs: 10_000 });
    expect(limiter.check('ip:1', 1000).allowed).toBe(true);
    expect(limiter.check('ip:1', 2000).allowed).toBe(true);
    const blocked = limiter.check('ip:1', 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBe(8);
    expect(limiter.check('ip:1', 11_001).allowed).toBe(true);

    const cacheDir = makeTempCacheDir();
    vi.spyOn(strictHttpsTransport, 'request').mockImplementation(
      async () => new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'Content-Type': 'image/png' } }),
    );
    const app = createWebApp({
      defaultUserHandle: null,
      imageCache: { dir: cacheDir },
      rateLimits: { imageProxy: { limit: 2, windowMs: 60_000 } },
    });
    const imgUrl = encodeURIComponent('https://lain.bgm.tv/pic/cover/l/rl.png');

    const r1 = await app.request(`/api/image-proxy?url=${imgUrl}`, { headers: { 'cf-connecting-ip': '203.0.113.42' } });
    const r2 = await app.request(`/api/image-proxy?url=${imgUrl}`, { headers: { 'cf-connecting-ip': '203.0.113.42' } });
    const r3 = await app.request(`/api/image-proxy?url=${imgUrl}`, { headers: { 'cf-connecting-ip': '203.0.113.42' } });
    const otherIp = await app.request(`/api/image-proxy?url=${imgUrl}`, { headers: { 'cf-connecting-ip': '203.0.113.99' } });

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(Number(r3.headers.get('retry-after'))).toBeGreaterThanOrEqual(1);
    expect(otherIp.status).toBe(200);
  });
});
