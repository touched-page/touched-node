import { renderPageLayout, type LayoutUser, type ThemePreference } from '@touched/web';
import {
  buildCloudTargetUrl,
  escapeHtml,
  formatCloudDateTime,
  getCloudCopy,
  safeExternalHttpUrl,
  type SupportedLocale,
} from './cloud-html.js';
import type { NodeCloudState } from './cloud-store.js';
import { CLOUD_BRIDGE_CSS } from './cloud-styles.js';
import { renderCloudManagementScript } from './cloud-view-script.js';

const CLOUD_ICON_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>';
const SYNC_ICON_SVG =
  '<svg class="tp-cloud-sync-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>';
const COMPASS_ICON_SVG =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>';
const UNLINK_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71"/><path d="m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71"/><line x1="8" y1="2" x2="8" y2="5"/><line x1="2" y1="8" x2="5" y2="8"/><line x1="16" y1="19" x2="16" y2="22"/><line x1="19" y1="16" x2="22" y2="16"/></svg>';
const PEER_NODE_ICON_SVG =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="12" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><line x1="8.7" y1="10.7" x2="15.3" y2="7.3"/><line x1="8.7" y1="13.3" x2="15.3" y2="16.7"/></svg>';
const EXT_LINK_ICON_SVG =
  '<svg class="tp-cloud-ext-icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>';

export interface CloudManagementViewModel {
  locale: SupportedLocale;
  themeMode: ThemePreference;
  publicOrigin?: string;
  state: NodeCloudState;
  stats: { totalWorks: number; syncedWorks: number };
  hasOwnerKey: boolean;
}

export function renderCloudManagementPage(vm: CloudManagementViewModel): string {
  const copy = getCloudCopy(vm.locale);
  const { state, stats } = vm;
  const currentUser: LayoutUser = {
    handle: state.handle,
    displayName: state.displayName,
    avatarUrl: state.avatarUrl,
    canPublishPublicly: true,
    nsfwMode: state.nsfwMode,
  };
  const safeCloudUrl = safeExternalHttpUrl(state.cloudApiUrl) ?? 'https://touched.page';
  const cloudKeysUrl = buildCloudTargetUrl(safeCloudUrl, '/settings#settings-keys');
  const keyHintParts = copy.cloudKeyHint.split('{link}');
  const keySettingsAnchor = `<a href="${escapeHtml(cloudKeysUrl)}" target="_blank" rel="noopener noreferrer" class="tp-cloud-inline-link" data-cloud-keys-link>${escapeHtml(copy.cloudKeySettingsLink)}${EXT_LINK_ICON_SVG}</a>`;
  const cloudKeyHintHtml = keyHintParts.length === 2
    ? `${escapeHtml(keyHintParts[0])}${keySettingsAnchor}${escapeHtml(keyHintParts[1])}`
    : `${escapeHtml(copy.cloudKeyHint)} ${keySettingsAnchor}`;
  const lastSyncedLabel = formatCloudDateTime(state.lastSyncedAt) || copy.neverSynced;
  const cloudAccountDisplay = state.cloudHandle ? `@${state.cloudHandle}` : '—';
  const syncedWorksDisplay = `${stats.syncedWorks} / ${stats.totalWorks}`;
  const suggestedNodeUrl = vm.publicOrigin
    ? `${vm.publicOrigin.replace(/\/+$/, '')}/touched.json`
    : 'https://your-node.example/touched.json';

  const scriptBody = renderCloudManagementScript({
    syncNowBtn: copy.syncNowBtn,
    syncingBtn: copy.syncingBtn,
    connectBtn: copy.connectBtn,
    connectingBtn: copy.connectingBtn,
    disconnectBtn: copy.disconnectBtn,
    disconnectingBtn: copy.disconnectingBtn,
    connectedToast: copy.connectedToast,
    disconnectedToast: copy.disconnectedToast,
    syncDoneToast: copy.syncDoneToast,
    requestFailed: copy.requestFailed,
    syncSummaryTpl: copy.syncSummaryTpl,
    statusConnected: copy.statusConnected,
    statusOffline: copy.statusOffline,
    neverSynced: copy.neverSynced,
    keyPlaceholderNew: copy.cloudKeyPlaceholderNew,
    keyPlaceholderSaved: copy.cloudKeyPlaceholderSaved,
    directNodeSaveBtn: copy.directNodeSaveBtn,
    directNodeSavingBtn: copy.directNodeSavingBtn,
    directNodeSavedToast: copy.directNodeSavedToast,
    directNodePublishedToast: copy.directNodePublishedToast,
    visPublic: copy.visPublic,
    visPrivate: copy.visPrivate,
  });

  const bodyHtml = `
    <style>${CLOUD_BRIDGE_CSS}</style>
    <div class="tp-cloud-shell" data-cloud-page data-cloud-linked="${state.linked ? '1' : '0'}">
      <div class="tp-settings-header">
        <div class="tp-cloud-header-left">
          <h1 class="serif-heading tp-cloud-header-title">${escapeHtml(copy.heading)}</h1>
          <span class="tp-meta-status${state.linked ? ' is-ok' : ''}" data-cloud-status-pill>
            <span class="tp-cloud-status-dot" aria-hidden="true"></span>
            <span data-cloud-status-text>${escapeHtml(state.linked ? copy.statusConnected : copy.statusOffline)}</span>
          </span>
        </div>
        <div class="tp-settings-header-links">
          <a href="/" class="tp-link-muted">${escapeHtml(copy.backToSpace)}</a>
        </div>
      </div>

      <section class="study-card tp-cloud-status-card" aria-label="${escapeHtml(copy.heading)}">
        <div data-cloud-connected-panel${state.linked ? '' : ' hidden'}>
          <div class="tp-cloud-meta-grid">
            <div class="tp-cloud-meta-item">
              <span class="tp-cloud-meta-k">${escapeHtml(copy.cloudServerLabel)}</span>
              <span class="tp-cloud-meta-v is-mono"><a href="${escapeHtml(safeCloudUrl)}" target="_blank" rel="noopener noreferrer" data-cloud-url-display>${escapeHtml(safeCloudUrl)}</a></span>
            </div>
            <div class="tp-cloud-meta-item">
              <span class="tp-cloud-meta-k">${escapeHtml(copy.cloudAccountLabel)}</span>
              <span class="tp-cloud-meta-v" data-cloud-handle-display>${escapeHtml(cloudAccountDisplay)}</span>
            </div>
            <div class="tp-cloud-meta-item">
              <span class="tp-cloud-meta-k">${escapeHtml(copy.apiKeyMaskedLabel)}</span>
              <span class="tp-cloud-meta-v is-mono" data-cloud-key-display>${escapeHtml(state.maskedKey || '—')}</span>
            </div>
            <div class="tp-cloud-meta-item">
              <span class="tp-cloud-meta-k">${escapeHtml(copy.lastSyncedLabel)}</span>
              <span class="tp-cloud-meta-v" data-cloud-last-synced>${escapeHtml(lastSyncedLabel)}</span>
            </div>
            <div class="tp-cloud-meta-item">
              <span class="tp-cloud-meta-k">${escapeHtml(copy.syncedWorksLabel)}</span>
              <span class="tp-cloud-meta-v" data-cloud-synced-works>${escapeHtml(syncedWorksDisplay)}</span>
            </div>
          </div>
          <div class="tp-cloud-actions">
            <button type="button" class="tp-btn-solid tp-cloud-sync-btn" data-cloud-sync-btn>
              ${SYNC_ICON_SVG}
              <span data-cloud-sync-label>${escapeHtml(copy.syncNowBtn)}</span>
            </button>
            <a href="/discover" class="tp-btn-outline" data-cloud-discover-link>
              ${COMPASS_ICON_SVG}
              <span>${escapeHtml(copy.enterCloudDiscover)}</span>
            </a>
          </div>
        </div>

        <div data-cloud-offline-panel${state.linked ? ' hidden' : ''}>
          <p class="tp-cloud-lead">${escapeHtml(copy.offlineLead)}</p>
          <p class="tp-cloud-sub">${escapeHtml(copy.offlineSub)}</p>
          <div class="tp-cloud-actions">
            <a href="/discover" class="tp-btn-outline" data-cloud-offline-discover-link>
              ${COMPASS_ICON_SVG}
              <span>${escapeHtml(copy.openDiscoverOffline)}</span>
            </a>
          </div>
        </div>

        <p class="tp-cloud-feedback" data-cloud-feedback role="status" aria-live="polite" hidden></p>
      </section>

      <section class="tp-settings-group" aria-labelledby="tp-cloud-config-heading">
        <div class="tp-sec-bar">
          <h2 id="tp-cloud-config-heading" class="tp-sec-title">${escapeHtml(copy.configSectionTitle)}</h2>
        </div>

        <form method="POST" action="/api/cloud/connect" data-cloud-connect-form novalidate>
          <div class="tp-setting-row">
            <label class="tp-setting-label" for="tp-cloud-api-url">${escapeHtml(copy.cloudUrlFieldLabel)}</label>
            <div class="tp-setting-control">
              <input type="url" id="tp-cloud-api-url" name="cloudApiUrl" class="tp-input" value="${escapeHtml(state.cloudApiUrl)}" placeholder="https://touched.page" autocomplete="url" spellcheck="false" required />
              <p class="tp-cloud-field-hint">${escapeHtml(copy.cloudUrlHint)}</p>
            </div>
          </div>

          <div class="tp-setting-row">
            <label class="tp-setting-label" for="tp-cloud-api-key">
              <span class="tp-cloud-key-head">
                <span>${escapeHtml(copy.cloudKeyFieldLabel)}</span>
                <span class="tp-key-prefix" data-cloud-key-badge${state.linked && state.maskedKey ? '' : ' hidden'}>${escapeHtml(state.maskedKey)}</span>
              </span>
            </label>
            <div class="tp-setting-control">
              <input type="password" id="tp-cloud-api-key" name="cloudApiKey" class="tp-input" value="" placeholder="${escapeHtml(state.linked ? copy.cloudKeyPlaceholderSaved : copy.cloudKeyPlaceholderNew)}" autocomplete="off" spellcheck="false" />
              <p class="tp-cloud-field-hint">${cloudKeyHintHtml}</p>
            </div>
          </div>

          <div class="tp-setting-row">
            <div class="tp-setting-label">${escapeHtml(copy.offlineGuaranteeLabel)}</div>
            <div class="tp-setting-control">
              <div class="tp-cloud-form-actions">
                <button type="submit" class="tp-btn-solid" data-cloud-connect-btn>
                  ${CLOUD_ICON_SVG}
                  <span data-cloud-connect-label>${escapeHtml(copy.connectBtn)}</span>
                </button>
                <button type="button" class="tp-btn-outline tp-btn-danger" data-cloud-disconnect-btn${state.linked ? '' : ' hidden'}>
                  ${UNLINK_ICON_SVG}
                  <span data-cloud-disconnect-label>${escapeHtml(copy.disconnectBtn)}</span>
                </button>
              </div>
              <p class="tp-cloud-field-hint">${escapeHtml(copy.offlineGuaranteeText)}</p>
            </div>
          </div>
        </form>
      </section>

      <section class="tp-settings-group" aria-labelledby="tp-cloud-direct-node-heading" data-cloud-direct-node-section>
        <div class="tp-sec-bar">
          <h2 id="tp-cloud-direct-node-heading" class="tp-sec-title">${escapeHtml(copy.directNodeSectionTitle)}</h2>
        </div>

        <form method="POST" action="/api/cloud/node-url" data-cloud-node-form novalidate>
          <div class="tp-setting-row">
            <label class="tp-setting-label" for="tp-cloud-node-url">${escapeHtml(copy.directNodeUrlLabel)}</label>
            <div class="tp-setting-control">
              <input type="url" id="tp-cloud-node-url" name="nodeUrl" maxlength="2048" class="tp-input" value="${escapeHtml(state.nodeUrl)}" placeholder="${escapeHtml(suggestedNodeUrl)}" autocomplete="off" spellcheck="false" />
              <p class="tp-cloud-field-hint">${escapeHtml(copy.directNodeUrlHint)}</p>
              <label class="tp-consent-check" data-cloud-node-public-toggle>
                <input type="checkbox" name="nodeUrlPublic" value="1" data-cloud-node-public-check ${state.nodeUrlPublic ? 'checked' : ''} />
                <span class="tp-consent-switch" aria-hidden="true"></span>
                <span class="tp-consent-copy">${escapeHtml(copy.directNodePublicToggle)}</span>
                <span class="tp-meta-status${state.nodeUrlPublic ? ' is-ok' : ''}" data-cloud-node-public-status>${escapeHtml(state.nodeUrlPublic ? copy.visPublic : copy.visPrivate)}</span>
              </label>
              <div class="tp-cloud-form-actions">
                <button type="submit" class="tp-btn-outline" data-cloud-node-save-btn>
                  ${PEER_NODE_ICON_SVG}
                  <span data-cloud-node-save-label>${escapeHtml(copy.directNodeSaveBtn)}</span>
                </button>
              </div>
            </div>
          </div>
        </form>
      </section>
    </div>
    <script>
      ${scriptBody}
    </script>`;

  return renderPageLayout({
    title: copy.pageTitle,
    activeNav: 'settings',
    studyHandle: state.handle,
    customSpaceTabs: [],
    bodyHtml,
    locale: vm.locale,
    themeMode: vm.themeMode,
    currentUser,
    tierLabels: state.tierLabels,
    personalNode: {
      hasOwnerKey: vm.hasOwnerKey,
      ownerHandle: state.handle,
      cloudLinked: state.linked,
      siteTitle: state.siteTitle || null,
    },
  });
}
