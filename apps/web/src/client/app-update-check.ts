import { APP_CLIENT_MESSAGES } from '../locales/app-client.js';
import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';

export const TRUSTED_APP_RELEASE_PREFIX = 'https://github.com/touched-page/touched-app/releases/';
export const ALTSTORE_SOURCE_URL =
  'https://github.com/touched-page/touched-app/releases/latest/download/altstore-source.json';

const UPDATE_LOCALE_PACK = Object.fromEntries(
  (['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const).map((loc) => [
    loc,
    {
      versionTpl: APP_CLIENT_MESSAGES[loc]['appClient.updateAvailableVersion'],
      viewRelease: APP_CLIENT_MESSAGES[loc]['appClient.updateViewRelease'],
      goDownload: APP_CLIENT_MESSAGES[loc]['appClient.updateGoDownload'],
      altStoreCopied: APP_CLIENT_MESSAGES[loc]['appClient.updateAltStoreCopiedToast'],
      altStoreCopyFailed: APP_CLIENT_MESSAGES[loc]['appClient.updateAltStoreCopyFailedToast'],
      desktopFailed: APP_CLIENT_MESSAGES[loc]['appClient.updateDesktopFailedToast'],
      androidStarted: APP_CLIENT_MESSAGES[loc]['appClient.updateAndroidStartedToast'],
      androidPermission: APP_CLIENT_MESSAGES[loc]['appClient.updateAndroidPermissionToast'],
      androidFailed: APP_CLIENT_MESSAGES[loc]['appClient.updateAndroidFailedToast'],
    },
  ]),
);

export type AppUpdateUiMode = 'desktop' | 'android' | 'ios' | 'fallback';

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

export function isTrustedAppApkUrl(raw: unknown): boolean {
  if (!isTrustedAppReleaseUrl(raw)) return false;
  try {
    const parsed = new URL(String(raw ?? '').trim());
    const dlPrefix = '/touched-page/touched-app/releases/download/';
    return (
      parsed.pathname.startsWith(dlPrefix) &&
      parsed.pathname.length > dlPrefix.length &&
      parsed.pathname.toLowerCase().endsWith('.apk')
    );
  } catch (error) {
    console.warn('[touched.page] Invalid APK URL rejected:', error);
    return false;
  }
}

export function isValidSha256Hex(raw: unknown): boolean {
  return /^[0-9a-f]{64}$/i.test(String(raw ?? '').trim());
}

export function resolveAppUpdateMode(options: {
  hasDesktopInstall: boolean;
  hasAndroidInstall: boolean;
  apkUrl?: unknown;
  apkSha256?: unknown;
  platform?: unknown;
  userAgent?: string;
}): AppUpdateUiMode {
  if (options.hasDesktopInstall) return 'desktop';
  if (
    options.hasAndroidInstall &&
    isTrustedAppApkUrl(options.apkUrl) &&
    isValidSha256Hex(options.apkSha256)
  ) {
    return 'android';
  }
  const plat = String(options.platform ?? '').trim().toLowerCase();
  if (plat === 'ios') return 'ios';
  if (!plat && options.userAgent && /iPhone|iPad|iPod/i.test(options.userAgent)) {
    return 'ios';
  }
  return 'fallback';
}

export function renderAppUpdateCheckScript(config: ClientScriptConfig): string {
  const a = config.i18nStrings.appClient;
  const cfgApp = (key: string, fallback: string) =>
    cfgJs(config, `TP_CFG.i18nStrings?.appClient?.${key} || ''`, fallback);

  return `
    (() => {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      const ALTSTORE_URL = ${JSON.stringify(ALTSTORE_SOURCE_URL)};
      const UPDATE_I18N = ${JSON.stringify(UPDATE_LOCALE_PACK)};
      const getUpdateStr = () => {
        const hl = (document.documentElement.getAttribute('data-hl') || (typeof TP_CFG === 'object' && TP_CFG ? TP_CFG.locale : '') || 'zh-CN').trim();
        return UPDATE_I18N[hl] || UPDATE_I18N.en;
      };
      let versionSyncSeq = 0;
      let detectedPlatform = '';
      let pendingAndroidApk = null;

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

      const isTrustedApkUrl = (raw) => {
        if (!isTrustedReleaseUrl(raw)) return false;
        try {
          const parsed = new URL(String(raw ?? '').trim());
          const dlPrefix = '/touched-page/touched-app/releases/download/';
          return (
            parsed.pathname.startsWith(dlPrefix) &&
            parsed.pathname.length > dlPrefix.length &&
            parsed.pathname.toLowerCase().endsWith('.apk')
          );
        } catch (error) {
          console.warn('[touched.page] APK URL validation failed:', error);
          return false;
        }
      };

      const isSha256Hex = (raw) => /^[0-9a-f]{64}$/i.test(String(raw ?? '').trim());

      const copyText = async (value) => {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(value);
          return true;
        }
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try {
          ok = Boolean(document.execCommand && document.execCommand('copy'));
        } finally {
          ta.remove();
        }
        if (!ok) throw new Error('clipboard_unavailable');
        return true;
      };

      const applyAppVersionUi = (info) => {
        if (info && typeof info.platform === 'string') {
          detectedPlatform = info.platform.trim().toLowerCase();
        }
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

      const renderVersionSummary = (el, template, verClean) => {
        if (!el) return;
        const verToken = 'v' + verClean;
        const formatted = String(template || 'v{version}').replace('{version}', verClean);
        const idx = formatted.indexOf(verToken);
        el.textContent = '';
        if (idx >= 0) {
          if (idx > 0) el.appendChild(document.createTextNode(formatted.slice(0, idx)));
          const span = document.createElement('span');
          span.className = 'tp-app-update-ver-num';
          span.textContent = verToken;
          el.appendChild(span);
          const tail = formatted.slice(idx + verToken.length);
          if (tail) el.appendChild(document.createTextNode(tail));
        } else {
          el.textContent = formatted;
        }
        el.hidden = false;
      };

      const renderUpdateNotice = (row, bridge, res) => {
        const notice = row ? row.querySelector('[data-settings-app-update-notice]') : null;
        const versionEl = row ? row.querySelector('[data-settings-app-update-version]') : null;
        const desktopBtn = row ? row.querySelector('[data-settings-app-update-install-desktop]') : null;
        const androidBtn = row ? row.querySelector('[data-settings-app-update-install-android]') : null;
        const altstoreBtn = row ? row.querySelector('[data-settings-app-update-copy-altstore]') : null;
        const link = row ? row.querySelector('[data-settings-app-update-link]') : null;
        if (!notice || !link) return false;

        const latestClean = String((res && res.latestVersion) || '').trim().replace(/^v/i, '');
        const releaseUrl = String((res && (res.releaseUrl || res.downloadUrl)) || '').trim();
        if (!res || res.status !== 'update_available' || !latestClean || !isTrustedReleaseUrl(releaseUrl)) {
          pendingAndroidApk = null;
          notice.hidden = true;
          if (desktopBtn) desktopBtn.hidden = true;
          if (androidBtn) androidBtn.hidden = true;
          if (altstoreBtn) altstoreBtn.hidden = true;
          if (versionEl) versionEl.hidden = true;
          return false;
        }

        const hasDesktopInstall = typeof bridge.installDesktopUpdate === 'function';
        const apkUrl = String((res && res.apkUrl) || '').trim();
        const apkSha256 = String((res && res.apkSha256) || '').trim().toLowerCase();
        const hasAndroidInstall =
          typeof bridge.installAndroidUpdate === 'function' &&
          isTrustedApkUrl(apkUrl) &&
          isSha256Hex(apkSha256);
        const ua = typeof navigator !== 'undefined' ? String(navigator.userAgent || '') : '';
        const isIos =
          !hasDesktopInstall &&
          !hasAndroidInstall &&
          (detectedPlatform === 'ios' || (!detectedPlatform && /iPhone|iPad|iPod/i.test(ua)));

        link.setAttribute('href', releaseUrl);
        if (desktopBtn) desktopBtn.hidden = !hasDesktopInstall;
        if (androidBtn) androidBtn.hidden = hasDesktopInstall || !hasAndroidInstall;
        if (altstoreBtn) altstoreBtn.hidden = !isIos;

        const uStr = getUpdateStr();
        if (hasDesktopInstall) {
          pendingAndroidApk = null;
          renderVersionSummary(versionEl, uStr.versionTpl, latestClean);
          link.textContent = uStr.viewRelease;
        } else if (hasAndroidInstall) {
          pendingAndroidApk = { apkUrl, apkSha256 };
          renderVersionSummary(versionEl, uStr.versionTpl, latestClean);
          link.textContent = uStr.goDownload;
        } else if (isIos) {
          pendingAndroidApk = null;
          renderVersionSummary(versionEl, uStr.versionTpl, latestClean);
          link.textContent = uStr.goDownload;
        } else {
          pendingAndroidApk = null;
          if (versionEl) versionEl.hidden = true;
          link.textContent = (${cfgApp('updateAvailableLink', a?.updateAvailableLink ?? 'Update available: v{version} · Download →')}).replace('{version}', latestClean);
        }

        notice.hidden = false;
        return true;
      };

      document.addEventListener('click', async (ev) => {
        const target = ev.target;
        if (!target || typeof target.closest !== 'function') return;

        const checkBtn = target.closest('[data-settings-app-update-check]');
        if (checkBtn) {
          ev.preventDefault();
          if (checkBtn.disabled) return;
          const bridge = getVersionBridge();
          if (!bridge || typeof bridge.checkAppUpdate !== 'function') return;

          const row = checkBtn.closest('[data-settings-app-version-row]');
          const idleLabel = checkBtn.getAttribute('data-label-idle') || checkBtn.textContent || '';
          const busyLabel = checkBtn.getAttribute('data-label-busy') || idleLabel;
          checkBtn.disabled = true;
          checkBtn.textContent = busyLabel;

          try {
            if (!detectedPlatform && typeof bridge.getAppInfo === 'function') {
              try {
                const info = await bridge.getAppInfo();
                applyAppVersionUi(info);
              } catch (infoErr) {
                console.warn('[touched.page] App info lookup skipped during update check:', infoErr);
              }
            }
            const res = await bridge.checkAppUpdate();
            const shown = renderUpdateNotice(row, bridge, res);
            if (!shown && typeof showToast === 'function') {
              showToast({
                message: ${cfgApp('upToDateToast', a?.upToDateToast ?? 'You are on the latest version')},
                tone: 'info',
              });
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
          return;
        }

        const desktopBtn = target.closest('[data-settings-app-update-install-desktop]');
        if (desktopBtn) {
          ev.preventDefault();
          if (desktopBtn.disabled) return;
          const bridge = getVersionBridge();
          if (!bridge || typeof bridge.installDesktopUpdate !== 'function') return;

          const idleLabel = desktopBtn.getAttribute('data-label-idle') || desktopBtn.textContent || '';
          const busyLabel = desktopBtn.getAttribute('data-label-busy') || idleLabel;
          desktopBtn.disabled = true;
          desktopBtn.textContent = busyLabel;

          try {
            await bridge.installDesktopUpdate();
          } catch (error) {
            console.warn('[touched.page] Desktop update install failed:', error);
            desktopBtn.disabled = false;
            desktopBtn.textContent = idleLabel;
            if (typeof showToast === 'function') {
              showToast({
                message: getUpdateStr().desktopFailed,
                tone: 'error',
              });
            }
          }
          return;
        }

        const androidBtn = target.closest('[data-settings-app-update-install-android]');
        if (androidBtn) {
          ev.preventDefault();
          if (androidBtn.disabled) return;
          const bridge = getVersionBridge();
          if (!bridge || typeof bridge.installAndroidUpdate !== 'function' || !pendingAndroidApk) return;

          const idleLabel = androidBtn.getAttribute('data-label-idle') || androidBtn.textContent || '';
          const busyLabel = androidBtn.getAttribute('data-label-busy') || idleLabel;
          androidBtn.disabled = true;
          androidBtn.textContent = busyLabel;

          try {
            const outcome = await bridge.installAndroidUpdate(
              pendingAndroidApk.apkUrl,
              pendingAndroidApk.apkSha256,
            );
            if (typeof showToast === 'function') {
              const uStr = getUpdateStr();
              const msg =
                outcome === 'permission_required'
                  ? uStr.androidPermission
                  : uStr.androidStarted;
              showToast({ message: msg, tone: 'info' });
            }
          } catch (error) {
            console.warn('[touched.page] Android APK update failed:', error);
            if (typeof showToast === 'function') {
              showToast({
                message: getUpdateStr().androidFailed,
                tone: 'error',
              });
            }
          } finally {
            androidBtn.disabled = false;
            androidBtn.textContent = idleLabel;
          }
          return;
        }

        const altstoreBtn = target.closest('[data-settings-app-update-copy-altstore]');
        if (altstoreBtn) {
          ev.preventDefault();
          try {
            await copyText(ALTSTORE_URL);
            if (typeof showToast === 'function') {
              showToast({
                message: getUpdateStr().altStoreCopied,
                tone: 'info',
              });
            }
          } catch (error) {
            console.warn('[touched.page] AltStore source copy failed:', error);
            if (typeof showToast === 'function') {
              showToast({
                message: getUpdateStr().altStoreCopyFailed,
                tone: 'error',
              });
            }
          }
        }
      });

      window.__tpSyncAppVersionUi = syncAppVersionUi;
      if (typeof tpDeferInitToMount === 'undefined') syncAppVersionUi();
    })();
`;
}
