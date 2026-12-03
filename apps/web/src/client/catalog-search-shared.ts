import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { renderCatalogClientProvidersScript } from './catalog-client-providers.js';
import { renderCatalogRenderHelpersScript } from './catalog-render-helpers.js';

export function renderCatalogSearchSharedScript(config: ClientScriptConfig): ClientScriptParts {
  const cat = config.i18nStrings.catalog ?? {
    mediaAll: 'All', mediaGame: 'Games', mediaFilm: 'Film & TV', mediaBook: 'Books', mediaAudio: 'Audio',
    searchExternalBtn: 'Web catalog', searchingExternal: 'Searching…',
    externalSectionTitle: 'External catalog', localSectionTitle: 'In catalog',
    addBtn: '+ Add', addingBtn: 'Adding…', addedBadge: '✓ Added', addedToast: 'Added to library', openWorkCta: 'Open work →',
    externalEmpty: 'No matches in external catalogs', externalQueryRequired: 'Enter a keyword first',
    externalFailed: 'External search failed. Try again.', externalUnavailable: 'External catalog search is unavailable in this mode',
    materializeFailed: 'Could not add work. Try again.', partialDegraded: 'Some sources are temporarily unavailable',
    localEmpty: 'No matching works found in catalog', modalExternalPrompt: 'Type a title, then click Web catalog or press Enter',
  };
  const nsfwStrings = config.i18nStrings.nsfw ?? { veilRevealAria: 'Reveal NSFW cover', veilHideAria: 'Blur NSFW cover' };
  const mediaLabels = { ...config.i18nStrings.wave2.mediaTypeLabels, film: cat.mediaFilm };
  const loginBase = (config.loginPath || '/login') + '?returnTo=';

  return {
    setup: `    const TP_CATALOG_STR = ${JSON.stringify(cat)};
    const TP_CATALOG_MEDIA_LABELS = ${JSON.stringify(mediaLabels)};
    const TP_CATALOG_NSFW_STR = ${JSON.stringify({ reveal: nsfwStrings.veilRevealAria, hide: nsfwStrings.veilHideAria })};
    const TP_CATALOG_PROXY_RE = /^https?:\\/\\/[^/]*\\.(?:doubanio\\.com|pximg\\.net|hdslb\\.com)\\//i;
    const TP_CATALOG_EYE_OFF_SVG = '<svg class="tp-nsfw-eye-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
${renderCatalogClientProvidersScript()}
    const tpCatalogCandidates = new Map();
    let tpCatalogCandidateSeq = 0, tpWsLocalTimer = null, tpWsLocalAbort = null, tpWsExternalAbort = null, tpAddWorkExtAbort = null;

    const abortQuietly = (ctrl, tag) => {
      if (!ctrl) return;
      try { ctrl.abort(); } catch (error) { console.warn('[touched.page] ' + tag + ' abort skipped:', error); }
    };
${renderCatalogRenderHelpersScript()}
    const setCatalogTriggerLoading = (btn, loading) => {
      if (!btn) return;
      btn.disabled = Boolean(loading);
      btn.classList.toggle('is-loading', Boolean(loading));
      const lbl = btn.querySelector('[data-catalog-btn-label]');
      if (lbl) lbl.textContent = loading ? TP_CATALOG_STR.searchingExternal : TP_CATALOG_STR.searchExternalBtn;
    };

    const requestServerCatalogProviders = async (query, media, locale, providers, signal) => {
      const params = new URLSearchParams({ q: query, media: media || 'all', locale });
      if (Array.isArray(providers) && providers.length > 0) params.set('providers', providers.join(','));
      const res = await fetch('/works/catalog-search?' + params.toString(), {
        headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
        signal,
      });
      if (res.status === 401) return { unauthorized: true };
      const data = await res.json().catch((error) => { console.warn('[touched.page] Catalog search JSON parse fallback:', error); return null; });
      if (!res.ok || !data) throw new Error('HTTP ' + res.status);
      return data;
    };

    const fetchExternalCatalog = async (opts) => {
      const { query, media, abortCtrl, sectionEl, loadingEl, resultsEl, statusEl, noteEl, chipsEl, triggerBtn, localResultsEl, extCreateEl, variant, isCurrent } = opts;
      if (sectionEl) sectionEl.hidden = false;
      if (loadingEl) loadingEl.hidden = false;
      if (resultsEl) resultsEl.innerHTML = '';
      if (chipsEl) { chipsEl.innerHTML = ''; chipsEl.hidden = true; }
      if (statusEl) { statusEl.hidden = true; statusEl.textContent = ''; }
      if (noteEl) { noteEl.hidden = true; noteEl.textContent = ''; }
      if (extCreateEl) extCreateEl.hidden = true;
      setCatalogTriggerLoading(triggerBtn, true);

      const signal = abortCtrl ? abortCtrl.signal : undefined;
      const locale = document.documentElement.getAttribute('data-hl') || ${JSON.stringify(config.locale)};
      const byok = typeof readCatalogByok === 'function' ? readCatalogByok() : { tmdbToken: '', omdbKey: '', googleBooksKey: '' };
      const plan = planClientCatalogProviders(media || 'all', byok);
      const lists = [];
      const degraded = new Set();
      let directSucceededCount = 0;
      let serverUnavailable = false;
      let serverFailed = false;

      try {
        const directFreeTasks = plan.directFree.map((pid) =>
          runSingleClientProvider(pid, query, media || 'all', locale, signal, byok)
            .then((items) => ({ pid, ok: true, items }))
            .catch((error) => ({ pid, ok: false, error })),
        );
        const directByokTasks = plan.directByok.map((pid) =>
          runSingleClientProvider(pid, query, media || 'all', locale, signal, byok)
            .then((items) => ({ pid, ok: true, items }))
            .catch((error) => ({ pid, ok: false, error })),
        );
        const serverTask = plan.serverProviders.length > 0
          ? requestServerCatalogProviders(query, media || 'all', locale, plan.serverProviders, signal)
              .then((data) => ({ ok: true, data }))
              .catch((error) => ({ ok: false, error }))
          : Promise.resolve({ ok: true, skipped: true, data: null });

        const [freeSettled, byokSettled, serverSettled] = await Promise.all([
          Promise.all(directFreeTasks),
          Promise.all(directByokTasks),
          serverTask,
        ]);
        if (typeof isCurrent === 'function' && !isCurrent()) return;

        if (serverSettled.ok && serverSettled.data && serverSettled.data.unauthorized) {
          location.href = ${JSON.stringify(loginBase)} + encodeURIComponent(location.pathname + location.search);
          return;
        }
        if (serverSettled.ok && serverSettled.data) {
          if (serverSettled.data.unavailable) serverUnavailable = true;
          if (Array.isArray(serverSettled.data.candidates) && serverSettled.data.candidates.length > 0) {
            lists.push(serverSettled.data.candidates);
          }
          if (Array.isArray(serverSettled.data.degradedProviders)) {
            serverSettled.data.degradedProviders.forEach((p) => degraded.add(p));
          }
        } else if (!serverSettled.ok) {
          if (serverSettled.error && serverSettled.error.name === 'AbortError') return;
          serverFailed = true;
          console.warn('[touched.page] Server catalog provider fetch failed:', serverSettled.error);
        }

        const browserCandidates = [];
        const failedDirectFree = [];
        for (const r of freeSettled) {
          if (r.ok) {
            directSucceededCount += 1;
            if (r.items.length > 0) { lists.push(r.items); browserCandidates.push(...r.items); }
          } else {
            if (signal && signal.aborted) return;
            failedDirectFree.push(r.pid);
          }
        }
        for (const r of byokSettled) {
          if (r.ok) {
            directSucceededCount += 1;
            if (r.items.length > 0) { lists.push(r.items); browserCandidates.push(...r.items); }
          } else {
            if (signal && signal.aborted) return;
            degraded.add(r.pid);
            console.warn('[touched.page] BYOK catalog provider failed (' + r.pid + '):', r.error);
          }
        }

        const postTasks = [];
        if (failedDirectFree.length > 0 && !serverUnavailable) {
          postTasks.push(
            requestServerCatalogProviders(query, media || 'all', locale, failedDirectFree, signal)
              .then((fbData) => {
                if (!fbData) return;
                if (fbData.unauthorized) {
                  location.href = ${JSON.stringify(loginBase)} + encodeURIComponent(location.pathname + location.search);
                  return { unauthorized: true };
                }
                if (fbData.unavailable) { serverUnavailable = true; return; }
                if (Array.isArray(fbData.candidates) && fbData.candidates.length > 0) lists.push(fbData.candidates);
                if (Array.isArray(fbData.degradedProviders)) fbData.degradedProviders.forEach((p) => degraded.add(p));
              })
              .catch((error) => {
                if (error && error.name === 'AbortError') return;
                failedDirectFree.forEach((p) => degraded.add(p));
                console.warn('[touched.page] Catalog silent server fallback failed:', error);
              }),
          );
        }
        if (browserCandidates.length > 0) {
          postTasks.push(fetchCatalogOverlayClient(browserCandidates, signal));
        }
        if (postTasks.length > 0) {
          const postRes = await Promise.all(postTasks);
          if (typeof isCurrent === 'function' && !isCurrent()) return;
          if (postRes.some((x) => x && x.unauthorized)) return;
        }

        if (loadingEl) loadingEl.hidden = true;
        if (extCreateEl) extCreateEl.hidden = false;

        const filtered = mergeAndInterleaveCatalogCandidates(lists, {
          hideNsfw: isClientNsfwHidden(),
          localIds: collectVisibleLocalWorkIds(localResultsEl),
        });

        if (noteEl && degraded.size > 0) {
          noteEl.textContent = TP_CATALOG_STR.partialDegraded;
          noteEl.hidden = false;
        }
        if (!filtered.length) {
          if (statusEl) {
            statusEl.textContent =
              serverUnavailable && directSucceededCount === 0
                ? TP_CATALOG_STR.externalUnavailable
                : (serverFailed && directSucceededCount === 0 ? TP_CATALOG_STR.externalFailed : TP_CATALOG_STR.externalEmpty);
            statusEl.hidden = false;
          }
          return;
        }
        if (resultsEl) {
          resultsEl.innerHTML = renderCatalogCandidateRowsHtml(filtered, variant);
          renderCatalogSourceChipsFromRows(chipsEl, resultsEl);
        }
      } catch (error) {
        if (error && error.name === 'AbortError') return;
        if (typeof isCurrent === 'function' && !isCurrent()) return;
        console.warn('[touched.page] External catalog search failed:', error);
        if (loadingEl) loadingEl.hidden = true;
        if (statusEl) { statusEl.textContent = TP_CATALOG_STR.externalFailed; statusEl.hidden = false; }
        if (extCreateEl) extCreateEl.hidden = false;
      } finally {
        if (typeof isCurrent !== 'function' || isCurrent()) setCatalogTriggerLoading(triggerBtn, false);
      }
    };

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
      if (hintEl) hintEl.hidden = true;
      root.setAttribute('data-ws-ext-active', '1');
      root.setAttribute('data-ws-ext-query', q);
      abortQuietly(tpWsExternalAbort, 'External search');
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      tpWsExternalAbort = ctrl;
      fetchExternalCatalog({
        query: q, media, abortCtrl: ctrl, variant: 'page', localResultsEl: root.querySelector('[data-ws-local-results]'),
        sectionEl: root.querySelector('[data-ws-external-section]'), loadingEl: root.querySelector('[data-ws-external-loading]'),
        resultsEl: root.querySelector('[data-ws-external-results]'), statusEl: root.querySelector('[data-ws-external-status]'),
        noteEl: root.querySelector('[data-ws-external-note]'), chipsEl: root.querySelector('[data-ws-external-chips]'),
        triggerBtn: root.querySelector('[data-ws-external-btn]'),
        isCurrent: () => !ctrl || tpWsExternalAbort === ctrl,
      });
    };
    const resetAddWorkExternalState = (dlg, resetMedia) => {
      if (!dlg) return;
      abortQuietly(tpAddWorkExtAbort, 'Modal external');
      tpAddWorkExtAbort = null;
      dlg.setAttribute('data-ext-active', '0');
      dlg.removeAttribute('data-ext-query');
      if (resetMedia) {
        dlg.setAttribute('data-add-work-active-media', 'all');
        setMediaPillSelection(dlg, '[data-add-work-media]', dlg.querySelector('[data-add-work-media="all"]'));
      }
      ['[data-add-work-external-section]', '[data-add-work-external-loading]', '[data-add-work-external-status]', '[data-add-work-external-note]', '[data-add-work-external-chips]', '[data-add-work-local-head]', '[data-add-work-hint]', '[data-add-work-ext-create]']
        .forEach((sel) => { const el = dlg.querySelector(sel); if (el) el.hidden = true; });
      const extRes = dlg.querySelector('[data-add-work-external-results]');
      if (extRes) extRes.innerHTML = '';
      const extChips = dlg.querySelector('[data-add-work-external-chips]');
      if (extChips) extChips.innerHTML = '';
      setCatalogTriggerLoading(dlg.querySelector('[data-add-work-external-btn]'), false);
    };
    const triggerAddWorkExternalSearch = (dlg) => {
      if (!dlg) return;
      const searchIn = dlg.querySelector('[data-add-work-search]'), hintEl = dlg.querySelector('[data-add-work-hint]');
      const q = (searchIn?.value || '').trim();
      if (!q) {
        if (hintEl) { hintEl.textContent = TP_CATALOG_STR.externalQueryRequired; hintEl.hidden = false; }
        if (searchIn) searchIn.focus();
        return;
      }
      if (hintEl) hintEl.hidden = true;
      dlg.setAttribute('data-ext-active', '1');
      dlg.setAttribute('data-ext-query', q);
      const emptyEl = dlg.querySelector('[data-add-work-empty]');
      if (emptyEl) emptyEl.hidden = true;
      const localBox = dlg.querySelector('[data-add-work-results]'), localHead = dlg.querySelector('[data-add-work-local-head]');
      if (localHead) localHead.hidden = !(localBox && localBox.children.length > 0);
      abortQuietly(tpAddWorkExtAbort, 'Modal external');
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      tpAddWorkExtAbort = ctrl;
      fetchExternalCatalog({
        query: q, media: dlg.getAttribute('data-add-work-active-media') || 'all', abortCtrl: ctrl, variant: 'modal',
        localResultsEl: localBox, extCreateEl: dlg.querySelector('[data-add-work-ext-create]'),
        sectionEl: dlg.querySelector('[data-add-work-external-section]'), loadingEl: dlg.querySelector('[data-add-work-external-loading]'),
        resultsEl: dlg.querySelector('[data-add-work-external-results]'), statusEl: dlg.querySelector('[data-add-work-external-status]'),
        noteEl: dlg.querySelector('[data-add-work-external-note]'), chipsEl: dlg.querySelector('[data-add-work-external-chips]'),
        triggerBtn: dlg.querySelector('[data-add-work-external-btn]'),
        isCurrent: () => !ctrl || tpAddWorkExtAbort === ctrl,
      });
    };
`,
    clicks: {
      catalog: `      const sourceChipBtn = e.target.closest('[data-catalog-source-chip]');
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
      const addWorkMediaBtn = e.target.closest('[data-add-work-media]');
      if (addWorkMediaBtn) {
        e.preventDefault();
        const dlg = addWorkMediaBtn.closest('[data-add-work-dialog]');
        if (!dlg) return;
        dlg.setAttribute('data-add-work-active-media', addWorkMediaBtn.getAttribute('data-add-work-media') || 'all');
        setMediaPillSelection(dlg, '[data-add-work-media]', addWorkMediaBtn);
        const q = (dlg.querySelector('[data-add-work-search]')?.value || '').trim();
        if (typeof loadAddWorkSearchResults === 'function') loadAddWorkSearchResults(dlg, q);
        if (dlg.getAttribute('data-ext-active') === '1' && q) triggerAddWorkExternalSearch(dlg);
        return;
      }
      const addWorkExtBtn = e.target.closest('[data-add-work-external-btn], [data-add-work-empty-external]');
      if (addWorkExtBtn) {
        e.preventDefault();
        const dlg = addWorkExtBtn.closest('[data-add-work-dialog]');
        if (dlg) triggerAddWorkExternalSearch(dlg);
        return;
      }
      const materializeBtn = e.target.closest('[data-catalog-materialize]');
      if (materializeBtn) {
        e.preventDefault();
        if (materializeBtn.disabled) return;
        const candidate = tpCatalogCandidates.get(materializeBtn.getAttribute('data-catalog-materialize') || '');
        if (!candidate) return;
        const row = materializeBtn.closest('.tp-catalog-row');
        const rowImg = row ? row.querySelector('img[data-catalog-cover]') : null;
        const fbStep = rowImg ? (rowImg.getAttribute('data-fallback-step') || '0') : '0';
        const resolvedCover = rowImg ? (rowImg.getAttribute('data-resolved-cover-url') || '') : '';
        const payload = fbStep === '1' && resolvedCover
          ? { ...candidate, coverUrl: resolvedCover }
          : (fbStep === '2' ? { ...candidate, coverUrl: undefined } : candidate);
        materializeBtn.disabled = true;
        materializeBtn.textContent = TP_CATALOG_STR.addingBtn;
        fetch('/works/catalog-materialize', {
          method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify(payload),
        })
          .then(async (res) => {
            if (res.status === 401) { location.href = ${JSON.stringify(loginBase)} + encodeURIComponent(location.pathname + location.search); return; }
            const data = await res.json().catch((error) => { console.warn('[touched.page] Catalog materialize JSON parse fallback:', error); return null; });
            if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || TP_CATALOG_STR.materializeFailed);
            const targetHref = data.canonicalPath || ('/works/' + encodeURIComponent(data.publicId || data.workId || ''));
            materializeBtn.replaceWith(makeAddedBadgeLink(targetHref));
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
        const input = root.querySelector('[data-ws-search-input]');
        if (input) input.value = '';
        wsClearBtn.hidden = true;
        ['[data-ws-hint]', '[data-ws-external-section]', '[data-ws-external-chips]'].forEach((sel) => { const el = root.querySelector(sel); if (el) el.hidden = true; });
        const extChips = root.querySelector('[data-ws-external-chips]');
        if (extChips) extChips.innerHTML = '';
        root.setAttribute('data-ws-ext-active', '0'); root.removeAttribute('data-ws-ext-query');
        const media = root.getAttribute('data-ws-media') || 'all';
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
            if (res.status === 401) { location.href = ${JSON.stringify(loginBase)} + encodeURIComponent(location.pathname + location.search); return; }
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const targetHref = '/works/' + encodeURIComponent(workId);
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
    submit: `      const wsForm = e.target.closest('[data-works-search-form]');
      if (wsForm) {
        e.preventDefault();
        const root = wsForm.closest('[data-works-search-page]');
        if (!root) return;
        const q = (root.querySelector('[data-ws-search-input]')?.value || '').trim(), media = root.getAttribute('data-ws-media') || 'all';
        syncWsUrl(q, media); loadWsLocalResults(root, q, media);
        if (root.getAttribute('data-ws-signed-in') === 'true') runWsExternalSearch(root, q, media);
        return;
      }
`,
    after: `    document.addEventListener('error', (ev) => recoverCatalogCoverImg(ev.target), true);
    document.addEventListener('load', (ev) => {
      const img = ev.target;
      if (!img || img.tagName !== 'IMG' || !img.hasAttribute('data-catalog-cover')) return;
      if (img.naturalWidth > 0 && img.naturalHeight > 0 && img.naturalWidth > img.naturalHeight * 1.25) {
        const wrap = img.closest('.tp-catalog-thumb-wrap, .tp-ws-thumb-wrap, .tp-add-work-thumb-wrap');
        if (wrap) wrap.classList.add('is-square-artwork');
      }
    }, true);
    document.addEventListener('input', (e) => {
      if (!e.target || !e.target.matches?.('[data-ws-search-input]')) return;
      const root = e.target.closest('[data-works-search-page]');
      if (!root) return;
      const val = e.target.value || '', clearBtn = root.querySelector('[data-ws-search-clear]'), hintEl = root.querySelector('[data-ws-hint]');
      if (clearBtn) clearBtn.hidden = !val.trim(); if (hintEl) hintEl.hidden = true;
      const media = root.getAttribute('data-ws-media') || 'all';
      clearTimeout(tpWsLocalTimer);
      tpWsLocalTimer = setTimeout(() => { syncWsUrl(val.trim(), media); loadWsLocalResults(root, val.trim(), media); }, 140);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target && e.target.matches?.('[data-add-work-search]')) {
        e.preventDefault(); const dlg = e.target.closest('[data-add-work-dialog]'); if (dlg) triggerAddWorkExternalSearch(dlg);
      }
    });
    const initWorksSearchMount = () => {
      clearTimeout(tpWsLocalTimer); tpWsLocalAbort = null; tpWsExternalAbort = null;
      const root = document.querySelector('[data-works-search-page]');
      if (!root) return;
      const input = root.querySelector('[data-ws-search-input]'), clearBtn = root.querySelector('[data-ws-search-clear]');
      if (input && clearBtn) clearBtn.hidden = !input.value.trim();
      root.querySelectorAll('img[data-catalog-cover]').forEach((img) => { if (img.complete && img.naturalWidth === 0) recoverCatalogCoverImg(img); });
    };
`,
  };
}
