import { escapeHtml } from '@touched/widgets';
import { renderUserAvatarHtml, t, withDisplayContext } from '../i18n.js';
import { renderPageLayout, type RenderDisplayContext } from '../layout.js';
import type { OAuthProviderAvailability } from '../persistence.js';
import { DISPLAY_NAME_MAX, HANDLE_MAX_LEN, HANDLE_MIN_LEN } from '../utils/limits.js';
import { isEmailAuthAllowed } from '../utils/self-host.js';
import { renderProviderIcon } from './settings-account-modals.js';

export const demoEnabled = (override?: boolean): boolean =>
  override !== undefined ? override === true : process.env.ENABLE_DEMO_AUTH === 'true';

const DEFAULT_PROVIDERS: OAuthProviderAvailability = { linuxdo: false, github: false, google: false };

export interface LoginViewModel {
  display: RenderDisplayContext;
  message?: string;
  isError?: boolean;
  providers?: OAuthProviderAvailability;
  isDemoEnabled?: boolean;
  demoAccounts?: Array<{ handle: string; label: string }>;
  activeAuthTab?: 'signin' | 'signup';
  returnTo?: string;
  inviteCode?: string;
  signupOpen?: boolean;
  emailAuthAllowed?: boolean;
  googleClientId?: string;
}

export function renderLogin(vm: LoginViewModel): string {
  return withDisplayContext(vm.display, () => {
    const {
      display,
      message = '',
      isError = false,
      demoAccounts = [],
      activeAuthTab = 'signin',
      returnTo = '',
      inviteCode = '',
      signupOpen = true,
    } = vm;
    const emailAuthAllowed = vm.emailAuthAllowed ?? isEmailAuthAllowed();
    const googleClientId = (vm.googleClientId ?? '').trim();
    const isSignupTab = signupOpen && activeAuthTab === 'signup';
    const providers = vm.providers ?? DEFAULT_PROVIDERS;
    const showDemo = vm.isDemoEnabled !== undefined ? vm.isDemoEnabled : demoEnabled();
    const hasAnyOAuth = providers.linuxdo || providers.github || providers.google;
    const oauthParams = new URLSearchParams();
    if (returnTo) oauthParams.set('returnTo', returnTo);
    if (inviteCode) oauthParams.set('invite', inviteCode);
    const oauthQs = oauthParams.toString() ? `?${oauthParams.toString()}` : '';
    const returnToInput = returnTo ? `<input type="hidden" name="returnTo" value="${escapeHtml(returnTo)}" />` : '';
    const inviteInput = inviteCode ? `<input type="hidden" name="invite" value="${escapeHtml(inviteCode)}" />` : '';

    const googleClientAttr = googleClientId ? ` data-google-web-client-id="${escapeHtml(googleClientId)}"` : '';
    const secondaryProviders: string[] = [];
    if (providers.github) {
      secondaryProviders.push(`<a class="tp-btn-outline tp-oauth-btn" href="/api/auth/oauth/github/start${oauthQs}" data-oauth-provider="github">${renderProviderIcon('github')}<span>${t('githubLogin')}</span></a>`);
    }
    if (providers.google) {
      secondaryProviders.push(`<a class="tp-btn-outline tp-oauth-btn" href="/api/auth/oauth/google/start${oauthQs}" data-oauth-provider="google"${googleClientAttr}>${renderProviderIcon('google')}<span>${t('googleLogin')}</span></a>`);
    }

    const oauthSectionHtml = hasAnyOAuth
      ? `<div class="tp-oauth-stack" data-oauth-stack data-oauth-return-to="${escapeHtml(returnTo)}" data-oauth-invite="${escapeHtml(inviteCode)}" data-oauth-error-msg="${escapeHtml(t('auth.err.oauth_error'))}" data-oauth-opening-browser-msg="${escapeHtml(t('auth.openingSystemBrowser'))}"${googleClientAttr}>
          ${providers.linuxdo ? `<a class="tp-btn-solid tp-oauth-btn tp-oauth-btn-primary" href="/api/auth/oauth/linuxdo/start${oauthQs}" data-oauth-provider="linuxdo">${renderProviderIcon('linuxdo')}<span>${t('auth.linuxdoLogin')}</span></a>` : ''}
          ${secondaryProviders.length === 2
            ? `<div class="tp-oauth-secondary-grid">${secondaryProviders.join('')}</div>`
            : secondaryProviders.join('')}
        </div>`
      : `<p class="tp-oauth-empty-hint">${t(emailAuthAllowed ? 'auth.noProvidersConfigured' : 'auth.noAuthConfigured')}</p>`;

    const sessionBarHtml = display.viewer
      ? `<div class="tp-session-bar">
          <div class="tp-session-identity">
            ${renderUserAvatarHtml({ handle: display.viewer.handle, name: display.viewer.displayName, avatarUrl: display.viewer.avatarUrl })}
            <div class="tp-session-text">
              <span class="tp-meta-text">${t('auth.signedInAs')}</span>
              <span class="np-profile-handle">@${escapeHtml(display.viewer.handle)}</span>
            </div>
          </div>
          <div class="tp-session-actions">
            <a href="/@${escapeHtml(display.viewer.handle)}" class="tp-link-muted tp-session-link">${t('auth.enterSpace')}</a>
            <form method="POST" action="/api/auth/logout" style="margin:0;"><button type="submit" class="tp-btn-outline tp-btn-danger tp-btn-sm">${t('logout')}</button></form>
          </div>
        </div>`
      : '';

    const demoSectionHtml = showDemo
      ? `<section class="tp-settings-group">
          <div class="tp-sec-bar">
            <h2 class="tp-sec-title">${t('switchAccount')}</h2>
          </div>
          <div class="tp-account-switch-list">
            ${demoAccounts.map(({ handle, label }) => `<form method="POST" action="/auth/switch" style="margin:0;"><input name="handle" type="hidden" value="${escapeHtml(handle)}" /><button class="tp-account-switch-row" type="submit"><span>${escapeHtml(label)}</span><span class="tp-key-date">@${escapeHtml(handle)}</span></button></form>`).join('')}
          </div>
        </section>`
      : '';

    const emailAuthBodyHtml = emailAuthAllowed
      ? `<div class="tp-auth-divider"><span>${t('auth.orEmail')}</span></div>
      ${signupOpen
        ? `<div class="tp-segmented-control tp-auth-mode-tabs" role="tablist" aria-label="${escapeHtml(t('wave2.loginOrRegister'))}">
        <button type="button" class="tp-seg-btn ${!isSignupTab ? 'is-active' : ''}" role="tab" aria-selected="${!isSignupTab}" data-auth-tab="signin">${escapeHtml(t('wave2.authTabSignIn'))}</button>
        <button type="button" class="tp-seg-btn ${isSignupTab ? 'is-active' : ''}" role="tab" aria-selected="${isSignupTab}" data-auth-tab="signup">${escapeHtml(t('wave2.authTabSignUp'))}</button>
      </div>`
        : `<p class="tp-oauth-empty-hint" data-signup-closed-notice>${escapeHtml(t('selfHost.signupClosed'))}</p>`}
      <form method="POST" action="/auth/signin" class="tp-settings-form" data-auth-panel="signin"${isSignupTab ? ' hidden' : ''}>
        ${returnToInput}${inviteInput}
        <label class="tp-field-compact"><span>${t('publicEmail')}</span><input name="email" type="email" required placeholder="reader@gmail.com" class="tp-input" autocomplete="email" /></label>
        <label class="tp-field-compact"><span>${t('password')}</span><input name="password" type="password" minlength="8" required class="tp-input" autocomplete="current-password" /></label>
        <div class="tp-auth-actions">
          <button class="${providers.linuxdo ? 'tp-btn-outline' : 'tp-btn-solid'}" type="submit" data-auth-signin-submit>${t('existingLogin')}</button>
        </div>
      </form>
      ${signupOpen ? `<form method="POST" action="/auth/signup" class="tp-settings-form" data-auth-panel="signup"${isSignupTab ? '' : ' hidden'}>
        ${returnToInput}${inviteInput}
        <div class="tp-control-grid-2">
          <label class="tp-field-compact"><span>${t('studyAddress')}</span><input name="handle" required minlength="${HANDLE_MIN_LEN}" maxlength="${HANDLE_MAX_LEN}" pattern="[a-zA-Z0-9_][a-zA-Z0-9_-]{1,15}" placeholder="@handle" class="tp-input" autocomplete="username" /></label>
          <label class="tp-field-compact"><span>${t('nickname')}</span><input name="displayName" maxlength="${DISPLAY_NAME_MAX}" class="tp-input" autocomplete="nickname" /></label>
        </div>
        <label class="tp-field-compact"><span>${t('publicEmail')}</span><input name="email" type="email" required placeholder="reader@gmail.com" class="tp-input" autocomplete="email" /></label>
        <label class="tp-field-compact"><span>${t('password')}</span><input name="password" type="password" minlength="8" required class="tp-input" autocomplete="new-password" /></label>
        <div class="tp-auth-actions">
          <button class="${providers.linuxdo ? 'tp-btn-outline' : 'tp-btn-solid'}" type="submit" data-auth-signup-submit>${t('registerStudy')}</button>
        </div>
      </form>` : ''}`
      : `<p class="tp-auth-oauth-note" data-oauth-anon-note>${escapeHtml(t('auth.oauthAnonNote'))} <a href="/privacy" class="tp-link-muted" data-login-privacy-link>${escapeHtml(t('legal.privacyFooterLink'))}</a></p>${
          signupOpen ? '' : `<p class="tp-oauth-empty-hint" data-signup-closed-notice>${escapeHtml(t('selfHost.signupClosed'))}</p>`
        }`;

    return renderPageLayout({
      title: t('loginTitle'),
      locale: display.locale,
      currentUser: display.viewer,
      tierLabels: display.tierLabels,
      avatars: display.avatars,
      bodyHtml: `
  <div class="tp-auth-shell">
    <div class="tp-settings-header">
      <h1 class="serif-heading" style="font-size:1.45rem;margin:0;">${t('login')}</h1>
      <div class="tp-settings-header-links">
        <a href="/discover" class="tp-btn-outline tp-icon-btn" title="${escapeHtml(t('backToDiscover'))}" aria-label="${escapeHtml(t('backToDiscover'))}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg><span class="sr-only">${t('backToDiscover')}</span></a>
      </div>
    </div>
    ${message ? `<p role="${isError ? 'alert' : 'status'}" class="tp-settings-toast${isError ? ' is-error' : ''}">${escapeHtml(message)}</p>` : ''}
    ${inviteCode ? `<p role="status" class="tp-settings-toast" data-login-invite-banner>${escapeHtml(t('invite.loginBanner'))}</p>` : ''}
    ${sessionBarHtml}
    <section class="tp-settings-group" data-auth-tabs-root>
      ${oauthSectionHtml}
      ${emailAuthBodyHtml}
    </section>
    ${demoSectionHtml}
  </div>`,
    });
  });
}
