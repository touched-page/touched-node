import type { ClientScriptConfig, ClientScriptParts } from './index.js';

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
    const TP_CATALOG_FALLBACK_BADGES = {
      bangumi: { label: 'BG', bg: '#F09199', fg: '#FFFFFF', icon: 'bangumi' }, steam: { label: 'ST', bg: '#132E53', fg: '#FFFFFF', icon: 'steam' },
      vndb: { label: 'VN', bg: '#142841', fg: '#FFFFFF', icon: 'vndb' }, applemusic: { label: 'AM', bg: '#D9264E', fg: '#FFFFFF', icon: 'music' },
      googlebooks: { label: 'GB', bg: '#1A73E8', fg: '#FFFFFF', icon: 'book' }, tmdb: { label: 'TM', bg: '#032541', fg: '#90CEA1', icon: 'tmdb' },
      igdb: { label: 'IG', bg: '#6441A5', fg: '#FFFFFF', icon: 'game' },
    };
    const tpCatalogCandidates = new Map();
    let tpCatalogCandidateSeq = 0, tpWsLocalTimer = null, tpWsLocalAbort = null, tpWsExternalAbort = null, tpAddWorkExtAbort = null;

    const abortQuietly = (ctrl, tag) => {
      if (!ctrl) return;
      try { ctrl.abort(); } catch (error) { console.warn('[touched.page] ' + tag + ' abort skipped:', error); }
    };
    const makeAddedBadgeLink = (href) => {
      const link = document.createElement('a');
      link.href = href; link.className = 'tp-add-work-added-tag tp-catalog-added-link';
      link.setAttribute('data-added', 'true'); link.textContent = TP_CATALOG_STR.addedBadge;
      return link;
    };
    const setMediaPillSelection = (scope, sel, activeBtn) => {
      scope.querySelectorAll(sel).forEach((b) => {
        const active = b === activeBtn;
        b.classList.toggle('is-active', active); b.setAttribute('aria-pressed', String(active));
      });
    };
    const stripNsfwCoverVeil = (wrap) => {
      if (!wrap) return;
      wrap.classList.remove('tp-nsfw-cover', 'is-nsfw-blurred', 'is-nsfw-revealed', 'is-nsfw-compact');
      ['role', 'tabindex', 'aria-pressed', 'aria-label', 'title', 'data-nsfw-cover', 'data-nsfw-revealed', 'data-nsfw-reveal-label', 'data-nsfw-hide-label'].forEach((a) => wrap.removeAttribute(a));
      wrap.querySelectorAll('[data-nsfw-veil], [data-nsfw-reblur-chip]').forEach((el) => el.remove());
    };
    const collectVisibleLocalWorkIds = (container) => {
      const ids = new Set();
      if (!container) return ids;
      container.querySelectorAll('[data-ws-work-id], [data-local-work-id]').forEach((el) => {
        const id = (el.getAttribute('data-ws-work-id') || el.getAttribute('data-local-work-id') || '').trim();
        if (id) ids.add(id);
      });
      return ids;
    };
    const pruneDuplicateExternalRows = (localEl, extEl, statusEl) => {
      if (!localEl || !extEl) return;
      const localIds = collectVisibleLocalWorkIds(localEl);
      if (!localIds.size) return;
      let removed = 0;
      extEl.querySelectorAll('.tp-catalog-row[data-catalog-existing-id]').forEach((row) => {
        const eid = (row.getAttribute('data-catalog-existing-id') || '').trim();
        if (eid && localIds.has(eid)) { row.remove(); removed += 1; }
      });
      if (removed > 0 && !extEl.children.length && statusEl) { statusEl.textContent = TP_CATALOG_STR.externalEmpty; statusEl.hidden = false; }
    };
    const resolveCatalogCoverSrc = (url, isNsfw) => {
      const raw = String(url || '').trim();
      if (!raw) return '';
      return isNsfw ? raw : (TP_CATALOG_PROXY_RE.test(raw) ? '/api/proxy/image?url=' + encodeURIComponent(raw) : raw);
    };
    const makeClientEditorialCover = (title, sub) => {
      const safeT = escapeClientHtml(String(title || '').slice(0, 10) || 'T');
      const safeS = escapeClientHtml(String(sub || 'WORK').slice(0, 12));
      const light = document.documentElement.getAttribute('data-theme') === 'light';
      const bg = light ? '#EEF2F7' : '#17171C', bd = light ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.1)';
      const fg = light ? '#0F172A' : '#E4E4E7', subFg = light ? '#64748B' : '#787882';
      return 'data:image/svg+xml;utf8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 180"><rect width="120" height="180" fill="' + bg + '"/>'
        + '<rect x="10" y="10" width="100" height="160" rx="4" fill="none" stroke="' + bd + '" stroke-width="1"/>'
        + '<text x="60" y="88" text-anchor="middle" fill="' + fg + '" font-family="sans-serif" font-size="13" font-weight="600">' + safeT + '</text>'
        + '<text x="60" y="112" text-anchor="middle" fill="' + subFg + '" font-family="sans-serif" font-size="9">' + safeS + '</text></svg>'
      );
    };
    const recoverCatalogCoverImg = (img) => {
      if (!img || img.tagName !== 'IMG' || !img.hasAttribute('data-catalog-cover')) return;
      const step = img.getAttribute('data-fallback-step') || '0', isNsfw = img.getAttribute('data-cover-nsfw') === '1', fb = img.getAttribute('data-cover-fallback') || '';
      if (step === '0' && fb) {
        img.setAttribute('data-fallback-step', '1'); img.setAttribute('data-resolved-cover-url', fb);
        img.src = resolveCatalogCoverSrc(fb, isNsfw); return;
      }
      if (step !== '2') {
        img.setAttribute('data-fallback-step', '2'); img.setAttribute('data-resolved-cover-url', '');
        img.src = makeClientEditorialCover(img.getAttribute('alt') || '', img.getAttribute('data-cover-sub') || '');
        stripNsfwCoverVeil(img.closest('.tp-nsfw-cover'));
      }
    };
    const cleanCatalogTitle = (raw) =>
      String(raw || '').replace(/\\s*[\\(（][^\\)）]*[\\)）]\\s*$/, '').trim() || String(raw || '').trim();

    const buildCatalogCoverWrapHtml = (opts) => {
      const wrapCls = opts.wrapClass || 'tp-catalog-thumb-wrap';
      const imgCls = opts.imgClass || 'tp-catalog-thumb';
      const isNsfw = Boolean(opts.isNsfw);
      const rawCover = String(opts.coverUrl || '').trim();
      const hasArtwork = Boolean(rawCover) && !/^data:image\\/svg\\+xml/i.test(rawCover);
      const blur = isNsfw && hasArtwork && typeof shouldBlurNsfwClient === 'function' && shouldBlurNsfwClient();
      const src = resolveCatalogCoverSrc(opts.coverUrl, isNsfw) || makeClientEditorialCover(opts.title, opts.subLabel);
      const fbAttr = opts.coverFallbackUrl ? ' data-cover-fallback="' + escapeClientHtml(opts.coverFallbackUrl) + '"' : '';
      const nsfwImgAttrs = isNsfw ? ' data-no-proxy="1" data-nsfw-img="1"' : '';
      const imgHtml = '<img class="' + imgCls + '" data-catalog-cover="1" data-cover-nsfw="' + (isNsfw ? '1' : '0')
        + '" data-cover-sub="' + escapeClientHtml(opts.subLabel || '') + '"' + fbAttr + nsfwImgAttrs
        + ' referrerpolicy="no-referrer" src="' + escapeClientHtml(src) + '" alt="' + escapeClientHtml(opts.title) + '" loading="lazy" />';
      if (blur) {
        const rev = escapeClientHtml(TP_CATALOG_NSFW_STR.reveal);
        const hid = escapeClientHtml(TP_CATALOG_NSFW_STR.hide);
        const veil = '<span class="tp-nsfw-veil" data-nsfw-veil aria-hidden="true"><span class="tp-nsfw-veil-pill">' + TP_CATALOG_EYE_OFF_SVG + '<span>NSFW</span></span></span>'
          + '<span class="tp-nsfw-reblur-chip" data-nsfw-reblur-chip aria-hidden="true">' + TP_CATALOG_EYE_OFF_SVG + '<span>NSFW</span></span>';
        return '<div class="' + wrapCls + ' tp-nsfw-cover is-nsfw-blurred is-nsfw-compact" role="button" tabindex="0" aria-pressed="false" aria-label="' + rev
          + '" data-nsfw-cover="1" data-nsfw-revealed="false" data-nsfw-reveal-label="' + rev + '" data-nsfw-hide-label="' + hid + '" title="' + rev + '">' + imgHtml + veil + '</div>';
      }
      return opts.href
        ? '<a href="' + escapeClientHtml(opts.href) + '" class="' + wrapCls + '">' + imgHtml + '</a>'
        : '<span class="' + wrapCls + '">' + imgHtml + '</span>';
    };

    const renderCatalogCandidateRowsHtml = (candidates, variant) => {
      const isPage = variant === 'page';
      const wrapClass = isPage ? 'tp-ws-thumb-wrap' : 'tp-catalog-thumb-wrap';
      const imgClass = isPage ? 'tp-ws-thumb' : 'tp-catalog-thumb';
      return (candidates || []).map((c) => {
        tpCatalogCandidateSeq += 1;
        const key = 'cat_' + tpCatalogCandidateSeq;
        tpCatalogCandidates.set(key, c);
        const title = cleanCatalogTitle(c.title || c.primaryTitle || '');
        const isNsfw = Boolean(c.isNsfw);
        const showNsfwTag = isNsfw && typeof shouldBlurNsfwClient === 'function' && shouldBlurNsfwClient();
        const existingId = String(c.existingPublicId || c.existingWorkId || '').trim();
        const existingHref = existingId ? ('/works/' + encodeURIComponent(existingId)) : '';
        const ns = String(c.namespace || '').trim().toLowerCase();
        const badgeHtml = '<span class="tp-catalog-source-badge" aria-hidden="true">' + renderSourceBadgeSvgClient(c.badge || TP_CATALOG_FALLBACK_BADGES[ns] || null) + '</span>';
        const mediaText = TP_CATALOG_MEDIA_LABELS[c.mediaType] || TP_CATALOG_MEDIA_LABELS[c.category] || c.mediaType || '';
        const subParts = [String(c.sourceName || ns || '').trim(), mediaText, Number(c.releaseYear) > 0 ? String(c.releaseYear) : '', String(c.creator || c.creatorText || '').trim()].filter(Boolean);
        const coverHtml = buildCatalogCoverWrapHtml({ wrapClass, imgClass, coverUrl: c.coverUrl || '', coverFallbackUrl: c.coverFallbackUrl || c.fallbackCoverUrl || '', isNsfw, title, subLabel: mediaText, href: existingHref });
        const titleEl = existingHref
          ? '<a href="' + escapeClientHtml(existingHref) + '" class="tp-catalog-item-title-link" data-catalog-title-slot>' + escapeClientHtml(title) + '</a>'
          : '<span class="tp-catalog-item-title-text" data-catalog-title-slot>' + escapeClientHtml(title) + '</span>';
        const actionHtml = c.inLibrary
          ? (existingHref
            ? '<a href="' + escapeClientHtml(existingHref) + '" class="tp-add-work-added-tag tp-catalog-added-link" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</a>'
            : '<span class="tp-add-work-added-tag" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</span>')
          : '<button type="button" class="tp-btn-outline tp-btn-sm tp-catalog-materialize-btn" data-catalog-materialize="' + escapeClientHtml(key) + '">' + escapeClientHtml(TP_CATALOG_STR.addBtn) + '</button>';
        const existingAttr = existingId ? ' data-catalog-existing-id="' + escapeClientHtml(existingId) + '"' : '';
        return '<div class="tp-catalog-row" role="listitem" data-catalog-namespace="' + escapeClientHtml(ns) + '"' + existingAttr + '>'
          + coverHtml + '<div class="tp-catalog-meta"><div class="tp-catalog-item-title-row">' + titleEl + (showNsfwTag ? '<span class="tp-nsfw-tag" data-nsfw-badge>NSFW</span>' : '') + '</div>'
          + '<div class="tp-catalog-item-sub">' + badgeHtml + (subParts.length ? '<span class="tp-catalog-sub-text">' + escapeClientHtml(subParts.join(' · ')) + '</span>' : '') + '</div></div>'
          + actionHtml + '</div>';
      }).join('');
    };

    const setCatalogTriggerLoading = (btn, loading) => {
      if (!btn) return;
      btn.disabled = Boolean(loading);
      btn.classList.toggle('is-loading', Boolean(loading));
      const lbl = btn.querySelector('[data-catalog-btn-label]');
      if (lbl) lbl.textContent = loading ? TP_CATALOG_STR.searchingExternal : TP_CATALOG_STR.searchExternalBtn;
    };

    const fetchExternalCatalog = (opts) => {
      const { query, media, abortCtrl, sectionEl, loadingEl, resultsEl, statusEl, noteEl, triggerBtn, localResultsEl, extCreateEl, variant, isCurrent } = opts;
      if (sectionEl) sectionEl.hidden = false;
      if (loadingEl) loadingEl.hidden = false;
      if (resultsEl) resultsEl.innerHTML = '';
      if (statusEl) { statusEl.hidden = true; statusEl.textContent = ''; }
      if (noteEl) { noteEl.hidden = true; noteEl.textContent = ''; }
      if (extCreateEl) extCreateEl.hidden = true;
      setCatalogTriggerLoading(triggerBtn, true);
      const qs = new URLSearchParams({ q: query, media: media || 'all', locale: document.documentElement.getAttribute('data-hl') || ${JSON.stringify(config.locale)} }).toString();
      return fetch('/works/catalog-search?' + qs, {
        headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
        signal: abortCtrl ? abortCtrl.signal : undefined,
      })
        .then(async (res) => {
          if (typeof isCurrent === 'function' && !isCurrent()) return;
          if (res.status === 401) { location.href = ${JSON.stringify(loginBase)} + encodeURIComponent(location.pathname + location.search); return; }
          const data = await res.json().catch((error) => { console.warn('[touched.page] Catalog search JSON parse fallback:', error); return null; });
          if (!res.ok || !data) throw new Error('HTTP ' + res.status);
          if (loadingEl) loadingEl.hidden = true;
          if (noteEl && Array.isArray(data.degradedProviders) && data.degradedProviders.length > 0) { noteEl.textContent = TP_CATALOG_STR.partialDegraded; noteEl.hidden = false; }
          if (extCreateEl) extCreateEl.hidden = false;
          if (data.unavailable) { if (statusEl) { statusEl.textContent = TP_CATALOG_STR.externalUnavailable; statusEl.hidden = false; } return; }
          const rawList = Array.isArray(data.candidates) ? data.candidates : [];
          const localIds = collectVisibleLocalWorkIds(localResultsEl);
          const list = localIds.size ? rawList.filter((c) => { const eid = String(c.existingPublicId || c.existingWorkId || '').trim(); return !eid || !localIds.has(eid); }) : rawList;
          if (!list.length) { if (statusEl) { statusEl.textContent = TP_CATALOG_STR.externalEmpty; statusEl.hidden = false; } return; }
          if (resultsEl) resultsEl.innerHTML = renderCatalogCandidateRowsHtml(list, variant);
        })
        .catch((error) => {
          if (error && error.name === 'AbortError') return;
          if (typeof isCurrent === 'function' && !isCurrent()) return;
          console.warn('[touched.page] External catalog search failed:', error);
          if (loadingEl) loadingEl.hidden = true;
          if (statusEl) { statusEl.textContent = TP_CATALOG_STR.externalFailed; statusEl.hidden = false; }
          if (extCreateEl) extCreateEl.hidden = false;
        })
        .finally(() => { if (typeof isCurrent !== 'function' || isCurrent()) setCatalogTriggerLoading(triggerBtn, false); });
    };

    const renderWsLocalWorks = (root, items) => {
      const box = root.querySelector('[data-ws-local-results]');
      const emptyEl = root.querySelector('[data-ws-local-empty]');
      const countEl = root.querySelector('[data-ws-local-count]');
      const isSignedIn = root.getAttribute('data-ws-signed-in') === 'true';
      const list = Array.isArray(items) ? items : [];
      if (countEl) countEl.textContent = String(list.length);
      if (!box) return;
      if (!list.length) {
        box.innerHTML = '';
        if (emptyEl) emptyEl.hidden = false;
        return;
      }
      if (emptyEl) emptyEl.hidden = true;
      box.innerHTML = list.map((w) => {
        const clean = cleanCatalogTitle(w.title || w.primaryTitle || '');
        const href = '/works/' + encodeURIComponent(w.id);
        const isNsfw = Boolean(w.isNsfw);
        const showNsfwTag = isNsfw && typeof shouldBlurNsfwClient === 'function' && shouldBlurNsfwClient();
        const mediaText = TP_CATALOG_MEDIA_LABELS[w.subtype] || TP_CATALOG_MEDIA_LABELS[w.category] || w.category || '';
        const coverHtml = buildCatalogCoverWrapHtml({ wrapClass: 'tp-ws-thumb-wrap', imgClass: 'tp-ws-thumb', coverUrl: w.coverUrl || '', isNsfw, title: clean, subLabel: mediaText, href });
        const sources = Array.isArray(w.sources) ? w.sources.slice(0, 3) : [];
        const badgesHtml = sources.length ? '<span class="tp-catalog-badge-strip" aria-hidden="true">' + sources.map((s) => renderSourceBadgeSvgClient(s.badge)).join('') + '</span>' : '';
        const subParts = [mediaText, Number(w.releaseYear) > 0 ? String(w.releaseYear) : '', w.creatorText || ''].filter(Boolean);
        const actionHtml = !isSignedIn ? '' : (w.inLibrary
          ? '<div class="tp-ws-action"><a href="' + escapeClientHtml(href) + '" class="tp-add-work-added-tag tp-catalog-added-link" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</a></div>'
          : '<div class="tp-ws-action"><button type="button" class="tp-btn-outline tp-btn-sm tp-ws-collect-btn" data-ws-local-collect="' + escapeClientHtml(w.id) + '">' + escapeClientHtml(TP_CATALOG_STR.addBtn) + '</button></div>');
        return '<article class="tp-ws-row" role="listitem" data-ws-work-id="' + escapeClientHtml(w.id) + '">' + coverHtml
          + '<div class="tp-ws-meta"><div class="tp-catalog-item-title-row"><a href="' + escapeClientHtml(href) + '" class="tp-ws-item-title">' + escapeClientHtml(clean) + '</a>' + (showNsfwTag ? '<span class="tp-nsfw-tag" data-nsfw-badge>NSFW</span>' : '') + '</div>'
          + (badgesHtml || subParts.length ? '<div class="tp-ws-item-sub">' + badgesHtml + (subParts.length ? '<span class="tp-catalog-sub-text">' + escapeClientHtml(subParts.join(' · ')) + '</span>' : '') + '</div>' : '')
          + '</div>' + actionHtml + '</article>';
      }).join('');
      pruneDuplicateExternalRows(box, root.querySelector('[data-ws-external-results]'), root.querySelector('[data-ws-external-status]'));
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
        noteEl: root.querySelector('[data-ws-external-note]'), triggerBtn: root.querySelector('[data-ws-external-btn]'),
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
      ['[data-add-work-external-section]', '[data-add-work-external-loading]', '[data-add-work-external-status]', '[data-add-work-external-note]', '[data-add-work-local-head]', '[data-add-work-hint]', '[data-add-work-ext-create]']
        .forEach((sel) => { const el = dlg.querySelector(sel); if (el) el.hidden = true; });
      const extRes = dlg.querySelector('[data-add-work-external-results]');
      if (extRes) extRes.innerHTML = '';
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
        noteEl: dlg.querySelector('[data-add-work-external-note]'), triggerBtn: dlg.querySelector('[data-add-work-external-btn]'),
        isCurrent: () => !ctrl || tpAddWorkExtAbort === ctrl,
      });
    };
`,
    clicks: {
      catalog: `      const addWorkMediaBtn = e.target.closest('[data-add-work-media]');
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
        ['[data-ws-hint]', '[data-ws-external-section]'].forEach((sel) => { const el = root.querySelector(sel); if (el) el.hidden = true; });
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
