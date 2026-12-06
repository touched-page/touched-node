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
    const safeCatalogSourceHref = (raw) => {
      const s = String(raw || '').trim();
      if (!s || s.length > 2048 || /[\\s\\u0000-\\u001f\\u007f]/.test(s) || !/^https?:\\/\\//i.test(s)) return '';
      try {
        const u = new URL(s);
        if ((u.protocol !== 'http:' && u.protocol !== 'https:') || !u.hostname) return '';
        if (u.username || u.password) return '';
        return u.href;
      } catch (error) {
        console.warn('[touched.page] Catalog source href skipped:', error);
        return '';
      }
    };
    const renderCatalogSourceChipsFromRows = (chipsEl, extEl) => {
      if (!chipsEl || !extEl) return;
      const seen = new Map();
      extEl.querySelectorAll('.tp-catalog-row').forEach((row) => {
        const ns = (row.getAttribute('data-catalog-namespace') || '').trim().toLowerCase();
        if (!ns || seen.has(ns)) return;
        const meta = TP_CATALOG_SOURCE_META[ns];
        const rowSourceName = row.getAttribute('data-catalog-source-name');
        seen.set(ns, {
          ns,
          name: (typeof resolveCatalogSourceName === 'function' ? resolveCatalogSourceName(ns, rowSourceName) : (rowSourceName || meta?.name || ns)),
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
      if (isNsfw) {
        const m = /^\\/api\\/(?:proxy\\/image|image-proxy)\\?url=([^&]+)/i.exec(raw);
        if (m && m[1]) {
          try { return decodeURIComponent(m[1]); } catch (err) { console.warn('[touched.page] Proxy URL decode fallback:', err); return raw; }
        }
        return raw;
      }
      return TP_CATALOG_PROXY_RE.test(raw) ? '/api/proxy/image?url=' + encodeURIComponent(raw) : raw;
    };
    const TP_CATALOG_SUBTYPE_FALLBACKS = {
      light_novel: 'Light Novel', web_novel: 'Web Novel', visual_novel: 'Visual Novel', podcast: 'Podcast', comic: 'Comic',
    };
    const pickDistinctAltTitle = (c, displayTitle) => {
      const norm = String(displayTitle || '').trim().toLowerCase();
      const pool = [];
      if (typeof c.originalTitle === 'string' && c.originalTitle.trim()) pool.push(c.originalTitle.trim());
      if (c.altTitles && typeof c.altTitles === 'object') {
        Object.values(c.altTitles).forEach((arr) => {
          if (Array.isArray(arr)) arr.forEach((v) => { if (typeof v === 'string' && v.trim()) pool.push(v.trim()); });
        });
      }
      for (const item of pool) { if (item.toLowerCase() !== norm) return item; }
      return '';
    };
    const estEditorialCharW = (ch) => {
      const cp = ch.codePointAt(0) || 0;
      if (cp > 0x7f) return 1.72;
      if (ch === ' ') return 0.42;
      if (/[ilI1.,:;'|!]/.test(ch)) return 0.48;
      if (/[MW@#%&]/.test(ch)) return 1.2;
      if (/[A-Z]/.test(ch)) return 1.02;
      return 0.84;
    };
    const estEditorialStrW = (str) => {
      let w = 0;
      for (const ch of String(str || '')) w += estEditorialCharW(ch);
      return w;
    };
    const trimEditorialEllipsis = (str, maxW) => {
      const s = String(str || '').replace(/\\s+/g, ' ').trim();
      if (estEditorialStrW(s) <= maxW) return s;
      const budget = Math.max(2, maxW - 1.05);
      let out = '', w = 0;
      for (const ch of s) {
        const cw = estEditorialCharW(ch);
        if (w + cw > budget) break;
        out += ch; w += cw;
      }
      const sp = out.lastIndexOf(' ');
      if (sp > 0 && sp >= out.length * 0.55) out = out.slice(0, sp);
      return (out.trimEnd() || Array.from(s).slice(0, 1).join('')) + '…';
    };
    const wrapEditorialTitleLines = (rawTitle) => {
      const text = String(rawTitle || '').replace(/\\s+/g, ' ').trim() || 'T';
      const totalW = estEditorialStrW(text);
      const fontSize = totalW <= 8.6 ? 13.5 : (totalW <= 17.5 ? 11.8 : 10);
      const maxW = totalW <= 8.6 ? 9 : (totalW <= 17.5 ? 10 : 11.6);
      const maxLines = totalW <= 8.6 ? 1 : (totalW <= 17.5 ? 2 : 3);
      if (totalW <= maxW) return { fontSize, lines: [text] };
      const words = text.split(' ').filter(Boolean);
      const tokens = [];
      for (const word of words) {
        if (estEditorialStrW(word) <= maxW) {
          tokens.push({ text: word, spaced: true });
        } else {
          let chunk = '', cw = 0;
          for (const ch of word) {
            const w = estEditorialCharW(ch);
            if (chunk && cw + w > maxW) { tokens.push({ text: chunk, spaced: false }); chunk = ch; cw = w; }
            else { chunk += ch; cw += w; }
          }
          if (chunk) tokens.push({ text: chunk, spaced: true });
        }
      }
      const lines = [];
      let cur = '', idx = 0;
      while (idx < tokens.length) {
        const tok = tokens[idx];
        const sep = cur && (idx === 0 || tokens[idx - 1].spaced) ? ' ' : '';
        const candidate = cur ? (cur + sep + tok.text) : tok.text;
        if (!cur || estEditorialStrW(candidate) <= maxW) {
          cur = candidate; idx += 1;
        } else if (lines.length < maxLines - 1) {
          lines.push(cur); cur = '';
        } else {
          const rest = tokens.slice(idx).map((t, j) => (j > 0 && tokens[idx + j - 1].spaced ? ' ' : '') + t.text).join('');
          cur = trimEditorialEllipsis(cur + sep + rest, maxW);
          idx = tokens.length;
        }
      }
      if (cur) lines.push(cur);
      return { fontSize, lines: lines.slice(0, maxLines) };
    };
    const makeClientEditorialCover = (title, sub) => {
      const { fontSize, lines } = wrapEditorialTitleLines(title);
      const rawSub = String(sub || 'WORK').replace(/\\s+/g, ' ').trim() || 'WORK';
      const subW = estEditorialStrW(rawSub);
      const subFont = subW <= 11.2 ? 8.5 : 7.4;
      const safeSub = escapeClientHtml(subW <= 14.5 ? rawSub : trimEditorialEllipsis(rawSub, 14.2));
      const light = document.documentElement.getAttribute('data-theme') === 'light';
      const bg = light ? '#EEF2F7' : '#17171C', bd = light ? 'rgba(15,23,42,0.13)' : 'rgba(255,255,255,0.11)';
      const fg = light ? '#0F172A' : '#E4E4E7', subFg = light ? '#64748B' : '#787882';
      const lh = Math.round(fontSize * 1.34);
      const startY = Math.round(80 - ((lines.length - 1) * lh) / 2);
      const titleEls = lines.map((ln, i) =>
        '<text x="60" y="' + (startY + i * lh) + '" text-anchor="middle" fill="' + fg + '" font-family="sans-serif" font-size="' + fontSize + '" font-weight="600">' + escapeClientHtml(ln) + '</text>',
      ).join('');
      const ruleY = startY + (lines.length - 1) * lh + 13;
      const subY = ruleY + 15;
      return 'data:image/svg+xml;utf8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 180"><rect width="120" height="180" fill="' + bg + '"/>'
        + '<rect x="9" y="9" width="102" height="162" rx="4" fill="none" stroke="' + bd + '" stroke-width="1"/>'
        + titleEls
        + '<line x1="46" y1="' + ruleY + '" x2="74" y2="' + ruleY + '" stroke="' + bd + '" stroke-width="1"/>'
        + '<text x="60" y="' + subY + '" text-anchor="middle" fill="' + subFg + '" font-family="sans-serif" font-size="' + subFont + '">' + safeSub + '</text></svg>',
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
        const wrap = img.closest('.tp-ws-thumb-wrap, .tp-catalog-thumb-wrap');
        if (wrap) wrap.classList.remove('is-square-artwork');
      }
    };
    const cleanCatalogTitle = (raw) =>
      String(raw || '').replace(/\\s*[\\(（][^\\)）]*[\\)）]\\s*$/, '').trim() || String(raw || '').trim();

    const extractLocalWorkAliases = (w) => {
      const seen = new Set();
      const push = (val) => {
        const cleaned = typeof val === 'string' ? cleanCatalogTitle(val) : '';
        if (cleaned) seen.add(cleaned);
      };
      push(w.title); push(w.primaryTitle);
      if (w.titlesI18n && typeof w.titlesI18n === 'object') {
        Object.values(w.titlesI18n).forEach((arr) => { if (Array.isArray(arr)) arr.forEach(push); });
      }
      return Array.from(seen).slice(0, 10);
    };
    const normalizeLocalWorkEntry = (w) => {
      const clean = cleanCatalogTitle(w.title || w.primaryTitle || '');
      const mediaText = TP_CATALOG_MEDIA_LABELS[w.subtype] || TP_CATALOG_MEDIA_LABELS[w.category] || w.category || '';
      const sources = Array.isArray(w.sources)
        ? w.sources
            .filter((s) => s && !s.pending && s.namespace && s.externalId)
            .map((s) => ({ namespace: String(s.namespace).trim().toLowerCase(), externalId: String(s.externalId).trim(), canonicalUrl: String(s.canonicalUrl || '').trim() }))
        : [];
      return {
        id: String(w.id || '').trim(),
        title: clean,
        aliases: extractLocalWorkAliases(w),
        category: String(w.category || '').trim().toLowerCase(),
        subtype: String(w.subtype || '').trim().toLowerCase(),
        sources,
        cat: mediaText,
        year: Number(w.releaseYear) > 0 ? String(w.releaseYear) : '',
        inLibrary: Boolean(w.inLibrary),
      };
    };

    const buildCatalogCoverWrapHtml = (opts) => {
      const baseWrapCls = opts.wrapClass || 'tp-catalog-thumb-wrap';
      const rawCover = String(opts.coverUrl || '').trim();
      const hasArtwork = Boolean(rawCover) && !/^data:image\\/svg\\+xml/i.test(rawCover);
      const wrapCls = opts.isSquareArtwork && hasArtwork ? (baseWrapCls + ' is-square-artwork') : baseWrapCls;
      const imgCls = opts.imgClass || 'tp-catalog-thumb';
      const isNsfw = Boolean(opts.isNsfw);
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
        const isNsfw = isCatalogCandidateNsfw(c);
        const showNsfwTag = isNsfw && typeof shouldBlurNsfwClient === 'function' && shouldBlurNsfwClient();
        const existingId = String(c.existingPublicId || c.existingWorkId || '').trim();
        const existingHref = existingId ? ('/works/' + encodeURIComponent(existingId)) : '';
        const ns = String(c.namespace || '').trim().toLowerCase();
        const isPersonalSource = c.sourceVerified === false || ns === 'web' || ns === 'podcast_rss';
        const sourceMeta = TP_CATALOG_SOURCE_META[ns];
        const sourceName = String((typeof resolveCatalogSourceName === 'function' ? resolveCatalogSourceName(ns, c.sourceName) : (c.sourceName || sourceMeta?.name || ns)) || '').trim();
        const badgeHtml = '<span class="tp-catalog-source-badge" aria-hidden="true">' + renderSourceBadgeSvgClient(c.badge || sourceMeta?.badge || null) + '</span>';
        const personalTagHtml = isPersonalSource ? '<span class="tp-catalog-personal-tag">' + escapeClientHtml(TP_CATALOG_STR.personalLinkTag) + '</span>' : '';
        const subKey = String(c.subtype || '').trim().toLowerCase();
        const mediaText = (subKey && (TP_CATALOG_MEDIA_LABELS[subKey] || TP_CATALOG_SUBTYPE_FALLBACKS[subKey]))
          || TP_CATALOG_MEDIA_LABELS[c.mediaType] || TP_CATALOG_MEDIA_LABELS[c.category]
          || (subKey ? subKey.replace(/_/g, ' ') : '') || c.mediaType || '';
        const isSquareArtwork = c.mediaType === 'audio' || c.category === 'audio';
        const restParts = [
          String(c.creator || c.creatorText || '').trim(),
          String(c.albumTitle || '').trim(),
          Number(c.releaseYear) > 0 ? String(c.releaseYear) : '',
          mediaText,
        ].filter(Boolean);
        const sourceHref = safeCatalogSourceHref(c.sourceUrl || c.canonicalUrl || '');
        let subLineHtml = '';
        if (sourceHref && sourceName) {
          subLineHtml = '<a href="' + escapeClientHtml(sourceHref) + '" target="_blank" rel="noopener noreferrer" class="tp-catalog-source-link" data-catalog-source-link>'
            + badgeHtml + '<span class="tp-catalog-source-link-name">' + escapeClientHtml(sourceName) + '</span></a>'
            + personalTagHtml
            + (restParts.length ? '<span class="tp-catalog-sub-sep" aria-hidden="true">·</span><span class="tp-catalog-sub-text">' + escapeClientHtml(restParts.join(' · ')) + '</span>' : '');
        } else {
          const subParts = [sourceName, ...restParts].filter(Boolean);
          subLineHtml = badgeHtml + personalTagHtml + (subParts.length ? '<span class="tp-catalog-sub-text">' + escapeClientHtml(subParts.join(' · ')) + '</span>' : '');
        }
        const altTitle = c._fromUrlExtract ? pickDistinctAltTitle(c, title) : '';
        const altTitleHtml = altTitle ? '<div class="tp-catalog-alt-title">' + escapeClientHtml(altTitle) + '</div>' : '';
        const coverHtml = buildCatalogCoverWrapHtml({ wrapClass, imgClass, coverUrl: c.coverUrl || '', coverFallbackUrl: c.coverFallbackUrl || c.fallbackCoverUrl || '', isNsfw, isSquareArtwork, title, subLabel: mediaText, href: existingHref });
        const titleEl = existingHref
          ? '<a href="' + escapeClientHtml(existingHref) + '" class="tp-catalog-item-title-link" data-catalog-title-slot>' + escapeClientHtml(title) + '</a>'
          : '<span class="tp-catalog-item-title-text" data-catalog-title-slot>' + escapeClientHtml(title) + '</span>';
        let actionHtml = '';
        if (c.inLibrary) {
          actionHtml = '<div class="tp-ws-action">' + (existingHref
            ? '<a href="' + escapeClientHtml(existingHref) + '" class="tp-add-work-added-tag tp-catalog-added-link" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</a>'
            : '<span class="tp-add-work-added-tag tp-catalog-added-link" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</span>') + '</div>';
        } else {
          const linkBtnHtml = !existingId && !isPersonalSource
            ? '<button type="button" class="tp-btn-outline tp-btn-sm tp-catalog-link-existing-btn" data-catalog-link-existing="' + escapeClientHtml(key) + '" aria-haspopup="dialog" aria-expanded="false">' + escapeClientHtml(TP_CATALOG_STR.linkExistingBtn) + '</button>'
            : '';
          const addBtnHtml = '<button type="button" class="tp-btn-solid tp-btn-sm tp-catalog-materialize-btn" data-catalog-materialize="' + escapeClientHtml(key) + '">' + escapeClientHtml(TP_CATALOG_STR.addBtn) + '</button>';
          actionHtml = '<div class="tp-ws-ext-actions">' + linkBtnHtml + addBtnHtml + '</div>';
        }
        const existingAttr = existingId ? ' data-catalog-existing-id="' + escapeClientHtml(existingId) + '"' : '';
        return '<div class="tp-catalog-row" role="listitem" data-catalog-candidate-key="' + escapeClientHtml(key) + '" data-catalog-namespace="' + escapeClientHtml(ns) + '" data-catalog-source-name="' + escapeClientHtml(sourceName) + '"' + existingAttr + '>'
          + coverHtml + '<div class="tp-catalog-meta"><div class="tp-catalog-item-title-row">' + titleEl + (showNsfwTag ? '<span class="tp-nsfw-tag" data-nsfw-badge>NSFW</span>' : '') + '</div>'
          + altTitleHtml
          + '<div class="tp-catalog-item-sub">' + subLineHtml + '</div></div>'
          + actionHtml + '</div>';
      }).join('');
    };

    const renderWsLocalWorks = (root, items) => {
      const box = root.querySelector('[data-ws-local-results]');
      const emptyEl = root.querySelector('[data-ws-local-empty]');
      const countEl = root.querySelector('[data-ws-local-count]');
      const localSectionEl = root.querySelector('[data-ws-local-section]');
      const isSignedIn = root.getAttribute('data-ws-signed-in') === 'true';
      const list = Array.isArray(items) ? items : [];
      tpWsLocalWorks = list.map(normalizeLocalWorkEntry).filter((w) => w.id);
      if (countEl) countEl.textContent = String(list.length);
      if (localSectionEl && isSignedIn && root.getAttribute('data-ws-ext-active') === '1' && typeof isCatalogUrlQuery === 'function' && isCatalogUrlQuery(root.getAttribute('data-ws-ext-query') || '')) {
        localSectionEl.hidden = list.length === 0;
      }
      if (!box) return;
      if (!list.length) {
        box.innerHTML = '';
        if (emptyEl) emptyEl.hidden = false;
        return;
      }
      if (emptyEl) emptyEl.hidden = true;
      box.innerHTML = list.map((w) => {
        const entry = normalizeLocalWorkEntry(w);
        const href = '/works/' + encodeURIComponent(w.id);
        const isNsfw = Boolean(w.isNsfw);
        const showNsfwTag = isNsfw && typeof shouldBlurNsfwClient === 'function' && shouldBlurNsfwClient();
        const isSquareArtwork = entry.category === 'audio';
        const coverHtml = buildCatalogCoverWrapHtml({ wrapClass: 'tp-ws-thumb-wrap', imgClass: 'tp-ws-thumb', coverUrl: w.coverUrl || '', isNsfw, isSquareArtwork, title: entry.title, subLabel: entry.cat, href });
        const rawSources = Array.isArray(w.sources) ? w.sources : [];
        const seenSrcNs = new Set();
        const sources = [];
        for (const s of rawSources) {
          const nsKey = String(s?.namespace || '').trim().toLowerCase();
          if (nsKey && seenSrcNs.has(nsKey)) continue;
          if (nsKey) seenSrcNs.add(nsKey);
          sources.push(s);
          if (sources.length >= 3) break;
        }
        const badgesHtml = sources.length ? '<span class="tp-catalog-badge-strip" aria-hidden="true">' + sources.map((s) => renderSourceBadgeSvgClient(s.badge)).join('') + '</span>' : '';
        const subParts = [entry.cat, entry.year, w.creatorText || ''].filter(Boolean);
        const actionHtml = !isSignedIn ? '' : (entry.inLibrary
          ? '<div class="tp-ws-action"><a href="' + escapeClientHtml(href) + '" class="tp-add-work-added-tag tp-catalog-added-link" data-added="true">' + escapeClientHtml(TP_CATALOG_STR.addedBadge) + '</a></div>'
          : '<div class="tp-ws-action"><button type="button" class="tp-btn-outline tp-btn-sm tp-ws-collect-btn" data-ws-local-collect="' + escapeClientHtml(w.id) + '">' + escapeClientHtml(TP_CATALOG_STR.addBtn) + '</button></div>');
        const sourcesAttr = entry.sources.slice(0, 6).map((s) => s.namespace + ':' + s.externalId).join(',');
        return '<article class="tp-ws-row" role="listitem" data-ws-work-id="' + escapeClientHtml(w.id) + '" data-ws-work-title="' + escapeClientHtml(entry.title) + '" data-ws-work-aliases="' + escapeClientHtml(entry.aliases.join(' | ')) + '" data-ws-work-category="' + escapeClientHtml(entry.category) + '" data-ws-work-subtype="' + escapeClientHtml(entry.subtype) + '" data-ws-work-sources="' + escapeClientHtml(sourcesAttr) + '" data-ws-work-year="' + escapeClientHtml(entry.year) + '" data-ws-work-cat="' + escapeClientHtml(entry.cat) + '" data-ws-in-lib="' + (entry.inLibrary ? '1' : '0') + '">' + coverHtml
          + '<div class="tp-ws-meta"><div class="tp-catalog-item-title-row"><a href="' + escapeClientHtml(href) + '" class="tp-ws-item-title">' + escapeClientHtml(entry.title) + '</a>' + (showNsfwTag ? '<span class="tp-nsfw-tag" data-nsfw-badge>NSFW</span>' : '') + '</div>'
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
