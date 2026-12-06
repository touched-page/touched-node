import { describe, expect, it } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { buildPosterStudioPayload, createWebApp, getAppJs, GLOBAL_STUDY_CSS, normalizePreviewMultilineNote, type PosterStudioPayload } from '../src/index.js';
import { POSTER_MESSAGES } from '../src/locales/poster.js';
import { formatTierHoverNote, buildTierHoverAttrs } from '../src/utils/tier-hover.js';
import { renderPosterCard } from '../src/views/cards.view.js';
import { renderTiermakerHoverScript } from '../src/client/tiermaker-hover.js';
import { renderPosterCanvasHelpersScript } from '../src/client/poster-canvas-helpers.js';
import { renderTiermakerShare } from '../src/client/tiermaker-share.js';
import { SHARE_CSS } from '../src/styles/tiermaker-share.js';
import type { ClientScriptConfig } from '../src/client/index.js';
import type { DemoUserState, DemoWork } from '../src/data.js';

const RANCE_MULTILINE = ['  现在站在你面前的是：  ', '', 'VNDB 全站评分第 3、评分 8.98 的欧美区认证神作；  ', '批评空间中央值一度冲到 99，长期在神作榜上断层第一的《兰斯 10》', '第四行补充细节：剧本量与自由度都惊人，分支收束非常完整。', '第五行余韵：系列二十多年冒险在最终章迎来圆满句点。'].join('\r\n');
const VALID_PNG_DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave41-test-');
  const app = createWebApp({ persistFilePath: join(dir, 'state.json'), defaultUserHandle, enableDemoAuth: true, allowLiveFetch: false });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function makeMockCanvasContext() {
  const drawCalls: Array<{ type: string; arg?: unknown }> = [];
  const ctx = {
    textAlign: 'start', textBaseline: 'alphabetic', fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', font: '', filter: 'none', shadowColor: '', shadowBlur: 0, shadowOffsetY: 0,
    setTransform() {}, createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
    fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, quadraticCurveTo() {}, closePath() {}, stroke() {}, roundRect() {}, fill() {}, save() {}, clip() {}, restore() {},
    drawImage(img: unknown) { drawCalls.push({ type: 'drawImage', arg: img }); },
    measureText: (txt: string) => ({ width: txt.length * 10 }),
    fillText(text: string) { drawCalls.push({ type: 'fillText', arg: text }); },
  };
  return { ctx, drawCalls };
}

const TEST_SHARE_CFG: ClientScriptConfig = {
  locale: 'zh-CN', darkLabel: '深色', lightLabel: '浅色', countSuffix: '部', currentUserHandle: 'lin',
  tierNames: { '5': '夯', '4': '顶级', '3': '人上人', '2': 'NPC', '1': '拉完了' },
  i18nStrings: { saved: '已保存', saveFailed: '保存失败', generatingPoster: '生成中…', tasteBoardSuffix: '品味排榜', posterExported: '已导出 PNG' },
} as ClientScriptConfig;

const escapeRealHtml = (val: string) =>
  String(val ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

describe('Wave 41 Part A — Multi-Line Review Preview Clamp (Hover & Poster Only)', () => {
  it('normalizes multi-line previews, preserves full hover notes without preliminary truncation, and leaves Library Stage untouched', async () => {
    const normalized = normalizePreviewMultilineNote(RANCE_MULTILINE);
    expect(normalized.split('\n')).toHaveLength(5);
    expect(normalized.split('\n')[1]).toContain('VNDB 全站评分第 3');

    const longMulti = `${normalized}\n${'追加评价很长。'.repeat(60)}`;
    expect(formatTierHoverNote(longMulti)).toBe(normalizePreviewMultilineNote(longMulti));
    expect(GLOBAL_STUDY_CSS).toMatch(/\.tp-tm-hover-quote\s*\{[^}]*-webkit-line-clamp:\s*5;[^}]*white-space:\s*pre-line;/s);

    const hoverScript = renderTiermakerHoverScript({ i18nStrings: { savedList: '收藏' } } as ClientScriptConfig);
    expect(hoverScript).not.toContain("ctxNote.replace(/\\s+/g, ' ')");
    expect(hoverScript).toContain("join('\\n')");

    const sampleWork: DemoWork = {
      id: 'rance10a', primaryTitle: '兰斯 10', titlesI18n: { 'zh-CN': ['兰斯 10'] }, category: 'game',
      coverUrl: 'https://cdn.example.com/rance.jpg', isNsfw: false, ratingAverage: '4.9', ratingCount: 1,
      sourceRefs: [], topicTags: [], impressions: [], articles: [],
    };
    const sampleState: DemoUserState = {
      id: 'st-rance', workId: 'rance10a', workTitle: '兰斯 10', category: 'game', status: 'done', rating: 5, systemList: '5',
      summaryNote: RANCE_MULTILINE, visibility: 'public', tags: [], workUrl: '/works/rance10a', discussUrl: '/works/rance10a',
      reconsumeCount: 0, updatedAt: '2026-04-01T00:00:00.000Z',
    };
    const cardHtml = renderPosterCard(sampleState, { rance10a: sampleWork }, 0, { isOwner: true });
    expect(cardHtml).toContain('<span class="poster-hover-quote-text">');
    expect(cardHtml).toContain('VNDB 全站评分第 3');
    expect(cardHtml).toContain('批评空间中央值一度冲到 99');
    expect(GLOBAL_STUDY_CSS).toContain('.poster-hover-quote:empty { display: none; }');
    expect(GLOBAL_STUDY_CSS).toMatch(/\.poster-hover-quote\s*\{[^}]*rgba\(9,\s*9,\s*11,\s*0\.78\)/s);
    expect(GLOBAL_STUDY_CSS).toMatch(/\.poster-hover-quote-text\s*\{[^}]*-webkit-line-clamp:\s*3;[^}]*white-space:\s*pre-line;/s);
    expect(renderPosterCard({ ...sampleState, summaryNote: '' }, { rance10a: sampleWork }, 0, { isOwner: true })).toContain('<div class="poster-hover-quote"></div>');

    const hoverAttrs = buildTierHoverAttrs({ work: sampleWork, state: sampleState, isOwner: true, tier: 5, tierLabel: '夯' });
    expect(hoverAttrs).toContain('VNDB 全站评分第 3');
    expect(hoverAttrs).toContain('第五行余韵');

    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const lin = app.store.studyFor('lin');
      lin.states[0].summaryNote = RANCE_MULTILINE;
      const html = await (await app.request(`/@lin?tab=library&work=${encodeURIComponent(lin.states[0].workId)}`)).text();
      const win = new Window({ url: 'https://touched.page/@lin?tab=library' });
      try {
        win.document.write(html);
        expect(win.document.getElementById('pn-stage-note')?.textContent?.trim()).toBe('现在站在你面前的是：');
        expect(Array.from(win.document.querySelectorAll('#pn-stage-note-body .tp-review-p')).map(p => p.textContent?.trim())[0]).toContain('VNDB 全站评分第 3');
      } finally { await win.happyDOM.close(); }
    } finally { cleanup(); }
  });

  it('upgrades Canvas wrapPosterLines for explicit newlines and populates optional summaryNote/topicNotes in payload', () => {
    const { wrapPosterLines } = new Function('location', `${renderPosterCanvasHelpersScript()}\nreturn { wrapPosterLines };`)({ href: 'https://touched.page/' });
    const fakeCtx = { measureText: (s: string) => ({ width: s.length * 10 }) };
    const three = wrapPosterLines(fakeCtx, '第一行：\r\n\r\n第二行关键信息\n第三行补充\n第四行被截断', 200, 3);
    expect(three).toEqual(['第一行：', '第二行关键信息', '第三行补充…']);
    const singlePara = wrapPosterLines(fakeCtx, 'One long continuous title without breaks', 150, 2);
    expect(singlePara).toHaveLength(2);
    expect(singlePara[1].endsWith('…')).toBe(true);

    const payload = buildPosterStudioPayload({
      study: {
        handle: 'lin', displayName: 'Lin', bio: '', avatarUrl: '', followingHandles: [], followerHandles: [],
        topics: [{ id: 'tp-1', title: '神作榜', description: '', items: [{ workId: 'w1', workTitle: '兰斯 10', category: 'game', globalRating: 5, topicScore: 5, contextNote: '专题第一行\n专题第二行' }] }],
        states: [{ id: 's1', workId: 'w1', workTitle: '兰斯 10', category: 'game', status: 'done', rating: 5, systemList: '5', summaryNote: '全局第一行：\n全局第二行', visibility: 'public', tags: [], workUrl: '/works/w1', discussUrl: '/works/w1', reconsumeCount: 0, updatedAt: '2026-04-01T00:00:00.000Z' }],
        articles: [], footprints: [],
      },
      works: { w1: { id: 'w1', primaryTitle: '兰斯 10', titlesI18n: { 'zh-CN': ['兰斯 10'] }, category: 'game', coverUrl: '', isNsfw: false, ratingAverage: '5', ratingCount: 1, sourceRefs: [], topicTags: [], impressions: [], articles: [] } },
      isOwner: true,
    });
    expect(payload.works[0].summaryNote).toBe('全局第一行：\n全局第二行');
    expect(payload.works[0].topicNotes?.['tp-1']).toBe('专题第一行\n专题第二行');
  });
});

describe('Wave 41 Part B — Poster Studio Unified Local No-Proxy Bridge & Screenshot View', () => {
  it('keeps all 10 POSTER_MESSAGES keys aligned across 5 locales with honest wording (no emojis/书房)', () => {
    const keys = Object.keys(POSTER_MESSAGES['zh-CN']).sort();
    expect(keys).toEqual([
      'poster.corsExportBlockedToast', 'poster.corsNotice', 'poster.empty', 'poster.exitScreenshotView',
      'poster.getExtension', 'poster.loadingCovers', 'poster.screenshotHint', 'poster.screenshotView',
      'poster.switchToDark', 'poster.switchToLight',
    ]);
    const emojiRe = /\p{Extended_Pictographic}/u;
    for (const loc of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      expect(Object.keys(POSTER_MESSAGES[loc]).sort()).toEqual(keys);
      for (const val of Object.values(POSTER_MESSAGES[loc])) {
        expect(val).not.toMatch(emojiRe);
        expect(val).not.toContain('书房');
        expect(val).not.toContain('書房');
      }
    }
  });

  it('(a) loads NSFW covers via Tauri bridge on exact https://touched.page, draws review lines, and prevents browser download on native cancel', async () => {
    const win = new Window({ url: 'https://touched.page/@lin/poster' });
    try {
      const payload: PosterStudioPayload = {
        handle: 'lin', ownerName: 'Lin', defaultSuffix: '品味排榜', defaultTitle: 'Lin · 品味排榜',
        initialScope: '', initialCategory: 'all', initialTiers: [5], initialNsfwMode: 'show',
        globalLabels: { '5': '夯' }, topics: [],
        works: [{ workId: 'nsfw1', cleanTitle: '兰斯 10', category: 'game', coverUrl: 'https://pics.dmm.co.jp/nsfw-cover.jpg', hasArtwork: true, isNsfw: true, noProxy: true, isPrivate: false, globalTier: 5, topics: {}, summaryNote: '第一行：\n第二行内容\n第三行内容\n第四行被截断' }],
        rankedCountTplPlural: '{count} 部', rankedCountTplSingular: '{count} 部', emptyLabel: '空', loadingLabel: '加载中…', watermark: 'touched.page/@lin',
      };
      win.document.body.innerHTML = `<div data-poster-studio data-poster-handle="lin" data-poster-nsfw-active="show"><script type="application/json" id="tp-poster-data">${JSON.stringify(payload)}</script><input data-poster-title-input value="Lin · 品味排榜" /><button type="button" data-download-share-png><span data-download-label>导出</span></button><div data-poster-cors-notice hidden></div><section data-poster-stage><div class="tp-poster-canvas-frame"><canvas data-poster-canvas width="2160" height="800"></canvas></div></section></div>`;

      const { ctx, drawCalls } = makeMockCanvasContext();
      const canvas = win.document.querySelector('[data-poster-canvas]') as any;
      canvas.getContext = () => ctx;
      canvas.toDataURL = () => 'data:image/png;base64,QUFBQQ==';
      let anchorClicked = false;
      const origCreate = win.document.createElement.bind(win.document);
      win.document.createElement = ((tag: string) => {
        const el = origCreate(tag) as any;
        if (tag === 'a') el.click = () => { anchorClicked = true; };
        return el;
      }) as typeof win.document.createElement;

      const loadedSrcs: string[] = [];
      class FakeImg {
        naturalWidth = 300; naturalHeight = 450; width = 300; height = 450;
        onload?: () => void; onerror?: () => void;
        set src(v: string) { loadedSrcs.push(v); setTimeout(() => (v.startsWith('data:image/png;base64,') ? this.onload?.() : this.onerror?.()), 0); }
      }

      const saveCalls: Array<{ base64: string; filename: string }> = [];
      let cancelNext = false;
      (win as any).__TOUCHED_TAURI_BRIDGE__ = {
        fetchImageDataUrl: async (url: string) => (url === 'https://pics.dmm.co.jp/nsfw-cover.jpg' ? VALID_PNG_DATA_URL : null),
        savePosterPng: async (base64: string, filename: string) => { saveCalls.push({ base64, filename }); return cancelNext ? { saved: false, cancelled: true } : true; },
      };

      const toasts: unknown[] = [];
      new Function('document', 'window', 'location', 'Image', 'URL', 'escapeClientHtml', 'showToast', renderTiermakerShare(TEST_SHARE_CFG).after)(
        win.document, win, win.location, FakeImg, win.URL, escapeRealHtml, (m: unknown) => toasts.push(m),
      );
      await new Promise(r => setTimeout(r, 30));

      expect(loadedSrcs).toEqual([VALID_PNG_DATA_URL]);
      expect(drawCalls.some(c => c.type === 'drawImage')).toBe(true);
      expect(canvas.getAttribute('data-poster-cors-blocked')).toBe('0');
      expect((win as any).__tpPosterStudio.getLastDrawnNoteLines().nsfw1).toEqual(['第一行：', '第二行内容', '第三行内容…']);

      (win.document.querySelector('[data-download-share-png]') as unknown as HappyElement).click();
      await new Promise(r => setTimeout(r, 20));
      expect(saveCalls).toEqual([{ base64: 'QUFBQQ==', filename: 'touched-page-lin-dark.png' }]);
      expect(anchorClicked).toBe(false);
      expect(toasts).toEqual(['已导出 PNG']);

      // Native dialog cancel OR __TAURI_INTERNALS__.invoke rejection must NOT fall back to browser download
      cancelNext = true;
      toasts.length = 0;
      (win.document.querySelector('[data-download-share-png]') as unknown as HappyElement).click();
      await new Promise(r => setTimeout(r, 20));
      expect(anchorClicked).toBe(false);
      expect(toasts).toHaveLength(0);

      delete (win as any).__TOUCHED_TAURI_BRIDGE__;
      (win as any).__TAURI_INTERNALS__ = { invoke: async (cmd: string) => { if (cmd === 'save_poster_png') throw new Error('dialog cancelled'); return VALID_PNG_DATA_URL; } };
      (win.document.querySelector('[data-download-share-png]') as unknown as HappyElement).click();
      await new Promise(r => setTimeout(r, 20));
      expect(anchorClicked).toBe(false);
    } finally { await win.happyDOM.close(); }
  });

  it('(b) loads NSFW covers via Chrome Extension postMessage bridge and blocks untrusted/offline origins in production JS', async () => {
    const win = new Window({ url: 'https://touched.page/@lin/poster' });
    try {
      const payload: PosterStudioPayload = {
        handle: 'lin', ownerName: 'Lin', defaultSuffix: '品味排榜', defaultTitle: 'Lin · 品味排榜',
        initialScope: '', initialCategory: 'all', initialTiers: [5], initialNsfwMode: 'show', globalLabels: { '5': '夯' }, topics: [],
        works: [{ workId: 'ext1', cleanTitle: 'NSFW Title', category: 'game', coverUrl: 'https://img.2dfan.com/nsfw.jpg', hasArtwork: true, isNsfw: true, noProxy: true, isPrivate: false, globalTier: 5, topics: {} }],
        rankedCountTplPlural: '{count} 部', rankedCountTplSingular: '{count} 部', emptyLabel: '空', loadingLabel: '加载中…', watermark: 'touched.page/@lin',
      };
      win.document.body.innerHTML = `<div data-poster-studio data-poster-handle="lin" data-poster-nsfw-active="show"><script type="application/json" id="tp-poster-data">${JSON.stringify(payload)}</script><input data-poster-title-input value="Lin · 品味排榜" /><div data-poster-cors-notice hidden></div><section data-poster-stage><canvas data-poster-canvas width="2160" height="800"></canvas></section></div>`;

      const { ctx, drawCalls } = makeMockCanvasContext();
      const canvas = win.document.querySelector('[data-poster-canvas]') as any;
      canvas.getContext = () => ctx;
      const loadedSrcs: string[] = [];
      class FakeImg {
        naturalWidth = 300; naturalHeight = 450; width = 300; height = 450;
        onload?: () => void; onerror?: () => void;
        set src(v: string) { loadedSrcs.push(v); setTimeout(() => (v.startsWith('data:image/png;base64,') ? this.onload?.() : this.onerror?.()), 0); }
      }

      const posted: string[] = [];
      win.addEventListener('message', (ev: any) => {
        const msg = ev.data;
        if (!msg || msg.source !== 'touched-page') return;
        posted.push(msg.type);
        if (msg.type === 'touched:bridge-ping') {
          win.postMessage({ source: 'touched-extension', type: 'touched:bridge-pong', requestId: msg.requestId }, 'https://touched.page');
        } else if (msg.type === 'touched:fetch-image') {
          win.dispatchEvent(new win.MessageEvent('message', {
            data: { source: 'touched-extension', type: 'touched:fetch-image-result', requestId: msg.requestId, ok: true, dataUrl: 'data:image/svg+xml,<svg/>' },
            origin: 'https://evil.example',
          }));
          win.postMessage({ source: 'touched-extension', type: 'touched:fetch-image-result', requestId: msg.requestId, ok: true, dataUrl: VALID_PNG_DATA_URL }, 'https://touched.page');
        }
      });

      new Function('document', 'window', 'location', 'Image', 'URL', 'escapeClientHtml', renderTiermakerShare(TEST_SHARE_CFG).after)(
        win.document, win, win.location, FakeImg, win.URL, escapeRealHtml,
      );
      await new Promise(r => setTimeout(r, 60));
      expect(posted).toContain('touched:bridge-ping');
      expect(posted).toContain('touched:fetch-image');
      expect(loadedSrcs).toEqual([VALID_PNG_DATA_URL]);
      expect(drawCalls.some(c => c.type === 'drawImage')).toBe(true);
      expect(canvas.getAttribute('data-poster-cors-blocked')).toBe('0');
    } finally {
      await win.happyDOM.close();
    }

    // Test delayed correlated pong while slow direct img is STILL in-flight ('loading'), followed by unsolicited bridge-ready & blur -> show
    for (const scenario of ['delayed-pong', 'unsolicited-ready', 'inflight-pong-then-ready'] as const) {
      const w2 = new Window({ url: 'https://touched.page/@lin/poster' });
      try {
        const p2: PosterStudioPayload = {
          handle: 'lin', ownerName: 'Lin', defaultSuffix: '品味排榜', defaultTitle: 'Lin · 品味排榜',
          initialScope: '', initialCategory: 'all', initialTiers: [5], initialNsfwMode: 'blur', globalLabels: { '5': '夯' }, topics: [],
          works: [{ workId: 'late1', cleanTitle: 'Late', category: 'game', coverUrl: 'https://img.2dfan.com/late.jpg', hasArtwork: true, isNsfw: true, noProxy: true, isPrivate: false, globalTier: 5, topics: {} }],
          rankedCountTplPlural: '{count} 部', rankedCountTplSingular: '{count} 部', emptyLabel: '空', loadingLabel: '加载中…', watermark: 'touched.page/@lin',
        };
        w2.document.body.innerHTML = `<div data-poster-studio data-poster-handle="lin" data-poster-nsfw-active="blur"><script type="application/json" id="tp-poster-data">${JSON.stringify(p2)}</script><input data-poster-title-input value="Lin" /><button type="button" data-poster-nsfw-mode="show">显示原图</button><div data-poster-cors-notice hidden></div><section data-poster-stage><canvas data-poster-canvas width="2160" height="800"></canvas></section></div>`;
        const c2El = w2.document.querySelector('[data-poster-canvas]') as any;
        const { ctx: c2, drawCalls: dc2 } = makeMockCanvasContext();
        c2El.getContext = () => c2;
        const srcs2: string[] = [];
        class FakeImg2 {
          naturalWidth = 300; naturalHeight = 450; width = 300; height = 450;
          onload?: () => void; onerror?: () => void;
          set src(v: string) {
            srcs2.push(v);
            const delay = scenario === 'inflight-pong-then-ready' && !v.startsWith('data:') ? 80 : 0;
            setTimeout(() => (v.startsWith('data:image/png;base64,') ? this.onload?.() : this.onerror?.()), delay);
          }
        }
        let capturedPingId = '';
        let fetches = 0;
        w2.addEventListener('message', (ev: any) => {
          const msg = ev.data;
          if (!msg || msg.source !== 'touched-page') return;
          if (msg.type === 'touched:bridge-ping') capturedPingId = msg.requestId;
          if (msg.type === 'touched:fetch-image') {
            fetches += 1;
            w2.postMessage({ source: 'touched-extension', type: 'touched:fetch-image-result', requestId: msg.requestId, ok: true, dataUrl: VALID_PNG_DATA_URL }, 'https://touched.page');
          }
        });
        new Function('document', 'window', 'location', 'Image', 'URL', 'escapeClientHtml', renderTiermakerShare(TEST_SHARE_CFG).after)(
          w2.document, w2, w2.location, FakeImg2, w2.URL, escapeRealHtml,
        );
        await new Promise(r => setTimeout(r, 25)); // Past 12ms boot deadline
        expect(capturedPingId).toBeTruthy();

        // Arbitrary fake requestId pong MUST be ignored (neither triggers fetch nor marks ready)
        w2.postMessage({ source: 'touched-extension', type: 'touched:bridge-pong', requestId: 'spoofed-arbitrary-id' }, 'https://touched.page');
        await new Promise(r => setTimeout(r, 15));
        expect(fetches).toBe(0);

        if (scenario === 'delayed-pong') w2.postMessage({ source: 'touched-extension', type: 'touched:bridge-pong', requestId: capturedPingId }, 'https://touched.page');
        else if (scenario === 'unsolicited-ready') w2.postMessage({ source: 'touched-extension', type: 'touched:bridge-ready' }, 'https://touched.page');
        else {
          w2.postMessage({ source: 'touched-extension', type: 'touched:bridge-pong', requestId: capturedPingId }, 'https://touched.page');
          await new Promise(r => setTimeout(r, 10));
          w2.postMessage({ source: 'touched-extension', type: 'touched:bridge-ready' }, 'https://touched.page');
          (w2.document.querySelector('[data-poster-nsfw-mode="show"]') as unknown as HappyElement).click();
        }
        await new Promise(r => setTimeout(r, 50));
        expect(fetches).toBe(1);
        expect(srcs2).toContain(VALID_PNG_DATA_URL);
        expect(dc2.some(c => c.type === 'drawImage')).toBe(true);
        expect(c2El.getAttribute('data-poster-cors-blocked')).toBe('0');
      } finally { await w2.happyDOM.close(); }
    }

    const staticBundle = getAppJs();
    expect(staticBundle).toContain("POSTER_PROD_ORIGIN = 'https://touched.page'");
    expect(staticBundle).toContain("POSTER_DEV_ORIGIN = 'https://dev.touched.page'");
    expect(staticBundle).not.toContain("'touched:bridge-ping', requestId }, '*'");
  });

  it('(c) suppresses notice in blur/exclude, blocks silent blank PNG in show mode, recovers failed safe URLs in Screenshot View with XSS escape, and opts out of proxy retry', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const states = app.store.studyFor('lin').states.slice(0, 2);
      app.store.studyFor('lin').states = states;
      const nsfwWork = app.store.state.works[states[0].workId]!;
      nsfwWork.coverUrl = 'https://pics.dmm.co.jp/blocked-nsfw.jpg';
      nsfwWork.isNsfw = true;
      states[0].rating = 5; states[0].systemList = '5'; states[0].visibility = 'public';
      states[0].summaryNote = '<script>alert(1)</script>\n第二行评语\n第三行评语\n第四行被折叠';

      const safeBlockedWork = app.store.state.works[states[1].workId]!;
      safeBlockedWork.coverUrl = 'https://unlisted-cdn.example/blocked-safe.jpg';
      safeBlockedWork.isNsfw = false;
      states[1].rating = 4; states[1].systemList = '4'; states[1].visibility = 'public';

      const html = await (await app.request('/@lin/poster?tiers=5&hl=zh-CN')).text();
      const win = new Window({ url: 'https://touched.page/@lin/poster?tiers=5' });
      try {
        win.document.body.innerHTML = html;
        const studio = win.document.querySelector('[data-poster-studio]') as unknown as HappyElement;
        const canvas = win.document.querySelector('[data-poster-canvas]') as any;
        const notice = win.document.querySelector('[data-poster-cors-notice]') as unknown as HappyElement;
        const ssView = win.document.querySelector('[data-poster-screenshot-view]') as unknown as HappyElement;
        const { ctx } = makeMockCanvasContext();
        canvas.getContext = () => ctx;
        let toBlobCalled = false;
        canvas.toBlob = () => { toBlobCalled = true; };

        class FailingImg {
          onerror?: () => void;
          set src(_v: string) { setTimeout(() => this.onerror?.(), 0); }
        }
        const toasts: Array<{ tone?: string } | string> = [];
        new Function('document', 'window', 'location', 'Image', 'URL', 'escapeClientHtml', 'showToast', renderTiermakerShare(TEST_SHARE_CFG).after)(
          win.document, win, win.location, FailingImg, win.URL, escapeRealHtml, (m: any) => toasts.push(m),
        );
        await new Promise(r => setTimeout(r, 35));

        // Blur mode (tier 5 NSFW only): corsBlockedCount === 0, notice hidden, PNG button primary solid
        const dlBtn = win.document.querySelector('[data-download-share-png]') as unknown as HappyElement;
        expect(Number(canvas.getAttribute('data-poster-cors-blocked'))).toBe(0);
        expect(notice.hidden).toBe(true);
        expect(dlBtn.classList.contains('tp-btn-solid')).toBe(true);
        expect(dlBtn.hasAttribute('data-poster-png-demoted')).toBe(false);

        // Exclude mode: corsBlockedCount === 0, notice hidden
        (win.document.querySelector('[data-poster-nsfw-mode="exclude"]') as unknown as HappyElement).click();
        await new Promise(r => setTimeout(r, 20));
        expect(Number(canvas.getAttribute('data-poster-cors-blocked'))).toBe(0);
        expect(notice.hidden).toBe(true);

        // Enable tier 4 (failing safe proxy cover) + switch to 'show' mode -> both fail -> corsBlockedCount === 2, PNG demoted
        (win.document.querySelector('[data-poster-tier-toggle="4"]') as unknown as HappyElement).click();
        (win.document.querySelector('[data-poster-nsfw-mode="show"]') as unknown as HappyElement).click();
        await new Promise(r => setTimeout(r, 60));
        expect(Number(canvas.getAttribute('data-poster-cors-blocked'))).toBe(2);
        expect(notice.hidden).toBe(false);
        expect(dlBtn.classList.contains('tp-btn-outline')).toBe(true);
        expect(dlBtn.classList.contains('is-demoted')).toBe(true);
        expect(dlBtn.getAttribute('data-poster-png-demoted')).toBe('true');

        // Refuses silent blank PNG export without emitting redundant toast when notice is already shown
        dlBtn.click();
        await new Promise(r => setTimeout(r, 15));
        expect(toBlobCalled).toBe(false);
        expect(toasts).toHaveLength(0);

        // Any active stale global toast is dismissed when entering Screenshot View
        const staleToast = win.document.createElement('div');
        staleToast.id = 'tp-global-toast';
        staleToast.className = 'tp-global-toast is-visible';
        staleToast.hidden = false;
        win.document.body.appendChild(staleToast);

        // Screenshot View recovers original safe external URL + direct NSFW URL, both with data-no-proxy="1" & data-tp-fallback="1"
        (win.document.querySelector('[data-poster-screenshot-open]') as unknown as HappyElement).click();
        expect(studio.getAttribute('data-poster-screenshot-mode')).toBe('true');
        expect(ssView.hidden).toBe(false);
        expect((staleToast as any).hidden).toBe(true);
        expect(staleToast.classList.contains('is-visible')).toBe(false);
        const frame = ssView.querySelector('[data-poster-screenshot-frame]')!;
        const ssImgs = Array.from(frame.querySelectorAll('[data-poster-ss-img]')) as unknown as HTMLImageElement[];
        const nsfwImg = ssImgs.find(i => i.getAttribute('src') === 'https://pics.dmm.co.jp/blocked-nsfw.jpg')!;
        const safeImg = ssImgs.find(i => i.getAttribute('src') === 'https://unlisted-cdn.example/blocked-safe.jpg')!;
        expect(nsfwImg).toBeTruthy();
        expect(safeImg).toBeTruthy();
        for (const img of [nsfwImg, safeImg]) {
          expect(img.getAttribute('referrerpolicy')).toBe('no-referrer');
          expect(img.getAttribute('data-no-proxy')).toBe('1');
          expect(img.getAttribute('data-tp-fallback')).toBe('1');
          expect(img.getAttribute('alt')).toBe('');
        }
        expect(frame.querySelector('.tp-poster-ss-quote-text')!.innerHTML).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
        expect(frame.querySelector('script')).toBeNull();

        // Genuine failure hides img and reveals neutral fallback without proxy retry
        safeImg.dispatchEvent(new win.Event('error'));
        expect((safeImg as any).hidden).toBe(true);
        expect(safeImg.getAttribute('src')).toBe('https://unlisted-cdn.example/blocked-safe.jpg');
        expect((safeImg.closest('.tp-poster-ss-poster')?.querySelector('.tp-poster-ss-fallback') as any)?.hidden).toBe(false);

        win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(studio.getAttribute('data-poster-screenshot-mode')).toBeNull();
        expect(ssView.hidden).toBe(true);

        // Switching back to blur + hiding tier 4 restores PNG primary CTA
        (win.document.querySelector('[data-poster-tier-toggle="4"]') as unknown as HappyElement).click();
        (win.document.querySelector('[data-poster-nsfw-mode="blur"]') as unknown as HappyElement).click();
        await new Promise(r => setTimeout(r, 20));
        expect(notice.hidden).toBe(true);
        expect(dlBtn.classList.contains('tp-btn-solid')).toBe(true);
        expect(dlBtn.hasAttribute('data-poster-png-demoted')).toBe(false);
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('(d) waits across replacement render generations during PNG export so mid-flight filter changes never export stale loading state', async () => {
    const win = new Window({ url: 'https://touched.page/@lin/poster' });
    try {
      const payload: PosterStudioPayload = {
        handle: 'lin', ownerName: 'Lin', defaultSuffix: '品味排榜', defaultTitle: 'Lin · 品味排榜',
        initialScope: '', initialCategory: 'all', initialTiers: [5, 4], initialNsfwMode: 'blur',
        globalLabels: { '5': '夯', '4': '顶级' }, topics: [],
        works: [
          { workId: 'safeSlow', cleanTitle: 'Slow Safe', category: 'game', coverUrl: 'https://cdn.example.com/slow.jpg', hasArtwork: true, isNsfw: false, noProxy: false, isPrivate: false, globalTier: 4, topics: {} },
          { workId: 'nsfwFail', cleanTitle: 'Blocked NSFW', category: 'game', coverUrl: 'https://pics.dmm.co.jp/fail.jpg', hasArtwork: true, isNsfw: true, noProxy: true, isPrivate: false, globalTier: 5, topics: {} },
        ],
        rankedCountTplPlural: '{count} 部', rankedCountTplSingular: '{count} 部', emptyLabel: '空', loadingLabel: '加载中…', watermark: 'touched.page/@lin',
        corsExportBlockedToast: '部分原图无法写入 PNG',
      };
      win.document.body.innerHTML = `<div data-poster-studio data-poster-handle="lin" data-poster-nsfw-active="blur"><script type="application/json" id="tp-poster-data">${JSON.stringify(payload)}</script><input data-poster-title-input value="Lin" /><button type="button" data-poster-nsfw-mode="show">显示</button><button type="button" class="tp-btn-solid" data-download-share-png>导出</button><div data-poster-cors-notice hidden><button type="button" data-poster-screenshot-open>截图</button></div><section data-poster-stage><canvas data-poster-canvas width="2160" height="800"></canvas></section></div>`;
      const canvas = win.document.querySelector('[data-poster-canvas]') as any;
      canvas.getContext = () => makeMockCanvasContext().ctx;
      let toBlobCalled = false;
      canvas.toBlob = (cb: (b: unknown) => void) => { toBlobCalled = true; cb(null); };
      class TimedImg {
        naturalWidth = 300; naturalHeight = 450; width = 300; height = 450;
        onload?: () => void; onerror?: () => void;
        set src(v: string) { setTimeout(() => (v.includes('/api/proxy/image') ? this.onload?.() : this.onerror?.()), v.includes('/api/proxy/image') ? 35 : 50); }
      }
      new Function('document', 'window', 'location', 'Image', 'URL', 'escapeClientHtml', renderTiermakerShare(TEST_SHARE_CFG).after)(
        win.document, win, win.location, TimedImg, win.URL, escapeRealHtml,
      );
      const dlBtn = win.document.querySelector('[data-download-share-png]') as unknown as HTMLButtonElement;
      dlBtn.click(); // Waiting on generation 1 (blur, slowSafe still loading)
      await new Promise(r => setTimeout(r, 10));
      (win.document.querySelector('[data-poster-nsfw-mode="show"]') as unknown as HappyElement).click(); // Switch to generation 2 (show -> nsfwFail fails!)
      await new Promise(r => setTimeout(r, 110));
      expect(toBlobCalled).toBe(false);
      expect(dlBtn.disabled).toBe(false);
      expect(dlBtn.getAttribute('data-poster-png-demoted')).toBe('true');
      expect(SHARE_CSS).toMatch(/\.tp-poster-cors-notice\s*\{[^}]*border:\s*none;/);
      expect(SHARE_CSS).toMatch(/\.tp-poster-ss-frame\[data-poster-cols="3"\]\s+\.tp-poster-ss-grid\s*\{\s*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\);\s*gap:\s*10px 8px;/);
      expect(SHARE_CSS).not.toContain('grid-template-columns: minmax(0, 1fr)');
      expect(SHARE_CSS).not.toContain('.tp-poster-ss-bar');
      expect(SHARE_CSS).toContain('[data-poster-studio][data-poster-screenshot-mode="true"] .tp-poster-bar-count');
      expect(SHARE_CSS).toContain('.tp-poster-ss-sub-token { white-space: nowrap; }');
      expect(SHARE_CSS).toContain('html.tp-poster-screenshot-active .site-header');
    } finally {
      await win.happyDOM.close();
    }
  });
});
