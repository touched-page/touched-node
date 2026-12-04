export function renderSettingsInvitesScript(): string {
  return `
    (function initSettingsInvites() {
      const emitInviteToast = (message, tone) => {
        const fn = typeof showToast === 'function'
          ? showToast
          : (typeof window !== 'undefined' && typeof window.tpShowToast === 'function' ? window.tpShowToast : null);
        if (fn && message) fn({ message, ...(tone ? { tone } : {}) });
      };

      const getFetch = () => (typeof window !== 'undefined' && typeof window.fetch === 'function' ? window.fetch.bind(window) : fetch);

      const formatShortDate = (iso) => {
        if (!iso) return '';
        const s = String(iso).slice(0, 10);
        return /^\\d{4}-\\d{2}-\\d{2}$/.test(s) ? s : String(iso);
      };

      const COPY_LINK_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';

      const buildAdminInviteRowEl = (section, invite) => {
        const origin = (section.getAttribute('data-origin') || location.origin || '').replace(/\\/+$/, '');
        const inviteUrl = origin + '/login?invite=' + encodeURIComponent(invite.code);
        const copyLabel = section.getAttribute('data-label-copy') || 'Copy invite link';
        const revokeLabel = section.getAttribute('data-label-revoke') || 'Revoke';
        const activeLabel = section.getAttribute('data-label-active') || 'Active';
        const neverLabel = section.getAttribute('data-label-never') || 'Never';
        const usedTpl = section.getAttribute('data-label-used-tpl') || '{used}/{max}';
        const usageText = usedTpl.replace('{used}', String(invite.usedCount ?? 0)).replace('{max}', String(invite.maxUses ?? 1));
        const expiryText = invite.expiresAt ? formatShortDate(invite.expiresAt) : neverLabel;

        const row = document.createElement('div');
        row.className = 'tp-key-row tp-invite-row';
        row.setAttribute('data-admin-invite-row', invite.id);
        row.setAttribute('data-invite-status', invite.status || 'active');

        const meta = document.createElement('div');
        meta.className = 'tp-key-meta';

        const codeEl = document.createElement('code');
        codeEl.className = 'tp-key-prefix tp-invite-code-tag';
        codeEl.textContent = invite.code;
        meta.appendChild(codeEl);

        const statusEl = document.createElement('span');
        statusEl.className = 'tp-meta-status is-ok';
        statusEl.setAttribute('data-invite-status-pill', 'active');
        statusEl.textContent = activeLabel;
        meta.appendChild(statusEl);

        const usageEl = document.createElement('span');
        usageEl.className = 'tp-key-scopes';
        usageEl.setAttribute('data-invite-usage', '');
        usageEl.textContent = usageText;
        meta.appendChild(usageEl);

        const dateEl = document.createElement('span');
        dateEl.className = 'tp-key-date';
        dateEl.textContent = expiryText;
        meta.appendChild(dateEl);

        if (invite.note) {
          const noteEl = document.createElement('span');
          noteEl.className = 'tp-invite-note';
          noteEl.textContent = invite.note;
          meta.appendChild(noteEl);
        }

        const actions = document.createElement('div');
        actions.className = 'tp-invite-row-actions';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'tp-btn-outline tp-btn-sm tp-icon-btn';
        copyBtn.setAttribute('data-admin-invite-copy', inviteUrl);
        copyBtn.setAttribute('title', copyLabel);
        copyBtn.setAttribute('aria-label', copyLabel);
        copyBtn.innerHTML = COPY_LINK_SVG + '<span class="sr-only"></span>';
        copyBtn.querySelector('.sr-only').textContent = copyLabel;
        actions.appendChild(copyBtn);

        const revokeBtn = document.createElement('button');
        revokeBtn.type = 'button';
        revokeBtn.className = 'tp-btn-outline tp-btn-danger tp-btn-sm';
        revokeBtn.setAttribute('data-admin-invite-revoke', invite.id);
        revokeBtn.textContent = revokeLabel;
        actions.appendChild(revokeBtn);

        row.appendChild(meta);
        row.appendChild(actions);
        return row;
      };

      const prefillInviteInputFromUrl = () => {
        try {
          const input = document.querySelector('[data-invite-redeem-input]');
          if (!input || String(input.value || '').trim()) return;
          const raw = new URLSearchParams(window.location.search || '').get('invite') || '';
          const cleaned = raw.trim().replace(/[\\s-]+/g, '').toUpperCase();
          if (/^[A-Z0-9]{4,32}$/.test(cleaned)) {
            input.value = cleaned;
          }
        } catch (err) {
          console.warn('[touched.page] Invite query prefill skipped:', err);
        }
      };
      if (typeof window !== 'undefined') window.__tpPrefillSettingsInvite = prefillInviteInputFromUrl;
      prefillInviteInputFromUrl();

      document.addEventListener('click', async (e) => {
        const usesBtn = e.target?.closest?.('[data-admin-invite-uses]');
        if (usesBtn) {
          const form = usesBtn.closest('[data-admin-invite-form]');
          if (!form) return;
          const val = usesBtn.getAttribute('data-admin-invite-uses') || '1';
          const hiddenInput = form.querySelector('[data-admin-invite-uses-input]');
          if (hiddenInput) hiddenInput.value = val;
          form.querySelectorAll('[data-admin-invite-uses]').forEach((btn) => {
            const active = btn === usesBtn;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', String(active));
          });
          return;
        }

        const expBtn = e.target?.closest?.('[data-admin-invite-expiry]');
        if (expBtn) {
          const form = expBtn.closest('[data-admin-invite-form]');
          if (!form) return;
          const val = expBtn.getAttribute('data-admin-invite-expiry') || '';
          const hiddenInput = form.querySelector('[data-admin-invite-expiry-input]');
          if (hiddenInput) hiddenInput.value = val;
          form.querySelectorAll('[data-admin-invite-expiry]').forEach((btn) => {
            const active = btn === expBtn;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', String(active));
          });
          return;
        }

        const copyBtn = e.target?.closest?.('[data-admin-invite-copy]');
        if (copyBtn) {
          const section = copyBtn.closest('[data-settings-admin-invites-section]');
          const url = copyBtn.getAttribute('data-admin-invite-copy') || '';
          const copiedMsg = section?.getAttribute('data-label-copied') || 'Copied';
          const failMsg = section?.getAttribute('data-label-copy-failed') || 'Copy failed';
          if (!url) return;
          try {
            if (navigator?.clipboard?.writeText) {
              await navigator.clipboard.writeText(url);
            } else {
              const ta = document.createElement('textarea');
              ta.value = url;
              ta.style.position = 'fixed';
              ta.style.opacity = '0';
              document.body.appendChild(ta);
              ta.select();
              document.execCommand('copy');
              ta.remove();
            }
            emitInviteToast(copiedMsg);
          } catch (err) {
            console.warn('[touched.page] Invite link copy failed:', err);
            emitInviteToast(failMsg, 'error');
          }
          return;
        }

        const revokeBtn = e.target?.closest?.('[data-admin-invite-revoke]');
        if (revokeBtn) {
          if (revokeBtn.disabled) return;
          const section = revokeBtn.closest('[data-settings-admin-invites-section]');
          const id = revokeBtn.getAttribute('data-admin-invite-revoke') || '';
          if (!section || !id) return;
          revokeBtn.disabled = true;
          try {
            const res = await getFetch()('/api/admin/invites/' + encodeURIComponent(id) + '/revoke', {
              method: 'POST',
              headers: { Accept: 'application/json', 'X-Requested-With': 'fetch' },
            });
            const data = await res.json().catch((err) => {
              console.warn('[touched.page] Non-JSON revoke invite response:', err);
              return null;
            });
            if (!res.ok || !data?.ok) {
              revokeBtn.disabled = false;
              emitInviteToast(section.getAttribute('data-msg-failed') || 'Action failed', 'error');
              return;
            }
            const row = revokeBtn.closest('[data-admin-invite-row]');
            if (row) {
              row.setAttribute('data-invite-status', 'revoked');
              const pill = row.querySelector('[data-invite-status-pill]');
              if (pill) {
                pill.className = 'tp-meta-status is-err';
                pill.setAttribute('data-invite-status-pill', 'revoked');
                pill.textContent = section.getAttribute('data-label-revoked') || 'Revoked';
              }
              row.querySelector('.tp-invite-row-actions')?.remove();
            }
            revokeBtn.remove();
            emitInviteToast(section.getAttribute('data-msg-revoked') || 'Revoked');
          } catch (err) {
            console.warn('[touched.page] Revoke invite request failed:', err);
            revokeBtn.disabled = false;
            emitInviteToast(section.getAttribute('data-msg-failed') || 'Action failed', 'error');
          }
        }
      });

      document.addEventListener('submit', async (e) => {
        const redeemForm = e.target?.matches?.('[data-invite-redeem-form]') ? e.target : null;
        if (redeemForm) {
          e.preventDefault();
          const section = redeemForm.closest('[data-settings-invite-redeem-section]');
          const input = redeemForm.querySelector('[data-invite-redeem-input]');
          const btn = redeemForm.querySelector('[data-invite-redeem-submit]');
          const statusEl = section?.querySelector('[data-invite-redeem-status]');
          if (!section || !input || !btn || btn.disabled) return;

          const code = String(input.value || '').trim();
          const defaultLabel = section.getAttribute('data-label-default') || btn.textContent || '';
          const busyLabel = section.getAttribute('data-label-busy') || defaultLabel;
          const setStatus = (msg, isOk) => {
            if (!statusEl) return;
            statusEl.textContent = msg;
            statusEl.classList.toggle('is-ok', Boolean(isOk));
            statusEl.classList.toggle('is-err', !isOk);
            statusEl.hidden = !msg;
          };

          if (!code) {
            setStatus(section.getAttribute('data-err-invalid') || 'Invalid code', false);
            input.focus();
            return;
          }

          btn.disabled = true;
          btn.textContent = busyLabel;
          setStatus('', true);
          try {
            const res = await getFetch()('/api/me/redeem-invite', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-Requested-With': 'fetch',
              },
              body: JSON.stringify({ code }),
            });
            const data = await res.json().catch((err) => {
              console.warn('[touched.page] Non-JSON redeem invite response:', err);
              return null;
            });
            if (!res.ok || !data?.ok) {
              const errCode = data?.code || data?.error || '';
              let msg = section.getAttribute('data-err-failed') || 'Redeem failed';
              if (errCode === 'invalid_code') msg = section.getAttribute('data-err-invalid') || msg;
              else if (errCode === 'invite_not_found') msg = section.getAttribute('data-err-not-found') || msg;
              else if (errCode === 'invite_revoked') msg = section.getAttribute('data-err-revoked') || msg;
              else if (errCode === 'invite_expired') msg = section.getAttribute('data-err-expired') || msg;
              else if (errCode === 'invite_exhausted') msg = section.getAttribute('data-err-exhausted') || msg;
              setStatus(msg, false);
              btn.disabled = false;
              btn.textContent = defaultLabel;
              return;
            }
            const okMsg = section.getAttribute('data-msg-success') || 'Unlocked';
            const unlockedShort = section.getAttribute('data-msg-unlocked-short') || okMsg;
            const publishingUnlocked = section.getAttribute('data-msg-publishing-unlocked') || okMsg;
            const bodyEl = section.querySelector('[data-invite-redeem-body]');
            if (bodyEl) {
              bodyEl.innerHTML = '';
              const badge = document.createElement('span');
              badge.className = 'tp-meta-status is-ok';
              badge.setAttribute('data-invite-unlocked-badge', '');
              badge.textContent = okMsg;
              bodyEl.appendChild(badge);
            }
            document.querySelectorAll('[data-settings-publish-status]').forEach((el) => {
              el.classList.add('is-ok');
              el.textContent = publishingUnlocked;
            });
            document.querySelectorAll('[data-settings-mob-status]').forEach((el) => {
              el.classList.add('is-ok');
              el.textContent = unlockedShort;
            });
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            emitInviteToast(okMsg);
          } catch (err) {
            console.warn('[touched.page] Redeem invite request failed:', err);
            setStatus(section.getAttribute('data-err-failed') || 'Redeem failed', false);
            btn.disabled = false;
            btn.textContent = defaultLabel;
          }
          return;
        }

        const adminForm = e.target?.matches?.('[data-admin-invite-form]') ? e.target : null;
        if (adminForm) {
          e.preventDefault();
          const section = adminForm.closest('[data-settings-admin-invites-section]');
          const submitBtn = adminForm.querySelector('[data-admin-invite-submit]');
          const usesInput = adminForm.querySelector('[data-admin-invite-uses-input]');
          const expInput = adminForm.querySelector('[data-admin-invite-expiry-input]');
          const noteInput = adminForm.querySelector('[data-admin-invite-note-input]');
          if (!section || !submitBtn || submitBtn.disabled) return;

          const defaultLabel = section.getAttribute('data-label-default') || submitBtn.textContent || '';
          const busyLabel = section.getAttribute('data-label-busy') || defaultLabel;
          submitBtn.disabled = true;
          submitBtn.textContent = busyLabel;

          try {
            const rawExp = expInput ? String(expInput.value || '').trim() : '';
            const payload = {
              maxUses: Number(usesInput?.value || 1) || 1,
              expiresInDays: rawExp ? Number(rawExp) : null,
              note: noteInput ? String(noteInput.value || '').trim() : '',
            };
            const res = await getFetch()('/api/admin/invites', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-Requested-With': 'fetch',
              },
              body: JSON.stringify(payload),
            });
            const data = await res.json().catch((err) => {
              console.warn('[touched.page] Non-JSON create invite response:', err);
              return null;
            });
            if (!res.ok || !data?.ok || !data?.invite) {
              emitInviteToast(section.getAttribute('data-msg-failed') || 'Action failed', 'error');
              submitBtn.disabled = false;
              submitBtn.textContent = defaultLabel;
              return;
            }
            const listEl = section.querySelector('[data-admin-invite-list]');
            const emptyEl = section.querySelector('[data-admin-invite-empty]');
            if (listEl) listEl.prepend(buildAdminInviteRowEl(section, data.invite));
            if (emptyEl) emptyEl.hidden = true;
            if (noteInput) noteInput.value = '';
            emitInviteToast(section.getAttribute('data-msg-created') || 'Created');
          } catch (err) {
            console.warn('[touched.page] Create invite request failed:', err);
            emitInviteToast(section.getAttribute('data-msg-failed') || 'Action failed', 'error');
          } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = defaultLabel;
          }
        }
      });
    })();
`;
}
