import { describe, expect, it } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp } from '../src/index.js';
import { renderTiermakerShare } from '../src/client/tiermaker-share.js';
import { renderSoftNavDomHelpersScript } from '../src/client/soft-nav-dom.js';
import { SHARE_CSS } from '../src/styles/tiermaker-share.js';
import type { ClientScriptConfig } from '../src/client/index.js';
import type { DemoUserState, DemoWork } from '../src/data.js';

const TEST_SHARE_CFG: ClientScriptConfig = {
  locale: 'zh-CN', darkLabel: '深色', lightLabel: '浅色', countSuffix: '部', currentUserHandle: 'lin',
  tierNames: { '5': '夯', '4': '顶级', '3': '人上人', '2': 'NPC', '1': '拉完了' },
  i18nStrings: { saved: '已保存', saveFailed: '保存失败', generatingPoster: '生成中…', tasteBoardSuffix: '品味排榜', posterExported: '已导出 PNG' },
} as ClientScriptConfig;

const escapeRealHtml = (val: string) =>
  String(val ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function createIsolatedApp(defaultUserHandle = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave52-poster-');
  const app = createWebApp({ persistFilePath: join(dir, 'state.json'), defaultUserHandle, enableDemoAuth: true, allowLiveFetch: false });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function makeMockCanvasContext() {
  return {
    textAlign: 'start', textBaseline: 'alphabetic', fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', font: '', filter: 'none', shadowColor: '', shadowBlur: 0, shadowOffsetY: 0,
    setTransform() {}, createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
    fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, quadraticCurveTo() {}, closePath() {}, stroke() {}, roundRect() {}, fill() {}, save() {}, clip() {}, restore() {},
    drawImage() {}, measureText: (txt: string) => ({ width: txt.length * 10 }), fillText() {},
  };
}

function seedTwelvePosterWorks(app: ReturnType<typeof createWebApp>) {
  const study = app.store.studyFor('lin');
  const tiers: Array<5 | 4 | 3 | 2> = [5, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2];
  const newStates: DemoUserState[] = [];
  for (let i = 0; i < 12; i += 1) {
    const workId = `w52item${String(i + 1).padStart(2, '0')}`;
    const tier = tiers[i]!;
    const isBlurredNsfw = i === 1;
    const isNoArt = i === 11;
    const work: DemoWork = {
      id: workId,
      primaryTitle: `测试作品 ${i + 1}`,
      titlesI18n: { 'zh-CN': [`测试作品 ${i + 1}`] },
      category: i % 2 === 0 ? 'game' : 'book',
      coverUrl: isNoArt ? '' : isBlurredNsfw ? 'https://pics.dmm.co.jp/nsfw-cover-2.jpg' : `https://cdn.example.com/poster-${i + 1}.jpg`,
      isNsfw: isBlurredNsfw,
      ratingAverage: '4.8',
      ratingCount: 1,
      sourceRefs: [],
      topicTags: [],
      impressions: [],
      articles: [],
    };
    app.store.state.works[workId] = work;
    newStates.push({
      id: `st-${workId}`,
      workId,
      workTitle: work.primaryTitle,
      category: work.category,
      status: 'done',
      rating: tier,
      systemList: String(tier) as '5' | '4' | '3' | '2',
      summaryNote: i === 0
        ? '<img src=x onerror=alert(1)>第一行短评\n第二行补充细节\n第三行收尾\n第四行被折叠'
        : i === 2 ? '画面和节奏都极为克制。' : '',
      visibility: 'public',
      tags: [],
      workUrl: `/works/${workId}`,
      discussUrl: `/works/${workId}`,
      reconsumeCount: 0,
      updatedAt: '2026-04-01T00:00:00.000Z',
    });
  }
  study.states = newStates;
}

describe('Wave 52 Outcome 2 — Poster Studio Screenshot View 1:1 WYSIWYG Parity', () => {
  it('places [data-poster-screenshot-close] inside [data-poster-action-bar] and removes legacy .tp-poster-ss-bar banner across all 5 locales', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const locales: Array<[string, string]> = [
        ['zh-CN', '返回海报编辑'],
        ['zh-TW', '返回海報編輯'],
        ['en', 'Back to editor'],
        ['ja', '編集に戻る'],
        ['ko', '편집으로 돌아가기'],
      ];
      for (const [hl, expectedLabel] of locales) {
        const res = await app.request(`/@lin/poster?hl=${hl}`, { headers: { accept: 'text/html' } });
        expect(res.status).toBe(200);
        const html = await res.text();
        const win = new Window({ url: `https://touched.page/@lin/poster?hl=${hl}` });
        try {
          win.document.write(html);
          const bar = win.document.querySelector('[data-poster-action-bar]');
          expect(bar).not.toBeNull();
          const closeBtn = bar!.querySelector('[data-poster-screenshot-close]') as unknown as HappyElement;
          expect(closeBtn).not.toBeNull();
          expect(closeBtn.hasAttribute('hidden')).toBe(true);
          expect(closeBtn.textContent?.trim()).toBe(expectedLabel);
          const arrowSvg = closeBtn.querySelector('svg');
          expect(arrowSvg).not.toBeNull();
          expect(arrowSvg!.getAttribute('stroke')).toBe('currentColor');
          expect(arrowSvg!.getAttribute('stroke-width')).toBe('2');

          // Close button sits on the left of action bar ahead of count & right-aligned actions
          const barChildren = Array.from(bar!.children);
          expect(barChildren[0]).toBe(closeBtn);
          expect(bar!.querySelector('.tp-poster-bar-count')).not.toBeNull();
          expect(bar!.querySelector('[data-poster-theme-toggle]')).not.toBeNull();
          expect(bar!.querySelector('[data-download-share-png]')).not.toBeNull();

          // Redundant multi-line banner above .tp-poster-ss-frame is completely removed
          expect(win.document.querySelector('.tp-poster-ss-bar')).toBeNull();
          expect(win.document.querySelector('.tp-poster-ss-hint')).toBeNull();
          const ssView = win.document.querySelector('[data-poster-screenshot-view]')!;
          expect(Array.from(ssView.children)).toHaveLength(1);
          expect(ssView.children[0].hasAttribute('data-poster-screenshot-frame')).toBe(true);
        } finally {
          await win.happyDOM.close();
        }
      }
    } finally {
      cleanup();
    }
  });

  it('toggles 12-work Screenshot View cleanly across mobile (3-col) & desktop (4-col), handles live resize, NSFW veil, XSS escape, theme flip, and exit restore', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      seedTwelvePosterWorks(app);
      const html = await (await app.request('/@lin/poster?hl=zh-CN')).text();
      const win = new Window({ url: 'https://touched.page/@lin/poster', width: 360, height: 700 });
      try {
        win.document.write(html);
        Object.defineProperty(win, 'innerWidth', { value: 360, configurable: true, writable: true });

        const studio = win.document.querySelector('[data-poster-studio]') as unknown as HappyElement;
        const bar = win.document.querySelector('[data-poster-action-bar]') as unknown as HappyElement;
        const barCount = bar.querySelector('.tp-poster-bar-count') as unknown as HappyElement;
        const dlBtn = bar.querySelector('[data-download-share-png]') as unknown as HappyElement;
        const closeBtn = bar.querySelector('[data-poster-screenshot-close]') as unknown as HappyElement;
        const themeBtn = bar.querySelector('[data-poster-theme-toggle]') as unknown as HappyElement;
        const mdBtn = bar.querySelector('[data-copy-discourse-md="poster"]') as unknown as HappyElement;
        const controls = studio.querySelector('.tp-poster-controls') as unknown as HappyElement;
        const canvasFrame = studio.querySelector('.tp-poster-canvas-frame') as unknown as HappyElement;
        const canvas = studio.querySelector('[data-poster-canvas]') as any;
        const stage = studio.querySelector('[data-poster-stage]') as unknown as HappyElement;
        const ssView = studio.querySelector('[data-poster-screenshot-view]') as unknown as HappyElement;
        const frame = studio.querySelector('[data-poster-screenshot-frame]') as unknown as HappyElement;

        canvas.getContext = () => makeMockCanvasContext();
        class ImmediateImg {
          naturalWidth = 300; naturalHeight = 450; width = 300; height = 450;
          onload?: () => void;
          set src(_v: string) { setTimeout(() => this.onload?.(), 0); }
        }

        new Function('document', 'window', 'location', 'Image', 'URL', 'escapeClientHtml', renderTiermakerShare(TEST_SHARE_CFG).after)(
          win.document, win, win.location, ImmediateImg, win.URL, escapeRealHtml,
        );
        await new Promise((r) => setTimeout(r, 20));

        // Initial state before Screenshot View
        expect(studio.getAttribute('data-poster-screenshot-mode')).toBeNull();
        expect(win.document.documentElement.classList.contains('tp-poster-screenshot-active')).toBe(false);
        expect((closeBtn as any).hidden).toBe(true);
        expect((barCount as any).hidden).toBe(false);
        expect((dlBtn as any).hidden).toBe(false);

        // Enter Screenshot View on 360px mobile -> 3-column poster wall
        (win as any).__tpPosterStudio.enterScreenshotView();
        expect(studio.getAttribute('data-poster-screenshot-mode')).toBe('true');
        expect(win.document.documentElement.classList.contains('tp-poster-screenshot-active')).toBe(true);
        expect((barCount as any).hidden).toBe(true);
        expect((dlBtn as any).hidden).toBe(true);
        expect((closeBtn as any).hidden).toBe(false);
        expect((themeBtn as any).hidden).toBe(false);
        expect((mdBtn as any).hidden).toBe(false);
        expect((controls as any).hidden).toBe(true);
        expect((canvasFrame as any).hidden).toBe(true);
        expect((ssView as any).hidden).toBe(false);
        expect(frame.getAttribute('data-poster-cols')).toBe('3');
        expect(frame.querySelectorAll('.tp-poster-ss-card')).toHaveLength(12);

        // Safe covers use referrerpolicy="no-referrer"; blurred NSFW shows veil with zero <img>
        const imgs = Array.from(frame.querySelectorAll('[data-poster-ss-img]')) as unknown as HTMLImageElement[];
        expect(imgs).toHaveLength(10); // 12 works - 1 blurred NSFW - 1 artworkless fallback
        for (const img of imgs) {
          expect(img.getAttribute('referrerpolicy')).toBe('no-referrer');
          expect(img.getAttribute('alt')).toBe('');
        }
        const nsfwCard = frame.querySelector('[data-work-id="w52item02"]')!;
        expect(nsfwCard.querySelector('.tp-poster-ss-nsfw-veil')).not.toBeNull();
        expect(nsfwCard.querySelector('.tp-poster-ss-nsfw-pill')?.textContent).toContain('NSFW');
        expect(nsfwCard.querySelector('img')).toBeNull();

        // Escaped clamped quote (zero XSS injection, zero date metadata)
        const quoteCard = frame.querySelector('[data-work-id="w52item01"]')!;
        const quoteEl = quoteCard.querySelector('.tp-poster-ss-quote-text')!;
        expect(quoteEl.innerHTML).toContain('&lt;img src=x onerror=alert(1)&gt;第一行短评');
        expect(quoteCard.querySelector('.tp-poster-ss-quote img')).toBeNull();
        expect(frame.textContent).not.toContain('2026-04-01');

        // Live resize crossing 768px while in Screenshot View updates cols 3 -> 4 -> 3 cleanly
        Object.defineProperty(win, 'innerWidth', { value: 1280, configurable: true, writable: true });
        win.dispatchEvent(new win.Event('resize'));
        expect((win as any).__tpPosterStudio.getState().cols).toBe(4);
        expect(frame.getAttribute('data-poster-cols')).toBe('4');

        Object.defineProperty(win, 'innerWidth', { value: 360, configurable: true, writable: true });
        win.dispatchEvent(new win.Event('resize'));
        expect((win as any).__tpPosterStudio.getState().cols).toBe(3);
        expect(frame.getAttribute('data-poster-cols')).toBe('3');

        // Theme toggle in Screenshot View updates both stage and screenshot frame to light and back
        themeBtn.click();
        expect(stage.getAttribute('data-poster-theme')).toBe('light');
        expect(frame.getAttribute('data-poster-theme')).toBe('light');
        themeBtn.click();
        expect(stage.getAttribute('data-poster-theme')).toBe('dark');
        expect(frame.getAttribute('data-poster-theme')).toBe('dark');

        // Exiting via top-left return button restores bar count, PNG CTA, controls, canvas, and mobile dock class
        closeBtn.click();
        expect(studio.getAttribute('data-poster-screenshot-mode')).toBeNull();
        expect(win.document.documentElement.classList.contains('tp-poster-screenshot-active')).toBe(false);
        expect((barCount as any).hidden).toBe(false);
        expect((dlBtn as any).hidden).toBe(false);
        expect((closeBtn as any).hidden).toBe(true);
        expect((ssView as any).hidden).toBe(true);
        expect((controls as any).hidden).toBe(false);
        expect((canvasFrame as any).hidden).toBe(false);

        // Re-enter on desktop width (1280px) -> 4-col poster wall, then exit via Escape
        Object.defineProperty(win, 'innerWidth', { value: 1280, configurable: true, writable: true });
        (win as any).__tpPosterStudio.enterScreenshotView();
        expect(frame.getAttribute('data-poster-cols')).toBe('4');
        win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(studio.getAttribute('data-poster-screenshot-mode')).toBeNull();
        expect(win.document.documentElement.classList.contains('tp-poster-screenshot-active')).toBe(false);
        expect((closeBtn as any).hidden).toBe(true);
        expect((barCount as any).hidden).toBe(false);
        expect((dlBtn as any).hidden).toBe(false);
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('enforces 3-col mobile / 4-col desktop WYSIWYG CSS parity, single-row 32px return bar, and Soft-Nav teardown cleanup', () => {
    // Desktop 4-col and Mobile 3-col grid rules (zero 1-column regression)
    expect(SHARE_CSS).toMatch(/\.tp-poster-ss-grid\s*\{\s*display:\s*grid;\s*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\);\s*gap:\s*0\.85rem 0\.72rem;/);
    expect(SHARE_CSS).toMatch(/\.tp-poster-ss-frame\[data-poster-cols="3"\]\s+\.tp-poster-ss-grid\s*\{\s*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\);\s*gap:\s*10px 8px;/);
    expect(SHARE_CSS).not.toContain('grid-template-columns: minmax(0, 1fr)');
    expect(SHARE_CSS).not.toContain('.tp-poster-ss-bar');
    expect(SHARE_CSS).not.toContain('.tp-poster-ss-hint');

    // Mobile 360px rhythm & bold unmistakable tier badges, counts, titles, quotes & NSFW pill
    expect(SHARE_CSS).toContain('.tp-poster-ss-frame { padding: 1rem 0.68rem 0.9rem; border-radius: 12px; }');
    expect(SHARE_CSS).toContain('.tp-poster-ss-title { font-size: 1.32rem; line-height: 1.24; }');
    expect(SHARE_CSS).toContain('.tp-poster-ss-subtitle { margin-top: 0.28rem; font-size: 0.82rem;');
    expect(SHARE_CSS).toContain('.tp-poster-ss-pill { min-height: 31px; padding: 0 0.74rem; border-radius: 9px; font-size: 0.92rem; font-weight: 800;');
    expect(SHARE_CSS).toContain('.tp-poster-ss-count { font-size: 0.86rem; font-weight: 700; color: var(--tp-ink-secondary); }');
    expect(SHARE_CSS).toContain('.tp-poster-ss-poster { border-radius: 7px; }');
    expect(SHARE_CSS).toContain('.tp-poster-ss-nsfw-pill { height: 26px; padding: 0 0.56rem; gap: 0.26rem; font-size: 0.7rem; }');
    expect(SHARE_CSS).toContain('.tp-poster-ss-quote { padding: 1.2rem 0.38rem 0.36rem; font-size: 0.7rem; font-weight: 600; line-height: 1.32; }');
    expect(SHARE_CSS).toContain('.tp-poster-ss-card-title { font-size: 0.82rem; font-weight: 700; line-height: 1.28; }');

    // Single-row 32px return bar visibility & mobile floating dock hide/restore
    expect(SHARE_CSS).toContain('[data-poster-studio][data-poster-screenshot-mode="true"] .tp-poster-bar-count');
    expect(SHARE_CSS).toContain('[data-poster-studio]:not([data-poster-screenshot-mode="true"]) [data-poster-screenshot-close] { display: none !important; }');
    expect(SHARE_CSS).toContain('.tp-poster-ss-close-btn {\n    box-sizing: border-box; height: var(--tp-ctrl-sm, 32px); min-height: var(--tp-ctrl-sm, 32px);');
    expect(SHARE_CSS).toContain('html.tp-poster-screenshot-active .site-header');

    // Soft-Nav teardown always clears tp-poster-screenshot-active so mobile dock can never stick hidden
    const softNavDomScript = renderSoftNavDomHelpersScript();
    expect(softNavDomScript).toMatch(/const teardownCurrentPage = [\s\S]*?document\.documentElement\.classList\.remove\('tp-poster-screenshot-active'\)/);
  });
});
