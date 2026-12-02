import type { ClientScriptConfig } from './index.js';

export function renderWorkEditSources(config: ClientScriptConfig): string {
  return `    (() => {
      const srcNames = ${JSON.stringify(config.i18nStrings.sourceNames)};
      const unlinkIcon = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
      const extArrowIcon = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>';
      const esc = (val) => String(val ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const safeHref = (val) => (/^https?:\\/\\//i.test(String(val ?? '').trim()) ? String(val).trim() : '#');

      const setFeedback = (section, tone, message) => {
        const el = section.querySelector('[data-source-feedback]');
        if (!el) return;
        if (!message) {
          el.hidden = true;
          el.textContent = '';
          el.removeAttribute('data-tone');
          return;
        }
        el.setAttribute('data-tone', tone);
        el.textContent = message;
        el.hidden = false;
      };

      const buildUnlinkBtnHtml = (section, sourceRefId) => {
        const handle = section.getAttribute('data-handle') || '';
        const workId = section.getAttribute('data-work-id') || '';
        const unlinkLabel = section.getAttribute('data-unlink-label') || 'Unlink';
        const unlinkAction = '/@' + encodeURIComponent(handle) + '/works/' + encodeURIComponent(workId) + '/sources/' + encodeURIComponent(sourceRefId) + '/delete';
        return '<button type="submit" formaction="' + esc(unlinkAction) + '" formnovalidate class="pn-fp-action-btn is-danger pn-source-unlink-btn" data-source-unlink-btn="' + esc(sourceRefId) + '" title="' + esc(unlinkLabel) + '" aria-label="' + esc(unlinkLabel) + '">' + unlinkIcon + '<span class="sr-only">' + esc(unlinkLabel) + '</span></button>';
      };

      const buildSourceRowHtml = (section, sr, canUnlink, meta) => {
        const ns = String(sr.namespace || '').toLowerCase();
        const pName = srcNames[ns] || sr.label || sr.namespace || '';
        const icon = typeof renderSourceBadgeSvgClient === 'function' ? renderSourceBadgeSvgClient(meta && meta.badge) : '';
        const isVerified = meta && typeof meta.verified === 'boolean' ? meta.verified : Boolean(srcNames[ns]);
        const personalBadgeLabel = section.getAttribute('data-personal-link-badge') || 'Personal link';
        const personalBadgeHint = section.getAttribute('data-personal-link-hint') || '';
        const personalBadgeHtml = isVerified
          ? ''
          : '<span class="pn-source-personal-badge" data-source-unverified="true" title="' + esc(personalBadgeHint) + '">' + esc(personalBadgeLabel) + '</span>';
        const fullRef = (sr.namespace || '') + ':' + (sr.externalId || '');
        const tooltip = (sr.label || pName) + ' · ' + (sr.externalId || '');
        const href = safeHref(sr.canonicalUrl);
        const pillHtml = '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="pn-source-pill pn-source-icon-only" data-source-ns="' + esc(ns) + '" data-source-namespace="' + esc(sr.namespace || '') + '" data-source-verified="' + (isVerified ? 'true' : 'false') + '" title="' + esc(tooltip) + '" aria-label="' + esc(tooltip) + '">' + icon + '<span class="sr-only">' + esc(fullRef) + '</span></a>';
        return '<div class="pn-edit-source-row" data-source-ref-id="' + esc(sr.id) + '" data-source-verified="' + (isVerified ? 'true' : 'false') + '">' +
          '<div class="pn-edit-source-row-left">' +
            pillHtml +
            '<div class="pn-edit-source-meta">' +
              '<strong class="pn-edit-source-name">' + esc(pName) + '</strong>' + personalBadgeHtml +
              '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="tp-link-muted pn-source-id-link">' + esc(fullRef) + ' ' + extArrowIcon + '</a>' +
            '</div>' +
          '</div>' +
          (canUnlink ? buildUnlinkBtnHtml(section, sr.id) : '') +
        '</div>';
      };

      const syncSourcesUi = (section) => {
        const listEl = section.querySelector('[data-work-sources-list]');
        if (!listEl) return;
        const rows = Array.from(listEl.querySelectorAll('.pn-edit-source-row'));
        const countEl = section.querySelector('[data-sources-count]');
        if (countEl) countEl.textContent = String(rows.length);

        const canUnlink = rows.length > 1;
        rows.forEach((row) => {
          const existingBtn = row.querySelector('[data-source-unlink-btn]');
          if (canUnlink && !existingBtn) {
            const refId = row.getAttribute('data-source-ref-id') || '';
            if (refId) row.insertAdjacentHTML('beforeend', buildUnlinkBtnHtml(section, refId));
          } else if (!canUnlink && existingBtn) {
            existingBtn.remove();
          }
        });

        const sidebarWrap = document.querySelector('[data-edit-sidebar-sources]');
        if (sidebarWrap) {
          const addBtn = sidebarWrap.querySelector('.pn-sidebar-source-add-btn');
          sidebarWrap.querySelectorAll('.pn-source-pill').forEach((pill) => pill.remove());
          rows.forEach((row) => {
            const pill = row.querySelector('.pn-source-pill');
            if (!pill) return;
            const cloned = pill.cloneNode(true);
            if (addBtn) sidebarWrap.insertBefore(cloned, addBtn);
            else sidebarWrap.appendChild(cloned);
          });
        }
      };

      const submitLinkSource = async (section) => {
        const input = section.querySelector('[data-source-link-input]');
        const submitBtn = section.querySelector('[data-source-link-submit]');
        if (!input || !submitBtn || submitBtn.disabled) return;
        const sourceInput = (input.value || '').trim();
        if (!sourceInput) {
          setFeedback(section, 'error', section.getAttribute('data-empty-msg') || '');
          input.focus();
          return;
        }
        const actionUrl = submitBtn.getAttribute('formaction') || section.getAttribute('data-link-action') || '';
        if (!actionUrl) return;

        submitBtn.disabled = true;
        submitBtn.textContent = section.getAttribute('data-linking-label') || submitBtn.textContent;
        try {
          const res = await fetch(actionUrl, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'accept': 'application/json',
              'x-requested-with': 'fetch',
            },
            body: JSON.stringify({ sourceInput }),
          });
          const data = await res.json().catch((err) => {
            console.warn('[touched.page] Invalid source link JSON response:', err);
            return null;
          });
          if (!res.ok || !data || !data.ok) {
            setFeedback(
              section,
              'error',
              (data && (data.error || data.message)) || section.getAttribute('data-error-msg') || '',
            );
            return;
          }
          const tone = data.status === 'proposed' ? 'info' : 'success';
          setFeedback(section, tone, data.message || '');
          input.value = '';

          const handle = section.getAttribute('data-handle') || '';
          const currentWorkId = section.getAttribute('data-work-id') || '';
          if (data.status === 'merged' && data.canonicalKey && data.canonicalKey !== currentWorkId) {
            if (typeof window !== 'undefined' && typeof window.happyDOM === 'undefined') {
              const curParams = new URLSearchParams(location.search);
              const fromPage = curParams.get('from') || 'library';
              location.assign(
                '/@' + encodeURIComponent(handle) +
                '/works/' + encodeURIComponent(data.canonicalKey) +
                '/edit?tab=media&from=' + encodeURIComponent(fromPage) +
                '&sourceStatus=merged&sourceMsg=' + encodeURIComponent(data.message || ''),
              );
              return;
            }
          }

          if (data.sourceRef && (data.status === 'linked' || data.status === 'merged')) {
            const listEl = section.querySelector('[data-work-sources-list]');
            if (listEl) {
              const exists = Array.from(listEl.querySelectorAll('[data-source-ref-id]')).some(
                (el) => el.getAttribute('data-source-ref-id') === data.sourceRef.id,
              );
              if (!exists) {
                listEl.insertAdjacentHTML('beforeend', buildSourceRowHtml(section, data.sourceRef, true, { verified: data.verified, badge: data.badge }));
              }
            }
            syncSourcesUi(section);
          }
        } catch (error) {
          console.warn('[touched.page] Source link request failed:', error);
          setFeedback(section, 'error', section.getAttribute('data-error-msg') || '');
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = section.getAttribute('data-link-btn-label') || submitBtn.textContent;
        }
      };

      const submitUnlinkSource = async (btn) => {
        const section = btn.closest('[data-work-sources-section]');
        if (!section || btn.disabled) return;
        const unlinkUrl = btn.getAttribute('formaction') || '';
        const sourceRefId = btn.getAttribute('data-source-unlink-btn') || '';
        if (!unlinkUrl || !sourceRefId) return;

        btn.disabled = true;
        try {
          const res = await fetch(unlinkUrl, {
            method: 'POST',
            headers: {
              'accept': 'application/json',
              'x-requested-with': 'fetch',
            },
          });
          const data = await res.json().catch((err) => {
            console.warn('[touched.page] Invalid source unlink JSON response:', err);
            return null;
          });
          if (!res.ok || !data || !data.ok) {
            btn.disabled = false;
            setFeedback(
              section,
              'error',
              (data && (data.error || data.message)) || section.getAttribute('data-error-msg') || '',
            );
            return;
          }
          Array.from(section.querySelectorAll('[data-source-ref-id]')).forEach((row) => {
            if (row.getAttribute('data-source-ref-id') === sourceRefId) row.remove();
          });
          syncSourcesUi(section);
          setFeedback(section, 'success', data.message || '');
        } catch (error) {
          console.warn('[touched.page] Source unlink request failed:', error);
          btn.disabled = false;
          setFeedback(section, 'error', section.getAttribute('data-error-msg') || '');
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
        const aliasDelBtn = e.target.closest('[data-work-alias-delete]');
        if (aliasDelBtn) {
          e.preventDefault();
          submitDeleteAlias(aliasDelBtn);
          return;
        }
        const linkBtn = e.target.closest('[data-source-link-submit]');
        if (linkBtn) {
          e.preventDefault();
          const section = linkBtn.closest('[data-work-sources-section]');
          if (section) submitLinkSource(section);
          return;
        }
        const unlinkBtn = e.target.closest('[data-source-unlink-btn]');
        if (unlinkBtn) {
          e.preventDefault();
          submitUnlinkSource(unlinkBtn);
          return;
        }
        const focusTrigger = e.target.closest('[data-focus-source-input]');
        if (focusTrigger) {
          const mediaPanel = document.querySelector('[data-work-edit-panel="media"]');
          if (mediaPanel && !mediaPanel.hidden) {
            const sourceInput = mediaPanel.querySelector('[data-source-link-input]');
            const sourcesSec = mediaPanel.querySelector('[data-work-sources-section]');
            if (sourcesSec && typeof sourcesSec.scrollIntoView === 'function') {
              sourcesSec.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
            if (sourceInput) sourceInput.focus();
          }
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.target && e.target.matches && e.target.matches('[data-source-link-input]')) {
          e.preventDefault();
          const section = e.target.closest('[data-work-sources-section]');
          if (section) submitLinkSource(section);
        }
      });
    })();
`;
}
