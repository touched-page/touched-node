import { escapeHtml } from '@touched/widgets';
import { t } from '../i18n.js';

const NAV_ICON_ATTRS =
  'width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

const PROFILE_ICON = `<svg ${NAV_ICON_ATTRS}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
const KEYS_ICON = `<svg ${NAV_ICON_ATTRS}><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>`;
const PROTOCOL_ICON = `<svg ${NAV_ICON_ATTRS}><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>`;
const ACCOUNT_ICON = `<svg ${NAV_ICON_ATTRS}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`;

export function renderSettingsNav(): string {
  const items = [
    { id: 'settings-profile', label: t('settingsNav.profile'), icon: PROFILE_ICON },
    { id: 'settings-keys', label: t('settingsNav.keys'), icon: KEYS_ICON },
    { id: 'settings-protocol', label: t('settingsNav.protocol'), icon: PROTOCOL_ICON },
    { id: 'settings-account', label: t('settingsNav.account'), icon: ACCOUNT_ICON },
  ];
  return `<nav class="tp-settings-nav" data-settings-nav aria-label="${escapeHtml(t('settingsNav.ariaLabel'))}">
    ${items
      .map(
        (item, index) =>
          `<a href="#${item.id}" class="tp-settings-nav-link${index === 0 ? ' is-active' : ''}" data-settings-nav-link data-settings-target="${item.id}"${index === 0 ? ' aria-current="location"' : ''}>${item.icon}<span>${escapeHtml(item.label)}</span></a>`,
      )
      .join('\n    ')}
  </nav>`;
}
