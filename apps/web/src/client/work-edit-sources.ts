import type { ClientScriptConfig } from './index.js';

export function renderWorkEditSources(config: ClientScriptConfig): string {
  return `    (() => {
      const srcNames = ${JSON.stringify(config.i18nStrings.sourceNames)};
      const srcIcons = {
        steam: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#132E53"/><path fill="#ffffff" d="M15.907 4.386c-2.496 0-4.524 2.029-4.524 4.524v.059l-2.861 4.142c-.063-.002-.125-.006-.188-.006-.709 0-1.367.219-1.912.59L.022 11.037C-.007 11.355 0 14.12 0 14.12l5.048 2.084c.315 1.554 1.696 2.727 3.331 2.727 1.875 0 3.39-1.521 3.39-3.396 0-.054-.004-.107-.004-.159l4.076-2.911h.105c2.494 0 4.524-2.028 4.524-4.525s-2.03-4.527-4.524-4.527zm-8.367 13.824l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012zm8.4-6.288c-1.665 0-3.015-1.35-3.015-3.015 0-1.662 1.35-3.015 3.015-3.015 1.662 0 3.015 1.353 3.015 3.015 0 1.665-1.352 3.015-3.015 3.015zm0-5.28c-1.252 0-2.265 1.014-2.265 2.266 0 1.251 1.012 2.265 2.265 2.265 1.249 0 2.266-1.014 2.266-2.265 0-1.252-1.017-2.266-2.266-2.266z"/></svg>',
        douban: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#00B51D"/><g fill="#FFFFFF" transform="translate(5.8, 5.8) scale(0.85)"><path d="M15.64 15.72l-.912 3.168H9.216l-.984-3.168h7.408zM21.6 3.6v2.4H2.4V3.6h19.2zm-2.184 4.104v7.992H18l-.888 3.192h4.488V21.6H2.4v-2.712h4.608l-.984-3.192H4.584V7.704h14.832zm-2.808 2.4H7.392v3.192h9.216v-3.192z"/></g></svg>',
        bangumi: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#F09199"/><path d="M11.5 6.8L14.6 10h2.8l3.1-3.2" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><rect x="7" y="10" width="18" height="14" rx="4.2" fill="#FFFFFF"/><rect x="9.5" y="12.4" width="13" height="9.2" rx="2.4" fill="#F09199"/><rect x="12.2" y="14.6" width="1.8" height="3.6" rx="0.9" fill="#FFFFFF"/><rect x="18" y="14.6" width="1.8" height="3.6" rx="0.9" fill="#FFFFFF"/></svg>',
        vndb: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#142841"/><path d="M7.2 11.2L11 21l3.8-9.8M17.2 21V11.2L23.8 21V11.2" fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        erogamescape: '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#D97706"/><path d="M14 11H8.8v10H14M8.8 16h4.4M22.8 12.6c-.5-1-1.5-1.6-2.8-1.6h-1.4c-1.4 0-2.5 1-2.5 2.4 0 1.3 1 2.3 2.4 2.5l1.6.2c1.4.2 2.4 1.1 2.4 2.5 0 1.4-1.1 2.4-2.6 2.4h-1.6c-1.3 0-2.3-.6-2.8-1.6" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      };
      const defIcon = '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#334155"/><circle cx="16" cy="16" r="9" fill="none" stroke="#FFFFFF" stroke-width="1.8"/><path d="M7.6 13h16.8M7.6 19h16.8M16 7a14 14 0 0 1 0 18M16 7a14 14 0 0 0 0 18" fill="none" stroke="#FFFFFF" stroke-width="1.6"/></svg>';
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

      const buildSourceRowHtml = (section, sr, canUnlink) => {
        const ns = String(sr.namespace || '').toLowerCase();
        const pName = srcNames[ns] || sr.label || sr.namespace || '';
        const icon = srcIcons[ns] || defIcon;
        const fullRef = (sr.namespace || '') + ':' + (sr.externalId || '');
        const tooltip = (sr.label || pName) + ' · ' + (sr.externalId || '');
        const href = safeHref(sr.canonicalUrl);
        const pillHtml = '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="pn-source-pill pn-source-icon-only" data-source-ns="' + esc(ns) + '" data-source-namespace="' + esc(sr.namespace || '') + '" title="' + esc(tooltip) + '" aria-label="' + esc(tooltip) + '">' + icon + '<span class="sr-only">' + esc(fullRef) + '</span></a>';
        return '<div class="pn-edit-source-row" data-source-ref-id="' + esc(sr.id) + '">' +
          '<div class="pn-edit-source-row-left">' +
            pillHtml +
            '<div class="pn-edit-source-meta">' +
              '<strong class="pn-edit-source-name">' + esc(pName) + '</strong>' +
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
                listEl.insertAdjacentHTML('beforeend', buildSourceRowHtml(section, data.sourceRef, true));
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
