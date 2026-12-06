import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createPersonalNode } from '../src/index.js';

const NODE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'http://127.0.0.1:4411';
const OWNER_KEY = 'tp_live_personal_node_owner_0001';
const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  mkdirSync('/tmp/opencode', { recursive: true });
  const dir = mkdtempSync(`/tmp/opencode/${prefix}`);
  tempDirs.push(dir);
  return dir;
}

function createCookieClient(
  app: { request: (input: string, init?: RequestInit) => Response | Promise<Response> },
  origin = ORIGIN,
) {
  const cookies = new Map<string, string>();
  const cookieHeader = () => [...cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  const absorb = (res: Response) => {
    const list =
      typeof res.headers.getSetCookie === 'function'
        ? res.headers.getSetCookie()
        : res.headers.get('set-cookie')
          ? [res.headers.get('set-cookie')!]
          : [];
    for (const raw of list) {
      const [pair] = raw.split(';');
      const eqIdx = pair.indexOf('=');
      if (eqIdx === -1) continue;
      const name = pair.slice(0, eqIdx).trim();
      const value = pair.slice(eqIdx + 1).trim();
      if (!value || /Max-Age=0/i.test(raw)) cookies.delete(name);
      else cookies.set(name, value);
    }
  };
  return {
    getCookie(name: string) {
      return cookies.get(name);
    },
    async request(path: string, init: RequestInit = {}) {
      const headers = new Headers(init.headers);
      const existing = cookieHeader();
      if (existing && !headers.has('cookie')) headers.set('cookie', existing);
      if (!headers.has('origin') && init.method && !['GET', 'HEAD', 'OPTIONS'].includes(init.method.toUpperCase())) {
        headers.set('origin', origin);
      }
      const res = await app.request(`${origin}${path}`, { ...init, headers });
      absorb(res);
      return res;
    },
  };
}

async function startLoopback(fetchHandler: (req: Request) => Response | Promise<Response>) {
  const server = serve({ fetch: fetchHandler, port: 0, hostname: '127.0.0.1' });
  await new Promise<void>((resolveReady, rejectReady) => {
    server.once('listening', () => resolveReady());
    server.once('error', rejectReady);
  });
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolveClose, rejectClose) => server.close(err => (err ? rejectClose(err) : resolveClose()))),
  };
}

async function postJson(
  requester: (path: string, init?: RequestInit) => Promise<Response>,
  path: string,
  payload: unknown,
  extraHeaders: Record<string, string> = {},
) {
  return requester(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json', ...extraHeaders },
    body: JSON.stringify(payload),
  });
}

afterAll(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('Personal Node — Open-Core Isolation, PGlite Persistence, Protocol & Owner Guard', () => {
  it('enforces open-core isolation: zero imports or dependencies on the proprietary backend package', () => {
    const pkgForbidden = ['@touched', 'server'].join('/');
    const appsForbidden = ['apps', 'server'].join('/');
    const relForbidden = ['..', 'server'].join('/');
    const needles = [pkgForbidden, `${appsForbidden}/`, appsForbidden, relForbidden];

    const pkg = JSON.parse(readFileSync(join(NODE_ROOT, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
      optionalDependencies?: Record<string, string>;
    };
    expect(pkg.dependencies?.['@touched/web']).toBeTruthy();
    for (const section of [pkg.dependencies, pkg.devDependencies, pkg.peerDependencies, pkg.optionalDependencies]) {
      expect(section ?? {}).not.toHaveProperty(pkgForbidden);
    }

    const scanned: string[] = [];
    const skipDirs = new Set(['node_modules', 'dist', '.output', 'public', '.git']);
    const textFileRe = /^(?:Dockerfile|docker-compose\.ya?ml|\.env(?:\.[^.]+)?|.*\.(?:ts|tsx|mts|cts|js|mjs|cjs|json|md|ya?ml))$/i;

    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (skipDirs.has(entry.name)) continue;
        const full = join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
          continue;
        }
        if (!textFileRe.test(entry.name)) continue;
        scanned.push(full);
        const content = readFileSync(full, 'utf8');
        for (const needle of needles) {
          expect(content.includes(needle), `Prohibited reference "${needle}" found in ${full}`).toBe(false);
        }
      }
    };

    walk(NODE_ROOT);
    expect(scanned.length).toBeGreaterThanOrEqual(4);
  });

  it('persists safe/NSFW works (no proxy image), topics, and posts across PGlite reopen and serves open protocols', async () => {
    const pgliteDir = createTempDir('pn-pglite-persist-');
    const safeCover = 'https://cdn.example.test/disco-safe.jpg';
    const nsfwCover = 'https://img1.doubanio.com/view/subject/l/public/wa2-adult.jpg';

    const node1 = await createPersonalNode({
      dataDir: pgliteDir,
      ownerKey: OWNER_KEY,
      handle: 'lin',
      displayName: 'Lin Solo',
      siteTitle: 'Lin Media Node',
    });

    let safeWorkId = '';
    let nsfwWorkId = '';
    try {
      const client1 = createCookieClient(node1.app);
      const unlockRes = await postJson(client1.request, '/unlock', { ownerKey: OWNER_KEY });
      expect(unlockRes.status).toBe(303);
      expect(client1.getCookie('tp_owner')).toBeTruthy();

      const safeRes = await postJson(client1.request, '/works/create', {
        title: '极乐迪斯科', mediaType: 'game', sourceUrl: 'https://store.steampowered.com/app/632470/Disco_Elysium/',
        coverUrl: safeCover, rating: 5, note: '雨停之前重访瑞瓦肖。', isNsfw: false,
      });
      expect(safeRes.status).toBe(200);
      safeWorkId = (await safeRes.json()).work.id;

      const nsfwRes = await postJson(client1.request, '/share', {
        title: 'White Album 2', mediaType: 'game',
        sourceUrl: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=28100',
        coverUrl: nsfwCover, rating: 5, note: '冬日序曲与终章。', visibility: 'public',
      });
      expect(nsfwRes.status).toBe(200);
      nsfwWorkId = (await nsfwRes.json()).work.id;

      const privWorkRes = await postJson(client1.request, '/share', {
        title: 'PRIVATE_NODE_WORK_MUST_NOT_LEAK', mediaType: 'book',
        sourceUrl: 'https://book.douban.com/subject/1007305/',
        rating: 4, note: 'PRIVATE_NODE_REVIEW_MUST_NOT_LEAK', visibility: 'private',
      });
      expect(privWorkRes.status).toBe(200);

      const nsfwHtml1 = await (await client1.request(`/works/${encodeURIComponent(nsfwWorkId)}`)).text();
      expect(nsfwHtml1).toContain(nsfwCover);
      expect(nsfwHtml1).toContain('data-no-proxy="1"');
      expect(nsfwHtml1).not.toContain(`/api/proxy/image?url=${encodeURIComponent(nsfwCover)}`);
      expect(nsfwHtml1).not.toContain(`/api/image-proxy?url=${encodeURIComponent(nsfwCover)}`);
      expect(nsfwHtml1).not.toMatch(/property="og:image"[^>]*wa2-adult\.jpg/);

      expect((await postJson(client1.request, '/@lin/topics', {
        title: '冬夜清单', description: '适合下雪天翻看的作品。', workIds: [safeWorkId],
        [`topicScore_${safeWorkId}`]: '5', [`topicNote_${safeWorkId}`]: '海岸电台与雪夜。',
        returnTo: '/@lin?tab=library',
      })).status).toBe(200);

      expect((await postJson(client1.request, '/write/publish', {
        title: '雪夜重访瑞瓦肖', workId: safeWorkId, workIds: [safeWorkId],
        contentMarkdown: '在雪停之后重新听了一遍原声。',
        visibility: 'public', displayMode: 'full_text', allowComments: true, isNsfw: false,
      }, { 'x-requested-with': 'fetch' })).status).toBe(201);

      expect((await postJson(client1.request, '/write/publish', {
        title: 'PRIVATE_NODE_POST_MUST_NOT_LEAK', contentMarkdown: '仅供站长阅读的草稿。',
        visibility: 'private', displayMode: 'full_text', allowComments: false, isNsfw: false,
      }, { 'x-requested-with': 'fetch' })).status).toBe(201);
    } finally {
      await node1.close();
    }

    expect(readdirSync(pgliteDir).length).toBeGreaterThan(0);

    vi.stubEnv('PGLITE_DATA_DIR', '/tmp/opencode/ignored-env-dir');
    const node2 = await createPersonalNode({
      dataDir: pgliteDir,
      ownerKey: OWNER_KEY,
    });

    try {
      const healthRes = await node2.app.request(`${ORIGIN}/healthz`);
      expect(healthRes.status).toBe(200);
      expect(healthRes.headers.get('cache-control')).toBe('no-store');
      const healthText = await healthRes.text();
      expect(healthText).not.toContain(pgliteDir);
      expect(healthText).not.toContain(OWNER_KEY);
      expect(JSON.parse(healthText)).toEqual({
        ok: true,
        mode: 'personal-node',
        storage: 'pglite',
        cloudLinked: false,
      });

      const homeRes = await node2.app.request(`${ORIGIN}/`);
      expect(homeRes.status).toBe(200);
      const homeHtml = await homeRes.text();
      expect(homeHtml).toContain('Lin Solo');
      expect(homeHtml).toContain('Lin Media Node');
      expect(homeHtml).toContain('极乐迪斯科');

      const libHtml = await (await node2.app.request(`${ORIGIN}/@lin?tab=library`)).text();
      expect(libHtml).toContain('极乐迪斯科');
      expect(libHtml).toContain('White Album 2');
      expect(libHtml).toContain('冬夜清单');
      expect(libHtml).not.toContain('PRIVATE_NODE_WORK_MUST_NOT_LEAK');

      const blogHtml = await (await node2.app.request(`${ORIGIN}/@lin?tab=blog`)).text();
      expect(blogHtml).toContain('雪夜重访瑞瓦肖');
      expect(blogHtml).not.toContain('PRIVATE_NODE_POST_MUST_NOT_LEAK');

      const nsfwHtml2 = await (await node2.app.request(`${ORIGIN}/works/${encodeURIComponent(nsfwWorkId)}`)).text();
      expect(nsfwHtml2).toContain(nsfwCover);
      expect(nsfwHtml2).not.toContain(`/api/proxy/image?url=${encodeURIComponent(nsfwCover)}`);
      expect(nsfwHtml2).not.toContain(`/api/image-proxy?url=${encodeURIComponent(nsfwCover)}`);
      expect((await node2.app.request(`${ORIGIN}/api/proxy/image?url=${encodeURIComponent(nsfwCover)}`)).status).toBe(403);

      // Backup export & idempotent restore onto a clean node
      const exportRes = await node2.app.request(`${ORIGIN}/api/export.json`, { headers: { authorization: `Bearer ${OWNER_KEY}` } });
      expect(exportRes.status).toBe(200);
      const backupPayload = await exportRes.json() as { format: string; works: unknown[]; states: unknown[]; topics: unknown[]; articles: unknown[] };
      expect(backupPayload.format).toBe('touched.page/backup/v1');
      expect(backupPayload.works.length).toBeGreaterThanOrEqual(3);
      const restored = await createPersonalNode({ dataDir: ':memory:', ownerKey: OWNER_KEY, handle: 'lin', displayName: 'Lin Restored' });
      try {
        const imp1 = await restored.app.request(`${ORIGIN}/api/import`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${OWNER_KEY}` },
          body: JSON.stringify(backupPayload),
        });
        expect(imp1.status).toBe(200);
        const imp2 = await restored.app.request(`${ORIGIN}/api/import`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${OWNER_KEY}` },
          body: JSON.stringify(backupPayload),
        });
        expect(imp2.status).toBe(200);
        const restoredProto = await (await restored.app.request(`${ORIGIN}/touched.json`)).text();
        expect(restoredProto).toContain('极乐迪斯科');
        expect(restoredProto).toContain('雪夜重访瑞瓦肖');
      } finally {
        await restored.close();
      }

      for (const path of ['/touched.json', '/@lin/touched.json']) {
        const res = await node2.app.request(`${ORIGIN}${path}`, { headers: { Origin: 'https://reader.example' } });
        expect(res.status).toBe(200);
        expect(res.headers.get('access-control-allow-origin')).toBe('*');
        expect(res.headers.get('access-control-allow-methods')).toContain('GET');
        const raw = await res.text();
        expect(raw).not.toContain(OWNER_KEY);
        expect(raw).not.toContain('PRIVATE_NODE_REVIEW_MUST_NOT_LEAK');
        expect(raw).not.toContain('PRIVATE_NODE_POST_MUST_NOT_LEAK');
        const payload = JSON.parse(raw) as {
          protocol: string;
          profile: { handle: string };
          reviews: Array<{ work: { publicId: string; coverUrl?: string | null }; contentWarning?: string }>;
          posts: Array<{ title: string }>;
        };
        expect(payload.protocol).toBe('touched.page/v1');
        expect(payload.profile.handle).toBe('lin');
        const safeReview = payload.reviews.find(r => r.work.publicId === safeWorkId);
        const nsfwReview = payload.reviews.find(r => r.work.publicId === nsfwWorkId);
        expect(safeReview).toBeTruthy();
        expect(safeReview?.contentWarning).toBeUndefined();
        expect(nsfwReview).toBeTruthy();
        expect(nsfwReview?.contentWarning).toBe('nsfw');
        expect(nsfwReview?.work.coverUrl).toBe(nsfwCover);
        expect(payload.posts.map(p => p.title)).toContain('雪夜重访瑞瓦肖');
        expect(payload.posts.map(p => p.title)).not.toContain('PRIVATE_NODE_POST_MUST_NOT_LEAK');
      }

      const optRes = await node2.app.request(`${ORIGIN}/touched.json`, { method: 'OPTIONS', headers: { Origin: 'https://reader.example' } });
      expect(optRes.status).toBe(204);
      expect(optRes.headers.get('access-control-allow-origin')).toBe('*');

      for (const rssPath of ['/rss.xml', '/@lin/rss.xml']) {
        const rssRes = await node2.app.request(`${ORIGIN}${rssPath}`);
        expect(rssRes.status).toBe(200);
        expect(rssRes.headers.get('content-type')).toContain('application/rss+xml');
        const xml = await rssRes.text();
        expect(xml).toContain('雪夜重访瑞瓦肖');
        expect(xml).toContain('极乐迪斯科');
        expect(xml).not.toContain('PRIVATE_NODE_POST_MUST_NOT_LEAK');
        expect(xml).not.toContain('PRIVATE_NODE_REVIEW_MUST_NOT_LEAK');
      }
    } finally {
      await node2.close();
    }
  }, 45_000);

  it('enforces OWNER_KEY write guard: public reads 200, unauth writes 401, Bearer extension capture 200, and /unlock cookie flow', async () => {
    const node = await createPersonalNode({ dataDir: ':memory:', ownerKey: OWNER_KEY, handle: 'lin', displayName: 'Lin Guard', siteTitle: 'Guard Node' });
    const loopback = await startLoopback(node.app.fetch);
    const capturePayload = {
      url: 'https://store.steampowered.com/app/632470/Disco_Elysium/', namespace: 'steam', externalId: '632470',
      title: '极乐迪斯科', category: 'game', systemList: '5', rating: 5, statusText: '通关', note: '通过扩展抓取并保存。', visibility: 'public',
    };

    try {
      expect((await node.app.request(`${ORIGIN}/`)).status).toBe(200);
      expect((await node.app.request(`${ORIGIN}/touched.json`)).status).toBe(200);
      expect((await node.app.request(`${ORIGIN}/rss.xml`)).status).toBe(200);
      expect((await node.app.request(`${ORIGIN}/healthz`)).status).toBe(200);
      const settingsRedirect = await node.app.request(`${ORIGIN}/settings`);
      expect(settingsRedirect.status).toBe(302);
      expect(settingsRedirect.headers.get('location')).toBe('/unlock?returnTo=%2Fsettings');

      for (const extra of [{}, { authorization: 'Bearer tp_live_wrong_key' }] as Record<string, string>[]) {
        const req = (p: string, b: unknown) => postJson((path, init) => node.app.request(`${ORIGIN}${path}`, init), p, b, extra);
        expect((await req('/api/works/capture', capturePayload)).status).toBe(401);
        expect((await req('/api/works/quick-add', { title: '星际牛仔', mediaType: 'anime' })).status).toBe(401);
        expect((await req('/works/create', { title: 'Unauthorized', mediaType: 'book' })).status).toBe(401);
        expect((await req('/write/publish', { title: 'NoAuth', contentMarkdown: 'body' })).status).toBe(401);
      }

      expect((await fetch(`${loopback.baseUrl}/api/works/capture`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${OWNER_KEY}`, origin: 'chrome-extension://abcdefabcdefabcdefabcdefabcdefab' },
        body: JSON.stringify({
          ...capturePayload,
          source: {
            namespace: 'steam',
            externalId: '632470',
            rawUrl: capturePayload.url,
            canonicalUrl: 'https://store.steampowered.com/app/632470/',
            extractedTitle: '极乐迪斯科',
            extractedCategory: 'game',
            extractionMethod: 'site_rule',
          },
        }),
      })).status).toBe(200);

      expect((await fetch(`${loopback.baseUrl}/api/works/quick-add`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${OWNER_KEY}` },
        body: JSON.stringify({ title: '星际牛仔', mediaType: 'anime', category: 'screen', sourceUrl: 'https://bgm.tv/subject/253', rating: 5, systemList: '5', note: 'See You Space Cowboy.', visibility: 'public' }),
      })).status).toBe(200);

      const spaceRes = await fetch(`${loopback.baseUrl}/api/me/space`, {
        headers: { authorization: `Bearer ${OWNER_KEY}` },
      });
      expect(spaceRes.status).toBe(200);
      const spaceJson = await spaceRes.json() as { version: number; user: { handle: string }; works: unknown[] };
      expect(spaceJson.version).toBe(2);
      expect(spaceJson.user.handle).toBe('lin');
      expect(spaceJson.works.length).toBeGreaterThanOrEqual(2);

      const byUrlRes = await fetch(
        `${loopback.baseUrl}/api/works/by-url?${new URLSearchParams({ url: capturePayload.url, namespace: 'steam', workId: '632470', langs: 'zh' })}`,
        { headers: { authorization: `Bearer ${OWNER_KEY}` } },
      );
      expect(byUrlRes.status).toBe(200);
      const byUrlJson = await byUrlRes.json() as { work?: { primaryTitle?: string } };
      expect(byUrlJson.work).toBeTruthy();

      const protoAfterCapture = await (await fetch(`${loopback.baseUrl}/touched.json`)).json() as { reviews: Array<{ note: string }> };
      expect(protoAfterCapture.reviews.some(r => r.note === '通过扩展抓取并保存。')).toBe(true);

      // 4. /unlock cookie flow (both ownerKey & key fields, wrong key 401, cross-origin 403, lock/logout)
      const unlockPage = await node.app.request(`${ORIGIN}/unlock`);
      expect(unlockPage.status).toBe(200);

      const client = createCookieClient(node.app);
      const wrongRes = await postJson(client.request, '/unlock', { ownerKey: 'tp_live_wrong_key' });
      expect(wrongRes.status).toBe(401);
      expect(client.getCookie('tp_owner')).toBeUndefined();
      expect((await postJson((p, i) => node.app.request(`${ORIGIN}${p}`, i), '/unlock', { ownerKey: OWNER_KEY }, { origin: 'https://evil.example' })).status).toBe(403);

      const okUnlock = await postJson(client.request, '/unlock', { ownerKey: OWNER_KEY, returnTo: '/settings' });
      expect(okUnlock.status).toBe(303);
      expect(okUnlock.headers.get('location')).toBe('/settings');
      expect(client.getCookie('tp_owner')).toBeTruthy();

      expect((await client.request('/unlock')).status).toBe(302);
      expect((await client.request('/settings')).status).toBe(200);
      expect((await client.request('/write')).status).toBe(200);
      expect((await postJson(client.request, '/works/create', { title: 'Unlocked Cookie Work', mediaType: 'book', rating: 4, note: 'Unlocked write' })).status).toBe(200);

      // Valid cookie with cross-site Origin / Sec-Fetch-Site must be rejected 403
      expect((await postJson(client.request, '/works/create', { title: 'CSRF', mediaType: 'book' }, { origin: 'https://evil.example' })).status).toBe(403);
      expect((await postJson(client.request, '/api/works/capture', capturePayload, { 'sec-fetch-site': 'cross-site' })).status).toBe(403);

      // Alias `key` field also unlocks cleanly
      const aliasClient = createCookieClient(node.app);
      const aliasUnlock = await aliasClient.request('/unlock', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ key: OWNER_KEY }).toString(),
      });
      expect(aliasUnlock.status).toBe(303);
      expect(aliasClient.getCookie('tp_owner')).toBeTruthy();

      // Locking node clears cookie and restores 401/302 guard
      const lockRes = await client.request('/unlock/logout', { method: 'POST' });
      expect(lockRes.status).toBe(303);
      expect(client.getCookie('tp_owner')).toBeUndefined();
      expect((await client.request('/settings')).status).toBe(302);
      expect((await postJson(client.request, '/works/create', { title: 'After Lock', mediaType: 'book' })).status).toBe(401);
    } finally {
      await loopback.close();
      await node.close();
    }
  }, 30_000);

  it('without OWNER_KEY allows genuine loopback writes, keeps public origin read-only, and blocks forwarded loopback writes', async () => {
    const keyless = await createPersonalNode({ dataDir: ':memory:', handle: 'lin', displayName: 'Lin Keyless', siteTitle: 'Keyless Node' });
    const loopback = await startLoopback(keyless.app.fetch);
    try {
      expect((await fetch(`${loopback.baseUrl}/settings`)).status).toBe(200);
      expect((await fetch(`${loopback.baseUrl}/works/create`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json', origin: loopback.baseUrl },
        body: JSON.stringify({ title: 'Local Keyless Work', mediaType: 'book', rating: 5, note: 'Loopback write' }),
      })).status).toBe(200);

      expect((await keyless.app.request('https://public.example/')).status).toBe(200);
      expect((await keyless.app.request('https://public.example/settings')).status).toBe(302);
      expect((await postJson((p, i) => keyless.app.request(`https://public.example${p}`, i), '/works/create', { title: 'Public Write', mediaType: 'book' }, { origin: 'https://public.example' })).status).toBe(401);
      expect((await postJson((p, i) => keyless.app.request(`https://public.example${p}`, i), '/api/works/capture', { title: 'Public Capture', url: 'https://example.com/1' })).status).toBe(401);

      for (const fwd of [{ 'x-forwarded-for': '203.0.113.10' }, { forwarded: 'for=203.0.113.10;proto=https' }, { 'x-real-ip': '203.0.113.10' }]) {
        expect((await fetch(`${loopback.baseUrl}/settings`, { headers: fwd, redirect: 'manual' })).status).toBe(302);
        expect((await fetch(`${loopback.baseUrl}/works/create`, {
          method: 'POST', headers: { 'content-type': 'application/json', origin: loopback.baseUrl, ...fwd },
          body: JSON.stringify({ title: 'Proxied Write', mediaType: 'book' }),
        })).status).toBe(401);
        expect((await fetch(`${loopback.baseUrl}/api/works/capture`, {
          method: 'POST', headers: { 'content-type': 'application/json', ...fwd },
          body: JSON.stringify({ title: 'Proxied Capture', url: 'https://example.com/2' }),
        })).status).toBe(401);
      }
    } finally {
      await loopback.close();
      await keyless.close();
    }
  }, 30_000);

  it('enforces displayName visual weight <= 16 (8 CJK / 16 ASCII) while allowing bio edits on legacy long names', async () => {
    const node = await createPersonalNode({ dataDir: ':memory:', handle: 'owner', displayName: 'Owner', ownerKey: OWNER_KEY });
    try {
      expect((await node.repo.updateProfileSettings('owner', { displayName: '一二三四五六七八' })).ok).toBe(true);
      expect((await node.repo.updateProfileSettings('owner', { displayName: '一二三四五六七八九' })).ok).toBe(false);
      expect((await node.repo.updateProfileSettings('owner', { displayName: '1234567890abcdef' })).ok).toBe(true);
      expect((await node.repo.updateProfileSettings('owner', { displayName: '1234567890abcdefg' })).ok).toBe(false);
      await node.db.query(`UPDATE node_config SET display_name = '很长的历史旧昵称保留读取' WHERE id = 'owner'`);
      expect((await node.repo.updateProfileSettings('owner', { bio: 'Legacy bio update ok' })).ok).toBe(true);
    } finally {
      await node.close();
    }
  });
});
