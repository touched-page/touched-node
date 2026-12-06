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
            <div class="tp-oauth-consent-bar tp-app-switch-bar">
              <button type="button" class="tp-consent-toggle-btn" role="switch" aria-checked="false" aria-label="${escapeHtml(t('notif.appNativeLabel'))}" data-settings-app-notif-toggle data-label-on="${escapeHtml(t('notif.appNativeOn'))}" data-label-off="${escapeHtml(t('notif.appNativeOff'))}">
                <span class="tp-consent-switch" aria-hidden="true"></span>
                <span class="tp-app-switch-inline-label">${escapeHtml(t('notif.appNativeLabel'))}</span>
              </button>
              <span class="tp-meta-status" data-settings-app-notif-status>${escapeHtml(t('notif.appNativeOff'))}</span>
            </div>
            <p class="tp-oauth-privacy-footnote">${escapeHtml(t('notif.appNativeDesc'))}</p>
          </div>
        </div>
        <div class="tp-setting-row" data-settings-app-tray-row hidden>
          <div class="tp-setting-label">${escapeHtml(t('notif.appTrayLabel'))}</div>
          <div class="tp-setting-control">
            <div class="tp-oauth-consent-bar tp-app-switch-bar">
              <button type="button" class="tp-consent-toggle-btn" role="switch" aria-checked="true" aria-label="${escapeHtml(t('notif.appTrayLabel'))}" data-settings-app-tray-toggle data-label-on="${escapeHtml(t('notif.appNativeOn'))}" data-label-off="${escapeHtml(t('notif.appNativeOff'))}">
                <span class="tp-consent-switch" aria-hidden="true"></span>
                <span class="tp-app-switch-inline-label">${escapeHtml(t('notif.appTrayLabel'))}</span>
              </button>
              <span class="tp-meta-status is-ok" data-settings-app-tray-status>${escapeHtml(t('notif.appNativeOn'))}</span>
            </div>
            <p class="tp-oauth-privacy-footnote">${escapeHtml(t('notif.appTrayDesc'))}</p>
          </div>
        </div>
        <div class="tp-setting-row" data-settings-app-shortcut-row hidden>
          <div class="tp-setting-label">${escapeHtml(t('appClient.shortcutLabel'))}</div>
          <div class="tp-setting-control">
            <div class="tp-oauth-consent-bar tp-app-switch-bar">
              <button type="button" class="tp-consent-toggle-btn" role="switch" aria-checked="true" aria-label="${escapeHtml(t('appClient.shortcutLabel'))}" data-settings-app-shortcut-toggle data-label-on="${escapeHtml(t('notif.appNativeOn'))}" data-label-off="${escapeHtml(t('notif.appNativeOff'))}">
                <span class="tp-consent-switch" aria-hidden="true"></span>
                <span class="tp-app-switch-inline-label">${escapeHtml(t('appClient.shortcutLabel'))}</span>
              </button>
              <kbd class="tp-app-kbd">Alt+Shift+K</kbd>
              <span class="tp-meta-status is-ok" data-settings-app-shortcut-status>${escapeHtml(t('notif.appNativeOn'))}</span>
            </div>
            <p class="tp-oauth-privacy-footnote">${escapeHtml(t('appClient.shortcutDesc'))}</p>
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
        <div class="tp-setting-row" data-settings-app-offline-row hidden>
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
        <div class="tp-setting-row tp-setting-row-last" data-settings-app-version-row hidden>
          <div class="tp-setting-label">${escapeHtml(t('appClient.versionLabel'))}</div>
          <div class="tp-setting-control">
            <div class="tp-app-version-row">
              <span class="tp-app-version-current" data-settings-app-version-current>v0.1.0</span>
              <button type="button" class="tp-btn-outline tp-btn-sm tp-app-update-btn" data-settings-app-update-check data-label-idle="${escapeHtml(t('appClient.checkUpdate'))}" data-label-busy="${escapeHtml(t('appClient.checkingUpdate'))}">${escapeHtml(t('appClient.checkUpdate'))}</button>
            </div>
            <div class="tp-app-update-notice" data-settings-app-update-notice hidden>
              <p class="tp-app-update-version" data-settings-app-update-version hidden></p>
              <div class="tp-app-update-actions" data-settings-app-update-actions>
                <button type="button" class="tp-btn-solid tp-btn-sm tp-app-update-action-btn" data-settings-app-update-install-desktop data-label-idle="${escapeHtml(t('appClient.updateInstallDesktop'))}" data-label-busy="${escapeHtml(t('appClient.updateInstallingDesktop'))}" hidden>${escapeHtml(t('appClient.updateInstallDesktop'))}</button>
                <button type="button" class="tp-btn-solid tp-btn-sm tp-app-update-action-btn" data-settings-app-update-install-android data-label-idle="${escapeHtml(t('appClient.updateInstallAndroid'))}" data-label-busy="${escapeHtml(t('appClient.updateInstallingAndroid'))}" hidden>${escapeHtml(t('appClient.updateInstallAndroid'))}</button>
                <button type="button" class="tp-btn-outline tp-btn-sm tp-app-update-action-btn" data-settings-app-update-copy-altstore hidden>${escapeHtml(t('appClient.updateCopyAltStore'))}</button>
                <a href="https://github.com/touched-page/touched-app/releases" target="_blank" rel="noopener noreferrer" class="tp-inline-link tp-app-update-link" data-settings-app-update-link></a>
              </div>
            </div>
          </div>
        </div>
      </section>`;
}
