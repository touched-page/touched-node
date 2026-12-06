import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';
import { SHELF_PICKER_DEFAULTS, renderCatalogShelfPickerDomScript } from './catalog-shelf-picker-dom.js';
import { renderCatalogShelfPickerFetchScript } from './catalog-shelf-picker-fetch.js';

export {
  SHELF_OVERLAY_BATCH_SIZE,
  SHELF_PAGE_SIZE,
  buildShelfMaterializePayload,
  filterShelfItems,
  isVerifiedShelfCoverUrl,
  normalizeShelfUsername,
  parseAnilistCollectionPage,
  parseBangumiCollectionsPage,
  type ShelfItem,
  type ShelfLibraryTab,
  type ShelfScoreMode,
  type ShelfSourceId,
} from './catalog-shelf-picker-parsers.js';

export function renderCatalogShelfPickerScript(config: ClientScriptConfig, loginBase: string): {
  setup: string;
  click: string;
  submit: string;
  mountHook: string;
} {
  const loginBaseExpr = cfgJs(config, "(TP_CFG.loginPath || '/login') + '?returnTo='", loginBase);

  const setup = `    const TP_SHELF_STR = Object.assign({}, ${JSON.stringify(SHELF_PICKER_DEFAULTS)});
    const TP_SHELF_TIMEOUT_MS = 20000;
    const tpShelfState = {
      source: 'bangumi',
      loadedSource: 'bangumi',
      loadedUser: '',
      items: [],
      seenKeys: new Set(),
      total: 0,
      bgmOffset: 0,
      alChunk: 1,
      alHasNextAnime: true,
      alHasNextManga: true,
      hasMore: false,
      hasLoadedOnce: false,
      scoreMode: 'high',
      activeTab: 'unimported',
      loading: false,
      loadingMore: false,
      errorText: '',
      seq: 0,
      abortCtrl: null,
    };
${renderCatalogShelfPickerDomScript()}${renderCatalogShelfPickerFetchScript(loginBaseExpr)}
    const loadExternalShelfPage = async (root, append) => {
      if (!root || root.getAttribute('data-ws-signed-in') !== 'true') return;
      const sec = root.querySelector('[data-ws-shelf-section]');
      if (!sec) return;
      const input = sec.querySelector('[data-ws-shelf-username]');
      const activeSource = append ? tpShelfState.loadedSource : tpShelfState.source;
      const username = append
        ? tpShelfState.loadedUser
        : normalizeShelfUsernameClient(activeSource, input ? input.value : '');
      if (!username) {
        tpShelfState.errorText = TP_SHELF_STR.usernameRequired;
        renderShelfRows(root);
        if (input) input.focus();
        return;
      }

      abortQuietly(tpShelfState.abortCtrl, 'Shelf picker');
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      tpShelfState.abortCtrl = ctrl;
      const mySeq = ++tpShelfState.seq;
      tpShelfState.loading = true;
      tpShelfState.loadingMore = Boolean(append);
      tpShelfState.errorText = '';

      const loadingEl = sec.querySelector('[data-ws-shelf-loading]');
      const resultsEl = sec.querySelector('[data-ws-shelf-results]');
      const emptyEl = sec.querySelector('[data-ws-shelf-empty]');
      if (!append) {
        tpShelfState.loadedSource = activeSource;
        tpShelfState.loadedUser = username;
        tpShelfState.items = [];
        tpShelfState.seenKeys = new Set();
        tpShelfState.total = 0;
        tpShelfState.bgmOffset = 0;
        tpShelfState.alChunk = 1;
        tpShelfState.alHasNextAnime = true;
        tpShelfState.alHasNextManga = true;
        tpShelfState.hasMore = false;
        tpShelfState.hasLoadedOnce = false;
        tpShelfState.scoreMode = 'high';
        tpShelfState.activeTab = 'unimported';
        if (loadingEl) loadingEl.hidden = false;
        if (resultsEl) resultsEl.innerHTML = '';
        if (emptyEl) emptyEl.hidden = true;
      }
      updateShelfControls(root);

      try {
        const locale = resolveCatalogLocale();
        let fresh = [];
        if (activeSource === 'bangumi') {
          const page = await fetchBangumiShelfPageClient(username, tpShelfState.bgmOffset, locale, ctrl ? ctrl.signal : undefined);
          if (mySeq !== tpShelfState.seq) return;
          tpShelfState.total = page.total;
          tpShelfState.bgmOffset = page.nextOffset;
          tpShelfState.hasMore = page.hasMore;
          fresh = page.items;
        } else {
          const page = await fetchAnilistShelfPageClient(
            username,
            tpShelfState.alChunk,
            tpShelfState.alHasNextAnime,
            tpShelfState.alHasNextManga,
            locale,
            ctrl ? ctrl.signal : undefined,
          );
          if (mySeq !== tpShelfState.seq) return;
          tpShelfState.alChunk += 1;
          tpShelfState.alHasNextAnime = page.hasNextAnime;
          tpShelfState.alHasNextManga = page.hasNextManga;
          tpShelfState.hasMore = page.hasMore;
          fresh = page.items;
        }

        const deduped = [];
        for (const it of fresh) {
          if (tpShelfState.seenKeys.has(it.sourceKey)) {
            const existing = tpShelfState.items.find((x) => x.sourceKey === it.sourceKey);
            if (existing && it.userScore > existing.userScore) {
              existing.userScore = it.userScore;
              existing.isHighScore = it.isHighScore;
            }
            continue;
          }
          tpShelfState.seenKeys.add(it.sourceKey);
          deduped.push(it);
        }
        if (deduped.length > 0) {
          await overlayShelfItemsBatch(deduped, ctrl ? ctrl.signal : undefined);
          if (mySeq !== tpShelfState.seq) return;
          tpShelfState.items.push(...deduped);
        }
        tpShelfState.hasLoadedOnce = true;
      } catch (error) {
        if (mySeq !== tpShelfState.seq || (error && error.name === 'AbortError')) return;
        console.warn('[touched.page] External shelf fetch failed:', error);
        if (!append) {
          tpShelfState.items = [];
          tpShelfState.seenKeys = new Set();
          tpShelfState.hasMore = false;
          tpShelfState.errorText = error && error.code === 'SHELF_NOT_FOUND'
            ? TP_SHELF_STR.notFound : TP_SHELF_STR.fetchFailed;
        } else if (typeof showToast === 'function') {
          showToast({ message: TP_SHELF_STR.fetchFailed, tone: 'error' });
        }
      } finally {
        if (mySeq === tpShelfState.seq) {
          tpShelfState.loading = false;
          tpShelfState.loadingMore = false;
          if (loadingEl) loadingEl.hidden = true;
          renderShelfRows(root);
        }
      }
    };

    const materializeShelfItem = async (root, item, row) => {
      const btn = row ? row.querySelector('[data-ws-shelf-add]') : null;
      if (btn) { btn.disabled = true; btn.textContent = TP_CATALOG_STR.addingBtn; }
      const img = row ? row.querySelector('img[data-catalog-cover]') : null;
      const step = img ? (img.getAttribute('data-fallback-step') || '0') : '0';
      const resolved = img ? (img.getAttribute('data-resolved-cover-url') || '') : '';
      let chosenCover = '';
      if (step === '1' && resolved) chosenCover = resolved;
      else if (step === '2') chosenCover = '';
      else chosenCover = item.coverUrl || '';
      const safeCover = chosenCover && isVerifiedShelfCoverClient(item.source, chosenCover) ? chosenCover : undefined;
      const payload = {
        namespace: item.namespace,
        externalId: item.externalId,
        title: item.title,
        ...(item.altTitles && Object.keys(item.altTitles).length ? { altTitles: item.altTitles } : {}),
        mediaType: item.mediaType,
        ...(item.subtype ? { subtype: item.subtype } : {}),
        ...(item.releaseYear ? { releaseYear: item.releaseYear } : {}),
        ...(safeCover ? { coverUrl: safeCover } : {}),
        canonicalUrl: item.canonicalUrl,
        isNsfw: Boolean(item.isNsfw),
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
        console.warn('[touched.page] Shelf materialize JSON parse fallback:', error);
        return null;
      });
      if (!res.ok || !data || !data.ok) {
        if (btn) { btn.disabled = false; btn.textContent = TP_CATALOG_STR.addBtn; }
        const rawErr = String((data && data.error) || '');
        const msg = res.status === 429 && rawErr.includes('unsigned_new_work_daily_limit')
          ? TP_SHELF_STR.quotaReachedToast
          : (rawErr || TP_CATALOG_STR.materializeFailed);
        return { ok: false, status: res.status, error: msg };
      }
      const createdId = data.publicId || data.workId || (data.work && data.work.id) || '';
      const targetHref = data.canonicalPath || (createdId ? ('/works/' + encodeURIComponent(createdId)) : '/works/search');
      item.inLibrary = true;
      if (createdId) item.existingPublicId = createdId;
      tpCatalogMaterialized.set(item.sourceKey, { existingPublicId: createdId, inLibrary: true });
      if (btn) btn.replaceWith(makeAddedBadgeLink(targetHref));
      const titleSlot = row ? row.querySelector('[data-shelf-title-slot]') : null;
      if (titleSlot && titleSlot.tagName !== 'A') {
        const link = document.createElement('a');
        link.href = targetHref; link.className = 'tp-catalog-item-title-link';
        link.setAttribute('data-shelf-title-slot', ''); link.textContent = titleSlot.textContent || item.title;
        titleSlot.replaceWith(link);
      }
      updateShelfControls(root);
      return { ok: true, status: res.status, href: targetHref };
    };
`;

  const click = `      const wsShelfTrigger = e.target.closest('[data-ws-shelf-trigger]');
      if (wsShelfTrigger) {
        e.preventDefault();
        const root = wsShelfTrigger.closest('[data-works-search-page]');
        const sec = root ? root.querySelector('[data-ws-shelf-section]') : null;
        if (!root || !sec) return;
        const opening = sec.hidden;
        sec.hidden = !opening;
        wsShelfTrigger.classList.toggle('is-active', opening);
        wsShelfTrigger.setAttribute('aria-expanded', String(opening));
        if (opening) {
          const steamSec = root.querySelector('[data-ws-steam-section]');
          if (steamSec) steamSec.hidden = true;
          syncWorksSearchShelfUi(root);
          const inp = sec.querySelector('[data-ws-shelf-username]');
          if (inp && typeof window !== 'undefined' && window.innerWidth > 768) inp.focus();
        } else {
          abortQuietly(tpShelfState.abortCtrl, 'Shelf picker');
          tpShelfState.seq += 1; tpShelfState.loading = false; tpShelfState.loadingMore = false;
        }
        return;
      }
      const wsShelfClose = e.target.closest('[data-ws-shelf-close]');
      if (wsShelfClose) {
        e.preventDefault();
        const root = wsShelfClose.closest('[data-works-search-page]');
        const sec = root ? root.querySelector('[data-ws-shelf-section]') : null;
        const trig = root ? root.querySelector('[data-ws-shelf-trigger]') : null;
        abortQuietly(tpShelfState.abortCtrl, 'Shelf picker');
        tpShelfState.seq += 1; tpShelfState.loading = false; tpShelfState.loadingMore = false;
        if (sec) sec.hidden = true;
        if (trig) { trig.classList.remove('is-active'); trig.setAttribute('aria-expanded', 'false'); }
        return;
      }
      const wsShelfSource = e.target.closest('[data-ws-shelf-source]');
      if (wsShelfSource) {
        e.preventDefault();
        const root = wsShelfSource.closest('[data-works-search-page]');
        const nextSrc = wsShelfSource.getAttribute('data-ws-shelf-source') === 'anilist' ? 'anilist' : 'bangumi';
        if (root && tpShelfState.source !== nextSrc) {
          tpShelfState.source = nextSrc;
          syncWorksSearchShelfUi(root);
          const inp = root.querySelector('[data-ws-shelf-username]');
          if (inp && typeof window !== 'undefined' && window.innerWidth > 768) inp.focus();
        }
        return;
      }
      const wsShelfScore = e.target.closest('[data-ws-shelf-score]');
      if (wsShelfScore) {
        e.preventDefault();
        const root = wsShelfScore.closest('[data-works-search-page]');
        const nextMode = wsShelfScore.getAttribute('data-ws-shelf-score') === 'all' ? 'all' : 'high';
        if (root && tpShelfState.scoreMode !== nextMode) { tpShelfState.scoreMode = nextMode; renderShelfRows(root); }
        return;
      }
      const wsShelfTab = e.target.closest('[data-ws-shelf-tab]');
      if (wsShelfTab) {
        e.preventDefault();
        const root = wsShelfTab.closest('[data-works-search-page]');
        const nextTab = wsShelfTab.getAttribute('data-ws-shelf-tab') === 'in_library' ? 'in_library' : 'unimported';
        if (root && tpShelfState.activeTab !== nextTab) { tpShelfState.activeTab = nextTab; renderShelfRows(root); }
        return;
      }
      const wsShelfShowAll = e.target.closest('[data-ws-shelf-show-all]');
      if (wsShelfShowAll) {
        e.preventDefault();
        const root = wsShelfShowAll.closest('[data-works-search-page]');
        if (root) { tpShelfState.scoreMode = 'all'; renderShelfRows(root); }
        return;
      }
      const wsShelfViewInLib = e.target.closest('[data-ws-shelf-view-in-lib]');
      if (wsShelfViewInLib) {
        e.preventDefault();
        const root = wsShelfViewInLib.closest('[data-works-search-page]');
        if (root) { tpShelfState.activeTab = 'in_library'; renderShelfRows(root); }
        return;
      }
      const wsShelfMore = e.target.closest('[data-ws-shelf-more]');
      if (wsShelfMore) {
        e.preventDefault();
        const root = wsShelfMore.closest('[data-works-search-page]');
        if (root && !tpShelfState.loading && tpShelfState.hasMore) void loadExternalShelfPage(root, true);
        return;
      }
      const wsShelfAdd = e.target.closest('[data-ws-shelf-add]');
      if (wsShelfAdd) {
        e.preventDefault();
        if (wsShelfAdd.disabled) return;
        const root = wsShelfAdd.closest('[data-works-search-page]');
        const key = wsShelfAdd.getAttribute('data-ws-shelf-add') || '';
        const item = tpShelfState.items.find((it) => it.sourceKey === key);
        if (!root || !item) return;
        const row = wsShelfAdd.closest('[data-ws-shelf-row]');
        materializeShelfItem(root, item, row)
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
            console.warn('[touched.page] Single shelf item materialize failed:', error);
            if (typeof showToast === 'function') showToast({ message: TP_CATALOG_STR.materializeFailed, tone: 'error' });
          });
        return;
      }
`;

  const submit = `      const wsShelfForm = e.target.closest('[data-ws-shelf-form]');
      if (wsShelfForm) {
        e.preventDefault();
        const root = wsShelfForm.closest('[data-works-search-page]');
        if (root) void loadExternalShelfPage(root, false);
        return;
      }
`;

  const mountHook = `      abortQuietly(tpShelfState.abortCtrl, 'Shelf picker');
      tpShelfState.abortCtrl = null; tpShelfState.seq += 1;
      tpShelfState.loading = false; tpShelfState.loadingMore = false;
      tpShelfState.items = []; tpShelfState.seenKeys = new Set();
      tpShelfState.loadedUser = ''; tpShelfState.hasLoadedOnce = false;
      tpShelfState.hasMore = false; tpShelfState.errorText = '';
      syncWorksSearchShelfUi(root);
`;

  return { setup, click, submit, mountHook };
}
