import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import {
  PILL_GHOST_FADE_MS,
  PILL_ITEM_FADE_MS,
  PILL_MORPH_DURATION_MS,
  PILL_MORPH_EASING,
} from '../src/client/soft-nav-pill-morph.js';

const HTML_HEADERS = { accept: 'text/html' };

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave-c-pill-morph-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

const waitMs = (ms = 35) => new Promise(resolve => setTimeout(resolve, ms));

interface PillLayoutSpec {
  pillLeft: number;
  pillWidth: number;
  pillHeight?: number;
  tabs: Array<{ left: number; width: number }>;
}

const makeRect = (left: number, width: number, top = 12, height = 38): DOMRect =>
  ({ x: left, y: top, left, top, right: left + width, bottom: top + height, width, height, toJSON: () => ({}) }) as DOMRect;

function installMockPillGeometry(win: Window, resolveSpec: (nav: HappyElement) => PillLayoutSpec | null) {
  const proto = win.HTMLElement.prototype as unknown as { getBoundingClientRect: () => DOMRect };
  const orig = proto.getBoundingClientRect;
  proto.getBoundingClientRect = function mockedRect(this: HappyElement): DOMRect {
    if (this.classList?.contains('header-space-tabs')) {
      const spec = resolveSpec(this);
      if (spec) return makeRect(spec.pillLeft, spec.pillWidth, 12, spec.pillHeight ?? 38);
    }
    if (this.classList?.contains('np-tab-trigger')) {
      const nav = this.closest('.header-space-tabs') as HappyElement | null;
      const spec = nav ? resolveSpec(nav) : null;
      const idx = nav ? Array.from(nav.querySelectorAll('.np-tab-trigger')).indexOf(this) : -1;
      if (spec && idx >= 0 && spec.tabs[idx]) return makeRect(spec.tabs[idx].left, spec.tabs[idx].width, 16, 30);
    }
    if (this.hasAttribute?.('data-liquid-glider')) {
      const nav = this.closest('.header-space-tabs') as HappyElement | null;
      const spec = nav ? resolveSpec(nav) : null;
      const w = parseFloat(this.style.width || '0');
      const m = /translate3d\(\s*([-\d.]+)px/.exec(this.style.transform || '');
      if (spec && w > 0) return makeRect(spec.pillLeft + (m ? parseFloat(m[1]) : 0), w, 16, 30);
    }
    return orig.call(this);
  };
}

interface RecordedAnimation {
  target: HappyElement;
  keyframes: Keyframe[];
  options: KeyframeAnimationOptions;
  cancelled: boolean;
  onfinish: (() => void) | null;
  oncancel: (() => void) | null;
  cancel: () => void;
  finish: () => void;
}

function installMockWaapi(win: Window): RecordedAnimation[] {
  const recorded: RecordedAnimation[] = [];
  (win.HTMLElement.prototype as unknown as { animate: unknown }).animate = function mockAnimate(
    this: HappyElement,
    keyframes: Keyframe[],
    options: KeyframeAnimationOptions,
  ) {
    const rec: RecordedAnimation = {
      target: this,
      keyframes,
      options,
      cancelled: false,
      onfinish: null,
      oncancel: null,
      cancel() { if (!rec.cancelled) { rec.cancelled = true; rec.oncancel?.(); } },
      finish() { if (!rec.cancelled) rec.onfinish?.(); },
    };
    recorded.push(rec);
    return rec;
  };
  return recorded;
}

interface SoftNavWindowApi {
  __tpSoftNav: {
    computePillMorphGeometry: (
      beforePillRect: { left: number; top: number; width: number; height: number },
      afterPillRect: { left: number; top: number; width: number; height: number },
      beforeActiveRect: { left: number; top: number; width: number; height: number } | null,
      afterGlider: { x: number; width: number } | null,
      afterBorderLeft: number,
    ) => { shouldMorphWidth: boolean; startPillLeft: number; fromGliderX: number | null; fromGliderW: number | null; shouldGlide: boolean };
    isPillMorphing: () => boolean;
    getLastPillMorph: () => Record<string, unknown> | null;
  };
  __tpSoftNavigate: (url: string, opts?: Record<string, unknown>) => Promise<boolean>;
}

describe('Wave C — Liquid-Glass Pill FLIP Morphing Animation', () => {
  it('emits shared centered FLIP geometry, retains origin active glyph on return links, runs WAAPI morph + outgoing/incoming cross-fade, and keeps ResizeObserver/resize live', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const libraryHtml = await (await app.request('/@lin?tab=library', { headers: HTML_HEADERS })).text();
      const addWorkHtml = await (await app.request('/works/search?from=library', { headers: HTML_HEADERS })).text();
      const settingsHtml = await (await app.request('/settings', { headers: HTML_HEADERS })).text();

      let resizedLibrary = false;
      const roCallbacks: Array<() => void> = [];
      const win = new Window({ url: 'http://localhost/works/search?from=library', width: 1440, height: 900 });
      (win as unknown as { ResizeObserver: unknown }).ResizeObserver = class FakeResizeObserver {
        cb: () => void;
        constructor(cb: () => void) { this.cb = cb; roCallbacks.push(cb); }
        observe() {}
        disconnect() { const i = roCallbacks.indexOf(this.cb); if (i >= 0) roCallbacks.splice(i, 1); }
      };
      const recordedAnims = installMockWaapi(win);
      installMockPillGeometry(win, (nav) => {
        const key = Array.from(nav.querySelectorAll('.np-tab-trigger')).map(el => el.getAttribute('data-np-tab-btn') || '').join('|');
        if (key === 'return|search|create') {
          return { pillLeft: 616.5, pillWidth: 207, tabs: [{ left: 621.5, width: 52 }, { left: 677, width: 70 }, { left: 750.5, width: 70 }] };
        }
        if (key === 'me|blog|library') {
          return resizedLibrary
            ? { pillLeft: 500, pillWidth: 210, tabs: [{ left: 506, width: 60 }, { left: 570, width: 74 }, { left: 648, width: 56 }] }
            : { pillLeft: 625.5, pillWidth: 189, tabs: [{ left: 630.5, width: 52 }, { left: 686, width: 70 }, { left: 759.5, width: 52 }] };
        }
        if (key === 'return|settings') {
          return { pillLeft: 643, pillWidth: 154, tabs: [{ left: 648, width: 70 }, { left: 722, width: 70 }] };
        }
        return null;
      });

      try {
        win.document.write(addWorkHtml);
        win.document.close();
        await waitMs(25);

        const doc = win.document;
        const winAny = win as unknown as SoftNavWindowApi;

        // 1. Verify actual emitted runtime geometry helper (Desktop + Mobile dock) & CSS tokens
        const desktopGeom = winAny.__tpSoftNav.computePillMorphGeometry(
          { left: 616.5, top: 12, width: 207, height: 38 },
          { left: 625.5, top: 12, width: 189, height: 38 },
          { left: 677, top: 16, width: 70, height: 30 },
          { x: 133, width: 52 },
          1,
        );
        expect(desktopGeom.shouldMorphWidth).toBe(true);
        expect(desktopGeom.startPillLeft).toBeCloseTo(616.5, 4);
        expect(desktopGeom.fromGliderX).toBeCloseTo(59.5, 4);
        expect(desktopGeom.startPillLeft + 1 + (desktopGeom.fromGliderX ?? 0)).toBeCloseTo(677, 4);

        const mobileGeom = winAny.__tpSoftNav.computePillMorphGeometry(
          { left: 144.6, top: 642, width: 166, height: 44 },
          { left: 163.6, top: 642, width: 128, height: 44 },
          { left: 254, top: 646, width: 48, height: 36 },
          { x: 63.4, width: 58 },
          1,
        );
        expect(mobileGeom.shouldMorphWidth).toBe(true);
        expect(mobileGeom.fromGliderX).toBeCloseTo(108.4, 4);
        expect(mobileGeom.startPillLeft + 1 + (mobileGeom.fromGliderX ?? 0)).toBeCloseTo(254, 4);

        expect(GLOBAL_STUDY_CSS).toContain('.site-nav.header-space-tabs.is-pill-morphing');
        expect(GLOBAL_STUDY_CSS).toContain('.header-space-tabs .tp-pill-ghost-layer');
        expect(GLOBAL_STUDY_CSS).toContain('tpPillItemCrossFade 140ms cubic-bezier(0.22, 1, 0.36, 1)');
        expect(GLOBAL_STUDY_CSS).toContain('tpPillGhostFadeOut 90ms cubic-bezier(0.22, 1, 0.36, 1)');
        expect(GLOBAL_STUDY_CSS).toContain('transform 240ms cubic-bezier(0.22, 1, 0.36, 1)');

        // 2. Click real SSR return link while fetch is held pending
        let resolveLibrary!: (res: Response) => void;
        win.fetch = vi.fn((input: string) =>
          String(input).startsWith('/@lin')
            ? new Promise<Response>(resolve => { resolveLibrary = resolve; })
            : Promise.resolve(new Response(settingsHtml, { status: 200, headers: { 'content-type': 'text/html' } })),
        ) as unknown as typeof win.fetch;

        const returnLibLink = doc.querySelector('.header-space-tabs [data-pill-return-link="works-search"]') as HappyElement;
        const searchTab = doc.querySelector('.header-space-tabs [data-np-tab-btn="search"]') as HappyElement;
        const gliderBefore = doc.querySelector('.header-space-tabs [data-liquid-glider]') as HappyElement;
        expect(returnLibLink).not.toBeNull();
        expect(searchTab.classList.contains('is-active')).toBe(true);

        const outgoingLabels = Array.from(doc.querySelectorAll('.header-space-tabs .np-tab-trigger')).map(el => (el.textContent || '').trim());
        returnLibLink.click();

        // Origin active marker (`搜索`) and glider remain untouched — ZERO competing optimistic animation!
        expect(searchTab.classList.contains('is-active')).toBe(true);
        expect(returnLibLink.classList.contains('is-active')).toBe(false);
        expect(doc.querySelector('.header-space-tabs')?.classList.contains('is-soft-nav-pending')).toBe(false);
        expect(gliderBefore.style.opacity).toBe('1');

        // 3. Resolve HTML -> single FLIP morph + inert outgoing ghost cross-fade + glider glide onto `库`
        recordedAnims.length = 0;
        resolveLibrary(new Response(libraryHtml, { status: 200, headers: { 'content-type': 'text/html' } }));
        await waitMs(25);

        const navAfter = doc.querySelector('.header-space-tabs') as HappyElement;
        const gliderAfter = navAfter.querySelector('[data-liquid-glider]') as HappyElement;
        const ghostLayer = navAfter.querySelector('[data-tp-pill-ghost]') as HappyElement | null;
        expect(navAfter.classList.contains('is-pill-morphing')).toBe(true);
        expect(winAny.__tpSoftNav.isPillMorphing()).toBe(true);

        expect(ghostLayer).not.toBeNull();
        expect(ghostLayer?.getAttribute('aria-hidden')).toBe('true');
        expect(ghostLayer?.querySelectorAll('a, button, .np-tab-trigger')).toHaveLength(0);
        expect(Array.from(ghostLayer?.querySelectorAll('.tp-pill-ghost-item') || []).map(el => el.textContent)).toEqual(outgoingLabels);
        expect(navAfter.querySelectorAll('.np-tab-trigger')).toHaveLength(3);

        const pillAnim = recordedAnims.find(a => a.target === navAfter);
        const gliderAnim = recordedAnims.find(a => a.target === gliderAfter);
        const ghostAnim = recordedAnims.find(a => a.target === ghostLayer);
        const itemAnims = recordedAnims.filter(a => a.target.classList?.contains('np-tab-trigger'));

        expect(pillAnim?.keyframes).toEqual([{ width: '207px' }, { width: '189px' }]);
        expect(pillAnim?.options).toMatchObject({ duration: PILL_MORPH_DURATION_MS, easing: PILL_MORPH_EASING, fill: 'none' });
        expect(String(gliderAnim?.keyframes[0]?.transform)).toContain('translate3d(60.5px, 0, 0)');
        expect(gliderAnim?.keyframes[0]?.width).toBe('70px');
        expect(String(gliderAnim?.keyframes[1]?.transform)).toContain('translate3d(134px, 0, 0)');
        expect(gliderAnim?.keyframes[1]?.width).toBe('52px');
        expect(ghostAnim?.keyframes).toEqual([{ opacity: 0.9 }, { opacity: 0 }]);
        expect(ghostAnim?.options).toMatchObject({ duration: PILL_GHOST_FADE_MS, easing: PILL_MORPH_EASING, fill: 'forwards' });
        expect(itemAnims).toHaveLength(3);
        for (const ia of itemAnims) {
          expect(ia.keyframes).toEqual([{ opacity: 0 }, { opacity: 1 }]);
          expect(ia.options).toMatchObject({ duration: PILL_ITEM_FADE_MS, easing: PILL_MORPH_EASING, fill: 'none' });
        }

        ghostAnim?.finish();
        expect(navAfter.querySelector('[data-tp-pill-ghost]')).toBeNull();

        pillAnim?.finish();
        expect(navAfter.classList.contains('is-pill-morphing')).toBe(false);
        expect(navAfter.style.width).toBe('');
        expect(navAfter.style.transition).toBe('');
        expect(winAny.__tpSoftNav.isPillMorphing()).toBe(false);

        // 4. Post-morph ResizeObserver callback MUST update glider cleanly (never stuck!)
        resizedLibrary = true;
        roCallbacks.forEach(cb => cb());
        await waitMs(30);
        expect(gliderAfter.style.width).toBe('56px');
        expect(gliderAfter.style.transform).toBe('translate3d(148px, 0, 0)');

        // 5. Mid-morph window resize cancels cleanly, clears ghost & inline styles
        resizedLibrary = false;
        recordedAnims.length = 0;
        await winAny.__tpSoftNavigate('/settings', { mode: 'push' });
        await waitMs(15);
        expect(winAny.__tpSoftNav.isPillMorphing()).toBe(true);
        const settingsNav = doc.querySelector('.header-space-tabs') as HappyElement;
        expect(settingsNav.querySelector('[data-tp-pill-ghost]')).not.toBeNull();

        win.dispatchEvent(new win.Event('resize'));
        await waitMs(25);
        expect(winAny.__tpSoftNav.isPillMorphing()).toBe(false);
        expect(settingsNav.classList.contains('is-pill-morphing')).toBe(false);
        expect(settingsNav.querySelector('[data-tp-pill-ghost]')).toBeNull();
        expect(settingsNav.style.width).toBe('');
        expect(settingsNav.style.transition).toBe('');
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  }, 20_000);

  it('handles Mobile dock CSS fallback + transitionend cleanup, nearly same-width cross-fade/glide, same-pill glide, and reduced-motion (cross-pill & enter)', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const libHtml = await (await app.request('/@lin?tab=library', { headers: HTML_HEADERS })).text();
      const meHtml = await (await app.request('/@lin?tab=me', { headers: HTML_HEADERS })).text();
      const workHtml = await (await app.request('/works/disco-elysium', { headers: HTML_HEADERS })).text();
      const homeHtml = await (await app.request('/', { headers: HTML_HEADERS })).text();
      const settingsHtml = await (await app.request('/settings', { headers: HTML_HEADERS })).text();

      const win = new Window({ url: 'http://localhost/@lin?tab=library', width: 360, height: 700 });
      (win.HTMLElement.prototype as unknown as { animate: undefined }).animate = undefined;
      installMockPillGeometry(win, (nav) => {
        const key = Array.from(nav.querySelectorAll('.np-tab-trigger')).map(el => el.getAttribute('data-np-tab-btn') || '').join('|');
        if (key === 'me|blog|library') {
          return { pillLeft: 144.6, pillWidth: 166, pillHeight: 44, tabs: [{ left: 149, width: 48 }, { left: 201, width: 58 }, { left: 263, width: 44 }] };
        }
        if (key === 'return|settings') {
          return { pillLeft: 163.6, pillWidth: 128, pillHeight: 44, tabs: [{ left: 168, width: 58 }, { left: 230, width: 58 }] };
        }
        if (key === 'latest|following') {
          // Nearly identical width to [ 空间 设置 ] (128.6px vs 128px, delta = 0.6px <= 1px)
          return { pillLeft: 163.3, pillWidth: 128.6, pillHeight: 44, tabs: [{ left: 167.7, width: 58 }, { left: 229.7, width: 58 }] };
        }
        return null;
      });

      try {
        win.document.write(libHtml);
        win.document.close();
        await waitMs(25);

        const doc = win.document;
        const winAny = win as unknown as SoftNavWindowApi;
        const pages: Record<string, string> = {
          '/settings': settingsHtml,
          '/': homeHtml,
          '/@lin?tab=me': meHtml,
          '/@lin?tab=library': libHtml,
          '/works/disco-elysium': workHtml,
        };
        win.fetch = vi.fn(async (input: string) =>
          new Response(pages[String(input)] ?? libHtml, { status: 200, headers: { 'content-type': 'text/html' } }),
        ) as unknown as typeof win.fetch;

        // 1. Mobile dock CSS fallback: Library (166px) -> Settings (128px) + transitionend cleanup
        await winAny.__tpSoftNavigate('/settings', { mode: 'push' });
        await waitMs(15);

        const settingsNav = doc.querySelector('.header-space-tabs') as HappyElement;
        const settingsGlider = settingsNav.querySelector('[data-liquid-glider]') as HappyElement;
        expect(settingsNav.classList.contains('is-pill-morphing')).toBe(true);
        expect(settingsNav.classList.contains('is-pill-items-fading')).toBe(true);
        expect(settingsGlider.classList.contains('is-pill-morph-glider')).toBe(true);
        expect(settingsNav.querySelector('[data-tp-pill-ghost]')).not.toBeNull();
        expect(settingsNav.style.width).toBe('128px');
        expect(settingsNav.style.transition).toContain(`width ${PILL_MORPH_DURATION_MS}ms ${PILL_MORPH_EASING}`);

        const endEv = new win.Event('transitionend', { bubbles: true });
        Object.defineProperty(endEv, 'propertyName', { value: 'width' });
        settingsNav.dispatchEvent(endEv);
        expect(settingsNav.classList.contains('is-pill-morphing')).toBe(false);
        expect(settingsNav.classList.contains('is-pill-items-fading')).toBe(false);
        expect(settingsGlider.classList.contains('is-pill-morph-glider')).toBe(false);
        expect(settingsNav.querySelector('[data-tp-pill-ghost]')).toBeNull();
        expect(settingsNav.style.width).toBe('');
        expect(settingsNav.style.transition).toBe('');

        // 2. Nearly same-width cross-pill: Settings (128px) -> Home (128.6px, delta 0.6px <= 1px)
        await winAny.__tpSoftNavigate('/', { mode: 'push' });
        await waitMs(15);

        const homeNav = doc.querySelector('.header-space-tabs') as HappyElement;
        const homeGlider = homeNav.querySelector('[data-liquid-glider]') as HappyElement;
        const nearSameMeta = winAny.__tpSoftNav.getLastPillMorph();
        expect(nearSameMeta?.shouldMorphWidth).toBe(false);
        expect(nearSameMeta?.itemsChanged).toBe(true);
        expect(nearSameMeta?.hasOutgoingGhost).toBe(true);
        expect(homeNav.classList.contains('is-pill-morphing')).toBe(false);
        expect(homeNav.style.width).toBe('');
        expect(homeNav.classList.contains('is-pill-items-fading')).toBe(true);

        if (nearSameMeta?.shouldGlide) {
          const gEnd = new win.Event('transitionend', { bubbles: true });
          Object.defineProperty(gEnd, 'propertyName', { value: 'transform' });
          homeGlider.dispatchEvent(gEnd);
        } else {
          homeNav.querySelector('.np-tab-trigger')?.dispatchEvent(new win.Event('animationend', { bubbles: true }));
        }
        expect(homeNav.classList.contains('is-pill-items-fading')).toBe(false);
        expect(homeNav.querySelector('[data-tp-pill-ghost]')).toBeNull();
        expect(winAny.__tpSoftNav.isPillMorphing()).toBe(false);

        // 3. Same-pill-structure popstate (Library -> Me): glides ONLY without item fade or ghost
        await winAny.__tpSoftNavigate('/@lin?tab=library', { mode: 'push' });
        await waitMs(350);
        await winAny.__tpSoftNavigate('/@lin?tab=me', { mode: 'pop' });
        await waitMs(15);

        const samePillMeta = winAny.__tpSoftNav.getLastPillMorph();
        expect(samePillMeta?.itemsChanged).toBe(false);
        expect(samePillMeta?.hasOutgoingGhost).toBe(false);
        expect(samePillMeta?.shouldMorphWidth).toBe(false);
        expect(samePillMeta?.shouldGlide).toBe(true);
        expect(doc.querySelector('.header-space-tabs')?.classList.contains('is-pill-items-fading')).toBe(false);
        expect(doc.querySelector('[data-tp-pill-ghost]')).toBeNull();
        await waitMs(350);

        // 4. prefers-reduced-motion: reduce -> instant 0ms swap on BOTH cross-pill morph & enter
        const origMatchMedia = win.matchMedia?.bind(win);
        win.matchMedia = ((query: string) => ({
          matches: query.includes('prefers-reduced-motion'),
          media: query,
          onchange: null,
          addEventListener: () => {},
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          dispatchEvent: () => false,
        })) as unknown as typeof win.matchMedia;

        await winAny.__tpSoftNavigate('/settings', { mode: 'push' });
        await waitMs(15);
        const reducedNav = doc.querySelector('.header-space-tabs') as HappyElement;
        expect(reducedNav.classList.contains('is-pill-morphing')).toBe(false);
        expect(reducedNav.classList.contains('is-pill-items-fading')).toBe(false);
        expect(reducedNav.querySelector('[data-tp-pill-ghost]')).toBeNull();
        expect(reducedNav.style.width).toBe('');
        expect(reducedNav.style.transition).toBe('');
        expect(winAny.__tpSoftNav.getLastPillMorph()).toMatchObject({ mode: 'reduced', reducedMotion: true, completed: true });

        await winAny.__tpSoftNavigate('/works/disco-elysium', { mode: 'push' });
        await waitMs(15);
        await winAny.__tpSoftNavigate('/@lin?tab=library', { mode: 'push' });
        await waitMs(15);
        const enteredNav = doc.querySelector('.header-space-tabs') as HappyElement;
        expect(enteredNav.classList.contains('is-pill-entering')).toBe(false);
        expect(enteredNav.querySelector('[data-tp-pill-ghost]')).toBeNull();
        expect(winAny.__tpSoftNav.getLastPillMorph()).toMatchObject({ mode: 'reduced', reducedMotion: true, completed: true });

        if (origMatchMedia) win.matchMedia = origMatchMedia;
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  }, 20_000);
});
