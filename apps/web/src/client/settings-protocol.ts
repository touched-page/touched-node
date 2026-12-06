export function renderSettingsProtocolEvents(): string {
  return `
    const syncSettingsExternalNodesSummary = () => {
      const summaryEl = document.querySelector('[data-settings-external-nodes-summary]');
      if (!summaryEl || typeof tpExternalNodes === 'undefined') return;
      const count = tpExternalNodes.loadNodes().length;
      if (count > 0) {
        const tpl = summaryEl.getAttribute('data-tpl-count') || '{count}';
        summaryEl.textContent = tpl.replace('{count}', String(count));
      } else {
        summaryEl.textContent = summaryEl.getAttribute('data-tpl-zero') || '';
      }
    };
    if (typeof tpDeferInitToMount === 'undefined') syncSettingsExternalNodesSummary();
    const triggerClientDownload = (content, mimeType, filename) => {
      const blob = new Blob([content], { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    };
    document.addEventListener('click', async (e) => {
      const copyBtn = e.target.closest?.('[data-copy-text]');
      if (copyBtn) {
        e.preventDefault();
        const text = copyBtn.getAttribute('data-copy-text') || '';
        const okMsg = copyBtn.getAttribute('data-copy-toast') || 'Copied';
        const errMsg = copyBtn.getAttribute('data-copy-error') || 'Copy failed';
        try {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(text);
          } else {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', 'true');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            ta.remove();
            if (!ok) throw new Error('execCommand copy returned false');
          }
          if (typeof showToast === 'function') showToast({ message: okMsg });
        } catch (err) {
          console.warn('[touched.page] Clipboard copy failed:', err);
          if (typeof showToast === 'function') showToast({ message: errMsg, tone: 'error' });
        }
        return;
      }
      const jsonExportLink = e.target.closest?.('[data-export-following-json]');
      if (jsonExportLink && typeof tpExternalNodes !== 'undefined') {
        const localNodes = tpExternalNodes.loadNodes();
        if (localNodes.length > 0) {
          e.preventDefault();
          try {
            const res = await fetch(jsonExportLink.getAttribute('href') || '/api/me/following.json', {
              headers: { Accept: 'application/json' },
            });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const serverData = await res.json();
            const merged = tpExternalNodes.mergeFollowingJson(serverData, localNodes);
            triggerClientDownload(JSON.stringify(merged, null, 2), 'application/json; charset=utf-8', jsonExportLink.getAttribute('download') || 'touched-following.json');
          } catch (err) {
            console.warn('[touched.page] Merged following.json export failed, falling back:', err);
            location.href = jsonExportLink.getAttribute('href') || '/api/me/following.json';
          }
          return;
        }
      }
      const opmlExportLink = e.target.closest?.('[data-export-following-opml]');
      if (opmlExportLink && typeof tpExternalNodes !== 'undefined') {
        const localNodes = tpExternalNodes.loadNodes();
        if (localNodes.length > 0) {
          e.preventDefault();
          try {
            const res = await fetch(opmlExportLink.getAttribute('href') || '/api/me/following.opml', {
              headers: { Accept: 'text/x-opml, application/xml, text/xml' },
            });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const serverXml = await res.text();
            const mergedXml = tpExternalNodes.mergeFollowingOpml(serverXml, localNodes);
            triggerClientDownload(mergedXml, 'text/x-opml; charset=utf-8', opmlExportLink.getAttribute('download') || 'touched-following.opml');
          } catch (err) {
            console.warn('[touched.page] Merged following.opml export failed, falling back:', err);
            location.href = opmlExportLink.getAttribute('href') || '/api/me/following.opml';
          }
          return;
        }
      }
      const trigger = e.target.closest?.('[data-import-backup-trigger]');
      if (!trigger) return;
      e.preventDefault();
      if (trigger.disabled) return;
      const section = trigger.closest('[data-settings-protocol-section]');
      const input = section?.querySelector('[data-import-backup-input]');
      if (input) {
        input.value = '';
        input.click();
      }
    });
    document.addEventListener('change', async (e) => {
      const input = e.target.closest?.('[data-import-backup-input]');
      if (!input) return;
      const file = input.files?.[0];
      if (!file) return;
      const section = input.closest('[data-settings-protocol-section]');
      const trigger = section?.querySelector('[data-import-backup-trigger]');
      const statusEl = section?.querySelector('[data-import-backup-status]');
      const showStatus = (text, tone) => {
        if (!statusEl) return;
        statusEl.textContent = text;
        statusEl.classList.remove('is-ok', 'is-warn', 'is-err');
        if (tone === 'ok') statusEl.classList.add('is-ok');
        if (tone === 'warn') statusEl.classList.add('is-warn');
        if (tone === 'err') statusEl.classList.add('is-err');
        statusEl.hidden = false;
      };
      if (file.size > 2 * 1024 * 1024) {
        showStatus(statusEl?.dataset.msgTooLarge || 'Backup file must be 2 MB or smaller', 'err');
        input.value = '';
        return;
      }
      let parsedPayload = null;
      try {
        const text = await file.text();
        parsedPayload = JSON.parse(text);
      } catch (err) {
        console.warn('[touched.page] Invalid backup JSON file:', err);
        showStatus(statusEl?.dataset.msgInvalid || 'Invalid JSON file', 'err');
        input.value = '';
        return;
      }
      if (trigger) trigger.disabled = true;
      showStatus(statusEl?.dataset.msgImporting || 'Importing…', '');
      try {
        const res = await fetch('/api/me/import', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-Requested-With': 'fetch',
          },
          body: JSON.stringify(parsedPayload),
        });
        const data = await res.json().catch((err) => {
          console.warn('[touched.page] Non-JSON import response:', err);
          return null;
        });
        if (!res.ok || !data?.ok) {
          const reason = data?.message || data?.errmsg || data?.error || ('HTTP ' + res.status);
          const tpl = statusEl?.dataset.msgFailed || 'Import failed: {reason}';
          showStatus(tpl.replace('{reason}', String(reason)), 'err');
          return;
        }
        const counts = data.imported || {};
        const skippedByQuota = Number(counts.skippedByQuota || 0);
        if (counts.quotaReached || skippedByQuota > 0) {
          const worksCount = Number(counts.works ?? 0);
          const limitCount = Number(counts.quotaLimit ?? 50);
          const qTpl = worksCount > 0
            ? (statusEl?.dataset.msgQuotaPartial || "Restored {works} works; today's {limit} new cloud work limit has been reached, so {skipped} remaining works were skipped. Submit the same backup tomorrow to skip existing items and resume seamlessly.")
            : (statusEl?.dataset.msgQuotaZero || "Today's {limit} new cloud work limit has been reached, so {skipped} works were skipped. Submit the same backup tomorrow to skip existing items and resume seamlessly.");
          const qSummary = qTpl
            .replace('{works}', String(worksCount))
            .replace('{limit}', String(limitCount))
            .replace('{skipped}', String(skippedByQuota));
          showStatus(qSummary, 'warn');
          return;
        }
        const tpl = statusEl?.dataset.msgSuccess || 'Imported {works} works, {states} records, {topics} lists, {articles} posts';
        const summary = tpl
          .replace('{works}', String(counts.works ?? 0))
          .replace('{states}', String(counts.states ?? 0))
          .replace('{topics}', String(counts.topics ?? 0))
          .replace('{articles}', String(counts.articles ?? 0))
          .replace('{tags}', String(counts.tags ?? 0))
          .replace('{following}', String(counts.following ?? 0));
        showStatus(summary, 'ok');
      } catch (err) {
        console.warn('[touched.page] Backup import request failed:', err);
        const tpl = statusEl?.dataset.msgFailed || 'Import failed: {reason}';
        showStatus(tpl.replace('{reason}', err?.message || 'network error'), 'err');
      } finally {
        if (trigger) trigger.disabled = false;
        input.value = '';
      }
    });
`;
}
