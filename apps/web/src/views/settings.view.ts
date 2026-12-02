import { escapeHtml } from '@touched/widgets';
import type { DemoUserStudy, UserMutesResult } from '../data.js';
import { renderSettingsFeedPrefsSection } from './settings-feed-prefs.js';
import type { NsfwDisplayMode } from '../utils/nsfw.js';
import { cleanPersonName, getRatingSemanticLabel, renderUserAvatarHtml, resolveUserAvatarUrl, t, withDisplayContext } from '../i18n.js';
import { renderPageLayout, resolveLoginPath, type RenderDisplayContext } from '../layout.js';
import { currentPersonalNodeState } from '../utils/auth-path.js';
import { renderSettingsSessionSection } from './settings-session.js';
import type { LinkedOAuthAccount, OAuthProviderAvailability, WebUserProfile } from '../persistence.js';
import { renderEditConfirmDialog } from './work-edit.view.js';
import { formatEditorialDate } from '../utils/format-editorial.js';
import { isSyntheticOAuthEmail } from '../auth-utils.js';
import { API_KEY_NAME_MAX, BIO_MAX, DISPLAY_NAME_MAX, URL_MAX } from '../utils/limits.js';
import { isPubliclyDisplayableProvider } from '../utils/public-bindings.js';
import { renderSettingsProtocolSection } from './settings-protocol.js';
import { renderSettingsMcpSection } from './settings-mcp.js';
import { renderSettingsProfileExternalLinkRows } from './settings-profile-links.js';
import {
  renderSettingsMobileOverview,
  renderSettingsMobileSubbar,
  renderSettingsNav,
  type SettingsSectionId,
} from './settings-nav.js';

function formatApiKeyScope(scope: string): string {
  switch (scope) {
    case 'read:self':
    case 'read:shelf':
    case 'read:public':
    case 'space:read':
      return t('readStudy');
    case 'write:log':
    case 'mark:write':
    case 'write:marks':
    case 'marks:write':
    case 'works:write':
      return t('writeLogs');
    case 'topics:write':
      return t('themeLists2');
    case 'articles:write':
      return t('posts');
    case 'comments:write':
      return t('reply');
    case 'blogs:sync':
      return 'RSS';
    default:
      return t('extensionScopes');
  }
}

export const demoEnabled = (override?: boolean): boolean =>
  override !== undefined ? override === true : process.env.ENABLE_DEMO_AUTH === 'true';

const DEFAULT_PROVIDERS: OAuthProviderAvailability = { linuxdo: false, github: false, google: false };

function providerLabel(provider: string): string {
  if (provider === 'linuxdo') return 'Linux.DO';
  if (provider === 'github') return 'GitHub';
  if (provider === 'google') return 'Google';
  return provider;
}

function renderProviderIcon(provider: string): string {
  const base = 'width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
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
    const silencedBadge = acc.silenced ? `<span class="tp-meta-status is-err">${t('settings.linuxdoSilenced')}</span>` : '';
    return tlBadge + silencedBadge;
  }
  if (acc.provider === 'github') {
    return `<span class="tp-meta-status${acc.highWeight ? ' is-ok' : ''}">${acc.highWeight ? t('settings.githubAgeVerified') : t('settings.connected')}</span>`;
  }
  return `<span class="tp-meta-status">${t('settings.connected')}</span>`;
}

export interface SettingsViewModel {
  display: RenderDisplayContext;
  study: DemoUserStudy;
  profile: WebUserProfile;
  canPublishPublicly: boolean;
  personalizationEnabled?: boolean;
  nsfwMode?: NsfwDisplayMode;
  mutes?: UserMutesResult;
  providers?: OAuthProviderAvailability;
  message?: string;
  isError?: boolean;
  rawKey?: string;
  publicOrigin?: string;
  extraProtocolHtml?: string;
  initialSection?: SettingsSectionId | '';
  mobileSavedNotice?: boolean;
}
export interface LoginViewModel {
  display: RenderDisplayContext;
  message?: string;
  isError?: boolean;
  providers?: OAuthProviderAvailability;
  isDemoEnabled?: boolean;
  demoAccounts?: Array<{ handle: string; label: string }>;
  activeAuthTab?: 'signin' | 'signup';
  returnTo?: string;
  signupOpen?: boolean;
}

export function renderSettings(vm: SettingsViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { display, study, profile, canPublishPublicly: eligible, message = '', isError = false, rawKey = '' } = vm;
    const providers = vm.providers ?? DEFAULT_PROVIDERS;
    const { checkinDays, apiKeys } = profile;
    const checkinCount = Math.max(checkinDays.length, profile.checkinDaysCount ?? 0);

    const accounts = profile.oauthAccounts ?? [];
    const linuxdoAcc = accounts.find(a => a.provider === 'linuxdo');
    const githubAcc = accounts.find(a => a.provider === 'github');
    const specificUnlockSource = linuxdoAcc?.highWeight
      ? t('settings.linuxdoVerified', { level: linuxdoAcc.trustLevel ?? 2 })
      : githubAcc?.highWeight || (profile.hasHighWeightOAuth && !linuxdoAcc?.highWeight)
        ? t('githubVerified')
        : checkinCount >= 30
          ? t('settings.activeDaysUnlocked')
          : '';
    const statusSourceLabel = linuxdoAcc?.highWeight
      ? t('settings.linuxdoVerified', { level: linuxdoAcc.trustLevel ?? 2 })
      : githubAcc?.highWeight || (profile.hasHighWeightOAuth && !linuxdoAcc?.highWeight)
        ? t('githubVerified')
        : checkinCount >= 30
          ? t('settings.activeDaysUnlocked')
          : linuxdoAcc
            ? `Linux.DO TL${linuxdoAcc.trustLevel ?? 0}`
            : '';
    const linkedProviders = new Set(accounts.map(a => a.provider));
    const unlinkedProviders = (['linuxdo', 'github', 'google'] as const).filter(p => providers[p] && !linkedProviders.has(p));
    const eligibilityNote = eligible && specificUnlockSource
      ? t('settings.eligibilityUnlockedVia', { source: specificUnlockSource })
      : eligible
        ? t('publishingUnlocked')
        : t('settings.eligibilityHint');

    const oauthVisibilityForms: string[] = [];
    const accountsHtml = accounts.length
      ? `<div class="tp-oauth-account-list">${accounts.map((acc, idx) => {
          const handleText = acc.username ? `@${acc.username.replace(/^@/, '')}` : acc.displayName || '';
          const canPubliclyDisplay = isPubliclyDisplayableProvider(acc.provider);
          const isPublic = Boolean(acc.isPublic);
          const formId = `tp-oauth-vis-${acc.provider}-${idx}`;
          if (canPubliclyDisplay) {
            oauthVisibilityForms.push(
              `<form id="${escapeHtml(formId)}" method="POST" action="/settings/oauth-visibility" hidden><input type="hidden" name="provider" value="${escapeHtml(acc.provider)}" /><input type="hidden" name="providerAccountId" value="${escapeHtml(acc.providerAccountId)}" /><input type="hidden" name="isPublic" value="${isPublic ? 'false' : 'true'}" data-oauth-vis-next="${escapeHtml(acc.provider)}" /></form>`,
            );
          }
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
                <strong>${escapeHtml(providerLabel(acc.provider))}</strong>
                ${handleText ? `<span class="np-profile-handle">${escapeHtml(handleText)}</span>` : ''}
              </div>
              <div class="tp-oauth-account-badges">${renderAccountBadges(acc)}</div>
            </div>
            ${consentHtml}
          </div>`;
        }).join('')}</div><p class="tp-oauth-privacy-footnote">${escapeHtml(t('settings.oauthPrivacyFootnote'))}</p>`
      : `<span class="tp-meta-text">${t('settings.noConnectedAccounts')}</span>`;

    const connectRowHtml = unlinkedProviders.length
      ? `<div class="tp-oauth-connect-row">${unlinkedProviders.map(p =>
          `<a class="tp-btn-outline tp-btn-sm" href="/api/auth/oauth/${p}/start?intent=link">${renderProviderIcon(p)}<span>${t('settings.connectProvider', { provider: providerLabel(p) })}</span></a>`,
        ).join('')}</div>`
      : '';

    const pnState = currentPersonalNodeState();
    const isPersonalNode = Boolean(pnState);
    const resolvedInitialSection: SettingsSectionId | '' = vm.initialSection || (rawKey ? 'settings-keys' : '');
    const bodyHtml = `
    <div class="tp-settings-shell" data-settings-shell data-mobile-view="${resolvedInitialSection ? 'section' : 'home'}"${resolvedInitialSection ? ` data-mobile-section="${resolvedInitialSection}"` : ''}>
      <div class="tp-settings-header">
        <h1 class="serif-heading" style="font-size:1.45rem;margin:0;">${t('settings')}</h1>
        <div class="tp-settings-header-links">
          <a href="${isPersonalNode ? '/cloud' : resolveLoginPath()}" class="tp-link-muted tp-settings-header-acct-link">${isPersonalNode ? (display.locale === 'en' ? 'Cloud Sync' : '云端桥接') : t('accountManagement')}</a>
          <span class="tp-sep tp-settings-header-sep">·</span>
          <a href="${isPersonalNode ? '/' : `/@${escapeHtml(study.handle)}`}" class="tp-link-muted tp-settings-header-space-link">${t('backToStudy')}</a>
        </div>
      </div>
      ${renderSettingsMobileSubbar(resolvedInitialSection)}
      ${message ? `<p role="${isError ? 'alert' : 'status'}" class="tp-settings-toast${isError ? ' is-error' : ''}" data-settings-toast${vm.mobileSavedNotice ? ' data-settings-saved-query' : ''}>${escapeHtml(message)}</p>` : ''}
      ${renderSettingsMobileOverview({ handle: study.handle, displayName: study.displayName, avatarUrl: study.avatarUrl, checkinCount, eligible, isPersonalNode, cloudLinked: pnState?.cloudLinked })}
      <div class="tp-settings-layout">
        ${renderSettingsNav()}
        <div class="tp-settings-content">
          <div id="settings-profile" class="tp-settings-anchor" data-settings-section="settings-profile">
      <form id="tp-settings-profile-form" method="POST" action="/settings/profile" class="tp-settings-group" data-settings-profile-form>
        <div class="tp-sec-bar">
          <div><h2 class="tp-sec-title">${t('profile')}</h2></div>
          <button type="submit" class="tp-btn-solid">${t('saveProfile')}</button>
        </div>

        <div class="tp-setting-row" data-settings-account-status-row>
          <div class="tp-setting-label">${t('settings.accountStatus')}</div>
          <div class="tp-setting-control">
            <div class="tp-identity-inline">
              <span class="tp-identity-person">
                ${renderUserAvatarHtml({ handle: study.handle, name: study.displayName, avatarUrl: study.avatarUrl })}
                <strong>${escapeHtml(study.displayName.replace(/\s*\([^)]*\)\s*$/, ''))}</strong>
                <span class="np-profile-handle">@${escapeHtml(study.handle)}</span>
              </span>
              <span class="tp-identity-meta-group">
                <span class="tp-meta-text">${t('checkinTotal', { count: checkinCount })}<span class="sr-only"> 累计签到 ${checkinCount} 天</span></span>
                ${statusSourceLabel ? `<span class="tp-meta-text">${escapeHtml(statusSourceLabel)}</span>` : ''}
                <span class="tp-meta-status ${eligible ? 'is-ok' : ''}">${eligible ? t('publishingUnlocked') : t('publishingLocked')}</span>
              </span>
            </div>
          </div>
        </div>

        ${isPersonalNode ? '' : `<div class="tp-setting-row" data-connected-accounts-row>
          <div class="tp-setting-label">${t('settings.connectedAccounts')}</div>
          <div class="tp-setting-control">
            ${accountsHtml}
            ${connectRowHtml}
            ${eligible
              ? `<p class="tp-eligibility-note is-ok">${escapeHtml(eligibilityNote)}</p>`
              : `<details class="tp-eligibility-details" data-eligibility-details>
                  <summary class="tp-eligibility-summary">${escapeHtml(t('settings.eligibilitySummary'))}</summary>
                  <p class="tp-eligibility-note">${escapeHtml(eligibilityNote)} (${checkinCount}/30)</p>
                </details>`}
          </div>
        </div>`}

        <div class="tp-setting-row">
          <div class="tp-setting-label">${t('settings.basicInfo')}</div>
          <div class="tp-setting-control">
            <div class="tp-control-grid-2">
              <label class="tp-field-compact"><span>${t('nickname')}</span><input name="displayName" type="text" maxlength="${DISPLAY_NAME_MAX}" value="${escapeHtml(cleanPersonName(study.displayName))}" class="tp-input" /></label>
              ${isPersonalNode ? '' : `<label class="tp-field-compact"><span>${t('email')}</span><input name="email" type="email" value="${escapeHtml(isSyntheticOAuthEmail(profile.email) ? '' : profile.email)}" placeholder="${escapeHtml(t('settings.emailPlaceholder'))}" class="tp-input" /></label>`}
            </div>
            <label class="tp-field-compact" style="margin-top:0.65rem;"><span>${t('settings.avatarUrl')}</span><input name="avatarUrl" type="url" maxlength="${URL_MAX}" value="${escapeHtml(study.avatarUrl || resolveUserAvatarUrl(study.handle))}" class="tp-input" placeholder="https://..." /></label>
          </div>
        </div>

        ${isPersonalNode ? '' : renderSettingsProfileExternalLinkRows(study)}

        <div class="tp-setting-row">
          <div class="tp-setting-label">${t('bio')}</div>
          <div class="tp-setting-control">
            <textarea name="bio" rows="2" maxlength="${BIO_MAX}" class="tp-textarea" aria-label="${t('bio')}">${escapeHtml(study.bio)}</textarea>
          </div>
        </div>

        <div class="tp-setting-row">
          <div class="tp-setting-label">${t('topicEdit.tierLabelsTitle')}</div>
          <div class="tp-setting-control">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;">
              <div style="display:flex;align-items:center;gap:0.38rem;flex-wrap:wrap;">
                ${([5, 4, 3, 2, 1] as const).map(tier => `<span class="badge-tier" data-tier="${tier}">${escapeHtml(study.tierLabels?.[String(tier) as '5'] || getRatingSemanticLabel(tier)!)}</span>`).join('')}
              </div>
              <a href="/@${escapeHtml(study.handle)}/topics/global/edit" class="tp-btn-outline">${t('settings.customizeTierLabels')}<span class="sr-only"> ${t('topicEdit.editTitle')}</span></a>
            </div>
          </div>
        </div>

        <div class="tp-settings-profile-footer" data-settings-profile-footer>
          <span class="tp-settings-dirty-hint" data-settings-dirty-hint hidden>${escapeHtml(t('workEdit.unsavedHint'))}</span>
          <button type="submit" class="tp-btn-solid" data-settings-save-bottom>${t('saveProfile')}</button>
        </div>
      </form>
      ${isPersonalNode ? '' : oauthVisibilityForms.join('')}
          </div>
          <div id="settings-keys" class="tp-settings-anchor" data-settings-section="settings-keys">
      <section class="tp-settings-group">
        <div class="tp-sec-bar">
          <h2 class="tp-sec-title">${t('extension')}</h2>
          <a href="/extension.zip" class="tp-btn-outline" download="touched-page-extension.zip"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span>${t('downloadExtension')}</span></a>
        </div>

        ${isPersonalNode ? '' : `<div class="tp-setting-row">
          <div class="tp-setting-label">${t('keyName')}</div>
          <div class="tp-setting-control">
            <form method="POST" action="/settings/api-keys" class="tp-inline-input-group">
              <input name="name" type="text" maxlength="${API_KEY_NAME_MAX}" value="${escapeHtml(t('extensionName'))}" aria-label="${t('keyName')}" class="tp-input" />
              <button type="submit" class="tp-btn-solid">${t('generateKey')}</button>
            </form>
            ${rawKey ? `<div class="tp-raw-key-banner"><p role="status">${t('keyShownOnce')}</p><pre class="code-snippet">${escapeHtml(rawKey)}</pre></div>` : ''}
          </div>
        </div>

        <div class="tp-setting-row">
          <div class="tp-setting-label">${t('settings.apiKeysTitle')}</div>
          <div class="tp-setting-control">
            ${apiKeys.length > 0 ? `<div class="tp-key-list">
              ${apiKeys.map(key => `<div class="tp-key-row" data-scopes="${escapeHtml(key.scopes.join(','))}">
                <div class="tp-key-meta">
                  <strong>${escapeHtml(key.name)}</strong>
                  <code class="tp-key-prefix">${escapeHtml(key.keyPrefix)}</code>
                  <span class="tp-key-scopes">${Array.from(new Set(key.scopes.map(formatApiKeyScope))).join(' · ')}</span>
                  <span class="tp-key-date">${escapeHtml(formatEditorialDate(key.createdAt))}</span>
                </div>
                <form method="POST" action="/settings/api-keys/revoke" style="margin:0;"><input type="hidden" name="id" value="${escapeHtml(key.id)}" /><button type="submit" class="tp-btn-outline tp-btn-danger tp-btn-sm" data-revoke-key-btn>${t('revoke')}</button></form>
              </div>`).join('')}
            </div>` : `<div class="tp-key-empty-hint" data-api-keys-empty>
              <strong class="tp-key-empty-title">${escapeHtml(t('wave2.apiKeysEmptyTitle'))}</strong>
              <p class="tp-key-empty-desc">${escapeHtml(t('wave2.apiKeysEmptyDesc'))}</p>
              <a href="https://github.com/touched-page/touched-frontend" target="_blank" rel="noopener noreferrer" class="tp-inline-link">${escapeHtml(t('wave2.blogTemplateLink'))}</a>
            </div>`}
          </div>
        </div>`}
      </section>
      ${renderSettingsMcpSection({ origin: vm.publicOrigin || 'https://touched.page', isPersonalNode })}
          </div>
          <div id="settings-protocol" class="tp-settings-anchor" data-settings-section="settings-protocol">
      <section class="tp-settings-group" data-settings-outbound-section>
        <div class="tp-sec-bar">
          <h2 class="tp-sec-title">${t('columnRss')}</h2>
        </div>

        <div class="tp-setting-row">
          <div class="tp-setting-label">RSS</div>
          <div class="tp-setting-control">
            <div class="tp-settings-outbound-links">
              <a href="/@${escapeHtml(study.handle)}/rss.xml" class="pill tp-outbound-pill"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/></svg><code>/@${escapeHtml(study.handle)}/rss.xml</code></a>
              <a href="/studio" class="pill tp-outbound-pill"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg><span>${t('embedCardMaker')}</span></a>
              <a href="https://github.com/touched-page/touched-frontend" target="_blank" rel="noopener noreferrer" class="pill tp-outbound-pill"><span>${escapeHtml(t('vercelTemplate'))}</span><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg></a>
            </div>
          </div>
        </div>
      </section>
      ${renderSettingsProtocolSection(study.handle)}${vm.extraProtocolHtml ?? ''}
          </div>
          <div id="settings-account" class="tp-settings-anchor" data-settings-section="settings-account">
      ${renderSettingsFeedPrefsSection({ nsfwOnly: isPersonalNode, personalizationEnabled: vm.personalizationEnabled !== false, nsfwMode: vm.nsfwMode ?? vm.display.viewer?.nsfwMode ?? 'blur', mutes: vm.mutes ?? { mutedWorks: [], mutedUsers: [] } })}
      <section class="tp-settings-group" id="pwa-install" data-pwa-install-section>
        <div class="tp-sec-bar">
          <h2 class="tp-sec-title">${escapeHtml(t('pwa.installSectionTitle'))}</h2>
        </div>
        <div class="tp-setting-row">
          <div class="tp-setting-label">${escapeHtml(t('pwa.installLabel'))}</div>
          <div class="tp-setting-control">
            <div class="tp-pwa-install-row">
              <button type="button" class="tp-btn-outline" data-pwa-install-btn aria-controls="pwa-install-tip" aria-expanded="false">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                <span>${escapeHtml(t('pwa.installBtn'))}</span>
              </button>
            </div>
            <p class="tp-pwa-install-tip" id="pwa-install-tip" data-pwa-install-tip data-ios-tip="${escapeHtml(t('pwa.installIosTip'))}" data-browser-tip="${escapeHtml(t('pwa.installBrowserTip'))}" hidden></p>
            <p class="tp-meta-status is-ok" data-pwa-install-done hidden>${escapeHtml(t('pwa.installDone'))}</p>
          </div>
        </div>
      </section>

      ${renderSettingsSessionSection(study.handle, display.locale)}
          </div>
        </div>
      </div>
      ${renderEditConfirmDialog()}
    </div>`;
    return renderPageLayout({
      title: t('settingsTitle'),
      activeNav: 'settings',
      customSpaceTabs: [],
      bodyHtml,
      locale: display.locale,
      currentUser: display.viewer,
      tierLabels: display.tierLabels,
      avatars: display.avatars,
    });
  });
}

export function renderLogin(vm: LoginViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { display, message = '', isError = false, demoAccounts = [], activeAuthTab = 'signin', returnTo = '', signupOpen = true } = vm;
    const isSignupTab = signupOpen && activeAuthTab === 'signup';
    const providers = vm.providers ?? DEFAULT_PROVIDERS;
    const showDemo = vm.isDemoEnabled !== undefined ? vm.isDemoEnabled : demoEnabled();
    const hasAnyOAuth = providers.linuxdo || providers.github || providers.google;
    const oauthQs = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : '';
    const returnToInput = returnTo ? `<input type="hidden" name="returnTo" value="${escapeHtml(returnTo)}" />` : '';

    const secondaryProviders: string[] = [];
    if (providers.github) {
      secondaryProviders.push(`<a class="tp-btn-outline tp-oauth-btn" href="/api/auth/oauth/github/start${oauthQs}">${renderProviderIcon('github')}<span>${t('githubLogin')}</span></a>`);
    }
    if (providers.google) {
      secondaryProviders.push(`<a class="tp-btn-outline tp-oauth-btn" href="/api/auth/oauth/google/start${oauthQs}">${renderProviderIcon('google')}<span>${t('googleLogin')}</span></a>`);
    }

    const oauthSectionHtml = hasAnyOAuth
      ? `<div class="tp-oauth-stack">
          ${providers.linuxdo ? `<a class="tp-btn-solid tp-oauth-btn tp-oauth-btn-primary" href="/api/auth/oauth/linuxdo/start${oauthQs}">${renderProviderIcon('linuxdo')}<span>${t('auth.linuxdoLogin')}</span></a>` : ''}
          ${secondaryProviders.length === 2
            ? `<div class="tp-oauth-secondary-grid">${secondaryProviders.join('')}</div>`
            : secondaryProviders.join('')}
        </div>`
      : `<p class="tp-oauth-empty-hint">${t('auth.noProvidersConfigured')}</p>`;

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
    ${sessionBarHtml}
    <section class="tp-settings-group" data-auth-tabs-root>
      ${oauthSectionHtml}
      <div class="tp-auth-divider"><span>${t('auth.orEmail')}</span></div>
      ${signupOpen
        ? `<div class="tp-segmented-control tp-auth-mode-tabs" role="tablist" aria-label="${escapeHtml(t('wave2.loginOrRegister'))}">
        <button type="button" class="tp-seg-btn ${!isSignupTab ? 'is-active' : ''}" role="tab" aria-selected="${!isSignupTab}" data-auth-tab="signin">${escapeHtml(t('wave2.authTabSignIn'))}</button>
        <button type="button" class="tp-seg-btn ${isSignupTab ? 'is-active' : ''}" role="tab" aria-selected="${isSignupTab}" data-auth-tab="signup">${escapeHtml(t('wave2.authTabSignUp'))}</button>
      </div>`
        : `<p class="tp-oauth-empty-hint" data-signup-closed-notice>${escapeHtml(t('selfHost.signupClosed'))}</p>`}
      <form method="POST" action="/auth/signin" class="tp-settings-form" data-auth-panel="signin"${isSignupTab ? ' hidden' : ''}>
        ${returnToInput}
        <label class="tp-field-compact"><span>${t('publicEmail')}</span><input name="email" type="email" required placeholder="reader@gmail.com" class="tp-input" autocomplete="email" /></label>
        <label class="tp-field-compact"><span>${t('password')}</span><input name="password" type="password" minlength="8" required class="tp-input" autocomplete="current-password" /></label>
        <div class="tp-auth-actions">
          <button class="${providers.linuxdo ? 'tp-btn-outline' : 'tp-btn-solid'}" type="submit" data-auth-signin-submit>${t('existingLogin')}</button>
        </div>
      </form>
      ${signupOpen ? `<form method="POST" action="/auth/signup" class="tp-settings-form" data-auth-panel="signup"${isSignupTab ? '' : ' hidden'}>
        ${returnToInput}
        <div class="tp-control-grid-2">
          <label class="tp-field-compact"><span>${t('studyAddress')}</span><input name="handle" required placeholder="@handle" class="tp-input" autocomplete="username" /></label>
          <label class="tp-field-compact"><span>${t('nickname')}</span><input name="displayName" maxlength="${DISPLAY_NAME_MAX}" class="tp-input" autocomplete="nickname" /></label>
        </div>
        <label class="tp-field-compact"><span>${t('publicEmail')}</span><input name="email" type="email" required placeholder="reader@gmail.com" class="tp-input" autocomplete="email" /></label>
        <label class="tp-field-compact"><span>${t('password')}</span><input name="password" type="password" minlength="8" required class="tp-input" autocomplete="new-password" /></label>
        <div class="tp-auth-actions">
          <button class="${providers.linuxdo ? 'tp-btn-outline' : 'tp-btn-solid'}" type="submit" data-auth-signup-submit>${t('registerStudy')}</button>
        </div>
      </form>` : ''}
    </section>
    ${demoSectionHtml}
  </div>`,
    });
  });
}
