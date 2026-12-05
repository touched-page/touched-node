export function renderWorkEditAliasesScript(): string {
  return `    (() => {
      const aliasDelIcon = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
      const normAliasKey = (v) => String(v || '').normalize('NFKC').replace(/[\\uFF5E\\u301C\\u223C]/g, '~').replace(/\\u3000/g, ' ').replace(/\\s+/g, ' ').trim().toLowerCase();

      const appendSavedAliasChip = (field, resolvedTitle) => {
        if (!field || !resolvedTitle) return;
        let list = field.querySelector('[data-work-existing-aliases]');
        if (!list) {
          list = document.createElement('div');
          list.className = 'pn-edit-aliases-list';
          list.setAttribute('data-work-existing-aliases', '');
          list.setAttribute('data-alias-delete-action', field.getAttribute('data-alias-delete-action') || '');
          list.setAttribute('data-alias-removed-msg', field.getAttribute('data-alias-removed-msg') || '');
          list.setAttribute('data-alias-failed-msg', field.getAttribute('data-alias-failed-msg') || '');
          const labelEl = document.createElement('span');
          labelEl.className = 'pn-edit-aliases-label';
          labelEl.textContent = field.getAttribute('data-alias-existing-label') || '';
          list.appendChild(labelEl);
          field.appendChild(list);
        }
        const resolvedKey = normAliasKey(resolvedTitle);
        const alreadyRendered = Array.from(list.querySelectorAll('[data-alias-chip]')).some((chip) => {
          const cTitle = (chip.querySelector('[data-work-alias-delete]')?.getAttribute('data-alias-title')
            || chip.querySelector('span:not(.pn-edit-alias-loc)')?.textContent || '').trim();
          return Boolean(resolvedKey && normAliasKey(cTitle) === resolvedKey);
        });
        if (!alreadyRendered) {
          const chipEl = document.createElement('span');
          chipEl.className = 'pn-edit-alias-chip';
          chipEl.setAttribute('data-alias-chip', '');
          chipEl.setAttribute('data-alias-locale', 'aliases');
          const titleEl = document.createElement('span');
          titleEl.textContent = resolvedTitle;
          chipEl.append(titleEl);
          const ariaTpl = field.getAttribute('data-alias-remove-aria-tpl') || 'Remove {title}';
          const removeAria = ariaTpl.replace('{title}', resolvedTitle);
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'pn-edit-alias-del';
          delBtn.setAttribute('data-work-alias-delete', '');
          delBtn.setAttribute('data-alias-locale', 'aliases');
          delBtn.setAttribute('data-alias-title', resolvedTitle);
          delBtn.title = removeAria;
          delBtn.setAttribute('aria-label', removeAria);
          delBtn.innerHTML = aliasDelIcon;
          chipEl.append(delBtn);
          list.appendChild(chipEl);
        }
      };

      const removeMatchingCommunityChip = (field, adoptedTitle) => {
        if (!field || !adoptedTitle) return;
        const container = field.querySelector('[data-alias-community-pick]');
        if (!container) return;
        const targetKey = normAliasKey(adoptedTitle);
        Array.from(container.querySelectorAll('[data-community-alias-adopt]')).forEach((btn) => {
          const val = btn.getAttribute('data-community-alias-adopt') || '';
          if (normAliasKey(val) === targetKey) btn.remove();
        });
        if (!container.querySelector('[data-community-alias-adopt]')) container.remove();
      };

      const submitAddAlias = async (field, overrideTitle, triggerBtn) => {
        if (!field) return;
        const input = field.querySelector('[data-edit-alias-input]');
        const addBtn = triggerBtn || field.querySelector('[data-work-alias-add]');
        if (addBtn && addBtn.disabled) return;
        const title = String(overrideTitle !== undefined ? overrideTitle : (input ? input.value : '')).trim();
        if (!title) {
          const emptyMsg = field.getAttribute('data-alias-empty-msg') || '';
          if (typeof showToast === 'function' && emptyMsg) showToast({ message: emptyMsg, tone: 'error' });
          if (input && typeof input.focus === 'function') input.focus();
          return;
        }
        const actionUrl = field.getAttribute('data-alias-add-action') || '';
        if (!actionUrl) return;
        if (addBtn) addBtn.disabled = true;
        try {
          const res = await fetch(actionUrl, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'accept': 'application/json',
              'x-requested-with': 'fetch',
            },
            body: JSON.stringify({ title }),
          });
          const data = await res.json().catch((err) => {
            console.warn('[touched.page] Invalid alias add JSON response:', err);
            return null;
          });
          if (!res.ok || !data || !data.ok) {
            const errMsg = (data && (data.error || data.message)) || field.getAttribute('data-alias-add-failed-msg') || '';
            if (typeof showToast === 'function' && errMsg) showToast({ message: errMsg, tone: 'error' });
            return;
          }
          const resolvedTitle = String(data.title || (data.alias && data.alias.title) || title).trim();
          if (resolvedTitle) {
            appendSavedAliasChip(field, resolvedTitle);
            removeMatchingCommunityChip(field, resolvedTitle);
          }
          if (overrideTitle === undefined && input) input.value = '';
          if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
          const isDup = Boolean(data.duplicate || data.status === 'duplicate' || data.added === false);
          const isPending = data.pendingConsensus === true;
          const okMsg = data.message || (isDup ? field.getAttribute('data-alias-duplicate-msg') : field.getAttribute('data-alias-added-msg')) || '';
          if (typeof showToast === 'function' && okMsg) {
            showToast({ message: okMsg, tone: isDup || isPending ? 'info' : 'success' });
          }
        } catch (error) {
          console.warn('[touched.page] Alias add request failed:', error);
          const errMsg = field.getAttribute('data-alias-add-failed-msg') || '';
          if (typeof showToast === 'function' && errMsg) showToast({ message: errMsg, tone: 'error' });
        } finally {
          if (addBtn) addBtn.disabled = false;
        }
      };

      const submitDeleteAlias = async (btn) => {
        const list = btn.closest('[data-work-existing-aliases]');
        if (!list || btn.disabled) return;
        const actionUrl = list.getAttribute('data-alias-delete-action') || '';
        const locale = btn.getAttribute('data-alias-locale') || 'aliases';
        const title = btn.getAttribute('data-alias-title') || '';
        if (!actionUrl || !title) return;
        btn.disabled = true;
        try {
          const res = await fetch(actionUrl, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'accept': 'application/json', 'x-requested-with': 'fetch' },
            body: JSON.stringify({ locale, title }),
          });
          const data = await res.json().catch((err) => {
            console.warn('[touched.page] Invalid alias delete JSON response:', err);
            return null;
          });
          if (!res.ok || !data || !data.ok) {
            btn.disabled = false;
            const errMsg = (data && (data.error || data.message)) || list.getAttribute('data-alias-failed-msg') || '';
            if (typeof showToast === 'function' && errMsg) showToast({ message: errMsg, tone: 'error' });
            return;
          }
          const chip = btn.closest('[data-alias-chip]');
          if (chip) chip.remove();
          if (!list.querySelector('[data-alias-chip]')) list.remove();
          if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
          const okMsg = data.message || list.getAttribute('data-alias-removed-msg') || '';
          if (typeof showToast === 'function' && okMsg) showToast({ message: okMsg, tone: 'success' });
        } catch (error) {
          console.warn('[touched.page] Alias delete request failed:', error);
          btn.disabled = false;
          const errMsg = list.getAttribute('data-alias-failed-msg') || '';
          if (typeof showToast === 'function' && errMsg) showToast({ message: errMsg, tone: 'error' });
        }
      };

      document.addEventListener('click', (e) => {
        const adoptBtn = e.target.closest('[data-community-alias-adopt]');
        if (adoptBtn) {
          e.preventDefault();
          const field = adoptBtn.closest('[data-work-alias-field]');
          const aliasVal = adoptBtn.getAttribute('data-community-alias-adopt') || '';
          if (field && aliasVal) submitAddAlias(field, aliasVal, adoptBtn);
          return;
        }
        const aliasAddBtn = e.target.closest('[data-work-alias-add]');
        if (aliasAddBtn) {
          e.preventDefault();
          const field = aliasAddBtn.closest('[data-work-alias-field]');
          if (field) submitAddAlias(field);
          return;
        }
        const aliasDelBtn = e.target.closest('[data-work-alias-delete]');
        if (aliasDelBtn) {
          e.preventDefault();
          submitDeleteAlias(aliasDelBtn);
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && e.target && e.target.matches && e.target.matches('[data-edit-alias-input]')) {
          e.preventDefault();
          e.stopPropagation();
          const field = e.target.closest('[data-work-alias-field]');
          if (field) submitAddAlias(field);
        }
      });
    })();
`;
}
