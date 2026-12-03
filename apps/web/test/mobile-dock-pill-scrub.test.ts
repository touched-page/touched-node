import { describe, expect, it, vi } from 'vitest';
import {
  Window,
  type HTMLElement as HappyElement,
  type HTMLInputElement as HappyInput,
  type HTMLTextAreaElement as HappyTextarea,
} from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';

const HTML_HEADERS = { accept: 'text/html' };

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/mobile-dock-scrub-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

const waitMs = (ms = 30) => new Promise(resolve => setTimeout(resolve, ms));

interface PillLayoutSpec {
  pillLeft: number;
  pillWidth: number;
  pillTop?: number;
  pillHeight?: number;
  tabs: Array<{ left: number; width: number }>;
}

const makeRect = (left: number, width: number, top = 642, height = 44): DOMRect =>
  ({ x: left, y: top, left, top, right: left + width, bottom: top + height, width, height, toJSON: () => ({}) }) as DOMRect;

function installMobileDockGeometry(win: Window) {
  const resolveSpec = (nav: HappyElement): PillLayoutSpec | null => {
    const key = Array.from(nav.querySelectorAll('.np-tab-trigger'))
      .map(el => el.getAttribute('data-np-tab-btn') || '')
      .join('|');
    if (key === 'return|search|create') {
      return {
        pillLeft: 153,
        pillWidth: 148,
        tabs: [
          { left: 158, width: 36 },
          { left: 196, width: 50 },
          { left: 248, width: 50 },
        ],
      };
    }
    if (key === 'return|general|curation|media') {
      return {
        pillLeft: 142,
        pillWidth: 170,
        tabs: [
          { left: 146, width: 32 },
          { left: 180, width: 42 },
          { left: 224, width: 42 },
          { left: 268, width: 42 },
        ],
      };
    }
    if (key === 'me|blog|library') {
      return {
        pillLeft: 160,
        pillWidth: 136,
        tabs: [
          { left: 164, width: 36 },
          { left: 202, width: 50 },
          { left: 254, width: 36 },
        ],
      };
    }
    if (key === 'return|settings' || key === 'return|topic' || key === 'latest|following') {
      return {
        pillLeft: 164,
        pillWidth: 128,
        tabs: [
          { left: 168, width: 58 },
          { left: 230, width: 58 },
        ],
      };
    }
    return null;
  };

  const proto = win.HTMLElement.prototype as unknown as { getBoundingClientRect: () => DOMRect };
  const orig = proto.getBoundingClientRect;
  proto.getBoundingClientRect = function mockedRect(this: HappyElement): DOMRect {
    if (this.classList?.contains('header-space-tabs')) {
      const spec = resolveSpec(this);
      if (spec) return makeRect(spec.pillLeft, spec.pillWidth, spec.pillTop ?? 642, spec.pillHeight ?? 44);
    }
    if (this.classList?.contains('np-tab-trigger')) {
      const nav = this.closest('.header-space-tabs') as HappyElement | null;
      const spec = nav ? resolveSpec(nav) : null;
      const idx = nav ? Array.from(nav.querySelectorAll('.np-tab-trigger')).indexOf(this) : -1;
      if (spec && idx >= 0 && spec.tabs[idx]) return makeRect(spec.tabs[idx].left, spec.tabs[idx].width, 646, 36);
    }
    if (this.hasAttribute?.('data-liquid-glider')) {
      const nav = this.closest('.header-space-tabs') as HappyElement | null;
      const spec = nav ? resolveSpec(nav) : null;
      const w = parseFloat(this.style.width || '0');
      const m = /translate3d\(\s*([-\d.]+)px/.exec(this.style.transform || '');
      if (spec && w > 0) return makeRect(spec.pillLeft + (m ? parseFloat(m[1]) : 0), w, 646, 36);
    }
    return orig.call(this);
  };
}

function makePointerEv(
  win: Window,
  type: string,
  opts: { pointerId?: number; pointerType?: string; clientX: number; clientY: number; button?: number },
) {
  const ev = new win.Event(type, { bubbles: true, cancelable: true }) as unknown as Record<string, unknown>;
  ev.pointerId = opts.pointerId ?? 1;
  ev.pointerType = opts.pointerType ?? 'touch';
  ev.clientX = opts.clientX;
  ev.clientY = opts.clientY;
  ev.button = opts.button ?? 0;
  ev.isPrimary = true;
  return ev as unknown as Event;
}

describe('Mobile Bottom Dock Glass-Pill Drag-to-Scrub & Redundant Title Cleanup', () => {
  it('1. Add Work Studio (/works/search): touch-drag 搜索 -> 库 tracks live highlight, prefetches, navigates via Soft-Nav with FLIP morph; quick tap & dragstart guard work', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const searchHtml = await (await app.request('/works/search?from=library', { headers: HTML_HEADERS })).text();
      const libHtml = await (await app.request('/@lin?tab=library', { headers: HTML_HEADERS })).text();

      const win = new Window({ url: 'http://localhost/works/search?from=library', width: 360, height: 700 });
      installMobileDockGeometry(win);
      const fetchCalls: string[] = [];
      let resolveLib!: (res: Response) => void;
      win.fetch = vi.fn((input: string) => {
        const urlStr = String(input);
        fetchCalls.push(urlStr);
        if (urlStr.startsWith('/@lin')) {
          return new Promise<Response>(resolve => {
            resolveLib = resolve;
          });
        }
        return Promise.resolve(new Response(libHtml, { status: 200, headers: { 'content-type': 'text/html' } }));
      }) as unknown as typeof win.fetch;

      try {
        win.document.write(searchHtml);
        win.document.close();
        await waitMs(20);

        const doc = win.document;
        const nav = doc.querySelector('.header-space-tabs') as HappyElement;
        const glider = nav.querySelector('[data-liquid-glider]') as HappyElement;
        const libLink = nav.querySelector('[data-pill-return-link="works-search"]') as HappyElement;
        const searchTab = nav.querySelector('[data-ws-studio-tab="search"]') as HappyElement;
        const createTab = nav.querySelector('[data-ws-studio-tab="create"]') as HappyElement;

        // Native HTML5 link drag is suppressed via draggable="false" + dragstart handler
        expect(libLink.getAttribute('draggable')).toBe('false');
        const dragEv = new win.Event('dragstart', { bubbles: true, cancelable: true });
        libLink.dispatchEvent(dragEv);
        expect(dragEv.defaultPrevented).toBe(true);

        // Quick tap on 新建 -> switches studio tab cleanly
        createTab.dispatchEvent(makePointerEv(win, 'pointerdown', { clientX: 272, clientY: 664 }));
        win.dispatchEvent(makePointerEv(win, 'pointerup', { clientX: 273, clientY: 664 }));
        createTab.click();
        expect(createTab.classList.contains('is-active')).toBe(true);
        expect((doc.querySelector('[data-ws-panel="create"]') as HappyElement).hidden).toBe(false);

        // Quick tap back to 搜索
        searchTab.click();
        expect(searchTab.classList.contains('is-active')).toBe(true);
        expect((doc.querySelector('[data-ws-panel="search"]') as HappyElement).hidden).toBe(false);

        // Touch-drag finger from 搜索 (220) -> 库 (174), overshooting slightly left to 150
        searchTab.dispatchEvent(makePointerEv(win, 'pointerdown', { clientX: 220, clientY: 664 }));
        win.dispatchEvent(makePointerEv(win, 'pointermove', { clientX: 208, clientY: 664 }));
        expect(nav.classList.contains('is-scrubbing')).toBe(true);
        expect(glider.classList.contains('is-scrubbing')).toBe(true);

        win.dispatchEvent(makePointerEv(win, 'pointermove', { clientX: 174, clientY: 664 }));
        expect(libLink.classList.contains('is-scrub-target')).toBe(true);
        expect(nav.classList.contains('has-scrub-other')).toBe(true);
        expect(glider.style.width).toBe('36px');
        // Proactive Soft-Nav prefetch started while finger hovered 库!
        expect(fetchCalls).toContain('/@lin?tab=library');

        // Release finger even slightly past nav left edge (150 < pillLeft 153)
        win.dispatchEvent(makePointerEv(win, 'pointerup', { clientX: 150, clientY: 664 }));
        expect(nav.classList.contains('is-scrubbing')).toBe(false);
        expect(libLink.classList.contains('is-scrub-target')).toBe(false);

        // Resolve Soft-Nav fetch -> navigates cleanly to /@lin?tab=library with FLIP pill morph!
        resolveLib(new Response(libHtml, { status: 200, headers: { 'content-type': 'text/html' } }));
        await waitMs(35);

        expect(win.location.pathname + win.location.search).toBe('/@lin?tab=library');
        const morphMeta = (win as unknown as { __tpSoftNav: { getLastPillMorph: () => Record<string, unknown> | null } }).__tpSoftNav.getLastPillMorph();
        expect(morphMeta).not.toBeNull();
        expect(morphMeta?.itemsChanged).toBe(true);
        expect(morphMeta?.shouldMorphWidth).toBe(true);
        expect(morphMeta?.shouldGlide).toBe(true);
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  }, 15_000);

  it('2. Work Editor (/@lin/works/:id/edit): scrubs 评价 -> 媒体, respects dirty guard on 评价 -> 库 with glider snap-back, cancels on vertical drag-off & pointercancel, and navigates when clean', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const editHtml = await (await app.request('/@lin/works/disco-elysium/edit', { headers: HTML_HEADERS })).text();
      const libHtml = await (await app.request('/@lin?tab=library&work=disco-elysium', { headers: HTML_HEADERS })).text();

      const win = new Window({ url: 'http://localhost/@lin/works/disco-elysium/edit', width: 360, height: 700 });
      installMobileDockGeometry(win);
      win.fetch = vi.fn(async () => new Response(libHtml, { status: 200, headers: { 'content-type': 'text/html' } })) as unknown as typeof win.fetch;

      try {
        win.document.write(editHtml);
        win.document.close();
        await waitMs(20);

        const doc = win.document;
        const nav = doc.querySelector('.header-space-tabs') as HappyElement;
        const glider = nav.querySelector('[data-liquid-glider]') as HappyElement;
        const libLink = nav.querySelector('[data-pill-return-link="work-edit"]') as HappyElement;
        const generalTab = nav.querySelector('[data-work-edit-tab="general"]') as HappyElement;
        const mediaTab = nav.querySelector('[data-work-edit-tab="media"]') as HappyElement;

        // Verify redundant .pn-edit-card-title is removed while sr-only H1 + Save button remain
        expect(doc.querySelector('.pn-edit-card-title')).toBeNull();
        expect(doc.querySelector('[data-work-edit-title-for]')).toBeNull();
        expect(doc.querySelector('.pn-edit-shell > h1.sr-only')).not.toBeNull();
        expect(doc.querySelector('.pn-edit-card-bar [data-work-edit-save-btn]')).not.toBeNull();

        // A. Vertical scroll gesture starting on dock (dy=24, dx=4) must NOT engage scrub
        generalTab.dispatchEvent(makePointerEv(win, 'pointerdown', { clientX: 200, clientY: 664 }));
        win.dispatchEvent(makePointerEv(win, 'pointermove', { clientX: 204, clientY: 640 }));
        expect(nav.classList.contains('is-scrubbing')).toBe(false);
        win.dispatchEvent(makePointerEv(win, 'pointerup', { clientX: 204, clientY: 640 }));

        // B. Horizontal scrub 评价 -> 媒体 switches tab cleanly
        generalTab.dispatchEvent(makePointerEv(win, 'pointerdown', { clientX: 200, clientY: 664 }));
        win.dispatchEvent(makePointerEv(win, 'pointermove', { clientX: 245, clientY: 664 }));
        win.dispatchEvent(makePointerEv(win, 'pointermove', { clientX: 288, clientY: 664 }));
        expect(mediaTab.classList.contains('is-scrub-target')).toBe(true);
        win.dispatchEvent(makePointerEv(win, 'pointerup', { clientX: 288, clientY: 664 }));
        expect(mediaTab.classList.contains('is-active')).toBe(true);
        expect((doc.querySelector('[data-work-edit-panel="media"]') as HappyElement).hidden).toBe(false);

        // Switch back to 评价 via scrub
        mediaTab.dispatchEvent(makePointerEv(win, 'pointerdown', { clientX: 288, clientY: 664 }));
        win.dispatchEvent(makePointerEv(win, 'pointermove', { clientX: 200, clientY: 664 }));
        win.dispatchEvent(makePointerEv(win, 'pointerup', { clientX: 200, clientY: 664 }));
        expect(generalTab.classList.contains('is-active')).toBe(true);
        expect((doc.querySelector('[data-work-edit-panel="general"]') as HappyElement).hidden).toBe(false);

        // C. Vertical drag-off (> 72px above pill) cancels cleanly without navigating
        generalTab.dispatchEvent(makePointerEv(win, 'pointerdown', { clientX: 200, clientY: 664 }));
        win.dispatchEvent(makePointerEv(win, 'pointermove', { clientX: 162, clientY: 664 }));
        expect(libLink.classList.contains('is-scrub-target')).toBe(true);
        win.dispatchEvent(makePointerEv(win, 'pointermove', { clientX: 162, clientY: 540 }));
        expect(libLink.classList.contains('is-scrub-target')).toBe(false);
        win.dispatchEvent(makePointerEv(win, 'pointerup', { clientX: 162, clientY: 540 }));
        expect(win.location.pathname).toBe('/@lin/works/disco-elysium/edit');
        expect(generalTab.classList.contains('is-active')).toBe(true);

        // D. pointercancel restores active glider without navigating
        generalTab.dispatchEvent(makePointerEv(win, 'pointerdown', { clientX: 200, clientY: 664 }));
        win.dispatchEvent(makePointerEv(win, 'pointermove', { clientX: 162, clientY: 664 }));
        win.dispatchEvent(makePointerEv(win, 'pointercancel', { clientX: 162, clientY: 664 }));
        expect(nav.classList.contains('is-scrubbing')).toBe(false);
        expect(glider.style.transform).toContain('38px');

        // E. Dirty Work Editor: dragging 评价 -> 库 opens unsaved-changes dialog AND snaps glider back to 评价!
        const noteInput = doc.querySelector('textarea[name="note"]') as unknown as HappyTextarea;
        noteInput.value = '临时未保存评价';
        noteInput.dispatchEvent(new win.Event('input', { bubbles: true }));

        generalTab.dispatchEvent(makePointerEv(win, 'pointerdown', { clientX: 200, clientY: 664 }));
        win.dispatchEvent(makePointerEv(win, 'pointermove', { clientX: 162, clientY: 664 }));
        win.dispatchEvent(makePointerEv(win, 'pointerup', { clientX: 162, clientY: 664 }));

        const confirmDlg = doc.getElementById('pn-edit-confirm-dialog') as unknown as {
          hasAttribute: (k: string) => boolean;
          _pendingLeaveHref?: string | null;
        };
        expect(confirmDlg.hasAttribute('open')).toBe(true);
        expect(confirmDlg._pendingLeaveHref).toBe('/@lin?tab=library&work=disco-elysium');
        expect(win.location.pathname).toBe('/@lin/works/disco-elysium/edit');
        // Glider snapped back to 评价 (x=38), NOT stuck over 库 (x=4)!
        expect(glider.style.transform).toContain('38px');

        // Cancel dialog, restore clean note, then drag 评价 -> 库 navigates via Soft-Nav!
        (doc.querySelector('[data-confirm-cancel]') as HappyElement).click();
        noteInput.value = noteInput.defaultValue;
        noteInput.dispatchEvent(new win.Event('input', { bubbles: true }));

        generalTab.dispatchEvent(makePointerEv(win, 'pointerdown', { clientX: 200, clientY: 664 }));
        win.dispatchEvent(makePointerEv(win, 'pointermove', { clientX: 162, clientY: 664 }));
        win.dispatchEvent(makePointerEv(win, 'pointerup', { clientX: 162, clientY: 664 }));
        await waitMs(40);
        expect(win.location.pathname + win.location.search).toBe('/@lin?tab=library&work=disco-elysium');
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  }, 15_000);

  it('3. Uniform scrub across Space ([ 我 随笔 库 ]), Discover ([ 推荐 关注 ]), Settings ([ 空间 设置 ]) + redundant mobile Settings H1 removed', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      // A. Discover `/` ([ 推荐 关注 ]) runs data-discover-tab-switch properly on scrub
      const discHtml = await (await app.request('/?tab=recommended', { headers: HTML_HEADERS })).text();
      const discWin = new Window({ url: 'http://localhost/?tab=recommended', width: 360, height: 700 });
      installMobileDockGeometry(discWin);
      try {
        discWin.document.write(discHtml);
        discWin.document.close();
        await waitMs(20);
        const nav = discWin.document.querySelector('.header-space-tabs') as HappyElement;
        const recTab = nav.querySelector('[data-discover-tab-switch="latest"]') as HappyElement;
        const folTab = nav.querySelector('[data-discover-tab-switch="following"]') as HappyElement;
        expect(recTab.classList.contains('is-active')).toBe(true);

        recTab.dispatchEvent(makePointerEv(discWin, 'pointerdown', { clientX: 196, clientY: 664 }));
        discWin.dispatchEvent(makePointerEv(discWin, 'pointermove', { clientX: 258, clientY: 664 }));
        discWin.dispatchEvent(makePointerEv(discWin, 'pointerup', { clientX: 258, clientY: 664 }));

        expect(folTab.classList.contains('is-active')).toBe(true);
        expect(discWin.location.search).toContain('tab=following');
        const persToggle = discWin.document.querySelector('[data-personalization-toggle]') as HappyElement | null;
        if (persToggle) expect(persToggle.hidden).toBe(true);
      } finally {
        await discWin.happyDOM.close();
      }

      // B. Space `/@lin?tab=me` ([ 我 随笔 库 ]) scrubs cleanly from 我 -> 库
      const spaceHtml = await (await app.request('/@lin?tab=me', { headers: HTML_HEADERS })).text();
      const spaceWin = new Window({ url: 'http://localhost/@lin?tab=me', width: 360, height: 700 });
      installMobileDockGeometry(spaceWin);
      try {
        spaceWin.document.write(spaceHtml);
        spaceWin.document.close();
        await waitMs(20);
        const nav = spaceWin.document.querySelector('.header-space-tabs') as HappyElement;
        const meTab = nav.querySelector('[data-np-tab-btn="me"]') as HappyElement;
        const libTab = nav.querySelector('[data-np-tab-btn="library"]') as HappyElement;
        expect(meTab.classList.contains('is-active')).toBe(true);

        meTab.dispatchEvent(makePointerEv(spaceWin, 'pointerdown', { clientX: 182, clientY: 664 }));
        spaceWin.dispatchEvent(makePointerEv(spaceWin, 'pointermove', { clientX: 272, clientY: 664 }));
        spaceWin.dispatchEvent(makePointerEv(spaceWin, 'pointerup', { clientX: 272, clientY: 664 }));

        expect(libTab.classList.contains('is-active')).toBe(true);
        expect((spaceWin.document.querySelector('[data-np-tab-panel="library"]') as HappyElement).style.display).toBe('');
      } finally {
        await spaceWin.happyDOM.close();
      }

      // C. Settings `/settings` ([ 空间 设置 ]): removes redundant mobile Overview H1, keeps subbar, and scrubs 设置 -> 空间 cleanly (including dirty guard)
      const settingsHtml = await (await app.request('/settings', { headers: HTML_HEADERS })).text();
      const setWin = new Window({ url: 'http://localhost/settings', width: 360, height: 700 });
      installMobileDockGeometry(setWin);
      setWin.fetch = vi.fn(async () => new Response(spaceHtml, { status: 200, headers: { 'content-type': 'text/html' } })) as unknown as typeof setWin.fetch;
      try {
        setWin.document.write(settingsHtml);
        setWin.document.close();
        await waitMs(20);

        const doc = setWin.document;
        expect(doc.querySelector('.tp-settings-mob-home-title')).toBeNull();
        expect(doc.querySelector('.tp-settings-mob-home-head')).toBeNull();
        expect(doc.querySelector('.tp-settings-shell > h1.sr-only')).not.toBeNull();
        expect(doc.querySelector('.tp-settings-mob-account-card')).not.toBeNull();
        expect(doc.querySelector('[data-settings-mob-subbar] [data-settings-mob-back]')).not.toBeNull();
        expect(doc.querySelector('[data-settings-mob-subbar] [data-settings-mob-save]')).not.toBeNull();

        const nav = doc.querySelector('.header-space-tabs') as HappyElement;
        const glider = nav.querySelector('[data-liquid-glider]') as HappyElement;
        const currentSettings = nav.querySelector('[data-settings-pill-current]') as HappyElement;

        // Dirty Settings profile blocks leaving & snaps glider back to 设置
        const nameInput = doc.querySelector('[data-settings-profile-form] input[name="displayName"]') as unknown as HappyInput;
        nameInput.value = '未保存昵称';
        nameInput.dispatchEvent(new setWin.Event('input', { bubbles: true }));

        currentSettings.dispatchEvent(makePointerEv(setWin, 'pointerdown', { clientX: 258, clientY: 664 }));
        setWin.dispatchEvent(makePointerEv(setWin, 'pointermove', { clientX: 196, clientY: 664 }));
        setWin.dispatchEvent(makePointerEv(setWin, 'pointerup', { clientX: 196, clientY: 664 }));
        expect(doc.getElementById('pn-edit-confirm-dialog')?.hasAttribute('open')).toBe(true);
        expect(setWin.location.pathname).toBe('/settings');
        expect(glider.style.transform).toContain('66px');

        // Clean Settings scrubs 设置 -> 空间 cleanly via Soft-Nav!
        (doc.querySelector('[data-confirm-cancel]') as HappyElement).click();
        doc.querySelector('[data-settings-profile-form]')?.removeAttribute('data-form-dirty');
        currentSettings.dispatchEvent(makePointerEv(setWin, 'pointerdown', { clientX: 258, clientY: 664 }));
        setWin.dispatchEvent(makePointerEv(setWin, 'pointermove', { clientX: 196, clientY: 664 }));
        setWin.dispatchEvent(makePointerEv(setWin, 'pointerup', { clientX: 196, clientY: 664 }));
        await waitMs(40);
        expect(setWin.location.pathname).toBe('/@lin');
      } finally {
        await setWin.happyDOM.close();
      }

      // CSS tokens for live scrub highlight & reduced-motion guard exist in GLOBAL_STUDY_CSS
      expect(GLOBAL_STUDY_CSS).toContain('.header-space-tabs.is-scrubbing .np-tab-trigger.is-scrub-target');
      expect(GLOBAL_STUDY_CSS).toContain('.header-space-tabs .liquid-nav-glider.is-scrubbing');
      expect(GLOBAL_STUDY_CSS).toContain('-webkit-user-drag: none;');
    } finally {
      cleanup();
    }
  }, 15_000);
});
