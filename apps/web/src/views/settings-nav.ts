import { escapeHtml } from '@touched/widgets';
import { getPublishUnlockThresholds } from '@touched/shared';
import { cleanPersonName, getAuthorMonogram, renderUserAvatarHtml, t } from '../i18n.js';
import { resolveConfiguredContactEmail, resolveConfiguredFeedbackUrl } from '../utils/feedback-links.js';

export const SETTINGS_SECTION_IDS = [
  'settings-profile',
  'settings-keys',
  'settings-protocol',
  'settings-account',
] as const;

export type SettingsSectionId = (typeof SETTINGS_SECTION_IDS)[number];

const NAV_ICON_ATTRS =
  'width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

const CHEVRON_RIGHT_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';

const CHEVRON_LEFT_ICON =
  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';

const PROFILE_ICON = `<svg ${NAV_ICON_ATTRS}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
const KEYS_ICON = `<svg ${NAV_ICON_ATTRS}><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>`;
const PROTOCOL_ICON = `<svg ${NAV_ICON_ATTRS}><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>`;
const ACCOUNT_ICON = `<svg ${NAV_ICON_ATTRS}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`;
const DOCS_ICON = `<svg ${NAV_ICON_ATTRS}><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`;
const GUIDELINES_ICON = `<svg ${NAV_ICON_ATTRS}><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
const ISSUE_ICON = `<svg ${NAV_ICON_ATTRS}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
const MAIL_ICON = `<svg ${NAV_ICON_ATTRS}><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;
const EXTERNAL_CHEVRON_ICON =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>';

function getSettingsSectionItems(isPersonalNode = false): Array<{
  id: SettingsSectionId;
  label: string;
  subtitle: string;
  icon: string;
}> {
  return [
    {
      id: 'settings-profile',
      label: t('settingsNav.profile'),
      subtitle: t(isPersonalNode ? 'settingsNav.profileSubNode' : 'settingsNav.profileSub'),
      icon: PROFILE_ICON,
    },
    {
      id: 'settings-keys',
      label: t('settingsNav.keys'),
      subtitle: t(isPersonalNode ? 'settingsNav.keysSubNode' : 'settingsNav.keysSub'),
      icon: KEYS_ICON,
    },
    {
      id: 'settings-protocol',
      label: t('settingsNav.protocol'),
      subtitle: t(isPersonalNode ? 'settingsNav.protocolSubNode' : 'settingsNav.protocolSub'),
      icon: PROTOCOL_ICON,
    },
    {
      id: 'settings-account',
      label: t('settingsNav.account'),
      subtitle: t(isPersonalNode ? 'settingsNav.accountSubNode' : 'settingsNav.accountSub'),
      icon: ACCOUNT_ICON,
    },
  ];
}

export function renderSettingsNav(): string {
  const items = getSettingsSectionItems();
  return `<nav class="tp-settings-nav" data-settings-nav aria-label="${escapeHtml(t('settingsNav.ariaLabel'))}">
    ${items
      .map(
        (item, index) =>
          `<a href="#${item.id}" class="tp-settings-nav-link${index === 0 ? ' is-active' : ''}" data-settings-nav-link data-settings-target="${item.id}"${index === 0 ? ' aria-current="location"' : ''}>${item.icon}<span>${escapeHtml(item.label)}</span></a>`,
      )
      .join('\n    ')}
  </nav>`;
}

export function renderSettingsMobileSubbar(activeSection: SettingsSectionId | '' = ''): string {
  const items = getSettingsSectionItems();
  const activeItem = items.find((item) => item.id === activeSection) ?? items[0];
  const isProfile = activeSection === 'settings-profile';
  return `<div class="tp-settings-mob-subbar" data-settings-mob-subbar>
    <button type="button" class="tp-settings-mob-back" data-settings-mob-back aria-label="${escapeHtml(t('settingsNav.backAria'))}">${CHEVRON_LEFT_ICON}<span>${escapeHtml(t('settings'))}</span></button>
    <h1 class="tp-settings-mob-title" data-settings-mob-title tabindex="-1">${escapeHtml(activeItem.label)}</h1>
    <button type="submit" form="tp-settings-profile-form" class="tp-btn-solid tp-btn-sm tp-settings-mob-save" data-settings-mob-save${isProfile ? '' : ' hidden'}><span class="pn-save-dirty-dot" data-settings-mob-dirty-dot aria-hidden="true" hidden></span><span>${escapeHtml(t('saveProfile'))}</span></button>
  </div>`;
}

export function renderSettingsMobileOverview(opts: {
  handle: string;
  displayName: string;
  avatarUrl?: string;
  checkinCount: number;
  eligible: boolean;
  isPersonalNode: boolean;
  cloudLinked?: boolean;
}): string {
  const { handle, displayName, avatarUrl, checkinCount, eligible, isPersonalNode, cloudLinked } = opts;
  const cleanName = cleanPersonName(displayName);
  const monogram = getAuthorMonogram(cleanName || handle || 'T');
  const hue = Array.from(cleanName || handle || 'T').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 5;
  const items = getSettingsSectionItems(isPersonalNode);
  const statusText = isPersonalNode
    ? (cloudLinked ? t('settingsNav.personalNodeCloudLinked') : t('settingsNav.personalNodeBadge'))
    : (eligible ? t('settingsNav.unlockedShort') : t('settingsNav.lockedShort', { count: checkinCount, required: getPublishUnlockThresholds().activeDaysRequired }));
  const statusOk = isPersonalNode ? Boolean(cloudLinked) : eligible;

  return `<div class="tp-settings-mob-home" data-settings-mob-home>
    <div class="tp-settings-mob-account-card" data-settings-mob-account>
      <span class="tp-settings-avatar-preview" data-settings-avatar-preview data-avatar-monogram="${escapeHtml(monogram)}" data-avatar-hue="${hue}">${renderUserAvatarHtml({ handle, name: cleanName, avatarUrl, className: 'author-avatar tp-settings-mob-avatar' })}</span>
      <div class="tp-settings-mob-account-info">
        <div class="tp-settings-mob-account-name-row">
          <strong class="tp-settings-mob-account-name">${escapeHtml(cleanName)}</strong>
          <span class="np-profile-handle">@${escapeHtml(handle)}</span>
        </div>
        <div class="tp-settings-mob-account-meta">
          <span class="tp-meta-text">${escapeHtml(t('checkinTotal', { count: checkinCount }))}</span>
          <span class="tp-meta-status${statusOk ? ' is-ok' : ''}" data-settings-mob-status>${escapeHtml(statusText)}</span>
        </div>
      </div>
    </div>
    <nav class="tp-settings-mob-menu" data-settings-mob-menu aria-label="${escapeHtml(t('settingsNav.ariaLabel'))}">
      ${items
        .map(
          (item) => `<a href="#${item.id}" class="tp-settings-mob-row" data-settings-mob-row="${item.id}" data-settings-mob-label="${escapeHtml(item.label)}">
        <span class="tp-settings-mob-row-icon" aria-hidden="true">${item.icon}</span>
        <span class="tp-settings-mob-row-copy">
          <span class="tp-settings-mob-row-title">${escapeHtml(item.label)}</span>
          <span class="tp-settings-mob-row-sub">${escapeHtml(item.subtitle)}</span>
        </span>
        <span class="tp-settings-mob-row-chevron" aria-hidden="true">${CHEVRON_RIGHT_ICON}</span>
      </a>`,
        )
        .join('\n      ')}
    </nav>
    ${isPersonalNode ? '' : (() => {
      const feedbackUrl = resolveConfiguredFeedbackUrl();
      const contactEmail = resolveConfiguredContactEmail();
      return `<div class="tp-settings-mob-about-group" data-settings-mob-about>
      <div class="tp-settings-mob-group-label">${escapeHtml(t('settingsNav.aboutTitle'))}</div>
      <nav class="tp-settings-mob-menu tp-settings-mob-about-menu" aria-label="${escapeHtml(t('settingsNav.aboutTitle'))}">
        <a href="/docs" target="_blank" rel="noopener noreferrer" class="tp-settings-mob-row tp-settings-mob-about-row" data-settings-mob-docs>
          <span class="tp-settings-mob-row-icon" aria-hidden="true">${DOCS_ICON}</span>
          <span class="tp-settings-mob-row-copy"><span class="tp-settings-mob-row-title">${escapeHtml(t('guardrails.docsLink'))}</span></span>
          <span class="tp-settings-mob-row-chevron" aria-hidden="true">${EXTERNAL_CHEVRON_ICON}</span>
        </a>
        <a href="/guidelines" class="tp-settings-mob-row tp-settings-mob-about-row" data-settings-mob-guidelines>
          <span class="tp-settings-mob-row-icon" aria-hidden="true">${GUIDELINES_ICON}</span>
          <span class="tp-settings-mob-row-copy"><span class="tp-settings-mob-row-title">${escapeHtml(t('guardrails.footerLink'))}</span></span>
          <span class="tp-settings-mob-row-chevron" aria-hidden="true">${CHEVRON_RIGHT_ICON}</span>
        </a>
        <a href="${escapeHtml(feedbackUrl)}" target="_blank" rel="noopener noreferrer" class="tp-settings-mob-row tp-settings-mob-about-row" data-settings-mob-feedback-issues>
          <span class="tp-settings-mob-row-icon" aria-hidden="true">${ISSUE_ICON}</span>
          <span class="tp-settings-mob-row-copy">
            <span class="tp-settings-mob-row-title">${escapeHtml(t('guardrails.settingsIssuesLabel'))}</span>
            <span class="tp-settings-mob-row-sub">${escapeHtml(t('guardrails.settingsIssuesCta'))}</span>
          </span>
          <span class="tp-settings-mob-row-chevron" aria-hidden="true">${EXTERNAL_CHEVRON_ICON}</span>
        </a>
        <a href="mailto:${escapeHtml(contactEmail)}" class="tp-settings-mob-row tp-settings-mob-about-row" data-settings-mob-feedback-email>
          <span class="tp-settings-mob-row-icon" aria-hidden="true">${MAIL_ICON}</span>
          <span class="tp-settings-mob-row-copy">
            <span class="tp-settings-mob-row-title">${escapeHtml(t('guardrails.settingsEmailLabel'))}</span>
            <span class="tp-settings-mob-row-sub">${escapeHtml(contactEmail)}</span>
          </span>
          <span class="tp-settings-mob-row-chevron" aria-hidden="true">${EXTERNAL_CHEVRON_ICON}</span>
        </a>
      </nav>
    </div>`;
    })()}
  </div>`;
}
