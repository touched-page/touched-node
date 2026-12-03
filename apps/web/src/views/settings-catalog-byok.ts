import { escapeHtml } from '@touched/widgets';
import { t } from '../i18n.js';

export function renderSettingsCatalogByokSection(): string {
  return `
      <section class="tp-settings-group" id="catalog-byok" data-settings-catalog-byok>
        <div class="tp-sec-bar">
          <h2 class="tp-sec-title">${escapeHtml(t('catalog.byokTitle'))}</h2>
          <span class="tp-meta-status tp-byok-status" data-byok-status>${escapeHtml(t('catalog.byokStatusEmpty'))}</span>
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

        <div class="tp-setting-row tp-setting-row-last">
          <div class="tp-setting-label">${escapeHtml(t('catalog.byokLocalNoteLabel'))}</div>
          <div class="tp-setting-control">
            <p class="tp-oauth-privacy-footnote tp-byok-privacy-note">${escapeHtml(t('catalog.byokLocalNote'))}</p>
            <div class="tp-byok-actions">
              <button type="button" class="tp-btn-solid tp-btn-sm" data-byok-save>${escapeHtml(t('catalog.byokSaveBtn'))}</button>
              <button type="button" class="tp-btn-outline tp-btn-sm tp-btn-danger" data-byok-clear hidden>${escapeHtml(t('catalog.byokClearBtn'))}</button>
            </div>
          </div>
        </div>
      </section>`;
}
