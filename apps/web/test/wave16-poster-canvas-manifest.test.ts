import { describe, expect, it } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildWebAppManifest,
  createWebApp,
  filterPosterRows,
  GLOBAL_STUDY_CSS,
  resolvePosterCoverSource,
  type PosterStudioPayload,
} from '../src/index.js';
import { POSTER_MESSAGES } from '../src/locales/poster.js';
import { renderTiermakerShare } from '../src/client/tiermaker-share.js';
import type { ClientScriptConfig } from '../src/client/index.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave16-poster-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function makeMockCanvasContext() {
  const drawCalls: Array<{ type: string; arg?: unknown }> = [];
  const ctx = {
    textAlign: 'start',
    textBaseline: 'alphabetic',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    font: '',
    filter: 'none',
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
    drawImage(img: unknown) {
      drawCalls.push({ type: 'drawImage', arg: img });
    },
    measureText: (txt: string) => ({ width: txt.length * 11 }),
    fillText(text: string) {
      drawCalls.push({ type: 'fillText', arg: text });
    },
  };
  return { ctx, drawCalls };
}

describe('Wave 16 — Single-Canvas WYSIWYG Poster Pipeline & PWA Manifest Name', () => {
  it('sets manifest.webmanifest name and short_name both to lowercase "touched"', async () => {
    const manifest = buildWebAppManifest();
    expect(manifest.name).toBe('touched');
    expect(manifest.short_name).toBe('touched');

    const { app, cleanup } = createIsolatedApp(null);
    try {
      const res = await app.request('/manifest.webmanifest');
      expect(res.status).toBe(200);
      const json = (await res.json()) as { name: string; short_name: string };
      expect(json.name).toBe('touched');
      expect(json.short_name).toBe('touched');
    } finally {
      cleanup();
    }
  });

  it('keeps POSTER_MESSAGES aligned across all 5 locales with zero emojis or forbidden terms', () => {
    const keys = Object.keys(POSTER_MESSAGES['zh-CN']).sort();
    const emojiRe = /\p{Extended_Pictographic}/u;
    for (const loc of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      expect(Object.keys(POSTER_MESSAGES[loc]).sort()).toEqual(keys);
      for (const val of Object.values(POSTER_MESSAGES[loc])) {
        expect(val, `${loc}`).not.toMatch(emojiRe);
        expect(val, `${loc}`).not.toContain('书房');
        expect(val, `${loc}`).not.toContain('書房');
      }
    }
  });

  it('routes safe external covers directly through /api/proxy/image and strictly never proxies NSFW covers', () => {
    // Safe external -> direct /api/proxy/image (no CORS, same-origin immutable cache)
    expect(
      resolvePosterCoverSource({
        coverUrl: 'https://lain.bgm.tv/pic/cover/l/test.jpg',
        hasArtwork: true,
        isNsfw: false,
        noProxy: false,
      }),
    ).toEqual({
      url: '/api/proxy/image?url=https%3A%2F%2Flain.bgm.tv%2Fpic%2Fcover%2Fl%2Ftest.jpg',
      cors: false,
    });

    // Safe already-proxied -> not double-proxied
    expect(
      resolvePosterCoverSource({
        coverUrl: '/api/proxy/image?url=https%3A%2F%2Fimg1.doubanio.com%2Fa.jpg',
        hasArtwork: true,
        isNsfw: false,
        noProxy: false,
      }),
    ).toEqual({
      url: '/api/proxy/image?url=https%3A%2F%2Fimg1.doubanio.com%2Fa.jpg',
      cors: false,
    });

    // Safe same-origin relative -> direct same-origin (avoids SSRF block)
    expect(
      resolvePosterCoverSource(
        { coverUrl: '/og-default.png', hasArtwork: true, isNsfw: false, noProxy: false },
        'http://127.0.0.1:4199',
      ),
    ).toEqual({ url: '/og-default.png', cors: false });

    // Missing artwork or SVG editorial fallback -> null (native Canvas editorial card)
    expect(
      resolvePosterCoverSource({
        coverUrl: 'data:image/svg+xml;utf8,<svg/>',
        hasArtwork: true,
        isNsfw: false,
        noProxy: false,
      }),
    ).toBeNull();
    expect(
      resolvePosterCoverSource({
        coverUrl: 'https://lain.bgm.tv/pic/cover/l/test.jpg',
        hasArtwork: false,
        isNsfw: false,
        noProxy: false,
      }),
    ).toBeNull();

    // NSFW -> NEVER /api/proxy/image, direct CORS load only
    const nsfwSpec = resolvePosterCoverSource({
      coverUrl: 'https://pics.dmm.co.jp/digital/pcgame/sample.jpg',
      hasArtwork: true,
      isNsfw: true,
      noProxy: true,
    });
    expect(nsfwSpec).toEqual({
      url: 'https://pics.dmm.co.jp/digital/pcgame/sample.jpg',
      cors: true,
    });
    expect(nsfwSpec!.url).not.toContain('/api/proxy/image');

    // NSFW with injected proxy URL -> rejected cleanly
    expect(
      resolvePosterCoverSource({
        coverUrl: '/api/proxy/image?url=https%3A%2F%2Fpics.dmm.co.jp%2Fsample.jpg',
        hasArtwork: true,
        isNsfw: true,
        noProxy: true,
      }),
    ).toBeNull();
  });

  it('filters poster rows across scope, category, private flag, enabled tiers, and blur/exclude/hide/show NSFW modes', () => {
    const payload: Pick<PosterStudioPayload, 'globalLabels' | 'topics' | 'works'> = {
      globalLabels: { '5': '夯', '4': '顶级', '3': '人上人', '2': 'NPC', '1': '拉完了' },
      topics: [{ id: 'tp-1', title: '深夜', tierLabels: { '5': '神作' } }],
      works: [
        { workId: 'w1', cleanTitle: 'Alpha', category: 'game', coverUrl: 'https://a.test/1.jpg', hasArtwork: true, isNsfw: false, noProxy: false, isPrivate: false, globalTier: 5, topics: { 'tp-1': 5 } },
        { workId: 'w2', cleanTitle: 'Beta NSFW', category: 'game', coverUrl: 'https://b.test/2.jpg', hasArtwork: true, isNsfw: true, noProxy: true, isPrivate: false, globalTier: 4, topics: { 'tp-1': 4 } },
        { workId: 'w3', cleanTitle: 'Private Gem', category: 'book', coverUrl: '', hasArtwork: false, isNsfw: false, noProxy: false, isPrivate: true, globalTier: 5, topics: {} },
      ],
    };

    const base = filterPosterRows(payload, {
      scopeTopicId: '',
      category: 'all',
      nsfwMode: 'blur',
      includePrivate: false,
      enabledTiers: [5, 4, 3, 2, 1],
    });
    expect(base.totalVisible).toBe(2);

    const hidden = filterPosterRows(payload, {
      scopeTopicId: '',
      category: 'all',
      nsfwMode: 'hide',
      includePrivate: true,
      enabledTiers: [5, 4],
    });
    expect(hidden.totalVisible).toBe(2);
    expect(hidden.visibleRows.flatMap(r => r.items.map(i => i.workId))).toEqual(['w1', 'w3']);

    const scoped = filterPosterRows(payload, {
      scopeTopicId: 'tp-1',
      category: 'all',
      nsfwMode: 'exclude',
      includePrivate: false,
      enabledTiers: [5, 4],
    });
    expect(scoped.visibleRows).toHaveLength(1);
    expect(scoped.visibleRows[0].label).toBe('神作');
    expect(scoped.visibleRows[0].items.map(i => i.workId)).toEqual(['w1']);
  });

  it('emits single-canvas WYSIWYG markup with zero legacy .np-share-* HTML/CSS, caches loaded safe covers across theme toggles, and never proxies NSFW', async () => {
    expect(GLOBAL_STUDY_CSS).not.toContain('.np-share-modal');
    expect(GLOBAL_STUDY_CSS).not.toContain('.np-share-card');
    expect(GLOBAL_STUDY_CSS).not.toContain('.np-share-item');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-poster-canvas');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-poster-stage[data-poster-theme="light"]');

    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const states = app.store.studyFor('lin').states;
      const safeWork = app.store.state.works[states[0].workId]!;
      safeWork.coverUrl = 'https://lain.bgm.tv/pic/cover/l/safe-test.jpg';
      safeWork.isNsfw = false;
      states[0].rating = 5;
      states[0].systemList = '5';
      states[0].visibility = 'public';

      const nsfwWork = app.store.state.works[states[1].workId]!;
      nsfwWork.coverUrl = 'https://pics.dmm.co.jp/digital/pcgame/nsfw-test.jpg';
      nsfwWork.isNsfw = true;
      states[1].rating = 4;
      states[1].systemList = '4';
      states[1].visibility = 'public';

      const html = await (await app.request('/@lin/poster')).text();
      expect(html).toContain('id="tp-poster-data"');
      expect(html).toContain('data-poster-canvas');
      expect(html).toContain('data-poster-theme-toggle');
      expect(html).not.toContain('id="np-share-modal"');
      expect(html).not.toContain('class="np-share-item"');
      expect(html).not.toContain('/api/proxy/image?url=https%3A%2F%2Fpics.dmm.co.jp%2Fdigital%2Fpcgame%2Fnsfw-test.jpg');

      // Run Canvas renderer directly with mocked Image & 2D context to verify caching & zero-proxy NSFW
      const win = new Window({ url: 'https://touched.page/@lin/poster' });
      try {
        win.document.body.innerHTML = html;
        const canvas = win.document.querySelector('[data-poster-canvas]') as any;
        const { ctx, drawCalls } = makeMockCanvasContext();
        canvas.getContext = () => ctx;

        const loadedRequests: Array<{ src: string; crossOrigin: string | null }> = [];
        class FakeImage {
          naturalWidth = 400;
          naturalHeight = 600;
          width = 400;
          height = 600;
          crossOrigin: string | null = null;
          referrerPolicy = '';
          onload?: () => void;
          onerror?: () => void;
          set src(val: string) {
            loadedRequests.push({ src: val, crossOrigin: this.crossOrigin });
            if (val.includes('pics.dmm.co.jp')) {
              setTimeout(() => this.onerror?.(), 0);
            } else {
              setTimeout(() => this.onload?.(), 0);
            }
          }
        }

        const shareParts = renderTiermakerShare({
          locale: 'zh-CN',
          darkLabel: '深色',
          lightLabel: '浅色',
          countSuffix: '部',
          currentUserHandle: 'lin',
          tierNames: { '5': '夯', '4': '顶级', '3': '人上人', '2': 'NPC', '1': '拉完了' },
          i18nStrings: {
            saved: '已保存',
            saveFailed: '保存失败',
            generatingPoster: '生成中…',
            tasteBoardSuffix: '品味排榜',
            posterExported: '已导出 PNG',
          },
        } as ClientScriptConfig);

        new Function('document', 'window', 'location', 'Image', 'URL', 'escapeClientHtml', shareParts.after)(
          win.document,
          win,
          win.location,
          FakeImage,
          win.URL,
          (s: string) => s,
        );
        await new Promise(resolve => setTimeout(resolve, 30));

        // Safe external cover requested DIRECTLY via /api/proxy/image (same-origin, crossOrigin unset)
        const safeReq = loadedRequests.find(r => r.src.includes('safe-test.jpg'));
        expect(safeReq).toBeTruthy();
        expect(safeReq!.src).toBe('/api/proxy/image?url=https%3A%2F%2Flain.bgm.tv%2Fpic%2Fcover%2Fl%2Fsafe-test.jpg');
        expect(safeReq!.crossOrigin).toBeNull();

        // NSFW cover NEVER requested via /api/proxy/image
        expect(loadedRequests.some(r => r.src.includes('/api/proxy/image') && r.src.includes('nsfw-test.jpg'))).toBe(false);
        const nsfwReq = loadedRequests.find(r => r.src.includes('nsfw-test.jpg'));
        expect(nsfwReq).toBeTruthy();
        expect(nsfwReq!.crossOrigin).toBe('anonymous');

        // Safe cover was drawn onto Canvas via drawImage
        expect(drawCalls.some(c => c.type === 'drawImage')).toBe(true);

        // Toggling poster theme Dark -> Light re-renders from in-memory Map cache with 0 new Image requests!
        const reqCountBeforeToggle = loadedRequests.length;
        const themeBtn = win.document.querySelector('[data-poster-theme-toggle]') as unknown as HappyElement;
        themeBtn.click();
        await new Promise(resolve => setTimeout(resolve, 10));
        expect(loadedRequests.length).toBe(reqCountBeforeToggle);
        expect(canvas.getAttribute('data-poster-rendered-theme')).toBe('light');
        expect(win.document.querySelector('[data-poster-stage]')?.getAttribute('data-poster-theme')).toBe('light');
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });
});
