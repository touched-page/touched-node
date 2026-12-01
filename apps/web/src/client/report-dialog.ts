import type { ClientScriptConfig, ClientScriptParts } from './index.js';

export function renderReportDialogScript(config: ClientScriptConfig): ClientScriptParts {
  const rep = config.i18nStrings.guardrails;
  const loginReturnToBase = (config.loginPath || '/login') + '?returnTo=';

  return {
    setup: `    const tpReportState = { targetType: 'work', targetId: '', workId: '', label: '' };
    const ensureReportDialog = () => {
      let dlg = document.querySelector('[data-report-dialog]');
      if (dlg) return dlg;
      dlg = document.createElement('dialog');
      dlg.className = 'tp-report-dialog';
      dlg.setAttribute('data-report-dialog', '');
      dlg.setAttribute('aria-labelledby', 'tp-report-dialog-title');
      const reasons = [
        ['nsfw_unmarked', ${JSON.stringify(rep.reasonNsfw)}],
        ['spam', ${JSON.stringify(rep.reasonSpam)}],
        ['abuse', ${JSON.stringify(rep.reasonAbuse)}],
        ['other', ${JSON.stringify(rep.reasonOther)}],
      ];
      const head = document.createElement('div');
      head.className = 'tp-report-head';
      const title = document.createElement('h2');
      title.id = 'tp-report-dialog-title';
      title.className = 'tp-report-title';
      title.textContent = ${JSON.stringify(rep.dialogTitle)};
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'tp-close-btn tp-ctrl-xs';
      closeBtn.setAttribute('data-report-close', '');
      closeBtn.setAttribute('aria-label', ${JSON.stringify(rep.cancel)});
      closeBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
      head.append(title, closeBtn);

      const chip = document.createElement('p');
      chip.className = 'tp-report-target-chip';
      chip.setAttribute('data-report-target-chip', '');
      chip.hidden = true;

      const form = document.createElement('form');
      form.className = 'tp-report-form';
      form.setAttribute('data-report-form', '');

      const fieldset = document.createElement('fieldset');
      fieldset.className = 'tp-report-fieldset';
      const legend = document.createElement('legend');
      legend.className = 'tp-report-label';
      legend.textContent = ${JSON.stringify(rep.reasonLabel)};
      const reasonGrid = document.createElement('div');
      reasonGrid.className = 'tp-report-reasons';
      reasons.forEach(([value, label], idx) => {
        const lbl = document.createElement('label');
        lbl.className = 'tp-report-reason-pill';
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'reason';
        input.value = value;
        if (idx === 0) input.checked = true;
        const span = document.createElement('span');
        span.textContent = label;
        lbl.append(input, span);
        reasonGrid.appendChild(lbl);
      });
      fieldset.append(legend, reasonGrid);

      const detailWrap = document.createElement('div');
      detailWrap.className = 'tp-report-detail-wrap';
      const detailHead = document.createElement('div');
      detailHead.className = 'tp-report-detail-head';
      const detailLbl = document.createElement('label');
      detailLbl.className = 'tp-report-label';
      detailLbl.htmlFor = 'tp-report-detail-input';
      detailLbl.textContent = ${JSON.stringify(rep.detailLabel)};
      const counter = document.createElement('span');
      counter.className = 'tp-report-counter';
      counter.setAttribute('data-report-counter', '');
      counter.textContent = '0 / 500';
      detailHead.append(detailLbl, counter);

      const textarea = document.createElement('textarea');
      textarea.id = 'tp-report-detail-input';
      textarea.name = 'detail';
      textarea.className = 'tp-report-textarea';
      textarea.maxLength = 500;
      textarea.rows = 3;
      textarea.placeholder = ${JSON.stringify(rep.detailPlaceholder)};
      textarea.addEventListener('input', () => {
        counter.textContent = Array.from(textarea.value).length + ' / 500';
      });
      detailWrap.append(detailHead, textarea);

      const errEl = document.createElement('p');
      errEl.className = 'tp-report-error';
      errEl.setAttribute('data-report-error', '');
      errEl.setAttribute('role', 'alert');
      errEl.hidden = true;

      const actions = document.createElement('div');
      actions.className = 'tp-report-actions';
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'tp-btn-outline';
      cancelBtn.setAttribute('data-report-close', '');
      cancelBtn.textContent = ${JSON.stringify(rep.cancel)};
      const submitBtn = document.createElement('button');
      submitBtn.type = 'submit';
      submitBtn.className = 'pn-btn-primary';
      submitBtn.setAttribute('data-report-submit', '');
      submitBtn.textContent = ${JSON.stringify(rep.submit)};
      actions.append(cancelBtn, submitBtn);

      form.append(fieldset, detailWrap, errEl, actions);
      dlg.append(head, chip, form);
      dlg.addEventListener('click', (ev) => {
        if (ev.target === dlg) dlg.close();
      });
      document.body.appendChild(dlg);
      return dlg;
    };
`,
    clicks: {
      report: `      const reportCloseBtn = e.target.closest('[data-report-close]');
      if (reportCloseBtn) {
        const dlg = reportCloseBtn.closest('dialog');
        if (dlg && typeof dlg.close === 'function') dlg.close();
        return;
      }
      const reportTrigger = e.target.closest('[data-report-trigger]');
      if (reportTrigger) {
        e.preventDefault();
        if (typeof closeCardMuteMenus === 'function') closeCardMuteMenus();
        const targetType = reportTrigger.getAttribute('data-report-target-type') || 'work';
        const targetId = reportTrigger.getAttribute('data-report-target-id') || '';
        const workId = reportTrigger.getAttribute('data-report-work-id') || '';
        const label = (reportTrigger.getAttribute('data-report-label') || '').trim();
        if (!targetId) return;
        tpReportState.targetType = targetType;
        tpReportState.targetId = targetId;
        tpReportState.workId = workId;
        tpReportState.label = label;
        const dlg = ensureReportDialog();
        const form = dlg.querySelector('[data-report-form]');
        if (form) form.reset();
        const firstRadio = dlg.querySelector('input[name="reason"][value="nsfw_unmarked"]');
        if (firstRadio) firstRadio.checked = true;
        const counter = dlg.querySelector('[data-report-counter]');
        if (counter) counter.textContent = '0 / 500';
        const errEl = dlg.querySelector('[data-report-error]');
        if (errEl) { errEl.textContent = ''; errEl.hidden = true; }
        const submitBtn = dlg.querySelector('[data-report-submit]');
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = ${JSON.stringify(rep.submit)}; }
        const chip = dlg.querySelector('[data-report-target-chip]');
        if (chip) {
          if (label) { chip.textContent = label; chip.hidden = false; }
          else { chip.textContent = ''; chip.hidden = true; }
        }
        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.setAttribute('open', '');
        return;
      }
`,
    },
    submit: `      const reportForm = e.target.closest('[data-report-form]');
      if (reportForm) {
        e.preventDefault();
        const dlg = reportForm.closest('[data-report-dialog]');
        const submitBtn = reportForm.querySelector('[data-report-submit]');
        const errEl = reportForm.querySelector('[data-report-error]');
        if (submitBtn && submitBtn.disabled) return;
        const selected = reportForm.querySelector('input[name="reason"]:checked');
        const reason = selected ? selected.value : 'nsfw_unmarked';
        const textarea = reportForm.querySelector('textarea[name="detail"]');
        const detail = textarea ? textarea.value.trim() : '';
        const effectiveType = reason === 'nsfw_unmarked' && tpReportState.targetType === 'review' && tpReportState.workId
          ? 'work'
          : tpReportState.targetType;
        const effectiveId = reason === 'nsfw_unmarked' && tpReportState.targetType === 'review' && tpReportState.workId
          ? tpReportState.workId
          : tpReportState.targetId;
        if (!effectiveId) return;
        if (errEl) { errEl.textContent = ''; errEl.hidden = true; }
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = ${JSON.stringify(rep.submitting)}; }
        fetch('/api/reports', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify({ targetType: effectiveType, targetId: effectiveId, reason, detail }),
        })
          .then(async (res) => {
            if (res.status === 401) {
              location.href = ${JSON.stringify(loginReturnToBase)} + encodeURIComponent(location.pathname + location.search);
              return;
            }
            if (res.status === 429) {
              if (errEl) { errEl.textContent = ${JSON.stringify(rep.rateLimited)}; errEl.hidden = false; }
              return;
            }
            const data = await res.json().catch((error) => {
              console.warn('[touched.page] Report response parse fallback:', error);
              return null;
            });
            if (!res.ok || !data || !data.ok) {
              if (errEl) { errEl.textContent = ${JSON.stringify(rep.failed)}; errEl.hidden = false; }
              return;
            }
            if (dlg && typeof dlg.close === 'function') dlg.close();
            if (typeof showToast === 'function') {
              showToast({ message: ${JSON.stringify(rep.submittedToast)} });
            }
          })
          .catch((error) => {
            console.warn('[touched.page] Report submit failed:', error);
            if (errEl) { errEl.textContent = ${JSON.stringify(rep.failed)}; errEl.hidden = false; }
          })
          .finally(() => {
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = ${JSON.stringify(rep.submit)}; }
          });
        return;
      }
`,
    after: '',
  };
}
