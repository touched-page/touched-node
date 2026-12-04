import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';

/**
 * Shared optimistic AJAX action helper: in-flight lock/dedup, optimistic apply,
 * JSON validation, 401 redirect with rollback, failure rollback + Toast, and
 * Soft-Nav cache invalidation.
 */
export function renderAjaxActionScript(config: ClientScriptConfig): string {
  const loginReturnToBase = (config.loginPath || '/login') + '?returnTo=';
  const loginReturnToBaseJs = cfgJs(config, "(TP_CFG.loginPath || '/login') + '?returnTo='", loginReturnToBase);
  return `    const tpInFlightActions = new Set();
    const runOptimisticAction = (opts) => {
      if (!opts || !opts.url) return Promise.resolve(null);
      const key = opts.lockKey ? String(opts.lockKey) : '';
      const els = Array.isArray(opts.lockElements) ? opts.lockElements.filter(Boolean) : (opts.lockEl ? [opts.lockEl] : []);
      const lockMode = opts.lockMode || 'busy';
      const usesBusy = lockMode === 'busy' || lockMode === 'both';
      const usesDisabled = lockMode === 'disabled' || lockMode === 'both';
      if ((key && tpInFlightActions.has(key)) || els.some((el) => (usesBusy && el.dataset?.busy === '1') || (usesDisabled && Boolean(el.disabled)))) {
        return Promise.resolve(null);
      }
      const setLocked = (locked) => {
        if (key) { if (locked) tpInFlightActions.add(key); else tpInFlightActions.delete(key); }
        els.forEach((el) => {
          if (usesBusy && el.dataset) { if (locked) el.dataset.busy = '1'; else delete el.dataset.busy; }
          if (usesDisabled && 'disabled' in el) el.disabled = locked;
        });
      };
      setLocked(true);
      if (typeof opts.optimistic === 'function') opts.optimistic();
      const headers = Object.assign({ accept: 'application/json', 'x-requested-with': 'fetch' }, opts.headers || {});
      const fetchInit = { method: opts.method || 'POST', headers };
      if (opts.body !== undefined) {
        if (!headers['content-type'] && !headers['Content-Type']) headers['content-type'] = 'application/json';
        fetchInit.body = typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body);
      }
      let rolledBack = false;
      const doRollback = () => { if (!rolledBack) { rolledBack = true; if (typeof opts.rollback === 'function') opts.rollback(); } };
      const emitToast = (spec, tone) => {
        if (!spec || typeof showToast !== 'function') return;
        showToast(typeof spec === 'string' ? (tone ? { message: spec, tone } : { message: spec }) : (tone && !spec.tone ? Object.assign({ tone }, spec) : spec));
      };
      return fetch(opts.url, fetchInit)
        .then(async (res) => {
          if (res.status === 401 && opts.redirectOn401 !== false) {
            doRollback();
            location.href = ${loginReturnToBaseJs} + encodeURIComponent(location.pathname + location.search);
            return null;
          }
          const data = opts.parseJson === false ? null : await res.json().catch((error) => {
            console.warn('[touched.page] ' + (opts.label || 'AJAX') + ' JSON parse fallback:', error);
            return null;
          });
          const valid = typeof opts.validate === 'function'
            ? Boolean(res.ok && opts.validate(data, res))
            : (opts.parseJson === false ? res.ok : Boolean(res.ok && data && data.ok !== false));
          if (!valid) throw new Error('HTTP ' + res.status);
          if (opts.clearSoftNav !== false && typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
          if (opts.unlockBeforeCommit) setLocked(false);
          if (typeof opts.commit === 'function') await opts.commit(data, res);
          if (opts.successToast) emitToast(typeof opts.successToast === 'function' ? opts.successToast(data, res) : opts.successToast);
          return data === null ? true : data;
        })
        .catch((error) => {
          doRollback();
          console.warn('[touched.page] ' + (opts.label || 'AJAX') + ' failed:', error);
          if (opts.errorToast) emitToast(typeof opts.errorToast === 'function' ? opts.errorToast(error) : opts.errorToast, 'error');
          return null;
        })
        .finally(() => { if (!opts.keepLockedOnSuccess || rolledBack) setLocked(false); });
    };
    if (typeof window !== 'undefined') window.__tpRunOptimisticAction = runOptimisticAction;
`;
}
