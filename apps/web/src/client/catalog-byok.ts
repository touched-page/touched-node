import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderCatalogByokScript(config: ClientScriptConfig): ClientScriptParts {
  const cat = config.i18nStrings.catalog;
  const byokStrings = {
    statusEmpty: cat?.byokStatusEmpty ?? 'Not configured',
    statusActive: cat?.byokStatusActive ?? 'Enabled locally: {providers}',
    savedToast: cat?.byokSavedToast ?? 'Saved to this browser',
    clearedToast: cat?.byokClearedToast ?? 'Cleared local catalog keys',
  };

  return {
    setup: `    const TP_CATALOG_BYOK_KEY = 'tp-catalog-byok-v1';
    const TP_CATALOG_BYOK_STR = ${cfgJs(
      config,
      "{ get statusEmpty() { return TP_CFG.i18nStrings?.catalog?.byokStatusEmpty ?? 'Not configured'; }, get statusActive() { return TP_CFG.i18nStrings?.catalog?.byokStatusActive ?? 'Enabled locally: {providers}'; }, get savedToast() { return TP_CFG.i18nStrings?.catalog?.byokSavedToast ?? 'Saved to this browser'; }, get clearedToast() { return TP_CFG.i18nStrings?.catalog?.byokClearedToast ?? 'Cleared local catalog keys'; } }",
      byokStrings,
    )};

    const readCatalogByok = () => {
      const empty = { tmdbToken: '', omdbKey: '', googleBooksKey: '' };
      try {
        if (typeof localStorage === 'undefined') return empty;
        const raw = localStorage.getItem(TP_CATALOG_BYOK_KEY);
        if (!raw) return empty;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return empty;
        return {
          tmdbToken: typeof parsed.tmdbToken === 'string' ? parsed.tmdbToken.trim() : '',
          omdbKey: typeof parsed.omdbKey === 'string' ? parsed.omdbKey.trim() : '',
          googleBooksKey: typeof parsed.googleBooksKey === 'string' ? parsed.googleBooksKey.trim() : '',
        };
      } catch (error) {
        console.warn('[touched.page] Catalog BYOK storage read fallback:', error);
        return empty;
      }
    };

    const writeCatalogByok = (next) => {
      const clean = {
        tmdbToken: String(next?.tmdbToken || '').trim(),
        omdbKey: String(next?.omdbKey || '').trim(),
        googleBooksKey: String(next?.googleBooksKey || '').trim(),
      };
      try {
        if (typeof localStorage === 'undefined') return clean;
        if (!clean.tmdbToken && !clean.omdbKey && !clean.googleBooksKey) {
          localStorage.removeItem(TP_CATALOG_BYOK_KEY);
        } else {
          localStorage.setItem(TP_CATALOG_BYOK_KEY, JSON.stringify(clean));
        }
      } catch (error) {
        console.warn('[touched.page] Catalog BYOK storage write failed:', error);
      }
      return clean;
    };

    const clearCatalogByok = () => {
      try {
        if (typeof localStorage !== 'undefined') localStorage.removeItem(TP_CATALOG_BYOK_KEY);
      } catch (error) {
        console.warn('[touched.page] Catalog BYOK storage clear failed:', error);
      }
    };

    const syncCatalogByokUi = (section, keys) => {
      if (!section) return;
      const activeNames = [];
      if (keys.tmdbToken) activeNames.push('TMDB');
      if (keys.omdbKey) activeNames.push('IMDb');
      if (keys.googleBooksKey) activeNames.push('Google Books');
      const statusEl = section.querySelector('[data-byok-status]');
      if (statusEl) {
        statusEl.textContent = activeNames.length
          ? TP_CATALOG_BYOK_STR.statusActive.replace('{providers}', activeNames.join(' · '))
          : TP_CATALOG_BYOK_STR.statusEmpty;
        statusEl.classList.toggle('is-ok', activeNames.length > 0);
      }
      const clearBtn = section.querySelector('[data-byok-clear]');
      if (clearBtn) clearBtn.hidden = activeNames.length === 0;
    };

    const initCatalogByokSettingsMount = () => {
      const section = document.querySelector('[data-settings-catalog-byok]');
      if (!section) return;
      const keys = readCatalogByok();
      ['tmdbToken', 'omdbKey', 'googleBooksKey'].forEach((field) => {
        const input = section.querySelector('[data-byok-input="' + field + '"]');
        if (input) input.value = keys[field] || '';
      });
      syncCatalogByokUi(section, keys);
    };
`,
    clicks: {
      byok: `      const byokSaveBtn = e.target.closest('[data-byok-save]');
      if (byokSaveBtn) {
        e.preventDefault();
        const section = byokSaveBtn.closest('[data-settings-catalog-byok]');
        if (!section) return;
        const next = {
          tmdbToken: section.querySelector('[data-byok-input="tmdbToken"]')?.value || '',
          omdbKey: section.querySelector('[data-byok-input="omdbKey"]')?.value || '',
          googleBooksKey: section.querySelector('[data-byok-input="googleBooksKey"]')?.value || '',
        };
        const saved = writeCatalogByok(next);
        ['tmdbToken', 'omdbKey', 'googleBooksKey'].forEach((field) => {
          const input = section.querySelector('[data-byok-input="' + field + '"]');
          if (input) input.value = saved[field] || '';
        });
        syncCatalogByokUi(section, saved);
        const hasAny = Boolean(saved.tmdbToken || saved.omdbKey || saved.googleBooksKey);
        if (typeof showToast === 'function') {
          showToast({ message: hasAny ? TP_CATALOG_BYOK_STR.savedToast : TP_CATALOG_BYOK_STR.clearedToast });
        }
        return;
      }
      const byokClearBtn = e.target.closest('[data-byok-clear]');
      if (byokClearBtn) {
        e.preventDefault();
        const section = byokClearBtn.closest('[data-settings-catalog-byok]');
        if (!section) return;
        clearCatalogByok();
        ['tmdbToken', 'omdbKey', 'googleBooksKey'].forEach((field) => {
          const input = section.querySelector('[data-byok-input="' + field + '"]');
          if (input) input.value = '';
        });
        syncCatalogByokUi(section, { tmdbToken: '', omdbKey: '', googleBooksKey: '' });
        if (typeof showToast === 'function') {
          showToast({ message: TP_CATALOG_BYOK_STR.clearedToast });
        }
        return;
      }
`,
    },
    after: `    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target && e.target.matches?.('[data-byok-input]')) {
        e.preventDefault();
        const section = e.target.closest('[data-settings-catalog-byok]');
        const saveBtn = section && section.querySelector('[data-byok-save]');
        if (saveBtn) saveBtn.click();
      }
    });
`,
  };
}
