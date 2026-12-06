export const STEAM_OVERLAY_BATCH_SIZE = 50;

export type LocalGameStore = 'steam' | 'gog' | 'epic';

const STEAM_ID_RE = /^\d{1,10}$/;
const GOG_ID_RE = /^\d{1,15}$/;
const EPIC_ID_RE = /^[A-Za-z0-9._-]{1,80}$/;

export function isValidLocalGameId(store: LocalGameStore, id: string): boolean {
  const s = String(id || '').trim();
  if (!s) return false;
  if (store === 'steam') return STEAM_ID_RE.test(s) && Number(s) > 0;
  if (store === 'gog') return GOG_ID_RE.test(s) && Number(s) > 0;
  return EPIC_ID_RE.test(s) && s !== '.' && s !== '..' && !s.includes('..') && /[A-Za-z0-9]/.test(s);
}

export function defaultCanonicalUrlForStore(store: LocalGameStore, externalId: string): string {
  const id = String(externalId || '').trim();
  if (store === 'steam') return `https://store.steampowered.com/app/${id}/`;
  if (store === 'gog') return `https://www.gog.com/en/game/${id}`;
  return `https://store.epicgames.com/p/${id}`;
}

export function chunkSteamOverlayKeys(appIds: readonly string[], batchSize = STEAM_OVERLAY_BATCH_SIZE): string[][] {
  return chunkLocalGameOverlayKeys(
    appIds.map((id) => ({ store: 'steam' as const, externalId: id })),
    batchSize,
  );
}

export function chunkLocalGameOverlayKeys(
  games: ReadonlyArray<{ store: string; externalId: string }>,
  batchSize = STEAM_OVERLAY_BATCH_SIZE,
): string[][] {
  const safeSize = Math.max(1, Math.min(60, Math.floor(batchSize) || STEAM_OVERLAY_BATCH_SIZE));
  const seen = new Set<string>();
  const keys: string[] = [];
  for (const item of games) {
    const store = String(item?.store || '').trim().toLowerCase() as LocalGameStore;
    if (store !== 'steam' && store !== 'gog' && store !== 'epic') continue;
    const id = String(item?.externalId || '').trim();
    if (!isValidLocalGameId(store, id)) continue;
    const key = `${store}:${id}`;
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

export function buildLocalGameMaterializePayload(game: {
  store: LocalGameStore;
  externalId: string;
  name: string;
  canonicalUrl?: string | null;
  coverUrl?: string | null;
}) {
  const store = game.store;
  const externalId = String(game.externalId || '').trim();
  const title = String(game.name || '').trim();
  const canonicalUrl = String(game.canonicalUrl || '').trim() || defaultCanonicalUrlForStore(store, externalId);
  const coverUrl = String(game.coverUrl || '').trim();
  return {
    namespace: store,
    externalId,
    title,
    mediaType: 'game' as const,
    canonicalUrl,
    ...(coverUrl ? { coverUrl } : {}),
    isNsfw: false,
  };
}

export function buildSteamMaterializePayload(game: {
  appId: string;
  name: string;
  coverUrl?: string | null;
}) {
  return buildLocalGameMaterializePayload({
    store: 'steam',
    externalId: game.appId,
    name: game.name,
    coverUrl: game.coverUrl,
  });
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
  triggerBtn: 'Scan local games',
  sectionTitle: 'Local games',
  scanning: 'Scanning local game folders…',
  rescanBtn: 'Rescan',
  pickFolderBtn: 'Choose folder',
  closeAria: 'Close local games panel',
  tabUnimported: 'Not in library ({count})',
  tabInLibrary: 'In library ({count})',
  storeAll: 'All',
  storeFilterAria: 'Filter by store',
  importAllBtn: 'Add all',
  importAllCountTpl: 'Add all ({count})',
  stopImportBtn: 'Stop',
  progressTpl: 'Adding {done} / {total}…',
  lastPlayedTpl: 'Last played {date}',
  emptyNotFound: 'No installed Steam, GOG, or Epic games found in default paths. You can choose a game library folder manually.',
  emptyAllImported: 'All {count} scanned games are already in your library.',
  emptyNoneInLibrary: 'None of the scanned games are in your library yet.',
  viewInLibraryBtn: 'View in library',
  scanFailed: 'Could not scan local games. Try again.',
  metaRootsTpl: 'Scanned {roots} library folders · {total} games found',
  metaTruncatedTpl: 'Scanned {roots} library folders · {total} games found (showing first {shown})',
  batchDoneToast: 'Added {added} local games to your library',
  batchStoppedToast: 'Stopped after adding {added} games',
  batchQuotaToast: 'Daily new-work quota reached after adding {added} games. Resume later.',
  batchRateLimitToast: 'Rate limit reached after adding {added} games. Resume in a moment.',
  batchPartialErrorToast: 'Added {added} games; {failed} failed',
};

export function renderCatalogLocalSteamDomScript(): string {
  return `    const TP_LOCAL_STORE_ORDER = ['steam', 'gog', 'epic'];
    const TP_LOCAL_STORE_LABELS = { steam: 'Steam', gog: 'GOG', epic: 'Epic' };
    const TP_LOCAL_STORE_FALLBACK_META = {
      steam: { name: 'Steam', badge: { label: 'ST', bg: '#132E53', fg: '#FFFFFF', icon: 'steam' } },
      gog: { name: 'GOG', badge: { label: 'GOG', bg: '#5C2D91', fg: '#FFFFFF', icon: 'game' } },
      epic: { name: 'Epic', badge: { label: 'EG', bg: '#18181B', fg: '#FFFFFF', icon: 'game' } },
    };

    const getDesktopSteamBridge = () => {
      const b = typeof window !== 'undefined' ? window.__TOUCHED_TAURI_BRIDGE__ : null;
      if (!b || typeof b !== 'object' || b.isDesktop === false) return null;
      return (typeof b.scanLocalGameLibraries === 'function' || typeof b.scanLocalSteamLibrary === 'function') ? b : null;
    };

    const isValidLocalStoreId = (store, id) => {
      const s = String(id || '').trim();
      if (!s) return false;
      if (store === 'steam') return /^\\d{1,10}$/.test(s) && Number(s) > 0;
      if (store === 'gog') return /^\\d{1,15}$/.test(s) && Number(s) > 0;
      if (store === 'epic') return /^[A-Za-z0-9._-]{1,80}$/.test(s) && s !== '.' && s !== '..' && !s.includes('..') && /[A-Za-z0-9]/.test(s);
      return false;
    };

    const defaultLocalCanonicalUrl = (store, id) => {
      if (store === 'steam') return 'https://store.steampowered.com/app/' + encodeURIComponent(id) + '/';
      if (store === 'gog') return 'https://www.gog.com/en/game/' + encodeURIComponent(id);
      return 'https://store.epicgames.com/p/' + encodeURIComponent(id);
    };

    const isVerifiedLocalStoreCoverUrl = (raw) => {
      const s = String(raw || '').trim();
      if (!s) return false;
      try {
        const u = new URL(s);
        if (u.protocol !== 'https:' || u.username || u.password) return false;
        const h = u.hostname.toLowerCase();
        return h.endsWith('.steamstatic.com') || h.endsWith('.gog-statics.com') || h === 'images.gog.com' || h.endsWith('.epicgames.com');
      } catch (error) {
        console.warn('[touched.page] Local game cover URL check skipped:', error);
        return false;
      }
    };

    const resolveLocalStoreBadgeMeta = (store) => {
      const fallback = TP_LOCAL_STORE_FALLBACK_META[store] || TP_LOCAL_STORE_FALLBACK_META.steam;
      const reg = typeof TP_CATALOG_SOURCE_META === 'object' && TP_CATALOG_SOURCE_META ? TP_CATALOG_SOURCE_META[store] : null;
      return {
        name: TP_LOCAL_STORE_LABELS[store] || (reg && reg.name) || fallback.name,
        badge: (reg && reg.badge) || fallback.badge,
      };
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

    const getStoreFilteredLocalGames = () => {
      const st = tpSteamState.activeStore || 'all';
      return st === 'all' ? tpSteamState.games : tpSteamState.games.filter((g) => g.store === st);
    };

    const getDiscoveredLocalStores = () => {
      const present = new Set(tpSteamState.games.map((g) => g.store));
      return TP_LOCAL_STORE_ORDER.filter((s) => present.has(s));
    };

    const syncWorksSearchSteamUi = (root) => {
      if (!root) return;
      const i18nEl = root.querySelector('[data-ws-steam-i18n]');
      if (i18nEl && i18nEl.textContent) {
        try {
          const parsed = JSON.parse(i18nEl.textContent);
          if (parsed && typeof parsed === 'object') Object.assign(TP_STEAM_STR, parsed);
        } catch (error) {
          console.warn('[touched.page] Local game scanner i18n JSON parse fallback:', error);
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

    const renderLocalStoreFilterChips = (sec) => {
      const chipsEl = sec ? sec.querySelector('[data-ws-steam-store-chips]') : null;
      if (!chipsEl) return;
      const stores = getDiscoveredLocalStores();
      if (stores.length < 2) {
        tpSteamState.activeStore = 'all';
        chipsEl.innerHTML = '';
        chipsEl.hidden = true;
        return;
      }
      if (tpSteamState.activeStore !== 'all' && !stores.includes(tpSteamState.activeStore)) {
        tpSteamState.activeStore = 'all';
      }
      const activeStore = tpSteamState.activeStore;
      const allActive = activeStore === 'all';
      const html = [
        '<button type="button" class="tp-catalog-source-chip' + (allActive ? ' is-active' : '') + '" data-ws-steam-store="all" aria-pressed="' + (allActive ? 'true' : 'false') + '">' + escapeClientHtml(TP_STEAM_STR.storeAll) + '</button>',
        ...stores.map((st) => {
          const meta = resolveLocalStoreBadgeMeta(st);
          const isAct = activeStore === st;
          return '<button type="button" class="tp-catalog-source-chip' + (isAct ? ' is-active' : '') + '" data-ws-steam-store="' + escapeClientHtml(st) + '" aria-pressed="' + (isAct ? 'true' : 'false') + '">'
            + renderSourceBadgeSvgClient(meta.badge) + '<span>' + escapeClientHtml(meta.name) + '</span></button>';
        }),
      ].join('');
      chipsEl.innerHTML = html;
      chipsEl.hidden = false;
    };

    const updateSteamCountsAndControls = (root) => {
      const sec = root ? root.querySelector('[data-ws-steam-section]') : null;
      if (!sec) return;
      renderLocalStoreFilterChips(sec);
      const scopedGames = getStoreFilteredLocalGames();
      const unimportedCount = scopedGames.filter((g) => !g.inLibrary).length;
      const inLibCount = scopedGames.length - unimportedCount;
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
      const controlsWrap = sec.querySelector('[data-ws-steam-controls]');
      if (controlsWrap) controlsWrap.hidden = tpSteamState.games.length === 0;
      const importAllBtn = sec.querySelector('[data-ws-steam-import-all]');
      if (importAllBtn) {
        importAllBtn.hidden = !tpSteamState.importing && unimportedCount === 0;
        importAllBtn.textContent = tpSteamState.importing
          ? TP_STEAM_STR.stopImportBtn
          : (unimportedCount > 0 && TP_STEAM_STR.importAllCountTpl
            ? fmtSteamTpl(TP_STEAM_STR.importAllCountTpl, { count: unimportedCount })
            : TP_STEAM_STR.importAllBtn);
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

      const scopedGames = getStoreFilteredLocalGames();
      const visibleGames = scopedGames.filter((g) => (
        tpSteamState.activeTab === 'unimported' ? !g.inLibrary : Boolean(g.inLibrary)
      ));
      if (visibleGames.length === 0) {
        listEl.innerHTML = '';
        if (emptyTextEl) {
          emptyTextEl.textContent = tpSteamState.activeTab === 'unimported'
            ? fmtSteamTpl(TP_STEAM_STR.emptyAllImported, { count: scopedGames.length })
            : TP_STEAM_STR.emptyNoneInLibrary;
        }
        if (emptyPickBtn) emptyPickBtn.hidden = true;
        if (emptyViewInLibBtn) emptyViewInLibBtn.hidden = tpSteamState.activeTab !== 'unimported';
        if (emptyEl) emptyEl.hidden = false;
        return;
      }

      if (emptyEl) emptyEl.hidden = true;
      const gameLabel = TP_CATALOG_MEDIA_LABELS.game || TP_CATALOG_STR.mediaGame || 'Games';

      listEl.innerHTML = visibleGames.map((g) => {
        const existingHref = g.existingPublicId ? ('/works/' + encodeURIComponent(g.existingPublicId)) : '';
        const storeMeta = resolveLocalStoreBadgeMeta(g.store);
        const badgeHtml = '<span class="tp-catalog-source-badge" aria-hidden="true">' + renderSourceBadgeSvgClient(storeMeta.badge) + '</span>';
        const rowIdAttr = g.store === 'steam' ? g.externalId : g.sourceKey;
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
        const subLineHtml = '<a href="' + escapeClientHtml(g.canonicalUrl) + '" target="_blank" rel="noopener noreferrer" class="tp-catalog-source-link">'
          + badgeHtml + '<span class="tp-catalog-source-link-name">' + escapeClientHtml(storeMeta.name) + '</span></a>'
          + (subParts.length ? '<span class="tp-catalog-sub-sep" aria-hidden="true">·</span><span class="tp-catalog-sub-text">' + escapeClientHtml(subParts.join(' · ')) + '</span>' : '');
        const actionHtml = g.inLibrary
          ? '<div class="tp-ws-action">' + (existingHref
            ? '<a href="' + escapeClientHtml(existingHref) + '" class="tp-add-work-added-tag tp-catalog-added-link" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</a>'
            : '<span class="tp-add-work-added-tag tp-catalog-added-link" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</span>') + '</div>'
          : '<div class="tp-ws-action"><button type="button" class="tp-btn-outline tp-btn-sm tp-catalog-materialize-btn" data-ws-steam-add="' + escapeClientHtml(rowIdAttr) + '" data-ws-game-add="' + escapeClientHtml(g.sourceKey) + '">' + escapeClientHtml(TP_CATALOG_STR.addBtn) + '</button></div>';
        return '<div class="tp-catalog-row" role="listitem" data-ws-steam-row="' + escapeClientHtml(rowIdAttr) + '" data-ws-game-key="' + escapeClientHtml(g.sourceKey) + '" data-catalog-namespace="' + escapeClientHtml(g.store) + '">'
          + coverHtml
          + '<div class="tp-catalog-meta"><div class="tp-catalog-item-title-row">' + titleEl + '</div>'
          + '<div class="tp-catalog-item-sub">' + subLineHtml + '</div></div>'
          + actionHtml + '</div>';
      }).join('');
    };
`;
}
