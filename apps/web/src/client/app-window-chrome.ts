import { APP_CLIENT_MESSAGES } from '../locales/app-client.js';

export type DesktopWindowChromeMode = 'overlay' | 'frameless';

export interface WindowChromeBridgeLike {
  isDesktop?: boolean;
  windowChrome?: string;
  windowStartDragging?: () => Promise<unknown>;
  windowMinimize?: () => Promise<unknown>;
  windowToggleMaximize?: () => Promise<unknown>;
  windowIsMaximized?: () => Promise<unknown>;
  windowClose?: () => Promise<unknown>;
}

/** Resolves active desktop window chrome mode; returns null on web browsers and mobile. */
export function resolveDesktopWindowChromeMode(bridge: unknown): DesktopWindowChromeMode | null {
  if (!bridge || typeof bridge !== 'object') return null;
  const b = bridge as WindowChromeBridgeLike;
  if (b.isDesktop === false) return null;
  if (b.windowChrome === 'overlay' || b.windowChrome === 'frameless') {
    return b.windowChrome;
  }
  return null;
}

const WIN_ICON_MINIMIZE =
  '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><line x1="3.5" y1="8.5" x2="12.5" y2="8.5"/></svg>';
const WIN_ICON_MAXIMIZE =
  '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="9" height="9" rx="1.4"/></svg>';
const WIN_ICON_RESTORE =
  '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 5.5V3.9a.9.9 0 0 1 .9-.9h5.7a.9.9 0 0 1 .9.9v5.7a.9.9 0 0 1-.9.9H10.5"/><rect x="3" y="5.5" width="7.5" height="7.5" rx="1.2"/></svg>';
const WIN_ICON_CLOSE =
  '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';

const WINDOW_CHROME_LOCALE_PACK = Object.fromEntries(
  (['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const).map((loc) => [
    loc,
    {
      minimize: APP_CLIENT_MESSAGES[loc]['appClient.windowMinimize'],
      maximize: APP_CLIENT_MESSAGES[loc]['appClient.windowMaximize'],
      restore: APP_CLIENT_MESSAGES[loc]['appClient.windowRestore'],
      close: APP_CLIENT_MESSAGES[loc]['appClient.windowClose'],
    },
  ]),
);

export function renderAppWindowChromeScript(): string {
  return `
    (() => {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      const WIN_I18N = ${JSON.stringify(WINDOW_CHROME_LOCALE_PACK)};
      const ICON_MIN = ${JSON.stringify(WIN_ICON_MINIMIZE)};
      const ICON_MAX = ${JSON.stringify(WIN_ICON_MAXIMIZE)};
      const ICON_RESTORE = ${JSON.stringify(WIN_ICON_RESTORE)};
      const ICON_CLOSE = ${JSON.stringify(WIN_ICON_CLOSE)};
      const DRAG_IGNORE_SELECTOR =
        'a, button, input, select, textarea, details, summary, [role="button"], [role="menuitem"], [role="tab"], [contenteditable="true"], [data-app-win-controls], .header-dropdown-menu, .tp-notif-popover';

      let isMaximizedState = false;
      let resizeSyncTimer = 0;

      const getWinLabels = () => {
        const hl = (
          document.documentElement.getAttribute('data-hl') ||
          document.documentElement.getAttribute('lang') ||
          (typeof TP_CFG === 'object' && TP_CFG ? TP_CFG.locale : '') ||
          'zh-CN'
        ).trim();
        return WIN_I18N[hl] || WIN_I18N.en;
      };

      const getWindowChromeContext = () => {
        const b = window.__TOUCHED_TAURI_BRIDGE__;
        if (!b || typeof b !== 'object' || b.isDesktop === false) return null;
        const mode = b.windowChrome === 'overlay' || b.windowChrome === 'frameless' ? b.windowChrome : '';
        if (!mode) return null;
        return { bridge: b, mode };
      };

      const applyMaxButtonState = (maximized) => {
        isMaximizedState = Boolean(maximized);
        const labels = getWinLabels();
        const label = isMaximizedState ? labels.restore : labels.maximize;
        document.querySelectorAll('[data-app-win-action="maximize"]').forEach((btn) => {
          btn.setAttribute('aria-label', label);
          btn.setAttribute('title', label);
          btn.setAttribute('data-window-maximized', isMaximizedState ? 'true' : 'false');
          const iconSlot = btn.querySelector('[data-app-win-icon]');
          if (iconSlot) iconSlot.innerHTML = isMaximizedState ? ICON_RESTORE : ICON_MAX;
          const sr = btn.querySelector('.sr-only');
          if (sr) sr.textContent = label;
        });
      };

      const createWinBtn = (action, iconHtml, label) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tp-win-btn';
        btn.setAttribute('data-app-win-action', action);
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
        const iconSpan = document.createElement('span');
        iconSpan.setAttribute('data-app-win-icon', '');
        iconSpan.setAttribute('aria-hidden', 'true');
        iconSpan.innerHTML = iconHtml;
        const srSpan = document.createElement('span');
        srSpan.className = 'sr-only';
        srSpan.textContent = label;
        btn.appendChild(iconSpan);
        btn.appendChild(srSpan);
        return btn;
      };

      const refreshMaximizedState = (bridge) => {
        if (!bridge || typeof bridge.windowIsMaximized !== 'function') return;
        Promise.resolve(bridge.windowIsMaximized())
          .then((flag) => {
            applyMaxButtonState(Boolean(flag));
          })
          .catch((error) => {
            console.warn('[touched.page] Unable to read window maximize state:', error);
          });
      };

      const syncAppWindowChrome = () => {
        const ctx = getWindowChromeContext();
        if (!ctx) {
          document.documentElement.removeAttribute('data-tp-window-chrome');
          document.querySelectorAll('[data-app-win-controls]').forEach((el) => el.remove());
          return;
        }
        document.documentElement.setAttribute('data-tp-window-chrome', ctx.mode);

        if (ctx.mode !== 'frameless') {
          document.querySelectorAll('[data-app-win-controls]').forEach((el) => el.remove());
          return;
        }

        const actions = document.querySelector('header.site-header .header-actions');
        if (!actions) return;

        const labels = getWinLabels();
        let group = actions.querySelector('[data-app-win-controls]');
        if (!group) {
          group = document.createElement('div');
          group.className = 'tp-win-controls';
          group.setAttribute('data-app-win-controls', '');
          group.appendChild(createWinBtn('minimize', ICON_MIN, labels.minimize));
          group.appendChild(createWinBtn('maximize', isMaximizedState ? ICON_RESTORE : ICON_MAX, isMaximizedState ? labels.restore : labels.maximize));
          group.appendChild(createWinBtn('close', ICON_CLOSE, labels.close));
          actions.appendChild(group);
        } else {
          const minBtn = group.querySelector('[data-app-win-action="minimize"]');
          if (minBtn) {
            minBtn.setAttribute('aria-label', labels.minimize);
            minBtn.setAttribute('title', labels.minimize);
            const sr = minBtn.querySelector('.sr-only');
            if (sr) sr.textContent = labels.minimize;
          }
          const closeBtn = group.querySelector('[data-app-win-action="close"]');
          if (closeBtn) {
            closeBtn.setAttribute('aria-label', labels.close);
            closeBtn.setAttribute('title', labels.close);
            const sr = closeBtn.querySelector('.sr-only');
            if (sr) sr.textContent = labels.close;
          }
          applyMaxButtonState(isMaximizedState);
        }
        refreshMaximizedState(ctx.bridge);
      };

      const isDraggableHeaderTarget = (target) => {
        if (!target || typeof target.closest !== 'function') return false;
        if (window.innerWidth <= 768) return false;
        const header = target.closest('header.site-header');
        if (!header) return false;
        if (target.closest(DRAG_IGNORE_SELECTOR)) return false;
        return true;
      };

      document.addEventListener('pointerdown', (ev) => {
        if (ev.defaultPrevented || ev.button !== 0 || ev.pointerType === 'touch') return;
        if (ev.detail && ev.detail > 1) return;
        const ctx = getWindowChromeContext();
        if (!ctx || typeof ctx.bridge.windowStartDragging !== 'function') return;
        if (!isDraggableHeaderTarget(ev.target)) return;
        Promise.resolve(ctx.bridge.windowStartDragging()).catch((error) => {
          console.warn('[touched.page] Window drag failed:', error);
        });
      });

      document.addEventListener('dblclick', (ev) => {
        if (ev.defaultPrevented) return;
        const ctx = getWindowChromeContext();
        if (!ctx || typeof ctx.bridge.windowToggleMaximize !== 'function') return;
        if (!isDraggableHeaderTarget(ev.target)) return;
        Promise.resolve(ctx.bridge.windowToggleMaximize())
          .then((nextMax) => {
            if (typeof nextMax === 'boolean') applyMaxButtonState(nextMax);
            else refreshMaximizedState(ctx.bridge);
          })
          .catch((error) => {
            console.warn('[touched.page] Window double-click maximize failed:', error);
          });
      });

      document.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-app-win-action]') : null;
        if (!btn) return;
        ev.preventDefault();
        const ctx = getWindowChromeContext();
        if (!ctx) return;
        const action = btn.getAttribute('data-app-win-action');
        if (action === 'minimize' && typeof ctx.bridge.windowMinimize === 'function') {
          Promise.resolve(ctx.bridge.windowMinimize()).catch((error) => {
            console.warn('[touched.page] Window minimize failed:', error);
          });
        } else if (action === 'maximize' && typeof ctx.bridge.windowToggleMaximize === 'function') {
          Promise.resolve(ctx.bridge.windowToggleMaximize())
            .then((nextMax) => {
              if (typeof nextMax === 'boolean') applyMaxButtonState(nextMax);
              else refreshMaximizedState(ctx.bridge);
            })
            .catch((error) => {
              console.warn('[touched.page] Window maximize toggle failed:', error);
            });
        } else if (action === 'close' && typeof ctx.bridge.windowClose === 'function') {
          Promise.resolve(ctx.bridge.windowClose()).catch((error) => {
            console.warn('[touched.page] Window close failed:', error);
          });
        }
      });

      window.addEventListener('resize', () => {
        const ctx = getWindowChromeContext();
        if (!ctx || ctx.mode !== 'frameless') return;
        if (resizeSyncTimer) clearTimeout(resizeSyncTimer);
        resizeSyncTimer = window.setTimeout(() => {
          refreshMaximizedState(ctx.bridge);
        }, 150);
      });

      window.__tpSyncAppWindowChrome = syncAppWindowChrome;
      syncAppWindowChrome();
    })();
`;
}
