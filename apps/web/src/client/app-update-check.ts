import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';

export const TRUSTED_APP_RELEASE_PREFIX = 'https://github.com/touched-page/touched-app/releases/';

export function formatAppVersionDisplay(raw: unknown): string {
  const cleaned = String(raw ?? '').trim().replace(/^v/i, '');
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(cleaned)) {
    return 'v0.1.0';
  }
  return `v${cleaned}`;
}

export function isTrustedAppReleaseUrl(raw: unknown): boolean {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed || trimmed.length > 512 || /[\s\x00-\x1f\x7f\\]/.test(trimmed) || trimmed.includes('..')) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== 'github.com') return false;
    if (parsed.username || parsed.password || parsed.port) return false;
    const prefix = '/touched-page/touched-app/releases/';
    return parsed.pathname.startsWith(prefix) && parsed.pathname.length > prefix.length;
  } catch (error) {
    console.warn('[touched.page] Invalid release URL rejected:', error);
    return false;
  }
}

export function renderAppUpdateCheckScript(config: ClientScriptConfig): string {
  const a = config.i18nStrings.appClient;
  const cfgApp = (key: string, fallback: string) =>
    cfgJs(config, `TP_CFG.i18nStrings?.appClient?.${key} || ''`, fallback);

  return `
    (() => {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      let versionSyncSeq = 0;

      const getVersionBridge = () => {
        const b = window.__TOUCHED_TAURI_BRIDGE__;
        if (!b || typeof b !== 'object') return null;
        if (typeof b.getAppInfo !== 'function' && typeof b.checkAppUpdate !== 'function') {
          return null;
        }
        return b;
      };

      const formatVersionLabel = (raw) => {
        const cleaned = String(raw ?? '').trim().replace(/^v/i, '');
        return /^\\d+\\.\\d+\\.\\d+(?:-[0-9A-Za-z.-]+)?$/.test(cleaned) ? ('v' + cleaned) : 'v0.1.0';
      };

      const isTrustedReleaseUrl = (raw) => {
        const trimmed = String(raw ?? '').trim();
        if (!trimmed || trimmed.length > 512 || /[\\s\\x00-\\x1f\\x7f\\\\]/.test(trimmed) || trimmed.includes('..')) {
          return false;
        }
        try {
          const parsed = new URL(trimmed);
          if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== 'github.com') return false;
          if (parsed.username || parsed.password || parsed.port) return false;
          const prefix = '/touched-page/touched-app/releases/';
          return parsed.pathname.startsWith(prefix) && parsed.pathname.length > prefix.length;
        } catch (error) {
          console.warn('[touched.page] Release URL validation failed:', error);
          return false;
        }
      };

      const applyAppVersionUi = (info) => {
        const versionText = formatVersionLabel(info && info.version);
        document.querySelectorAll('[data-settings-app-version-current]').forEach((el) => {
          el.textContent = versionText;
        });
      };

      const syncAppVersionUi = () => {
        const bridge = getVersionBridge();
        const rows = document.querySelectorAll('[data-settings-app-version-row]');
        if (!bridge) {
          rows.forEach((row) => { row.hidden = true; });
          if (typeof window.__tpSyncAppSectionDividers === 'function') window.__tpSyncAppSectionDividers();
          return;
        }
        document.querySelectorAll('[data-settings-app-notif-section]').forEach((sec) => {
          sec.hidden = false;
        });
        rows.forEach((row) => { row.hidden = false; });
        const canCheck = typeof bridge.checkAppUpdate === 'function';
        document.querySelectorAll('[data-settings-app-update-check]').forEach((btn) => {
          btn.hidden = !canCheck;
        });
        if (typeof window.__tpSyncAppSectionDividers === 'function') window.__tpSyncAppSectionDividers();

        if (typeof bridge.getAppInfo === 'function') {
          const mySeq = ++versionSyncSeq;
          Promise.resolve(bridge.getAppInfo())
            .then((info) => {
              if (mySeq !== versionSyncSeq) return;
              applyAppVersionUi(info);
            })
            .catch((error) => {
              console.warn('[touched.page] Unable to read app version info:', error);
            });
        }
      };

      document.addEventListener('click', async (ev) => {
        const checkBtn = ev.target && ev.target.closest ? ev.target.closest('[data-settings-app-update-check]') : null;
        if (!checkBtn) return;
        ev.preventDefault();
        if (checkBtn.disabled) return;
        const bridge = getVersionBridge();
        if (!bridge || typeof bridge.checkAppUpdate !== 'function') return;

        const row = checkBtn.closest('[data-settings-app-version-row]');
        const notice = row ? row.querySelector('[data-settings-app-update-notice]') : null;
        const link = row ? row.querySelector('[data-settings-app-update-link]') : null;
        const idleLabel = checkBtn.getAttribute('data-label-idle') || checkBtn.textContent || '';
        const busyLabel = checkBtn.getAttribute('data-label-busy') || idleLabel;
        checkBtn.disabled = true;
        checkBtn.textContent = busyLabel;

        try {
          const res = await bridge.checkAppUpdate();
          const latestClean = String((res && res.latestVersion) || '').trim().replace(/^v/i, '');
          const downloadUrl = String((res && res.downloadUrl) || '').trim();
          if (res && res.status === 'update_available' && latestClean && isTrustedReleaseUrl(downloadUrl)) {
            if (link && notice) {
              link.setAttribute('href', downloadUrl);
              link.textContent = (${cfgApp('updateAvailableLink', a?.updateAvailableLink ?? 'Update available: v{version} · Download →')})
                .replace('{version}', latestClean);
              notice.hidden = false;
            }
          } else {
            if (notice) notice.hidden = true;
            if (typeof showToast === 'function') {
              showToast({
                message: ${cfgApp('upToDateToast', a?.upToDateToast ?? 'You are on the latest version')},
                tone: 'info',
              });
            }
          }
        } catch (error) {
          console.warn('[touched.page] App update check failed:', error);
          if (typeof showToast === 'function') {
            showToast({
              message: ${cfgApp('updateCheckFailedToast', a?.updateCheckFailedToast ?? 'Could not check for updates. Try again.')},
              tone: 'error',
            });
          }
        } finally {
          checkBtn.disabled = false;
          checkBtn.textContent = idleLabel;
        }
      });

      window.__tpSyncAppVersionUi = syncAppVersionUi;
      if (typeof tpDeferInitToMount === 'undefined') syncAppVersionUi();
    })();
`;
}
