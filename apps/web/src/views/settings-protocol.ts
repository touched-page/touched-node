import { escapeHtml } from '@touched/widgets';
import { t } from '../i18n.js';
import { currentPersonalNodeState } from '../utils/auth-path.js';
import { sanitizeBackupFilenameHandle } from '../utils/touched-protocol.js';

const ICON_ATTRS =
  'width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

const JSON_BRACES_SVG = `<svg ${ICON_ATTRS}><path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5a2 2 0 0 0 2 2h1"/><path d="M16 3h1a2 2 0 0 1 2 2v5a2 2 0 0 0 2 2 2 2 0 0 0-2 2v5a2 2 0 0 1-2 2h-1"/></svg>`;
const BOOK_DOCS_SVG = `<svg ${ICON_ATTRS}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;
const DOWNLOAD_SVG = `<svg ${ICON_ATTRS}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;
const UPLOAD_SVG = `<svg ${ICON_ATTRS}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`;

export function renderSettingsProtocolSection(handle: string): string {
  const safeHandle = sanitizeBackupFilenameHandle(handle);
  return `
      <section class="tp-settings-group" data-settings-protocol-section>
        <div class="tp-sec-bar">
          <h2 class="tp-sec-title">${escapeHtml(t('protocol.sectionTitle'))}</h2>
        </div>

        <div class="tp-setting-row">
          <div class="tp-setting-label">${escapeHtml(t('protocol.openProtocolLabel'))}</div>
          <div class="tp-setting-control">
            <div class="tp-settings-outbound-links">
              <a href="/@${escapeHtml(handle)}/touched.json" class="pill tp-outbound-pill" data-protocol-json-link>${JSON_BRACES_SVG}<code>/@${escapeHtml(handle)}/touched.json</code></a>
              <a href="/docs/guide/protocol" target="_blank" rel="noopener noreferrer" class="pill tp-outbound-pill" data-protocol-docs-link>${BOOK_DOCS_SVG}<span>${escapeHtml(t('protocol.docsLink'))}</span></a>
            </div>
          </div>
        </div>

        <div class="tp-setting-row">
          <div class="tp-setting-label">${escapeHtml(t('protocol.exportImportLabel'))}</div>
          <div class="tp-setting-control">
            <div class="tp-settings-outbound-links">
              <a href="/api/me/following.opml" download="touched-following.opml" class="pill tp-outbound-pill" data-export-following-opml title="${escapeHtml(t('protocol.exportOpmlAria'))}" aria-label="${escapeHtml(t('protocol.exportOpmlAria'))}">${DOWNLOAD_SVG}<span>${escapeHtml(t('protocol.exportOpml'))}</span></a>
              <a href="/api/me/following.json" download="touched-following.json" class="pill tp-outbound-pill" data-export-following-json title="${escapeHtml(t('protocol.exportFollowingJsonAria'))}" aria-label="${escapeHtml(t('protocol.exportFollowingJsonAria'))}">${DOWNLOAD_SVG}<span>${escapeHtml(t('protocol.exportFollowingJson'))}</span></a>
              <a href="/api/me/export.json" download="touched-backup-${escapeHtml(safeHandle)}.json" class="pill tp-outbound-pill" data-export-backup-json>${DOWNLOAD_SVG}<span>${escapeHtml(t('protocol.exportBackup'))}</span></a>
              <button type="button" class="pill tp-outbound-pill" data-import-backup-trigger>${UPLOAD_SVG}<span>${escapeHtml(t('protocol.importBackup'))}</span></button>
            </div>
            <input type="file" accept="application/json,.json" data-import-backup-input hidden />
            <p class="tp-protocol-import-status" data-import-backup-status role="status" aria-live="polite" data-msg-importing="${escapeHtml(t('protocol.importing'))}" data-msg-success="${escapeHtml(t('protocol.importSuccess'))}" data-msg-quota-partial="${escapeHtml(t('protocol.importQuotaPartial'))}" data-msg-quota-zero="${escapeHtml(t('protocol.importQuotaZero'))}" data-msg-invalid="${escapeHtml(t('protocol.importInvalidJson'))}" data-msg-too-large="${escapeHtml(t('protocol.importTooLarge'))}" data-msg-failed="${escapeHtml(t('protocol.importFailed'))}" hidden></p>
          </div>
        </div>

        <div class="tp-setting-row" data-settings-external-nodes-row>
          <div class="tp-setting-label">${escapeHtml(t('protocol.extNodesSettingsLabel'))}</div>
          <div class="tp-setting-control">
            <div class="tp-settings-ext-row">
              <span data-settings-external-nodes-summary data-tpl-count="${escapeHtml(t('protocol.extNodesSettingsCount'))}" data-tpl-zero="${escapeHtml(t('protocol.extNodesSettingsZero'))}">${escapeHtml(t('protocol.extNodesSettingsZero'))}</span>
              <a href="${currentPersonalNodeState() ? '/discover' : '/?tab=following'}" class="tp-link-muted" data-settings-external-nodes-manage>${escapeHtml(t('protocol.extNodesSettingsManage'))} →</a>
            </div>
          </div>
        </div>
      </section>`;
}
