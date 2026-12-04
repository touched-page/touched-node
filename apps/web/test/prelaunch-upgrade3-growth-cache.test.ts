import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import {
  createWebApp,
  DiskImageCache,
  extractClientIp,
  formatDiscourseMarkdown,
  buildPosterWatermarkSignature,
  SlidingWindowRateLimiter,
  proxyImageUrl,
} from '../src/index.js';
import { renderDiscourseCopyClickHandler } from '../src/client/discourse-copy.js';
import { renderTiermakerShare } from '../src/client/tiermaker-share.js';
import type { ClientScriptConfig } from '../src/client/index.js';

vi.mock('node:dns/promises', () => {
  const lookup = async () => [{ address: '93.184.216.34', family: 4 }];
  return { default: { lookup }, lookup };
});

const tempDirs: string[] = [];
function makeTempCacheDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'touched-img-cache-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('Deliverable 1: Discourse Markdown export & Poster PNG watermark', () => {
  it('formats Discourse Markdown cleanly and strictly excludes private & archived works', () => {
    const md = formatDiscourseMarkdown({
      heading: '适合雨天的作品',
      handle: '@lin',
      origin: 'https://touched.page/',
      tierLabels: { '5': '此生难忘', '4': '强力推荐', '3': '推荐', ready: '收藏' },
      items: [
        {
          workId: 'k7m4p9x2',
          title: '极乐迪斯科 (Disco Elysium)',
          rating: 5,
          summaryNote: '失忆侦探在雨中找回自我的旅程。\n第二行会被折叠。',
          visibility: 'public',
        },
        {
          workId: 'priv1234',
          title: '私密作品',
          rating: 5,
          summaryNote: '绝对不能泄露',
          visibility: 'private',
        },
        {
          workId: 'arch5678',
          title: '归档作品',
          systemList: 'archive',
          rating: 5,
          summaryNote: '已静默归档',
          visibility: 'public',
        },
        {
          workId: 'm3n8q2v4',
          title: '葬送的芙莉莲 [TV]',
          topicScore: 4,
          contextNote: '安静而绵长的旅途',
          visibility: 'public',
        },
      ],
    });

    expect(md).toContain('### 适合雨天的作品');
    expect(md).toContain('- **[此生难忘]** [《极乐迪斯科》](https://touched.page/works/k7m4p9x2) — 失忆侦探在雨中找回自我的旅程。 第二行会被折叠。');
    expect(md).toContain('- **[强力推荐]** [《葬送的芙莉莲 「TV」》](https://touched.page/works/m3n8q2v4) — 安静而绵长的旅途');
    expect(md).toContain('整理自 [touched.page/@lin](https://touched.page/@lin)');
    expect(md).not.toContain('priv1234');
    expect(md).not.toContain('私密作品');
    expect(md).not.toContain('绝对不能泄露');
    expect(md).not.toContain('arch5678');
    expect(md).not.toContain('归档作品');
  });

  it('strips private & archived works from SSR data-discourse-export and copies Markdown on click', async () => {
    vi.stubEnv('WEB_ORIGIN', 'https://touched.page/');
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const study = app.store.studyFor('lin');
    study.states[0].visibility = 'private';
    const privateId = study.states[0].workId;
    study.states[1].systemList = 'archive';
    const archiveId = study.states[1].workId;

    const libRes = await app.request('/@lin?tab=library');
    expect(libRes.status).toBe(200);
    const libHtml = await libRes.text();
    const posterRes = await app.request('/@lin/poster');
    expect(posterRes.status).toBe(200);
    const posterHtml = await posterRes.text();

    for (const html of [libHtml, posterHtml]) {
      const win = new Window({ url: 'https://touched.page/@lin?tab=library' });
      try {
        win.document.body.innerHTML = html;
        const exportEl = win.document.querySelector('[data-discourse-export]');
        expect(exportEl).toBeTruthy();
        const payload = JSON.parse(exportEl!.getAttribute('data-discourse-export') || '{}');
        const exportedIds = (payload.items || []).map((i: { workId: string }) => i.workId);
        expect(exportedIds.length).toBeGreaterThan(0);
        expect(exportedIds).not.toContain(privateId);
        expect(exportedIds).not.toContain(archiveId);
        const btn = win.document.querySelector('[data-copy-discourse-md]:not([data-copy-md-menu-item])');
        expect(btn).toBeTruthy();
        expect(btn!.classList.contains('tp-icon-btn')).toBe(true);
        expect(win.document.querySelector('.pn-sidebar [data-copy-discourse-md]')).toBeNull();
      } finally {
        await win.happyDOM.close();
      }
    }

    const win = new Window({ url: 'https://touched.page/@lin?tab=library' });
    try {
      win.document.body.innerHTML = libHtml;
      let copied = '';
      const navMock = { clipboard: { writeText: async (text: string) => { copied = text; } } };
      const clickCode = renderDiscourseCopyClickHandler({
        i18nStrings: { copiedDiscourseMd: '已复制 Markdown', copyFailed: '复制失败', tasteBoardSuffix: '品味排榜' },
      } as ClientScriptConfig);
      const runClick = new Function(
        'document', 'location', 'navigator', 'escapeClientHtml',
        `return (e) => { ${clickCode} };`,
      )(win.document, win.location, navMock, (s: string) => s);
      const tmBtn = win.document.querySelector('[data-copy-discourse-md="tiermaker"]')!;
      expect(tmBtn).toBeTruthy();
      runClick({ target: tmBtn, preventDefault() {}, stopPropagation() {} });
      await new Promise(resolve => setTimeout(resolve, 10));
      expect(copied).toContain('https://touched.page/works/');
      expect(copied).toContain('整理自 [touched.page/@lin](https://touched.page/@lin)');
      expect(copied).not.toContain(privateId);
      expect(copied).not.toContain(archiveId);
      expect(tmBtn.classList.contains('is-copied')).toBe(true);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('draws bottom-right touched.page/@handle PNG watermark cleanly in dark and light canvas themes', async () => {
    expect(buildPosterWatermarkSignature('@lin')).toBe('touched.page/@lin');
    expect(buildPosterWatermarkSignature('')).toBe('touched.page');

    const shareParts = renderTiermakerShare({
      locale: 'zh-CN',
      darkLabel: 'Dark',
      lightLabel: 'Light',
      countSuffix: '部',
      currentUserHandle: 'lin',
      tierNames: { '5': '此生难忘', '4': '强力推荐', '3': '推荐', '2': '打发时间', '1': '不推荐', ready: '收藏' },
      i18nStrings: {
        saved: '已保存',
        saveFailed: '保存失败',
        generatingPoster: '生成中…',
        tasteBoardSuffix: ' · 品味排榜',
        posterExported: '已导出 PNG',
      },
    } as ClientScriptConfig);

    for (const theme of ['dark', 'light'] as const) {
      const win = new Window({ url: 'https://touched.page/@lin/poster' });
      try {
        win.document.documentElement.setAttribute('data-theme', theme);
        const posterPayload = {
          handle: 'lin',
          ownerName: '林',
          defaultSuffix: '品味排榜',
          defaultTitle: '林 · 品味排榜',
          initialScope: '',
          initialCategory: 'all',
          initialTiers: [5, 4, 3, 2, 1],
          initialNsfwMode: 'blur',
          globalLabels: { '5': '此生难忘', '4': '强力推荐', '3': '推荐', '2': '打发时间', '1': '不推荐' },
          topics: [],
          works: [
            {
              workId: 'disco-elysium',
              cleanTitle: '极乐迪斯科',
              category: 'game',
              coverUrl: '',
              hasArtwork: false,
              isNsfw: false,
              noProxy: false,
              isPrivate: false,
              globalTier: 5,
              topics: {},
            },
          ],
          rankedCountTplPlural: '{count} 部已评价作品',
          rankedCountTplSingular: '{count} 部已评价作品',
          emptyLabel: '暂无符合条件的已评价作品',
          loadingLabel: '正在加载封面…',
          watermark: 'touched.page/@lin',
        };
        win.document.body.innerHTML = `
          <div data-poster-studio data-poster-handle="lin" data-poster-nsfw-active="blur">
            <script type="application/json" id="tp-poster-data">${JSON.stringify(posterPayload)}</script>
            <input data-poster-title-input value="林 · 品味排榜" />
            <button type="button" data-download-share-png><span data-download-label>下载 PNG</span></button>
            <section data-poster-stage>
              <canvas data-poster-canvas width="2160" height="800"></canvas>
            </section>
          </div>`;
        const fillTextCalls: Array<{ text: string; x: number; y: number; align: string; fillStyle: string }> = [];
        const mockCtx = {
          textAlign: 'start',
          textBaseline: 'alphabetic',
          fillStyle: '',
          strokeStyle: '',
          lineWidth: 1,
          font: '',
          shadowColor: '',
          shadowBlur: 0,
          shadowOffsetY: 0,
          setTransform() {},
          createLinearGradient: () => ({ addColorStop() {} }),
          createRadialGradient: () => ({ addColorStop() {} }),
          fillRect() {},
          strokeRect() {},
          beginPath() {},
          moveTo() {},
          lineTo() {},
          arc() {},
          quadraticCurveTo() {},
          closePath() {},
          stroke() {},
          roundRect() {},
          fill() {},
          save() {},
          clip() {},
          restore() {},
          drawImage() {},
          measureText: (txt: string) => ({ width: txt.length * 14 }),
          fillText(text: string, x: number, y: number) {
            fillTextCalls.push({ text, x, y, align: this.textAlign, fillStyle: String(this.fillStyle) });
          },
        };
        const canvasEl = win.document.querySelector('[data-poster-canvas]') as any;
        canvasEl.getContext = () => mockCtx;
        let toBlobCalled = false;
        canvasEl.toBlob = (cb: (b: Blob | null) => void, type?: string) => {
          toBlobCalled = type === 'image/png';
          cb(new win.Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' }));
        };
        canvasEl.toDataURL = () => 'data:image/png;base64,AAAA';
        let downloadedHref = '';
        let downloadedName = '';
        const origCreate = win.document.createElement.bind(win.document);
        win.document.createElement = ((tag: string) => {
          const el = origCreate(tag) as any;
          if (tag === 'a') {
            el.click = () => {
              downloadedHref = el.href;
              downloadedName = el.download;
            };
          }
          return el;
        }) as typeof win.document.createElement;
        const mockUrl = Object.assign(win.URL, {
          createObjectURL: () => 'blob:https://touched.page/poster-test',
          revokeObjectURL: () => {},
        });

        new Function('document', 'window', 'location', 'Image', 'URL', 'escapeClientHtml', shareParts.after)(
          win.document,
          win,
          win.location,
          class MockImg {
            set src(_: string) { setTimeout(() => (this as any).onerror?.(), 0); }
          },
          mockUrl,
          (s: string) => s,
        );
        expect(canvasEl.width).toBe(2160);
        const btn = win.document.querySelector('[data-download-share-png]') as any;
        btn.click();
        await new Promise(resolve => setTimeout(resolve, 40));

        expect(toBlobCalled).toBe(true);
        expect(downloadedHref).toBe('blob:https://touched.page/poster-test');
        expect(downloadedName).toBe(`touched-page-lin-${theme}.png`);
        const bottomRightWatermark = fillTextCalls.find(c => c.text === 'touched.page/@lin' && c.align === 'right');
        expect(bottomRightWatermark).toBeTruthy();
        expect(bottomRightWatermark!.x).toBe(1020);
        expect(bottomRightWatermark!.y).toBeGreaterThan(600);
        expect(bottomRightWatermark!.fillStyle).toBe(theme === 'light' ? 'rgba(71, 85, 105, 0.78)' : 'rgba(161, 161, 170, 0.78)');
      } finally {
        await win.happyDOM.close();
      }
    }
  });
});

describe('Deliverable 1: OpenGraph / Discourse Onebox absolute metadata', () => {
  function extractMeta(html: string) {
    const win = new Window();
    win.document.documentElement.innerHTML = html;
    const get = (prop: string) =>
      win.document.querySelector(`meta[property="${prop}"], meta[name="${prop}"]`)?.getAttribute('content') || '';
    const canonical = win.document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
    const res = {
      siteName: get('og:site_name'),
      type: get('og:type'),
      title: get('og:title'),
      description: get('og:description'),
      image: get('og:image'),
      url: get('og:url'),
      twitterCard: get('twitter:card'),
      canonical,
    };
    void win.happyDOM.close();
    return res;
  }

  it('resolves WEB_ORIGIN and X-Forwarded-Proto + Host cleanly across /, /works/:id, /articles/:id, /@:handle', async () => {
    const app = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    app.store.state.works['invisible-cities'].coverUrl = 'https://img1.doubanio.com/view/subject/l/public/s1074291.jpg';
    // Add a titleless note to verify titleless og:title excerpt
    const titlelessNote = {
      id: 'note-og-1',
      workId: 'disco-elysium',
      workTitle: '极乐迪斯科',
      userHandle: 'lin',
      userName: '林深',
      title: '',
      summary: '',
      contentMarkdown: '雨夜走进马丁内斯酒馆的那一刻，背景萨克斯响起来整个人愣住了。',
      publishedAt: '2026-11-20',
      language: 'zh',
      displayMode: 'full_text' as const,
      visibility: 'public' as const,
      allowComments: true,
      comments: [],
    };
    app.store.studyFor('lin').articles.unshift(titlelessNote);
    // Mark one Tier-5 work private to confirm profile OG never leaks private titles
    const linStates = app.store.studyFor('lin').states;
    const privateState = linStates.find(s => s.rating === 5 && s.workId !== 'disco-elysium')!;
    privateState.visibility = 'private';
    const privateTitle = app.store.state.works[privateState.workId].primaryTitle.replace(/\s*\([^)]*\)\s*$/, '');

    // 1. WEB_ORIGIN with trailing slash overrides 127.0.0.1:4200
    vi.stubEnv('WEB_ORIGIN', 'https://touched.page/');
    const workHtml = await (await app.request('http://127.0.0.1:4200/works/invisible-cities')).text();
    const workOg = extractMeta(workHtml);
    expect(workOg.siteName).toBe('touched.page');
    expect(workOg.title).toContain('《看不见的城市');
    expect(workOg.title).toMatch(/· touched\.page$/);
    expect(workOg.url).toBe('https://touched.page/works/invisible-cities');
    expect(workOg.canonical).toBe('https://touched.page/works/invisible-cities');
    expect(workOg.image).toBe('https://touched.page' + proxyImageUrl('https://img1.doubanio.com/view/subject/l/public/s1074291.jpg'));
    expect(workOg.url).not.toContain('127.0.0.1');
    expect(workOg.twitterCard).toBe('summary_large_image');

    // 2. X-Forwarded-Proto + Host fallback when WEB_ORIGIN is unset
    vi.stubEnv('WEB_ORIGIN', '');
    const titledArtHtml = await (
      await app.request('http://127.0.0.1:4200/articles/art-cities-1', {
        headers: { host: 'community.example.org', 'x-forwarded-proto': 'https' },
      })
    ).text();
    const titledOg = extractMeta(titledArtHtml);
    expect(titledOg.type).toBe('article');
    expect(titledOg.url).toBe('https://community.example.org/articles/art-cities-1');
    expect(titledOg.canonical).toBe('https://community.example.org/articles/art-cities-1');
    expect(titledOg.title).toMatch(/· touched\.page$/);
    expect(titledOg.image.startsWith('https://community.example.org/')).toBe(true);

    // 3. Titleless note uses deriveNoteExcerpt(48) + · touched.page
    const noteHtml = await (
      await app.request('http://127.0.0.1:4200/articles/note-og-1', {
        headers: { host: 'touched.page', 'x-forwarded-proto': 'https' },
      })
    ).text();
    const noteOg = extractMeta(noteHtml);
    expect(noteOg.type).toBe('article');
    expect(noteOg.title).toContain('雨夜走进马丁内斯酒馆');
    expect(noteOg.title).toMatch(/· touched\.page$/);
    expect(noteOg.url).toBe('https://touched.page/articles/note-og-1');

    // 4. Profile /@lin emits bio + public Tier-5 titles, excluding private works
    const profileHtml = await (
      await app.request('http://127.0.0.1:4200/@lin', {
        headers: { host: 'touched.page', 'x-forwarded-proto': 'https' },
      })
    ).text();
    const profileOg = extractMeta(profileHtml);
    expect(profileOg.type).toBe('profile');
    expect(profileOg.title).toContain('(@lin) · touched.page');
    expect(profileOg.url).toBe('https://touched.page/@lin');
    expect(profileOg.description).not.toContain(privateTitle);
    expect(/^https?:\/\//.test(profileOg.image)).toBe(true);

    // 5. Discover / emits brand metadata + top cover, and /og-default.png returns valid PNG
    const discoverHtml = await (
      await app.request('http://127.0.0.1:4200/', {
        headers: { host: 'touched.page', 'x-forwarded-proto': 'https' },
      })
    ).text();
    const discoverOg = extractMeta(discoverHtml);
    expect(discoverOg.type).toBe('website');
    expect(discoverOg.url).toBe('https://touched.page/');
    expect(discoverOg.canonical).toBe('https://touched.page/');
    expect(/^https?:\/\//.test(discoverOg.image)).toBe(true);

    const pngRes = await app.request('/og-default.png');
    expect(pngRes.status).toBe(200);
    expect(pngRes.headers.get('content-type')).toBe('image/png');
    const pngBytes = new Uint8Array(await pngRes.arrayBuffer());
    expect(Array.from(pngBytes.slice(0, 8))).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  });
});

describe('Deliverable 2: /api/image-proxy disk cache & Cloudflare-aware rate limiting', () => {
  it('caches upstream image on disk (fetches upstream once), serves 304 Not Modified on ETag, and preserves SSRF guards', async () => {
    const cacheDir = makeTempCacheDir();
    const sampleBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4, 5]);
    const fetcher = vi.fn(async () => new Response(sampleBytes, { status: 200, headers: { 'Content-Type': 'image/png' } }));
    vi.stubGlobal('fetch', fetcher);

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
    expect(ssrf.status).toBe(502);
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
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'Content-Type': 'image/png' } })),
    );
    const app = createWebApp({
      defaultUserHandle: null,
      imageCache: { dir: cacheDir },
      rateLimits: { imageProxy: { limit: 2, windowMs: 60_000 } },
    });
    const imgUrl = encodeURIComponent('https://example.com/rl.png');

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
