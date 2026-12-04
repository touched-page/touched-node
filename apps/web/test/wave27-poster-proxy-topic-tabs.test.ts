import { describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import { Window, type HTMLElement as HappyElement, type HTMLInputElement as HappyInput } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { isVerifiedImageHostUrl as sharedIsVerifiedImageHostUrl } from '@touched/shared';
import {
  createImageProxyHandler,
  createWebApp,
  GLOBAL_STUDY_CSS,
  isVerifiedImageHostUrl,
  resolvePosterColumns,
  sniffImageContentType,
} from '../src/index.js';
import { renderTiermakerShare } from '../src/client/tiermaker-share.js';
import { renderLibraryWorkbench } from '../src/client/library-workbench.js';
import { renderCommentsWriter } from '../src/client/comments-writer.js';
import { renderDiscoverySocialScript } from '../src/client/discovery-social.js';
import { renderAjaxActionScript } from '../src/client/ajax-action.js';
import type { ClientScriptConfig } from '../src/client/index.js';

const NOVELPIA_COVER_URL =
  'https://images.novelpia.com/imagebox/cover/4ab6a725833370d1f5d3df97a7a7ef95_250972_ori.file';
const YUEWEN_COVER_URL = 'https://bookcover.yuewen.com/qdbimg/349573/1009346679/600';

const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const WEBP_BYTES = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
const GIF_BYTES = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00]);
const AVIF_BYTES = new Uint8Array([
  0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70,
  0x61, 0x76, 0x69, 0x66, 0x00, 0x00, 0x00, 0x00,
]);
const AVIF_COMPAT_BYTES = new Uint8Array([
  0x00, 0x00, 0x00, 0x1c, 0x66, 0x74, 0x79, 0x70,
  0x6d, 0x69, 0x66, 0x31, 0x00, 0x00, 0x00, 0x00,
  0x6d, 0x69, 0x61, 0x66, 0x61, 0x76, 0x69, 0x66,
]);

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave27-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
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

describe('Wave 27 — Verified Image Hosts & Magic-Byte Sniffing Image Proxy', () => {
  it('allowlists Novelpia (.file) and Yuewen covers in the shared single source of truth', () => {
    expect(sharedIsVerifiedImageHostUrl(NOVELPIA_COVER_URL)).toBe(true);
    expect(isVerifiedImageHostUrl(NOVELPIA_COVER_URL)).toBe(true);
    expect(isVerifiedImageHostUrl('https://image.novelpia.com/imagebox/cover/abc_ori.file')).toBe(true);
    expect(isVerifiedImageHostUrl(YUEWEN_COVER_URL)).toBe(true);
    expect(isVerifiedImageHostUrl('https://images.novelpia.com.evil.test/cover.file')).toBe(false);
    expect(isVerifiedImageHostUrl('http://images.novelpia.com/cover.file')).toBe(false);
  });

  it('sniffs JPEG/PNG/WebP/GIF/AVIF magic bytes and strictly rejects HTML/JSON/SVG', () => {
    expect(sniffImageContentType(JPEG_BYTES)).toBe('image/jpeg');
    expect(sniffImageContentType(PNG_BYTES)).toBe('image/png');
    expect(sniffImageContentType(WEBP_BYTES)).toBe('image/webp');
    expect(sniffImageContentType(GIF_BYTES)).toBe('image/gif');
    expect(sniffImageContentType(AVIF_BYTES)).toBe('image/avif');
    expect(sniffImageContentType(AVIF_COMPAT_BYTES)).toBe('image/avif');

    const enc = new TextEncoder();
    expect(sniffImageContentType(enc.encode('<!DOCTYPE html><html><body>nope</body></html>'))).toBeNull();
    expect(sniffImageContentType(enc.encode('{"error":"not image"}'))).toBeNull();
    expect(sniffImageContentType(enc.encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).toBeNull();
    expect(sniffImageContentType(new Uint8Array([]))).toBeNull();
  });

  it('serves Novelpia .file application/octet-stream JPEG/PNG/WebP with real image/* Content-Type, rejects HTML/SVG, and retries transient Yuewen errors once', async () => {
    const cacheDir = mkdtempSync('/tmp/opencode/wave27-img-cache-');
    try {
      let yuewenAttempts = 0;
      const fetchPublic = vi.fn(async (url: string) => {
        if (url === NOVELPIA_COVER_URL) {
          return new Response(JPEG_BYTES, { status: 200, headers: { 'Content-Type': 'application/octet-stream' } });
        }
        if (url.endsWith('/png_ori.file')) {
          return new Response(PNG_BYTES, { status: 200, headers: { 'Content-Type': 'application/octet-stream' } });
        }
        if (url.endsWith('/webp_ori.file')) {
          return new Response(WEBP_BYTES, { status: 200 });
        }
        if (url.endsWith('/html_ori.file')) {
          return new Response('<html>blocked</html>', { status: 200, headers: { 'Content-Type': 'application/octet-stream' } });
        }
        if (url.endsWith('/svg_ori.file')) {
          return new Response('<svg xmlns="http://www.w3.org/2000/svg"/>', { status: 200, headers: { 'Content-Type': 'application/octet-stream' } });
        }
        if (url.endsWith('/explicit.svg')) {
          return new Response('<svg xmlns="http://www.w3.org/2000/svg"/>', { status: 200, headers: { 'Content-Type': 'image/svg+xml' } });
        }
        if (url === YUEWEN_COVER_URL) {
          yuewenAttempts += 1;
          if (yuewenAttempts === 1) {
            return new Response('upstream busy', { status: 503 });
          }
          return new Response(JPEG_BYTES, { status: 200, headers: { 'Content-Type': 'image/jpeg' } });
        }
        return new Response('not found', { status: 404 });
      });

      const app = new Hono();
      app.get(
        '/api/proxy/image',
        createImageProxyHandler({
          fetchPublic,
          validateUrl: raw => (raw && /^https?:\/\//i.test(raw) ? raw : undefined),
          cacheOptions: { dir: cacheDir },
          retryDelayMs: 0,
          rateLimit: { limit: 0, windowMs: 60_000 },
        }),
      );

      // Novelpia JPEG .file served as application/octet-stream -> HTTP 200 image/jpeg + immutable cache
      const resJpeg = await app.request(`/api/proxy/image?url=${encodeURIComponent(NOVELPIA_COVER_URL)}`);
      expect(resJpeg.status).toBe(200);
      expect(resJpeg.headers.get('content-type')).toBe('image/jpeg');
      expect(resJpeg.headers.get('cache-control')).toBe('public, max-age=604800, immutable');
      expect(resJpeg.headers.get('x-content-type-options')).toBe('nosniff');
      expect(resJpeg.headers.get('x-image-cache')).toBe('MISS');

      // Second request hits disk cache with preserved image/jpeg Content-Type
      const resJpegHit = await app.request(`/api/proxy/image?url=${encodeURIComponent(NOVELPIA_COVER_URL)}`);
      expect(resJpegHit.status).toBe(200);
      expect(resJpegHit.headers.get('content-type')).toBe('image/jpeg');
      expect(resJpegHit.headers.get('x-image-cache')).toBe('HIT');

      // PNG & missing-header WebP .file sniffed cleanly
      const resPng = await app.request(`/api/proxy/image?url=${encodeURIComponent('https://images.novelpia.com/imagebox/cover/png_ori.file')}`);
      expect(resPng.status).toBe(200);
      expect(resPng.headers.get('content-type')).toBe('image/png');

      const resWebp = await app.request(`/api/proxy/image?url=${encodeURIComponent('https://images.novelpia.com/imagebox/cover/webp_ori.file')}`);
      expect(resWebp.status).toBe(200);
      expect(resWebp.headers.get('content-type')).toBe('image/webp');

      // HTML / SVG disguised as application/octet-stream or explicit image/svg+xml -> strictly 400
      expect((await app.request(`/api/proxy/image?url=${encodeURIComponent('https://images.novelpia.com/imagebox/cover/html_ori.file')}`)).status).toBe(400);
      expect((await app.request(`/api/proxy/image?url=${encodeURIComponent('https://images.novelpia.com/imagebox/cover/svg_ori.file')}`)).status).toBe(400);
      expect((await app.request(`/api/proxy/image?url=${encodeURIComponent('https://images.novelpia.com/imagebox/cover/explicit.svg')}`)).status).toBe(400);

      // Transient 503 on Yuewen retries once and returns 200 image/jpeg
      const resYuewen = await app.request(`/api/proxy/image?url=${encodeURIComponent(YUEWEN_COVER_URL)}`);
      expect(resYuewen.status).toBe(200);
      expect(resYuewen.headers.get('content-type')).toBe('image/jpeg');
      expect(yuewenAttempts).toBe(2);
    } finally {
      rmSync(cacheDir, { recursive: true, force: true });
    }
  });
});

describe('Wave 27 — Poster Studio 3-Col Mobile / 4-Col Desktop, Same-Origin Cache Reuse & Progressive Render', () => {
  it('resolves 3 columns on mobile (<= 768px) and 4 columns on desktop (> 768px)', () => {
    expect(resolvePosterColumns(360)).toBe(3);
    expect(resolvePosterColumns(768)).toBe(3);
    expect(resolvePosterColumns(769)).toBe(4);
    expect(resolvePosterColumns(1440)).toBe(4);
  });

  it('never sets crossOrigin on same-origin /api/proxy/image URLs, renders progressively without blocking on slow covers, and switches 3 vs 4 columns by viewport', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const states = app.store.studyFor('lin').states;
      const fastWork = app.store.state.works[states[0].workId]!;
      fastWork.coverUrl = 'https://lain.bgm.tv/pic/cover/l/fast-cover.jpg';
      fastWork.isNsfw = false;
      states[0].rating = 5;
      states[0].systemList = '5';
      states[0].visibility = 'public';

      const slowWork = app.store.state.works[states[1].workId]!;
      slowWork.coverUrl = 'https://bookcover.yuewen.com/qdbimg/349573/1009346679/600';
      slowWork.isNsfw = false;
      states[1].rating = 5;
      states[1].systemList = '5';
      states[1].visibility = 'public';

      const html = await (await app.request('/@lin/poster')).text();
      const win = new Window({ url: 'https://touched.page/@lin/poster', width: 360, height: 700 });
      try {
        win.document.body.innerHTML = html;
        const canvas = win.document.querySelector('[data-poster-canvas]') as any;
        const loadingEl = win.document.querySelector('[data-poster-loading]') as unknown as HappyElement;
        const { ctx, drawCalls } = makeMockCanvasContext();
        canvas.getContext = () => ctx;

        const loadedRequests: Array<{ src: string; crossOrigin: string | null }> = [];
        let releaseSlow: (() => void) | null = null;
        class FakeImage {
          naturalWidth = 400;
          naturalHeight = 600;
          width = 400;
          height = 600;
          complete = false;
          crossOrigin: string | null = null;
          referrerPolicy = '';
          onload?: () => void;
          onerror?: () => void;
          set src(val: string) {
            loadedRequests.push({ src: val, crossOrigin: this.crossOrigin });
            if (val.includes('bookcover.yuewen.com')) {
              releaseSlow = () => {
                this.complete = true;
                this.onload?.();
              };
            } else {
              setTimeout(() => {
                this.complete = true;
                this.onload?.();
              }, 5);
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

        // Mobile viewport (360px) -> 3 columns immediately, loading veil stays hidden (zero blocking wait!)
        expect(canvas.getAttribute('data-poster-rendered-cols')).toBe('3');
        expect(loadingEl.hidden).toBe(true);
        expect(drawCalls.some(c => c.type === 'fillText')).toBe(true);

        // Same-origin /api/proxy/image requests MUST NEVER set crossOrigin
        const proxyReqs = loadedRequests.filter(r => r.src.startsWith('/api/proxy/image?'));
        expect(proxyReqs.length).toBeGreaterThanOrEqual(2);
        for (const req of proxyReqs) {
          expect(req.crossOrigin).toBeNull();
        }

        // Fast cover draws progressively BEFORE slow cover resolves!
        await new Promise(resolve => setTimeout(resolve, 35));
        const drawsBeforeSlow = drawCalls.filter(c => c.type === 'drawImage').length;
        expect(drawsBeforeSlow).toBeGreaterThanOrEqual(1);

        // Now release slow cover -> triggers progressive redraw with slow cover drawn too
        expect(releaseSlow).not.toBeNull();
        releaseSlow!();
        await new Promise(resolve => setTimeout(resolve, 35));
        const drawsAfterSlow = drawCalls.filter(c => c.type === 'drawImage').length;
        expect(drawsAfterSlow).toBeGreaterThan(drawsBeforeSlow);

        // Resizing to desktop (> 768px) switches layout cleanly to 4 columns with 0 new image requests
        const reqsBeforeResize = loadedRequests.length;
        Object.defineProperty(win, 'innerWidth', { value: 1440, configurable: true });
        win.dispatchEvent(new win.Event('resize'));
        await new Promise(resolve => setTimeout(resolve, 15));
        expect(canvas.getAttribute('data-poster-rendered-cols')).toBe('4');
        expect(loadedRequests.length).toBe(reqsBeforeResize);
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });
});

describe('Wave 27 — Topic Editor Mobile 2-Tab Top Bar (基本信息 | 选择作品)', () => {
  it('renders 5-locale mobile tabs inside the single form without changing desktop layout, preserves inputs across tab switches, and syncs selected count', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const expectedTabs: Array<[string, [string, string]]> = [
        ['zh-CN', ['基本信息', '选择作品']],
        ['zh-TW', ['基本資訊', '選擇作品']],
        ['en', ['Basics', 'Works']],
        ['ja', ['基本情報', '作品選択']],
        ['ko', ['기본 정보', '작품 선택']],
      ];
      const emojiRe = /\p{Extended_Pictographic}/u;

      for (const [hl, [basics, works]] of expectedTabs) {
        const res = await app.request(`/@lin/topics/new?hl=${hl}`);
        expect(res.status).toBe(200);
        const html = await res.text();
        const win = new Window({ url: `http://localhost/@lin/topics/new?hl=${hl}` });
        try {
          win.document.body.innerHTML = html;
          const form = win.document.querySelector('[data-topic-edit-form]')!;
          expect(form.getAttribute('data-topic-mobile-tab')).toBe('basics');
          const basicsTab = form.querySelector('[data-topic-edit-tab="basics"]')!;
          const worksTab = form.querySelector('[data-topic-edit-tab="works"]')!;
          expect(basicsTab.textContent?.trim()).toBe(basics);
          expect(worksTab.textContent?.trim()).toContain(works);
          expect(basicsTab.textContent).not.toMatch(emojiRe);
          expect(worksTab.textContent).not.toMatch(emojiRe);
          expect(basicsTab.getAttribute('aria-selected')).toBe('true');
          expect(worksTab.getAttribute('aria-selected')).toBe('false');
        } finally {
          await win.happyDOM.close();
        }
      }

      // Desktop hides mobile tabs; mobile (<= 768px) displays tabs & toggles panels via CSS
      expect(GLOBAL_STUDY_CSS).toContain('.pn-topic-card-bar .pn-topic-card-tabs {\n    display: none;');
      expect(GLOBAL_STUDY_CSS).toContain('.pn-topic-studio-layout[data-topic-mobile-tab="basics"] .pn-topic-studio-main {\n      display: none;');
      expect(GLOBAL_STUDY_CSS).toContain('.pn-topic-studio-layout[data-topic-mobile-tab="works"] .pn-topic-studio-fields,');

      // Interactive tab switch + live checkbox count + submit empty-title auto-return to basics
      const html = await (await app.request('/@lin/topics/new?hl=zh-CN')).text();
      const win = new Window({ url: 'http://localhost/@lin/topics/new?hl=zh-CN', width: 360, height: 700 });
      try {
        win.document.body.innerHTML = html;
        const wb = renderLibraryWorkbench({
          locale: 'zh-CN',
          i18nStrings: { saved: '已保存', saveFailed: '保存失败', rankShort: '排', inThemePrefix: '在主题' },
        } as ClientScriptConfig);
        new Function(
          'document',
          'window',
          'location',
          'history',
          'escapeClientHtml',
          'rebuildCustomSelectMenu',
          `${wb.setup}\ndocument.addEventListener('click', (e) => {\n${wb.clicks.filters}\n});`,
        )(win.document, win, win.location, win.history, (s: string) => s, () => {});

        const form = win.document.querySelector('[data-topic-edit-form]')!;
        const titleInput = form.querySelector('input[name="title"]') as unknown as HappyInput;
        const worksTab = form.querySelector('[data-topic-edit-tab="works"]') as unknown as HappyElement;
        const tabCount = form.querySelector('[data-topic-tab-count]')!;
        const firstCheckbox = form.querySelector('[data-topic-membership-toggle]') as unknown as HappyInput;

        titleInput.value = '深夜推理清单';
        worksTab.click();
        expect(form.getAttribute('data-topic-mobile-tab')).toBe('works');
        expect(worksTab.classList.contains('is-active')).toBe(true);
        expect(titleInput.value).toBe('深夜推理清单');

        // Toggling a checkbox updates live selected count inside Tab 2
        firstCheckbox.checked = true;
        firstCheckbox.dispatchEvent(new win.Event('change', { bubbles: true }));
        expect(tabCount.textContent?.trim()).toBe('1');

        // Clicking save with empty title while on Works tab automatically returns to Basics tab
        titleInput.value = '';
        const saveBtn = form.querySelector('[data-topic-save-only-btn]') as unknown as HappyElement;
        saveBtn.click();
        expect(form.getAttribute('data-topic-mobile-tab')).toBe('basics');
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });
});

describe('Wave 27 — Home / Following Rail Card "管理" Opens In-Place Following Dialog', () => {
  it('opens #np-follow-dialog in-place on Home / without navigating, toggles AJAX follow/unfollow, and syncs rail card count & row visibility', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const linStudy = app.store.studyFor('lin');
      const harukaStudy = app.store.studyFor('haruka');
      app.store.state.studiesByHandle['akira'] = {
        ...harukaStudy,
        handle: 'akira',
        displayName: 'Akira',
        bio: '独立游戏与科幻小说爱好者',
        states: [],
        articles: [],
        topics: [],
      };
      linStudy.followingHandles = ['akira', 'haruka'];
      const res = await app.request('/?tab=following&hl=zh-CN');
      expect(res.status).toBe(200);
      const html = await res.text();
      const win = new Window({ url: 'http://localhost/?tab=following&hl=zh-CN', width: 360, height: 700 });
      try {
        win.document.body.innerHTML = html;
        const manageLink = win.document.querySelector('[data-discover-manage-following]') as unknown as HappyElement;
        const dialog = win.document.getElementById('np-follow-dialog') as any;
        expect(manageLink).not.toBeNull();
        expect(dialog).not.toBeNull();
        expect(manageLink.getAttribute('href')).toBe('/@lin?dialog=following');
        expect(manageLink.getAttribute('data-open-follow-dialog')).toBe('following');
        expect(manageLink.hasAttribute('data-no-soft-nav')).toBe(true);
        expect(dialog.querySelectorAll('.np-follow-user')).toHaveLength(2);

        const clientCfg = {
          locale: 'zh-CN',
          i18nStrings: {
            discovery: { subscribe: '关注', subscribed: '已关注' },
            social: {
              follow: '+ 关注',
              following: '已关注',
              followBack: '回关',
              followedToast: '已关注 {name}',
              unfollowedToast: '已取消关注 {name}',
              followFailed: '操作失败',
            },
          },
        } as unknown as ClientScriptConfig;

        const cw = renderCommentsWriter(clientCfg);
        const ds = renderDiscoverySocialScript(clientCfg);
        let defaultPrevented = false;
        let showModalCalled = false;
        dialog.showModal = () => {
          showModalCalled = true;
          dialog.setAttribute('open', '');
        };

        win.fetch = (async (url: string, init?: RequestInit) =>
          app.request(url, {
            method: init?.method || 'POST',
            headers: init?.headers as Record<string, string>,
            body: init?.body as string | undefined,
          })) as unknown as typeof win.fetch;

        new Function(
          'document',
          'window',
          'location',
          'fetch',
          'showToast',
          `${renderAjaxActionScript(clientCfg)}\ndocument.addEventListener('click', (e) => {\n${cw.clicks.discover}\n});\ndocument.addEventListener('submit', (e) => {\n${ds.submit}\n});`,
        )(win.document, win, win.location, win.fetch, () => {});

        const clickEvt = new win.MouseEvent('click', { bubbles: true, cancelable: true });
        manageLink.dispatchEvent(clickEvt);
        defaultPrevented = clickEvt.defaultPrevented;
        expect(defaultPrevented).toBe(true);
        expect(showModalCalled).toBe(true);
        expect(dialog.hasAttribute('open')).toBe(true);

        // Unfollow akira in-place inside dialog -> rail card count drops 2 -> 1 and rail row hides
        const akiraForm = dialog.querySelector('form[data-target-handle="akira"]') as unknown as HappyElement;
        expect(akiraForm).not.toBeNull();
        akiraForm.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 30));

        const counts = Array.from(win.document.querySelectorAll('[data-discover-following-count]')).map(el => el.textContent?.trim());
        expect(counts).toEqual(['1', '1']);
        const akiraRailRow = win.document.querySelector('[data-following-people-card] [data-following-person="akira"]') as unknown as HappyElement;
        expect(akiraRailRow.hidden).toBe(true);
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });
});

describe('Wave 27 — Post (随笔) Delete Two-Step Confirmation Dialog', () => {
  it('opens styled confirmation dialog with essay title + Cancel/Delete on BOTH /articles/:id and /write?edit=:id and never deletes until confirmed', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const firstArticle = app.store.studyFor('lin').articles[0]!;
      expect(firstArticle).toBeTruthy();

      const localeChecks: Array<[string, string, string]> = [
        ['zh-CN', '确定删除这篇随笔？', '确认删除'],
        ['zh-TW', '確定刪除這篇隨筆？', '確認刪除'],
        ['en', 'Delete this post?', 'Delete'],
        ['ja', 'この投稿を削除しますか？', '削除する'],
        ['ko', '이 포스트를 삭제할까요?', '삭제 확인'],
      ];
      for (const [hl, expectedTitle, expectedConfirm] of localeChecks) {
        const res = await app.request(`/articles/${encodeURIComponent(firstArticle.id)}?hl=${hl}`);
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain('id="pn-edit-confirm-dialog"');
        expect(html).toContain(`data-del-post-title="${expectedTitle}"`);
        expect(html).toContain(`data-del-btn="${expectedConfirm}"`);
      }

      // Test BOTH /articles/:id AND /write?edit=:id interactive confirmation flow
      for (const route of [
        `/articles/${encodeURIComponent(firstArticle.id)}?hl=zh-CN`,
        `/write?edit=${encodeURIComponent(firstArticle.id)}&hl=zh-CN`,
      ]) {
        const html = await (await app.request(route)).text();
        const win = new Window({ url: `http://localhost${route}`, width: 360, height: 700 });
        try {
          win.document.body.innerHTML = html;
          const wb = renderLibraryWorkbench({
            locale: 'zh-CN',
            i18nStrings: { saved: '已保存', saveFailed: '保存失败', rankShort: '排', inThemePrefix: '在主题' },
          } as ClientScriptConfig);

          const dialog = win.document.getElementById('pn-edit-confirm-dialog') as any;
          expect(dialog).not.toBeNull();
          dialog.showModal = () => dialog.setAttribute('open', '');
          dialog.close = () => dialog.removeAttribute('open');

          new Function(
            'document',
            'window',
            'location',
            'history',
            'escapeClientHtml',
            'rebuildCustomSelectMenu',
            `${wb.setup}\ndocument.addEventListener('click', (e) => {\n${wb.clicks.work}\n});`,
          )(win.document, win, win.location, win.history, (s: string) => s, () => {});

          const delBtn = win.document.querySelector('[data-delete-article], [data-delete-article-btn]') as unknown as HappyElement;
          expect(delBtn).not.toBeNull();

          // Step 1: First click MUST preventDefault & open confirmation dialog (NO immediate delete!)
          const firstClick = new win.MouseEvent('click', { bubbles: true, cancelable: true });
          delBtn.dispatchEvent(firstClick);
          expect(firstClick.defaultPrevented).toBe(true);
          expect(dialog.hasAttribute('open')).toBe(true);
          expect(dialog.querySelector('[data-confirm-title]')?.textContent?.trim()).toBe('确定删除这篇随笔？');
          expect(dialog.querySelector('[data-confirm-desc]')?.textContent).toContain(firstArticle.title);
          const cancelBtn = dialog.querySelector('[data-confirm-discard]') as unknown as HappyElement;
          const confirmBtn = dialog.querySelector('[data-confirm-primary]') as unknown as HappyElement;
          expect(cancelBtn.hidden).toBe(false);
          expect(cancelBtn.textContent?.trim()).toBe('取消');
          expect(confirmBtn.textContent?.trim()).toBe('确认删除');
          expect(delBtn.getAttribute('data-delete-confirmed')).toBeNull();

          // Step 2: Clicking Cancel closes dialog cleanly and keeps article un-confirmed
          cancelBtn.click();
          expect(dialog.hasAttribute('open')).toBe(false);
          expect(delBtn.getAttribute('data-delete-confirmed')).toBeNull();

          // Step 3: Re-opening and clicking Confirm marks button confirmed and dispatches confirmed click
          let confirmedClickFired = false;
          delBtn.addEventListener('click', (ev: any) => {
            if (delBtn.getAttribute('data-delete-confirmed') === 'true') {
              confirmedClickFired = true;
              ev.preventDefault();
            }
          });
          delBtn.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true }));
          expect(dialog.hasAttribute('open')).toBe(true);
          confirmBtn.click();
          expect(dialog.hasAttribute('open')).toBe(false);
          expect(confirmedClickFired).toBe(true);
        } finally {
          await win.happyDOM.close();
        }
      }
    } finally {
      cleanup();
    }
  });
});
