import { escapeHtml } from '@touched/widgets';
import { t } from '../i18n.js';

const COPY_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const ARROW_UP_RIGHT_SVG =
  '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>';

export function renderSettingsMcpSection(opts: { origin: string; isPersonalNode: boolean }): string {
  const cleanOrigin = (opts.origin || 'https://touched.page').replace(/\/+$/, '');
  const endpoint = `${cleanOrigin}/mcp`;
  const keyPlaceholder = opts.isPersonalNode ? 'tp_live_your_owner_key' : 'tp_live_your_api_key';

  // Compact 6-line JSON snippet covering both Remote Streamable HTTP and npx stdio
  const snippet = [
    '{',
    '  "mcpServers": {',
    `    "touched": { "url": "${endpoint}", "headers": { "Authorization": "Bearer ${keyPlaceholder}" } },`,
    `    "touched-stdio": { "command": "npx", "args": ["-y", "github:touched-page/mcp"], "env": { "TOUCHED_BASE_URL": "${cleanOrigin}", "TOUCHED_API_KEY": "${keyPlaceholder}" } }`,
    '  }',
    '}',
  ].join('\n');

  return `
      <section class="tp-settings-group" data-settings-mcp-section>
        <div class="tp-sec-bar">
          <h2 class="tp-sec-title">${escapeHtml(t('mcp.sectionTitle'))}</h2>
          <div class="tp-sec-actions">
            <a href="https://touched-page.github.io/guide/mcp" target="_blank" rel="noopener noreferrer" class="tp-btn-outline tp-btn-sm" data-mcp-docs-link><span>${escapeHtml(t('mcp.docsLink'))}</span>${ARROW_UP_RIGHT_SVG}</a>
            <a href="https://github.com/touched-page/mcp" target="_blank" rel="noopener noreferrer" class="tp-btn-outline tp-btn-sm" data-mcp-repo-link><span>GitHub</span>${ARROW_UP_RIGHT_SVG}</a>
          </div>
        </div>

        <div class="tp-setting-row">
          <div class="tp-setting-label">${escapeHtml(t('mcp.endpointLabel'))}</div>
          <div class="tp-setting-control">
            <div class="tp-mcp-endpoint-row">
              <code class="tp-mcp-endpoint-code" data-mcp-endpoint-url>${escapeHtml(endpoint)}</code>
              <button type="button" class="tp-btn-outline tp-icon-btn tp-mcp-copy-btn" data-copy-text="${escapeHtml(endpoint)}" data-copy-toast="${escapeHtml(t('mcp.copiedUrl'))}" data-copy-error="${escapeHtml(t('mcp.copyFailed'))}" data-mcp-copy-url title="${escapeHtml(t('mcp.copy'))}" aria-label="${escapeHtml(t('mcp.copy'))}">${COPY_SVG}<span class="sr-only">${escapeHtml(t('mcp.copy'))}</span></button>
            </div>
          </div>
        </div>

        <div class="tp-setting-row">
          <div class="tp-setting-label">${escapeHtml(t('mcp.configLabel'))}</div>
          <div class="tp-setting-control">
            <details class="tp-mcp-details" data-mcp-config-details>
              <summary class="tp-mcp-summary">${escapeHtml(t('mcp.configSummary'))}</summary>
              <div class="tp-mcp-snippet-body">
                <div class="tp-mcp-snippet-bar">
                  <span class="tp-mcp-clients-hint">Claude Desktop · Cursor · OpenCode</span>
                  <button type="button" class="tp-btn-outline tp-icon-btn tp-mcp-copy-btn" data-copy-text="${escapeHtml(snippet)}" data-copy-toast="${escapeHtml(t('mcp.copiedConfig'))}" data-copy-error="${escapeHtml(t('mcp.copyFailed'))}" data-mcp-copy-config title="${escapeHtml(t('mcp.copyConfig'))}" aria-label="${escapeHtml(t('mcp.copyConfig'))}">${COPY_SVG}<span class="sr-only">${escapeHtml(t('mcp.copyConfig'))}</span></button>
                </div>
                <pre class="code-snippet tp-mcp-code" data-mcp-config-snippet>${escapeHtml(snippet)}</pre>
              </div>
            </details>
          </div>
        </div>
      </section>`;
}
