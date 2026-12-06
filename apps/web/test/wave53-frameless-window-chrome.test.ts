import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { renderStaticClientScript } from '../src/client/index.js';
import { resolveDesktopWindowChromeMode } from '../src/client/app-window-chrome.js';
import { APP_CLIENT_MESSAGES } from '../src/locales/app-client.js';

function bootWebScript(win: Window, html: string) {
  win.document.write(html);
  win.document.close();
  const scriptEl = win.document.createElement('script');
  scriptEl.textContent = renderStaticClientScript();
  win.document.body.appendChild(scriptEl);
}

describe('Wave 53 — Desktop Frameless Native Window Chrome Fusion', () => {
  it('provides plain 5-locale labels and resolves chrome modes strictly for desktop Tauri only', () => {
    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      const m = APP_CLIENT_MESSAGES[locale];
      expect(m['appClient.windowMinimize'].length).toBeGreaterThan(0);
      expect(m['appClient.windowMaximize'].length).toBeGreaterThan(0);
      expect(m['appClient.windowRestore'].length).toBeGreaterThan(0);
      expect(m['appClient.windowClose'].length).toBeGreaterThan(0);
    }

    expect(resolveDesktopWindowChromeMode(null)).toBeNull();
    expect(resolveDesktopWindowChromeMode({})).toBeNull();
    expect(resolveDesktopWindowChromeMode({ isDesktop: false, windowChrome: 'frameless' })).toBeNull();
    expect(resolveDesktopWindowChromeMode({ isDesktop: true, windowChrome: 'native' })).toBeNull();
    expect(resolveDesktopWindowChromeMode({ isDesktop: true, windowChrome: 'overlay' })).toBe('overlay');
    expect(resolveDesktopWindowChromeMode({ isDesktop: true, windowChrome: 'frameless' })).toBe('frameless');

    expect(GLOBAL_STUDY_CSS).toContain('html[data-tp-window-chrome="overlay"] .site-header .brand-identity');
    expect(GLOBAL_STUDY_CSS).toContain('padding-left: 78px');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-tp-window-chrome="frameless"] .tp-win-controls');
    expect(GLOBAL_STUDY_CSS).toContain('[data-app-win-action="close"]:hover');
  });

  it('mounts Windows/Linux frameless controls, wires drag & double-click maximize, and survives soft-nav header swap', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const html = await (await app.request('/?hl=zh-CN')).text();

    let maximized = false;
    const windowStartDragging = vi.fn(async () => undefined);
    const windowMinimize = vi.fn(async () => undefined);
    const windowToggleMaximize = vi.fn(async () => {
      maximized = !maximized;
      return maximized;
    });
    const windowIsMaximized = vi.fn(async () => maximized);
    const windowClose = vi.fn(async () => undefined);

    const win = new Window({ url: 'https://touched.page/?hl=zh-CN', width: 1440, height: 1200 });
    try {
      (win as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: true,
        windowChrome: 'frameless',
        windowStartDragging,
        windowMinimize,
        windowToggleMaximize,
        windowIsMaximized,
        windowClose,
      };

      bootWebScript(win, html);
      await new Promise(r => setTimeout(r, 10));

      expect(win.document.documentElement.getAttribute('data-tp-window-chrome')).toBe('frameless');
      const controls = win.document.querySelector('header.site-header .header-actions [data-app-win-controls]');
      expect(controls).toBeTruthy();

      const minBtn = controls!.querySelector('[data-app-win-action="minimize"]') as unknown as HTMLElement;
      const maxBtn = controls!.querySelector('[data-app-win-action="maximize"]') as unknown as HTMLElement;
      const closeBtn = controls!.querySelector('[data-app-win-action="close"]') as unknown as HTMLElement;
      expect(minBtn?.getAttribute('aria-label')).toBe('最小化');
      expect(maxBtn?.getAttribute('aria-label')).toBe('最大化');
      expect(closeBtn?.getAttribute('aria-label')).toBe('关闭');

      // Click controls -> invokes corresponding bridge methods and flips maximize/restore label
      minBtn.click();
      expect(windowMinimize).toHaveBeenCalledTimes(1);

      maxBtn.click();
      await new Promise(r => setTimeout(r, 10));
      expect(windowToggleMaximize).toHaveBeenCalledTimes(1);
      expect(maxBtn.getAttribute('aria-label')).toBe('还原');
      expect(maxBtn.getAttribute('data-window-maximized')).toBe('true');

      closeBtn.click();
      expect(windowClose).toHaveBeenCalledTimes(1);

      // Pointerdown on empty header -> calls windowStartDragging; interactive link -> ignored
      const headerInner = win.document.querySelector('header.site-header .site-header-inner') as unknown as HTMLElement;
      const brandLink = win.document.querySelector('header.site-header a.brand-logo') as unknown as HTMLElement;
      expect(headerInner).toBeTruthy();
      expect(brandLink).toBeTruthy();

      headerInner.dispatchEvent(new win.PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse', detail: 1 }));
      expect(windowStartDragging).toHaveBeenCalledTimes(1);

      // Detail >= 2 (second click of dblclick) must NOT hijack double-click with drag
      headerInner.dispatchEvent(new win.PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse', detail: 2 }));
      expect(windowStartDragging).toHaveBeenCalledTimes(1);

      // Interactive control inside header must NOT trigger drag
      brandLink.dispatchEvent(new win.PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse', detail: 1 }));
      expect(windowStartDragging).toHaveBeenCalledTimes(1);

      // Double-click on empty header toggles maximize back to false
      headerInner.dispatchEvent(new win.MouseEvent('dblclick', { bubbles: true }));
      await new Promise(r => setTimeout(r, 10));
      expect(windowToggleMaximize).toHaveBeenCalledTimes(2);
      expect(maxBtn.getAttribute('aria-label')).toBe('最大化');
      expect(maxBtn.getAttribute('data-window-maximized')).toBe('false');

      // Double-click on interactive link does NOT toggle maximize
      brandLink.dispatchEvent(new win.MouseEvent('dblclick', { bubbles: true }));
      await new Promise(r => setTimeout(r, 10));
      expect(windowToggleMaximize).toHaveBeenCalledTimes(2);

      // Simulate Soft-Nav replacing header.innerHTML and calling __tpSyncAppWindowChrome()
      controls!.remove();
      expect(win.document.querySelector('[data-app-win-controls]')).toBeNull();
      (win as unknown as { __tpSyncAppWindowChrome?: () => void }).__tpSyncAppWindowChrome?.();
      expect(win.document.querySelectorAll('[data-app-win-controls]').length).toBe(1);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('sets macOS overlay mode with zero duplicate controls while keeping header drag & double-click maximize', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const html = await (await app.request('/?hl=en')).text();

    const windowStartDragging = vi.fn(async () => undefined);
    const windowToggleMaximize = vi.fn(async () => true);

    const win = new Window({ url: 'https://touched.page/?hl=en', width: 1440, height: 1200 });
    try {
      (win as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: true,
        windowChrome: 'overlay',
        windowStartDragging,
        windowToggleMaximize,
      };
      bootWebScript(win, html);

      expect(win.document.documentElement.getAttribute('data-tp-window-chrome')).toBe('overlay');
      expect(win.document.querySelector('[data-app-win-controls]')).toBeNull();

      const headerInner = win.document.querySelector('header.site-header .site-header-inner') as unknown as HTMLElement;
      headerInner.dispatchEvent(new win.PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse', detail: 1 }));
      expect(windowStartDragging).toHaveBeenCalledTimes(1);

      headerInner.dispatchEvent(new win.MouseEvent('dblclick', { bubbles: true }));
      expect(windowToggleMaximize).toHaveBeenCalledTimes(1);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('stays completely inactive on ordinary web browsers and mobile Tauri shells, and wires fallback/index.html chrome', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const html = await (await app.request('/?hl=zh-CN')).text();

    // Ordinary browser
    const webWin = new Window({ url: 'https://touched.page/?hl=zh-CN', width: 1440, height: 1200 });
    try {
      bootWebScript(webWin, html);
      expect(webWin.document.documentElement.getAttribute('data-tp-window-chrome')).toBeNull();
      expect(webWin.document.querySelector('[data-app-win-controls]')).toBeNull();
    } finally {
      await webWin.happyDOM.close();
    }

    // Mobile Tauri shell
    const mobWin = new Window({ url: 'https://touched.page/?hl=zh-CN', width: 360, height: 700 });
    try {
      (mobWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: false,
        windowChrome: 'native',
      };
      bootWebScript(mobWin, html);
      expect(mobWin.document.documentElement.getAttribute('data-tp-window-chrome')).toBeNull();
      expect(mobWin.document.querySelector('[data-app-win-controls]')).toBeNull();
    } finally {
      await mobWin.happyDOM.close();
    }

    // Verify bundled offline fallback HTML includes both splash & reader frameless drag + controls (monorepo only)
    const fallbackPath = resolve(process.cwd(), 'apps/app/fallback/index.html');
    if (existsSync(fallbackPath)) {
      const fallbackHtml = readFileSync(fallbackPath, 'utf8');
      expect(fallbackHtml).toContain('id="connecting-win-bar"');
      expect(fallbackHtml).toContain('class="app-header" data-win-drag-region');
      expect(fallbackHtml).toContain('data-win-action="minimize"');
      expect(fallbackHtml).toContain('data-win-action="maximize"');
      expect(fallbackHtml).toContain('data-win-action="close"');
      expect(fallbackHtml).toContain('padding-left: 78px');
      expect(fallbackHtml).toContain('windowStartDragging');
    }
  });
});
