/**
 * Client-side target collection, title/media matching and ranking for the
 * Add Work Studio 1-click "关联已有" destination picker.
 */
export function renderCatalogLinkRankingScript(): string {
  return `    const parseWsSourceTokens = (raw) => String(raw || '').split(',').map((tok) => {
      const idx = tok.indexOf(':');
      if (idx <= 0) return null;
      return { namespace: tok.slice(0, idx).trim().toLowerCase(), externalId: tok.slice(idx + 1).trim() };
    }).filter(Boolean);

    const hydrateWsLocalWorksFromDom = (root) => {
      const rows = root?.querySelectorAll('[data-ws-local-results] [data-ws-work-id]') || [];
      tpWsLocalWorks = Array.from(rows, (el) => {
        const rawAliases = (el.getAttribute('data-ws-work-aliases') || '').trim();
        return {
          id: (el.getAttribute('data-ws-work-id') || '').trim(),
          title: (el.getAttribute('data-ws-work-title') || el.querySelector('.tp-ws-item-title')?.textContent || '').trim(),
          aliases: rawAliases ? rawAliases.split(' | ').map((s) => s.trim()).filter(Boolean) : [],
          category: (el.getAttribute('data-ws-work-category') || '').trim().toLowerCase(),
          subtype: (el.getAttribute('data-ws-work-subtype') || '').trim().toLowerCase(),
          sources: parseWsSourceTokens(el.getAttribute('data-ws-work-sources') || ''),
          year: (el.getAttribute('data-ws-work-year') || '').trim(),
          cat: (el.getAttribute('data-ws-work-cat') || '').trim(),
          inLibrary: el.getAttribute('data-ws-in-lib') === '1' || Boolean(el.querySelector('[data-added="true"]')),
        };
      }).filter((w) => w.id);
    };

    const wsLinkOverlayIds = (candidate) => [candidate?.existingPublicId, candidate?.existingWorkId]
      .map((id) => String(id || '').trim()).filter(Boolean);
    const collectWsLinkOverlayTargets = (trigger, candidate) => {
      const rows = trigger.closest('[data-ws-external-results]')?.querySelectorAll('[data-catalog-existing-id][data-catalog-candidate-key]') || [];
      return Array.from(rows).flatMap((row) => {
        const c = tpCatalogCandidates.get(row.getAttribute('data-catalog-candidate-key'));
        if (!c || (c.namespace === candidate.namespace && c.externalId === candidate.externalId)) return [];
        const ids = wsLinkOverlayIds(c);
        if (!ids.length) return [];
        const w = normalizeLocalWorkEntry({
          ...c, id: ids[0], category: c.category || c.mediaType,
          sources: c.namespace && c.externalId ? [{ namespace: c.namespace, externalId: c.externalId, canonicalUrl: c.canonicalUrl || '' }] : [],
        });
        const sourceName = row.getAttribute('data-catalog-source-name')?.trim() || '';
        return [{ ...w, ids, sourceName, aliases: collectCandidateTitles(c), cat: TP_CATALOG_MEDIA_LABELS[c.subtype] || TP_CATALOG_SUBTYPE_FALLBACKS[c.subtype] || w.cat }];
      });
    };

    const WS_TEXT_BOOK_NS = new Set(['ranobedb','qidian','fanqie','jjwxc','ciweimao','sfacg','wenku8','gongzicp','ypshuo','syosetsu','kakuyomu','novelpia','munpia','ao3','royalroad','kadokawa','dengekibunko','mfbunkoj','gabunko','fantasiabunko','sneakerbunko','gagagabunko','overlap','dashx','hameln','alphapolis','novelupdates']);
    const WS_VIDEO_GAME_NS = new Set(['steam','xbox','gog','epic','vndb','erogamescape','egs','2dfan','getchu','igdb','taptap','mobygames','howlongtobeat','opencritic','itch']);
    const WS_PODCAST_NS = new Set(['applepodcasts','xiaoyuzhou','podcast_rss']);
    const wsEqNormCat = (raw) => {
      const v = String(raw || '').trim().toLowerCase();
      if (v === 'film' || v === 'screen') return 'screen';
      if (v === 'audio' || v === 'music') return 'audio';
      if (v === 'game' || v === 'book' || v === 'other') return v;
      return '';
    };
    const wsEqGranFromSub = (cat, rawSub) => {
      const s = String(rawSub || '').trim().toLowerCase().replace(/[\\s-]+/g, '_');
      if (!s) return '';
      if (!cat || cat === 'audio') {
        if (/^(?:single|track|song)$/.test(s)) return 'audio:single';
        if (/^(?:album|ost|ep|soundtrack)$/.test(s)) return 'audio:album';
        if (/^(?:podcast|radio_drama)$/.test(s)) return 'audio:podcast';
      }
      if (!cat || cat === 'book') {
        if (/^(?:comic|manga|manhwa|manhua|graphic_novel)$/.test(s)) return 'book:comic';
        if (/^(?:novel|web_novel|light_novel|nonfiction|essay|artbook|literature|biography|poetry|history)$/.test(s)) return 'book:text';
      }
      if (!cat || cat === 'screen') {
        if (/^(?:movie|film)$/.test(s)) return 'screen:movie';
        if (/^(?:tv|series|drama|tv_series)$/.test(s)) return 'screen:tv';
      }
      if (!cat || cat === 'game') {
        if (/^(?:tabletop|board_game|boardgame|trpg)$/.test(s)) return 'game:tabletop';
        if (/^(?:video_game|visual_novel|vn|rpg|action|adventure|strategy|simulation|shooter|puzzle|sandbox|roguelike|platformer|metroidvania|rhythm)$/.test(s)) return 'game:video_game';
      }
      if ((!cat || cat === 'other') && s === 'performance') return 'other:performance';
      return '';
    };
    const wsEqSourceSig = (sr) => {
      const ns = String(sr?.namespace || '').trim().toLowerCase();
      const ext = String(sr?.externalId || '').trim().toLowerCase();
      const url = String(sr?.canonicalUrl || '').trim().toLowerCase();
      const sub = String(sr?.subtype || '').trim().toLowerCase();
      const cat = wsEqNormCat(sr?.category || sr?.mediaType);
      if (ns === 'spotify') {
        if (ext.startsWith('track/') || url.includes('/track/')) return { cat: 'audio', gran: 'audio:single' };
        if (ext.startsWith('album/') || url.includes('/album/')) return { cat: 'audio', gran: 'audio:album' };
        if (ext.startsWith('show/') || ext.startsWith('episode/')) return { cat: 'audio', gran: 'audio:podcast' };
        return { cat: 'audio', gran: wsEqGranFromSub('audio', sub) };
      }
      if (ns === 'musicbrainz') return { cat: 'audio', gran: (ext.startsWith('recording/') || url.includes('/recording/')) ? 'audio:single' : 'audio:album' };
      if (ns === 'netease') return { cat: 'audio', gran: (ext.startsWith('song/') || url.includes('/song')) ? 'audio:single' : (ext.startsWith('album/') || url.includes('/album')) ? 'audio:album' : wsEqGranFromSub('audio', sub) };
      if (ns === 'applemusic') return { cat: 'audio', gran: (ext.startsWith('song/') || /[?&]i=\\d+/.test(url) || sub === 'single') ? 'audio:single' : 'audio:album' };
      if (ns === 'bandcamp') return { cat: 'audio', gran: (ext.includes('/track/') || url.includes('/track/')) ? 'audio:single' : (ext.includes('/album/') || url.includes('/album/')) ? 'audio:album' : '' };
      if (ns === 'rym') return { cat: 'audio', gran: (ext.startsWith('single/') || url.includes('/release/single/')) ? 'audio:single' : (/^(?:album|ep|comp|mixtape)\\//.test(ext) || /\\/release\\/(?:album|ep|comp|mixtape)\\//.test(url)) ? 'audio:album' : wsEqGranFromSub('audio', sub) };
      if (ns === 'discogs') return { cat: 'audio', gran: 'audio:album' };
      if (WS_PODCAST_NS.has(ns)) return { cat: 'audio', gran: 'audio:podcast' };
      if (ns === 'neodb') {
        if (ext.startsWith('album/')) return { cat: 'audio', gran: 'audio:album' };
        if (ext.startsWith('podcast/')) return { cat: 'audio', gran: 'audio:podcast' };
        if (ext.startsWith('movie/')) return { cat: 'screen', gran: 'screen:movie' };
        if (ext.startsWith('tv/')) return { cat: 'screen', gran: 'screen:tv' };
        if (ext.startsWith('performance/')) return { cat: 'other', gran: 'other:performance' };
        if (ext.startsWith('book/')) return { cat: 'book', gran: wsEqGranFromSub('book', sub) };
        if (ext.startsWith('game/')) return { cat: 'game', gran: wsEqGranFromSub('game', sub) };
      }
      if (ns === 'mangaupdates') return { cat: 'book', gran: /^(?:light_novel|novel|web_novel)$/.test(sub) ? 'book:text' : 'book:comic' };
      if ((ns === 'anilist' || ns === 'mal') && ext.startsWith('manga/')) return { cat: 'book', gran: /^(?:light_novel|novel|web_novel)$/.test(sub) ? 'book:text' : 'book:comic' };
      if ((ns === 'anilist' || ns === 'mal') && ext.startsWith('anime/')) return { cat: 'screen', gran: wsEqGranFromSub('screen', sub) };
      if (ns === 'naverseries') return { cat: 'book', gran: (url.includes('/comic/') || sub === 'comic') ? 'book:comic' : (url.includes('/novel/') || /novel/.test(sub)) ? 'book:text' : '' };
      if (WS_TEXT_BOOK_NS.has(ns)) return { cat: 'book', gran: 'book:text' };
      if (ns === 'tmdb') return { cat: 'screen', gran: ext.startsWith('movie/') ? 'screen:movie' : ext.startsWith('tv/') ? 'screen:tv' : wsEqGranFromSub('screen', sub) };
      if (ns === 'letterboxd') return { cat: 'screen', gran: 'screen:movie' };
      if (ns === 'bgg') return { cat: 'game', gran: 'game:tabletop' };
      if (WS_VIDEO_GAME_NS.has(ns)) return { cat: 'game', gran: 'game:video_game' };
      const gran = wsEqGranFromSub(cat === 'other' ? '' : cat, sub);
      if (gran) return { cat: gran.split(':')[0], gran };
      if (cat === 'other') return sub ? { cat: 'other', gran: '' } : { cat: '', gran: '' };
      return { cat, gran: '' };
    };
    const wsEqProfile = (item) => {
      const cats = new Set(), grans = new Set();
      const srcs = Array.isArray(item?.sources) ? item.sources : (item?.namespace && item?.externalId ? [{ namespace: item.namespace, externalId: item.externalId, canonicalUrl: item.canonicalUrl || '', category: item.category || item.mediaType, subtype: item.subtype }] : []);
      for (const sr of srcs) {
        const sig = wsEqSourceSig(sr);
        if (sig.cat) cats.add(sig.cat);
        if (sig.gran) grans.add(sig.gran);
      }
      const cat = wsEqNormCat(item?.category || item?.mediaType);
      const sub = String(item?.subtype || '').trim().toLowerCase();
      const wGran = wsEqGranFromSub(cat === 'other' ? '' : cat, sub);
      if (!cats.size) {
        if (wGran) cats.add(wGran.split(':')[0]);
        else if (cat && (cat !== 'other' || sub)) cats.add(cat);
      }
      if (!grans.size && wGran && (!cats.size || cats.has(wGran.split(':')[0]))) grans.add(wGran);
      return { cats: [...cats], grans: [...grans], neutral: !cats.size && !grans.size };
    };
    const isWsLinkTargetCompatible = (target, candidate) => {
      const a = wsEqProfile(target), b = wsEqProfile(candidate);
      if (a.neutral || b.neutral) return true;
      for (const c1 of a.cats) { for (const c2 of b.cats) { if (c1 !== c2) return false; } }
      for (const g1 of a.grans) { for (const g2 of b.grans) { if (g1 !== g2) return false; } }
      return true;
    };

    // Order inputs by metadata preference; retain both identities when an
    // overlay row bridges a public URL key and an internal database ID.
    const mergeWsLinkTargets = (list, candidate) => {
      const groups = [];
      const excluded = wsLinkOverlayIds(candidate);
      for (const w of list) {
        if (!w.id) continue;
        const ids = new Set([w.id, ...(w.ids || [])]);
        const matching = groups.filter((target) => target.ids.some((id) => ids.has(id)));
        const preferred = matching[0] || w;
        const combined = [...matching, w];
        const mergedSources = [];
        const seenSrc = new Set();
        for (const item of combined) {
          for (const sr of (item.sources || [])) {
            const k = sr.namespace + ':' + sr.externalId;
            if (!seenSrc.has(k)) { seenSrc.add(k); mergedSources.push(sr); }
          }
        }
        const target = {
          ...preferred,
          ids: [...new Set(combined.flatMap((item) => [item.id, ...(item.ids || [])]))],
          aliases: [...new Set(combined.flatMap((item) => [item.title, ...(item.aliases || [])]))],
          subtype: combined.find((item) => item.subtype)?.subtype || '',
          sources: mergedSources,
          inLibrary: combined.some((item) => item.inLibrary),
          sourceName: combined.find((item) => item.sourceName)?.sourceName || '',
        };
        if (!matching.length) groups.push(target);
        else {
          groups[groups.indexOf(preferred)] = target;
          matching.slice(1).forEach((duplicate) => groups.splice(groups.indexOf(duplicate), 1));
        }
      }
      return groups.filter((target) => !target.ids.some((id) => excluded.includes(id)) && isWsLinkTargetCompatible(target, candidate));
    };

    const normalizeWsMediaCat = (raw) => {
      const v = String(raw || '').trim().toLowerCase();
      if (v === 'film' || v === 'screen' || v === 'movie' || v === 'anime' || v === 'tv') return 'screen';
      if (v === 'audio' || v === 'music' || v === 'album') return 'audio';
      if (v === 'game' || v === 'visual_novel' || v === 'vn' || v === 'rpg') return 'game';
      if (v === 'book' || v === 'novel' || v === 'manga') return 'book';
      return '';
    };

    const normTitleCompact = (s) => String(s || '').toLowerCase().replace(/[\\s\\p{P}\\p{S}]+/gu, '');
    const splitTitleTokens = (s) => String(s || '').toLowerCase().split(/[\\s\\p{P}\\p{S}]+/u).filter(Boolean);
    const extractCjkBigrams = (compact) => {
      const cjk = Array.from(compact).filter((ch) => (ch.codePointAt(0) || 0) > 0x2e7f);
      const out = new Set();
      for (let i = 0; i < cjk.length - 1; i += 1) out.add(cjk[i] + cjk[i + 1]);
      return out;
    };

    const scoreTitlePair = (a, b) => {
      const ca = normTitleCompact(a), cb = normTitleCompact(b);
      if (!ca || !cb) return 0;
      if (ca === cb) return 100;
      const shorter = ca.length <= cb.length ? ca : cb;
      const longer = ca.length <= cb.length ? cb : ca;
      const isCjkShort = Array.from(shorter).some((ch) => (ch.codePointAt(0) || 0) > 0x2e7f);
      if ((isCjkShort && shorter.length >= 2) || (!isCjkShort && shorter.length >= 4)) {
        if (longer.includes(shorter)) return longer.startsWith(shorter) ? 80 : 70;
      }
      const ta = splitTitleTokens(a).filter((t) => t.length >= 3 || (t.codePointAt(0) || 0) > 0x2e7f);
      const tbSet = new Set(splitTitleTokens(b).filter((t) => t.length >= 3 || (t.codePointAt(0) || 0) > 0x2e7f));
      let best = 0;
      if (ta.length && tbSet.size) {
        let hits = 0;
        ta.forEach((t) => { if (tbSet.has(t)) hits += 1; });
        if (hits > 0) best = Math.max(best, Math.round(48 * (hits / Math.max(ta.length, tbSet.size)) + Math.min(20, hits * 10)));
      }
      const ba = extractCjkBigrams(ca), bb = extractCjkBigrams(cb);
      if (ba.size && bb.size) {
        let hits = 0;
        ba.forEach((g) => { if (bb.has(g)) hits += 1; });
        if (hits > 0) best = Math.max(best, Math.round(54 * (hits / Math.min(ba.size, bb.size))));
      }
      return best;
    };

    const collectCandidateTitles = (c) => {
      const out = [];
      const push = (v) => { const s = typeof v === 'string' ? v.trim() : ''; if (s && !out.includes(s)) out.push(s); };
      if (!c) return out;
      push(c.title); push(c.primaryTitle); push(c.originalTitle);
      [c.altTitles, c.localizedTitles].forEach((map) => {
        if (map && typeof map === 'object') Object.values(map).forEach((arr) => { if (Array.isArray(arr)) arr.forEach(push); });
      });
      return out;
    };

    const rankLinkTargetsForCandidate = (list, candidate) => {
      const candTitles = collectCandidateTitles(candidate);
      const candCat = normalizeWsMediaCat(candidate?.mediaType || candidate?.category || '');
      const candYear = Number(candidate?.releaseYear) > 0 ? String(candidate.releaseYear) : '';
      const hintPublicId = String(candidate?.relatedWorkHint?.publicId || '').trim();
      const hintWorkId = String(candidate?.relatedWorkHint?.workId || '').trim();
      const matched = [], other = [];
      (list || []).forEach((w, idx) => {
        if (!isWsLinkTargetCompatible(w, candidate)) return;
        const wTitles = [w.title, ...(Array.isArray(w.aliases) ? w.aliases : [])].filter(Boolean);
        let titleScore = 0;
        for (const ct of candTitles) {
          for (const wt of wTitles) {
            const sc = scoreTitlePair(ct, wt);
            if (sc > titleScore) titleScore = sc;
          }
        }
        const exactHintMatch = (w.ids || [w.id]).some((id) => id && (id === hintPublicId || id === hintWorkId));
        if (exactHintMatch) titleScore = Math.max(titleScore, 140);
        const workCat = normalizeWsMediaCat(w.category || w.cat || '');
        const mediaMatch = Boolean(candCat && workCat && candCat === workCat);
        const yearMatch = Boolean(candYear && w.year && candYear === w.year);
        const entry = {
          w, idx, titleScore, mediaMatch,
          total: titleScore + (mediaMatch ? 24 : 0) + (yearMatch ? 8 : 0) + (w.inLibrary ? 4 : 0),
        };
        if (titleScore > 0) matched.push(entry);
        else other.push(entry);
      });
      matched.sort((a, b) => (b.total - a.total) || (b.titleScore - a.titleScore) || (a.idx - b.idx));
      other.sort((a, b) => (Number(b.mediaMatch) - Number(a.mediaMatch)) || (Number(b.w.inLibrary) - Number(a.w.inLibrary)) || (a.idx - b.idx));
      return { matched: matched.map((e) => e.w), other: other.map((e) => e.w) };
    };
`;
}
