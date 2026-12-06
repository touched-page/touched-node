import type { ClientScriptConfig } from './index.js';
import { cfgJs, isStaticRuntimeConfig } from './runtime-config.js';

export const LOCAL_FETCH_MODE_STORAGE_KEY = 'tp-local-fetch-mode';

/**
 * Unified Web Bridge client for Tauri v2 (`__TOUCHED_TAURI_BRIDGE__.fetchPublicText`)
 * and Chrome Extension (`window.postMessage` scoped to trusted exact origin).
 * Exposes `hasLocalFetchBridge`, `getLocalFetchMode`, `setLocalFetchMode`,
 * `fetchPublicTextViaBridge`, and `syncLocalFetchSettingsUi`.
 */
export function renderLocalFetchBridgeScript(config?: ClientScriptConfig): string {
  const staticBundle = isStaticRuntimeConfig(config) ? 'true' : 'false';
  const savedAutoJs = cfgJs(
    config,
    "TP_CFG.i18nStrings?.catalog?.localFetchSavedAuto || ''",
    config?.i18nStrings?.catalog?.localFetchSavedAuto || '已切换为智能本机直连',
  );
  const savedOnlyJs = cfgJs(
    config,
    "TP_CFG.i18nStrings?.catalog?.localFetchSavedOnly || ''",
    config?.i18nStrings?.catalog?.localFetchSavedOnly || '已切换为仅本机直连',
  );

  return `    const LOCAL_FETCH_STATIC_BUNDLE = ${staticBundle};
    const LOCAL_FETCH_PROD_ORIGIN = 'https://touched.page';
    const LOCAL_FETCH_DEV_ORIGIN = 'https://dev.touched.page';
    const LOCAL_FETCH_MODE_KEY = ${JSON.stringify(LOCAL_FETCH_MODE_STORAGE_KEY)};
    const LOCAL_FETCH_MAX_BODY = 2 * 1024 * 1024;
    const localFetchPendingPings = new Map();
    const localFetchPendingTexts = new Map();
    let localFetchExtState = 'unknown';
    let localFetchExtLastPingId = '';
    let localFetchExtPingPromise = null;
    let localFetchListenerBound = false;
    let localFetchReqSeq = 0;

    const isLocalFetchMockHookEnv = () =>
      typeof window !== 'undefined' && (typeof window.happyDOM !== 'undefined' || !LOCAL_FETCH_STATIC_BUNDLE);

    const isLoopbackLocalFetchOrigin = (origin) =>
      /^http:\\/\\/(?:localhost|127\\.0\\.0\\.1)(?::\\d+)?$/i.test(String(origin || '').trim());

    const getTrustedLocalFetchOrigin = () => {
      if (typeof location === 'undefined') return '';
      const origin = String(location.origin || '').trim();
      if (origin === LOCAL_FETCH_PROD_ORIGIN || origin === LOCAL_FETCH_DEV_ORIGIN || isLoopbackLocalFetchOrigin(origin)) return origin;
      return '';
    };

    const hasTauriFetchBridge = () => Boolean(
      typeof window !== 'undefined' &&
      getTrustedLocalFetchOrigin() &&
      window.__TOUCHED_TAURI_BRIDGE__ &&
      typeof window.__TOUCHED_TAURI_BRIDGE__.fetchPublicText === 'function',
    );

    const hasExtMockFetchBridge = () => Boolean(
      typeof window !== 'undefined' &&
      getTrustedLocalFetchOrigin() &&
      (isLocalFetchMockHookEnv() || isLoopbackLocalFetchOrigin(typeof location !== 'undefined' ? location.origin : '')) &&
      window.__TOUCHED_EXTENSION_BRIDGE__ &&
      typeof window.__TOUCHED_EXTENSION_BRIDGE__.fetchPublicText === 'function',
    );

    const hasLocalFetchBridge = () =>
      hasTauriFetchBridge() || hasExtMockFetchBridge() || localFetchExtState === 'ready';

    const getLocalFetchMode = () => {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return 'auto';
        return window.localStorage.getItem(LOCAL_FETCH_MODE_KEY) === 'local_only' ? 'local_only' : 'auto';
      } catch (error) {
        console.warn('[touched.page] Unable to read local fetch mode:', error);
        return 'auto';
      }
    };

    const syncLocalFetchSettingsUi = () => {
      if (typeof document === 'undefined') return;
      const available = hasLocalFetchBridge();
      const mode = getLocalFetchMode();
      document.querySelectorAll('[data-settings-local-fetch-section]').forEach((sec) => {
        sec.hidden = !available;
      });
      document.querySelectorAll('[data-settings-local-fetch-group]').forEach((group) => {
        group.setAttribute('data-current-mode', mode);
      });
      document.querySelectorAll('[data-settings-local-fetch-mode]').forEach((btn) => {
        const active = btn.getAttribute('data-settings-local-fetch-mode') === mode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-checked', active ? 'true' : 'false');
      });
    };

    const setLocalFetchMode = (mode) => {
      const normalized = mode === 'local_only' ? 'local_only' : 'auto';
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(LOCAL_FETCH_MODE_KEY, normalized);
        }
      } catch (error) {
        console.warn('[touched.page] Unable to save local fetch mode:', error);
      }
      syncLocalFetchSettingsUi();
      return normalized;
    };

    const ensureLocalFetchMessageListener = () => {
      if (localFetchListenerBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
      localFetchListenerBound = true;
      window.addEventListener('message', (ev) => {
        const exactOrigin = getTrustedLocalFetchOrigin();
        const sameSource = Boolean(ev && ev.source && (ev.source === window || (typeof document !== 'undefined' && document.defaultView && ev.source === document.defaultView)));
        if (!exactOrigin || !ev || !sameSource || !ev.origin || ev.origin === 'null' || ev.origin !== exactOrigin) return;
        const msg = ev.data;
        if (!msg || typeof msg !== 'object' || msg.source !== 'touched-extension') return;
        if (msg.type === 'touched:bridge-ready') {
          localFetchExtState = 'ready';
          localFetchExtLastPingId = '';
          localFetchPendingPings.forEach((finish) => finish(true));
          localFetchPendingPings.clear();
          syncLocalFetchSettingsUi();
        } else if (msg.type === 'touched:bridge-pong' && typeof msg.requestId === 'string' && msg.requestId) {
          const finish = localFetchPendingPings.get(msg.requestId);
          if (finish) {
            localFetchExtState = 'ready';
            localFetchExtLastPingId = '';
            localFetchPendingPings.delete(msg.requestId);
            finish(true);
            syncLocalFetchSettingsUi();
          } else if (msg.requestId === localFetchExtLastPingId) {
            localFetchExtState = 'ready';
            localFetchExtLastPingId = '';
            syncLocalFetchSettingsUi();
          }
        } else if (msg.type === 'touched:fetch-text-result' && typeof msg.requestId === 'string' && msg.requestId) {
          const finish = localFetchPendingTexts.get(msg.requestId);
          if (finish) {
            localFetchPendingTexts.delete(msg.requestId);
            finish(msg);
          }
        }
      });
    };

    const probeLocalFetchExtensionBridge = (timeoutOverrideMs) => {
      const exactOrigin = getTrustedLocalFetchOrigin();
      if (!exactOrigin || typeof window === 'undefined' || typeof window.postMessage !== 'function') {
        return Promise.resolve(false);
      }
      ensureLocalFetchMessageListener();
      if (localFetchExtState === 'ready') return Promise.resolve(true);
      if (localFetchExtPingPromise) return localFetchExtPingPromise;
      const requestId = 'tp-lf-ping-' + (++localFetchReqSeq);
      localFetchExtLastPingId = requestId;
      const waitMs = Number(timeoutOverrideMs) > 0 ? Number(timeoutOverrideMs) : 45;
      localFetchExtPingPromise = new Promise((resolve) => {
        let settled = false;
        const finish = (ok) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          localFetchPendingPings.delete(requestId);
          localFetchExtPingPromise = null;
          if (!ok && localFetchExtState === 'unknown') localFetchExtState = 'absent';
          resolve(Boolean(ok));
        };
        localFetchPendingPings.set(requestId, finish);
        const timer = setTimeout(() => finish(false), waitMs);
        try {
          window.postMessage({ source: 'touched-page', type: 'touched:bridge-ping', requestId }, exactOrigin);
        } catch (error) {
          console.warn('[touched.page] Local bridge ping postMessage failed:', error);
          finish(false);
        }
      });
      return localFetchExtPingPromise;
    };

    const validateBridgeTextUrl = (rawUrl) => {
      if (typeof rawUrl !== 'string' || !rawUrl || rawUrl.length > 2048 || /[\\s\\u0000-\\u001f\\u007f]/.test(rawUrl)) {
        throw new Error('Invalid local fetch bridge URL');
      }
      let parsed;
      try {
        parsed = new URL(rawUrl);
      } catch (error) {
        console.warn('[touched.page] Local fetch bridge URL parse failed:', error);
        throw new Error('Invalid local fetch bridge URL');
      }
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password || !parsed.hostname) {
        throw new Error('Local fetch bridge requires clean HTTPS URL');
      }
      return parsed.href;
    };

    const validateBridgeTextResponse = (res) => {
      if (!res || typeof res !== 'object') throw new Error('Invalid bridge response');
      if (typeof res.status !== 'number' || !Number.isFinite(res.status) || res.status < 100 || res.status > 599) {
        throw new Error('Invalid bridge response status');
      }
      if (typeof res.finalUrl !== 'string' || !res.finalUrl.trim()) {
        throw new Error('Invalid bridge response finalUrl');
      }
      let fu;
      try {
        fu = new URL(res.finalUrl);
      } catch (error) {
        console.warn('[touched.page] Invalid bridge finalUrl:', error);
        throw new Error('Invalid bridge response finalUrl');
      }
      if ((fu.protocol !== 'https:' && fu.protocol !== 'http:') || fu.username || fu.password) {
        throw new Error('Invalid bridge response finalUrl protocol');
      }
      if (typeof res.contentType !== 'string') {
        throw new Error('Invalid bridge response contentType');
      }
      if (typeof res.body !== 'string' || res.body.length > LOCAL_FETCH_MAX_BODY) {
        throw new Error('Invalid or oversized bridge response body');
      }
      return {
        status: Math.trunc(res.status),
        finalUrl: fu.href,
        contentType: res.contentType,
        body: res.body,
      };
    };

    const fetchPublicTextViaBridge = async (rawUrl, opts) => {
      const cleanUrl = validateBridgeTextUrl(rawUrl);
      const signal = opts && opts.signal;
      if (signal && signal.aborted) {
        const abErr = new Error('Aborted');
        abErr.name = 'AbortError';
        throw abErr;
      }
      const rawTimeout = opts && opts.timeoutMs !== undefined ? Number(opts.timeoutMs) : 8500;
      const timeoutMs = Number.isFinite(rawTimeout) ? Math.max(1000, Math.min(10000, Math.round(rawTimeout))) : 8500;
      const bridgeOpts = {
        ...(opts && typeof opts.accept === 'string' && opts.accept ? { accept: opts.accept } : {}),
        timeoutMs,
        ...(opts && opts.userAgentProfile ? { userAgentProfile: opts.userAgentProfile } : {}),
      };

      const runWithLimits = (startPromise, onCleanup) => new Promise((resolve, reject) => {
        let settled = false;
        const cleanup = () => {
          clearTimeout(timer);
          if (signal) signal.removeEventListener('abort', onAbort);
          if (onCleanup) onCleanup();
        };
        const doneOk = (val) => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve(val);
        };
        const doneErr = (err) => {
          if (settled) return;
          settled = true;
          cleanup();
          reject(err);
        };
        const onAbort = () => {
          const abErr = new Error('Aborted');
          abErr.name = 'AbortError';
          doneErr(abErr);
        };
        if (signal) signal.addEventListener('abort', onAbort, { once: true });
        const timer = setTimeout(() => {
          const tErr = new Error('Local fetch bridge timeout');
          tErr.name = 'TimeoutError';
          doneErr(tErr);
        }, timeoutMs);
        Promise.resolve(startPromise()).then(doneOk, doneErr);
      });

      if (hasTauriFetchBridge()) {
        const rawRes = await runWithLimits(() => window.__TOUCHED_TAURI_BRIDGE__.fetchPublicText(cleanUrl, bridgeOpts));
        return validateBridgeTextResponse(rawRes);
      }

      if (hasExtMockFetchBridge()) {
        const rawRes = await runWithLimits(() => window.__TOUCHED_EXTENSION_BRIDGE__.fetchPublicText(cleanUrl, bridgeOpts));
        return validateBridgeTextResponse(rawRes);
      }

      if (localFetchExtState !== 'ready' && localFetchExtPingPromise) {
        await localFetchExtPingPromise;
        if (signal && signal.aborted) {
          const abErr = new Error('Aborted');
          abErr.name = 'AbortError';
          throw abErr;
        }
      }

      const exactOrigin = getTrustedLocalFetchOrigin();
      if (localFetchExtState !== 'ready' || !exactOrigin || typeof window === 'undefined' || typeof window.postMessage !== 'function') {
        throw new Error('Local fetch bridge unavailable');
      }

      const requestId = 'tp-txt-' + (++localFetchReqSeq);
      const msgRes = await runWithLimits(
        () => new Promise((resolve, reject) => {
          localFetchPendingTexts.set(requestId, resolve);
          try {
            window.postMessage({
              source: 'touched-page',
              type: 'touched:fetch-text',
              requestId,
              url: cleanUrl,
              ...bridgeOpts,
            }, exactOrigin);
          } catch (error) {
            localFetchPendingTexts.delete(requestId);
            reject(error);
          }
        }),
        () => localFetchPendingTexts.delete(requestId),
      );
      if (!msgRes || msgRes.ok !== true) {
        throw new Error((msgRes && typeof msgRes.error === 'string' && msgRes.error) || 'Extension text fetch failed');
      }
      return validateBridgeTextResponse(msgRes);
    };

    if (typeof document !== 'undefined' && typeof window !== 'undefined' && !window.__tpLocalFetchClickBound) {
      window.__tpLocalFetchClickBound = true;
      document.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-settings-local-fetch-mode]') : null;
        if (!btn || btn.disabled) return;
        ev.preventDefault();
        const rawNext = btn.getAttribute('data-settings-local-fetch-mode');
        if (rawNext !== 'auto' && rawNext !== 'local_only') return;
        const prevMode = getLocalFetchMode();
        if (prevMode === rawNext) return;
        const nextMode = setLocalFetchMode(rawNext);
        const group = btn.closest('[data-settings-local-fetch-group]');
        const msg = nextMode === 'local_only'
          ? ((group && group.getAttribute('data-saved-only')) || ${savedOnlyJs})
          : ((group && group.getAttribute('data-saved-auto')) || ${savedAutoJs});
        const toastFn = typeof showToast === 'function'
          ? showToast
          : (typeof window !== 'undefined' && typeof window.tpShowToast === 'function' ? window.tpShowToast : null);
        if (toastFn && msg) toastFn({ message: msg, tone: 'success' });
      });
    }

    if (typeof window !== 'undefined') {
      window.__tpSyncLocalFetchSettingsUi = syncLocalFetchSettingsUi;
      window.__tpLocalFetchBridge = {
        STORAGE_KEY: LOCAL_FETCH_MODE_KEY,
        hasLocalFetchBridge,
        getLocalFetchMode,
        setLocalFetchMode,
        fetchPublicTextViaBridge,
        syncLocalFetchSettingsUi,
      };
      ensureLocalFetchMessageListener();
      if (getTrustedLocalFetchOrigin() && typeof window.postMessage === 'function') {
        void probeLocalFetchExtensionBridge();
      }
      if (typeof tpDeferInitToMount === 'undefined') syncLocalFetchSettingsUi();
    }
`;
}
