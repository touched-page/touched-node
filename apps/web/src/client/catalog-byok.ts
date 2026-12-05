import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderCatalogByokScript(config: ClientScriptConfig): ClientScriptParts {
  const cat = config.i18nStrings.catalog;
  const byokStrings = {
    statusEmpty: cat?.byokStatusEmpty ?? 'Not configured',
    statusActive: cat?.byokStatusActive ?? 'Enabled locally: {providers}',
    statusActiveSynced: cat?.byokStatusActiveSynced ?? 'Enabled & synced: {providers}',
    savedToast: cat?.byokSavedToast ?? 'Saved to this browser',
    savedSyncedToast: cat?.byokSavedSyncedToast ?? 'Saved and synced to your account',
    syncEnabledToast: cat?.byokSyncEnabledToast ?? 'Encrypted account sync enabled',
    syncDisabledToast: cat?.byokSyncDisabledToast ?? 'Sync turned off and server ciphertext deleted; local keys kept',
    syncFailedToast: cat?.byokSyncFailedToast ?? 'Sync failed. Try again.',
    clearedToast: cat?.byokClearedToast ?? 'Cleared local catalog keys',
    clearedSyncedToast: cat?.byokClearedSyncedToast ?? 'Cleared local keys and deleted server ciphertext',
    localNote: cat?.byokLocalNote ?? 'Optional. Keys stay in this browser only and are never uploaded to the server unless encrypted sync is enabled above.',
    syncedNote: cat?.byokSyncedNote ?? 'Encrypted in your account and synced across signed-in devices. Turn sync off above to keep keys in this browser only.',
    clearBtn: cat?.byokClearBtn ?? 'Clear local keys',
    clearSyncedBtn: cat?.byokClearSyncedBtn ?? 'Clear local & synced keys',
  };

  return {
    setup: `    const TP_CATALOG_BYOK_KEY = 'tp-catalog-byok-v1';
    const TP_CATALOG_BYOK_FIELDS = ['bangumiToken', 'tmdbToken', 'omdbKey', 'googleBooksKey'];
    const TP_CATALOG_BYOK_STR = ${cfgJs(
      config,
      "{ get statusEmpty() { return TP_CFG.i18nStrings?.catalog?.byokStatusEmpty ?? 'Not configured'; }, get statusActive() { return TP_CFG.i18nStrings?.catalog?.byokStatusActive ?? 'Enabled locally: {providers}'; }, get statusActiveSynced() { return TP_CFG.i18nStrings?.catalog?.byokStatusActiveSynced ?? 'Enabled & synced: {providers}'; }, get savedToast() { return TP_CFG.i18nStrings?.catalog?.byokSavedToast ?? 'Saved to this browser'; }, get savedSyncedToast() { return TP_CFG.i18nStrings?.catalog?.byokSavedSyncedToast ?? 'Saved and synced to your account'; }, get syncEnabledToast() { return TP_CFG.i18nStrings?.catalog?.byokSyncEnabledToast ?? 'Encrypted account sync enabled'; }, get syncDisabledToast() { return TP_CFG.i18nStrings?.catalog?.byokSyncDisabledToast ?? 'Sync turned off and server ciphertext deleted; local keys kept'; }, get syncFailedToast() { return TP_CFG.i18nStrings?.catalog?.byokSyncFailedToast ?? 'Sync failed. Try again.'; }, get clearedToast() { return TP_CFG.i18nStrings?.catalog?.byokClearedToast ?? 'Cleared local catalog keys'; }, get clearedSyncedToast() { return TP_CFG.i18nStrings?.catalog?.byokClearedSyncedToast ?? 'Cleared local keys and deleted server ciphertext'; }, get localNote() { return TP_CFG.i18nStrings?.catalog?.byokLocalNote ?? 'Optional. Keys stay in this browser only and are never uploaded to the server unless encrypted sync is enabled above.'; }, get syncedNote() { return TP_CFG.i18nStrings?.catalog?.byokSyncedNote ?? 'Encrypted in your account and synced across signed-in devices. Turn sync off above to keep keys in this browser only.'; }, get clearBtn() { return TP_CFG.i18nStrings?.catalog?.byokClearBtn ?? 'Clear local keys'; }, get clearSyncedBtn() { return TP_CFG.i18nStrings?.catalog?.byokClearSyncedBtn ?? 'Clear local & synced keys'; } }",
      byokStrings,
    )};
    let tpCatalogByokHydratedHandle = '';
    let tpCatalogByokHydratePromise = null;

    const emptyCatalogByokObj = () => ({ bangumiToken: '', tmdbToken: '', omdbKey: '', googleBooksKey: '' });

    const normalizeCatalogByokObj = (raw) => {
      if (!raw || typeof raw !== 'object') return emptyCatalogByokObj();
      const tmdbRaw = typeof raw.tmdbToken === 'string' && raw.tmdbToken.trim()
        ? raw.tmdbToken
        : (typeof raw.tmdbKey === 'string' ? raw.tmdbKey : '');
      return {
        bangumiToken: typeof raw.bangumiToken === 'string' ? raw.bangumiToken.trim() : '',
        tmdbToken: tmdbRaw.trim(),
        omdbKey: typeof raw.omdbKey === 'string' ? raw.omdbKey.trim() : '',
        googleBooksKey: typeof raw.googleBooksKey === 'string' ? raw.googleBooksKey.trim() : '',
      };
    };

    const hasAnyCatalogByok = (keys) =>
      Boolean(keys && (keys.bangumiToken || keys.tmdbToken || keys.omdbKey || keys.googleBooksKey));

    const readCatalogByok = () => {
      try {
        if (typeof localStorage === 'undefined') return emptyCatalogByokObj();
        const raw = localStorage.getItem(TP_CATALOG_BYOK_KEY);
        if (!raw) return emptyCatalogByokObj();
        return normalizeCatalogByokObj(JSON.parse(raw));
      } catch (error) {
        console.warn('[touched.page] Catalog BYOK storage read fallback:', error);
        return emptyCatalogByokObj();
      }
    };

    const writeCatalogByok = (next) => {
      const clean = normalizeCatalogByokObj(next);
      try {
        if (typeof localStorage === 'undefined') return clean;
        if (!hasAnyCatalogByok(clean)) {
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

    const readCatalogByokInputs = (section) => normalizeCatalogByokObj({
      bangumiToken: section?.querySelector('[data-byok-input="bangumiToken"]')?.value || '',
      tmdbToken: section?.querySelector('[data-byok-input="tmdbToken"]')?.value || '',
      omdbKey: section?.querySelector('[data-byok-input="omdbKey"]')?.value || '',
      googleBooksKey: section?.querySelector('[data-byok-input="googleBooksKey"]')?.value || '',
    });

    const fillCatalogByokInputs = (section, keys) => {
      if (!section) return;
      TP_CATALOG_BYOK_FIELDS.forEach((field) => {
        const input = section.querySelector('[data-byok-input="' + field + '"]');
        if (input) input.value = keys[field] || '';
      });
    };

    const isCatalogByokSectionSynced = (section) => {
      const toggle = section ? section.querySelector('[data-byok-sync-toggle]') : null;
      if (toggle) return toggle.getAttribute('aria-checked') === 'true';
      return section ? section.getAttribute('data-byok-sync-enabled') === 'true' : false;
    };

    const setCatalogByokSyncState = (section, enabled) => {
      const val = Boolean(enabled);
      if (typeof TP_CFG === 'object' && TP_CFG) TP_CFG.catalogByokSyncEnabled = val;
      if (!section) return;
      section.setAttribute('data-byok-sync-enabled', val ? 'true' : 'false');
      const toggle = section.querySelector('[data-byok-sync-toggle]');
      if (toggle) toggle.setAttribute('aria-checked', val ? 'true' : 'false');
    };

    const syncCatalogByokUi = (section, keys, syncOverride) => {
      if (!section) return;
      if (typeof syncOverride === 'boolean') setCatalogByokSyncState(section, syncOverride);
      const synced = isCatalogByokSectionSynced(section);
      const activeNames = [];
      if (keys.bangumiToken) activeNames.push('Bangumi');
      if (keys.tmdbToken) activeNames.push('TMDB');
      if (keys.omdbKey) activeNames.push('IMDb');
      if (keys.googleBooksKey) activeNames.push('Google Books');
      const statusEl = section.querySelector('[data-byok-status]');
      if (statusEl) {
        const tpl = synced ? TP_CATALOG_BYOK_STR.statusActiveSynced : TP_CATALOG_BYOK_STR.statusActive;
        statusEl.textContent = activeNames.length
          ? tpl.replace('{providers}', activeNames.join(' · '))
          : TP_CATALOG_BYOK_STR.statusEmpty;
        statusEl.classList.toggle('is-ok', activeNames.length > 0);
      }
      const storageNoteEl = section.querySelector('[data-byok-storage-note]');
      if (storageNoteEl) {
        storageNoteEl.textContent = synced ? TP_CATALOG_BYOK_STR.syncedNote : TP_CATALOG_BYOK_STR.localNote;
      }
      const clearBtn = section.querySelector('[data-byok-clear]');
      if (clearBtn) {
        clearBtn.textContent = synced ? TP_CATALOG_BYOK_STR.clearSyncedBtn : TP_CATALOG_BYOK_STR.clearBtn;
        clearBtn.hidden = activeNames.length === 0 && !synced;
      }
    };

    const persistSyncedCatalogByok = async (keys) => {
      const res = await fetch('/api/me/catalog-keys', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
        body: JSON.stringify(keys),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json().catch((error) => {
        console.warn('[touched.page] Catalog BYOK PUT parse fallback:', error);
        return { ok: true, enabled: true };
      });
    };

    const deleteSyncedCatalogByok = async () => {
      const res = await fetch('/api/me/catalog-keys', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json().catch((error) => {
        console.warn('[touched.page] Catalog BYOK DELETE parse fallback:', error);
        return { ok: true, enabled: false };
      });
    };

    const ensureCatalogByokHydrated = async (force) => {
      const handle = typeof TP_CFG === 'object' && TP_CFG ? String(TP_CFG.currentUserHandle || '').trim() : '';
      const section = document.querySelector('[data-settings-catalog-byok]');
      const sectionSync = section ? section.getAttribute('data-byok-sync-enabled') === 'true' : false;
      const shouldSync = Boolean(handle && ((typeof TP_CFG === 'object' && TP_CFG && TP_CFG.catalogByokSyncEnabled) || sectionSync));
      if (!shouldSync) return readCatalogByok();
      if (!force && tpCatalogByokHydratedHandle === handle) return readCatalogByok();
      if (tpCatalogByokHydratePromise) return tpCatalogByokHydratePromise;
      tpCatalogByokHydratePromise = (async () => {
        try {
          const res = await fetch('/api/me/catalog-keys', {
            method: 'GET',
            credentials: 'same-origin',
            cache: 'no-store',
            headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
          });
          if (!res.ok) return readCatalogByok();
          const data = await res.json().catch((error) => {
            console.warn('[touched.page] Catalog BYOK hydrate JSON fallback:', error);
            return null;
          });
          const curSection = document.querySelector('[data-settings-catalog-byok]');
          if (data && data.enabled === true && data.keys && typeof data.keys === 'object') {
            const hydrated = writeCatalogByok(data.keys);
            tpCatalogByokHydratedHandle = handle;
            if (curSection) {
              fillCatalogByokInputs(curSection, hydrated);
              syncCatalogByokUi(curSection, hydrated, true);
            }
            return hydrated;
          }
          if (data && data.enabled === false) {
            tpCatalogByokHydratedHandle = '';
            const curLocal = readCatalogByok();
            if (curSection) syncCatalogByokUi(curSection, curLocal, false);
            else if (typeof TP_CFG === 'object' && TP_CFG) TP_CFG.catalogByokSyncEnabled = false;
            return curLocal;
          }
          return readCatalogByok();
        } catch (error) {
          console.warn('[touched.page] Catalog BYOK hydrate failed:', error);
          return readCatalogByok();
        } finally {
          tpCatalogByokHydratePromise = null;
        }
      })();
      return tpCatalogByokHydratePromise;
    };

    const initCatalogByokSettingsMount = () => {
      const section = document.querySelector('[data-settings-catalog-byok]');
      if (!section) return;
      const keys = readCatalogByok();
      fillCatalogByokInputs(section, keys);
      const serverSyncEnabled = section.getAttribute('data-byok-sync-enabled') === 'true';
      syncCatalogByokUi(section, keys, serverSyncEnabled);
      if (serverSyncEnabled) {
        void ensureCatalogByokHydrated(true);
      }
    };
`,
    clicks: {
      byok: `      const byokSyncToggle = e.target.closest('[data-byok-sync-toggle]');
      if (byokSyncToggle) {
        e.preventDefault();
        if (byokSyncToggle.disabled) return;
        const section = byokSyncToggle.closest('[data-settings-catalog-byok]');
        if (!section) return;
        const turningOn = byokSyncToggle.getAttribute('aria-checked') !== 'true';
        byokSyncToggle.disabled = true;
        const currentHandle = typeof TP_CFG === 'object' && TP_CFG ? String(TP_CFG.currentUserHandle || '').trim() : '';
        if (turningOn) {
          const saved = writeCatalogByok(readCatalogByokInputs(section));
          fillCatalogByokInputs(section, saved);
          persistSyncedCatalogByok(saved)
            .then(() => {
              tpCatalogByokHydratedHandle = currentHandle;
              syncCatalogByokUi(section, saved, true);
              if (typeof showToast === 'function') showToast({ message: TP_CATALOG_BYOK_STR.syncEnabledToast });
            })
            .catch((error) => {
              console.warn('[touched.page] Enable catalog BYOK sync failed:', error);
              syncCatalogByokUi(section, saved, false);
              if (typeof showToast === 'function') showToast({ message: TP_CATALOG_BYOK_STR.syncFailedToast, tone: 'error' });
            })
            .finally(() => { byokSyncToggle.disabled = false; });
        } else {
          const localKeys = readCatalogByok();
          deleteSyncedCatalogByok()
            .then(() => {
              tpCatalogByokHydratedHandle = '';
              syncCatalogByokUi(section, localKeys, false);
              if (typeof showToast === 'function') showToast({ message: TP_CATALOG_BYOK_STR.syncDisabledToast });
            })
            .catch((error) => {
              console.warn('[touched.page] Disable catalog BYOK sync failed:', error);
              syncCatalogByokUi(section, localKeys, true);
              if (typeof showToast === 'function') showToast({ message: TP_CATALOG_BYOK_STR.syncFailedToast, tone: 'error' });
            })
            .finally(() => { byokSyncToggle.disabled = false; });
        }
        return;
      }
      const byokSaveBtn = e.target.closest('[data-byok-save]');
      if (byokSaveBtn) {
        e.preventDefault();
        if (byokSaveBtn.disabled) return;
        const section = byokSaveBtn.closest('[data-settings-catalog-byok]');
        if (!section) return;
        const saved = writeCatalogByok(readCatalogByokInputs(section));
        fillCatalogByokInputs(section, saved);
        const synced = isCatalogByokSectionSynced(section);
        syncCatalogByokUi(section, saved);
        if (!synced) {
          if (typeof showToast === 'function') {
            showToast({ message: hasAnyCatalogByok(saved) ? TP_CATALOG_BYOK_STR.savedToast : TP_CATALOG_BYOK_STR.clearedToast });
          }
          return;
        }
        byokSaveBtn.disabled = true;
        const currentHandle = typeof TP_CFG === 'object' && TP_CFG ? String(TP_CFG.currentUserHandle || '').trim() : '';
        persistSyncedCatalogByok(saved)
          .then(() => {
            tpCatalogByokHydratedHandle = currentHandle;
            syncCatalogByokUi(section, saved, true);
            if (typeof showToast === 'function') showToast({ message: TP_CATALOG_BYOK_STR.savedSyncedToast });
          })
          .catch((error) => {
            console.warn('[touched.page] Save synced catalog BYOK failed:', error);
            if (typeof showToast === 'function') showToast({ message: TP_CATALOG_BYOK_STR.syncFailedToast, tone: 'error' });
          })
          .finally(() => { byokSaveBtn.disabled = false; });
        return;
      }
      const byokClearBtn = e.target.closest('[data-byok-clear]');
      if (byokClearBtn) {
        e.preventDefault();
        if (byokClearBtn.disabled) return;
        const section = byokClearBtn.closest('[data-settings-catalog-byok]');
        if (!section) return;
        const wasSynced = isCatalogByokSectionSynced(section);
        clearCatalogByok();
        const empty = emptyCatalogByokObj();
        fillCatalogByokInputs(section, empty);
        if (!wasSynced) {
          syncCatalogByokUi(section, empty, false);
          if (typeof showToast === 'function') showToast({ message: TP_CATALOG_BYOK_STR.clearedToast });
          return;
        }
        byokClearBtn.disabled = true;
        deleteSyncedCatalogByok()
          .then(() => {
            tpCatalogByokHydratedHandle = '';
            syncCatalogByokUi(section, empty, false);
            if (typeof showToast === 'function') showToast({ message: TP_CATALOG_BYOK_STR.clearedSyncedToast });
          })
          .catch((error) => {
            console.warn('[touched.page] Clear synced catalog BYOK failed:', error);
            syncCatalogByokUi(section, empty, true);
            if (typeof showToast === 'function') showToast({ message: TP_CATALOG_BYOK_STR.syncFailedToast, tone: 'error' });
          })
          .finally(() => { byokClearBtn.disabled = false; });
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
