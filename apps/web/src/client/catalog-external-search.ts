export function renderCatalogExternalSearchScript(): string {
  return `    const TP_CATALOG_FALLBACK_POOL = new Set(['bangumi', 'vndb', 'itunes', 'googlebooks', 'neodb']);

    const fetchExternalCatalog = async (opts) => {
      const { query, media, edgeUrl, authEl, abortCtrl, sectionEl, loadingEl, resultsEl, statusEl, noteEl, chipsEl, triggerBtn, localResultsEl, variant, isCurrent } = opts;
      const titleEl = sectionEl ? sectionEl.querySelector('[data-ws-external-title]') : null;
      if (titleEl) titleEl.textContent = TP_CATALOG_STR.externalSectionTitle;
      if (sectionEl) sectionEl.hidden = false;
      if (loadingEl) loadingEl.hidden = false;
      if (resultsEl) resultsEl.innerHTML = '';
      if (chipsEl) { chipsEl.innerHTML = ''; chipsEl.hidden = true; }
      if (statusEl) { statusEl.hidden = true; statusEl.textContent = ''; }
      if (noteEl) { noteEl.hidden = true; noteEl.textContent = ''; }
      if (typeof tpCatalogCandidates === 'object' && tpCatalogCandidates) tpCatalogCandidates.clear();
      if (typeof tpCatalogMaterialized === 'object' && tpCatalogMaterialized) tpCatalogMaterialized.clear();
      setCatalogTriggerLoading(triggerBtn, true);

      const signal = abortCtrl ? abortCtrl.signal : undefined;
      const locale = resolveCatalogLocale();
      const bridgeActive = Boolean(
        typeof hasLocalFetchBridge === 'function' &&
        hasLocalFetchBridge() &&
        typeof runLocalBridgeProvider === 'function' &&
        typeof TP_LOCAL_BRIDGE_PROVIDERS !== 'undefined',
      );
      const localOnly = bridgeActive && typeof getLocalFetchMode === 'function' && getLocalFetchMode() === 'local_only';
      const effectiveEdgeUrl = localOnly ? '' : String(edgeUrl || '').trim();
      const byok = typeof ensureCatalogByokHydrated === 'function'
        ? await ensureCatalogByokHydrated()
        : (typeof readCatalogByok === 'function' ? readCatalogByok() : { bangumiToken: '', tmdbToken: '', omdbKey: '', googleBooksKey: '' });
      if ((signal && signal.aborted) || (typeof isCurrent === 'function' && !isCurrent())) return;
      const plan = planClientCatalogProviders(media || 'all', byok, query);
      const providerResults = new Map();
      const overlaidKeys = new Set();
      const degraded = new Set();
      let succeededCount = 0;
      let edgeFailed = false;
      let hasRenderedResults = false;
      let resultsDirty = false;
      const nowMs = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());
      const searchStartedAt = nowMs();

      const isAbort = (err) => Boolean((signal && signal.aborted) || (err && err.name === 'AbortError'));
      const isStillCurrent = () => !((signal && signal.aborted) || (typeof isCurrent === 'function' && !isCurrent()));
      const diag = (provider, state, startedAt, count, err) => {
        if (typeof console === 'undefined' || typeof console.debug !== 'function') return;
        const ms = Math.max(0, Math.round(nowMs() - startedAt));
        if (err) console.debug('[touched.page] catalog', provider, state, ms + 'ms', err?.message || err);
        else console.debug('[touched.page] catalog', provider, state, ms + 'ms', 'items=' + count);
      };

      const flushResults = (isFinal) => {
        if (!isStillCurrent()) return;
        const filtered = mergeAndInterleaveCatalogCandidates(Array.from(providerResults.values()), {
          hideNsfw: isClientNsfwHidden(),
          localIds: collectVisibleLocalWorkIds(localResultsEl),
          query,
        });
        if (filtered.length > 0) {
          if (loadingEl) loadingEl.hidden = true;
          if (statusEl) { statusEl.hidden = true; statusEl.textContent = ''; }
          if (resultsDirty && resultsEl) {
            resultsDirty = false;
            resultsEl.innerHTML = renderCatalogCandidateRowsHtml(filtered, variant);
            renderCatalogSourceChipsFromRows(chipsEl, resultsEl);
            hasRenderedResults = true;
          }
        } else if (isFinal) {
          if (loadingEl) loadingEl.hidden = true;
          if (resultsEl && hasRenderedResults) resultsEl.innerHTML = '';
          if (chipsEl) { chipsEl.innerHTML = ''; chipsEl.hidden = true; }
          if (statusEl) {
            statusEl.textContent = succeededCount === 0 && (edgeFailed || degraded.size > 0)
              ? TP_CATALOG_STR.externalFailed
              : TP_CATALOG_STR.externalEmpty;
            statusEl.hidden = false;
          }
        }
        if (isFinal && noteEl) {
          if (degraded.size > 0) {
            noteEl.textContent = TP_CATALOG_STR.partialDegraded;
            noteEl.hidden = false;
          } else {
            noteEl.hidden = true;
            noteEl.textContent = '';
          }
        }
      };

      const absorbBatch = async (slotKey, items) => {
        if (!Array.isArray(items) || !items.length || !isStillCurrent()) return;
        const needOverlay = [];
        for (const c of items) {
          if (!c || !c.namespace || !c.externalId) continue;
          const k = String(c.namespace).trim().toLowerCase() + ':' + String(c.externalId).trim();
          if (!overlaidKeys.has(k)) {
            overlaidKeys.add(k);
            needOverlay.push(c);
          }
        }
        if (needOverlay.length > 0) {
          await fetchCatalogOverlayClient(needOverlay, signal);
          if (!isStillCurrent()) return;
        }
        providerResults.set(slotKey, items);
        resultsDirty = true;
        flushResults(false);
      };

      const runDirectFreeWithFallback = async (pid) => {
        const startedAt = nowMs();
        try {
          const items = await runSingleClientProvider(pid, query, media || 'all', locale, signal, byok);
          if (!isStillCurrent()) return;
          succeededCount += 1;
          diag(pid, 'direct_ok', startedAt, items.length);
          if (items.length > 0) await absorbBatch('direct:' + pid, items);
        } catch (error) {
          if (isAbort(error) || !isStillCurrent()) return;
          diag(pid, error?.name === 'TimeoutError' ? 'direct_timeout' : 'direct_error', startedAt, 0, error);
          if (!effectiveEdgeUrl || !TP_CATALOG_FALLBACK_POOL.has(pid)) {
            degraded.add(pid);
            return;
          }
          const fbStartedAt = nowMs();
          try {
            const fbData = await requestEdgeSingleFallbackProvider(effectiveEdgeUrl, query, media || 'all', locale, pid, signal, authEl);
            if (!isStillCurrent()) return;
            const fbItems = Array.isArray(fbData?.candidates) ? fbData.candidates : [];
            const fbDegraded = Array.isArray(fbData?.degradedProviders) ? fbData.degradedProviders : [];
            if (fbItems.length > 0 || !fbDegraded.includes(pid)) succeededCount += 1;
            fbDegraded.forEach((p) => degraded.add(p));
            diag(pid, 'fallback_ok', fbStartedAt, fbItems.length);
            if (fbItems.length > 0) await absorbBatch('fallback:' + pid, fbItems);
          } catch (fbError) {
            if (isAbort(fbError) || !isStillCurrent()) return;
            degraded.add(pid);
            diag(pid, fbError?.name === 'TimeoutError' ? 'fallback_timeout' : 'fallback_error', fbStartedAt, 0, fbError);
            console.warn('[touched.page] Edge catalog fallback failed (' + pid + '):', fbError);
          }
        }
      };

      const runByokProvider = async (pid) => {
        const startedAt = nowMs();
        try {
          const items = await runSingleClientProvider(pid, query, media || 'all', locale, signal, byok);
          if (!isStillCurrent()) return;
          succeededCount += 1;
          diag(pid, 'byok_ok', startedAt, items.length);
          if (items.length > 0) await absorbBatch('byok:' + pid, items);
        } catch (error) {
          if (isAbort(error) || !isStillCurrent()) return;
          degraded.add(pid);
          diag(pid, error?.name === 'TimeoutError' ? 'byok_timeout' : 'byok_error', startedAt, 0, error);
          console.warn('[touched.page] BYOK catalog provider failed (' + pid + '):', error);
        }
      };

      const runKeyedEdgeProvider = async (pid) => {
        const startedAt = nowMs();
        try {
          const data = await requestEdgeSingleProvider(effectiveEdgeUrl, query, media || 'all', locale, pid, signal, authEl);
          if (!isStillCurrent()) return;
          const items = Array.isArray(data?.candidates) ? data.candidates : [];
          const deg = Array.isArray(data?.degradedProviders) ? data.degradedProviders : [];
          if (items.length > 0 || !deg.includes(pid)) succeededCount += 1;
          deg.forEach((p) => degraded.add(p));
          diag(pid, 'edge_ok', startedAt, items.length);
          if (items.length > 0) await absorbBatch('edge:' + pid, items);
        } catch (error) {
          if (isAbort(error) || !isStillCurrent()) return;
          edgeFailed = true;
          degraded.add(pid);
          diag(pid, error?.name === 'TimeoutError' ? 'edge_timeout' : 'edge_error', startedAt, 0, error);
          console.warn('[touched.page] Edge catalog provider failed (' + pid + '):', error);
        }
      };

      const runKeylessEdgeBatch = async (slotKey, providers) => {
        const startedAt = nowMs();
        try {
          const data = await requestEdgeKeylessProviders(effectiveEdgeUrl, query, media || 'all', locale, providers, signal, authEl);
          if (!isStillCurrent()) return;
          const items = Array.isArray(data?.candidates) ? data.candidates : [];
          const deg = Array.isArray(data?.degradedProviders) ? data.degradedProviders : [];
          if (items.length > 0 || deg.length < providers.length) succeededCount += 1;
          deg.forEach((p) => degraded.add(p));
          diag(slotKey, 'edge_ok', startedAt, items.length);
          if (items.length > 0) await absorbBatch(slotKey, items);
        } catch (error) {
          if (isAbort(error) || !isStillCurrent()) return;
          providers.forEach((p) => degraded.add(p));
          diag(slotKey, error?.name === 'TimeoutError' ? 'edge_timeout' : 'edge_error', startedAt, 0, error);
          console.warn('[touched.page] Edge keyless catalog fetch failed (' + slotKey + '):', error);
        }
      };

      const runLocalBridgeWithFallback = async (pid, fallbackKind) => {
        const startedAt = nowMs();
        try {
          const items = await runLocalBridgeProvider(pid, query, media || 'all', locale, signal);
          if (!isStillCurrent()) return;
          succeededCount += 1;
          diag(pid, 'local_bridge_ok', startedAt, items.length);
          if (items.length > 0) await absorbBatch('local:' + pid, items);
        } catch (error) {
          if (isAbort(error) || !isStillCurrent()) return;
          diag(pid, error?.name === 'TimeoutError' ? 'local_bridge_timeout' : 'local_bridge_error', startedAt, 0, error);
          if (!effectiveEdgeUrl) {
            degraded.add(pid);
            return;
          }
          const fbStartedAt = nowMs();
          try {
            const fbData = fallbackKind === 'single'
              ? await requestEdgeSingleProvider(effectiveEdgeUrl, query, media || 'all', locale, pid, signal, authEl)
              : await requestEdgeKeylessProviders(effectiveEdgeUrl, query, media || 'all', locale, [pid], signal, authEl);
            if (!isStillCurrent()) return;
            const fbItems = Array.isArray(fbData?.candidates) ? fbData.candidates : [];
            const fbDegraded = Array.isArray(fbData?.degradedProviders) ? fbData.degradedProviders : [];
            if (fbItems.length > 0 || !fbDegraded.includes(pid)) succeededCount += 1;
            fbDegraded.forEach((p) => degraded.add(p));
            diag(pid, 'local_bridge_edge_fb_ok', fbStartedAt, fbItems.length);
            if (fbItems.length > 0) await absorbBatch('edge:' + pid, fbItems);
          } catch (fbError) {
            if (isAbort(fbError) || !isStillCurrent()) return;
            if (fallbackKind === 'single') edgeFailed = true;
            degraded.add(pid);
            diag(pid, fbError?.name === 'TimeoutError' ? 'local_bridge_edge_fb_timeout' : 'local_bridge_edge_fb_error', fbStartedAt, 0, fbError);
            console.warn('[touched.page] Edge fallback after local bridge failed (' + pid + '):', fbError);
          }
        }
      };

      try {
        const activeMedia = media || 'all';
        const edgeList = Array.isArray(plan.edgeProviders) ? plan.edgeProviders : [];
        const keylessList = Array.isArray(plan.keylessEdgeProviders) ? plan.keylessEdgeProviders : [];
        const localCapableEdge = bridgeActive ? edgeList.filter((p) => TP_LOCAL_BRIDGE_PROVIDERS.has(p)) : [];
        const remoteOnlyEdge = bridgeActive ? edgeList.filter((p) => !TP_LOCAL_BRIDGE_PROVIDERS.has(p)) : edgeList;
        const localCapableKeyless = bridgeActive ? keylessList.filter((p) => TP_LOCAL_BRIDGE_PROVIDERS.has(p)) : [];
        if (bridgeActive && (activeMedia === 'all' || activeMedia === 'film' || activeMedia === 'book') && !localCapableKeyless.includes('mal')) {
          localCapableKeyless.push('mal');
        }
        const remoteOnlyKeyless = bridgeActive ? keylessList.filter((p) => !TP_LOCAL_BRIDGE_PROVIDERS.has(p)) : keylessList;
        const cjkKeylessSet = new Set(['douban', 'novelpia', 'naverseries', 'weread', 'qidian', 'bookwalker', 'erogamescape']);
        const cjkKeyless = remoteOnlyKeyless.filter((p) => cjkKeylessSet.has(p));
        const globalKeyless = remoteOnlyKeyless.filter((p) => !cjkKeylessSet.has(p));
        const tasks = [
          ...plan.directFree.map(runDirectFreeWithFallback),
          ...plan.directByok.map(runByokProvider),
          ...localCapableEdge.map((p) => runLocalBridgeWithFallback(p, 'single')),
          ...localCapableKeyless.map((p) => runLocalBridgeWithFallback(p, 'keyless')),
          ...(effectiveEdgeUrl ? remoteOnlyEdge.map(runKeyedEdgeProvider) : []),
          ...(effectiveEdgeUrl && cjkKeyless.length > 0 ? [runKeylessEdgeBatch('edge:keyless-cjk', cjkKeyless)] : []),
          ...(effectiveEdgeUrl && globalKeyless.length > 0 ? [runKeylessEdgeBatch('edge:keyless', globalKeyless)] : []),
        ];
        await Promise.all(tasks);
        if (!isStillCurrent()) return;
        flushResults(true);
        diag('summary', 'complete', searchStartedAt, providerResults.size);
      } catch (error) {
        if (isAbort(error) || !isStillCurrent()) return;
        console.warn('[touched.page] External catalog search failed:', error);
        if (loadingEl) loadingEl.hidden = true;
        if (statusEl) { statusEl.textContent = TP_CATALOG_STR.externalFailed; statusEl.hidden = false; }
      } finally {
        if (typeof isCurrent !== 'function' || isCurrent()) setCatalogTriggerLoading(triggerBtn, false);
      }
    };
`;
}
