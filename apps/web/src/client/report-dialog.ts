import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs, isStaticRuntimeConfig } from './runtime-config.js';

export function renderReportDialogScript(config: ClientScriptConfig): ClientScriptParts {
  const rep = config.i18nStrings.guardrails;
  const loginReturnToBase = (config.loginPath || '/login') + '?returnTo=';
  const reasonNsfwJs = cfgJs(config, 'TP_CFG.i18nStrings?.guardrails?.reasonNsfw || ""', rep.reasonNsfw);
  const reasonNsfwReviewJs = cfgJs(
    config,
    'TP_CFG.i18nStrings?.guardrails?.reasonNsfwReview || TP_CFG.i18nStrings?.guardrails?.reasonNsfw || ""',
    rep.reasonNsfwReview || rep.reasonNsfw,
  );
  const reasonSpamJs = cfgJs(config, 'TP_CFG.i18nStrings?.guardrails?.reasonSpam || ""', rep.reasonSpam);
  const reasonAbuseJs = cfgJs(config, 'TP_CFG.i18nStrings?.guardrails?.reasonAbuse || ""', rep.reasonAbuse);
  const reasonOtherJs = cfgJs(config, 'TP_CFG.i18nStrings?.guardrails?.reasonOther || ""', rep.reasonOther);
  const targetTypesJs = cfgJs(
    config,
    'TP_CFG.i18nStrings?.guardrails?.targetTypes || {}',
    rep.targetTypes || {},
  );
  const dialogTitleJs = cfgJs(config, 'TP_CFG.i18nStrings?.guardrails?.dialogTitle || ""', rep.dialogTitle);
  const cancelJs = cfgJs(config, 'TP_CFG.i18nStrings?.guardrails?.cancel || ""', rep.cancel);
  const reasonLabelJs = cfgJs(config, 'TP_CFG.i18nStrings?.guardrails?.reasonLabel || ""', rep.reasonLabel);
  const detailLabelJs = cfgJs(config, 'TP_CFG.i18nStrings?.guardrails?.detailLabel || ""', rep.detailLabel);
  const detailPlaceholderJs = cfgJs(config, 'TP_CFG.i18nStrings?.guardrails?.detailPlaceholder || ""', rep.detailPlaceholder);
  const submitJs = cfgJs(config, 'TP_CFG.i18nStrings?.guardrails?.submit || ""', rep.submit);
  const submittingJs = cfgJs(config, 'TP_CFG.i18nStrings?.guardrails?.submitting || ""', rep.submitting);
  const loginReturnToBaseJs = cfgJs(config, "(TP_CFG.loginPath || '/login') + '?returnTo='", loginReturnToBase);
  const rateLimitedJs = cfgJs(config, 'TP_CFG.i18nStrings?.guardrails?.rateLimited || ""', rep.rateLimited);
  const failedJs = cfgJs(config, 'TP_CFG.i18nStrings?.guardrails?.failed || ""', rep.failed);
  const submittedToastJs = cfgJs(config, 'TP_CFG.i18nStrings?.guardrails?.submittedToast || ""', rep.submittedToast);
  const refreshCachedDialog = isStaticRuntimeConfig(config)
    ? `        const g = TP_CFG.i18nStrings?.guardrails || {};
        const titleEl = dlg.querySelector('#tp-report-dialog-title');
        if (titleEl) titleEl.textContent = g.dialogTitle || '';
        const closeX = dlg.querySelector('.tp-report-head [data-report-close]');
        if (closeX) closeX.setAttribute('aria-label', g.cancel || '');
        const legendEl = dlg.querySelector('.tp-report-fieldset legend');
        if (legendEl) legendEl.textContent = g.reasonLabel || '';
        const detailLblEl = dlg.querySelector('label[for="tp-report-detail-input"]');
        if (detailLblEl) detailLblEl.textContent = g.detailLabel || '';
        const taEl = dlg.querySelector('#tp-report-detail-input');
        if (taEl) taEl.placeholder = g.detailPlaceholder || '';
        const cancelEl = dlg.querySelector('.tp-report-actions [data-report-close]');
        if (cancelEl) cancelEl.textContent = g.cancel || '';
`
    : '';

  return {
    setup: `    const tpReportState = { targetType: 'work', targetId: '', workId: '', label: '' };
    const getReportReasonsForType = (targetType) => {
      const rNsfw = ${reasonNsfwJs};
      const rNsfwReview = ${reasonNsfwReviewJs};
      const rSpam = ${reasonSpamJs};
      const rAbuse = ${reasonAbuseJs};
      const rOther = ${reasonOtherJs};
      if (targetType === 'review') {
        return [
          ['spam', rSpam, false],
          ['abuse', rAbuse, false],
          ['nsfw_unmarked', rNsfwReview, true],
          ['other', rOther, true],
        ];
      }
      if (targetType === 'user' || targetType === 'comment') {
        return [
          ['spam', rSpam, false],
          ['abuse', rAbuse, false],
          ['other', rOther, true],
        ];
      }
      return [
        ['nsfw_unmarked', rNsfw, false],
        ['spam', rSpam, false],
        ['abuse', rAbuse, false],
        ['other', rOther, false],
      ];
    };
    const syncReportDialogTarget = (dlg, targetType, label) => {
      dlg.setAttribute('data-report-target-type', targetType);
      const reasonGrid = dlg.querySelector('[data-report-reasons]');
      if (reasonGrid) {
        reasonGrid.textContent = '';
        const reasons = getReportReasonsForType(targetType);
        reasons.forEach(([value, text, isWide], idx) => {
          const lbl = document.createElement('label');
          lbl.className = 'tp-report-reason-pill' + (isWide ? ' is-wide' : '');
          const input = document.createElement('input');
          input.type = 'radio';
          input.name = 'reason';
          input.value = value;
          input.defaultChecked = idx === 0;
          input.checked = idx === 0;
          const span = document.createElement('span');
          span.textContent = text;
          lbl.append(input, span);
          reasonGrid.appendChild(lbl);
        });
      }
      const chip = dlg.querySelector('[data-report-target-chip]');
      if (chip) {
        const typeMap = ${targetTypesJs};
        const typeLabel = String(typeMap[targetType] || '').trim();
        const cleanLabel = String(label || '').trim();
        chip.textContent = '';
        if (typeLabel || cleanLabel) {
          if (typeLabel) {
            const kindEl = document.createElement('span');
            kindEl.className = 'tp-report-target-kind';
            kindEl.setAttribute('data-report-target-kind', targetType);
            kindEl.textContent = typeLabel;
            chip.appendChild(kindEl);
          }
          if (typeLabel && cleanLabel) {
            const sep = document.createElement('span');
            sep.className = 'tp-report-target-sep';
            sep.setAttribute('aria-hidden', 'true');
            sep.textContent = '·';
            chip.appendChild(sep);
          }
          if (cleanLabel) {
            const nameEl = document.createElement('span');
            nameEl.className = 'tp-report-target-name';
            nameEl.setAttribute('data-report-target-name', '');
            nameEl.textContent = cleanLabel;
            chip.appendChild(nameEl);
          }
          chip.hidden = false;
        } else {
          chip.hidden = true;
        }
      }
    };
    const ensureReportDialog = () => {
      let dlg = document.querySelector('[data-report-dialog]');
      if (dlg) {
${refreshCachedDialog}        return dlg;
      }
      dlg = document.createElement('dialog');
      dlg.className = 'tp-report-dialog';
      dlg.setAttribute('data-report-dialog', '');
      dlg.setAttribute('aria-labelledby', 'tp-report-dialog-title');

      const head = document.createElement('div');
      head.className = 'tp-report-head';
      const title = document.createElement('h2');
      title.id = 'tp-report-dialog-title';
      title.className = 'tp-report-title';
      title.textContent = ${dialogTitleJs};
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'tp-close-btn tp-ctrl-xs';
      closeBtn.setAttribute('data-report-close', '');
      closeBtn.setAttribute('aria-label', ${cancelJs});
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
      legend.textContent = ${reasonLabelJs};
      const reasonGrid = document.createElement('div');
      reasonGrid.className = 'tp-report-reasons';
      reasonGrid.setAttribute('data-report-reasons', '');
      fieldset.append(legend, reasonGrid);

      const detailWrap = document.createElement('div');
      detailWrap.className = 'tp-report-detail-wrap';
      const detailHead = document.createElement('div');
      detailHead.className = 'tp-report-detail-head';
      const detailLbl = document.createElement('label');
      detailLbl.className = 'tp-report-label';
      detailLbl.htmlFor = 'tp-report-detail-input';
      detailLbl.textContent = ${detailLabelJs};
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
      textarea.placeholder = ${detailPlaceholderJs};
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
      cancelBtn.textContent = ${cancelJs};
      const submitBtn = document.createElement('button');
      submitBtn.type = 'submit';
      submitBtn.className = 'pn-btn-primary';
      submitBtn.setAttribute('data-report-submit', '');
      submitBtn.textContent = ${submitJs};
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
        const rawType = reportTrigger.getAttribute('data-report-target-type') || 'work';
        const targetType = ['work', 'review', 'article', 'user', 'comment'].includes(rawType) ? rawType : 'work';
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
        const textarea = dlg.querySelector('#tp-report-detail-input');
        if (textarea) textarea.value = '';
        syncReportDialogTarget(dlg, targetType, label);
        const counter = dlg.querySelector('[data-report-counter]');
        if (counter) counter.textContent = '0 / 500';
        const errEl = dlg.querySelector('[data-report-error]');
        if (errEl) { errEl.textContent = ''; errEl.hidden = true; }
        const submitBtn = dlg.querySelector('[data-report-submit]');
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = ${submitJs}; }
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
        const selected = reportForm.querySelector('input[name="reason"]:checked') || reportForm.querySelector('input[name="reason"]');
        const fallbackReason = tpReportState.targetType === 'user' || tpReportState.targetType === 'comment' || tpReportState.targetType === 'review' ? 'spam' : 'nsfw_unmarked';
        const reason = selected ? selected.value : fallbackReason;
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
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = ${submittingJs}; }
        fetch('/api/reports', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify({ targetType: effectiveType, targetId: effectiveId, reason, detail }),
        })
          .then(async (res) => {
            if (res.status === 401) {
              location.href = ${loginReturnToBaseJs} + encodeURIComponent(location.pathname + location.search);
              return;
            }
            if (res.status === 429) {
              if (errEl) { errEl.textContent = ${rateLimitedJs}; errEl.hidden = false; }
              return;
            }
            const data = await res.json().catch((error) => {
              console.warn('[touched.page] Report response parse fallback:', error);
              return null;
            });
            if (!res.ok || !data || !data.ok) {
              if (errEl) { errEl.textContent = ${failedJs}; errEl.hidden = false; }
              return;
            }
            if (dlg && typeof dlg.close === 'function') dlg.close();
            if (typeof showToast === 'function') {
              showToast({ message: ${submittedToastJs} });
            }
          })
          .catch((error) => {
            console.warn('[touched.page] Report submit failed:', error);
            if (errEl) { errEl.textContent = ${failedJs}; errEl.hidden = false; }
          })
          .finally(() => {
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = ${submitJs}; }
          });
        return;
      }
`,
    after: '',
  };
}
