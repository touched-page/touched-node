import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';

export const OFFICIAL_NODE_ORIGIN = 'https://touched.page';

/**
 * Pure client-side origin validator matching Rust `validate_node_origin`:
 * allows `https://<host>[:port]` (excluding non-443 ports on touched.page)
 * and loopback `http://127.0.0.1:<port>` / `http://localhost:<port>` ONLY.
 */
export function normalizeClientNodeOrigin(raw: unknown): string | null {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed || trimmed.length > 2048 || /[\s\x00-\x1f\x7f]/.test(trimmed)) return null;
  if (trimmed.includes('?') || trimmed.includes('#')) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch (error) {
    console.warn('[touched.page] Invalid custom node URL:', error);
    return null;
  }
  if (parsed.username || parsed.password) return null;
  if (parsed.pathname !== '/' || parsed.search || parsed.hash) return null;
  const host = parsed.hostname.replace(/\.+$/, '').toLowerCase();
  if (!host) return null;

  if (parsed.protocol === 'https:') {
    if ((host === 'touched.page' || host === 'dev.touched.page') && parsed.port) return null;
    if (parsed.port === '0') return null;
    const hostFmt = host.includes(':') && !host.startsWith('[') ? `[${host}]` : host;
    return parsed.port ? `https://${hostFmt}:${parsed.port}` : `https://${hostFmt}`;
  }
  if (parsed.protocol === 'http:') {
    if (host !== '127.0.0.1' && host !== 'localhost') return null;
    const authority = trimmed.slice('http://'.length).split('/')[0] || '';
    const portMatch = authority.match(/:(\d+)$/);
    if (!portMatch) return null;
    const portNum = Number(portMatch[1]);
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) return null;
    return `http://${host}:${portNum}`;
  }
  return null;
}

export function renderAppNodeSwitcherScript(config: ClientScriptConfig): string {
  const a = config.i18nStrings.appClient;
  const cfgApp = (key: string, fallback: string) =>
    cfgJs(config, `TP_CFG.i18nStrings?.appClient?.${key} || ''`, fallback);

  return `
    (() => {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      const OFFICIAL_ORIGIN = '${OFFICIAL_NODE_ORIGIN}';
      let nodeSyncSeq = 0;

      const getNodeBridge = () => {
        const b = window.__TOUCHED_TAURI_BRIDGE__;
        if (!b || typeof b !== 'object') return null;
        if (
          typeof b.getActiveNode !== 'function' ||
          typeof b.setActiveNode !== 'function' ||
          typeof b.probeNodeHealth !== 'function'
        ) {
          return null;
        }
        return b;
      };

      const syncAppSectionDividers = () => {
        const sec = document.querySelector('[data-settings-app-notif-section]');
        if (!sec) return;
        const rows = Array.from(sec.children || []).filter((el) => el.classList && el.classList.contains('tp-setting-row'));
        const visible = rows.filter((row) => !row.hidden);
        rows.forEach((row) => row.classList.remove('tp-setting-row-last'));
        if (visible.length > 0) {
          visible[visible.length - 1].classList.add('tp-setting-row-last');
        }
      };

      const normalizeNodeOrigin = (raw) => {
        const trimmed = String(raw ?? '').trim();
        if (!trimmed || trimmed.length > 2048 || /[\\s\\x00-\\x1f\\x7f]/.test(trimmed)) return null;
        if (trimmed.includes('?') || trimmed.includes('#')) return null;
        let parsed;
        try {
          parsed = new URL(trimmed);
        } catch (error) {
          console.warn('[touched.page] Invalid node origin input:', error);
          return null;
        }
        if (parsed.username || parsed.password) return null;
        if (parsed.pathname !== '/' || parsed.search || parsed.hash) return null;
        const host = parsed.hostname.replace(/\\.+$/, '').toLowerCase();
        if (!host) return null;
        if (parsed.protocol === 'https:') {
          if ((host === 'touched.page' || host === 'dev.touched.page') && parsed.port) return null;
          if (parsed.port === '0') return null;
          const hostFmt = host.includes(':') && !host.startsWith('[') ? ('[' + host + ']') : host;
          return parsed.port ? ('https://' + hostFmt + ':' + parsed.port) : ('https://' + hostFmt);
        }
        if (parsed.protocol === 'http:') {
          if (host !== '127.0.0.1' && host !== 'localhost') return null;
          const authority = trimmed.slice('http://'.length).split('/')[0] || '';
          const portMatch = authority.match(/:(\\d+)$/);
          if (!portMatch) return null;
          const portNum = Number(portMatch[1]);
          if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) return null;
          return 'http://' + host + ':' + portNum;
        }
        return null;
      };

      const applyActiveNodeUi = (origin) => {
        const safe = normalizeNodeOrigin(origin) || OFFICIAL_ORIGIN;
        document.querySelectorAll('[data-settings-app-node-current]').forEach((el) => {
          el.textContent = safe;
        });
        document.querySelectorAll('[data-settings-app-node-reset]').forEach((btn) => {
          btn.disabled = safe === OFFICIAL_ORIGIN;
        });
        document.querySelectorAll('[data-settings-app-node-input]').forEach((input) => {
          if (!input.value && safe !== OFFICIAL_ORIGIN) {
            input.value = safe;
          }
        });
      };

      const syncAppNodeUi = () => {
        const bridge = getNodeBridge();
        const rows = document.querySelectorAll('[data-settings-app-node-row]');
        if (!bridge) {
          rows.forEach((row) => { row.hidden = true; });
          syncAppSectionDividers();
          return;
        }
        document.querySelectorAll('[data-settings-app-notif-section]').forEach((sec) => {
          sec.hidden = false;
        });
        rows.forEach((row) => { row.hidden = false; });
        syncAppSectionDividers();

        const mySeq = ++nodeSyncSeq;
        Promise.resolve(bridge.getActiveNode())
          .then((origin) => {
            if (mySeq !== nodeSyncSeq) return;
            applyActiveNodeUi(origin);
          })
          .catch((error) => {
            console.warn('[touched.page] Unable to read active node origin:', error);
            applyActiveNodeUi(OFFICIAL_ORIGIN);
          });
      };

      document.addEventListener('click', async (ev) => {
        const target = ev.target && ev.target.closest ? ev.target : null;
        if (!target) return;

        const toggleBtn = target.closest('[data-settings-app-node-toggle]');
        if (toggleBtn) {
          ev.preventDefault();
          const row = toggleBtn.closest('[data-settings-app-node-row]');
          const panel = row ? row.querySelector('[data-settings-app-node-panel]') : null;
          if (!panel) return;
          const nextOpen = panel.hidden;
          panel.hidden = !nextOpen;
          toggleBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
          toggleBtn.textContent = nextOpen
            ? (toggleBtn.getAttribute('data-label-close') || '')
            : (toggleBtn.getAttribute('data-label-open') || '');
          if (nextOpen) {
            const input = panel.querySelector('[data-settings-app-node-input]');
            if (input && typeof input.focus === 'function') input.focus();
          }
          return;
        }

        const submitBtn = target.closest('[data-settings-app-node-submit]');
        if (submitBtn) {
          ev.preventDefault();
          if (submitBtn.disabled) return;
          const bridge = getNodeBridge();
          if (!bridge) return;
          const row = submitBtn.closest('[data-settings-app-node-row]');
          const input = row ? row.querySelector('[data-settings-app-node-input]') : null;
          const canonical = normalizeNodeOrigin(input ? input.value : '');
          if (!canonical) {
            if (typeof showToast === 'function') {
              showToast({
                message: ${cfgApp('nodeInvalidToast', a?.nodeInvalidToast ?? 'Enter a valid https:// origin or local http://127.0.0.1:<port>')},
                tone: 'error',
              });
            }
            return;
          }
          const idleLabel = submitBtn.getAttribute('data-label-idle') || submitBtn.textContent || '';
          const busyLabel = submitBtn.getAttribute('data-label-busy') || idleLabel;
          submitBtn.disabled = true;
          submitBtn.textContent = busyLabel;
          try {
            const probe = await bridge.probeNodeHealth(canonical);
            if (!probe || probe.ok !== true) {
              throw new Error('node_health_not_ok');
            }
            const verifiedOrigin = normalizeNodeOrigin(probe.origin) || canonical;
            const saved = await bridge.setActiveNode(verifiedOrigin, verifiedOrigin !== window.location.origin);
            applyActiveNodeUi(saved || verifiedOrigin);
            if (typeof showToast === 'function') {
              showToast({
                message: (${cfgApp('nodeSwitchedToast', a?.nodeSwitchedToast ?? 'Switched to {origin}')}).replace('{origin}', saved || verifiedOrigin),
                tone: 'success',
              });
            }
          } catch (error) {
            console.warn('[touched.page] Custom node probe or switch failed:', error);
            if (typeof showToast === 'function') {
              showToast({
                message: ${cfgApp('nodeHealthFailedToast', a?.nodeHealthFailedToast ?? 'Could not reach that node')},
                tone: 'error',
              });
            }
          } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = idleLabel;
          }
          return;
        }

        const resetBtn = target.closest('[data-settings-app-node-reset]');
        if (resetBtn) {
          ev.preventDefault();
          if (resetBtn.disabled) return;
          const bridge = getNodeBridge();
          if (!bridge) return;
          resetBtn.disabled = true;
          try {
            const saved = await bridge.setActiveNode(OFFICIAL_ORIGIN, window.location.origin !== OFFICIAL_ORIGIN);
            applyActiveNodeUi(saved || OFFICIAL_ORIGIN);
            const row = resetBtn.closest('[data-settings-app-node-row]');
            const input = row ? row.querySelector('[data-settings-app-node-input]') : null;
            if (input) input.value = '';
            if (typeof showToast === 'function') {
              showToast({
                message: ${cfgApp('nodeRestoredToast', a?.nodeRestoredToast ?? 'Restored official node https://touched.page')},
                tone: 'success',
              });
            }
          } catch (error) {
            console.warn('[touched.page] Restore official node failed:', error);
            resetBtn.disabled = false;
            if (typeof showToast === 'function') {
              showToast({
                message: ${cfgApp('nodeSwitchFailedToast', a?.nodeSwitchFailedToast ?? 'Could not switch node')},
                tone: 'error',
              });
            }
          }
        }
      });

      window.__tpSyncAppSectionDividers = syncAppSectionDividers;
      window.__tpSyncAppNodeUi = syncAppNodeUi;
      if (typeof tpDeferInitToMount === 'undefined') syncAppNodeUi();
    })();
`;
}
