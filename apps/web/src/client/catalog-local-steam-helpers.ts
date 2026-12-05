export const STEAM_OVERLAY_BATCH_SIZE = 50;

export function chunkSteamOverlayKeys(appIds: readonly string[], batchSize = STEAM_OVERLAY_BATCH_SIZE): string[][] {
  const safeSize = Math.max(1, Math.min(60, Math.floor(batchSize) || STEAM_OVERLAY_BATCH_SIZE));
  const seen = new Set<string>();
  const keys: string[] = [];
  for (const rawId of appIds) {
    const id = String(rawId || '').trim();
    if (!/^\d{1,10}$/.test(id) || id === '0') continue;
    const key = `steam:${id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    keys.push(key);
  }
  const chunks: string[][] = [];
  for (let i = 0; i < keys.length; i += safeSize) {
    chunks.push(keys.slice(i, i + safeSize));
  }
  return chunks;
}

export function buildSteamMaterializePayload(game: {
  appId: string;
  name: string;
  coverUrl?: string | null;
}) {
  const appId = String(game.appId || '').trim();
  const title = String(game.name || '').trim();
  const coverUrl = String(game.coverUrl || '').trim();
  return {
    namespace: 'steam',
    externalId: appId,
    title,
    mediaType: 'game' as const,
    canonicalUrl: `https://store.steampowered.com/app/${appId}/`,
    ...(coverUrl ? { coverUrl } : {}),
    isNsfw: false,
  };
}

export function formatSteamLastPlayed(unixSeconds?: number | null): string {
  const sec = Number(unixSeconds);
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const dt = new Date(sec * 1000);
  if (Number.isNaN(dt.getTime())) return '';
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const STEAM_SCAN_DEFAULTS = {
  triggerBtn: 'Scan local Steam library',
  sectionTitle: 'Local Steam library',
  scanning: 'Scanning local Steam folders…',
  rescanBtn: 'Rescan',
  pickFolderBtn: 'Choose folder',
  closeAria: 'Close Steam scan panel',
  tabUnimported: 'Not in library ({count})',
  tabInLibrary: 'In library ({count})',
  importAllBtn: 'Add all missing',
  stopImportBtn: 'Stop',
  progressTpl: 'Adding {done} / {total}…',
  lastPlayedTpl: 'Last played {date}',
  emptyNotFound: 'No installed games found in default Steam paths. You can choose a Steam library folder manually.',
  emptyAllImported: 'All {count} scanned games are already in your library.',
  emptyNoneInLibrary: 'None of the scanned games are in your library yet.',
  viewInLibraryBtn: 'View in library',
  scanFailed: 'Could not scan local Steam library. Try again.',
  metaRootsTpl: 'Scanned {roots} library folders · {total} games found',
  metaTruncatedTpl: 'Scanned {roots} library folders · {total} games found (showing first {shown})',
  batchDoneToast: 'Added {added} Steam games to your library',
  batchStoppedToast: 'Stopped after adding {added} games',
  batchQuotaToast: 'Daily new-work quota reached after adding {added} games. Resume later.',
  batchRateLimitToast: 'Rate limit reached after adding {added} games. Resume in a moment.',
  batchPartialErrorToast: 'Added {added} games; {failed} failed',
};

export function renderCatalogLocalSteamDomScript(): string {
  return `    const getDesktopSteamBridge = () => {
      const b = typeof window !== 'undefined' ? window.__TOUCHED_TAURI_BRIDGE__ : null;
      if (!b || typeof b !== 'object' || b.isDesktop === false) return null;
      return typeof b.scanLocalSteamLibrary === 'function' ? b : null;
    };

    const fmtSteamTpl = (tpl, vars) =>
      String(tpl || '').replace(/\\{([a-zA-Z0-9_]+)\\}/g, (_, k) => (vars && vars[k] !== undefined ? String(vars[k]) : ''));

    const formatSteamDate = (unixSec) => {
      const n = Number(unixSec);
      if (!Number.isFinite(n) || n <= 0) return '';
      const dt = new Date(n * 1000);
      if (Number.isNaN(dt.getTime())) return '';
      return dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0') + '-' + String(dt.getUTCDate()).padStart(2, '0');
    };

    const syncWorksSearchSteamUi = (root) => {
      if (!root) return;
      const i18nEl = root.querySelector('[data-ws-steam-i18n]');
      if (i18nEl && i18nEl.textContent) {
        try {
          const parsed = JSON.parse(i18nEl.textContent);
          if (parsed && typeof parsed === 'object') Object.assign(TP_STEAM_STR, parsed);
        } catch (error) {
          console.warn('[touched.page] Steam scanner i18n JSON parse fallback:', error);
        }
      }
      const trigger = root.querySelector('[data-ws-steam-trigger]');
      const section = root.querySelector('[data-ws-steam-section]');
      const bridge = getDesktopSteamBridge();
      const allowed = Boolean(bridge && root.getAttribute('data-ws-signed-in') === 'true');
      if (trigger) trigger.hidden = !allowed;
      if (!allowed && section) section.hidden = true;
      if (allowed && section) {
        const canPick = typeof bridge.pickSteamLibraryFolder === 'function';
        section.querySelectorAll('[data-ws-steam-pick-dir]').forEach((btn) => { btn.hidden = !canPick; });
      }
    };

    const updateSteamCountsAndControls = (root) => {
      const sec = root ? root.querySelector('[data-ws-steam-section]') : null;
      if (!sec) return;
      const unimportedCount = tpSteamState.games.filter((g) => !g.inLibrary).length;
      const inLibCount = tpSteamState.games.length - unimportedCount;
      const unimpTab = sec.querySelector('[data-ws-steam-tab="unimported"]');
      const inLibTab = sec.querySelector('[data-ws-steam-tab="in_library"]');
      if (unimpTab) {
        unimpTab.textContent = fmtSteamTpl(TP_STEAM_STR.tabUnimported, { count: unimportedCount });
        const act = tpSteamState.activeTab === 'unimported';
        unimpTab.classList.toggle('is-active', act);
        unimpTab.setAttribute('aria-pressed', String(act));
      }
      if (inLibTab) {
        inLibTab.textContent = fmtSteamTpl(TP_STEAM_STR.tabInLibrary, { count: inLibCount });
        const act = tpSteamState.activeTab === 'in_library';
        inLibTab.classList.toggle('is-active', act);
        inLibTab.setAttribute('aria-pressed', String(act));
      }
      const tabsWrap = sec.querySelector('[data-ws-steam-tabs]');
      if (tabsWrap) tabsWrap.hidden = tpSteamState.games.length === 0;
      const importAllBtn = sec.querySelector('[data-ws-steam-import-all]');
      if (importAllBtn) {
        importAllBtn.hidden = !tpSteamState.importing && unimportedCount === 0;
        importAllBtn.textContent = tpSteamState.importing ? TP_STEAM_STR.stopImportBtn : TP_STEAM_STR.importAllBtn;
        importAllBtn.disabled = tpSteamState.scanning;
      }
      const rescanBtn = sec.querySelector('[data-ws-steam-rescan]');
      if (rescanBtn) rescanBtn.disabled = tpSteamState.scanning || tpSteamState.importing;
      const bridge = getDesktopSteamBridge();
      const canPick = Boolean(bridge && typeof bridge.pickSteamLibraryFolder === 'function');
      sec.querySelectorAll('[data-ws-steam-pick-dir]').forEach((btn) => {
        btn.hidden = !canPick;
        btn.disabled = tpSteamState.scanning || tpSteamState.importing;
      });
    };

    const renderSteamScanRows = (root) => {
      const sec = root ? root.querySelector('[data-ws-steam-section]') : null;
      if (!sec) return;
      const listEl = sec.querySelector('[data-ws-steam-results]');
      const emptyEl = sec.querySelector('[data-ws-steam-empty]');
      const emptyTextEl = sec.querySelector('[data-ws-steam-empty-text]');
      const emptyPickBtn = sec.querySelector('[data-ws-steam-empty-pick]');
      const emptyViewInLibBtn = sec.querySelector('[data-ws-steam-view-in-lib]');
      const metaEl = sec.querySelector('[data-ws-steam-meta]');

      updateSteamCountsAndControls(root);
      if (metaEl) {
        if (tpSteamState.games.length > 0) {
          const tpl = tpSteamState.truncated ? TP_STEAM_STR.metaTruncatedTpl : TP_STEAM_STR.metaRootsTpl;
          metaEl.textContent = fmtSteamTpl(tpl, {
            roots: Math.max(1, tpSteamState.rootsCount),
            total: tpSteamState.totalFound || tpSteamState.games.length,
            shown: tpSteamState.games.length,
          });
          metaEl.hidden = false;
        } else {
          metaEl.hidden = true;
          metaEl.textContent = '';
        }
      }
      if (!listEl) return;
      const bridge = getDesktopSteamBridge();
      const canPick = Boolean(bridge && typeof bridge.pickSteamLibraryFolder === 'function');
      if (tpSteamState.games.length === 0) {
        listEl.innerHTML = '';
        if (emptyTextEl) emptyTextEl.textContent = TP_STEAM_STR.emptyNotFound;
        if (emptyPickBtn) emptyPickBtn.hidden = !canPick;
        if (emptyViewInLibBtn) emptyViewInLibBtn.hidden = true;
        if (emptyEl) emptyEl.hidden = false;
        return;
      }

      const visibleGames = tpSteamState.games.filter((g) => (
        tpSteamState.activeTab === 'unimported' ? !g.inLibrary : Boolean(g.inLibrary)
      ));
      if (visibleGames.length === 0) {
        listEl.innerHTML = '';
        if (emptyTextEl) {
          emptyTextEl.textContent = tpSteamState.activeTab === 'unimported'
            ? fmtSteamTpl(TP_STEAM_STR.emptyAllImported, { count: tpSteamState.games.length })
            : TP_STEAM_STR.emptyNoneInLibrary;
        }
        if (emptyPickBtn) emptyPickBtn.hidden = true;
        if (emptyViewInLibBtn) emptyViewInLibBtn.hidden = tpSteamState.activeTab !== 'unimported';
        if (emptyEl) emptyEl.hidden = false;
        return;
      }

      if (emptyEl) emptyEl.hidden = true;
      const steamMeta = TP_CATALOG_SOURCE_META.steam || { name: 'Steam', badge: { label: 'ST', bg: '#132E53', fg: '#FFFFFF', icon: 'steam' } };
      const steamBadgeHtml = '<span class="tp-catalog-source-badge" aria-hidden="true">' + renderSourceBadgeSvgClient(steamMeta.badge) + '</span>';
      const gameLabel = TP_CATALOG_MEDIA_LABELS.game || TP_CATALOG_STR.mediaGame || 'Games';

      listEl.innerHTML = visibleGames.map((g) => {
        const existingHref = g.existingPublicId ? ('/works/' + encodeURIComponent(g.existingPublicId)) : '';
        const storeHref = 'https://store.steampowered.com/app/' + encodeURIComponent(g.appId) + '/';
        const coverHtml = buildCatalogCoverWrapHtml({
          wrapClass: 'tp-ws-thumb-wrap', imgClass: 'tp-ws-thumb',
          coverUrl: g.coverUrl, coverFallbackUrl: g.coverFallbackUrl,
          isNsfw: Boolean(g.isNsfw), isSquareArtwork: false, title: g.name, subLabel: gameLabel, href: existingHref,
        });
        const titleEl = existingHref
          ? '<a href="' + escapeClientHtml(existingHref) + '" class="tp-catalog-item-title-link" data-steam-title-slot>' + escapeClientHtml(g.name) + '</a>'
          : '<span class="tp-catalog-item-title-text" data-steam-title-slot>' + escapeClientHtml(g.name) + '</span>';
        const playedDate = formatSteamDate(g.lastPlayed);
        const subParts = [playedDate ? fmtSteamTpl(TP_STEAM_STR.lastPlayedTpl, { date: playedDate }) : '', gameLabel].filter(Boolean);
        const subLineHtml = '<a href="' + escapeClientHtml(storeHref) + '" target="_blank" rel="noopener noreferrer" class="tp-catalog-source-link">'
          + steamBadgeHtml + '<span class="tp-catalog-source-link-name">Steam</span></a>'
          + (subParts.length ? '<span class="tp-catalog-sub-sep" aria-hidden="true">·</span><span class="tp-catalog-sub-text">' + escapeClientHtml(subParts.join(' · ')) + '</span>' : '');
        const actionHtml = g.inLibrary
          ? '<div class="tp-ws-action">' + (existingHref
            ? '<a href="' + escapeClientHtml(existingHref) + '" class="tp-add-work-added-tag tp-catalog-added-link" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</a>'
            : '<span class="tp-add-work-added-tag tp-catalog-added-link" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</span>') + '</div>'
          : '<div class="tp-ws-action"><button type="button" class="tp-btn-outline tp-btn-sm tp-catalog-materialize-btn" data-ws-steam-add="' + escapeClientHtml(g.appId) + '">' + escapeClientHtml(TP_CATALOG_STR.addBtn) + '</button></div>';
        return '<div class="tp-catalog-row" role="listitem" data-ws-steam-row="' + escapeClientHtml(g.appId) + '" data-catalog-namespace="steam">'
          + coverHtml
          + '<div class="tp-catalog-meta"><div class="tp-catalog-item-title-row">' + titleEl + '</div>'
          + '<div class="tp-catalog-item-sub">' + subLineHtml + '</div></div>'
          + actionHtml + '</div>';
      }).join('');
    };
`;
}
