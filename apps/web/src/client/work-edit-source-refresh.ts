export function renderWorkEditSourceRefreshScript(): string {
  return `    (() => {
      const storageKey = 'tp-source-refresh-toast-v1';
      const dirty = () => document.querySelector('[data-work-edit-panel][data-panel-dirty="true"]');
      const toast = (opts) => {
        if (typeof showToast === 'function') showToast(opts);
        else if (typeof window !== 'undefined' && typeof window.tpShowToast === 'function') window.tpShowToast(opts);
      };

      const consumePendingRefreshToast = () => {
        const section = document.querySelector('[data-work-sources-section]');
        if (!section) return;
        try {
          const raw = window.sessionStorage.getItem(storageKey);
          if (!raw) return;
          const notice = JSON.parse(raw);
          if (!notice || typeof notice.message !== 'string' || (notice.expires && notice.expires <= Date.now())) {
            window.sessionStorage.removeItem(storageKey);
            return;
          }
          const curWorkId = section.getAttribute('data-work-id') || '';
          if (notice.workId && curWorkId && notice.workId !== curWorkId) return;
          window.sessionStorage.removeItem(storageKey);
          toast({ message: notice.message, tone: 'success' });
        } catch (err) {
          console.warn('[touched.page] Refresh source toast read failed:', err);
        }
      };

      const formatUpdatedMessage = (section, updatedFields) => {
        if (!Array.isArray(updatedFields) || updatedFields.length === 0) {
          return section.getAttribute('data-refresh-up-to-date') || '';
        }
        let fieldLabels = {};
        try {
          fieldLabels = JSON.parse(section.getAttribute('data-refresh-field-labels') || '{}') || {};
        } catch (err) {
          console.warn('[touched.page] Invalid refresh field labels JSON:', err);
        }
        const sep = section.getAttribute('data-refresh-field-sep') || ', ';
        const seen = new Set();
        const names = [];
        for (const field of updatedFields) {
          const key = String(field || '').trim();
          const label = key ? String(fieldLabels[key] || key).trim() : '';
          if (label && !seen.has(label)) {
            seen.add(label);
            names.push(label);
          }
        }
        if (names.length === 0) return section.getAttribute('data-refresh-up-to-date') || '';
        return (section.getAttribute('data-refresh-updated-tpl') || '{fields}').replace('{fields}', names.join(sep));
      };

      const buildMediaTabReloadHref = () => {
        try {
          const u = new URL(location.href);
          u.searchParams.set('tab', 'media');
          for (const k of ['saved', 'sourceStatus', 'sourceMsg']) u.searchParams.delete(k);
          return u.pathname + u.search + u.hash;
        } catch (err) {
          console.warn('[touched.page] Refresh reload URL fallback:', err);
          return location.pathname + '?tab=media';
        }
      };

      const handleRefreshClick = async (btn) => {
        if (btn.disabled || btn.classList.contains('is-loading')) return;
        const section = btn.closest('[data-work-sources-section]');
        if (!section) return;
        const edgeUrl = (section.getAttribute('data-catalog-edge-url') || '').trim();
        const refreshAction = (section.getAttribute('data-refresh-action') || '').trim();
        const sourceUrl = (btn.getAttribute('data-source-url') || '').trim();
        const failedMsg = section.getAttribute('data-refresh-failed') || '';
        if (!edgeUrl || !refreshAction || !sourceUrl || typeof requestEdgeExtractUrl !== 'function') {
          if (failedMsg) toast({ message: failedMsg, tone: 'error' });
          return;
        }

        const locale = typeof resolveCatalogLocale === 'function'
          ? resolveCatalogLocale()
          : (document.documentElement.getAttribute('data-hl') || 'zh-CN');
        const refreshLabel = section.getAttribute('data-refresh-label') || btn.getAttribute('title') || '';
        const refreshingLabel = section.getAttribute('data-refreshing-label') || refreshLabel;
        btn.classList.add('is-loading');
        btn.disabled = true;
        btn.setAttribute('aria-busy', 'true');
        if (refreshingLabel) { btn.setAttribute('title', refreshingLabel); btn.setAttribute('aria-label', refreshingLabel); }
        try {
          const extracted = await requestEdgeExtractUrl(edgeUrl, sourceUrl, locale, undefined, section);
          if (!extracted || !extracted.ok || !extracted.candidate || !extracted.candidate.catalogSig) {
            throw new Error(extracted?.reason || 'missing_catalog_sig');
          }
          const res = await fetch(refreshAction, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
            body: JSON.stringify(extracted.candidate),
          });
          const data = await res.json().catch((err) => {
            console.warn('[touched.page] Invalid refresh-source JSON response:', err);
            return null;
          });
          if (!res.ok || !data || data.ok !== true) throw new Error(data?.error || ('HTTP ' + res.status));
          if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
          const updatedFields = Array.isArray(data.updatedFields) ? data.updatedFields : [];
          const message = formatUpdatedMessage(section, updatedFields);
          const changed = updatedFields.length > 0 || Boolean(data.sourceRefMetaChanged);
          if (changed && !dirty() && typeof window.happyDOM === 'undefined') {
            try {
              window.sessionStorage.setItem(storageKey, JSON.stringify({
                message, workId: section.getAttribute('data-work-id') || '', expires: Date.now() + 30000,
              }));
              location.assign(buildMediaTabReloadHref());
              return;
            } catch (err) {
              console.warn('[touched.page] Refresh toast storage unavailable:', err);
            }
          }
          toast({ message, tone: updatedFields.length > 0 ? 'success' : 'info' });
        } catch (err) {
          console.warn('[touched.page] Refresh source metadata failed:', err);
          if (failedMsg) toast({ message: failedMsg, tone: 'error' });
        } finally {
          btn.classList.remove('is-loading');
          btn.disabled = false;
          btn.removeAttribute('aria-busy');
          if (refreshLabel) { btn.setAttribute('title', refreshLabel); btn.setAttribute('aria-label', refreshLabel); }
        }
      };

      document.addEventListener('click', (e) => {
        const btn = e.target?.closest?.('[data-source-refresh-btn]');
        if (!btn) return;
        e.preventDefault();
        void handleRefreshClick(btn);
      });

      document.addEventListener('tp:soft-nav:done', consumePendingRefreshToast);
      window.addEventListener('tp:soft-nav:swap', consumePendingRefreshToast);
      consumePendingRefreshToast();
    })();
`;
}
