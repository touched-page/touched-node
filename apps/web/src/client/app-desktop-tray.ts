import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderAppDesktopTrayScript(config: ClientScriptConfig): string {
  const n = config.i18nStrings.notifications;
  const cfgNotif = (key: string, fallback: string) =>
    cfgJs(config, `TP_CFG.i18nStrings?.notifications?.${key} || ''`, fallback);

  return `
    (() => {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      let syncSeq = 0;

      const getDesktopTrayBridge = () => {
        const b = window.__TOUCHED_TAURI_BRIDGE__;
        if (!b || typeof b !== 'object') return null;
        if (b.isDesktop === false) return null;
        if (typeof b.getMinimizeToTray !== 'function' || typeof b.setMinimizeToTray !== 'function') return null;
        return b;
      };

      const applyTrayToggleUi = (enabled) => {
        const flag = Boolean(enabled);
        document.querySelectorAll('[data-settings-app-tray-toggle]').forEach((btn) => {
          btn.setAttribute('aria-checked', flag ? 'true' : 'false');
          const status = btn.closest('.tp-oauth-consent-bar')?.querySelector('[data-settings-app-tray-status]');
          if (status) {
            status.textContent = flag
              ? (btn.getAttribute('data-label-on') || '')
              : (btn.getAttribute('data-label-off') || '');
            status.classList.toggle('is-ok', flag);
          }
        });
      };

      const syncTrayUi = () => {
        const bridge = getDesktopTrayBridge();
        const rows = document.querySelectorAll('[data-settings-app-tray-row]');
        const notifRows = document.querySelectorAll('[data-settings-app-notif-row]');
        if (!bridge) {
          rows.forEach((row) => { row.hidden = true; });
          if (typeof window.__tpSyncAppSectionDividers === 'function') window.__tpSyncAppSectionDividers();
          else notifRows.forEach((row) => { row.classList.add('tp-setting-row-last'); });
          return;
        }
        document.querySelectorAll('[data-settings-app-notif-section]').forEach((sec) => {
          sec.hidden = false;
        });
        rows.forEach((row) => { row.hidden = false; });
        if (typeof window.__tpSyncAppSectionDividers === 'function') window.__tpSyncAppSectionDividers();
        else notifRows.forEach((row) => { row.classList.remove('tp-setting-row-last'); });
        const mySeq = ++syncSeq;
        Promise.resolve(bridge.getMinimizeToTray())
          .then((enabled) => {
            if (mySeq !== syncSeq) return;
            applyTrayToggleUi(enabled !== false);
          })
          .catch((error) => {
            console.warn('[touched.page] Unable to read minimize-to-tray preference:', error);
          });
      };

      document.addEventListener('click', async (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-settings-app-tray-toggle]') : null;
        if (!btn) return;
        ev.preventDefault();
        if (btn.disabled) return;
        const bridge = getDesktopTrayBridge();
        if (!bridge) return;

        const prevEnabled = btn.getAttribute('aria-checked') === 'true';
        const nextEnabled = !prevEnabled;
        btn.disabled = true;
        applyTrayToggleUi(nextEnabled);
        try {
          const saved = await bridge.setMinimizeToTray(nextEnabled);
          const resolved = typeof saved === 'boolean' ? saved : nextEnabled;
          applyTrayToggleUi(resolved);
          if (typeof showToast === 'function') {
            showToast({
              message: resolved
                ? (${cfgNotif('appTrayEnabledToast', n?.appTrayEnabledToast ?? 'Minimize to tray enabled')})
                : (${cfgNotif('appTrayDisabledToast', n?.appTrayDisabledToast ?? 'Minimize to tray turned off')}),
              tone: resolved ? 'success' : 'info',
            });
          }
        } catch (error) {
          console.warn('[touched.page] Desktop tray toggle failed:', error);
          applyTrayToggleUi(prevEnabled);
          if (typeof showToast === 'function') {
            showToast({
              message: ${cfgNotif('appTrayFailedToast', n?.appTrayFailedToast ?? 'Could not update tray setting')},
              tone: 'error',
            });
          }
        } finally {
          btn.disabled = false;
        }
      });

      window.__tpSyncAppTrayUi = syncTrayUi;
      if (typeof tpDeferInitToMount === 'undefined') syncTrayUi();
    })();
`;
}
