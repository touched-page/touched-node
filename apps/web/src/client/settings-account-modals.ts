export function renderSettingsAccountModalsScript(): string {
  return `
    (function initSettingsAccountModals() {
      const FLASH_TOAST_KEY = 'tp_settings_flash_toast';

      const emitAccountToast = (opts) => {
        const fn = typeof showToast === 'function'
          ? showToast
          : (typeof window !== 'undefined' && typeof window.tpShowToast === 'function' ? window.tpShowToast : null);
        if (fn) fn(opts);
      };

      const readSessionFlashToast = () => {
        try {
          const storage = typeof window !== 'undefined' ? window.sessionStorage : null;
          if (!storage) return;
          const msg = storage.getItem(FLASH_TOAST_KEY);
          if (msg) {
            storage.removeItem(FLASH_TOAST_KEY);
            emitAccountToast({ message: msg });
          }
        } catch (err) {
          console.warn('[touched.page] Failed to read settings flash toast:', err);
        }
      };

      const storeSessionFlashToast = (message) => {
        try {
          const storage = typeof window !== 'undefined' ? window.sessionStorage : null;
          if (storage && message) storage.setItem(FLASH_TOAST_KEY, message);
        } catch (err) {
          console.warn('[touched.page] Failed to persist settings flash toast:', err);
        }
      };

      const openAccountModal = (dialog) => {
        if (!dialog) return;
        if (typeof dialog.showModal === 'function') {
          try {
            if (!dialog.open) dialog.showModal();
          } catch (err) {
            console.warn('[touched.page] Account modal showModal fallback:', err);
          }
        }
        if (!dialog.hasAttribute('open')) dialog.setAttribute('open', '');
      };

      const closeAccountModal = (dialog) => {
        if (!dialog) return;
        if (typeof dialog.close === 'function') {
          try {
            if (dialog.open) dialog.close();
          } catch (err) {
            console.warn('[touched.page] Account modal close fallback:', err);
          }
        }
        dialog.removeAttribute('open');
      };

      const clearProfileDirtyState = () => {
        const form = document.querySelector('[data-settings-profile-form]');
        if (form) {
          form.removeAttribute('data-form-dirty');
          const hint = form.querySelector('[data-settings-dirty-hint]');
          if (hint) hint.hidden = true;
        }
        const mobDot = document.querySelector('[data-settings-mob-dirty-dot]');
        if (mobDot) mobDot.hidden = true;
      };

      const reloadSettingsProfile = () => {
        try {
          if (typeof window !== 'undefined' && window.history && typeof window.history.replaceState === 'function') {
            window.history.replaceState(null, '', '/settings#settings-profile');
          }
        } catch (err) {
          console.warn('[touched.page] Settings replaceState failed:', err);
        }
        try {
          if (typeof window !== 'undefined' && window.location && typeof window.location.reload === 'function') {
            window.location.reload();
          }
        } catch (err) {
          console.warn('[touched.page] Settings reload failed:', err);
        }
      };

      const getFetch = () => (typeof fetch === 'function' ? fetch : window.fetch.bind(window));

      if (typeof window !== 'undefined') window.__tpReadSettingsFlashToast = readSessionFlashToast;
      readSessionFlashToast();

      document.addEventListener('input', (e) => {
        if (e.target?.matches?.('[data-handle-change-input]')) {
          const dlg = e.target.closest('[data-handle-change-dialog]');
          const errEl = dlg?.querySelector('[data-handle-change-error]');
          if (errEl && !errEl.hidden) {
            errEl.textContent = '';
            errEl.hidden = true;
          }
        }
      });

      document.addEventListener('click', async (e) => {
        const closeBtn = e.target?.closest?.('[data-dialog-close]');
        if (closeBtn) {
          const dlg = closeBtn.closest('dialog');
          if (dlg) {
            e.preventDefault();
            closeAccountModal(dlg);
            return;
          }
        }

        if (e.target && e.target.tagName === 'DIALOG' && e.target.classList?.contains('tp-account-modal')) {
          const rect = typeof e.target.getBoundingClientRect === 'function' ? e.target.getBoundingClientRect() : null;
          if (!rect || rect.width === 0 || rect.height === 0 || e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
            closeAccountModal(e.target);
          }
          return;
        }

        const unbindTrigger = e.target?.closest?.('[data-oauth-unbind-trigger]');
        if (unbindTrigger) {
          e.preventDefault();
          if (unbindTrigger.disabled || unbindTrigger.getAttribute('aria-disabled') === 'true') return;
          const dialog = document.querySelector('[data-oauth-unbind-dialog]');
          if (!dialog) return;
          const provider = unbindTrigger.getAttribute('data-provider') || '';
          const providerLabel = unbindTrigger.getAttribute('data-provider-label') || provider;
          const providerAccountId = unbindTrigger.getAttribute('data-provider-account-id') || '';
          const accountHandle = unbindTrigger.getAttribute('data-account-handle') || '';
          const willDropEligibility = unbindTrigger.getAttribute('data-will-drop-eligibility') === '1';

          const targetEl = dialog.querySelector('[data-unbind-target-label]');
          if (targetEl) targetEl.textContent = providerLabel + (accountHandle ? ' ' + accountHandle : '');
          const warnEl = dialog.querySelector('[data-unbind-eligibility-warn]');
          if (warnEl) warnEl.hidden = !willDropEligibility;
          const errEl = dialog.querySelector('[data-unbind-error]');
          if (errEl) {
            errEl.textContent = '';
            errEl.hidden = true;
          }
          const confirmBtn = dialog.querySelector('[data-unbind-confirm-btn]');
          if (confirmBtn) {
            confirmBtn.disabled = false;
            const defLabel = confirmBtn.getAttribute('data-label-default');
            if (defLabel) confirmBtn.textContent = defLabel;
          }
          dialog._tpUnbindTarget = { provider, providerLabel, providerAccountId };
          openAccountModal(dialog);
          return;
        }

        const unbindConfirm = e.target?.closest?.('[data-unbind-confirm-btn]');
        if (unbindConfirm) {
          e.preventDefault();
          const dialog = unbindConfirm.closest('[data-oauth-unbind-dialog]') || document.querySelector('[data-oauth-unbind-dialog]');
          if (!dialog || unbindConfirm.disabled) return;
          const target = dialog._tpUnbindTarget || {};
          const provider = target.provider || '';
          const providerLabel = target.providerLabel || provider;
          const providerAccountId = target.providerAccountId || '';
          if (!provider) return;

          const errEl = dialog.querySelector('[data-unbind-error]');
          if (errEl) {
            errEl.textContent = '';
            errEl.hidden = true;
          }
          const defaultLabel = unbindConfirm.getAttribute('data-label-default') || unbindConfirm.textContent || '';
          const busyLabel = unbindConfirm.getAttribute('data-label-busy') || defaultLabel;
          unbindConfirm.disabled = true;
          unbindConfirm.textContent = busyLabel;

          try {
            const res = await getFetch()('/api/me/oauth/' + encodeURIComponent(provider) + '/unbind', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-Requested-With': 'fetch',
              },
              body: JSON.stringify({ providerAccountId }),
            });
            const data = await res.json().catch((err) => {
              console.warn('[touched.page] Non-JSON OAuth unbind response:', err);
              return null;
            });
            if (!res.ok || !data?.ok) {
              const code = data?.code || '';
              let msg = dialog.getAttribute('data-err-failed') || 'Unlink failed';
              if (code === 'cannot_unbind_last_auth_method') {
                msg = dialog.getAttribute('data-err-last-auth') || msg;
              } else if (code === 'oauth_account_not_found') {
                msg = dialog.getAttribute('data-err-not-found') || msg;
              }
              if (errEl) {
                errEl.textContent = msg;
                errEl.hidden = false;
              }
              unbindConfirm.disabled = false;
              unbindConfirm.textContent = defaultLabel;
              return;
            }
            closeAccountModal(dialog);
            clearProfileDirtyState();
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            const tpl = dialog.getAttribute('data-msg-success') || '{provider}';
            const successMsg = tpl.replace('{provider}', providerLabel);
            storeSessionFlashToast(successMsg);
            emitAccountToast({ message: successMsg });
            reloadSettingsProfile();
          } catch (err) {
            console.warn('[touched.page] OAuth unbind request failed:', err);
            if (errEl) {
              errEl.textContent = dialog.getAttribute('data-err-failed') || 'Unlink failed';
              errEl.hidden = false;
            }
            unbindConfirm.disabled = false;
            unbindConfirm.textContent = defaultLabel;
          }
          return;
        }

        const handleTrigger = e.target?.closest?.('[data-handle-change-trigger]');
        if (handleTrigger) {
          e.preventDefault();
          if (handleTrigger.disabled || handleTrigger.getAttribute('aria-disabled') === 'true') return;
          const dialog = document.querySelector('[data-handle-change-dialog]');
          if (!dialog) return;
          const input = dialog.querySelector('[data-handle-change-input]');
          const errEl = dialog.querySelector('[data-handle-change-error]');
          const submitBtn = dialog.querySelector('[data-handle-change-submit]');
          const currentHandle = handleTrigger.getAttribute('data-current-handle') || '';
          if (input) input.value = currentHandle;
          if (errEl) {
            errEl.textContent = '';
            errEl.hidden = true;
          }
          if (submitBtn) {
            submitBtn.disabled = false;
            const defLabel = submitBtn.getAttribute('data-label-default');
            if (defLabel) submitBtn.textContent = defLabel;
          }
          openAccountModal(dialog);
          if (input) {
            input.focus();
            if (typeof input.select === 'function') input.select();
          }
        }
      });

      document.addEventListener('submit', async (e) => {
        const form = e.target?.matches?.('[data-handle-change-form]') ? e.target : null;
        if (!form) return;
        e.preventDefault();
        const dialog = form.closest('[data-handle-change-dialog]') || document.querySelector('[data-handle-change-dialog]');
        const input = form.querySelector('[data-handle-change-input]');
        const submitBtn = form.querySelector('[data-handle-change-submit]');
        const errEl = form.querySelector('[data-handle-change-error]');
        if (!dialog || !input || !submitBtn || submitBtn.disabled) return;

        if (errEl) {
          errEl.textContent = '';
          errEl.hidden = true;
        }
        const defaultLabel = submitBtn.getAttribute('data-label-default') || submitBtn.textContent || '';
        const busyLabel = submitBtn.getAttribute('data-label-busy') || defaultLabel;
        submitBtn.disabled = true;
        submitBtn.textContent = busyLabel;

        try {
          const res = await getFetch()('/api/me/handle', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              'X-Requested-With': 'fetch',
            },
            body: JSON.stringify({ handle: input.value }),
          });
          const data = await res.json().catch((err) => {
            console.warn('[touched.page] Non-JSON handle change response:', err);
            return null;
          });
          if (!res.ok || !data?.ok) {
            const code = data?.code || '';
            let msg = dialog.getAttribute('data-err-failed') || 'Update failed';
            if (code === 'handle_unchanged') {
              msg = dialog.getAttribute('data-err-unchanged') || msg;
            } else if (code === 'invalid_handle') {
              msg = dialog.getAttribute('data-err-invalid') || msg;
            } else if (code === 'reserved_handle') {
              msg = dialog.getAttribute('data-err-reserved') || msg;
            } else if (code === 'handle_taken') {
              msg = dialog.getAttribute('data-err-taken') || msg;
            } else if (code === 'handle_cooldown') {
              const days = Math.max(
                1,
                Number(data?.remainingDays) || Math.ceil((Number(data?.remainingMs) || 86400000) / 86400000),
              );
              msg = (dialog.getAttribute('data-err-cooldown') || msg).replace('{days}', String(days));
            }
            if (errEl) {
              errEl.textContent = msg;
              errEl.hidden = false;
            }
            submitBtn.disabled = false;
            submitBtn.textContent = defaultLabel;
            input.focus();
            return;
          }
          closeAccountModal(dialog);
          clearProfileDirtyState();
          const nextHandle = String(data.handle || input.value || '').trim();
          const tpl = dialog.getAttribute('data-msg-success') || '@{handle}';
          const successMsg = tpl.replace('{handle}', nextHandle);
          storeSessionFlashToast(successMsg);
          emitAccountToast({ message: successMsg });
          reloadSettingsProfile();
        } catch (err) {
          console.warn('[touched.page] Handle change request failed:', err);
          if (errEl) {
            errEl.textContent = dialog.getAttribute('data-err-failed') || 'Update failed';
            errEl.hidden = false;
          }
          submitBtn.disabled = false;
          submitBtn.textContent = defaultLabel;
          input.focus();
        }
      });
    })();
`;
}
