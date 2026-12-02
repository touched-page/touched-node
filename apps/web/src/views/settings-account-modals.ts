import { escapeHtml } from '@touched/widgets';
import { evaluateOAuthAccountHighWeight, getHandleChangeCooldown } from '../auth-utils.js';
import { t } from '../i18n.js';
import type { LinkedOAuthAccount } from '../persistence.js';
import { isPubliclyDisplayableProvider } from '../utils/public-bindings.js';
import { isSelfHostMode } from '../utils/self-host.js';

export function providerLabel(provider: string): string {
  if (provider === 'linuxdo') return 'Linux.DO';
  if (provider === 'github') return 'GitHub';
  if (provider === 'google') return 'Google';
  return provider;
}

export function renderProviderIcon(provider: string): string {
  const base =
    'width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  if (provider === 'linuxdo') {
    return `<svg ${base}><circle cx="12" cy="12" r="9"/><path d="M9.5 7.5v9h5.5"/><circle cx="15.5" cy="8.5" r="1.2"/></svg>`;
  }
  if (provider === 'github') {
    return `<svg ${base}><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg>`;
  }
  if (provider === 'google') {
    return `<svg ${base}><path d="M20.4 12.2H12"/><path d="M20.3 12.2A8.5 8.5 0 1 1 18 6"/></svg>`;
  }
  return `<svg ${base}><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
}

function renderAccountBadges(acc: LinkedOAuthAccount): string {
  if (acc.provider === 'linuxdo') {
    const tl = acc.trustLevel ?? 0;
    const tlBadge = `<span class="tp-meta-status${acc.highWeight ? ' is-ok' : ''}">TL${escapeHtml(String(tl))}</span>`;
    const silencedBadge = acc.silenced
      ? `<span class="tp-meta-status is-err">${t('settings.linuxdoSilenced')}</span>`
      : '';
    return tlBadge + silencedBadge;
  }
  if (acc.provider === 'github') {
    return `<span class="tp-meta-status${acc.highWeight ? ' is-ok' : ''}">${acc.highWeight ? t('settings.githubAgeVerified') : t('settings.connected')}</span>`;
  }
  return `<span class="tp-meta-status">${t('settings.connected')}</span>`;
}

export interface ConnectedAccountsRenderInput {
  accounts: LinkedOAuthAccount[];
  hasPasswordCredential: boolean;
  eligible: boolean;
  checkinCount: number;
  domainVerified: boolean;
}

export function renderSettingsConnectedAccounts(input: ConnectedAccountsRenderInput): {
  accountsHtml: string;
  oauthVisibilityForms: string[];
} {
  const { accounts, hasPasswordCredential, eligible, checkinCount, domainVerified } = input;
  const oauthVisibilityForms: string[] = [];
  if (!accounts.length) {
    return {
      accountsHtml: `<span class="tp-meta-text">${t('settings.noConnectedAccounts')}</span>`,
      oauthVisibilityForms,
    };
  }

  const totalAuthMethods = accounts.length + (hasPasswordCredential ? 1 : 0);
  const isSoleMethod = totalAuthMethods <= 1;
  const selfHost = isSelfHostMode();

  const rowsHtml = accounts
    .map((acc, idx) => {
      const pLabel = providerLabel(acc.provider);
      const handleText = acc.username ? `@${acc.username.replace(/^@/, '')}` : acc.displayName || '';
      const canPubliclyDisplay = isPubliclyDisplayableProvider(acc.provider);
      const isPublic = Boolean(acc.isPublic);
      const formId = `tp-oauth-vis-${acc.provider}-${idx}`;
      if (canPubliclyDisplay) {
        oauthVisibilityForms.push(
          `<form id="${escapeHtml(formId)}" method="POST" action="/settings/oauth-visibility" hidden><input type="hidden" name="provider" value="${escapeHtml(acc.provider)}" /><input type="hidden" name="providerAccountId" value="${escapeHtml(acc.providerAccountId)}" /><input type="hidden" name="isPublic" value="${isPublic ? 'false' : 'true'}" data-oauth-vis-next="${escapeHtml(acc.provider)}" /></form>`,
        );
      }

      let willDropEligibility = false;
      if (!isSoleMethod && eligible && !selfHost && checkinCount < 30 && !domainVerified) {
        const remainingHasHighWeight = accounts.some(
          (other, otherIdx) => otherIdx !== idx && evaluateOAuthAccountHighWeight(other).highWeight,
        );
        willDropEligibility = !remainingHasHighWeight;
      }

      const unbindBtnHtml = isSoleMethod
        ? `<button type="button" class="tp-btn-outline tp-btn-danger tp-btn-xs tp-oauth-unbind-btn" disabled aria-disabled="true" data-oauth-unbind-disabled="1" title="${escapeHtml(t('accountActions.unbindSoleTooltip'))}">${escapeHtml(t('accountActions.unbindBtn'))}</button>`
        : `<button type="button" class="tp-btn-outline tp-btn-danger tp-btn-xs tp-oauth-unbind-btn" data-oauth-unbind-trigger data-provider="${escapeHtml(acc.provider)}" data-provider-label="${escapeHtml(pLabel)}" data-provider-account-id="${escapeHtml(acc.providerAccountId)}" data-account-handle="${escapeHtml(handleText)}" data-will-drop-eligibility="${willDropEligibility ? '1' : '0'}">${escapeHtml(t('accountActions.unbindBtn'))}</button>`;

      const soleHintHtml = isSoleMethod
        ? `<p class="tp-oauth-sole-hint" data-oauth-sole-hint>${escapeHtml(t('accountActions.unbindSoleHint'))}</p>`
        : '';

      const consentHtml = canPubliclyDisplay
        ? `<div class="tp-oauth-consent-bar">
            <button type="submit" form="${escapeHtml(formId)}" class="tp-consent-toggle-btn" role="switch" aria-checked="${isPublic ? 'true' : 'false'}" data-oauth-visibility-toggle data-provider="${escapeHtml(acc.provider)}" data-provider-account-id="${escapeHtml(acc.providerAccountId)}" data-label-public="${escapeHtml(t('settings.visibilityPublic'))}" data-label-private="${escapeHtml(t('settings.visibilityPrivate'))}">
              <span class="tp-consent-switch" aria-hidden="true"></span>
              <span>${escapeHtml(t('settings.oauthPublicToggle'))}</span>
            </button>
            <span class="tp-meta-status${isPublic ? ' is-ok' : ''}" data-oauth-visibility-status="${escapeHtml(acc.provider)}">${escapeHtml(isPublic ? t('settings.visibilityPublic') : t('settings.visibilityPrivate'))}</span>
          </div>`
        : '';

      return `<div class="tp-oauth-account-row" data-oauth-provider="${escapeHtml(acc.provider)}">
        <div class="tp-oauth-account-top">
          <div class="tp-oauth-account-meta">
            <span class="tp-oauth-provider-icon">${renderProviderIcon(acc.provider)}</span>
            <strong>${escapeHtml(pLabel)}</strong>
            ${handleText ? `<span class="np-profile-handle">${escapeHtml(handleText)}</span>` : ''}
          </div>
          <div class="tp-oauth-account-badges">${renderAccountBadges(acc)}${unbindBtnHtml}</div>
        </div>
        ${soleHintHtml}
        ${consentHtml}
      </div>`;
    })
    .join('');

  return {
    accountsHtml: `<div class="tp-oauth-account-list">${rowsHtml}</div><p class="tp-oauth-privacy-footnote">${escapeHtml(t('settings.oauthPrivacyFootnote'))}</p>`,
    oauthVisibilityForms,
  };
}

export function renderSettingsHandleRow(opts: {
  handle: string;
  handleChangedAt?: string | null;
}): string {
  const cooldown = getHandleChangeCooldown(opts.handleChangedAt);
  const cooldownText = cooldown.inCooldown
    ? t('accountActions.handleCooldownNote', { days: cooldown.remainingDays })
    : '';
  const changeBtnHtml = cooldown.inCooldown
    ? `<button type="button" class="tp-btn-outline tp-btn-sm tp-handle-change-btn" disabled aria-disabled="true" data-handle-cooldown-disabled="1" title="${escapeHtml(cooldownText)}">${escapeHtml(t('accountActions.changeHandleBtn'))}</button>`
    : `<button type="button" class="tp-btn-outline tp-btn-sm tp-handle-change-btn" data-handle-change-trigger data-current-handle="${escapeHtml(opts.handle)}">${escapeHtml(t('accountActions.changeHandleBtn'))}</button>`;
  const cooldownHintHtml = cooldown.inCooldown
    ? `<p class="tp-field-hint tp-handle-cooldown-note" data-handle-cooldown-note>${escapeHtml(cooldownText)}</p>`
    : '';

  return `<div class="tp-handle-field" data-settings-handle-field>
    <span class="tp-handle-field-label">${escapeHtml(t('accountActions.handleFieldLabel'))}</span>
    <div class="tp-handle-display-row">
      <code class="tp-handle-current-value" data-current-handle="${escapeHtml(opts.handle)}">@${escapeHtml(opts.handle)}</code>
      ${changeBtnHtml}
    </div>
    ${cooldownHintHtml}
  </div>`;
}

const CLOSE_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

const ALERT_TRIANGLE_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';

export function renderSettingsAccountModals(opts: { handle: string }): string {
  return `
      <dialog id="tp-oauth-unbind-dialog" class="pn-modal-dialog tp-account-modal" data-oauth-unbind-dialog
        aria-labelledby="tp-oauth-unbind-title"
        data-msg-success="${escapeHtml(t('accountActions.unbindSuccess'))}"
        data-err-last-auth="${escapeHtml(t('accountActions.unbindErrLastAuth'))}"
        data-err-not-found="${escapeHtml(t('accountActions.unbindErrNotFound'))}"
        data-err-failed="${escapeHtml(t('accountActions.unbindErrFailed'))}">
        <div class="pn-modal-head">
          <h3 class="serif-heading pn-modal-title" id="tp-oauth-unbind-title">${escapeHtml(t('accountActions.unbindDialogTitle'))}</h3>
          <button type="button" class="pn-modal-close tp-close-btn tp-ctrl-xs" data-dialog-close aria-label="${escapeHtml(t('common.close'))}">${CLOSE_ICON_SVG}</button>
        </div>
        <div class="pn-modal-body">
          <div class="tp-account-modal-target" data-unbind-target-label></div>
          <p class="tp-account-modal-desc">${escapeHtml(t('accountActions.unbindImpact'))}</p>
          <div class="tp-account-modal-warn" data-unbind-eligibility-warn hidden>
            ${ALERT_TRIANGLE_SVG}
            <span>${escapeHtml(t('accountActions.unbindEligibilityWarn'))}</span>
          </div>
          <p class="tp-dialog-inline-error" role="alert" data-unbind-error hidden></p>
          <div class="pn-modal-actions">
            <button type="button" class="tp-btn-outline tp-btn-sm" data-dialog-close>${escapeHtml(t('common.cancel'))}</button>
            <button type="button" class="tp-btn-solid tp-btn-danger-solid tp-btn-sm" data-unbind-confirm-btn data-label-default="${escapeHtml(t('accountActions.unbindConfirmBtn'))}" data-label-busy="${escapeHtml(t('accountActions.unbinding'))}">${escapeHtml(t('accountActions.unbindConfirmBtn'))}</button>
          </div>
        </div>
      </dialog>
      <dialog id="tp-handle-change-dialog" class="pn-modal-dialog tp-account-modal" data-handle-change-dialog
        aria-labelledby="tp-handle-change-title"
        data-msg-success="${escapeHtml(t('accountActions.handleSuccess'))}"
        data-err-unchanged="${escapeHtml(t('accountActions.handleErrUnchanged'))}"
        data-err-invalid="${escapeHtml(t('accountActions.handleErrInvalid'))}"
        data-err-reserved="${escapeHtml(t('accountActions.handleErrReserved'))}"
        data-err-taken="${escapeHtml(t('accountActions.handleErrTaken'))}"
        data-err-cooldown="${escapeHtml(t('accountActions.handleErrCooldown'))}"
        data-err-failed="${escapeHtml(t('accountActions.handleErrFailed'))}">
        <div class="pn-modal-head">
          <h3 class="serif-heading pn-modal-title" id="tp-handle-change-title">${escapeHtml(t('accountActions.handleDialogTitle'))}</h3>
          <button type="button" class="pn-modal-close tp-close-btn tp-ctrl-xs" data-dialog-close aria-label="${escapeHtml(t('common.close'))}">${CLOSE_ICON_SVG}</button>
        </div>
        <form class="pn-modal-body" data-handle-change-form novalidate>
          <div class="tp-account-modal-field">
            <label class="pn-modal-label" for="tp-handle-change-input">${escapeHtml(t('accountActions.handleFieldLabel'))}</label>
            <div class="tp-handle-input-wrap">
              <span class="tp-handle-prefix" aria-hidden="true">@</span>
              <input id="tp-handle-change-input" type="text" name="handle" maxlength="30" autocomplete="off" autocapitalize="none" spellcheck="false" required class="tp-input" value="${escapeHtml(opts.handle)}" data-handle-change-input />
            </div>
            <p class="tp-field-hint">${escapeHtml(t('accountActions.handleRuleHint'))}</p>
          </div>
          <p class="tp-account-modal-desc">${escapeHtml(t('accountActions.handleImpactNote'))}</p>
          <p class="tp-dialog-inline-error" role="alert" data-handle-change-error hidden></p>
          <div class="pn-modal-actions">
            <button type="button" class="tp-btn-outline tp-btn-sm" data-dialog-close>${escapeHtml(t('common.cancel'))}</button>
            <button type="submit" class="tp-btn-solid tp-btn-sm" data-handle-change-submit data-label-default="${escapeHtml(t('accountActions.handleConfirmBtn'))}" data-label-busy="${escapeHtml(t('accountActions.handleSaving'))}">${escapeHtml(t('accountActions.handleConfirmBtn'))}</button>
          </div>
        </form>
      </dialog>`;
}
