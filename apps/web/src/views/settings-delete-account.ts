import { escapeHtml } from '@touched/widgets';
import { t } from '../i18n.js';

const CLOSE_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

const ALERT_TRIANGLE_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';

export function renderSettingsDeleteAccountSection(handle: string): string {
  return `<section class="tp-settings-group tp-settings-danger-group" id="settings-delete-account" data-settings-delete-account-section>
    <div class="tp-sec-bar tp-sec-bar-danger">
      <h2 class="tp-sec-title">${escapeHtml(t('accountActions.deleteTitle'))}</h2>
    </div>
    <div class="tp-setting-row tp-setting-row-last">
      <div class="tp-setting-label">${escapeHtml(t('accountActions.deleteLabel'))}</div>
      <div class="tp-setting-control">
        <div class="tp-settings-session-row tp-delete-account-row">
          <p class="tp-oauth-privacy-footnote tp-delete-account-desc">${escapeHtml(t('accountActions.deleteSummary'))}</p>
          <div class="tp-settings-session-actions tp-delete-account-actions">
            <a href="/api/me/export.json" download="touched-backup-${escapeHtml(handle)}.json" class="tp-btn-outline tp-btn-sm">${escapeHtml(t('accountActions.deleteBackupLink'))}</a>
            <button type="button" class="tp-btn-outline tp-btn-danger tp-btn-danger-outline tp-btn-sm" data-delete-account-trigger data-current-handle="${escapeHtml(handle)}">${escapeHtml(t('accountActions.deleteBtn'))}</button>
          </div>
        </div>
      </div>
    </div>
  </section>`;
}

export function renderSettingsDeleteAccountDialog(handle: string): string {
  return `<dialog id="tp-delete-account-dialog" class="pn-modal-dialog tp-account-modal" data-delete-account-dialog
    aria-labelledby="tp-delete-account-title"
    data-expected-handle="${escapeHtml(handle.toLowerCase())}"
    data-err-mismatch="${escapeHtml(t('accountActions.deleteErrMismatch'))}"
    data-err-failed="${escapeHtml(t('accountActions.deleteErrFailed'))}">
    <div class="pn-modal-head">
      <h3 class="serif-heading pn-modal-title" id="tp-delete-account-title">${escapeHtml(t('accountActions.deleteDialogTitle'))}</h3>
      <button type="button" class="pn-modal-close tp-close-btn tp-ctrl-xs" data-dialog-close aria-label="${escapeHtml(t('common.close'))}">${CLOSE_ICON_SVG}</button>
    </div>
    <form class="pn-modal-body" data-delete-account-form novalidate>
      <div class="tp-account-modal-warn">
        ${ALERT_TRIANGLE_SVG}
        <span>${escapeHtml(t('accountActions.deleteWarning'))}</span>
      </div>
      <p class="tp-account-modal-desc">
        <a href="/api/me/export.json" download="touched-backup-${escapeHtml(handle)}.json" class="tp-inline-link">${escapeHtml(t('accountActions.deleteBackupLink'))}</a>
      </p>
      <div class="tp-account-modal-field">
        <label class="pn-modal-label" for="tp-delete-account-input">${escapeHtml(t('accountActions.deleteConfirmLabel', { handle }))}</label>
        <input id="tp-delete-account-input" type="text" name="confirmHandle" maxlength="32" autocomplete="off" autocapitalize="none" spellcheck="false" required class="tp-input tp-delete-confirm-input" placeholder="@${escapeHtml(handle)}" data-delete-account-input />
      </div>
      <p class="tp-dialog-inline-error" role="alert" data-delete-account-error hidden></p>
      <div class="pn-modal-actions">
        <button type="button" class="tp-btn-outline tp-btn-sm" data-dialog-close>${escapeHtml(t('common.cancel'))}</button>
        <button type="submit" class="tp-btn-solid tp-btn-danger-solid tp-btn-sm" disabled data-delete-account-submit data-label-default="${escapeHtml(t('accountActions.deleteConfirmBtn'))}" data-label-busy="${escapeHtml(t('accountActions.deleting'))}">${escapeHtml(t('accountActions.deleteConfirmBtn'))}</button>
      </div>
    </form>
  </dialog>`;
}
