import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';

export interface AppShortcutEventLike {
  key?: string;
  code?: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  defaultPrevented?: boolean;
  isComposing?: boolean;
  target?: {
    tagName?: string;
    isContentEditable?: boolean;
    closest?: (selector: string) => unknown;
  } | null;
}

export function isEditableShortcutTarget(target: AppShortcutEventLike['target']): boolean {
  if (!target || typeof target !== 'object') return false;
  const tag = String(target.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  if (typeof target.closest === 'function') {
    if (target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]')) {
      return true;
    }
  }
  return false;
}

export function classifyAppKeyboardShortcut(
  ev: AppShortcutEventLike,
  isDesktopApp: boolean,
): 'search' | 'settings' | null {
  if (!isDesktopApp) return null;
  if (ev.defaultPrevented || ev.isComposing || ev.altKey || ev.shiftKey) return null;
  const hasSingleMod = Boolean(ev.metaKey) !== Boolean(ev.ctrlKey);
  if (!hasSingleMod) return null;
  if (isEditableShortcutTarget(ev.target)) return null;
  const key = String(ev.key || '').toLowerCase();
  if (key === 'k') return 'search';
  if (key === ',' || ev.code === 'Comma') return 'settings';
  return null;
}

export function renderAppShortcutsScript(config: ClientScriptConfig): string {
  const a = config.i18nStrings.appClient;
  const cfgApp = (key: string, fallback: string) =>
    cfgJs(config, `TP_CFG.i18nStrings?.appClient?.${key} || ''`, fallback);

  return `
    (() => {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      let shortcutSyncSeq = 0;

      const isDesktopTauriApp = () => {
        const b = window.__TOUCHED_TAURI_BRIDGE__;
        return Boolean(b && typeof b === 'object' && b.isDesktop === true);
      };

      const getDesktopShortcutBridge = () => {
        const b = window.__TOUCHED_TAURI_BRIDGE__;
        if (!b || typeof b !== 'object' || b.isDesktop === false) return null;
        if (typeof b.getQuickAddShortcut !== 'function' || typeof b.setQuickAddShortcut !== 'function') {
          return null;
        }
        return b;
      };

      const isEditableEl = (el) => {
        if (!el || typeof el !== 'object') return false;
        const tag = String(el.tagName || '').toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
        if (el.isContentEditable) return true;
        if (typeof el.closest === 'function') {
          return Boolean(el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]'));
        }
        return false;
      };

      const focusWorksSearchInput = () => {
        const input = document.querySelector('[data-ws-search-input], input[type="search"], input[name="q"]');
        if (input && typeof input.focus === 'function') {
          input.focus();
          if (typeof input.select === 'function') input.select();
          return true;
        }
        return false;
      };

      const navigateFromShortcut = (targetPath, afterNavigate) => {
        if (typeof window.__tpHasUnsavedChanges === 'function' && window.__tpHasUnsavedChanges()) {
          return;
        }
        if (typeof window.__tpSoftNavigate === 'function') {
          Promise.resolve(window.__tpSoftNavigate(targetPath, { mode: 'push' }))
            .then((ok) => {
              if (ok && typeof afterNavigate === 'function') afterNavigate();
            })
            .catch((error) => {
              console.warn('[touched.page] Shortcut soft-nav fallback:', error);
              location.assign(targetPath);
            });
          return;
        }
        location.assign(targetPath);
      };

      document.addEventListener('keydown', (ev) => {
        if (!isDesktopTauriApp()) return;
        if (ev.defaultPrevented || ev.isComposing || ev.altKey || ev.shiftKey) return;
        const hasSingleMod = Boolean(ev.metaKey) !== Boolean(ev.ctrlKey);
        if (!hasSingleMod) return;
        if (isEditableEl(ev.target) || isEditableEl(document.activeElement)) return;
        if (document.querySelector('dialog[open]')) return;

        const key = String(ev.key || '').toLowerCase();
        if (key === 'k') {
          ev.preventDefault();
          const curPath = String(location.pathname || '').replace(/\\/+$/, '') || '/';
          if (curPath === '/works/search') {
            focusWorksSearchInput();
            return;
          }
          navigateFromShortcut('/works/search', focusWorksSearchInput);
          return;
        }

        if (key === ',' || ev.code === 'Comma') {
          ev.preventDefault();
          const curPath = String(location.pathname || '').replace(/\\/+$/, '') || '/';
          if (curPath === '/settings') return;
          navigateFromShortcut('/settings');
        }
      });

      const applyShortcutToggleUi = (enabled) => {
        const flag = Boolean(enabled);
        document.querySelectorAll('[data-settings-app-shortcut-toggle]').forEach((btn) => {
          btn.setAttribute('aria-checked', flag ? 'true' : 'false');
          const status = btn.closest('.tp-oauth-consent-bar')?.querySelector('[data-settings-app-shortcut-status]');
          if (status) {
            status.textContent = flag
              ? (btn.getAttribute('data-label-on') || '')
              : (btn.getAttribute('data-label-off') || '');
            status.classList.toggle('is-ok', flag);
          }
        });
      };

      const syncAppShortcutUi = () => {
        const bridge = getDesktopShortcutBridge();
        const rows = document.querySelectorAll('[data-settings-app-shortcut-row]');
        if (!bridge) {
          rows.forEach((row) => { row.hidden = true; });
          if (typeof window.__tpSyncAppSectionDividers === 'function') window.__tpSyncAppSectionDividers();
          return;
        }
        document.querySelectorAll('[data-settings-app-notif-section]').forEach((sec) => {
          sec.hidden = false;
        });
        rows.forEach((row) => { row.hidden = false; });
        if (typeof window.__tpSyncAppSectionDividers === 'function') window.__tpSyncAppSectionDividers();

        const mySeq = ++shortcutSyncSeq;
        Promise.resolve(bridge.getQuickAddShortcut())
          .then((enabled) => {
            if (mySeq !== shortcutSyncSeq) return;
            applyShortcutToggleUi(enabled !== false);
          })
          .catch((error) => {
            console.warn('[touched.page] Unable to read global shortcut preference:', error);
          });
      };

      document.addEventListener('click', async (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-settings-app-shortcut-toggle]') : null;
        if (!btn) return;
        ev.preventDefault();
        if (btn.disabled) return;
        const bridge = getDesktopShortcutBridge();
        if (!bridge) return;

        const prevEnabled = btn.getAttribute('aria-checked') === 'true';
        const nextEnabled = !prevEnabled;
        btn.disabled = true;
        applyShortcutToggleUi(nextEnabled);
        try {
          const saved = await bridge.setQuickAddShortcut(nextEnabled);
          const resolved = typeof saved === 'boolean' ? saved : nextEnabled;
          applyShortcutToggleUi(resolved);
          if (typeof showToast === 'function') {
            showToast({
              message: resolved
                ? (${cfgApp('shortcutEnabledToast', a?.shortcutEnabledToast ?? 'Global quick search enabled (Alt+Shift+K)')})
                : (${cfgApp('shortcutDisabledToast', a?.shortcutDisabledToast ?? 'Global quick search turned off')}),
              tone: resolved ? 'success' : 'info',
            });
          }
        } catch (error) {
          console.warn('[touched.page] Desktop shortcut toggle failed:', error);
          applyShortcutToggleUi(prevEnabled);
          if (typeof showToast === 'function') {
            showToast({
              message: ${cfgApp('shortcutFailedToast', a?.shortcutFailedToast ?? 'Could not update shortcut setting')},
              tone: 'error',
            });
          }
        } finally {
          btn.disabled = false;
        }
      });

      window.__tpSyncAppShortcutUi = syncAppShortcutUi;
      if (typeof tpDeferInitToMount === 'undefined') syncAppShortcutUi();
    })();
`;
}
