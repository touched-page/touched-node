import { escapeHtml } from '@touched/widgets';
import { t } from '../i18n.js';
import { resolveConfiguredContactEmail, resolveConfiguredFeedbackUrl } from '../utils/feedback-links.js';

const ARROW_UP_RIGHT_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>';

const ISSUE_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';

const MAIL_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>';

export function renderSettingsFeedbackSection(): string {
  const feedbackUrl = resolveConfiguredFeedbackUrl();
  const contactEmail = resolveConfiguredContactEmail();
  return `<section class="tp-settings-group tp-settings-feedback-group" id="settings-feedback" data-settings-feedback-section>
    <div class="tp-sec-bar">
      <h2 class="tp-sec-title">${escapeHtml(t('guardrails.settingsFeedbackTitle'))}</h2>
    </div>
    <div class="tp-setting-row">
      <div class="tp-setting-label">${escapeHtml(t('guardrails.settingsIssuesLabel'))}</div>
      <div class="tp-setting-control">
        <div class="tp-settings-feedback-row">
          <span class="tp-meta-text">${escapeHtml(t('guardrails.settingsIssuesDesc'))}</span>
          <a href="${escapeHtml(feedbackUrl)}" target="_blank" rel="noopener noreferrer" class="tp-btn-outline tp-btn-sm tp-settings-feedback-btn" data-settings-feedback-issues>${ISSUE_ICON_SVG}<span>${escapeHtml(t('guardrails.settingsIssuesCta'))}</span>${ARROW_UP_RIGHT_SVG}</a>
        </div>
      </div>
    </div>
    <div class="tp-setting-row tp-setting-row-last">
      <div class="tp-setting-label">${escapeHtml(t('guardrails.settingsEmailLabel'))}</div>
      <div class="tp-setting-control">
        <div class="tp-settings-feedback-row">
          <span class="tp-meta-text">${escapeHtml(t('guardrails.settingsEmailDesc'))}</span>
          <a href="mailto:${escapeHtml(contactEmail)}" class="tp-btn-outline tp-btn-sm tp-settings-feedback-btn tp-settings-feedback-email" data-settings-feedback-email>${MAIL_ICON_SVG}<span>${escapeHtml(contactEmail)}</span></a>
        </div>
      </div>
    </div>
  </section>`;
}
