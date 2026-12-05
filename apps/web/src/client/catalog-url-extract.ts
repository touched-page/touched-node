export function renderCatalogUrlExtractScript(): string {
  return `    const isCatalogUrlQuery = (raw) => {
      const s = String(raw || '').trim();
      if (!s || s.length > 2048 || /\\s/.test(s) || !/^https?:\\/\\//i.test(s)) return false;
      try {
        const u = new URL(s);
        return (u.protocol === 'https:' || u.protocol === 'http:') && Boolean(u.hostname);
      } catch (error) {
        console.warn('[touched.page] Catalog URL query parse skipped:', error);
        return false;
      }
    };

    const isCatalogCandidatePersonal = (candidate) => {
      if (!candidate) return false;
      const ns = String(candidate.namespace || '').trim().toLowerCase();
      return candidate.sourceVerified === false || ns === 'web' || ns === 'podcast_rss';
    };

    const buildCatalogMaterializeRequest = (candidate, row) => {
      const rowImg = row ? row.querySelector('img[data-catalog-cover]') : null;
      const fbStep = rowImg ? (rowImg.getAttribute('data-fallback-step') || '0') : '0';
      const resolvedCover = rowImg ? (rowImg.getAttribute('data-resolved-cover-url') || '') : '';
      const coverUrl = fbStep === '1' && resolvedCover ? resolvedCover : (fbStep === '2' ? undefined : candidate.coverUrl);
      if (isCatalogCandidatePersonal(candidate)) {
        const creatorText = candidate.creator || candidate.creatorText;
        return {
          endpoint: '/works/create',
          payload: {
            title: candidate.title || candidate.primaryTitle || '',
            mediaType: candidate.mediaType || candidate.category || 'other',
            ...(candidate.subtype ? { subtype: candidate.subtype } : {}),
            sourceUrl: candidate.canonicalUrl || '',
            ...(coverUrl ? { coverUrl } : {}),
            ...(creatorText ? { creatorText } : {}),
            ...(candidate.releaseYear ? { releaseYear: candidate.releaseYear } : {}),
            ...(candidate.altTitles ? { altTitles: candidate.altTitles } : {}),
            isNsfw: isCatalogCandidateNsfw(candidate),
            skipLiveFetch: true,
          },
        };
      }
      const { relatedSourceKeys: _rsk, relatedWorkHint: _rwh, _fromUrlExtract: _fue, ...cleanCandidate } = candidate;
      return {
        endpoint: '/works/catalog-materialize',
        payload: {
          ...cleanCandidate,
          coverUrl,
          ...(candidate.catalogSig ? { catalogSig: candidate.catalogSig } : {}),
        },
      };
    };

    const syncGuestUrlHint = (root, rawQuery) => {
      if (!root || root.getAttribute('data-ws-signed-in') === 'true') return;
      const hintWrap = root.querySelector('[data-ws-guest-hint]');
      const hintText = root.querySelector('[data-ws-guest-hint-text]') || (hintWrap ? hintWrap.querySelector('span') : null);
      if (!hintWrap || !hintText) return;
      if (isCatalogUrlQuery(rawQuery)) {
        hintText.textContent = TP_CATALOG_STR.guestUrlExtractHint;
        hintWrap.setAttribute('data-ws-guest-url-hint', '1');
      } else {
        hintText.textContent = TP_CATALOG_STR.guestExternalHint;
        hintWrap.removeAttribute('data-ws-guest-url-hint');
      }
    };

    const renderUrlExtractBlockedHtml = (rawUrl, messageText) =>
      '<div class="tp-ws-extract-notice" data-ws-extract-notice role="status">'
      + '<p class="tp-ws-extract-notice-text">' + escapeClientHtml(messageText) + '</p>'
      + '<button type="button" class="tp-btn-outline tp-btn-sm tp-ws-extract-manual-btn" data-ws-switch-create-url="' + escapeClientHtml(rawUrl) + '">'
      + escapeClientHtml(TP_CATALOG_STR.urlExtractManualBtn)
      + '</button></div>';

    const runWsUrlExtract = async (root, rawUrl) => {
      if (!root || root.getAttribute('data-ws-signed-in') !== 'true') return;
      const targetUrl = String(rawUrl || '').trim();
      if (!isCatalogUrlQuery(targetUrl)) return;
      const hintEl = root.querySelector('[data-ws-hint]');
      if (hintEl) hintEl.hidden = true;
      root.setAttribute('data-ws-ext-active', '1');
      root.setAttribute('data-ws-ext-query', targetUrl);
      abortQuietly(tpWsExternalAbort, 'URL extract');
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      tpWsExternalAbort = ctrl;
      const isCurrent = () => !ctrl || tpWsExternalAbort === ctrl;

      const sectionEl = root.querySelector('[data-ws-external-section]');
      const localSectionEl = root.querySelector('[data-ws-local-section]');
      if (localSectionEl) localSectionEl.hidden = true;
      const titleEl = sectionEl ? sectionEl.querySelector('[data-ws-external-title]') : null;
      const loadingEl = root.querySelector('[data-ws-external-loading]');
      const resultsEl = root.querySelector('[data-ws-external-results]');
      const statusEl = root.querySelector('[data-ws-external-status]');
      const noteEl = root.querySelector('[data-ws-external-note]');
      const chipsEl = root.querySelector('[data-ws-external-chips]');
      const triggerBtn = root.querySelector('[data-ws-external-btn]');

      if (sectionEl) sectionEl.hidden = false;
      if (titleEl) titleEl.textContent = TP_CATALOG_STR.urlExtractSectionTitle;
      if (loadingEl) loadingEl.hidden = false;
      if (resultsEl) resultsEl.innerHTML = '';
      if (chipsEl) { chipsEl.innerHTML = ''; chipsEl.hidden = true; }
      if (statusEl) { statusEl.hidden = true; statusEl.textContent = ''; }
      if (noteEl) { noteEl.hidden = true; noteEl.textContent = ''; }

      const edgeUrl = (root.getAttribute('data-catalog-edge-url') || '').trim();
      const canDirectCors = typeof isDirectCorsExtractableUrl === 'function' && isDirectCorsExtractableUrl(targetUrl);
      const bridgeAvailable = typeof hasLocalFetchBridge === 'function' && hasLocalFetchBridge();
      const localOnly = bridgeAvailable && typeof getLocalFetchMode === 'function' && getLocalFetchMode() === 'local_only';
      if (!edgeUrl && !canDirectCors && !bridgeAvailable) {
        if (loadingEl) loadingEl.hidden = true;
        if (resultsEl) resultsEl.innerHTML = renderUrlExtractBlockedHtml(targetUrl, TP_CATALOG_STR.urlExtractUnavailable);
        return;
      }

      setCatalogTriggerLoading(triggerBtn, true, TP_CATALOG_STR.urlExtracting);
      const signal = ctrl ? ctrl.signal : undefined;
      try {
        const byok = typeof ensureCatalogByokHydrated === 'function'
          ? await ensureCatalogByokHydrated()
          : (typeof readCatalogByok === 'function' ? readCatalogByok() : { bangumiToken: '' });
        if (!isCurrent()) return;
        const locale = resolveCatalogLocale();
        let res = null;
        if (bridgeAvailable) {
          if (canDirectCors && typeof clientExtractDirectCorsUrl === 'function') {
            try {
              const direct = await clientExtractDirectCorsUrl(targetUrl, locale, signal, byok);
              if (direct && direct.ok && direct.candidate) res = direct;
            } catch (directErr) {
              if (directErr && directErr.name === 'AbortError' && signal && signal.aborted) return;
              console.warn('[touched.page] Direct CORS URL extract fallback:', directErr);
            }
            if (!isCurrent()) return;
          }
          if ((!res || !res.ok || !res.candidate) && typeof clientExtractUrlViaLocalBridge === 'function') {
            try {
              res = await clientExtractUrlViaLocalBridge(targetUrl, locale, signal);
            } catch (localErr) {
              if (localErr && localErr.name === 'AbortError' && signal && signal.aborted) return;
              console.warn('[touched.page] Local bridge URL extract failed:', localErr);
            }
            if (!isCurrent()) return;
          }
          if ((!res || !res.ok || !res.candidate) && !localOnly && edgeUrl) {
            const edgeRes = await requestEdgeExtractUrl(edgeUrl, targetUrl, locale, signal, root);
            if (!isCurrent()) return;
            if (edgeRes) res = edgeRes;
          }
        } else {
          const isBangumiDirect = Boolean(
            typeof parseBangumiSubjectIdFromUrl === 'function' &&
            parseBangumiSubjectIdFromUrl(targetUrl) &&
            byok &&
            byok.bangumiToken,
          );
          if (isBangumiDirect && typeof clientExtractDirectCorsUrl === 'function') {
            try {
              const directBgm = await clientExtractDirectCorsUrl(targetUrl, locale, signal, byok);
              if (directBgm && directBgm.ok && directBgm.candidate) res = directBgm;
            } catch (bgmErr) {
              if (bgmErr && bgmErr.name === 'AbortError' && signal && signal.aborted) return;
              console.warn('[touched.page] Direct Bangumi URL extract fallback:', bgmErr);
            }
            if (!isCurrent()) return;
          }
          if ((!res || !res.ok || !res.candidate) && edgeUrl) {
            res = await requestEdgeExtractUrl(edgeUrl, targetUrl, locale, signal, root);
            if (!isCurrent()) return;
          }
          if ((!res || !res.ok || !res.candidate) && !isBangumiDirect && typeof clientExtractDirectCorsUrl === 'function') {
            try {
              const direct = await clientExtractDirectCorsUrl(targetUrl, locale, signal, byok);
              if (direct && direct.ok && direct.candidate) res = direct;
            } catch (directErr) {
              if (directErr && directErr.name === 'AbortError' && signal && signal.aborted) return;
              console.warn('[touched.page] Direct CORS URL extract fallback failed:', directErr);
            }
          }
        }
        if (!isCurrent()) return;
        if (res && res.ok && res.candidate) {
          const rawCand = res.candidate;
          const ns = String(rawCand.namespace || res.source?.namespace || 'web').trim().toLowerCase();
          const meta = TP_CATALOG_SOURCE_META[ns];
          const candidate = {
            ...rawCand,
            namespace: ns,
            sourceName: typeof resolveCatalogSourceName === 'function'
              ? resolveCatalogSourceName(ns, rawCand.sourceName)
              : (rawCand.sourceName || meta?.name || ns),
            badge: rawCand.badge || meta?.badge,
            sourceVerified: Boolean(res.source?.verified),
            _fromUrlExtract: true,
          };
          if (!candidate.canonicalUrl && res.source?.url) candidate.canonicalUrl = res.source.url;
          if (!candidate.sourceUrl && !candidate.canonicalUrl && res.source?.url) candidate.sourceUrl = res.source.url;
          await fetchCatalogOverlayClient([candidate], signal);
          if (!isCurrent()) return;
          if (loadingEl) loadingEl.hidden = true;
          if (resultsEl) resultsEl.innerHTML = renderCatalogCandidateRowsHtml([candidate], 'page');
          return;
        }
        if (loadingEl) loadingEl.hidden = true;
        const msg = res && res.status === 'challenge_blocked'
          ? TP_CATALOG_STR.urlExtractBlocked
          : (localOnly ? (TP_CATALOG_STR.urlExtractLocalOnlyHint || TP_CATALOG_STR.urlExtractFailed) : TP_CATALOG_STR.urlExtractFailed);
        if (resultsEl) resultsEl.innerHTML = renderUrlExtractBlockedHtml(targetUrl, msg);
      } catch (error) {
        if (error && error.name === 'AbortError' && signal && signal.aborted) return;
        if (!isCurrent()) return;
        console.warn('[touched.page] Catalog URL extract failed:', error);
        if (loadingEl) loadingEl.hidden = true;
        const errMsg = localOnly ? (TP_CATALOG_STR.urlExtractLocalOnlyHint || TP_CATALOG_STR.urlExtractFailed) : TP_CATALOG_STR.urlExtractFailed;
        if (resultsEl) resultsEl.innerHTML = renderUrlExtractBlockedHtml(targetUrl, errMsg);
      } finally {
        if (isCurrent()) setCatalogTriggerLoading(triggerBtn, false);
      }
    };
`;
}
