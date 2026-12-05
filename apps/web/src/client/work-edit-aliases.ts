export function renderWorkEditAliasesScript(): string {
  return `    (() => {
      const aliasDelIcon = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
      const formatAliasBadge = (loc) => {
        const l = String(loc || '').trim().replace(/_/g, '-').toLowerCase();
        if (l === 'zh-cn' || l === 'zh-hans' || l === 'zh-sg' || l === 'zh') return 'ZH';
        if (l === 'zh-tw' || l === 'zh-hant' || l === 'zh-hk' || l === 'zh-mo') return 'ZH-TW';
        if (l === 'ja' || l.startsWith('ja-')) return 'JA';
        if (l === 'ko' || l.startsWith('ko-')) return 'KO';
        if (l === 'en' || l.startsWith('en-')) return 'EN';
        return String(loc || '').toUpperCase().slice(0, 6);
      };

      const submitAddAlias = async (field) => {
        if (!field) return;
        const input = field.querySelector('[data-edit-alias-input]');
        const localeSel = field.querySelector('[data-edit-alias-locale]');
        const addBtn = field.querySelector('[data-work-alias-add]');
        if (!input || (addBtn && addBtn.disabled)) return;
        const title = (input.value || '').trim();
        const locale = (localeSel ? localeSel.value : 'auto').trim() || 'auto';
        if (!title) {
          const emptyMsg = field.getAttribute('data-alias-empty-msg') || '';
          if (typeof showToast === 'function' && emptyMsg) showToast({ message: emptyMsg, tone: 'error' });
          if (typeof input.focus === 'function') input.focus();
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
            body: JSON.stringify({ title, locale }),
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
          if (data.pendingConsensus === true) {
            input.value = '';
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            const pendingMsg = data.message || field.getAttribute('data-alias-added-msg') || '';
            if (typeof showToast === 'function' && pendingMsg) {
              showToast({ message: pendingMsg, tone: 'info' });
            }
            return;
          }
          const resolvedLocale = String(data.locale || (data.alias && data.alias.locale) || (locale !== 'auto' ? locale : 'en')).trim();
          const resolvedTitle = String(data.title || (data.alias && data.alias.title) || title).trim();
          const resolvedBadge = String(data.badge || (data.alias && data.alias.badge) || formatAliasBadge(resolvedLocale)).trim();
          if (resolvedTitle) {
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
            const normAliasKey = (v) => String(v || '').replace(/[\\uFF5E\\u301C\\u223C]/g, '~').replace(/\\u3000/g, ' ').replace(/\\s+/g, ' ').trim().toLowerCase();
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
              chipEl.setAttribute('data-alias-locale', resolvedLocale);
              const locEl = document.createElement('span');
              locEl.className = 'pn-edit-alias-loc';
              locEl.textContent = resolvedBadge;
              const titleEl = document.createElement('span');
              titleEl.textContent = resolvedTitle;
              chipEl.append(locEl, titleEl);
              if (field.getAttribute('data-can-delete-alias') === 'true') {
                const ariaTpl = field.getAttribute('data-alias-remove-aria-tpl') || 'Remove {title}';
                const removeAria = ariaTpl.replace('{title}', resolvedTitle);
                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'pn-edit-alias-del';
                delBtn.setAttribute('data-work-alias-delete', '');
                delBtn.setAttribute('data-alias-locale', resolvedLocale);
                delBtn.setAttribute('data-alias-title', resolvedTitle);
                delBtn.title = removeAria;
                delBtn.setAttribute('aria-label', removeAria);
                delBtn.innerHTML = aliasDelIcon;
                chipEl.append(delBtn);
              }
              list.appendChild(chipEl);
            }
          }
          input.value = '';
          if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
          const isDup = Boolean(data.duplicate || data.status === 'duplicate' || data.added === false);
          const okMsg = data.message || (isDup ? field.getAttribute('data-alias-duplicate-msg') : field.getAttribute('data-alias-added-msg')) || '';
          if (typeof showToast === 'function' && okMsg) {
            showToast({ message: okMsg, tone: isDup ? 'info' : 'success' });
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
        const locale = btn.getAttribute('data-alias-locale') || '';
        const title = btn.getAttribute('data-alias-title') || '';
        if (!actionUrl || !locale || !title) return;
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
