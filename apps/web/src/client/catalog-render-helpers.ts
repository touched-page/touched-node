export function renderCatalogRenderHelpersScript(): string {
  return `    const makeAddedBadgeLink = (href) => {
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
    const renderCatalogSourceChipsFromRows = (chipsEl, extEl) => {
      if (!chipsEl || !extEl) return;
      const seen = new Map();
      extEl.querySelectorAll('.tp-catalog-row').forEach((row) => {
        const ns = (row.getAttribute('data-catalog-namespace') || '').trim().toLowerCase();
        if (!ns || seen.has(ns)) return;
        const meta = TP_CATALOG_SOURCE_META[ns];
        seen.set(ns, {
          ns,
          name: row.getAttribute('data-catalog-source-name') || meta?.name || ns,
          badge: meta?.badge || null,
        });
      });
      if (seen.size < 2) {
        chipsEl.innerHTML = '';
        chipsEl.hidden = true;
        extEl.querySelectorAll('.tp-catalog-row').forEach((row) => { row.hidden = false; });
        return;
      }
      const prevActive = chipsEl.querySelector('[data-catalog-source-chip].is-active')?.getAttribute('data-catalog-source-chip') || 'all';
      const activeNs = prevActive !== 'all' && seen.has(prevActive) ? prevActive : 'all';
      const chipHtml = [
        '<button type="button" class="tp-catalog-source-chip' + (activeNs === 'all' ? ' is-active' : '') + '" data-catalog-source-chip="all" aria-pressed="' + (activeNs === 'all' ? 'true' : 'false') + '">' + escapeClientHtml(TP_CATALOG_STR.mediaAll) + '</button>',
        ...Array.from(seen.values()).map((src) => {
          const isAct = activeNs === src.ns;
          return '<button type="button" class="tp-catalog-source-chip' + (isAct ? ' is-active' : '') + '" data-catalog-source-chip="' + escapeClientHtml(src.ns) + '" aria-pressed="' + (isAct ? 'true' : 'false') + '">' + renderSourceBadgeSvgClient(src.badge) + '<span>' + escapeClientHtml(src.name) + '</span></button>';
        }),
      ].join('');
      chipsEl.innerHTML = chipHtml;
      chipsEl.hidden = false;
      extEl.querySelectorAll('.tp-catalog-row').forEach((row) => {
        const rowNs = (row.getAttribute('data-catalog-namespace') || '').trim().toLowerCase();
        row.hidden = activeNs !== 'all' && rowNs !== activeNs;
      });
    };
    const pruneDuplicateExternalRows = (localEl, extEl, statusEl, chipsEl) => {
      if (!localEl || !extEl) return;
      const localIds = collectVisibleLocalWorkIds(localEl);
      if (!localIds.size) return;
      let removed = 0;
      extEl.querySelectorAll('.tp-catalog-row[data-catalog-existing-id]').forEach((row) => {
        const eid = (row.getAttribute('data-catalog-existing-id') || '').trim();
        if (eid && localIds.has(eid)) { row.remove(); removed += 1; }
      });
      if (removed > 0) {
        renderCatalogSourceChipsFromRows(chipsEl, extEl);
        if (!extEl.children.length && statusEl) { statusEl.textContent = TP_CATALOG_STR.externalEmpty; statusEl.hidden = false; }
      }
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
      const baseWrapCls = opts.wrapClass || 'tp-catalog-thumb-wrap';
      const wrapCls = opts.isSquareArtwork ? (baseWrapCls + ' is-square-artwork') : baseWrapCls;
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
        const sourceMeta = TP_CATALOG_SOURCE_META[ns];
        const sourceName = String(c.sourceName || sourceMeta?.name || ns || '').trim();
        const badgeHtml = '<span class="tp-catalog-source-badge" aria-hidden="true">' + renderSourceBadgeSvgClient(c.badge || sourceMeta?.badge || null) + '</span>';
        const mediaText = TP_CATALOG_MEDIA_LABELS[c.mediaType] || TP_CATALOG_MEDIA_LABELS[c.category] || c.mediaType || '';
        const isSquareArtwork = c.mediaType === 'audio' || c.category === 'audio';
        const subParts = [sourceName, String(c.creator || c.creatorText || '').trim(), Number(c.releaseYear) > 0 ? String(c.releaseYear) : '', mediaText].filter(Boolean);
        const coverHtml = buildCatalogCoverWrapHtml({ wrapClass, imgClass, coverUrl: c.coverUrl || '', coverFallbackUrl: c.coverFallbackUrl || c.fallbackCoverUrl || '', isNsfw, isSquareArtwork, title, subLabel: mediaText, href: existingHref });
        const titleEl = existingHref
          ? '<a href="' + escapeClientHtml(existingHref) + '" class="tp-catalog-item-title-link" data-catalog-title-slot>' + escapeClientHtml(title) + '</a>'
          : '<span class="tp-catalog-item-title-text" data-catalog-title-slot>' + escapeClientHtml(title) + '</span>';
        const actionHtml = c.inLibrary
          ? (existingHref
            ? '<a href="' + escapeClientHtml(existingHref) + '" class="tp-add-work-added-tag tp-catalog-added-link" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</a>'
            : '<span class="tp-add-work-added-tag" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</span>')
          : '<button type="button" class="tp-btn-outline tp-btn-sm tp-catalog-materialize-btn" data-catalog-materialize="' + escapeClientHtml(key) + '">' + escapeClientHtml(TP_CATALOG_STR.addBtn) + '</button>';
        const existingAttr = existingId ? ' data-catalog-existing-id="' + escapeClientHtml(existingId) + '"' : '';
        return '<div class="tp-catalog-row" role="listitem" data-catalog-namespace="' + escapeClientHtml(ns) + '" data-catalog-source-name="' + escapeClientHtml(sourceName) + '"' + existingAttr + '>'
          + coverHtml + '<div class="tp-catalog-meta"><div class="tp-catalog-item-title-row">' + titleEl + (showNsfwTag ? '<span class="tp-nsfw-tag" data-nsfw-badge>NSFW</span>' : '') + '</div>'
          + '<div class="tp-catalog-item-sub">' + badgeHtml + (subParts.length ? '<span class="tp-catalog-sub-text">' + escapeClientHtml(subParts.join(' · ')) + '</span>' : '') + '</div></div>'
          + actionHtml + '</div>';
      }).join('');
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
        const isSquareArtwork = w.category === 'audio';
        const coverHtml = buildCatalogCoverWrapHtml({ wrapClass: 'tp-ws-thumb-wrap', imgClass: 'tp-ws-thumb', coverUrl: w.coverUrl || '', isNsfw, isSquareArtwork, title: clean, subLabel: mediaText, href });
        const sources = Array.isArray(w.sources) ? w.sources.slice(0, 3) : [];
        const badgesHtml = sources.length ? '<span class="tp-catalog-badge-strip" aria-hidden="true">' + sources.map((s) => renderSourceBadgeSvgClient(s.badge)).join('') + '</span>' : '';
        const subParts = [w.creatorText || '', Number(w.releaseYear) > 0 ? String(w.releaseYear) : '', mediaText].filter(Boolean);
        const actionHtml = !isSignedIn ? '' : (w.inLibrary
          ? '<div class="tp-ws-action"><a href="' + escapeClientHtml(href) + '" class="tp-add-work-added-tag tp-catalog-added-link" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</a></div>'
          : '<div class="tp-ws-action"><button type="button" class="tp-btn-outline tp-btn-sm tp-ws-collect-btn" data-ws-local-collect="' + escapeClientHtml(w.id) + '">' + escapeClientHtml(TP_CATALOG_STR.addBtn) + '</button></div>');
        return '<article class="tp-ws-row" role="listitem" data-ws-work-id="' + escapeClientHtml(w.id) + '">' + coverHtml
          + '<div class="tp-ws-meta"><div class="tp-catalog-item-title-row"><a href="' + escapeClientHtml(href) + '" class="tp-ws-item-title">' + escapeClientHtml(clean) + '</a>' + (showNsfwTag ? '<span class="tp-nsfw-tag" data-nsfw-badge>NSFW</span>' : '') + '</div>'
          + (badgesHtml || subParts.length ? '<div class="tp-ws-item-sub">' + badgesHtml + (subParts.length ? '<span class="tp-catalog-sub-text">' + escapeClientHtml(subParts.join(' · ')) + '</span>' : '') + '</div>' : '')
          + '</div>' + actionHtml + '</article>';
      }).join('');
      pruneDuplicateExternalRows(
        box,
        root.querySelector('[data-ws-external-results]'),
        root.querySelector('[data-ws-external-status]'),
        root.querySelector('[data-ws-external-chips]'),
      );
    };
`;
}
