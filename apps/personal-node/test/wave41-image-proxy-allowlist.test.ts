import { EventEmitter } from 'node:events';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { fetchPinnedHttpsNode, fetchPublic, publicDnsResolver, strictHttpsTransport } from '@touched/web';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPersonalNode } from '../src/index.js';

const ORIGIN = 'http://127.0.0.1:4411';
const OWNER_KEY = 'tp_live_wave41_node_owner_0001';
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(`/tmp/opencode/${prefix}`);
  tempDirs.push(dir);
  return dir;
}

describe('Wave 41 — Personal Node Image Proxy Allowlist, NSFW, Redirect & SSRF Guards', () => {
  let dnsLookupSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    dnsLookupSpy = vi.spyOn(publicDnsResolver, 'lookup').mockResolvedValue([{ address: '93.184.216.34', family: 4 }]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    while (tempDirs.length > 0) {
      rmSync(tempDirs.pop()!, { recursive: true, force: true });
    }
  });

  it('enforces verified host allowlist, DB non-NSFW exact match, NSFW precedence, SSRF, and redirect hop guards on /api/proxy/image and /api/image-proxy', async () => {
    const cacheDir = makeTempDir('w41-node-cache-');
    vi.stubEnv('TOUCHED_IMAGE_CACHE_DIR', cacheDir);

    const globalFetchSpy = vi.fn(async () => {
      throw new Error('globalThis.fetch must not be used by strict image proxy');
    });
    vi.stubGlobal('fetch', globalFetchSpy);

    const fetchedUrls: string[] = [];
    vi.spyOn(strictHttpsTransport, 'request').mockImplementation(async (parsed, init) => {
      const u = parsed.href;
      fetchedUrls.push(u);
      expect(init.pinnedAddress).toEqual({ address: '93.184.216.34', family: 4 });
      if (u === 'https://lain.bgm.tv/pic/cover/l/redir-bad.png') {
        return new Response(null, { status: 302, headers: { location: 'https://evil.example/redirected.png' } });
      }
      if (u === 'https://coverartarchive.org/release/9/front') {
        return new Response(null, { status: 307, headers: { location: 'https://ia8001.us.archive.org/9/safe.jpg' } });
      }
      return new Response(PNG_BYTES, { status: 200, headers: { 'Content-Type': 'image/png' } });
    });

    const node = await createPersonalNode({
      dataDir: ':memory:',
      ownerKey: OWNER_KEY,
      handle: 'lin',
      displayName: 'Lin Node',
    });

    try {
      const idxCheck = await node.db.query<{ indexname: string }>(
        `SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexname IN ('idx_works_cover_url', 'idx_works_backdrop_url', 'idx_work_states_custom_cover_url', 'idx_work_states_custom_backdrop_url')`,
      );
      expect(idxCheck.rows).toHaveLength(4);

      const safeCover = 'https://my-cdn.example/node-cover.png';
      const safeBackdrop = 'https://my-cdn.example/node-backdrop.png';
      const safeCustomCover = 'https://my-cdn.example/node-custom-cover.png';
      const safeCustomBackdrop = 'https://my-cdn.example/node-custom-backdrop.png';
      const ownerAvatar = 'https://avatars.example/me.png';
      const nsfwVerifiedCover = 'https://t.vndb.org/cv/nsfw-secret.jpg';
      const nsfwAdultCover = 'https://img.dlsite.jp/modpub/nsfw.jpg';
      const nsfwDmmCover = 'https://pics.dmm.co.jp/mono/nsfw.jpg';
      const nsfwCustomCover = 'https://my-cdn.example/node-custom-nsfw.png';
      const nsfwCustomVerified = 'https://lain.bgm.tv/pic/cover/l/node-custom-nsfw.png';

      await node.db.query(
        `UPDATE node_config SET avatar_url = $1 WHERE id = 'owner'`,
        [ownerAvatar],
      );
      await node.db.query(
        `INSERT INTO works (id, public_id, primary_title, category, cover_url, backdrop_url, is_nsfw, created_at, updated_at)
         VALUES
           ('w-safe', 'w41nsafe', 'Safe Node Work', 'game', $1, $2, false, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z'),
           ('w-nsfw', 'w41nnsfw', 'NSFW Node Work', 'game', $3, $4, true, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')`,
        [safeCover, safeBackdrop, nsfwVerifiedCover, nsfwAdultCover],
      );
      await node.db.query(
        `INSERT INTO work_states (id, work_id, system_list, rating, custom_cover_url, custom_backdrop_url, custom_nsfw, updated_at)
         VALUES
           ('ws-safe', 'w-safe', '5', 5, $1, $2, false, '2026-01-01T00:00:00Z'),
           ('ws-nsfw-custom', 'w-nsfw', '4', 4, $3, $4, true, '2026-01-01T00:00:00Z')`,
        [safeCustomCover, safeCustomBackdrop, nsfwCustomCover, nsfwCustomVerified],
      );

      // 1. Blocked URLs must return 403 with 0 outbound fetches and 0 disk cache files
      const blocked = [
        'https://evil.example/foo.png',
        'http://127.0.0.1/x.png',
        'https://127.0.0.1/x.png',
        'https://localhost/x.png',
        'https://169.254.169.254/latest',
        'https://[::1]/x.png',
        nsfwDmmCover,
        nsfwAdultCover,
        nsfwVerifiedCover,
        `${nsfwVerifiedCover}#fragment-bypass`,
        nsfwCustomCover,
        nsfwCustomVerified,
      ];
      for (const target of blocked) {
        for (const path of ['/api/proxy/image', '/api/image-proxy']) {
          const res = await node.app.request(`${ORIGIN}${path}?url=${encodeURIComponent(target)}`);
          expect(res.status, `Expected 403 for ${path} -> ${target}`).toBe(403);
          expect(await res.json()).toEqual({ error: 'image_host_not_allowed' });
        }
      }
      expect(fetchedUrls).toHaveLength(0);
      expect(globalFetchSpy).not.toHaveBeenCalled();
      expect(dnsLookupSpy).not.toHaveBeenCalled();
      expect(readdirSync(cacheDir)).toHaveLength(0);

      // Malicious redirect hop -> 403, redirect target not fetched or cached
      const badRedir = await node.app.request(`${ORIGIN}/api/proxy/image?url=${encodeURIComponent('https://lain.bgm.tv/pic/cover/l/redir-bad.png')}`);
      expect(badRedir.status).toBe(403);
      expect(fetchedUrls).not.toContain('https://evil.example/redirected.png');
      expect(readdirSync(cacheDir)).toHaveLength(0);

      // DNS rebinding -> 403, 0 fetches, 0 cache files
      dnsLookupSpy.mockResolvedValueOnce([{ address: '127.0.0.1', family: 4 }]);
      const rebind = await node.app.request(`${ORIGIN}/api/image-proxy?url=${encodeURIComponent('https://lain.bgm.tv/pic/cover/l/rebind.png')}`);
      expect(rebind.status).toBe(403);
      expect(fetchedUrls).not.toContain('https://lain.bgm.tv/pic/cover/l/rebind.png');
      expect(readdirSync(cacheDir)).toHaveLength(0);

      // 2. Allowed URLs: verified host, verified redirect chain, non-NSFW DB covers/backdrops/custom/avatar -> 200
      const allowed = [
        'https://lain.bgm.tv/pic/cover/l/ok.png',
        'https://coverartarchive.org/release/9/front',
        safeCover,
        safeBackdrop,
        safeCustomCover,
        safeCustomBackdrop,
        ownerAvatar,
      ];
      for (const target of allowed) {
        for (const path of ['/api/proxy/image', '/api/image-proxy']) {
          const res = await node.app.request(`${ORIGIN}${path}?url=${encodeURIComponent(target)}`);
          expect(res.status, `Expected 200 for ${path} -> ${target}`).toBe(200);
        }
      }
      expect(globalFetchSpy).not.toHaveBeenCalled();
      expect(readdirSync(cacheDir).length).toBeGreaterThan(0);

      // 3. Turn cached redirect target NSFW -> cache hit is immediately denied (403)
      await node.db.query(
        `INSERT INTO works (id, public_id, primary_title, category, cover_url, is_nsfw, created_at, updated_at)
         VALUES ('w-redir-nsfw', 'w41rdnsfw', 'Redir Turned NSFW', 'audio', 'https://ia8001.us.archive.org/9/safe.jpg', true, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')`,
      );
      const afterNsfw = await node.app.request(`${ORIGIN}/api/proxy/image?url=${encodeURIComponent('https://coverartarchive.org/release/9/front')}`);
      expect(afterNsfw.status).toBe(403);
      expect(await afterNsfw.json()).toEqual({ error: 'image_host_not_allowed' });

      // Mid-flight NSFW update during upstream fetch -> 403 and no new cache write
      const raceUrl = 'https://t.vndb.org/cv/node-midflight-race.jpg';
      await node.db.query(
        `INSERT INTO works (id, public_id, primary_title, category, cover_url, is_nsfw, created_at, updated_at)
         VALUES ('w-node-race', 'w41nrace', 'Node Race', 'game', $1, false, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')`,
        [raceUrl],
      );
      const cacheCountBeforeRace = readdirSync(cacheDir).length;
      vi.spyOn(strictHttpsTransport, 'request').mockImplementationOnce(async () => {
        await node.db.query(`UPDATE works SET is_nsfw = true WHERE id = 'w-node-race'`);
        return new Response(PNG_BYTES, { status: 200, headers: { 'Content-Type': 'image/png' } });
      });
      const raceRes = await node.app.request(`${ORIGIN}/api/proxy/image?url=${encodeURIComponent(raceUrl)}`);
      expect(raceRes.status).toBe(403);
      expect(await raceRes.json()).toEqual({ error: 'image_host_not_allowed' });
      expect(readdirSync(cacheDir).length).toBe(cacheCountBeforeRace);

      // 4. Verify node:https pinned options (agent=false, SNI servername, rejectUnauthorized=true, single DNS lookup)
      dnsLookupSpy.mockClear();
      dnsLookupSpy.mockResolvedValueOnce([{ address: '93.184.216.34', family: 4 }]);
      let reqOpts: Record<string, unknown> | undefined;
      const pinnedRes = await fetchPublic('https://lain.bgm.tv/pic/cover/l/node-pin.png', {
        pinDns: true,
        pinnedTransport: async (parsed, init) =>
          fetchPinnedHttpsNode(parsed, init.headers, init.signal, init.lookup, ((opts: any, cb: any) => {
            reqOpts = opts;
            const req = new EventEmitter() as any;
            req.end = () => {
              const msg = new EventEmitter() as any;
              msg.statusCode = 200;
              msg.headers = { 'content-type': 'image/png' };
              msg.resume = () => {};
              cb(msg);
              msg.emit('data', Buffer.from(PNG_BYTES));
              msg.emit('end');
            };
            req.destroy = () => {};
            return req;
          }) as any),
      });
      expect(pinnedRes.status).toBe(200);
      expect(dnsLookupSpy).toHaveBeenCalledTimes(1);
      expect(reqOpts).toMatchObject({
        protocol: 'https:',
        hostname: 'lain.bgm.tv',
        servername: 'lain.bgm.tv',
        rejectUnauthorized: true,
        agent: false,
      });
    } finally {
      await node.close();
    }
  });
});
