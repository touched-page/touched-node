import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderSettingsDeleteAccountScript(config?: ClientScriptConfig): string {
  const staticCfg = config ?? { i18nStrings: { accountDeletedToast: '' } };
  const deletedToastExpr = cfgJs(
    staticCfg,
    "TP_CFG.i18nStrings?.accountDeletedToast || ''",
    staticCfg.i18nStrings?.accountDeletedToast || '',
  );

  return `
    (function initSettingsDeleteAccount() {
      const emitDeletedToast = (opts) => {
        const fn = typeof showToast === 'function'
          ? showToast
          : (typeof window !== 'undefined' && typeof window.tpShowToast === 'function' ? window.tpShowToast : null);
        if (fn) fn(opts);
      };

      const checkAccountDeletedToast = () => {
        try {
          if (typeof window === 'undefined' || !window.location) return;
          const url = new URL(window.location.href);
          if (url.searchParams.get('accountDeleted') !== '1') return;
          url.searchParams.delete('accountDeleted');
          const searchStr = url.searchParams.toString();
          const nextRel = url.pathname + (searchStr ? '?' + searchStr : '') + url.hash;
          if (window.history && typeof window.history.replaceState === 'function') {
            window.history.replaceState(null, '', nextRel || '/');
          }
          if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
          const msg = ${deletedToastExpr};
          if (msg) emitDeletedToast({ message: msg });
        } catch (err) {
          console.warn('[touched.page] Account deleted toast check skipped:', err);
        }
      };

      if (typeof window !== 'undefined') window.__tpCheckAccountDeletedToast = checkAccountDeletedToast;
      checkAccountDeletedToast();

      const normalizeHandleVal = (raw) => String(raw || '').trim().replace(/^@+/, '').toLowerCase();
      const getFetch = () => (typeof fetch === 'function' ? fetch : window.fetch.bind(window));

      const openDeleteDialog = (dialog) => {
        if (!dialog) return;
        if (typeof dialog.showModal === 'function') {
          try {
            if (!dialog.open) dialog.showModal();
          } catch (err) {
            console.warn('[touched.page] Delete account showModal fallback:', err);
          }
        }
        if (!dialog.hasAttribute('open')) dialog.setAttribute('open', '');
      };

      const closeDeleteDialog = (dialog) => {
        if (!dialog) return;
        if (typeof dialog.close === 'function') {
          try {
            if (dialog.open) dialog.close();
          } catch (err) {
            console.warn('[touched.page] Delete account close fallback:', err);
          }
        }
        dialog.removeAttribute('open');
      };

      const syncDeleteMatch = (dialog) => {
        if (!dialog) return false;
        const input = dialog.querySelector('[data-delete-account-input]');
        const submitBtn = dialog.querySelector('[data-delete-account-submit]');
        const expected = normalizeHandleVal(dialog.getAttribute('data-expected-handle'));
        const entered = normalizeHandleVal(input ? input.value : '');
        const matched = Boolean(expected && entered === expected);
        if (submitBtn) submitBtn.disabled = !matched;
        return matched;
      };

      document.addEventListener('input', (e) => {
        const input = e.target?.matches?.('[data-delete-account-input]') ? e.target : null;
        if (!input) return;
        const dialog = input.closest('[data-delete-account-dialog]');
        if (!dialog) return;
        syncDeleteMatch(dialog);
        const errEl = dialog.querySelector('[data-delete-account-error]');
        if (errEl && !errEl.hidden) {
          errEl.textContent = '';
          errEl.hidden = true;
        }
      });

      document.addEventListener('click', (e) => {
        const closeBtn = e.target?.closest?.('[data-delete-account-dialog] [data-dialog-close]');
        if (closeBtn) {
          e.preventDefault();
          closeDeleteDialog(closeBtn.closest('[data-delete-account-dialog]'));
          return;
        }

        const trigger = e.target?.closest?.('[data-delete-account-trigger]');
        if (!trigger) return;
        e.preventDefault();
        const dialog = document.querySelector('[data-delete-account-dialog]');
        if (!dialog) return;
        const input = dialog.querySelector('[data-delete-account-input]');
        const submitBtn = dialog.querySelector('[data-delete-account-submit]');
        const errEl = dialog.querySelector('[data-delete-account-error]');
        if (input) input.value = '';
        if (errEl) {
          errEl.textContent = '';
          errEl.hidden = true;
        }
        if (submitBtn) {
          const defLabel = submitBtn.getAttribute('data-label-default');
          if (defLabel) submitBtn.textContent = defLabel;
          submitBtn.disabled = true;
        }
        openDeleteDialog(dialog);
        if (input) input.focus();
      });

      document.addEventListener('submit', async (e) => {
        const form = e.target?.matches?.('[data-delete-account-form]') ? e.target : null;
        if (!form) return;
        e.preventDefault();
        const dialog = form.closest('[data-delete-account-dialog]') || document.querySelector('[data-delete-account-dialog]');
        const input = form.querySelector('[data-delete-account-input]');
        const submitBtn = form.querySelector('[data-delete-account-submit]');
        const errEl = form.querySelector('[data-delete-account-error]');
        if (!dialog || !input || !submitBtn) return;

        if (!syncDeleteMatch(dialog)) {
          if (errEl) {
            errEl.textContent = dialog.getAttribute('data-err-mismatch') || 'Handle mismatch';
            errEl.hidden = false;
          }
          input.focus();
          return;
        }

        if (errEl) {
          errEl.textContent = '';
          errEl.hidden = true;
        }
        const defaultLabel = submitBtn.getAttribute('data-label-default') || submitBtn.textContent || '';
        const busyLabel = submitBtn.getAttribute('data-label-busy') || defaultLabel;
        submitBtn.disabled = true;
        submitBtn.textContent = busyLabel;

        try {
          const res = await getFetch()('/api/me', {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              'X-Requested-With': 'fetch',
            },
            body: JSON.stringify({ confirmHandle: input.value }),
          });
          const data = await res.json().catch((err) => {
            console.warn('[touched.page] Non-JSON delete account response:', err);
            return null;
          });
          if (!res.ok || !data?.ok) {
            const code = data?.code || data?.error || '';
            const msg = code === 'confirm_handle_mismatch'
              ? (dialog.getAttribute('data-err-mismatch') || 'Handle mismatch')
              : (dialog.getAttribute('data-err-failed') || 'Delete failed');
            if (errEl) {
              errEl.textContent = msg;
              errEl.hidden = false;
            }
            submitBtn.textContent = defaultLabel;
            syncDeleteMatch(dialog);
            return;
          }
          closeDeleteDialog(dialog);
          const profileForm = document.querySelector('[data-settings-profile-form]');
          if (profileForm) profileForm.removeAttribute('data-form-dirty');
          if (typeof window !== 'undefined' && typeof window.__tpClearSoftNavCache === 'function') {
            window.__tpClearSoftNavCache();
          }
          if (typeof window !== 'undefined' && window.location && typeof window.location.assign === 'function') {
            window.location.assign('/?accountDeleted=1');
          }
        } catch (err) {
          console.warn('[touched.page] Delete account request failed:', err);
          if (errEl) {
            errEl.textContent = dialog.getAttribute('data-err-failed') || 'Delete failed';
            errEl.hidden = false;
          }
          submitBtn.textContent = defaultLabel;
          syncDeleteMatch(dialog);
        }
      });
    })();
`;
}
