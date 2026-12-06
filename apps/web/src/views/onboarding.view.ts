import { escapeHtml } from '@touched/widgets';
import { t, withDisplayContext } from '../i18n.js';
import { renderPageLayout, type RenderDisplayContext } from '../layout.js';
import { DISPLAY_NAME_MAX, HANDLE_MAX_LEN, HANDLE_MIN_LEN } from '../utils/limits.js';

export interface OnboardingViewModel {
  display: RenderDisplayContext;
  provider: string;
  handleValue?: string;
  displayNameValue?: string;
  hasInvite?: boolean;
  message?: string;
  isError?: boolean;
}

function providerDisplayName(provider: string): string {
  if (provider === 'linuxdo') return 'Linux.DO';
  if (provider === 'github') return 'GitHub';
  if (provider === 'google') return 'Google';
  return provider || 'OAuth';
}

export function renderOnboarding(vm: OnboardingViewModel): string {
  return withDisplayContext(vm.display, () => {
    const {
      display,
      provider,
      handleValue = '',
      displayNameValue = '',
      hasInvite = false,
      message = '',
      isError = false,
    } = vm;
    const providerName = providerDisplayName(provider);
    const shieldSvg =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>';
    const shuffleSvg =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>';
    const backSvg =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>';
    const checkSvg =
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

    return renderPageLayout({
      title: t('onboarding.pageTitle'),
      locale: display.locale,
      currentUser: display.viewer,
      tierLabels: display.tierLabels,
      avatars: display.avatars,
      hideFooter: true,
      bodyHtml: `
  <div class="tp-auth-shell tp-onboarding-shell" data-onboarding-page data-onboarding-provider="${escapeHtml(provider)}">
    <div class="tp-settings-header">
      <h1 class="serif-heading tp-onboarding-heading">${escapeHtml(t('onboarding.heading'))}</h1>
      <div class="tp-settings-header-links">
        <a href="/login" class="tp-btn-outline tp-icon-btn" title="${escapeHtml(t('onboarding.backToLogin'))}" aria-label="${escapeHtml(t('onboarding.backToLogin'))}">${backSvg}<span class="sr-only">${escapeHtml(t('onboarding.backToLogin'))}</span></a>
      </div>
    </div>

    ${message ? `<p role="${isError ? 'alert' : 'status'}" class="tp-settings-toast${isError ? ' is-error' : ''}" data-onboarding-error>${escapeHtml(message)}</p>` : ''}

    <aside class="tp-onboarding-reassurance" aria-label="${escapeHtml(t('onboarding.privacyTitle'))}">
      <span class="tp-onboarding-shield">${shieldSvg}</span>
      <div class="tp-onboarding-reassurance-copy">
        <span class="tp-onboarding-provider-chip">${checkSvg}<span>${escapeHtml(t('onboarding.providerVerified', { provider: providerName }))}</span></span>
        ${hasInvite ? `<span class="tp-meta-status is-ok" data-onboarding-invite-badge>${escapeHtml(t('invite.onboardingBadge'))}</span>` : ''}
        <p class="tp-onboarding-reassurance-title">${escapeHtml(t('onboarding.privacyTitle'))}</p>
        <p class="tp-onboarding-reassurance-body">${escapeHtml(t('onboarding.privacyBody'))}</p>
      </div>
    </aside>

    <section class="tp-settings-group">
      <div class="tp-onboarding-form-bar">
        <h2 class="tp-onboarding-form-title">${escapeHtml(t('onboarding.pageTitle'))}</h2>
        <button type="button" class="tp-btn-outline tp-btn-sm" data-onboarding-random-btn>${shuffleSvg}<span>${escapeHtml(t('onboarding.randomPseudonym'))}</span></button>
      </div>

      <form method="POST" action="/auth/onboarding" class="tp-settings-form" data-onboarding-form>
        <label class="tp-field-compact">
          <span>${escapeHtml(t('onboarding.handleLabel'))}</span>
          <div class="tp-handle-input-wrap">
            <span class="tp-handle-prefix" aria-hidden="true">@</span>
            <input name="handle" type="text" value="${escapeHtml(handleValue)}" required minlength="${HANDLE_MIN_LEN}" maxlength="${HANDLE_MAX_LEN}" pattern="[a-zA-Z0-9_][a-zA-Z0-9_-]{1,15}" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${escapeHtml(t('onboarding.handlePlaceholder'))}" class="tp-input" data-onboarding-handle />
          </div>
          <p class="tp-field-hint">${escapeHtml(t('onboarding.handleHint'))}</p>
        </label>

        <label class="tp-field-compact">
          <span>${escapeHtml(t('onboarding.displayNameLabel'))}</span>
          <input name="displayName" type="text" value="${escapeHtml(displayNameValue)}" maxlength="${DISPLAY_NAME_MAX}" autocomplete="off" placeholder="${escapeHtml(t('onboarding.displayNamePlaceholder'))}" class="tp-input" data-onboarding-display-name />
        </label>

        <button type="submit" class="tp-btn-solid tp-onboarding-submit" data-onboarding-submit>${escapeHtml(t('onboarding.submitCta'))}</button>
      </form>
    </section>
  </div>`,
    });
  });
}
