import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';
import { renderCatalogLinkRankingScript } from './catalog-link-ranking.js';

export interface CatalogLinkExistingScriptParts {
  setup: string;
  outsideClick: string;
  catalogClick: string;
  after: string;
}

const LINK_SEARCH_ICON_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';

const LINK_CLEAR_ICON_SVG =
  '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

export function renderCatalogLinkExistingScript(loginBase: string, config?: ClientScriptConfig): CatalogLinkExistingScriptParts {
  return {
    setup: `    let tpWsLocalWorks = [], tpWsLinkPop = null, tpWsLinkTrigger = null, tpWsLinkCandidateKey = '';
    let tpWsLinkSuggestions = [];
    let tpWsLinkSearchTimer = null, tpWsLinkSearchAbort = null, tpWsLinkSearchSeq = 0;
    let tpWsLinkLastVw = 0, tpWsLinkLastPtrType = '', tpWsLinkLastPtrAt = 0;
${renderCatalogLinkRankingScript()}

    const positionWsLinkPopover = () => {
      if (!tpWsLinkPop || !tpWsLinkTrigger) return;
      const rect = tpWsLinkTrigger.getBoundingClientRect();
      const vv = typeof window !== 'undefined' ? window.visualViewport : null;
      const winW = window.innerWidth || document.documentElement.clientWidth || 360;
      const winH = window.innerHeight || document.documentElement.clientHeight || 700;
      const vw = Math.min(winW, vv && vv.width ? vv.width : winW);
      const vh = Math.min(winH, vv && vv.height ? vv.height : winH);
      tpWsLinkLastVw = vw;
      const isMob = vw <= 768;
      const kbOpen = Boolean(isMob && vv && vv.height < winH - 100);
      const topReserve = isMob ? 12 : 70;
      const bottomReserve = isMob ? (kbOpen ? 12 : 96) : 16;
      const popW = Math.min(332, Math.max(264, vw - 24));
      const left = Math.max(12, Math.min(rect.right - popW, vw - popW - 12));
      const spaceBelow = Math.max(0, vh - rect.bottom - bottomReserve - 8);
      const spaceAbove = Math.max(0, rect.top - topReserve - 8);
      const openDown = spaceBelow >= 210 || spaceBelow >= spaceAbove;
      const st = tpWsLinkPop.style;
      st.position = 'fixed'; st.left = Math.round(left) + 'px'; st.right = 'auto';
      st.width = Math.round(popW) + 'px'; st.minWidth = Math.round(popW) + 'px';
      st.maxWidth = Math.round(vw - 24) + 'px'; st.zIndex = '430';
      if (openDown) {
        const initMax = Math.max(150, Math.min(368, spaceBelow));
        const top = Math.max(topReserve, Math.min(rect.bottom + 6, vh - bottomReserve - initMax));
        st.top = Math.round(top) + 'px'; st.bottom = 'auto';
        st.maxHeight = Math.round(Math.max(140, Math.min(368, vh - bottomReserve - top))) + 'px';
      } else {
        const maxAvail = Math.max(140, vh - topReserve - bottomReserve);
        const clampedBottom = Math.min(Math.max(bottomReserve, vh - rect.top + 6), Math.max(bottomReserve, vh - topReserve - Math.min(180, maxAvail)));
        st.top = 'auto'; st.bottom = Math.round(clampedBottom) + 'px';
        st.maxHeight = Math.round(Math.max(140, Math.min(368, vh - topReserve - clampedBottom))) + 'px';
      }
    };

    const stopWsLinkPickerSearch = () => {
      clearTimeout(tpWsLinkSearchTimer); tpWsLinkSearchTimer = null;
      abortQuietly(tpWsLinkSearchAbort, 'Link picker search'); tpWsLinkSearchAbort = null;
      tpWsLinkSearchSeq += 1;
    };
    const closeWsLinkPopover = (restoreFocus) => {
      stopWsLinkPickerSearch();
      const prevTrig = tpWsLinkTrigger;
      if (prevTrig) { prevTrig.setAttribute('aria-expanded', 'false'); prevTrig.classList.remove('is-open'); }
      if (tpWsLinkPop && tpWsLinkPop.parentElement) tpWsLinkPop.remove();
      tpWsLinkPop = null; tpWsLinkTrigger = null; tpWsLinkCandidateKey = ''; tpWsLinkSuggestions = [];
      if (restoreFocus && prevTrig && typeof prevTrig.focus === 'function') prevTrig.focus();
    };

    const renderWsLinkOptHtml = (w) => {
      const metaParts = [w.inLibrary ? TP_CATALOG_STR.linkInLibraryTag : '', w.sourceName, w.year, w.cat].filter(Boolean);
      return '<button type="button" class="tp-ws-link-opt" role="menuitem" data-ws-link-target="' + escapeClientHtml(w.id)
        + '" data-ws-link-target-title="' + escapeClientHtml(w.title) + '">'
        + '<span class="tp-ws-link-opt-title">' + escapeClientHtml(w.title) + '</span>'
        + (metaParts.length ? '<span class="tp-ws-link-opt-meta">' + escapeClientHtml(metaParts.join(' · ')) + '</span>' : '')
        + '</button>';
    };

    const renderWsLinkPopoverBody = (pop, candidate, searchResult) => {
      const bodyEl = pop ? pop.querySelector('[data-ws-link-pop-body]') : null;
      if (!bodyEl) return;
      if (searchResult !== null) {
        const ranked = rankLinkTargetsForCandidate(searchResult, candidate);
        const combined = [...ranked.matched, ...ranked.other].slice(0, 8);
        bodyEl.innerHTML = combined.length
          ? '<div class="tp-ws-link-pop-list" role="menu" data-ws-link-group="search">' + combined.map(renderWsLinkOptHtml).join('') + '</div>'
          : '<p class="tp-ws-link-empty" data-ws-link-empty>' + escapeClientHtml(TP_CATALOG_STR.localEmpty) + '</p>';
        positionWsLinkPopover();
        return;
      }
      const { matched, other } = rankLinkTargetsForCandidate(tpWsLinkSuggestions, candidate);
      const topMatched = matched.slice(0, 8);
      const remSlots = Math.max(0, 8 - topMatched.length);
      const topOther = other.slice(0, remSlots);
      let html;
      if (topMatched.length > 0 && topOther.length === 0) {
        html = '<div class="tp-ws-link-pop-list" role="menu" data-ws-link-group="matched">' + topMatched.map(renderWsLinkOptHtml).join('') + '</div>';
      } else if (topMatched.length > 0 && topOther.length > 0) {
        html = '<div class="tp-ws-link-group-label">' + escapeClientHtml(TP_CATALOG_STR.linkMatchedGroup) + '</div>'
          + '<div class="tp-ws-link-pop-list" role="menu" data-ws-link-group="matched">' + topMatched.map(renderWsLinkOptHtml).join('') + '</div>'
          + '<div class="tp-ws-link-sep" role="separator"></div>'
          + '<div class="tp-ws-link-group-label">' + escapeClientHtml(TP_CATALOG_STR.linkOtherCurrentGroup) + '</div>'
          + '<div class="tp-ws-link-pop-list" role="menu" data-ws-link-group="other">' + topOther.map(renderWsLinkOptHtml).join('') + '</div>';
      } else if (topOther.length > 0) {
        html = '<p class="tp-ws-link-notice" data-ws-link-no-match-hint>' + escapeClientHtml(TP_CATALOG_STR.linkNoDirectMatchHint) + '</p>'
          + '<div class="tp-ws-link-sep" role="separator"></div>'
          + '<div class="tp-ws-link-group-label">' + escapeClientHtml(TP_CATALOG_STR.linkCurrentResultsGroup) + '</div>'
          + '<div class="tp-ws-link-pop-list" role="menu" data-ws-link-group="other">' + topOther.map(renderWsLinkOptHtml).join('') + '</div>';
      } else {
        html = '<p class="tp-ws-link-empty" data-ws-link-empty>' + escapeClientHtml(TP_CATALOG_STR.linkSearchPrompt) + '</p>';
      }
      if (bodyEl.innerHTML !== html) bodyEl.innerHTML = html;
      positionWsLinkPopover();
    };

    const runWsLinkPickerSearch = (pop, candidate, rawQ, automatic = false) => {
      const q = String(rawQ || '').trim();
      stopWsLinkPickerSearch();
      const mySeq = tpWsLinkSearchSeq;
      if (!q) { if (!automatic) renderWsLinkPopoverBody(pop, candidate, null); return; }
      const bodyEl = pop.querySelector('[data-ws-link-pop-body]');
      if (!automatic && bodyEl) bodyEl.innerHTML = '<p class="tp-ws-link-empty" data-ws-link-loading>' + escapeClientHtml(TP_CATALOG_STR.linkSearching) + '</p>';
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      tpWsLinkSearchAbort = ctrl;
      const qs = new URLSearchParams({ format: 'json', q, limit: '8' }).toString();
      fetch('/works/search?' + qs, {
        headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
        signal: ctrl ? ctrl.signal : undefined,
      })
        .then((r) => (r.ok ? r.json() : { works: [] }))
        .then((data) => {
          if (mySeq !== tpWsLinkSearchSeq || tpWsLinkPop !== pop) return;
          tpWsLinkSearchAbort = null;
          const items = (Array.isArray(data?.works) ? data.works : []).map((w) => ({
            ...normalizeLocalWorkEntry(w), ids: [w.publicId, w.workId].map((id) => String(id || '').trim()).filter(Boolean),
          }));
          if (!automatic) { renderWsLinkPopoverBody(pop, candidate, mergeWsLinkTargets(items, candidate)); return; }
          if (!items.length) return;
          const active = document.activeElement;
          const focusedId = bodyEl?.contains(active) && active.getAttribute('data-ws-link-target');
          tpWsLinkSuggestions = mergeWsLinkTargets([...tpWsLinkSuggestions, ...items], candidate);
          renderWsLinkPopoverBody(pop, candidate, null);
          if (focusedId && !bodyEl.contains(active)) {
            const focused = Array.from(pop.querySelectorAll('[data-ws-link-target]')).find((el) => el.getAttribute('data-ws-link-target') === focusedId);
            (focused || pop.querySelector('[data-ws-link-search]'))?.focus({ preventScroll: true });
          }
        })
        .catch((error) => {
          if (!error || error.name === 'AbortError' || mySeq !== tpWsLinkSearchSeq || tpWsLinkPop !== pop) return;
          console.warn('[touched.page] Link picker local search failed:', error);
          tpWsLinkSearchAbort = null;
          if (!automatic) renderWsLinkPopoverBody(pop, candidate, []);
        });
    };

    const openWsLinkPopover = (triggerBtn, candidateKey, opts) => {
      if (!triggerBtn || !candidateKey || !document.body) return;
      if (tpWsLinkTrigger === triggerBtn && tpWsLinkPop) { closeWsLinkPopover(false); return; }
      closeWsLinkPopover(false);
      const candidate = tpCatalogCandidates.get(candidateKey);
      if (!candidate) return;
      if (typeof closeRegisteredPopovers === 'function') closeRegisteredPopovers('ws-link-popover', false);

      const ns = String(candidate.namespace || '').trim().toLowerCase();
      const sourceMeta = TP_CATALOG_SOURCE_META[ns];
      const sourceName = String(candidate.sourceName || sourceMeta?.name || ns || '').trim();
      const candTitle = cleanCatalogTitle(candidate.title || candidate.primaryTitle || '');
      const candMedia = TP_CATALOG_MEDIA_LABELS[candidate.mediaType] || TP_CATALOG_MEDIA_LABELS[candidate.category] || '';
      const candSub = [sourceName, Number(candidate.releaseYear) > 0 ? String(candidate.releaseYear) : '', candMedia].filter(Boolean).join(' · ');
      const badgeSvg = renderSourceBadgeSvgClient(candidate.badge || sourceMeta?.badge || null);

      const pop = document.createElement('div');
      pop.className = 'tp-select-popover tp-ws-link-popover is-portaled';
      pop.setAttribute('role', 'dialog');
      pop.setAttribute('data-ws-link-popover', '1');
      pop.setAttribute('aria-label', TP_CATALOG_STR.linkPopoverTitle);
      pop.innerHTML = '<div class="tp-ws-link-pop-head">'
        + '<div class="tp-ws-link-pop-title">' + escapeClientHtml(TP_CATALOG_STR.linkPopoverTitle) + '</div>'
        + '<div class="tp-ws-link-pop-source" data-ws-link-source-context title="' + escapeClientHtml(candTitle) + '">'
        + '<span class="tp-ws-link-pop-source-badge" aria-hidden="true">' + badgeSvg + '</span>'
        + '<div class="tp-ws-link-pop-source-text">'
        + '<span class="tp-ws-link-pop-source-title">' + escapeClientHtml(candTitle) + '</span>'
        + (candSub ? '<span class="tp-ws-link-pop-source-meta">' + escapeClientHtml(candSub) + '</span>' : '')
        + '</div></div></div>'
        + '<div class="tp-ws-link-search-bar"><div class="tp-ws-link-search-box">'
        + ${JSON.stringify(LINK_SEARCH_ICON_SVG)}
        + '<input type="search" class="tp-ws-link-search-input" data-ws-link-search placeholder="' + escapeClientHtml(TP_CATALOG_STR.linkSearchPlaceholder) + '" aria-label="' + escapeClientHtml(TP_CATALOG_STR.linkSearchPlaceholder) + '" autocomplete="off" />'
        + '<button type="button" class="tp-ws-link-search-clear" data-ws-link-search-clear aria-label="Clear" hidden>' + ${JSON.stringify(LINK_CLEAR_ICON_SVG)} + '</button>'
        + '</div></div>'
        + '<div class="tp-ws-link-pop-body" data-ws-link-pop-body></div>';

      document.body.appendChild(pop);
      triggerBtn.setAttribute('aria-expanded', 'true');
      triggerBtn.classList.add('is-open');
      tpWsLinkPop = pop;
      tpWsLinkTrigger = triggerBtn;
      tpWsLinkCandidateKey = candidateKey;
      hydrateWsLocalWorksFromDom(triggerBtn.closest('[data-works-search-page]'));
      tpWsLinkSuggestions = mergeWsLinkTargets([...tpWsLocalWorks, ...collectWsLinkOverlayTargets(triggerBtn, candidate)], candidate);
      renderWsLinkPopoverBody(pop, candidate, null);
      if (opts && opts.focusSearch) {
        const searchIn = pop.querySelector('[data-ws-link-search]');
        if (searchIn && typeof searchIn.focus === 'function') searchIn.focus({ preventScroll: true });
      }
      runWsLinkPickerSearch(pop, candidate, candidate.primaryTitle || candTitle, true);
    };

    const switchWsStudioTab = (targetTab, opts) => {
      const root = document.querySelector('[data-works-search-page]');
      if (!root || root.getAttribute('data-ws-signed-in') !== 'true') return false;
      const tab = targetTab === 'create' ? 'create' : 'search';
      const nav = document.querySelector('.header-space-tabs');
      const prevBtn = nav ? nav.querySelector('.np-tab-trigger.is-active') : null;
      const fromX = prevBtn ? (typeof measureGliderTarget === 'function' ? measureGliderTarget(nav, prevBtn).x : prevBtn.offsetLeft) : null;
      const triggers = nav ? Array.from(nav.querySelectorAll('.np-tab-trigger')) : [];
      const fromIndex = prevBtn ? triggers.indexOf(prevBtn) : -1;
      const nextNavBtn = triggers.find((b) => b.getAttribute('data-ws-studio-tab') === tab) || null;
      const toIndex = nextNavBtn ? triggers.indexOf(nextNavBtn) : -1;
      document.querySelectorAll('[data-ws-studio-tab]').forEach((btn) => {
        const active = btn.getAttribute('data-ws-studio-tab') === tab;
        btn.classList.toggle('is-active', active);
        if (btn.getAttribute('role') === 'tab') btn.setAttribute('aria-selected', String(active));
      });
      if (typeof syncLiquidGlider === 'function') syncLiquidGlider(fromX);
      closeWsLinkPopover(false);
      if (typeof closeAllCustomSelects === 'function') closeAllCustomSelects();
      root.setAttribute('data-ws-active-tab', tab);
      let activePanel = null;
      root.querySelectorAll('[data-ws-panel]').forEach((panel) => {
        const isMatch = panel.getAttribute('data-ws-panel') === tab;
        if (typeof cleanupDirectionalSlide === 'function') cleanupDirectionalSlide(panel);
        panel.hidden = !isMatch;
        if (isMatch) activePanel = panel;
      });
      if (activePanel && fromIndex >= 0 && toIndex >= 0 && fromIndex !== toIndex && typeof playDirectionalSlide === 'function') {
        playDirectionalSlide(activePanel, fromIndex < toIndex ? 'right' : 'left', { fromIndex, toIndex, surface: 'works-search' });
      }
      try {
        const u = new URL(location.href);
        if (tab === 'create') u.searchParams.set('tab', 'create');
        else u.searchParams.delete('tab');
        history.replaceState(history.state, '', u.pathname + (u.search || '') + u.hash);
        if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
      } catch (error) { console.warn('[touched.page] Works studio tab URL sync skipped:', error); }
      if (tab === 'create') {
        if (typeof initCustomSelects === 'function') initCustomSelects();
        if (typeof syncReviewNoteCounter === 'function') root.querySelectorAll('[data-review-note-input]').forEach(syncReviewNoteCounter);
        const searchVal = (root.querySelector('[data-ws-search-input]')?.value || '').trim();
        const prefillUrl = (opts && opts.prefillUrl) || (/^https?:\\/\\/\\S+$/i.test(searchVal) ? searchVal : '');
        const sourceIn = root.querySelector('input[name="sourceUrl"]');
        const titleIn = root.querySelector('[data-add-work-title-input]');
        if (prefillUrl && sourceIn) {
          sourceIn.value = prefillUrl;
          if (titleIn && titleIn.value.trim() === prefillUrl) titleIn.value = '';
        } else if (titleIn && searchVal && !titleIn.value.trim()) titleIn.value = searchVal;
        if (typeof window.__tpSyncCreateEditor === 'function') window.__tpSyncCreateEditor();
        if (titleIn && (!opts || opts.focusInput !== false)) setTimeout(() => titleIn.focus(), 16);
      } else if (opts && opts.focusInput) {
        const searchIn = root.querySelector('[data-ws-search-input]');
        if (searchIn) setTimeout(() => searchIn.focus(), 16);
      }
      if (typeof syncWebScrollbar === 'function') requestAnimationFrame(syncWebScrollbar);
      return true;
    };
`,
    outsideClick: '',
    catalogClick: `      const wsStudioTabBtn = e.target.closest('[data-ws-studio-tab]');
      if (wsStudioTabBtn) {
        e.preventDefault();
        const targetTab = wsStudioTabBtn.getAttribute('data-ws-studio-tab') || 'search';
        switchWsStudioTab(targetTab, { focusInput: targetTab === 'create' });
        return;
      }
      const wsSwitchCreateBtn = e.target.closest('[data-ws-switch-create]');
      if (wsSwitchCreateBtn) {
        e.preventDefault();
        switchWsStudioTab('create', { focusInput: true });
        return;
      }
      const linkSearchClear = e.target.closest('[data-ws-link-search-clear]');
      if (linkSearchClear && tpWsLinkPop) {
        e.preventDefault();
        const inp = tpWsLinkPop.querySelector('[data-ws-link-search]');
        const cand = tpCatalogCandidates.get(tpWsLinkCandidateKey || '');
        if (inp) { inp.value = ''; inp.focus(); }
        linkSearchClear.hidden = true;
        runWsLinkPickerSearch(tpWsLinkPop, cand, '');
        return;
      }
      const linkExistingBtn = e.target.closest('[data-catalog-link-existing]');
      if (linkExistingBtn) {
        e.preventDefault();
        if (linkExistingBtn.disabled) return;
        const recentTouch = tpWsLinkLastPtrType === 'touch' && (Date.now() - tpWsLinkLastPtrAt) < 500;
        const focusSearch = e.detail === 0 && !recentTouch;
        openWsLinkPopover(linkExistingBtn, linkExistingBtn.getAttribute('data-catalog-link-existing') || '', { focusSearch });
        return;
      }
      const linkTargetBtn = e.target.closest('[data-ws-link-target]');
      if (linkTargetBtn) {
        e.preventDefault();
        const targetId = (linkTargetBtn.getAttribute('data-ws-link-target') || '').trim();
        const targetTitle = (linkTargetBtn.getAttribute('data-ws-link-target-title') || '').trim();
        const triggerBtn = tpWsLinkTrigger;
        const candidate = tpCatalogCandidates.get(tpWsLinkCandidateKey || '');
        closeWsLinkPopover(false);
        if (!targetId || !candidate || !triggerBtn) return;

        const row = triggerBtn.closest('.tp-catalog-row');
        const actionsWrap = triggerBtn.closest('.tp-ws-ext-actions');
        const matBtn = actionsWrap ? actionsWrap.querySelector('[data-catalog-materialize]') : null;
        const rowImg = row ? row.querySelector('img[data-catalog-cover]') : null;
        const fbStep = rowImg ? (rowImg.getAttribute('data-fallback-step') || '0') : '0';
        const resolvedCover = rowImg ? (rowImg.getAttribute('data-resolved-cover-url') || '') : '';
        const coverUrl = fbStep === '1' && resolvedCover ? resolvedCover : (fbStep === '2' ? undefined : candidate.coverUrl);

        triggerBtn.disabled = true;
        triggerBtn.textContent = TP_CATALOG_STR.linkingBtn;
        if (matBtn) matBtn.disabled = true;

        fetch('/works/' + encodeURIComponent(targetId) + '/link-source', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify({
            namespace: candidate.namespace, externalId: candidate.externalId, canonicalUrl: candidate.canonicalUrl,
            title: candidate.title || candidate.primaryTitle, originalTitle: candidate.originalTitle,
            altTitles: candidate.altTitles, localizedTitles: candidate.localizedTitles || candidate.altTitles,
            coverUrl, backdropUrl: candidate.backdropUrl, mediaType: candidate.mediaType,
            subtype: candidate.subtype, creator: candidate.creator, releaseYear: candidate.releaseYear,
            isNsfw: isCatalogCandidateNsfw(candidate),
          }),
        })
          .then(async (res) => {
            if (res.status === 401) {
              location.href = ${cfgJs(config, "(TP_CFG.loginPath || '/login') + '?returnTo='", loginBase)} + encodeURIComponent(location.pathname + location.search);
              return;
            }
            const data = await res.json().catch((error) => { console.warn('[touched.page] Link-source JSON parse fallback:', error); return null; });
            if (!res.ok || !data || !data.ok) throw new Error((data && (data.message || data.error)) || TP_CATALOG_STR.linkFailed);
            if (data.consensus && data.consensus.blockedDoNotMerge) {
              triggerBtn.disabled = false; triggerBtn.textContent = TP_CATALOG_STR.linkExistingBtn;
              if (matBtn) matBtn.disabled = false;
              if (typeof showToast === 'function') showToast({ message: TP_CATALOG_STR.linkBlockedToast || data.message || TP_CATALOG_STR.linkFailed, tone: 'error' });
              return;
            }
            const wrap = document.createElement('div');
            wrap.className = 'tp-ws-action';
            if (data.status === 'proposed') {
              const badge = document.createElement('span');
              badge.className = 'tp-ws-linked-badge is-proposed';
              badge.setAttribute('data-ws-linked', 'proposed');
              badge.textContent = TP_CATALOG_STR.linkProposedBadge;
              wrap.appendChild(badge);
              (actionsWrap || triggerBtn).replaceWith(wrap);
              if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
              if (typeof showToast === 'function') showToast({ message: TP_CATALOG_STR.linkProposedToast });
              return;
            }
            const canonicalKey = data.canonicalKey || data.workId || targetId;
            const targetHref = '/works/' + encodeURIComponent(canonicalKey);
            const badgeLink = document.createElement('a');
            badgeLink.href = targetHref;
            badgeLink.className = 'tp-ws-linked-badge';
            badgeLink.setAttribute('data-ws-linked', 'linked');
            badgeLink.textContent = TP_CATALOG_STR.linkedBadge;
            wrap.appendChild(badgeLink);
            (actionsWrap || triggerBtn).replaceWith(wrap);
            const titleSlot = row ? row.querySelector('[data-catalog-title-slot]') : null;
            if (titleSlot && titleSlot.tagName !== 'A') {
              const link = document.createElement('a');
              link.href = targetHref;
              link.className = 'tp-catalog-item-title-link';
              link.setAttribute('data-catalog-title-slot', '');
              link.textContent = titleSlot.textContent || '';
              titleSlot.replaceWith(link);
            }
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            const toastMsg = String(TP_CATALOG_STR.linkedToast || '').replace('{title}', targetTitle || canonicalKey);
            if (typeof showToast === 'function') showToast({ message: toastMsg, actionLabel: TP_CATALOG_STR.openWorkCta, actionHref: targetHref });
          })
          .catch((error) => {
            console.warn('[touched.page] Link-source failed:', error);
            triggerBtn.disabled = false; triggerBtn.textContent = TP_CATALOG_STR.linkExistingBtn;
            if (matBtn) matBtn.disabled = false;
            if (typeof showToast === 'function') showToast({ message: (error && error.message) || TP_CATALOG_STR.linkFailed, tone: 'error' });
          });
        return;
      }
`,
    after: `    document.addEventListener('pointerdown', (e) => {
      tpWsLinkLastPtrType = e.pointerType || 'mouse';
      tpWsLinkLastPtrAt = Date.now();
    }, true);
    document.addEventListener('input', (e) => {
      if (!tpWsLinkPop || !e.target || !e.target.matches?.('[data-ws-link-search]')) return;
      const val = e.target.value || '';
      const clearBtn = tpWsLinkPop.querySelector('[data-ws-link-search-clear]');
      if (clearBtn) clearBtn.hidden = !val.trim();
      const pop = tpWsLinkPop;
      const cand = tpCatalogCandidates.get(tpWsLinkCandidateKey || '');
      stopWsLinkPickerSearch();
      if (!val.trim()) { runWsLinkPickerSearch(pop, cand, ''); return; }
      tpWsLinkSearchTimer = setTimeout(() => runWsLinkPickerSearch(pop, cand, val), 140);
    });
    document.addEventListener('keydown', (e) => {
      const studioTab = e.target && e.target.closest ? e.target.closest('.header-space-tabs [role="tab"][data-ws-studio-tab]') : null;
      if (studioTab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
        const list = Array.from(document.querySelectorAll('.header-space-tabs [role="tab"][data-ws-studio-tab]'));
        const idx = list.indexOf(studioTab);
        if (idx >= 0 && list.length) {
          e.preventDefault();
          const next = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : (idx + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length;
          list[next]?.focus(); list[next]?.click();
        }
        return;
      }
      if (!tpWsLinkPop) return;
      if (e.key === 'Tab') {
        const focusables = Array.from(tpWsLinkPop.querySelectorAll('[data-ws-link-search], [data-ws-link-search-clear], [data-ws-link-target]'))
          .filter((el) => !el.hidden && !el.disabled);
        if (!focusables.length) return;
        const curIdx = focusables.indexOf(document.activeElement);
        if (curIdx >= 0 || document.activeElement === tpWsLinkTrigger) {
          e.preventDefault();
          const nextIdx = curIdx < 0
            ? (e.shiftKey ? focusables.length - 1 : 0)
            : (curIdx + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length;
          focusables[nextIdx]?.focus();
        }
        return;
      }
      const isSearchIn = Boolean(e.target && e.target.matches?.('[data-ws-link-search]'));
      if (isSearchIn) {
        if (e.key === 'Enter') {
          e.preventDefault();
          runWsLinkPickerSearch(tpWsLinkPop, tpCatalogCandidates.get(tpWsLinkCandidateKey || ''), e.target.value || '');
        } else if (e.key === 'ArrowDown') {
          const firstOpt = tpWsLinkPop.querySelector('[data-ws-link-target]');
          if (firstOpt) { e.preventDefault(); firstOpt.focus(); }
        }
        return;
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
      const items = Array.from(tpWsLinkPop.querySelectorAll('[data-ws-link-target]'));
      if (!items.length) return;
      e.preventDefault();
      const idx = items.indexOf(document.activeElement);
      if (e.key === 'Home') items[0]?.focus();
      else if (e.key === 'End') items[items.length - 1]?.focus();
      else if (e.key === 'ArrowDown') items[(idx + 1 + items.length) % items.length]?.focus();
      else if (e.key === 'ArrowUp') {
        if (idx <= 0) tpWsLinkPop.querySelector('[data-ws-link-search]')?.focus();
        else items[idx - 1]?.focus();
      }
    });
    const onWsLinkViewportResize = () => {
      if (!tpWsLinkPop) return;
      const vv = typeof window !== 'undefined' ? window.visualViewport : null;
      const vw = Math.min((typeof window !== 'undefined' ? window.innerWidth : 360) || 360, vv && vv.width ? vv.width : 99999);
      const searchFocused = Boolean(document.activeElement && tpWsLinkPop.contains(document.activeElement));
      if (searchFocused || Math.abs(vw - tpWsLinkLastVw) <= 16) positionWsLinkPopover();
      else closeWsLinkPopover(false);
    };
    if (typeof registerDismissiblePopover === 'function') registerDismissiblePopover({
      id: 'ws-link-popover',
      isOpen: () => Boolean(tpWsLinkPop),
      contains: (target) => Boolean(target && target.closest && (target.closest('[data-ws-link-popover]') || target.closest('[data-catalog-link-existing]'))),
      close: (restoreFocus) => closeWsLinkPopover(restoreFocus),
      onResize: onWsLinkViewportResize,
    });
    if (typeof window !== 'undefined') {
      if (window.visualViewport) window.visualViewport.addEventListener('resize', onWsLinkViewportResize, { passive: true });
      window.addEventListener('scroll', (ev) => {
        if (!tpWsLinkPop) return;
        if (ev.target && ev.target.closest && ev.target.closest('[data-ws-link-popover]')) return;
        if (document.activeElement && tpWsLinkPop.contains(document.activeElement)) { positionWsLinkPopover(); return; }
        closeWsLinkPopover(false);
      }, { passive: true, capture: true });
    }
`,
  };
}
