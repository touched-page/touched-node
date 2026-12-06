import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs, isStaticRuntimeConfig } from './runtime-config.js';
import { renderCatalogClientProvidersScript } from './catalog-client-providers.js';
import { renderCatalogRenderHelpersScript } from './catalog-render-helpers.js';
import { renderCatalogLinkExistingScript } from './catalog-link-existing.js';
import { renderCatalogEdgeClientScript } from './catalog-edge.js';
import { renderCatalogLocalExtractScript } from './catalog-local-extract.js';
import { renderCatalogLocalProvidersScript } from './catalog-local-providers.js';
import { renderCatalogExternalSearchScript } from './catalog-external-search.js';
import { renderCatalogUrlExtractScript } from './catalog-url-extract.js';
import { renderCatalogLocalSteamScript } from './catalog-local-steam.js';
import { renderCatalogShelfPickerScript } from './catalog-shelf-picker.js';

const CATALOG_DEFAULTS = {
  mediaAll: 'All', mediaGame: 'Games', mediaFilm: 'Film & TV', mediaBook: 'Books', mediaAudio: 'Audio',
  searchExternalBtn: 'Web catalog', searchingExternal: 'Searching…',
  externalSectionTitle: 'External catalog', localSectionTitle: 'In catalog',
  addBtn: '+ Add', addingBtn: 'Adding…', addedBadge: '✓ Added', addedToast: 'Added to library', openWorkCta: 'Open work →',
  externalEmpty: 'No matches in external catalogs', externalQueryRequired: 'Enter a keyword first',
  externalFailed: 'External search failed. Try again.', externalUnavailable: 'External catalog search is unavailable in this mode',
  materializeFailed: 'Could not add work. Try again.', partialDegraded: 'Some sources are temporarily unavailable',
  localEmpty: 'No matching works found in catalog', modalExternalPrompt: 'Type a title, then click Web catalog or press Enter',
  studioTitle: 'Add Work', tabSearch: 'Search catalog', tabCreate: 'Add manually', backToLibrary: 'Back to library',
  linkExistingBtn: 'Link existing', linkingBtn: 'Linking…', linkedBadge: '✓ Linked',
  linkProposedBadge: '✓ Link proposed', linkPopoverTitle: 'Link to an existing work',
  linkInLibraryTag: 'In library', linkedToast: 'Linked to "{title}"',
  linkProposedToast: 'Link suggestion recorded for community consensus',
  linkBlockedToast: 'This work pair is marked do-not-merge',
  linkFailed: 'Could not link source. Try again.',
  linkSearchPlaceholder: 'Search catalog works…', linkSearching: 'Searching catalog…',
  linkNoDirectMatchHint: 'No title match in current results. Search catalog above.',
  linkMatchedGroup: 'Title matches', linkCurrentResultsGroup: 'Current catalog results',
  linkOtherCurrentGroup: 'Other current results', linkSearchPrompt: 'Type a title to find an existing work',
  manualCreateHint: 'Not found? Add manually',
  searchInputPlaceholder: 'Search titles or paste any work URL…', urlExtractSectionTitle: 'Parsed from URL',
  urlExtracting: 'Extracting URL…', urlExtractBlocked: 'This site uses bot protection or access restrictions and could not be extracted automatically.',
  urlExtractFailed: 'Could not extract work metadata from this URL. You can add it manually.',
  urlExtractUnavailable: 'Edge extraction is not configured on this instance. Add manually instead.',
  urlExtractManualBtn: 'Add manually with URL', personalLinkTag: 'Personal link',
  guestExternalHint: 'Sign in to search external catalogs and add works',
  guestUrlExtractHint: 'Sign in to parse work links automatically, or add works manually',
  sourceQidian: 'Qidian',
  localFetchSavedAuto: 'Switched to Smart local (Auto)',
  localFetchSavedOnly: 'Switched to Local only',
  urlExtractLocalOnlyHint: 'Could not load this link directly on your device. Local-only mode skipped online fallback. Add it manually, or switch to Smart mode in Settings.',
};

export function renderCatalogSearchSharedScript(config: ClientScriptConfig): ClientScriptParts {
  const staticMode = isStaticRuntimeConfig(config);
  const cat = { ...CATALOG_DEFAULTS, ...(config.i18nStrings.catalog || {}) };
  const nsfwStrings = config.i18nStrings.nsfw ?? { veilRevealAria: 'Reveal NSFW cover', veilHideAria: 'Blur NSFW cover' };
  const mediaLabels = { ...config.i18nStrings.wave2.mediaTypeLabels, film: cat.mediaFilm };
  const loginBase = (config.loginPath || '/login') + '?returnTo=';
  const linkExisting = renderCatalogLinkExistingScript(loginBase, config);
  const localSteam = renderCatalogLocalSteamScript(config, loginBase);
  const shelfPicker = renderCatalogShelfPickerScript(config, loginBase);
  const catalogStrExpr = staticMode
    ? `new Proxy(${JSON.stringify(CATALOG_DEFAULTS)}, { get: (t, k) => { const c = TP_CFG.i18nStrings?.catalog; return c && c[k] !== undefined ? c[k] : t[k]; } })`
    : JSON.stringify(cat);
  const mediaLabelsExpr = staticMode
    ? `new Proxy({}, { get: (_t, k) => (k === 'film' ? TP_CATALOG_STR.mediaFilm : TP_CFG.i18nStrings?.wave2?.mediaTypeLabels?.[k]) })`
    : JSON.stringify(mediaLabels);
  const nsfwStrExpr = staticMode
    ? `{ get reveal() { return TP_CFG.i18nStrings?.nsfw?.veilRevealAria ?? 'Reveal NSFW cover'; }, get hide() { return TP_CFG.i18nStrings?.nsfw?.veilHideAria ?? 'Blur NSFW cover'; } }`
    : JSON.stringify({ reveal: nsfwStrings.veilRevealAria, hide: nsfwStrings.veilHideAria });

  return {
    setup: `    const TP_CATALOG_STR = ${catalogStrExpr};
    const TP_CATALOG_SOURCE_NAMES = ${cfgJs(config, 'TP_CFG.i18nStrings?.sourceNames || {}', config.i18nStrings.sourceNames)};
    const TP_CATALOG_MEDIA_LABELS = ${mediaLabelsExpr};
    const TP_CATALOG_NSFW_STR = ${nsfwStrExpr};
    const TP_CATALOG_PROXY_RE = /^https?:\\/\\/[^/]*\\.(?:doubanio\\.com|pximg\\.net|hdslb\\.com)\\//i;
    const TP_CATALOG_EYE_OFF_SVG = '<svg class="tp-nsfw-eye-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
${renderCatalogClientProvidersScript()}${renderCatalogLocalProvidersScript()}${renderCatalogLocalExtractScript()}${renderCatalogEdgeClientScript()}
    const tpCatalogCandidates = new Map();
    const tpCatalogMaterialized = new Map();
    let tpCatalogCandidateSeq = 0, tpWsLocalTimer = null, tpWsLocalAbort = null, tpWsExternalAbort = null;

    const abortQuietly = (ctrl, tag) => {
      if (!ctrl) return;
      try { ctrl.abort(); } catch (error) { console.warn('[touched.page] ' + tag + ' abort skipped:', error); }
    };
    const resolveCatalogLocale = () => document.documentElement.getAttribute('data-hl') || ${cfgJs(config, "TP_CFG.locale || 'zh-CN'", config.locale)};
    const setCatalogTriggerLoading = (btn, loading, labelOverride) => {
      if (!btn) return;
      btn.disabled = Boolean(loading);
      btn.classList.toggle('is-loading', Boolean(loading));
      const lbl = btn.querySelector('[data-catalog-btn-label]');
      if (lbl) lbl.textContent = loading ? (labelOverride || TP_CATALOG_STR.searchingExternal) : TP_CATALOG_STR.searchExternalBtn;
    };
${linkExisting.setup}${renderCatalogRenderHelpersScript()}${renderCatalogUrlExtractScript()}${renderCatalogExternalSearchScript()}${localSteam.setup}${shelfPicker.setup}

    const syncWsUrl = (q, media) => {
      try {
        const u = new URL(location.href);
        if (q) u.searchParams.set('q', q); else u.searchParams.delete('q');
        if (media && media !== 'all') u.searchParams.set('media', media); else u.searchParams.delete('media');
        history.replaceState(history.state, '', u.pathname + (u.search || '') + u.hash);
        if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
      } catch (error) { console.warn('[touched.page] Works search URL sync skipped:', error); }
    };

    const loadWsLocalResults = (root, q, media) => {
      abortQuietly(tpWsLocalAbort, 'Local search');
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      tpWsLocalAbort = ctrl;
      const qs = new URLSearchParams({ format: 'json', q: q || '', media: media || 'all', limit: '16' }).toString();
      return fetch('/works/search?' + qs, { headers: { accept: 'application/json', 'x-requested-with': 'fetch' }, signal: ctrl ? ctrl.signal : undefined })
        .then((r) => (r.ok ? r.json() : { works: [] }))
        .then((data) => { if (!ctrl || tpWsLocalAbort === ctrl) renderWsLocalWorks(root, data.works || []); })
        .catch((error) => { if (!error || error.name !== 'AbortError') console.warn('[touched.page] Local works search failed:', error); });
    };

    const runWsExternalSearch = (root, q, media) => {
      if (root.getAttribute('data-ws-signed-in') !== 'true') return;
      const hintEl = root.querySelector('[data-ws-hint]'), input = root.querySelector('[data-ws-search-input]');
      if (!q) {
        if (hintEl) { hintEl.textContent = TP_CATALOG_STR.externalQueryRequired; hintEl.hidden = false; }
        if (input) input.focus();
        return;
      }
      if (isCatalogUrlQuery(q)) { void runWsUrlExtract(root, q); return; }
      const localSectionEl = root.querySelector('[data-ws-local-section]');
      if (localSectionEl) localSectionEl.hidden = false;
      if (hintEl) hintEl.hidden = true;
      root.setAttribute('data-ws-ext-active', '1');
      root.setAttribute('data-ws-ext-query', q);
      abortQuietly(tpWsExternalAbort, 'External search');
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      tpWsExternalAbort = ctrl;
      fetchExternalCatalog({
        query: q, media, edgeUrl: root.getAttribute('data-catalog-edge-url'), authEl: root, abortCtrl: ctrl,
        variant: 'page', localResultsEl: root.querySelector('[data-ws-local-results]'),
        sectionEl: root.querySelector('[data-ws-external-section]'), loadingEl: root.querySelector('[data-ws-external-loading]'),
        resultsEl: root.querySelector('[data-ws-external-results]'), statusEl: root.querySelector('[data-ws-external-status]'),
        noteEl: root.querySelector('[data-ws-external-note]'), chipsEl: root.querySelector('[data-ws-external-chips]'),
        triggerBtn: root.querySelector('[data-ws-external-btn]'),
        isCurrent: () => !ctrl || tpWsExternalAbort === ctrl,
      });
    };
`,
    clicks: {
      outside: linkExisting.outsideClick,
      catalog: `${linkExisting.catalogClick}${localSteam.click}${shelfPicker.click}      const sourceChipBtn = e.target.closest('[data-catalog-source-chip]');
      if (sourceChipBtn) {
        e.preventDefault();
        const chipsBar = sourceChipBtn.closest('[data-catalog-source-chips]');
        const section = sourceChipBtn.closest('.tp-catalog-ext-section');
        if (!chipsBar || !section) return;
        const selectedNs = (sourceChipBtn.getAttribute('data-catalog-source-chip') || 'all').trim().toLowerCase();
        setMediaPillSelection(chipsBar, '[data-catalog-source-chip]', sourceChipBtn);
        section.querySelectorAll('.tp-catalog-results .tp-catalog-row').forEach((row) => {
          const rowNs = (row.getAttribute('data-catalog-namespace') || '').trim().toLowerCase();
          row.hidden = selectedNs !== 'all' && rowNs !== selectedNs;
        });
        return;
      }
      const switchCreateUrlBtn = e.target.closest('[data-ws-switch-create-url]');
      if (switchCreateUrlBtn) {
        e.preventDefault();
        switchWsStudioTab('create', { focusInput: true, prefillUrl: switchCreateUrlBtn.getAttribute('data-ws-switch-create-url') || '' });
        return;
      }
      const materializeBtn = e.target.closest('[data-catalog-materialize]');
      if (materializeBtn) {
        e.preventDefault();
        if (materializeBtn.disabled) return;
        const candidate = tpCatalogCandidates.get(materializeBtn.getAttribute('data-catalog-materialize') || '');
        if (!candidate) return;
        const row = materializeBtn.closest('.tp-catalog-row');
        const actionsWrap = materializeBtn.closest('.tp-ws-ext-actions');
        const linkBtn = actionsWrap ? actionsWrap.querySelector('[data-catalog-link-existing]') : null;
        if (tpWsLinkTrigger && actionsWrap && actionsWrap.contains(tpWsLinkTrigger)) closeWsLinkPopover(false);
        const reqSpec = buildCatalogMaterializeRequest(candidate, row);
        materializeBtn.disabled = true;
        materializeBtn.textContent = TP_CATALOG_STR.addingBtn;
        if (linkBtn) linkBtn.disabled = true;
        fetch(reqSpec.endpoint, {
          method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify(reqSpec.payload),
        })
          .then(async (res) => {
            if (res.status === 401) { location.href = ${cfgJs(config, "(TP_CFG.loginPath || '/login') + '?returnTo='", loginBase)} + encodeURIComponent(location.pathname + location.search); return; }
            const data = await res.json().catch((error) => { console.warn('[touched.page] Catalog materialize JSON parse fallback:', error); return null; });
            if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || TP_CATALOG_STR.materializeFailed);
            const createdId = data.publicId || data.workId || (data.work && data.work.id) || '';
            candidate.inLibrary = true;
            if (createdId) candidate.existingPublicId = createdId;
            const matKey = String(candidate.namespace || '').trim().toLowerCase() + ':' + String(candidate.externalId || '').trim();
            if (matKey !== ':') tpCatalogMaterialized.set(matKey, { existingPublicId: createdId, inLibrary: true });
            const targetHref = data.canonicalPath || (createdId ? ('/works/' + encodeURIComponent(createdId)) : (data.redirectUrl || '/works/search'));
            const wrap = document.createElement('div');
            wrap.className = 'tp-ws-action';
            wrap.appendChild(makeAddedBadgeLink(targetHref));
            (actionsWrap || materializeBtn).replaceWith(wrap);
            const titleSlot = row ? row.querySelector('[data-catalog-title-slot]') : null;
            if (titleSlot && titleSlot.tagName !== 'A') {
              const link = document.createElement('a');
              link.href = targetHref; link.className = 'tp-catalog-item-title-link';
              link.setAttribute('data-catalog-title-slot', ''); link.textContent = titleSlot.textContent || '';
              titleSlot.replaceWith(link);
            }
            if (typeof showToast === 'function') showToast({ message: TP_CATALOG_STR.addedToast, actionLabel: TP_CATALOG_STR.openWorkCta, actionHref: targetHref });
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
          })
          .catch((error) => {
            console.warn('[touched.page] Catalog materialize failed:', error);
            materializeBtn.disabled = false; materializeBtn.textContent = TP_CATALOG_STR.addBtn;
            if (linkBtn) linkBtn.disabled = false;
            if (typeof showToast === 'function') showToast({ message: (error && error.message) || TP_CATALOG_STR.materializeFailed, tone: 'error' });
          });
        return;
      }
      const wsMediaPill = e.target.closest('[data-ws-media-pill]');
      if (wsMediaPill) {
        e.preventDefault();
        const root = wsMediaPill.closest('[data-works-search-page]');
        if (!root) return;
        const media = wsMediaPill.getAttribute('data-ws-media-pill') || 'all';
        root.setAttribute('data-ws-media', media);
        const hiddenIn = root.querySelector('[data-ws-media-input]');
        if (hiddenIn) hiddenIn.value = media;
        setMediaPillSelection(root, '[data-ws-media-pill]', wsMediaPill);
        const q = (root.querySelector('[data-ws-search-input]')?.value || '').trim();
        syncWsUrl(q, media);
        loadWsLocalResults(root, q, media);
        if (root.getAttribute('data-ws-signed-in') === 'true' && root.getAttribute('data-ws-ext-active') === '1' && q) runWsExternalSearch(root, q, media);
        return;
      }
      const wsClearBtn = e.target.closest('[data-ws-search-clear]');
      if (wsClearBtn) {
        e.preventDefault();
        const root = wsClearBtn.closest('[data-works-search-page]');
        if (!root) return;
        abortQuietly(tpWsExternalAbort, 'External search');
        tpWsExternalAbort = null;
        setCatalogTriggerLoading(root.querySelector('[data-ws-external-btn]'), false);
        const input = root.querySelector('[data-ws-search-input]');
        if (input) input.value = '';
        wsClearBtn.hidden = true;
        ['[data-ws-hint]', '[data-ws-external-section]', '[data-ws-external-chips]'].forEach((sel) => { const el = root.querySelector(sel); if (el) el.hidden = true; });
        const localSectionEl = root.querySelector('[data-ws-local-section]');
        if (localSectionEl) localSectionEl.hidden = false;
        const extChips = root.querySelector('[data-ws-external-chips]');
        if (extChips) extChips.innerHTML = '';
        root.setAttribute('data-ws-ext-active', '0'); root.removeAttribute('data-ws-ext-query');
        const media = root.getAttribute('data-ws-media') || 'all';
        syncGuestUrlHint(root, '');
        syncWsUrl('', media); loadWsLocalResults(root, '', media);
        if (input) input.focus();
        return;
      }
      const wsLocalCollectBtn = e.target.closest('[data-ws-local-collect]');
      if (wsLocalCollectBtn) {
        e.preventDefault();
        if (wsLocalCollectBtn.disabled) return;
        const workId = wsLocalCollectBtn.getAttribute('data-ws-local-collect') || '';
        if (!workId) return;
        wsLocalCollectBtn.disabled = true; wsLocalCollectBtn.textContent = TP_CATALOG_STR.addingBtn;
        fetch('/works/' + encodeURIComponent(workId) + '/mark', {
          method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify({ systemList: 'ready', rating: 'ready' }),
        })
          .then((res) => {
            if (res.status === 401) { location.href = ${cfgJs(config, "(TP_CFG.loginPath || '/login') + '?returnTo='", loginBase)} + encodeURIComponent(location.pathname + location.search); return; }
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const targetHref = '/works/' + encodeURIComponent(workId);
            const localRow = wsLocalCollectBtn.closest('[data-ws-work-id]');
            if (localRow) localRow.setAttribute('data-ws-in-lib', '1');
            const cachedItem = tpWsLocalWorks.find((w) => w.id === workId);
            if (cachedItem) cachedItem.inLibrary = true;
            wsLocalCollectBtn.replaceWith(makeAddedBadgeLink(targetHref));
            if (typeof showToast === 'function') showToast({ message: TP_CATALOG_STR.addedToast, actionLabel: TP_CATALOG_STR.openWorkCta, actionHref: targetHref });
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
          })
          .catch((error) => {
            console.warn('[touched.page] Local work collect failed:', error);
            wsLocalCollectBtn.disabled = false; wsLocalCollectBtn.textContent = TP_CATALOG_STR.addBtn;
            if (typeof showToast === 'function') showToast({ message: TP_CATALOG_STR.materializeFailed, tone: 'error' });
          });
        return;
      }
`,
    },
    submit: `${shelfPicker.submit}      const wsForm = e.target.closest('[data-works-search-form]');
      if (wsForm) {
        e.preventDefault();
        const root = wsForm.closest('[data-works-search-page]');
        if (!root) return;
        const q = (root.querySelector('[data-ws-search-input]')?.value || '').trim(), media = root.getAttribute('data-ws-media') || 'all';
        syncWsUrl(q, media); loadWsLocalResults(root, q, media);
        if (root.getAttribute('data-ws-signed-in') === 'true') runWsExternalSearch(root, q, media);
        else syncGuestUrlHint(root, q);
        return;
      }
`,
    after: `${linkExisting.after}    document.addEventListener('error', (ev) => recoverCatalogCoverImg(ev.target), true);
    document.addEventListener('load', (ev) => {
      const img = ev.target;
      if (!img || img.tagName !== 'IMG' || !img.hasAttribute('data-catalog-cover')) return;
      if (img.naturalWidth > 0 && img.naturalHeight > 0 && img.naturalWidth > img.naturalHeight * 1.25) {
        const wrap = img.closest('.tp-catalog-thumb-wrap, .tp-ws-thumb-wrap');
        if (wrap) wrap.classList.add('is-square-artwork');
      }
    }, true);
    document.addEventListener('input', (e) => {
      if (!e.target || !e.target.matches?.('[data-ws-search-input]')) return;
      const root = e.target.closest('[data-works-search-page]');
      if (!root) return;
      const val = e.target.value || '', clearBtn = root.querySelector('[data-ws-search-clear]'), hintEl = root.querySelector('[data-ws-hint]');
      const localSectionEl = root.querySelector('[data-ws-local-section]');
      if (localSectionEl && !isCatalogUrlQuery(val)) localSectionEl.hidden = false;
      if (clearBtn) clearBtn.hidden = !val.trim(); if (hintEl) hintEl.hidden = true;
      syncGuestUrlHint(root, val);
      const media = root.getAttribute('data-ws-media') || 'all';
      clearTimeout(tpWsLocalTimer);
      tpWsLocalTimer = setTimeout(() => { syncWsUrl(val.trim(), media); loadWsLocalResults(root, val.trim(), media); }, 140);
    });
    document.addEventListener('paste', (e) => {
      const input = e.target && e.target.closest ? e.target.closest('[data-ws-search-input]') : null;
      if (!input) return;
      const root = input.closest('[data-works-search-page]');
      if (!root) return;
      const clipText = (e.clipboardData && typeof e.clipboardData.getData === 'function' ? e.clipboardData.getData('text') : '') || '';
      setTimeout(() => {
        const cur = (input.value || '').trim();
        const url = isCatalogUrlQuery(cur) ? cur : (isCatalogUrlQuery(clipText.trim()) && (!cur || cur === clipText.trim()) ? clipText.trim() : '');
        if (!url) return;
        if (!cur) input.value = url;
        const clearBtn = root.querySelector('[data-ws-search-clear]');
        if (clearBtn) clearBtn.hidden = false;
        if (root.getAttribute('data-ws-signed-in') !== 'true') { syncGuestUrlHint(root, url); return; }
        const media = root.getAttribute('data-ws-media') || 'all';
        syncWsUrl(url, media);
        void runWsUrlExtract(root, url);
      }, 0);
    });
    const initWorksSearchMount = () => {
      clearTimeout(tpWsLocalTimer); tpWsLocalAbort = null; tpWsExternalAbort = null;
      tpCatalogMaterialized.clear();
      closeWsLinkPopover(false);
      const root = document.querySelector('[data-works-search-page]');
      if (!root) { tpWsLocalWorks = []; return; }
${localSteam.mountHook}${shelfPicker.mountHook}      if (root.getAttribute('data-ws-signed-in') === 'true') {
        syncCatalogEdgeAuthFromEl(root);
        if (typeof ensureCatalogByokHydrated === 'function') void ensureCatalogByokHydrated(false);
      } else {
        clearCatalogEdgeAuth();
      }
      hydrateWsLocalWorksFromDom(root);
      if (typeof initCustomSelects === 'function') initCustomSelects();
      if (typeof syncReviewNoteCounter === 'function') {
        root.querySelectorAll('[data-review-note-input]').forEach(syncReviewNoteCounter);
      }
      if (typeof syncLiquidGliderPassive === 'function') requestAnimationFrame(syncLiquidGliderPassive);
      const input = root.querySelector('[data-ws-search-input]'), clearBtn = root.querySelector('[data-ws-search-clear]');
      if (input && clearBtn) clearBtn.hidden = !input.value.trim();
      root.querySelectorAll('img[data-catalog-cover]').forEach((img) => { if (img.complete && img.naturalWidth === 0) recoverCatalogCoverImg(img); });
      const initialQ = input ? input.value.trim() : '';
      if (
        initialQ &&
        root.getAttribute('data-ws-active-tab') !== 'create' &&
        root.getAttribute('data-ws-signed-in') === 'true' &&
        (
          root.getAttribute('data-catalog-edge-url') ||
          (typeof isDirectCorsExtractableUrl === 'function' && isDirectCorsExtractableUrl(initialQ)) ||
          (typeof hasLocalFetchBridge === 'function' && hasLocalFetchBridge())
        ) &&
        isCatalogUrlQuery(initialQ)
      ) {
        void runWsUrlExtract(root, initialQ);
      }
    };
`,
  };
}
