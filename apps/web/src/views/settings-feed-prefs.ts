import { escapeHtml } from '@touched/widgets';
import type { UserMutesResult } from '../data.js';
import { cleanPersonName, cleanWorkTitle, t } from '../i18n.js';
import { formatEditorialDate } from '../utils/format-editorial.js';
import { normalizeNsfwMode, VALID_NSFW_MODES, type NsfwDisplayMode } from '../utils/nsfw.js';
import { normalizeDefaultWorkVisibility, VALID_DEFAULT_WORK_VISIBILITIES, type DefaultWorkVisibility } from '../utils/work-visibility.js';

export function renderSettingsFeedPrefsSection(opts: {
  personalizationEnabled: boolean;
  nsfwMode?: NsfwDisplayMode;
  defaultWorkVisibility?: DefaultWorkVisibility;
  mutes: UserMutesResult;
  nsfwOnly?: boolean;
}): string {
  const { personalizationEnabled, mutes } = opts;
  const activeNsfwMode = normalizeNsfwMode(opts.nsfwMode);
  const activeDefaultWorkVis = normalizeDefaultWorkVisibility(opts.defaultWorkVisibility);
  const nsfwLabels = { hide: t('nsfw.modeHide'), blur: t('nsfw.modeBlur'), show: t('nsfw.modeShow') };
  const workVisLabels = { public: t('public'), private: t('private') };
  const mutedWorks = mutes.mutedWorks ?? [];
  const mutedUsers = mutes.mutedUsers ?? [];

  const worksListHtml =
    mutedWorks.length > 0
      ? `<div class="tp-muted-list" data-settings-muted-list="work">
          ${mutedWorks
            .map(item => {
              const title = cleanWorkTitle(item.label || item.workPublicId || item.id);
              const href = item.workPublicId ? `/works/${escapeHtml(item.workPublicId)}` : '#';
              return `<div class="tp-muted-row" data-muted-row="${escapeHtml(item.id)}" data-muted-type="work">
                <div class="tp-muted-meta">
                  <a href="${href}" class="tp-muted-name">《${escapeHtml(title)}》</a>
                  <span class="tp-key-date">${escapeHtml(formatEditorialDate(item.createdAt))}</span>
                </div>
                <button type="button" class="tp-btn-outline tp-btn-sm" data-settings-unmute-btn data-mute-id="${escapeHtml(item.id)}" data-mute-type="work">${escapeHtml(t('settings.unmuteBtn'))}</button>
              </div>`;
            })
            .join('')}
        </div>`
      : '';

  const usersListHtml =
    mutedUsers.length > 0
      ? `<div class="tp-muted-list" data-settings-muted-list="user">
          ${mutedUsers
            .map(item => {
              const name = cleanPersonName(item.label || (item.targetHandle ? `@${item.targetHandle}` : item.id));
              const handleHtml = item.targetHandle
                ? `<span class="np-profile-handle">@${escapeHtml(item.targetHandle)}</span>`
                : '';
              const href = item.targetHandle ? `/@${escapeHtml(item.targetHandle)}` : '#';
              return `<div class="tp-muted-row" data-muted-row="${escapeHtml(item.id)}" data-muted-type="user">
                <div class="tp-muted-meta">
                  <a href="${href}" class="tp-muted-name">${escapeHtml(name)}</a>
                  ${handleHtml}
                  <span class="tp-key-date">${escapeHtml(formatEditorialDate(item.createdAt))}</span>
                </div>
                <button type="button" class="tp-btn-outline tp-btn-sm" data-settings-unmute-btn data-mute-id="${escapeHtml(item.id)}" data-mute-type="user">${escapeHtml(t('settings.unmuteBtn'))}</button>
              </div>`;
            })
            .join('')}
        </div>`
      : '';

  return `<section class="tp-settings-group" id="feed-prefs" data-settings-feed-prefs>
    <div class="tp-sec-bar">
      <h2 class="tp-sec-title">${escapeHtml(t('settings.feedPrefsTitle'))}</h2>
    </div>
    ${opts.nsfwOnly ? '' : `<div class="tp-setting-row" data-settings-personalization-row>
      <div class="tp-setting-label">${escapeHtml(t('settings.personalizationLabel'))}</div>
      <div class="tp-setting-control">
        <div class="tp-oauth-consent-bar">
          <button type="button" class="tp-consent-toggle-btn" role="switch" aria-checked="${personalizationEnabled ? 'true' : 'false'}" data-settings-personalization-toggle data-label-on="${escapeHtml(t('settings.personalizationOn'))}" data-label-off="${escapeHtml(t('settings.personalizationOff'))}">
            <span class="tp-consent-switch" aria-hidden="true"></span>
            <span>${escapeHtml(t('settings.personalizationLabel'))}</span>
          </button>
          <span class="tp-meta-status${personalizationEnabled ? ' is-ok' : ''}" data-settings-personalization-status>${escapeHtml(personalizationEnabled ? t('settings.personalizationOn') : t('settings.personalizationOff'))}</span>
        </div>
        <p class="tp-oauth-privacy-footnote">${escapeHtml(t('settings.personalizationDesc'))}</p>
      </div>
    </div>`}
    <div class="tp-setting-row">
      <div class="tp-setting-label">${escapeHtml(t('nsfw.settingsLabel'))}</div>
      <div class="tp-setting-control">
        <div class="tp-nsfw-segmented" role="radiogroup" aria-label="${escapeHtml(t('nsfw.settingsLabel'))}" data-settings-nsfw-group data-current-mode="${escapeHtml(activeNsfwMode)}">
          ${VALID_NSFW_MODES.map(mode => `<button type="button" role="radio" class="tp-nsfw-seg-btn${mode === activeNsfwMode ? ' is-active' : ''}" data-settings-nsfw-mode="${mode}" aria-checked="${mode === activeNsfwMode}">${escapeHtml(nsfwLabels[mode])}</button>`).join('')}
        </div>
        <p class="tp-oauth-privacy-footnote">${escapeHtml(t('nsfw.settingsDesc'))}</p>
      </div>
    </div>
    <div class="tp-setting-row${opts.nsfwOnly ? ' tp-setting-row-last' : ''}" data-settings-default-work-vis-row>
      <div class="tp-setting-label">${escapeHtml(t('settings.defaultWorkVisibilityLabel'))}</div>
      <div class="tp-setting-control">
        <div class="tp-nsfw-segmented is-cols-2" role="radiogroup" aria-label="${escapeHtml(t('settings.defaultWorkVisibilityLabel'))}" data-settings-default-work-vis-group data-current-visibility="${escapeHtml(activeDefaultWorkVis)}" data-saved-public="${escapeHtml(t('settings.defaultWorkVisibilitySavedPublic'))}" data-saved-private="${escapeHtml(t('settings.defaultWorkVisibilitySavedPrivate'))}">
          ${VALID_DEFAULT_WORK_VISIBILITIES.map(vis => `<button type="button" role="radio" class="tp-nsfw-seg-btn${vis === activeDefaultWorkVis ? ' is-active' : ''}" data-settings-default-work-vis="${vis}" aria-checked="${vis === activeDefaultWorkVis}">${escapeHtml(workVisLabels[vis])}</button>`).join('')}
        </div>
        <p class="tp-oauth-privacy-footnote">${escapeHtml(t('settings.defaultWorkVisibilityDesc'))}</p>
      </div>
    </div>
    ${opts.nsfwOnly ? '' : `<div class="tp-setting-row">
      <div class="tp-setting-label">${escapeHtml(t('settings.mutedWorksLabel'))}</div>
      <div class="tp-setting-control">
        ${worksListHtml}
        <span class="tp-meta-text" data-settings-muted-empty="work"${mutedWorks.length > 0 ? ' hidden' : ''}>${escapeHtml(t('settings.mutedWorksEmpty'))}</span>
      </div>
    </div>
    <div class="tp-setting-row tp-setting-row-last">
      <div class="tp-setting-label">${escapeHtml(t('settings.mutedUsersLabel'))}</div>
      <div class="tp-setting-control">
        ${usersListHtml}
        <span class="tp-meta-text" data-settings-muted-empty="user"${mutedUsers.length > 0 ? ' hidden' : ''}>${escapeHtml(t('settings.mutedUsersEmpty'))}</span>
        <p class="tp-oauth-privacy-footnote">${escapeHtml(t('settings.mutesPrivacyNote'))}</p>
      </div>
    </div>`}
  </section>`;
}
