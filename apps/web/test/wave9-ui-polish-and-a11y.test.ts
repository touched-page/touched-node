import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement, type HTMLSelectElement as HappySelect } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS, getAppJs } from '../src/index.js';
import { createStaticRuntimeConfig } from '../src/client/runtime-config.js';
import { renderLibraryWorkbenchSetup } from '../src/client/library-workbench-setup.js';
import { renderLibraryWorkbenchEvents, renderLibraryWorkbenchFilters } from '../src/client/library-workbench-events.js';
import { buildSoftNavSkeletonHtml, SOFT_NAV_SKELETON_TEMPLATES } from '../src/client/soft-nav-skeletons.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave9-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function relativeLuminance(r: number, g: number, b: number): number {
  const lin = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function contrastRatio(fg: [number, number, number], bg: [number, number, number]): number {
  const l1 = relativeLuminance(...fg);
  const l2 = relativeLuminance(...bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe('Wave 9 — Sidebar Column Alignment, Custom Select A11y/Contrast/Width, Skeleton Parity, OAuth Pill & Uniform Tier Rows', () => {
  it('Item 2: Desktop Library & Posts sidebars align Row 1 & Row 2 controls pixel-for-pixel (0.0px inset delta)', async () => {
    // Shared sidebar header removes asymmetric 0.14rem padding and locks integer 12px sidebar padding
    expect(GLOBAL_STUDY_CSS).toContain('padding: 0.72rem 0.75rem 0.58rem;');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-sidebar-header {\n    display: flex; flex-direction: column; gap: 0.52rem; padding: 0;');
    expect(GLOBAL_STUDY_CSS).not.toContain('padding: 0 0.14rem;');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-sidebar-toprow {\n    width: 100%; box-sizing: border-box;');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-sidebar-searchrow {\n    position: relative; width: 100%; box-sizing: border-box;');

    // All three right-aligned 32x32 sidebar square buttons explicitly reset box-sizing, padding, and margin
    expect(GLOBAL_STUDY_CSS).toContain('.pn-filter-trigger {\n    position: relative; box-sizing: border-box; width: 32px; height: 32px; padding: 0; margin: 0; flex-shrink: 0;');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-sidebar-add-btn {\n    box-sizing: border-box; width: 32px; height: 32px; padding: 0; margin: 0; border-radius: 8px; flex-shrink: 0;');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-sidebar-ghost-btn {\n    box-sizing: border-box; width: 32px; height: 32px; padding: 0; margin: 0; border-radius: 8px; flex-shrink: 0;');
    expect(GLOBAL_STUDY_CSS).toContain('margin-right: -0.75rem;\n      padding-right: 0.75rem;');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-sidebar-scroll::-webkit-scrollbar {\n      width: 4px;');
    expect(GLOBAL_STUDY_CSS).toContain('@supports not selector(::-webkit-scrollbar)');

    // Verify SSR structure on both Library and Posts tabs keeps Row 1 & Row 2 right icons inside .pn-sidebar-header
    const env = createIsolatedApp('lin');
    try {
      const libRes = await env.app.request('/@lin?tab=library');
      expect(libRes.status).toBe(200);
      const libHtml = await libRes.text();
      const libWin = new Window({ url: 'http://localhost/@lin?tab=library' });
      try {
        libWin.document.write(libHtml);
        const libHead = libWin.document.querySelector('.pn-sidebar:not(.tp-blog-time-rail) > .pn-sidebar-header');
        expect(libHead?.querySelector('.pn-sidebar-toprow .pn-sidebar-add-btn')).not.toBeNull();
        expect(libHead?.querySelector('.pn-sidebar-searchrow .pn-filter-trigger')).not.toBeNull();
      } finally {
        await libWin.happyDOM.close();
      }

      const blogRes = await env.app.request('/@lin?tab=blog');
      expect(blogRes.status).toBe(200);
      const blogHtml = await blogRes.text();
      const blogWin = new Window({ url: 'http://localhost/@lin?tab=blog' });
      try {
        blogWin.document.write(blogHtml);
        const blogHead = blogWin.document.querySelector('.tp-blog-time-rail > .pn-sidebar-header');
        expect(blogHead?.querySelector('.pn-sidebar-toprow [data-blog-sidebar-toggle].pn-sidebar-ghost-btn')).not.toBeNull();
        expect(blogHead?.querySelector('.pn-sidebar-searchrow .pn-filter-trigger')).not.toBeNull();
      } finally {
        await blogWin.happyDOM.close();
      }
    } finally {
      env.cleanup();
    }
  });

  it('Item 5: .tp-custom-select supports full keyboard navigation, focus return, WCAG AA Light contrast, and full-width popover tracking', async () => {
    // 1. Static CSS: no 280px cap, visible focus rings, and Light-theme WCAG AA contrast (>= 4.5:1)
    expect(GLOBAL_STUDY_CSS).toContain('min-width: max(100%, 208px); max-width: calc(100vw - 24px);');
    expect(GLOBAL_STUDY_CSS).not.toContain('min-width: max(100%, 208px); max-width: 280px;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-select-trigger:focus-visible {');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-select-option:focus-visible,\n  .tp-select-option.is-focused {');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-select-option {\n    color: #334155;\n  }');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-select-option.is-selected {\n    background: rgba(37, 99, 235, 0.12); color: #1D4ED8; font-weight: 700;\n  }');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-select-option.is-selected .tp-select-check {\n    color: #1D4ED8;\n  }');

    // Verify exact WCAG contrast ratios for Light selected (#1D4ED8 over 12% #2563EB on #FFFFFF) and unselected (#334155 on #FFFFFF)
    const selectedBg: [number, number, number] = [
      Math.round(255 * 0.88 + 37 * 0.12),
      Math.round(255 * 0.88 + 99 * 0.12),
      Math.round(255 * 0.88 + 235 * 0.12),
    ];
    expect(contrastRatio([29, 78, 216], selectedBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio([51, 65, 85], [255, 255, 255])).toBeGreaterThanOrEqual(4.5);

    // Full app JS still parses cleanly
    expect(() => new Function(getAppJs())).not.toThrow();

    // 2. Runtime happy-dom verification of keyboard navigation, Escape/Tab close, focus restoration & trigger width tracking
    const win = new Window({ url: 'https://example.com/settings' });
    try {
      const doc = win.document;
      doc.body.innerHTML = `
        <div class="tp-field" id="main-field">
          <select id="demo-sel" data-tp-select>
            <option value="alpha">Alpha</option>
            <option value="beta" selected>Beta</option>
            <option value="gamma">Gamma</option>
          </select>
        </div>
        <dialog id="dlg">
          <select id="dlg-sel" data-tp-select>
            <option value="one" selected>One</option>
            <option value="two">Two</option>
          </select>
        </dialog>
      `;

      const cfg = createStaticRuntimeConfig();
      const script = [
        'const TP_CFG = { locale: "zh-CN", currentUserHandle: "lin", i18nStrings: {} };',
        'const tpDeferInitToMount = true;',
        'const shouldBlurNsfwClient = () => false;',
        'const applyTopicStudioFilters = () => {};',
        'const syncTopicStudioState = () => {};',
        renderLibraryWorkbenchSetup(cfg),
        renderLibraryWorkbenchEvents(cfg),
        'document.addEventListener("click", (e) => {',
        renderLibraryWorkbenchFilters(cfg),
        '});',
        'return { initCustomSelects, rebuildCustomSelectMenu, closeAllCustomSelects, openCustomSelect };',
      ].join('\n');

      let fakeInnerWidth = 1440;
      const fakeWin = {
        get innerWidth() {
          return fakeInnerWidth;
        },
        innerHeight: 900,
        addEventListener: win.addEventListener.bind(win),
        removeEventListener: win.removeEventListener.bind(win),
      };

      const api = new Function('window', 'document', 'location', 'history', 'fetch', script)(
        fakeWin,
        doc,
        win.location,
        win.history,
        vi.fn(),
      );

      api.initCustomSelects();

      const sel = doc.getElementById('demo-sel') as unknown as HappySelect;
      const wrap = doc.querySelector('#main-field .tp-custom-select') as unknown as HappyElement;
      const trig = wrap.querySelector('.tp-select-trigger') as unknown as HappyElement;
      const pop = wrap.querySelector('.tp-select-popover') as unknown as HappyElement;

      const rectOf = (left: number, top: number, width: number, height: number) => ({
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
        x: left,
        y: top,
        toJSON: () => ({}),
      });
      trig.getBoundingClientRect = () => rectOf(120, 200, 560, 36) as DOMRect;

      expect(pop.querySelectorAll('.tp-select-option').length).toBe(3);

      const dispatchKey = (target: HappyElement, key: string, shiftKey = false) => {
        const evt = new win.KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
        target.dispatchEvent(evt as unknown as Event);
        return evt;
      };

      // A. ArrowDown on trigger opens popover, tracks full 560px trigger width (not capped at 280px), and focuses selected option ("beta")
      trig.focus();
      const openEvt = dispatchKey(trig, 'ArrowDown');
      expect(openEvt.defaultPrevented).toBe(true);
      expect(wrap.classList.contains('is-open')).toBe(true);
      expect(trig.getAttribute('aria-expanded')).toBe('true');
      expect(pop.hidden).toBe(false);
      expect(pop.parentElement).toBe(doc.body);
      expect(pop.style.width).toBe('560px');

      const opts = () => Array.from(pop.querySelectorAll('.tp-select-option')) as unknown as HappyElement[];
      expect(doc.activeElement).toBe(opts()[1]);
      expect(opts()[1].classList.contains('is-focused')).toBe(true);

      // B. ArrowDown -> End -> Home -> ArrowUp wrap navigation
      dispatchKey(opts()[1], 'ArrowDown');
      expect(doc.activeElement).toBe(opts()[2]);
      expect(opts()[2].classList.contains('is-focused')).toBe(true);

      dispatchKey(opts()[2], 'ArrowDown');
      expect(doc.activeElement).toBe(opts()[0]);

      dispatchKey(opts()[0], 'End');
      expect(doc.activeElement).toBe(opts()[2]);

      dispatchKey(opts()[2], 'Home');
      expect(doc.activeElement).toBe(opts()[0]);

      dispatchKey(opts()[0], 'ArrowUp');
      expect(doc.activeElement).toBe(opts()[2]);

      // C. Enter selects focused option ("gamma"), dispatches change, closes popover, returns popover to wrap & focus to trigger
      const onChange = vi.fn();
      sel.addEventListener('change', onChange);
      dispatchKey(opts()[2], 'Enter');
      expect(sel.value).toBe('gamma');
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(wrap.classList.contains('is-open')).toBe(false);
      expect(pop.hidden).toBe(true);
      expect(pop.parentElement).toBe(wrap);
      expect(trig.getAttribute('aria-expanded')).toBe('false');
      expect(doc.activeElement).toBe(trig);

      // D. Space opens popover & Escape closes it without changing value, returning focus to trigger
      dispatchKey(trig, ' ');
      expect(wrap.classList.contains('is-open')).toBe(true);
      expect(doc.activeElement).toBe(opts()[2]);
      dispatchKey(opts()[2], 'Escape');
      expect(wrap.classList.contains('is-open')).toBe(false);
      expect(pop.hidden).toBe(true);
      expect(sel.value).toBe('gamma');
      expect(doc.activeElement).toBe(trig);

      // E. Space inside popover selects focused option ("alpha")
      dispatchKey(trig, 'Enter');
      dispatchKey(opts()[2], 'Home');
      dispatchKey(opts()[0], ' ');
      expect(sel.value).toBe('alpha');
      expect(onChange).toHaveBeenCalledTimes(2);
      expect(doc.activeElement).toBe(trig);

      // F. Tab inside portaled popover closes popover without stranding it in document.body and does not preventDefault
      dispatchKey(trig, 'ArrowDown');
      expect(pop.parentElement).toBe(doc.body);
      const tabEvt = dispatchKey(opts()[0], 'Tab');
      expect(tabEvt.defaultPrevented).toBe(false);
      expect(wrap.classList.contains('is-open')).toBe(false);
      expect(pop.hidden).toBe(true);
      expect(pop.parentElement).toBe(wrap);

      // G. Mobile 360px clamps popover width safely to vw - 24 = 336px
      fakeInnerWidth = 360;
      trig.getBoundingClientRect = () => rectOf(8, 200, 350, 36) as DOMRect;
      dispatchKey(trig, 'ArrowDown');
      expect(pop.style.width).toBe('336px');
      dispatchKey(opts()[0], 'Escape');

      // H. In-place popover inside <dialog> (non-portaled) also supports keyboard selection & Escape
      const dlgSel = doc.getElementById('dlg-sel') as unknown as HappySelect;
      const dlgWrap = doc.querySelector('#dlg .tp-custom-select') as unknown as HappyElement;
      const dlgTrig = dlgWrap.querySelector('.tp-select-trigger') as unknown as HappyElement;
      const dlgPop = dlgWrap.querySelector('.tp-select-popover') as unknown as HappyElement;
      dispatchKey(dlgTrig, 'ArrowDown');
      expect(dlgPop.parentElement).toBe(dlgWrap);
      expect(dlgPop.hidden).toBe(false);
      const dlgOpts = Array.from(dlgPop.querySelectorAll('.tp-select-option')) as unknown as HappyElement[];
      dispatchKey(dlgOpts[0], 'ArrowDown');
      dispatchKey(dlgOpts[1], 'Enter');
      expect(dlgSel.value).toBe('two');
      expect(dlgPop.hidden).toBe(true);
      expect(doc.activeElement).toBe(dlgTrig);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('Item 6: Soft-Nav Profile skeleton centers its responsive poster grid and all 8 route skeletons match real container widths & centering', () => {
    const allKinds = Object.keys(SOFT_NAV_SKELETON_TEMPLATES) as Array<keyof typeof SOFT_NAV_SKELETON_TEMPLATES>;
    expect(allKinds.sort()).toEqual([
      'article',
      'discover',
      'settings',
      'space-blog',
      'space-library',
      'space-profile',
      'topic',
      'work',
    ]);

    // Profile skeleton poster strip uses centered responsive CSS Grid (6 -> 5 -> 4 -> 3 cols) with 2:3 aspect ratio
    expect(GLOBAL_STUDY_CSS).toContain('.tp-skel-strip {\n    display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 1.15rem;\n    width: 100%; justify-items: center; margin: 0 auto;\n  }');
    expect(GLOBAL_STUDY_CSS).not.toContain('.tp-skel-strip { display: flex; gap: 0.75rem; overflow: hidden; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-skel-poster.is-strip { width: 100%; max-width: 204px; height: auto; aspect-ratio: 2 / 3; border-radius: 10px; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-skel-strip { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 1.1rem; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-skel-strip { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-skel-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.55rem; }');

    // Profile skeleton template renders 6 strip posters + 2-col profile header + 3:7 bottom split
    const profileHtml = buildSoftNavSkeletonHtml('space-profile');
    expect((profileHtml.match(/tp-skel-poster is-strip/g) || []).length).toBe(6);
    expect(profileHtml).toContain('tp-skel-profile-id-col');
    expect(profileHtml).toContain('tp-skel-profile-about-col');
    expect(profileHtml).toContain('tp-skel-profile-split');

    // All 8 route skeletons have clean margin: 0 auto centering and real-page container max-widths
    expect(GLOBAL_STUDY_CSS).toContain('.tp-skel-shell { width: 100%; max-width: 1080px; margin: 0 auto; min-width: 0; overflow-x: hidden; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-skel-library, .tp-skel-blog, .tp-skel-profile { max-width: 1320px; margin: 0 auto; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-skel-article { max-width: 1060px; margin: 0 auto; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-skel-settings { max-width: 1020px; margin: 0 auto; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-skel-work, .tp-skel-topic { max-width: 960px; margin: 0 auto; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-skel-discover { max-width: 1080px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 1.75rem; align-items: start; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-skel-article-col {\n    width: 100%; max-width: 720px; margin: 0 auto;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-skel-settings-desk { display: grid; grid-template-columns: 192px minmax(0, 1fr); gap: 2.5rem; align-items: start; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-skel-workbench, .tp-skel-blog-grid {\n    display: grid; grid-template-columns: 284px minmax(0, 1fr); gap: 1.15rem; align-items: start;\n  }');
  });

  it('Item 7: /settings OAuth 解绑 button renders as a 22px full pill (999px) aligned flush with 私密/公开 below', () => {
    // Full pill radius & 22px badge-height harmony with higher specificity than .tp-btn-outline.tp-btn-xs
    expect(GLOBAL_STUDY_CSS).toContain('.tp-oauth-unbind-btn,\n  .tp-btn-outline.tp-btn-xs.tp-oauth-unbind-btn {');
    expect(GLOBAL_STUDY_CSS).toContain('height: var(--tp-badge-h, 22px);');
    expect(GLOBAL_STUDY_CSS).toContain('min-height: var(--tp-badge-h, 22px);');
    expect(GLOBAL_STUDY_CSS).toContain('border-radius: 999px;');

    // Desktop right-edge alignment: .tp-oauth-account-top matches .tp-oauth-consent-bar's 0.65rem + 1px border inset
    expect(GLOBAL_STUDY_CSS).toContain('.tp-oauth-account-top {\n    box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;\n    gap: 0.55rem; padding: 0 calc(0.65rem + 1px);');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-oauth-consent-bar {\n    box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;\n    gap: 0.5rem 0.75rem; padding: 0.42rem 0.65rem;');

    // Mobile Scheme A resets .tp-settings-shell .tp-oauth-account-top horizontal padding to 0 to match borderless toggle bar
    expect(GLOBAL_STUDY_CSS).toContain('.tp-settings-shell .tp-oauth-account-top,\n    .tp-settings-shell .tp-oauth-sole-hint {\n      padding-inline: 0;\n    }');
  });

  it('Item 9: Desktop Owner TierMaker empty tiers preserve uniform populated row height without 50px collapse', () => {
    expect(GLOBAL_STUDY_CSS).toContain('min-height: calc(var(--tm-poster-h, 104px) + 20px) !important;');
    expect(GLOBAL_STUDY_CSS).not.toContain('.tm-board .tm-row.is-empty {');
    expect(GLOBAL_STUDY_CSS).not.toContain('.tm-board .tm-row.is-empty .tm-track.poster-grid');
    expect(GLOBAL_STUDY_CSS).not.toContain('min-height: 50px');
  });
});
