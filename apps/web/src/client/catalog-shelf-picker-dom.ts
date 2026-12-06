export const SHELF_PICKER_DEFAULTS = {
  sectionTitle: 'Pick from external shelf',
  usernamePlaceholderBangumi: 'Bangumi username or profile URL',
  usernamePlaceholderAnilist: 'AniList username or profile URL',
  loadBtn: 'Load shelf',
  loadingBtn: 'Loading…',
  scoreHigh: 'Top rated ({count})',
  scoreAll: 'All ({count})',
  tabUnimported: 'Not in library ({count})',
  tabInLibrary: 'In library ({count})',
  scoreRefBangumi: 'Bangumi {score}/10',
  scoreRefAnilist: 'AniList {score}/100',
  loadMoreBtn: 'Load more',
  metaLoadedTpl: '{source} · {user} · {loaded} loaded',
  metaLoadedTotalTpl: '{source} · {user} · {loaded} / {total} loaded',
  usernameRequired: 'Enter a username first',
  notFound: 'User not found or shelf is private.',
  fetchFailed: 'Could not load external shelf. Try again.',
  emptyShelf: 'No public shelf items found for this user.',
  emptyHighScore: 'No top-rated items in the loaded batch. Switch to All or load more.',
  emptyAllInLibrary: 'All matching items are already in your library.',
  emptyNoneInLibrary: 'None of these items are in your library yet.',
  showAllBtn: 'Show all',
  viewInLibraryBtn: 'View in library',
  quotaReachedToast: 'Daily new cloud work limit reached. Try again tomorrow.',
};

export function renderCatalogShelfPickerDomScript(): string {
  return `    const fmtShelfTpl = (tpl, vars) =>
      String(tpl || '').replace(/\\{([a-zA-Z0-9_]+)\\}/g, (_, k) => (vars && vars[k] !== undefined ? String(vars[k]) : ''));

    const normalizeShelfUsernameClient = (source, raw) => {
      let s = String(raw || '').trim();
      if (!s) return '';
      try {
        if (/^https?:\\/\\//i.test(s)) {
          const u = new URL(s);
          const parts = u.pathname.split('/').filter(Boolean);
          const idx = parts.findIndex((p) => p.toLowerCase() === 'user');
          s = idx >= 0 && parts[idx + 1] ? decodeURIComponent(parts[idx + 1]) : (parts[0] || '');
        }
      } catch (error) {
        console.warn('[touched.page] Shelf username URL parse fallback:', error);
      }
      s = s.replace(/^@+/, '').replace(/\\/+$/, '').trim();
      if (!s || s.length > 80 || /[\\s/?#\\\\]/.test(s)) return '';
      return s;
    };

    const isVerifiedShelfCoverClient = (source, raw) => {
      const s = String(raw || '').trim();
      if (!s) return false;
      try {
        const u = new URL(s);
        if (u.protocol !== 'https:' || u.username || u.password) return false;
        const h = u.hostname.toLowerCase();
        if (source === 'bangumi') return h === 'lain.bgm.tv' || h === 'bgm.tv' || h.endsWith('.bgm.tv');
        return h === 's4.anilist.co';
      } catch (error) {
        console.warn('[touched.page] Shelf cover URL check skipped:', error);
        return false;
      }
    };

    const resolveShelfSourceMeta = (source) => {
      const fallback = source === 'anilist'
        ? { name: 'AniList', badge: { label: 'AL', bg: '#1E293B', fg: '#3DB4F2', icon: 'film' } }
        : { name: 'Bangumi', badge: { label: 'BG', bg: '#F09199', fg: '#FFFFFF', icon: 'bangumi' } };
      const reg = typeof TP_CATALOG_SOURCE_META === 'object' && TP_CATALOG_SOURCE_META ? TP_CATALOG_SOURCE_META[source] : null;
      return { name: fallback.name, badge: (reg && reg.badge) || fallback.badge };
    };

    const getVisibleShelfBaseItems = () => {
      const hideNsfw = typeof isClientNsfwHidden === 'function' && isClientNsfwHidden();
      return hideNsfw ? tpShelfState.items.filter((it) => !it.isNsfw) : tpShelfState.items;
    };

    const syncWorksSearchShelfUi = (root) => {
      if (!root) return;
      const i18nEl = root.querySelector('[data-ws-shelf-i18n]');
      if (i18nEl && i18nEl.textContent) {
        try {
          const parsed = JSON.parse(i18nEl.textContent);
          if (parsed && typeof parsed === 'object') Object.assign(TP_SHELF_STR, parsed);
        } catch (error) {
          console.warn('[touched.page] Shelf picker i18n JSON parse fallback:', error);
        }
      }
      const sec = root.querySelector('[data-ws-shelf-section]');
      const input = sec ? sec.querySelector('[data-ws-shelf-username]') : null;
      if (input) {
        const ph = tpShelfState.source === 'anilist'
          ? TP_SHELF_STR.usernamePlaceholderAnilist
          : TP_SHELF_STR.usernamePlaceholderBangumi;
        input.placeholder = ph;
        input.setAttribute('aria-label', ph);
      }
      if (sec) {
        sec.querySelectorAll('[data-ws-shelf-source]').forEach((btn) => {
          const active = btn.getAttribute('data-ws-shelf-source') === tpShelfState.source;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
      }
    };

    const updateShelfControls = (root) => {
      const sec = root ? root.querySelector('[data-ws-shelf-section]') : null;
      if (!sec) return;
      const baseItems = getVisibleShelfBaseItems();
      const highItems = baseItems.filter((it) => it.isHighScore);
      const scoped = tpShelfState.scoreMode === 'high' ? highItems : baseItems;
      const unimportedCount = scoped.filter((it) => !it.inLibrary).length;
      const inLibCount = scoped.length - unimportedCount;

      const scoreHighBtn = sec.querySelector('[data-ws-shelf-score="high"]');
      const scoreAllBtn = sec.querySelector('[data-ws-shelf-score="all"]');
      if (scoreHighBtn) {
        scoreHighBtn.textContent = fmtShelfTpl(TP_SHELF_STR.scoreHigh, { count: highItems.length });
        const act = tpShelfState.scoreMode === 'high';
        scoreHighBtn.classList.toggle('is-active', act);
        scoreHighBtn.setAttribute('aria-pressed', String(act));
      }
      if (scoreAllBtn) {
        scoreAllBtn.textContent = fmtShelfTpl(TP_SHELF_STR.scoreAll, { count: baseItems.length });
        const act = tpShelfState.scoreMode === 'all';
        scoreAllBtn.classList.toggle('is-active', act);
        scoreAllBtn.setAttribute('aria-pressed', String(act));
      }
      const unimpTab = sec.querySelector('[data-ws-shelf-tab="unimported"]');
      const inLibTab = sec.querySelector('[data-ws-shelf-tab="in_library"]');
      if (unimpTab) {
        unimpTab.textContent = fmtShelfTpl(TP_SHELF_STR.tabUnimported, { count: unimportedCount });
        const act = tpShelfState.activeTab === 'unimported';
        unimpTab.classList.toggle('is-active', act);
        unimpTab.setAttribute('aria-pressed', String(act));
      }
      if (inLibTab) {
        inLibTab.textContent = fmtShelfTpl(TP_SHELF_STR.tabInLibrary, { count: inLibCount });
        const act = tpShelfState.activeTab === 'in_library';
        inLibTab.classList.toggle('is-active', act);
        inLibTab.setAttribute('aria-pressed', String(act));
      }
      const controlsWrap = sec.querySelector('[data-ws-shelf-controls]');
      if (controlsWrap) controlsWrap.hidden = tpShelfState.items.length === 0;

      const loadBtn = sec.querySelector('[data-ws-shelf-load]');
      if (loadBtn) {
        loadBtn.disabled = tpShelfState.loading;
        loadBtn.textContent = tpShelfState.loading && !tpShelfState.loadingMore
          ? TP_SHELF_STR.loadingBtn : TP_SHELF_STR.loadBtn;
      }
      const moreWrap = sec.querySelector('[data-ws-shelf-more-wrap]');
      const moreBtn = sec.querySelector('[data-ws-shelf-more]');
      if (moreWrap) moreWrap.hidden = !tpShelfState.hasMore || tpShelfState.items.length === 0;
      if (moreBtn) {
        moreBtn.disabled = tpShelfState.loading;
        moreBtn.textContent = tpShelfState.loadingMore ? TP_SHELF_STR.loadingBtn : TP_SHELF_STR.loadMoreBtn;
      }
    };

    const renderShelfRows = (root) => {
      const sec = root ? root.querySelector('[data-ws-shelf-section]') : null;
      if (!sec) return;
      const listEl = sec.querySelector('[data-ws-shelf-results]');
      const emptyEl = sec.querySelector('[data-ws-shelf-empty]');
      const emptyTextEl = sec.querySelector('[data-ws-shelf-empty-text]');
      const showAllBtn = sec.querySelector('[data-ws-shelf-show-all]');
      const viewInLibBtn = sec.querySelector('[data-ws-shelf-view-in-lib]');
      const metaEl = sec.querySelector('[data-ws-shelf-meta]');

      updateShelfControls(root);
      if (metaEl) {
        if (tpShelfState.loadedUser && tpShelfState.items.length > 0) {
          const srcName = resolveShelfSourceMeta(tpShelfState.loadedSource).name;
          const tpl = tpShelfState.total > 0 ? TP_SHELF_STR.metaLoadedTotalTpl : TP_SHELF_STR.metaLoadedTpl;
          metaEl.textContent = fmtShelfTpl(tpl, {
            source: srcName,
            user: tpShelfState.loadedUser,
            loaded: tpShelfState.items.length,
            total: tpShelfState.total,
          });
          metaEl.hidden = false;
        } else {
          metaEl.hidden = true;
          metaEl.textContent = '';
        }
      }
      if (!listEl) return;
      if (tpShelfState.errorText) {
        listEl.innerHTML = '';
        if (emptyTextEl) emptyTextEl.textContent = tpShelfState.errorText;
        if (showAllBtn) showAllBtn.hidden = true;
        if (viewInLibBtn) viewInLibBtn.hidden = true;
        if (emptyEl) emptyEl.hidden = false;
        return;
      }
      if (!tpShelfState.hasLoadedOnce) {
        listEl.innerHTML = '';
        if (emptyEl) emptyEl.hidden = true;
        return;
      }
      const baseItems = getVisibleShelfBaseItems();
      if (baseItems.length === 0) {
        listEl.innerHTML = '';
        if (emptyTextEl) emptyTextEl.textContent = TP_SHELF_STR.emptyShelf;
        if (showAllBtn) showAllBtn.hidden = true;
        if (viewInLibBtn) viewInLibBtn.hidden = true;
        if (emptyEl) emptyEl.hidden = false;
        return;
      }
      const scoredItems = tpShelfState.scoreMode === 'high' ? baseItems.filter((it) => it.isHighScore) : baseItems;
      if (scoredItems.length === 0 && tpShelfState.scoreMode === 'high') {
        listEl.innerHTML = '';
        if (emptyTextEl) emptyTextEl.textContent = TP_SHELF_STR.emptyHighScore;
        if (showAllBtn) showAllBtn.hidden = false;
        if (viewInLibBtn) viewInLibBtn.hidden = true;
        if (emptyEl) emptyEl.hidden = false;
        return;
      }
      let visible = scoredItems.filter((it) => (tpShelfState.activeTab === 'unimported' ? !it.inLibrary : Boolean(it.inLibrary)));
      if (visible.length === 0) {
        listEl.innerHTML = '';
        if (emptyTextEl) {
          emptyTextEl.textContent = tpShelfState.activeTab === 'unimported'
            ? TP_SHELF_STR.emptyAllInLibrary : TP_SHELF_STR.emptyNoneInLibrary;
        }
        if (showAllBtn) showAllBtn.hidden = true;
        if (viewInLibBtn) viewInLibBtn.hidden = tpShelfState.activeTab !== 'unimported';
        if (emptyEl) emptyEl.hidden = false;
        return;
      }
      if (tpShelfState.scoreMode === 'high') {
        visible = visible.slice().sort((a, b) => (b.userScore - a.userScore) || (a.orderIndex - b.orderIndex));
      }

      if (emptyEl) emptyEl.hidden = true;
      listEl.innerHTML = visible.map((it) => {
        const existingHref = it.existingPublicId ? ('/works/' + encodeURIComponent(it.existingPublicId)) : '';
        const srcMeta = resolveShelfSourceMeta(it.source);
        const badgeHtml = '<span class="tp-catalog-source-badge" aria-hidden="true">' + renderSourceBadgeSvgClient(srcMeta.badge) + '</span>';
        const subKey = String(it.subtype || '').trim().toLowerCase();
        const mediaText = (subKey && (TP_CATALOG_MEDIA_LABELS[subKey] || TP_CATALOG_SUBTYPE_FALLBACKS[subKey]))
          || TP_CATALOG_MEDIA_LABELS[it.mediaType] || it.mediaType || '';
        const isSquare = it.mediaType === 'audio';
        const isNsfw = Boolean(it.isNsfw);
        const showNsfwTag = isNsfw && typeof shouldBlurNsfwClient === 'function' && shouldBlurNsfwClient();
        const coverHtml = buildCatalogCoverWrapHtml({
          wrapClass: 'tp-ws-thumb-wrap', imgClass: 'tp-ws-thumb',
          coverUrl: it.coverUrl, coverFallbackUrl: it.coverFallbackUrl,
          isNsfw, isSquareArtwork: isSquare, title: it.title, subLabel: mediaText, href: existingHref,
        });
        const titleEl = existingHref
          ? '<a href="' + escapeClientHtml(existingHref) + '" class="tp-catalog-item-title-link" data-shelf-title-slot>' + escapeClientHtml(it.title) + '</a>'
          : '<span class="tp-catalog-item-title-text" data-shelf-title-slot>' + escapeClientHtml(it.title) + '</span>';
        const scoreRefText = it.userScore > 0
          ? fmtShelfTpl(it.source === 'anilist' ? TP_SHELF_STR.scoreRefAnilist : TP_SHELF_STR.scoreRefBangumi, { score: it.userScore })
          : '';
        const metaParts = [it.releaseYear ? String(it.releaseYear) : '', mediaText].filter(Boolean);
        const subLineHtml = scoreRefText
          ? '<a href="' + escapeClientHtml(it.canonicalUrl) + '" target="_blank" rel="noopener noreferrer" class="tp-catalog-source-link">'
            + badgeHtml + '<span class="tp-ws-shelf-score-ref" data-ws-shelf-score-ref>' + escapeClientHtml(scoreRefText) + '</span></a>'
            + (metaParts.length ? '<span class="tp-catalog-sub-sep" aria-hidden="true">·</span><span class="tp-catalog-sub-text">' + escapeClientHtml(metaParts.join(' · ')) + '</span>' : '')
          : '<a href="' + escapeClientHtml(it.canonicalUrl) + '" target="_blank" rel="noopener noreferrer" class="tp-catalog-source-link">'
            + badgeHtml + '<span class="tp-catalog-source-link-name">' + escapeClientHtml(srcMeta.name) + '</span></a>'
            + (metaParts.length ? '<span class="tp-catalog-sub-sep" aria-hidden="true">·</span><span class="tp-catalog-sub-text">' + escapeClientHtml(metaParts.join(' · ')) + '</span>' : '');
        const actionHtml = it.inLibrary
          ? '<div class="tp-ws-action">' + (existingHref
            ? '<a href="' + escapeClientHtml(existingHref) + '" class="tp-add-work-added-tag tp-catalog-added-link" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</a>'
            : '<span class="tp-add-work-added-tag tp-catalog-added-link" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</span>') + '</div>'
          : '<div class="tp-ws-action"><button type="button" class="tp-btn-outline tp-btn-sm tp-catalog-materialize-btn" data-ws-shelf-add="' + escapeClientHtml(it.sourceKey) + '">' + escapeClientHtml(TP_CATALOG_STR.addBtn) + '</button></div>';
        return '<div class="tp-catalog-row" role="listitem" data-ws-shelf-row="' + escapeClientHtml(it.sourceKey) + '" data-catalog-namespace="' + escapeClientHtml(it.namespace) + '">'
          + coverHtml
          + '<div class="tp-catalog-meta"><div class="tp-catalog-item-title-row">' + titleEl
          + (showNsfwTag ? '<span class="tp-nsfw-tag" data-nsfw-badge>NSFW</span>' : '') + '</div>'
          + '<div class="tp-catalog-item-sub">' + subLineHtml + '</div></div>'
          + actionHtml + '</div>';
      }).join('');
    };
`;
}
