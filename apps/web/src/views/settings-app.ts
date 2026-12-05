import { escapeHtml } from '@touched/widgets';
import { t } from '../i18n.js';

export function renderSettingsAppSection(): string {
  return `<section class="tp-settings-group" id="app-notifications" data-settings-app-notif-section hidden>
        <div class="tp-sec-bar">
          <h2 class="tp-sec-title">${escapeHtml(t('pwa.installSectionTitle'))}</h2>
        </div>
        <div class="tp-setting-row" data-settings-app-notif-row>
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
        <div class="tp-setting-row" data-settings-app-tray-row hidden>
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
        <div class="tp-setting-row" data-settings-app-node-row hidden>
          <div class="tp-setting-label">${escapeHtml(t('appClient.nodeLabel'))}</div>
          <div class="tp-setting-control">
            <div class="tp-app-node-summary-row">
              <span class="tp-handle-current-value tp-app-node-current" data-settings-app-node-current>https://touched.page</span>
              <button type="button" class="tp-btn-outline tp-btn-sm tp-app-node-toggle-btn" data-settings-app-node-toggle aria-expanded="false" aria-controls="tp-app-node-panel" data-label-open="${escapeHtml(t('appClient.nodeSwitchToggle'))}" data-label-close="${escapeHtml(t('appClient.nodeCloseToggle'))}">${escapeHtml(t('appClient.nodeSwitchToggle'))}</button>
            </div>
            <div class="tp-app-node-panel" id="tp-app-node-panel" data-settings-app-node-panel hidden>
              <input type="url" class="tp-input tp-app-node-input" data-settings-app-node-input placeholder="${escapeHtml(t('appClient.nodePlaceholder'))}" aria-label="${escapeHtml(t('appClient.nodeLabel'))}" autocomplete="off" spellcheck="false" />
              <div class="tp-app-action-row">
                <button type="button" class="tp-btn-solid tp-btn-sm" data-settings-app-node-submit data-label-idle="${escapeHtml(t('appClient.nodeTestSwitch'))}" data-label-busy="${escapeHtml(t('appClient.nodeTesting'))}">${escapeHtml(t('appClient.nodeTestSwitch'))}</button>
                <button type="button" class="tp-btn-outline tp-btn-sm" data-settings-app-node-reset disabled>${escapeHtml(t('appClient.nodeRestoreOfficial'))}</button>
              </div>
              <p class="tp-oauth-privacy-footnote">${escapeHtml(t('appClient.nodeDesc'))}</p>
            </div>
          </div>
        </div>
        <div class="tp-setting-row tp-setting-row-last" data-settings-app-offline-row hidden>
          <div class="tp-setting-label">${escapeHtml(t('appClient.offlineLabel'))}</div>
          <div class="tp-setting-control">
            <p class="tp-app-offline-meta" data-settings-app-offline-meta>${escapeHtml(t('appClient.offlineNotSynced'))}</p>
            <div class="tp-app-action-row">
              <button type="button" class="tp-btn-outline tp-btn-sm" data-settings-app-offline-sync data-label-idle="${escapeHtml(t('appClient.offlineSyncNow'))}" data-label-busy="${escapeHtml(t('appClient.offlineSyncing'))}">${escapeHtml(t('appClient.offlineSyncNow'))}</button>
              <button type="button" class="tp-btn-outline tp-btn-sm" data-settings-app-offline-open>${escapeHtml(t('appClient.offlineOpenReader'))}</button>
            </div>
            <p class="tp-oauth-privacy-footnote">${escapeHtml(t('appClient.offlineDesc'))}</p>
          </div>
        </div>
      </section>`;
}
