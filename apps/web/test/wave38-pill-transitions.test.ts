import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { PAGE_CSS, DISCOVER_CSS } from '../src/styles/content.js';
import { PROFILE_CSS } from '../src/styles/profile.js';
import { SOFT_NAV_CSS } from '../src/styles/soft-nav.js';

const HTML_HEADERS = { accept: 'text/html' };

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave38-pill-transitions-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

const waitMs = (ms = 30) => new Promise(resolve => setTimeout(resolve, ms));

interface SlideMeta {
  direction: string;
  className?: string;
  surface?: string;
  fromIndex?: number;
  toIndex?: number;
  reducedMotion: boolean;
  completed?: boolean;
}

interface TestWindowApi {
  __tpLastSlideMeta: SlideMeta | null;
  __tpPlayDirectionalSlide: (el: HappyElement, dir: string, meta?: Record<string, unknown>) => boolean;
  __tpSoftNavigate: (url: string, opts?: Record<string, unknown>) => Promise<boolean>;
  __tpMountPage: () => void;
  __tpTeardownCommentComposers?: () => void;
  __tpMountCommentComposers?: () => void;
}

function mockReducedMotion(win: Window, enabled: boolean) {
  win.matchMedia = ((query: string) => ({
    matches: enabled && query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof win.matchMedia;
}

describe('Wave 38 Outcome 3 — Liquid-Glass Pill Directional Slide+Fade Content Transitions', () => {
  it('enforces CSS ±16px 220ms curve, zero blur/scale/forwards fill-mode, global overflow-x: clip, and reduced-motion override', () => {
    expect(GLOBAL_STUDY_CSS).toContain('@keyframes tpSlideInFromRight { from { opacity: 0; transform: translate3d(16px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }');
    expect(GLOBAL_STUDY_CSS).toContain('@keyframes tpSlideInFromLeft { from { opacity: 0; transform: translate3d(-16px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }');
    expect(GLOBAL_STUDY_CSS).toMatch(/\.tp-slide-in-right\s*\{\s*animation:\s*tpSlideInFromRight\s+220ms\s+cubic-bezier\(0\.22,\s*1,\s*0\.36,\s*1\);\s*\}/);
    expect(GLOBAL_STUDY_CSS).toMatch(/\.tp-slide-in-left\s*\{\s*animation:\s*tpSlideInFromLeft\s+220ms\s+cubic-bezier\(0\.22,\s*1,\s*0\.36,\s*1\);\s*\}/);

    expect(GLOBAL_STUDY_CSS).toContain('from { opacity: 0; transform: translate3d(16px, 0, 0); }');
    expect(GLOBAL_STUDY_CSS).toContain('from { opacity: 0; transform: translate3d(-16px, 0, 0); }');
    expect(GLOBAL_STUDY_CSS).toMatch(/\.panel-slide-right\s*\{\s*animation:\s*panelSlideFromRight\s+220ms\s+cubic-bezier\(0\.22,\s*1,\s*0\.36,\s*1\);\s*\}/);
    expect(GLOBAL_STUDY_CSS).toMatch(/\.panel-slide-left\s*\{\s*animation:\s*panelSlideFromLeft\s+220ms\s+cubic-bezier\(0\.22,\s*1,\s*0\.36,\s*1\);\s*\}/);
    const panelSlideBlock = PROFILE_CSS.match(/@keyframes panelSlideFromRight[\s\S]*?\.panel-slide-left\s*\{[^}]*\}/)?.[0] || '';
    expect(panelSlideBlock).toContain('translate3d(16px, 0, 0)');
    expect(panelSlideBlock).toContain('translate3d(-16px, 0, 0)');
    expect(panelSlideBlock).not.toContain('0.42s');
    expect(panelSlideBlock).not.toContain('scale(');
    expect(panelSlideBlock).not.toContain('blur(');
    expect(panelSlideBlock).not.toMatch(/\b(?:forwards|both)\b/);
    expect(SOFT_NAV_CSS).not.toMatch(/tpSlideInFrom(?:Right|Left)[^;]*(?:forwards|both)/);

    expect(PAGE_CSS).toContain('html, body { overflow-x: clip; }');
    expect(PAGE_CSS).not.toContain('@media');
    expect(DISCOVER_CSS).not.toContain('html, body { overflow-x: clip; }');
    expect(GLOBAL_STUDY_CSS).toContain('html, body { overflow-x: clip; }');

    const reducedBlockMatch = GLOBAL_STUDY_CSS.match(/@media \(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\.panel-slide-left\s*\{\s*animation:\s*none\s*!important;\s*\}/);
    expect(reducedBlockMatch).not.toBeNull();
    expect(reducedBlockMatch?.[0]).toContain('.tp-slide-in-right');
    expect(reducedBlockMatch?.[0]).toContain('.tp-slide-in-left');
    expect(reducedBlockMatch?.[0]).toContain('.panel-slide-right');
    expect(reducedBlockMatch?.[0]).toContain('.panel-slide-left');
  });

  it('Home / 推荐 <-> 关注 slides directionally, ignores child animationend, cleans up on animationend + fallback timeout, and uses plain handle fallback', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const homeHtml = await (await app.request('/?tab=recommended', { headers: HTML_HEADERS })).text();
      const win = new Window({ url: 'http://localhost/?tab=recommended', width: 1440, height: 1200 });
      try {
        win.document.write(homeHtml);
        win.document.close();
        await waitMs(25);

        const doc = win.document;
        const winApi = win as unknown as TestWindowApi;
        const recTrigger = doc.querySelector('.header-space-tabs [data-discover-tab-switch="latest"]') as HappyElement;
        const folTrigger = doc.querySelector('.header-space-tabs [data-discover-tab-switch="following"]') as HappyElement;
        const recPanel = doc.querySelector('[data-tab-panel="latest"]') as HappyElement;
        const folPanel = doc.querySelector('[data-tab-panel="following"]') as HappyElement;
        const rail = doc.querySelector('.tp-discover-rail') as HappyElement;

        expect(recTrigger.classList.contains('is-active')).toBe(true);

        // 推荐 -> 关注 (index 0 -> 1 => tp-slide-in-right)
        folTrigger.click();
        expect(folPanel.classList.contains('tp-slide-in-right')).toBe(true);
        expect(folPanel.classList.contains('tp-slide-in-left')).toBe(false);
        expect(rail.classList.contains('tp-slide-in-right')).toBe(false);
        expect(winApi.__tpLastSlideMeta).toMatchObject({
          direction: 'right',
          className: 'tp-slide-in-right',
          surface: 'discover',
          fromIndex: 0,
          toIndex: 1,
          reducedMotion: false,
        });

        // Child animationend must NOT clean up parent panel class
        const child = doc.createElement('div');
        folPanel.appendChild(child);
        child.dispatchEvent(new win.Event('animationend', { bubbles: true }));
        expect(folPanel.classList.contains('tp-slide-in-right')).toBe(true);

        // Panel animationend cleans up immediately
        folPanel.dispatchEvent(new win.Event('animationend', { bubbles: true }));
        expect(folPanel.classList.contains('tp-slide-in-right')).toBe(false);
        expect(winApi.__tpLastSlideMeta?.completed).toBe(true);

        // 关注 -> 推荐 (index 1 -> 0 => tp-slide-in-left), verified with 300ms fallback timeout
        recTrigger.click();
        expect(recPanel.classList.contains('tp-slide-in-left')).toBe(true);
        expect(recPanel.classList.contains('tp-slide-in-right')).toBe(false);
        expect(winApi.__tpLastSlideMeta).toMatchObject({
          direction: 'left',
          className: 'tp-slide-in-left',
          surface: 'discover',
          fromIndex: 1,
          toIndex: 0,
        });

        await waitMs(330);
        expect(recPanel.classList.contains('tp-slide-in-left')).toBe(false);
        expect(winApi.__tpLastSlideMeta?.completed).toBe(true);

        // Verify follow toast fallback name omits '@' prefix
        win.fetch = vi.fn(async () => new Response(JSON.stringify({ ok: true, following: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })) as unknown as typeof win.fetch;
        const form = doc.createElement('form');
        form.setAttribute('data-follow-ajax-form', '');
        form.setAttribute('data-target-handle', 'sakura_plain');
        const btn = doc.createElement('button');
        btn.setAttribute('type', 'submit');
        btn.setAttribute('data-follow-toggle-btn', '');
        btn.setAttribute('data-target-handle', 'sakura_plain');
        btn.setAttribute('data-following', 'false');
        form.appendChild(btn);
        doc.body.appendChild(form);
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await waitMs(35);
        const toastMsg = doc.querySelector('#tp-global-toast [data-tp-toast-msg]')?.textContent || '';
        expect(toastMsg).toContain('sakura_plain');
        expect(toastMsg).not.toContain('@sakura_plain');
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('Local pills (/articles/:id continuous scroll-anchor 正文 <-> 回复 and /works/search directional 搜索 <-> 新建) behave cleanly', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const artHtml = await (await app.request('/articles/art-disco-1', { headers: HTML_HEADERS })).text();
      const wsHtml = await (await app.request('/works/search?from=library', { headers: HTML_HEADERS })).text();

      const artWin = new Window({ url: 'http://localhost/articles/art-disco-1', width: 1440, height: 900 });
      try {
        const scrollCalls: Array<{ top?: number; behavior?: string }> = [];
        artWin.scrollTo = ((arg1: unknown, arg2?: unknown) => {
          if (typeof arg1 === 'object' && arg1 !== null) scrollCalls.push(arg1 as { top?: number; behavior?: string });
          else scrollCalls.push({ top: Number(arg2) || 0, behavior: 'auto' });
        }) as typeof artWin.scrollTo;
        artWin.document.write(artHtml);
        artWin.document.close();
        await waitMs(25);

        const doc = artWin.document;
        const artBtn = doc.querySelector('.header-space-tabs [data-article-section-link="article"]') as HappyElement;
        const comBtn = doc.querySelector('.header-space-tabs [data-article-section-link="comments"]') as HappyElement;
        expect(doc.querySelector('[data-np-tab-panel="comments"]')).toBeNull();
        expect(doc.querySelector('#comments.tp-article-comments-section')).not.toBeNull();

        comBtn.click();
        expect(comBtn.classList.contains('is-active')).toBe(true);
        expect(comBtn.getAttribute('aria-current')).toBe('location');
        expect(artBtn.classList.contains('is-active')).toBe(false);
        expect(scrollCalls[scrollCalls.length - 1]?.behavior).toBe('smooth');

        artBtn.click();
        expect(artBtn.classList.contains('is-active')).toBe(true);
        expect(artBtn.getAttribute('aria-current')).toBe('location');
        expect(comBtn.classList.contains('is-active')).toBe(false);
        expect(scrollCalls[scrollCalls.length - 1]).toMatchObject({ top: 0, behavior: 'smooth' });
      } finally {
        await artWin.happyDOM.close();
      }

      const wsWin = new Window({ url: 'http://localhost/works/search?from=library', width: 1440, height: 900 });
      try {
        wsWin.document.write(wsHtml);
        wsWin.document.close();
        await waitMs(25);

        const doc = wsWin.document;
        const winApi = wsWin as unknown as TestWindowApi;
        const searchBtn = doc.querySelector('.header-space-tabs [data-ws-studio-tab="search"]') as HappyElement;
        const createBtn = doc.querySelector('.header-space-tabs [data-ws-studio-tab="create"]') as HappyElement;
        const searchPanel = doc.querySelector('[data-ws-panel="search"]') as HappyElement;
        const createPanel = doc.querySelector('[data-ws-panel="create"]') as HappyElement;

        createBtn.click();
        expect(createPanel.hidden).toBe(false);
        expect(createPanel.classList.contains('tp-slide-in-right')).toBe(true);
        expect(winApi.__tpLastSlideMeta).toMatchObject({ direction: 'right', surface: 'works-search', fromIndex: 1, toIndex: 2 });
        createPanel.dispatchEvent(new wsWin.Event('animationend', { bubbles: true }));
        expect(createPanel.classList.contains('tp-slide-in-right')).toBe(false);

        searchBtn.click();
        expect(searchPanel.hidden).toBe(false);
        expect(searchPanel.classList.contains('tp-slide-in-left')).toBe(true);
        expect(winApi.__tpLastSlideMeta).toMatchObject({ direction: 'left', surface: 'works-search', fromIndex: 2, toIndex: 1 });
        searchPanel.dispatchEvent(new wsWin.Event('animationend', { bubbles: true }));
        expect(searchPanel.classList.contains('tp-slide-in-left')).toBe(false);
      } finally {
        await wsWin.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('Soft-Nav same-family pills (我 -> 随笔 -> 库 -> 我) capture origin before optimistic header swap, unrelated routes fade-only, and comment hooks run', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const meHtml = await (await app.request('/@lin?tab=me', { headers: HTML_HEADERS })).text();
      const blogHtml = await (await app.request('/@lin?tab=blog', { headers: HTML_HEADERS })).text();
      const libHtml = await (await app.request('/@lin?tab=library', { headers: HTML_HEADERS })).text();
      const homeHtml = await (await app.request('/', { headers: HTML_HEADERS })).text();

      const pages: Record<string, string> = {
        '/@lin?tab=me': meHtml,
        '/@lin?tab=blog': blogHtml,
        '/@lin?tab=library': libHtml,
        '/': homeHtml,
      };

      const win = new Window({ url: 'http://localhost/@lin?tab=me', width: 1440, height: 900 });
      try {
        win.document.write(meHtml);
        win.document.close();
        await waitMs(25);

        const doc = win.document;
        const winApi = win as unknown as TestWindowApi;
        let teardownCalls = 0;
        let mountCalls = 0;
        winApi.__tpTeardownCommentComposers = () => { teardownCalls += 1; };
        winApi.__tpMountCommentComposers = () => { mountCalls += 1; };

        let resolveNext: ((r: Response) => void) | null = null;
        win.fetch = vi.fn((input: string) => {
          const key = String(input);
          if (key === '/@lin?tab=blog') {
            return new Promise<Response>(resolve => { resolveNext = resolve; });
          }
          return Promise.resolve(new Response(pages[key] ?? homeHtml, { status: 200, headers: { 'content-type': 'text/html' } }));
        }) as unknown as typeof win.fetch;

        // 1. Me (0) -> Blog (1): hold fetch pending so applyOptimisticHeaderState moves .is-active FIRST!
        const navPromise = winApi.__tpSoftNavigate('/@lin?tab=blog', { mode: 'push' });
        await waitMs(10);
        expect(doc.querySelector('.header-space-tabs [data-np-tab-btn="blog"]')?.classList.contains('is-active')).toBe(true);
        expect(doc.querySelector('.header-space-tabs [data-np-tab-btn="me"]')?.classList.contains('is-active')).toBe(false);

        resolveNext?.(new Response(blogHtml, { status: 200, headers: { 'content-type': 'text/html' } }));
        expect(await navPromise).toBe(true);

        const main = doc.querySelector('main.page-container') as HappyElement;
        expect(main.classList.contains('tp-slide-in-right')).toBe(true);
        expect(main.classList.contains('tp-soft-nav-entering')).toBe(false);
        expect(winApi.__tpLastSlideMeta).toMatchObject({ direction: 'right', surface: 'soft-nav', fromIndex: 0, toIndex: 1 });
        expect(teardownCalls).toBeGreaterThanOrEqual(2);
        expect(mountCalls).toBeGreaterThanOrEqual(1);

        // 2. Blog (1) -> Library (2) while previous slide is still active -> swaps cleanly to tp-slide-in-right
        await winApi.__tpSoftNavigate('/@lin?tab=library', { mode: 'push' });
        expect(main.classList.contains('tp-slide-in-right')).toBe(true);
        expect(winApi.__tpLastSlideMeta).toMatchObject({ direction: 'right', surface: 'soft-nav', fromIndex: 1, toIndex: 2 });

        // 3. Library (2) -> Me (0) -> tp-slide-in-left
        await winApi.__tpSoftNavigate('/@lin?tab=me', { mode: 'push' });
        expect(main.classList.contains('tp-slide-in-left')).toBe(true);
        expect(main.classList.contains('tp-slide-in-right')).toBe(false);
        expect(winApi.__tpLastSlideMeta).toMatchObject({ direction: 'left', surface: 'soft-nav', fromIndex: 2, toIndex: 0 });

        // Explicit __tpMountPage() tears down active slide class on main.page-container
        winApi.__tpMountPage();
        expect(main.classList.contains('tp-slide-in-left')).toBe(false);

        // 4. Unrelated route /@lin -> / uses calm fade-only (tp-soft-nav-entering) and cleans up
        await winApi.__tpSoftNavigate('/', { mode: 'push' });
        expect(main.classList.contains('tp-soft-nav-entering')).toBe(true);
        expect(main.classList.contains('tp-slide-in-right')).toBe(false);
        expect(main.classList.contains('tp-slide-in-left')).toBe(false);
        expect(winApi.__tpLastSlideMeta).toMatchObject({ direction: 'fade', surface: 'soft-nav' });
        main.dispatchEvent(new win.Event('animationend', { bubbles: true }));
        expect(main.classList.contains('tp-soft-nav-entering')).toBe(false);
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('disables all horizontal slides and fade animations instantly when prefers-reduced-motion: reduce is active', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const homeHtml = await (await app.request('/?tab=recommended', { headers: HTML_HEADERS })).text();
      const meHtml = await (await app.request('/@lin?tab=me', { headers: HTML_HEADERS })).text();
      const libHtml = await (await app.request('/@lin?tab=library', { headers: HTML_HEADERS })).text();
      const artHtml = await (await app.request('/articles/art-disco-1', { headers: HTML_HEADERS })).text();

      const win = new Window({ url: 'http://localhost/?tab=recommended', width: 360, height: 700 });
      mockReducedMotion(win, true);
      try {
        win.document.write(homeHtml);
        win.document.close();
        await waitMs(25);

        const doc = win.document;
        const winApi = win as unknown as TestWindowApi;

        const folBtn = doc.querySelector('.header-space-tabs [data-discover-tab-switch="following"]') as HappyElement;
        const folPanel = doc.querySelector('[data-tab-panel="following"]') as HappyElement;
        folBtn.click();
        expect(folPanel.style.display).toBe('');
        expect(folPanel.classList.contains('tp-slide-in-right')).toBe(false);
        expect(folPanel.classList.contains('tp-slide-in-left')).toBe(false);
        expect(winApi.__tpLastSlideMeta).toMatchObject({ direction: 'none', reducedMotion: true, surface: 'discover' });

        win.fetch = vi.fn(async (input: string) => {
          const u = String(input);
          const body = u.includes('tab=library') ? libHtml : (u.includes('/articles/') ? artHtml : meHtml);
          return new Response(body, { status: 200, headers: { 'content-type': 'text/html' } });
        }) as unknown as typeof win.fetch;

        await winApi.__tpSoftNavigate('/@lin?tab=me', { mode: 'push' });
        const main = doc.querySelector('main.page-container') as HappyElement;
        expect(main.classList.contains('tp-soft-nav-entering')).toBe(false);
        expect(main.classList.contains('tp-slide-in-right')).toBe(false);
        expect(winApi.__tpLastSlideMeta).toMatchObject({ direction: 'none', reducedMotion: true, surface: 'soft-nav' });

        await winApi.__tpSoftNavigate('/@lin?tab=library', { mode: 'push' });
        expect(main.classList.contains('tp-slide-in-right')).toBe(false);
        expect(main.classList.contains('tp-slide-in-left')).toBe(false);
        expect(main.classList.contains('tp-soft-nav-entering')).toBe(false);
        expect(winApi.__tpLastSlideMeta).toMatchObject({ direction: 'none', reducedMotion: true, surface: 'soft-nav' });

        await winApi.__tpSoftNavigate('/articles/art-disco-1', { mode: 'push' });
        const scrollCalls: Array<{ top?: number; behavior?: string }> = [];
        win.scrollTo = ((arg1: unknown, arg2?: unknown) => {
          if (typeof arg1 === 'object' && arg1 !== null) scrollCalls.push(arg1 as { top?: number; behavior?: string });
          else scrollCalls.push({ top: Number(arg2) || 0, behavior: 'auto' });
        }) as typeof win.scrollTo;
        const comBtn = doc.querySelector('.header-space-tabs [data-article-section-link="comments"]') as HappyElement;
        const commentsSection = doc.getElementById('comments') as HappyElement;
        expect(commentsSection).not.toBeNull();
        comBtn.click();
        expect(comBtn.classList.contains('is-active')).toBe(true);
        expect(scrollCalls[scrollCalls.length - 1]?.behavior).toBe('auto');
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });
});
