import { escapeHtml } from '@touched/widgets';
import { getPublishUnlockThresholds } from '@touched/shared';
import type { DemoUserStudy, UserMutesResult } from '../data.js';
import { renderSettingsFeedPrefsSection } from './settings-feed-prefs.js';
import type { NsfwDisplayMode } from '../utils/nsfw.js';
import { cleanPersonName, getRatingSemanticLabel, renderUserAvatarHtml, resolveUserAvatarUrl, t, withDisplayContext } from '../i18n.js';
import { renderPageLayout, type CustomSpaceTabItem, type RenderDisplayContext } from '../layout.js';
import { currentPersonalNodeState } from '../utils/auth-path.js';
import { resolveSettingsReturnContext } from '../utils/return-context.js';
import { renderSettingsSessionSection } from './settings-session.js';
import { renderSettingsFeedbackSection } from './settings-feedback.js';
import { renderSettingsDeleteAccountDialog, renderSettingsDeleteAccountSection } from './settings-delete-account.js';
export { demoEnabled, renderLogin, type LoginViewModel } from './login.view.js';
import type { OAuthProviderAvailability, WebUserProfile } from '../persistence.js';
import { renderEditConfirmDialog } from './work-edit.view.js';
import { formatEditorialDate } from '../utils/format-editorial.js';
import { isSyntheticOAuthEmail } from '../auth-utils.js';
import { API_KEY_NAME_MAX, BIO_MAX, DISPLAY_NAME_MAX, URL_MAX } from '../utils/limits.js';
import { renderSettingsProtocolSection } from './settings-protocol.js';
import { renderSettingsMcpSection } from './settings-mcp.js';
import { renderSettingsCatalogByokSection } from './settings-catalog-byok.js';
import { computeAvatarMonogramMeta, renderSettingsAvatarQuickPick, renderSettingsProfileExternalLinkRows } from './settings-profile-links.js';
import { renderSettingsAdminInvitesSection, renderSettingsInviteRedeemSection } from './settings-invites.js';
import type { AdminInviteCodeItem } from '../utils/invite-codes.js';
import {
  providerLabel,
  renderProviderIcon,
  renderSettingsAccountModals,
  renderSettingsConnectedAccounts,
  renderSettingsHandleRow,
} from './settings-account-modals.js';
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

export const DEFAULT_PROVIDERS_STUB = { linuxdo: false, github: false, google: false } as const;
const DEFAULT_PROVIDERS: OAuthProviderAvailability = DEFAULT_PROVIDERS_STUB;

export interface SettingsViewModel {
  display: RenderDisplayContext;
  study: DemoUserStudy;
  profile: WebUserProfile;
  canPublishPublicly: boolean;
  isAdmin?: boolean;
  adminInvites?: AdminInviteCodeItem[];
  inviteCode?: string;
  personalizationEnabled?: boolean;
  nsfwMode?: NsfwDisplayMode;
  defaultWorkVisibility?: 'public' | 'private';
  catalogByokSyncEnabled?: boolean;
  mutes?: UserMutesResult;
  providers?: OAuthProviderAvailability;
  message?: string;
  isError?: boolean;
  rawKey?: string;
  publicOrigin?: string;
  extraProtocolHtml?: string;
  initialSection?: SettingsSectionId | '';
  mobileSavedNotice?: boolean;
  from?: string;
  referer?: string;
  requestOrigin?: string;
}

export function renderSettings(vm: SettingsViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { display, study, profile, canPublishPublicly: eligible, message = '', isError = false, rawKey = '' } = vm;
    const providers = vm.providers ?? DEFAULT_PROVIDERS;
    const { checkinDays, apiKeys } = profile;
    const checkinCount = Math.max(checkinDays.length, profile.checkinDaysCount ?? 0);

    const thresholds = getPublishUnlockThresholds();
    const accounts = profile.oauthAccounts ?? [];
    const linuxdoAcc = accounts.find(a => a.provider === 'linuxdo');
    const githubAcc = accounts.find(a => a.provider === 'github');
    const specificUnlockSource = linuxdoAcc?.highWeight
      ? t('settings.linuxdoVerified', { level: linuxdoAcc.trustLevel ?? thresholds.linuxdoMinTrustLevel })
      : githubAcc?.highWeight || (profile.hasHighWeightOAuth && !linuxdoAcc?.highWeight)
        ? t('githubVerified')
        : profile.invitedUnlock
          ? t('invite.unlockedSource')
          : checkinCount >= thresholds.activeDaysRequired
            ? t('settings.activeDaysUnlocked', { days: thresholds.activeDaysRequired })
            : '';
    const statusSourceLabel = linuxdoAcc?.highWeight
      ? t('settings.linuxdoVerified', { level: linuxdoAcc.trustLevel ?? thresholds.linuxdoMinTrustLevel })
      : githubAcc?.highWeight || (profile.hasHighWeightOAuth && !linuxdoAcc?.highWeight)
        ? t('githubVerified')
        : profile.invitedUnlock
          ? t('invite.unlockedSource')
          : checkinCount >= thresholds.activeDaysRequired
            ? t('settings.activeDaysUnlocked', { days: thresholds.activeDaysRequired })
            : linuxdoAcc
              ? `Linux.DO TL${linuxdoAcc.trustLevel ?? 0}`
              : '';
    const linkedProviders = new Set(accounts.map(a => a.provider));
    const unlinkedProviders = (['linuxdo', 'github', 'google'] as const).filter(p => providers[p] && !linkedProviders.has(p));
    const eligibilityNote = eligible && specificUnlockSource
      ? t('settings.eligibilityUnlockedVia', { source: specificUnlockSource })
      : eligible
        ? t('publishingUnlocked')
        : t('settings.eligibilityHint', { tl: thresholds.linuxdoMinTrustLevel, days: thresholds.activeDaysRequired });

    const { accountsHtml, oauthVisibilityForms } = renderSettingsConnectedAccounts({
      accounts,
      hasPasswordCredential: Boolean(profile.hasPasswordCredential),
      eligible,
      checkinCount,
      domainVerified: Boolean(study.domainVerified),
      invitedUnlock: Boolean(profile.invitedUnlock),
    });

    const connectRowHtml = unlinkedProviders.length
      ? `<div class="tp-oauth-connect-row">${unlinkedProviders.map(p =>
          `<a class="tp-btn-outline tp-btn-sm" href="/api/auth/oauth/${p}/start?intent=link">${renderProviderIcon(p)}<span>${t('settings.connectProvider', { provider: providerLabel(p) })}</span></a>`,
        ).join('')}</div>`
      : '';

    const pnState = currentPersonalNodeState();
    const isPersonalNode = Boolean(pnState);
    const resolvedInitialSection: SettingsSectionId | '' = vm.initialSection || (rawKey ? 'settings-keys' : '');
    const returnCtx = resolveSettingsReturnContext({
      from: vm.from,
      referer: vm.referer,
      requestOrigin: vm.requestOrigin,
      viewerHandle: study.handle,
      isPersonalNode,
    });
    const fromHiddenInput = `<input type="hidden" name="from" value="${escapeHtml(returnCtx.kind)}" />`;
    const customSpaceTabs: CustomSpaceTabItem[] = [
      {
        id: 'return',
        label: returnCtx.label,
        href: returnCtx.href,
        active: false,
        attrs: `data-pill-return-link="settings" data-return-kind="${escapeHtml(returnCtx.kind)}"`,
      },
      {
        id: 'settings',
        label: t('settings'),
        active: true,
        attrs: 'aria-current="page" data-settings-pill-current',
      },
    ];
    const currentAvatarUrl = (study.avatarUrl || resolveUserAvatarUrl(study.handle) || '').trim();
    const avatarMeta = computeAvatarMonogramMeta(study.displayName, study.handle);
    const avatarQuickPickHtml = renderSettingsAvatarQuickPick({
      accounts: isPersonalNode ? [] : accounts,
      currentAvatarUrl,
      displayName: study.displayName,
      handle: study.handle,
    });
    const bodyHtml = `
    <div class="tp-settings-shell" data-settings-shell data-mobile-view="${resolvedInitialSection ? 'section' : 'home'}"${resolvedInitialSection ? ` data-mobile-section="${resolvedInitialSection}"` : ''}>
      <h1 class="sr-only">${t('settings')}</h1>
      ${renderSettingsMobileSubbar(resolvedInitialSection)}
      ${message ? `<p role="${isError ? 'alert' : 'status'}" class="tp-settings-toast${isError ? ' is-error' : ''}" data-settings-toast${vm.mobileSavedNotice ? ' data-settings-saved-query' : ''}>${escapeHtml(message)}</p>` : ''}
      ${renderSettingsMobileOverview({ handle: study.handle, displayName: study.displayName, avatarUrl: study.avatarUrl, checkinCount, eligible, isPersonalNode, cloudLinked: pnState?.cloudLinked })}
      <div class="tp-settings-layout">
        ${renderSettingsNav()}
        <div class="tp-settings-content">
          <div id="settings-profile" class="tp-settings-anchor" data-settings-section="settings-profile">
      <form id="tp-settings-profile-form" method="POST" action="/settings/profile" class="tp-settings-group" data-settings-profile-form>
        ${fromHiddenInput}
        <div class="tp-sec-bar">
          <div><h2 class="tp-sec-title">${t('profile')}</h2></div>
          <button type="submit" class="tp-btn-solid">${t('saveProfile')}</button>
        </div>

        <div class="tp-setting-row" data-settings-account-status-row>
          <div class="tp-setting-label">${t('settings.accountStatus')}</div>
          <div class="tp-setting-control">
            <div class="tp-identity-inline">
              <span class="tp-identity-person">
                <span class="tp-settings-avatar-preview" data-settings-avatar-preview data-avatar-monogram="${escapeHtml(avatarMeta.monogram)}" data-avatar-hue="${avatarMeta.hue}">${renderUserAvatarHtml({ handle: study.handle, name: study.displayName, avatarUrl: study.avatarUrl })}</span>
                <strong>${escapeHtml(study.displayName.replace(/\s*\([^)]*\)\s*$/, ''))}</strong>
                <span class="np-profile-handle">@${escapeHtml(study.handle)}</span>
              </span>
              <span class="tp-identity-meta-group">
                <span class="tp-meta-text">${t('checkinTotal', { count: checkinCount })}<span class="sr-only"> 累计签到 ${checkinCount} 天</span></span>
                ${statusSourceLabel ? `<span class="tp-meta-text">${escapeHtml(statusSourceLabel)}</span>` : ''}
                <span class="tp-meta-status ${eligible ? 'is-ok' : ''}" data-settings-publish-status>${eligible ? t('publishingUnlocked') : t('publishingLocked')}</span>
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
                  <p class="tp-eligibility-note">${escapeHtml(eligibilityNote)} (${checkinCount}/${thresholds.activeDaysRequired})</p>
                </details>`}
          </div>
        </div>`}

        <div class="tp-setting-row">
          <div class="tp-setting-label">${t('settings.basicInfo')}</div>
          <div class="tp-setting-control">
            ${isPersonalNode ? '' : renderSettingsHandleRow({ handle: study.handle, handleChangedAt: profile.handleChangedAt })}
            <div class="tp-control-grid-2">
              <label class="tp-field-compact"><span>${t('nickname')}</span><input name="displayName" type="text" maxlength="${DISPLAY_NAME_MAX}" value="${escapeHtml(cleanPersonName(study.displayName))}" class="tp-input" /></label>
              ${isPersonalNode ? '' : `<label class="tp-field-compact"><span>${t('email')}</span><input name="email" type="email" value="${escapeHtml(isSyntheticOAuthEmail(profile.email) ? '' : profile.email)}" placeholder="${escapeHtml(t('settings.emailPlaceholder'))}" class="tp-input" /></label>`}
            </div>
            <label class="tp-field-compact" style="margin-top:0.65rem;"><span>${t('settings.avatarUrl')}</span><input name="avatarUrl" type="url" maxlength="${URL_MAX}" value="${escapeHtml(currentAvatarUrl)}" class="tp-input" placeholder="https://..." data-settings-avatar-input /></label>
            ${avatarQuickPickHtml}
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
              ${fromHiddenInput}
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
                <form method="POST" action="/settings/api-keys/revoke" style="margin:0;">${fromHiddenInput}<input type="hidden" name="id" value="${escapeHtml(key.id)}" /><button type="submit" class="tp-btn-outline tp-btn-danger tp-btn-sm" data-revoke-key-btn>${t('revoke')}</button></form>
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
      ${renderSettingsCatalogByokSection({ signedIn: Boolean(vm.display.viewer), syncEnabled: Boolean(vm.catalogByokSyncEnabled ?? vm.display.viewer?.catalogByokSyncEnabled) })}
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
      ${!isPersonalNode && !eligible ? renderSettingsInviteRedeemSection(vm.inviteCode || '') : ''}
      ${renderSettingsFeedPrefsSection({ nsfwOnly: isPersonalNode, personalizationEnabled: vm.personalizationEnabled !== false, nsfwMode: vm.nsfwMode ?? vm.display.viewer?.nsfwMode ?? 'blur', defaultWorkVisibility: vm.defaultWorkVisibility ?? vm.display.viewer?.defaultWorkVisibility ?? 'public', mutes: vm.mutes ?? { mutedWorks: [], mutedUsers: [] } })}
      ${isPersonalNode ? '' : `<section class="tp-settings-group" id="app-notifications" data-settings-app-notif-section hidden>
        <div class="tp-sec-bar">
          <h2 class="tp-sec-title">${escapeHtml(t('pwa.installSectionTitle'))}</h2>
        </div>
        <div class="tp-setting-row tp-setting-row-last" data-settings-app-notif-row>
          <div class="tp-setting-label">${escapeHtml(t('notif.appNativeLabel'))}</div>
          <div class="tp-setting-control">
            <div class="tp-oauth-consent-bar">
              <button type="button" class="tp-consent-toggle-btn" role="switch" aria-checked="false" data-settings-app-notif-toggle data-label-on="${escapeHtml(t('notif.appNativeOn'))}" data-label-off="${escapeHtml(t('notif.appNativeOff'))}">
                <span class="tp-consent-switch" aria-hidden="true"></span>
                <span>${escapeHtml(t('notif.appNativeLabel'))}</span>
              </button>
              <span class="tp-meta-status" data-settings-app-notif-status>${escapeHtml(t('notif.appNativeOff'))}</span>
            </div>
            <p class="tp-oauth-privacy-footnote">${escapeHtml(t('notif.appNativeDesc'))}</p>
          </div>
        </div>
        <div class="tp-setting-row tp-setting-row-last" data-settings-app-tray-row hidden>
          <div class="tp-setting-label">${escapeHtml(t('notif.appTrayLabel'))}</div>
          <div class="tp-setting-control">
            <div class="tp-oauth-consent-bar">
              <button type="button" class="tp-consent-toggle-btn" role="switch" aria-checked="true" data-settings-app-tray-toggle data-label-on="${escapeHtml(t('notif.appNativeOn'))}" data-label-off="${escapeHtml(t('notif.appNativeOff'))}">
                <span class="tp-consent-switch" aria-hidden="true"></span>
                <span>${escapeHtml(t('notif.appTrayLabel'))}</span>
              </button>
              <span class="tp-meta-status is-ok" data-settings-app-tray-status>${escapeHtml(t('notif.appNativeOn'))}</span>
            </div>
            <p class="tp-oauth-privacy-footnote">${escapeHtml(t('notif.appTrayDesc'))}</p>
          </div>
        </div>
      </section>`}
      <section class="tp-settings-group" id="local-fetch-bridge" data-settings-local-fetch-section hidden>
        <div class="tp-sec-bar">
          <h2 class="tp-sec-title">${escapeHtml(t('catalog.localFetchSectionTitle'))}</h2>
        </div>
        <div class="tp-setting-row tp-setting-row-last" data-settings-local-fetch-row>
          <div class="tp-setting-label">${escapeHtml(t('catalog.localFetchLabel'))}</div>
          <div class="tp-setting-control">
            <div class="tp-nsfw-segmented is-cols-2 tp-local-fetch-segmented" role="radiogroup" aria-label="${escapeHtml(t('catalog.localFetchLabel'))}" data-settings-local-fetch-group data-current-mode="auto" data-saved-auto="${escapeHtml(t('catalog.localFetchSavedAuto'))}" data-saved-only="${escapeHtml(t('catalog.localFetchSavedOnly'))}">
              <button type="button" role="radio" class="tp-nsfw-seg-btn is-active" data-settings-local-fetch-mode="auto" aria-checked="true">${escapeHtml(t('catalog.localFetchAuto'))}</button>
              <button type="button" role="radio" class="tp-nsfw-seg-btn" data-settings-local-fetch-mode="local_only" aria-checked="false">${escapeHtml(t('catalog.localFetchOnly'))}</button>
            </div>
            <p class="tp-oauth-privacy-footnote">${escapeHtml(t('catalog.localFetchDesc'))}</p>
          </div>
        </div>
      </section>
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
      ${!isPersonalNode && vm.isAdmin ? renderSettingsAdminInvitesSection({ invites: vm.adminInvites ?? [], origin: vm.publicOrigin || 'https://touched.page' }) : ''}

      ${renderSettingsSessionSection(study.handle, display.locale)}
      ${isPersonalNode ? '' : renderSettingsFeedbackSection()}
      ${isPersonalNode ? '' : renderSettingsDeleteAccountSection(study.handle)}
          </div>
        </div>
      </div>
      ${renderEditConfirmDialog()}
      ${isPersonalNode ? '' : renderSettingsAccountModals({ handle: study.handle }) + renderSettingsDeleteAccountDialog(study.handle)}
    </div>`;
    return renderPageLayout({
      title: t('settingsTitle'),
      activeNav: 'settings',
      customSpaceTabs,
      customSpaceTabsLabel: t('settings'),
      bodyHtml,
      locale: display.locale,
      currentUser: display.viewer,
      tierLabels: display.tierLabels,
      avatars: display.avatars,
    });
  });
}
