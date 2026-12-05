import { escapeHtml } from '@touched/widgets';
import { t } from '../i18n.js';

const EXT_LINK_SVG =
  '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>';

export interface SettingsCatalogByokOptions {
  signedIn?: boolean;
  syncEnabled?: boolean;
}

export function renderSettingsCatalogByokSection(opts?: SettingsCatalogByokOptions): string {
  const signedIn = opts?.signedIn !== false;
  const syncEnabled = Boolean(signedIn && opts?.syncEnabled);

  return `
      <section class="tp-settings-group" id="catalog-byok" data-settings-catalog-byok data-byok-signed-in="${signedIn ? 'true' : 'false'}" data-byok-sync-enabled="${syncEnabled ? 'true' : 'false'}">
        <div class="tp-sec-bar">
          <h2 class="tp-sec-title">${escapeHtml(t('catalog.byokTitle'))}</h2>
          <span class="tp-meta-status tp-byok-status" data-byok-status>${escapeHtml(t('catalog.byokStatusEmpty'))}</span>
        </div>

        <div class="tp-setting-row">
          <div class="tp-setting-label">${escapeHtml(t('catalog.byokBangumiLabel'))}</div>
          <div class="tp-setting-control">
            <input type="password" autocomplete="off" spellcheck="false" class="tp-input" data-byok-input="bangumiToken" placeholder="Bangumi Access Token" aria-label="${escapeHtml(t('catalog.byokBangumiLabel'))}" />
            <p class="tp-oauth-privacy-footnote">
              ${escapeHtml(t('catalog.byokBangumiHint'))}
              <a href="https://next.bgm.tv/demo/access-token" target="_blank" rel="noopener noreferrer" class="tp-inline-link tp-byok-hint-link" data-byok-bangumi-link><span>${escapeHtml(t('catalog.byokBangumiLink'))}</span>${EXT_LINK_SVG}</a>
            </p>
          </div>
        </div>

        <div class="tp-setting-row">
          <div class="tp-setting-label">${escapeHtml(t('catalog.byokTmdbLabel'))}</div>
          <div class="tp-setting-control">
            <input type="password" autocomplete="off" spellcheck="false" class="tp-input" data-byok-input="tmdbToken" placeholder="eyJhbGciOi..." aria-label="${escapeHtml(t('catalog.byokTmdbLabel'))}" />
            <p class="tp-oauth-privacy-footnote">${escapeHtml(t('catalog.byokTmdbHint'))}</p>
          </div>
        </div>

        <div class="tp-setting-row">
          <div class="tp-setting-label">${escapeHtml(t('catalog.byokOmdbLabel'))}</div>
          <div class="tp-setting-control">
            <input type="password" autocomplete="off" spellcheck="false" class="tp-input" data-byok-input="omdbKey" placeholder="a1b2c3d4" aria-label="${escapeHtml(t('catalog.byokOmdbLabel'))}" />
            <p class="tp-oauth-privacy-footnote">${escapeHtml(t('catalog.byokOmdbHint'))}</p>
          </div>
        </div>

        <div class="tp-setting-row">
          <div class="tp-setting-label">${escapeHtml(t('catalog.byokGoogleBooksLabel'))}</div>
          <div class="tp-setting-control">
            <input type="password" autocomplete="off" spellcheck="false" class="tp-input" data-byok-input="googleBooksKey" placeholder="AIzaSy..." aria-label="${escapeHtml(t('catalog.byokGoogleBooksLabel'))}" />
            <p class="tp-oauth-privacy-footnote">${escapeHtml(t('catalog.byokGoogleBooksHint'))}</p>
          </div>
        </div>

        ${signedIn ? `<div class="tp-setting-row" data-byok-sync-row>
          <div class="tp-setting-label">${escapeHtml(t('catalog.byokSyncLabel'))}</div>
          <div class="tp-setting-control">
            <div class="tp-oauth-consent-bar tp-byok-sync-bar">
              <button type="button" class="tp-consent-toggle-btn" role="switch" aria-checked="${syncEnabled ? 'true' : 'false'}" aria-label="${escapeHtml(t('catalog.byokSyncLabel'))}" data-byok-sync-toggle>
                <span class="tp-consent-switch" aria-hidden="true"></span>
                <span class="tp-byok-sync-inline-label">${escapeHtml(t('catalog.byokSyncLabel'))}</span>
              </button>
            </div>
            <p class="tp-oauth-privacy-footnote">${escapeHtml(t('catalog.byokSyncHint'))}</p>
          </div>
        </div>` : ''}

        <div class="tp-setting-row tp-setting-row-last">
          <div class="tp-setting-label">${escapeHtml(t('catalog.byokLocalNoteLabel'))}</div>
          <div class="tp-setting-control">
            <p class="tp-oauth-privacy-footnote tp-byok-privacy-note" data-byok-storage-note>${escapeHtml(syncEnabled ? t('catalog.byokSyncedNote') : t('catalog.byokLocalNote'))}</p>
            <div class="tp-byok-actions">
              <button type="button" class="tp-btn-solid tp-btn-sm" data-byok-save>${escapeHtml(t('catalog.byokSaveBtn'))}</button>
              <button type="button" class="tp-btn-outline tp-btn-sm tp-btn-danger" data-byok-clear hidden>${escapeHtml(syncEnabled ? t('catalog.byokClearSyncedBtn') : t('catalog.byokClearBtn'))}</button>
            </div>
          </div>
        </div>
      </section>`;
}
