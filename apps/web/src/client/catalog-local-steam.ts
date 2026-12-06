import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';
import {
  STEAM_OVERLAY_BATCH_SIZE,
  STEAM_SCAN_DEFAULTS,
  renderCatalogLocalSteamDomScript,
} from './catalog-local-steam-helpers.js';

export {
  STEAM_OVERLAY_BATCH_SIZE,
  buildLocalGameMaterializePayload,
  buildSteamMaterializePayload,
  chunkLocalGameOverlayKeys,
  chunkSteamOverlayKeys,
  formatSteamLastPlayed,
  type LocalGameStore,
} from './catalog-local-steam-helpers.js';

export function renderCatalogLocalSteamScript(config: ClientScriptConfig, loginBase: string): {
  setup: string;
  click: string;
  mountHook: string;
} {
  const loginBaseExpr = cfgJs(config, "(TP_CFG.loginPath || '/login') + '?returnTo='", loginBase);

  const setup = `    const TP_STEAM_STR = Object.assign({}, ${JSON.stringify(STEAM_SCAN_DEFAULTS)});
    const tpSteamState = {
      games: [], rootsCount: 0, totalFound: 0, truncated: false,
      activeTab: 'unimported', activeStore: 'all', customDir: '', scanSeq: 0,
      scanning: false, importing: false, importCancelled: false,
    };
${renderCatalogLocalSteamDomScript()}
    const resolveSteamRowCoverUrl = (game, row) => {
      const img = row ? row.querySelector('img[data-catalog-cover]') : null;
      const step = img ? (img.getAttribute('data-fallback-step') || '0') : '0';
      const resolved = img ? (img.getAttribute('data-resolved-cover-url') || '') : '';
      let chosen = '';
      if (step === '1' && resolved) chosen = resolved;
      else if (step === '2') chosen = '';
      else chosen = game.coverUrl || '';
      return chosen && isVerifiedLocalStoreCoverUrl(chosen) ? chosen : undefined;
    };

    const normalizeScannedLocalGames = (rawGames) => {
      const normalized = [];
      const seenKeys = new Set();
      for (const item of Array.isArray(rawGames) ? rawGames : []) {
        if (!item || typeof item !== 'object') continue;
        const rawStore = String(item.store || (item.appId ? 'steam' : '')).trim().toLowerCase();
        const store = rawStore === 'epicgames' ? 'epic' : rawStore;
        if (store !== 'steam' && store !== 'gog' && store !== 'epic') continue;
        const externalId = String(item.externalId || item.appId || '').trim();
        const launchId = String(item.launchId || externalId).trim();
        const name = String(item.name || '').trim();
        if (!isValidLocalStoreId(store, externalId) || !name) continue;
        const sourceKey = store + ':' + externalId;
        if (seenKeys.has(sourceKey)) continue;
        seenKeys.add(sourceKey);

        const rawCanonical = String(item.canonicalUrl || '').trim();
        const canonicalUrl = rawCanonical || defaultLocalCanonicalUrl(store, externalId);
        const rawCover = String(item.coverUrl || '').trim();
        const defaultSteamCover = store === 'steam'
          ? ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' + externalId + '/library_600x900_2x.jpg')
          : '';
        const coverUrl = isVerifiedLocalStoreCoverUrl(rawCover) ? rawCover : defaultSteamCover;
        const coverFallbackUrl = store === 'steam'
          ? ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' + externalId + '/library_600x900.jpg')
          : '';
        const cachedMat = tpCatalogMaterialized.get(sourceKey);
        normalized.push({
          store,
          externalId,
          launchId: isValidLocalStoreId(store, launchId) ? launchId : externalId,
          appId: store === 'steam' ? externalId : '',
          sourceKey,
          name,
          canonicalUrl,
          lastPlayed: Number(item.lastPlayed) > 0 ? Number(item.lastPlayed) : 0,
          sizeOnDisk: Number(item.sizeOnDisk) > 0 ? Number(item.sizeOnDisk) : 0,
          coverUrl,
          coverFallbackUrl,
          inLibrary: Boolean(cachedMat && cachedMat.inLibrary),
          existingPublicId: (cachedMat && cachedMat.existingPublicId) || '',
          isNsfw: false,
        });
      }
      return normalized;
    };

    const materializeSteamGame = async (root, game, row) => {
      const btn = row ? row.querySelector('[data-ws-steam-add]') : null;
      if (btn) { btn.disabled = true; btn.textContent = TP_CATALOG_STR.addingBtn; }
      const coverUrl = resolveSteamRowCoverUrl(game, row);
      const payload = {
        namespace: game.store,
        externalId: game.externalId,
        title: game.name,
        mediaType: 'game',
        canonicalUrl: game.canonicalUrl || defaultLocalCanonicalUrl(game.store, game.externalId),
        ...(coverUrl ? { coverUrl } : {}),
        isNsfw: false,
      };
      const res = await fetch('/works/catalog-materialize', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        location.href = ${loginBaseExpr} + encodeURIComponent(location.pathname + location.search);
        return { ok: false, status: 401, error: 'unauthorized' };
      }
      const data = await res.json().catch((error) => {
        console.warn('[touched.page] Local game materialize JSON parse fallback:', error);
        return null;
      });
      if (!res.ok || !data || !data.ok) {
        if (btn) { btn.disabled = false; btn.textContent = TP_CATALOG_STR.addBtn; }
        return { ok: false, status: res.status, error: (data && data.error) || TP_CATALOG_STR.materializeFailed };
      }
      const createdId = data.publicId || data.workId || (data.work && data.work.id) || '';
      const targetHref = data.canonicalPath || (createdId ? ('/works/' + encodeURIComponent(createdId)) : '/works/search');
      game.inLibrary = true;
      if (createdId) game.existingPublicId = createdId;
      tpCatalogMaterialized.set(game.sourceKey, { existingPublicId: createdId, inLibrary: true });
      if (btn) btn.replaceWith(makeAddedBadgeLink(targetHref));
      const titleSlot = row ? row.querySelector('[data-steam-title-slot]') : null;
      if (titleSlot && titleSlot.tagName !== 'A') {
        const link = document.createElement('a');
        link.href = targetHref; link.className = 'tp-catalog-item-title-link';
        link.setAttribute('data-steam-title-slot', ''); link.textContent = titleSlot.textContent || game.name;
        titleSlot.replaceWith(link);
      }
      updateSteamCountsAndControls(root);
      return { ok: true, status: res.status, href: targetHref };
    };

    const runLocalSteamScan = async (root, customDir) => {
      const bridge = getDesktopSteamBridge();
      if (!bridge || !root || root.getAttribute('data-ws-signed-in') !== 'true') return;
      const sec = root.querySelector('[data-ws-steam-section]');
      if (!sec) return;
      tpSteamState.importCancelled = true; tpSteamState.importing = false;
      const mySeq = ++tpSteamState.scanSeq;
      tpSteamState.scanning = true;
      if (customDir !== undefined) tpSteamState.customDir = String(customDir || '');

      sec.hidden = false;
      const loadingEl = sec.querySelector('[data-ws-steam-loading]');
      const resultsEl = sec.querySelector('[data-ws-steam-results]');
      const emptyEl = sec.querySelector('[data-ws-steam-empty]');
      const progressEl = sec.querySelector('[data-ws-steam-progress]');
      if (loadingEl) loadingEl.hidden = false;
      if (resultsEl) resultsEl.innerHTML = '';
      if (emptyEl) emptyEl.hidden = true;
      if (progressEl) progressEl.hidden = true;
      updateSteamCountsAndControls(root);

      try {
        const dirArg = tpSteamState.customDir || null;
        const scanned = typeof bridge.scanLocalGameLibraries === 'function'
          ? await bridge.scanLocalGameLibraries(dirArg)
          : await bridge.scanLocalSteamLibrary(dirArg);
        if (mySeq !== tpSteamState.scanSeq) return;
        const normalized = normalizeScannedLocalGames(scanned && scanned.games);

        if (!dirArg && typeof window.__tpSyncInstalledGamesFromScan === 'function') {
          window.__tpSyncInstalledGamesFromScan(normalized);
        }

        for (let i = 0; i < normalized.length; i += ${STEAM_OVERLAY_BATCH_SIZE}) {
          if (mySeq !== tpSteamState.scanSeq) return;
          const slice = normalized.slice(i, i + ${STEAM_OVERLAY_BATCH_SIZE});
          const keys = slice.map((g) => g.sourceKey);
          const ovRes = await fetch('/works/catalog-overlay', {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
            body: JSON.stringify({ keys }),
          });
          if (mySeq !== tpSteamState.scanSeq) return;
          if (ovRes.status === 401) {
            location.href = ${loginBaseExpr} + encodeURIComponent(location.pathname + location.search);
            return;
          }
          if (ovRes.ok) {
            const ovData = await ovRes.json().catch((error) => {
              console.warn('[touched.page] Local game overlay JSON parse fallback:', error);
              return null;
            });
            const overlay = ovData && ovData.overlay && typeof ovData.overlay === 'object' ? ovData.overlay : null;
            if (overlay) {
              for (const g of slice) {
                const hit = overlay[g.sourceKey];
                if (!hit) continue;
                if (hit.existingPublicId || hit.existingWorkId) g.existingPublicId = String(hit.existingPublicId || hit.existingWorkId);
                if (hit.inLibrary) g.inLibrary = true;
                if (hit.personalTitle) g.name = String(hit.personalTitle);
                if (hit.personalCoverUrl) { g.coverUrl = String(hit.personalCoverUrl); g.coverFallbackUrl = ''; }
                if (hit.isNsfw) g.isNsfw = true;
              }
            }
          }
        }

        if (mySeq !== tpSteamState.scanSeq) return;
        tpSteamState.games = normalized;
        tpSteamState.activeStore = 'all';
        tpSteamState.rootsCount = Array.isArray(scanned && scanned.rootsScanned) ? scanned.rootsScanned.length : 0;
        tpSteamState.totalFound = Number(scanned && scanned.totalFound) || normalized.length;
        tpSteamState.truncated = Boolean(scanned && scanned.truncated);
        const unimpCount = normalized.filter((g) => !g.inLibrary).length;
        tpSteamState.activeTab = unimpCount > 0 || normalized.length === 0 ? 'unimported' : 'in_library';
      } catch (error) {
        if (mySeq !== tpSteamState.scanSeq) return;
        console.warn('[touched.page] Local games scan failed:', error);
        tpSteamState.games = []; tpSteamState.activeStore = 'all'; tpSteamState.rootsCount = 0; tpSteamState.totalFound = 0; tpSteamState.truncated = false;
        if (typeof showToast === 'function') showToast({ message: TP_STEAM_STR.scanFailed, tone: 'error' });
      } finally {
        if (mySeq === tpSteamState.scanSeq) {
          tpSteamState.scanning = false;
          if (loadingEl) loadingEl.hidden = true;
          renderSteamScanRows(root);
        }
      }
    };

    const runSequentialSteamImportAll = async (root) => {
      if (tpSteamState.importing) { tpSteamState.importCancelled = true; return; }
      const sec = root ? root.querySelector('[data-ws-steam-section]') : null;
      if (!sec || tpSteamState.scanning) return;
      const queue = getStoreFilteredLocalGames().filter((g) => !g.inLibrary);
      if (!queue.length) return;

      tpSteamState.importing = true; tpSteamState.importCancelled = false;
      if (tpSteamState.activeTab !== 'unimported') { tpSteamState.activeTab = 'unimported'; renderSteamScanRows(root); }
      else updateSteamCountsAndControls(root);

      const progressEl = sec.querySelector('[data-ws-steam-progress]');
      const progressLabel = sec.querySelector('[data-ws-steam-progress-label]');
      const progressFill = sec.querySelector('[data-ws-steam-progress-fill]');
      const total = queue.length;
      let done = 0, added = 0, failed = 0, stopReason = 'done';
      const syncProgress = () => {
        if (progressLabel) progressLabel.textContent = fmtSteamTpl(TP_STEAM_STR.progressTpl, { done, total });
        if (progressFill) progressFill.style.width = Math.round((done / Math.max(1, total)) * 100) + '%';
      };
      if (progressEl) progressEl.hidden = false;
      syncProgress();

      const delayMs = typeof window.__TP_STEAM_IMPORT_DELAY_MS__ === 'number'
        ? Math.max(0, window.__TP_STEAM_IMPORT_DELAY_MS__) : 150;

      for (const game of queue) {
        if (tpSteamState.importCancelled) { stopReason = 'cancelled'; break; }
        const row = Array.from(sec.querySelectorAll('[data-ws-game-key]')).find(
          (el) => el.getAttribute('data-ws-game-key') === game.sourceKey,
        ) || null;
        try {
          const outcome = await materializeSteamGame(root, game, row);
          if (outcome.status === 401) return;
          if (outcome.ok) added += 1;
          else if (outcome.status === 429) {
            stopReason = String(outcome.error || '').includes('unsigned_new_work_daily_limit') ? 'quota' : 'rate_limit';
            break;
          } else failed += 1;
        } catch (error) {
          console.warn('[touched.page] Local game batch materialize failed:', error);
          failed += 1;
        }
        done += 1;
        syncProgress();
        if (!tpSteamState.importCancelled && done < total && delayMs > 0) {
          await new Promise((r) => setTimeout(r, delayMs));
        }
      }

      tpSteamState.importing = false; tpSteamState.importCancelled = false;
      if (progressEl) progressEl.hidden = true;
      updateSteamCountsAndControls(root);
      if (added > 0 && typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();

      if (typeof showToast === 'function') {
        if (stopReason === 'quota') showToast({ message: fmtSteamTpl(TP_STEAM_STR.batchQuotaToast, { added }), tone: 'error' });
        else if (stopReason === 'rate_limit') showToast({ message: fmtSteamTpl(TP_STEAM_STR.batchRateLimitToast, { added }), tone: 'error' });
        else if (stopReason === 'cancelled') showToast({ message: fmtSteamTpl(TP_STEAM_STR.batchStoppedToast, { added }), tone: 'info' });
        else if (failed > 0) showToast({ message: fmtSteamTpl(TP_STEAM_STR.batchPartialErrorToast, { added, failed }), tone: 'error' });
        else if (added > 0) showToast({ message: fmtSteamTpl(TP_STEAM_STR.batchDoneToast, { added }) });
      }
    };
`;

  const click = `      const wsSteamTrigger = e.target.closest('[data-ws-steam-trigger]');
      if (wsSteamTrigger) {
        e.preventDefault();
        const root = wsSteamTrigger.closest('[data-works-search-page]');
        if (root) void runLocalSteamScan(root);
        return;
      }
      const wsSteamRescan = e.target.closest('[data-ws-steam-rescan]');
      if (wsSteamRescan) {
        e.preventDefault();
        const root = wsSteamRescan.closest('[data-works-search-page]');
        if (root) void runLocalSteamScan(root);
        return;
      }
      const wsSteamPickDir = e.target.closest('[data-ws-steam-pick-dir]');
      if (wsSteamPickDir) {
        e.preventDefault();
        const root = wsSteamPickDir.closest('[data-works-search-page]');
        const bridge = getDesktopSteamBridge();
        if (!root || !bridge || typeof bridge.pickSteamLibraryFolder !== 'function') return;
        Promise.resolve(bridge.pickSteamLibraryFolder())
          .then((picked) => { const cleaned = typeof picked === 'string' ? picked.trim() : ''; if (cleaned) void runLocalSteamScan(root, cleaned); })
          .catch((error) => {
            console.warn('[touched.page] Game library folder picker failed:', error);
            if (typeof showToast === 'function') showToast({ message: TP_STEAM_STR.scanFailed, tone: 'error' });
          });
        return;
      }
      const wsSteamClose = e.target.closest('[data-ws-steam-close]');
      if (wsSteamClose) {
        e.preventDefault();
        tpSteamState.scanSeq += 1; tpSteamState.scanning = false; tpSteamState.importCancelled = true;
        const sec = wsSteamClose.closest('[data-ws-steam-section]');
        if (sec) sec.hidden = true;
        return;
      }
      const wsSteamStoreChip = e.target.closest('[data-ws-steam-store]');
      if (wsSteamStoreChip) {
        e.preventDefault();
        const root = wsSteamStoreChip.closest('[data-works-search-page]');
        const nextStore = String(wsSteamStoreChip.getAttribute('data-ws-steam-store') || 'all').trim().toLowerCase();
        if (root && tpSteamState.activeStore !== nextStore) {
          tpSteamState.activeStore = nextStore;
          renderSteamScanRows(root);
        }
        return;
      }
      const wsSteamTab = e.target.closest('[data-ws-steam-tab]');
      if (wsSteamTab) {
        e.preventDefault();
        const root = wsSteamTab.closest('[data-works-search-page]');
        const nextTab = wsSteamTab.getAttribute('data-ws-steam-tab') === 'in_library' ? 'in_library' : 'unimported';
        if (root && tpSteamState.activeTab !== nextTab) { tpSteamState.activeTab = nextTab; renderSteamScanRows(root); }
        return;
      }
      const wsSteamViewInLib = e.target.closest('[data-ws-steam-view-in-lib]');
      if (wsSteamViewInLib) {
        e.preventDefault();
        const root = wsSteamViewInLib.closest('[data-works-search-page]');
        if (root) { tpSteamState.activeTab = 'in_library'; renderSteamScanRows(root); }
        return;
      }
      const wsSteamImportAll = e.target.closest('[data-ws-steam-import-all]');
      if (wsSteamImportAll) {
        e.preventDefault();
        const root = wsSteamImportAll.closest('[data-works-search-page]');
        if (root) void runSequentialSteamImportAll(root);
        return;
      }
      const wsSteamAdd = e.target.closest('[data-ws-steam-add]');
      if (wsSteamAdd) {
        e.preventDefault();
        if (wsSteamAdd.disabled) return;
        const root = wsSteamAdd.closest('[data-works-search-page]');
        const gameKey = wsSteamAdd.getAttribute('data-ws-game-add') || '';
        const legacyId = wsSteamAdd.getAttribute('data-ws-steam-add') || '';
        const game = tpSteamState.games.find((g) => (gameKey && g.sourceKey === gameKey) || g.appId === legacyId || g.sourceKey === legacyId);
        if (!root || !game) return;
        const row = wsSteamAdd.closest('[data-ws-steam-row]');
        materializeSteamGame(root, game, row)
          .then((outcome) => {
            if (!outcome || outcome.status === 401) return;
            if (outcome.ok) {
              if (typeof showToast === 'function') showToast({ message: TP_CATALOG_STR.addedToast, actionLabel: TP_CATALOG_STR.openWorkCta, actionHref: outcome.href });
              if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            } else if (typeof showToast === 'function') {
              showToast({ message: outcome.error || TP_CATALOG_STR.materializeFailed, tone: 'error' });
            }
          })
          .catch((error) => {
            console.warn('[touched.page] Single local game materialize failed:', error);
            if (typeof showToast === 'function') showToast({ message: TP_CATALOG_STR.materializeFailed, tone: 'error' });
          });
        return;
      }
`;

  const mountHook = `      tpSteamState.scanSeq += 1; tpSteamState.scanning = false;
      tpSteamState.importCancelled = true; tpSteamState.importing = false;
      syncWorksSearchSteamUi(root);
`;

  return { setup, click, mountHook };
}
