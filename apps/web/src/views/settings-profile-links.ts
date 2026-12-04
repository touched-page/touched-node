import { escapeHtml } from '@touched/widgets';
import { resolvePrivateOAuthAvatarUrl } from '../auth-utils.js';
import type { DemoUserStudy } from '../data.js';
import { cleanPersonName, getAuthorMonogram, t } from '../i18n.js';
import type { LinkedOAuthAccount } from '../persistence.js';
import { URL_MAX } from '../utils/limits.js';
import { providerLabel, renderProviderIcon } from './settings-account-modals.js';

export function computeAvatarMonogramMeta(name: string, handle: string): { monogram: string; hue: number } {
  const cleanName = cleanPersonName(name || handle || 'T');
  const monogram = getAuthorMonogram(cleanName);
  const hue = Array.from(cleanName).reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 5;
  return { monogram, hue };
}

export function renderSettingsAvatarQuickPick(opts: {
  accounts: readonly LinkedOAuthAccount[];
  currentAvatarUrl: string;
  displayName: string;
  handle: string;
}): string {
  const currentUrl = opts.currentAvatarUrl.trim();
  const seenUrls = new Set<string>();
  const oauthSources: Array<{ provider: string; avatarUrl: string }> = [];
  for (const acc of opts.accounts) {
    const url = resolvePrivateOAuthAvatarUrl(acc);
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);
    oauthSources.push({ provider: acc.provider, avatarUrl: url });
  }
  if (oauthSources.length === 0 && !currentUrl) return '';

  const { monogram, hue } = computeAvatarMonogramMeta(opts.displayName, opts.handle);
  const sourceChips = oauthSources
    .map(src => {
      const label = providerLabel(src.provider);
      const isSelected = currentUrl === src.avatarUrl;
      const ariaTitle = t('settings.avatarUseProvider', { provider: label });
      return `<button type="button" class="tp-avatar-pick-chip${isSelected ? ' is-selected' : ''}" data-avatar-pick-url="${escapeHtml(src.avatarUrl)}" data-avatar-pick-provider="${escapeHtml(src.provider)}" aria-pressed="${isSelected ? 'true' : 'false'}" title="${escapeHtml(ariaTitle)}"><span class="tp-avatar-pick-thumb" aria-hidden="true"><img src="${escapeHtml(src.avatarUrl)}" alt="" referrerpolicy="no-referrer" loading="lazy" /></span><span class="tp-avatar-pick-icon" aria-hidden="true">${renderProviderIcon(src.provider, 13)}</span><span class="tp-avatar-pick-label">${escapeHtml(label)}</span></button>`;
    })
    .join('');

  const isDefault = !currentUrl;
  const resetChip = `<button type="button" class="tp-avatar-pick-chip tp-avatar-pick-reset${isDefault ? ' is-selected' : ''}" data-avatar-pick-reset aria-pressed="${isDefault ? 'true' : 'false'}"><span class="tp-avatar-pick-monogram" data-avatar-hue="${hue}" aria-hidden="true">${escapeHtml(monogram)}</span><span class="tp-avatar-pick-label">${escapeHtml(t('settings.avatarDefaultMonogram'))}</span></button>`;

  return `<div class="tp-avatar-picker" role="group" aria-label="${escapeHtml(t('settings.avatarQuickPickAria'))}" data-settings-avatar-picker>${sourceChips}${resetChip}</div>`;
}

export function renderSettingsProfileExternalLinkRows(study: DemoUserStudy): string {
  const pubLbl = escapeHtml(t('settings.visibilityPublic'));
  const privLbl = escapeHtml(t('settings.visibilityPrivate'));
  const blogPub = Boolean(study.blogUrlPublic);
  const nodePub = Boolean(study.nodeUrlPublic);

  return `
        <div class="tp-setting-row">
          <div class="tp-setting-label">${t('profileBlog')}</div>
          <div class="tp-setting-control">
            <input name="blogUrl" type="url" maxlength="${URL_MAX}" value="${escapeHtml(study.blogUrl)}" placeholder="https://..." class="tp-input" aria-label="${t('profileBlog')}" />
            <label class="tp-consent-check" data-blog-public-toggle>
              <input type="hidden" name="blogUrlPublicPresent" value="1" />
              <input type="checkbox" name="blogUrlPublic" value="1" ${blogPub ? 'checked' : ''} data-label-public="${pubLbl}" data-label-private="${privLbl}" />
              <span class="tp-consent-switch" aria-hidden="true"></span>
              <span class="tp-consent-copy">${escapeHtml(t('settings.blogUrlPublicToggle'))}</span>
              <span class="tp-meta-status${blogPub ? ' is-ok' : ''}" data-blog-public-status>${blogPub ? pubLbl : privLbl}</span>
            </label>
          </div>
        </div>

        <div class="tp-setting-row" data-settings-node-url-row>
          <div class="tp-setting-label">${escapeHtml(t('settings.nodeUrlLabel'))}</div>
          <div class="tp-setting-control">
            <input name="nodeUrl" type="url" maxlength="${URL_MAX}" value="${escapeHtml(study.nodeUrl || '')}" placeholder="https://your-node.example/touched.json" class="tp-input" aria-label="${escapeHtml(t('settings.nodeUrlLabel'))}" autocomplete="off" spellcheck="false" />
            <label class="tp-consent-check" data-node-public-toggle>
              <input type="hidden" name="nodeUrlPublicPresent" value="1" />
              <input type="checkbox" name="nodeUrlPublic" value="1" ${nodePub ? 'checked' : ''} data-label-public="${pubLbl}" data-label-private="${privLbl}" />
              <span class="tp-consent-switch" aria-hidden="true"></span>
              <span class="tp-consent-copy">${escapeHtml(t('settings.nodeUrlPublicToggle'))}</span>
              <span class="tp-meta-status${nodePub ? ' is-ok' : ''}" data-node-public-status>${nodePub ? pubLbl : privLbl}</span>
            </label>
          </div>
        </div>`;
}
