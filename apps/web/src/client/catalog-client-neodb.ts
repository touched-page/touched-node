export function renderCatalogClientNeodbScript(): string {
  return `    const TP_NEODB_EXT_ID_RE = /^\\/?((?:book|movie|game|album|podcast|tv\\/season|tv|performance\\/production|performance)\\/[A-Za-z0-9_-]{8,64})\\/?$/i;
    const TP_NEODB_BARE_SEASON_RE = /^(?:season\\s*\\d+|s\\d{1,2}|第\\s*[0-9一二三四五六七八九十百]+\\s*季|シーズン\\s*\\d+|시즌\\s*\\d+)$/iu;
    const TP_NEODB_CREDIT_ROLES = new Set(['author', 'director', 'developer', 'artist', 'host', 'creator', 'composer']);
    let tpNeodbLastFetchAt = 0;

    const parseNeodbExternalIdFromUrl = (raw) => {
      let path = String(raw || '').trim();
      if (!path) return '';
      if (/^https?:\\/\\//i.test(path)) {
        try {
          const u = new URL(path);
          const host = u.hostname.toLowerCase();
          if (host !== 'neodb.social' && host !== 'www.neodb.social') return '';
          path = u.pathname;
        } catch (error) {
          console.warn('[touched.page] NeoDB URL parse skipped:', error);
          return '';
        }
      }
      const m = TP_NEODB_EXT_ID_RE.exec(path);
      if (!m) return '';
      const parts = m[1].split('/');
      const uuid = parts.pop();
      return parts.map((seg) => seg.toLowerCase()).join('/') + '/' + uuid;
    };

    const mapNeodbLangClient = (raw) => {
      const loc = String(raw || '').trim().toLowerCase().replace(/_/g, '-');
      if (/^zh-(?:tw|hant|hk|mo)$/.test(loc)) return 'zh-TW';
      if (/^zh(?:-(?:cn|hans|sg))?$/.test(loc)) return 'zh-CN';
      if (loc === 'ja' || loc.startsWith('ja-')) return 'ja';
      if (loc === 'ko' || loc.startsWith('ko-')) return 'ko';
      if (loc === 'en' || loc.startsWith('en-')) return 'en';
      return '';
    };

    const parseNeodbResourceKeyClient = (rawUrl) => {
      try {
        const u = new URL(String(rawUrl || '').trim());
        if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
        const host = u.hostname.toLowerCase().replace(/^www\\./, '');
        const p = u.pathname;
        if (host === 'douban.com' || host.endsWith('.douban.com')) {
          const m = /^\\/(?:(?:book|movie|music)\\/)?(?:subject|game)\\/(\\d+)(?:\\/|$)/i.exec(p);
          return m ? 'douban:' + m[1] : '';
        }
        if (host === 'imdb.com' || host === 'm.imdb.com') {
          const m = /^\\/title\\/(tt\\d+)(?:\\/|$)/i.exec(p);
          return m ? 'imdb:' + m[1].toLowerCase() : '';
        }
        if (host === 'themoviedb.org') {
          const m = /^\\/(movie|tv)\\/(\\d+)(?:\\/|$)/i.exec(p);
          return m ? 'tmdb:' + m[1].toLowerCase() + '/' + m[2] : '';
        }
        if (host === 'bgm.tv' || host === 'bangumi.tv' || host === 'chii.in') {
          const m = /^\\/subject\\/(\\d+)(?:\\/|$)/i.exec(p);
          return m ? 'bangumi:' + m[1] : '';
        }
        if (host === 'goodreads.com') {
          const m = /^\\/book\\/show\\/(\\d+)(?:[.\\-/]|$)/i.exec(p);
          return m ? 'goodreads:' + m[1] : '';
        }
        if (host === 'store.steampowered.com') {
          const m = /^\\/(?:agecheck\\/)?app\\/(\\d+)(?:\\/|$)/i.exec(p);
          return m ? 'steam:' + m[1] : '';
        }
        if (host === 'musicbrainz.org') {
          const m = /^\\/(release-group|release|recording)\\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:\\/|$)/i.exec(p);
          if (!m) return '';
          const kind = m[1].toLowerCase(), mbid = m[2].toLowerCase();
          return kind === 'recording' ? 'musicbrainz:recording/' + mbid : 'musicbrainz:' + mbid;
        }
        if (host === 'openlibrary.org') {
          const m = /^\\/(?:works|books)\\/(OL\\d+[WM])(?:\\/|$)/i.exec(p);
          return m ? 'openlibrary:' + m[1].toUpperCase() : '';
        }
        if (host === 'vndb.org') {
          const m = /^\\/(v\\d+)(?:\\/|$)/i.exec(p);
          return m ? 'vndb:' + m[1].toLowerCase() : '';
        }
        if (host === 'igdb.com') {
          const m = /^\\/games\\/([a-z0-9-]+)(?:\\/|$)/i.exec(p);
          return m ? 'igdb:' + m[1].toLowerCase() : '';
        }
        if (host === 'discogs.com') {
          const m = /^\\/(?:[a-z]{2}\\/)?(release|master)\\/(\\d+)(?:\\/|$)/i.exec(p);
          return m ? 'discogs:' + m[1].toLowerCase() + '/' + m[2] : '';
        }
        if (host === 'podcasts.apple.com') {
          const m = /^\\/(?:[a-z]{2}\\/)?podcast\\/(?:[^/]+\\/)?id(\\d+)(?:\\/|$)/i.exec(p);
          return m ? 'applepodcasts:' + m[1] : '';
        }
        if (host === 'letterboxd.com') {
          const m = /^\\/film\\/([a-z0-9-]+)(?:\\/|$)/i.exec(p);
          return m ? 'letterboxd:' + m[1].toLowerCase() : '';
        }
        if (host === 'myanimelist.net') {
          const m = /^\\/(anime|manga)\\/(\\d+)(?:\\/|$)/i.exec(p);
          return m ? 'mal:' + m[1].toLowerCase() + '/' + m[2] : '';
        }
        if (host === 'anilist.co') {
          const m = /^\\/(anime|manga)\\/(\\d+)(?:\\/|$)/i.exec(p);
          return m ? 'anilist:' + m[1].toLowerCase() + '/' + m[2] : '';
        }
        if (host === 'wikidata.org') {
          const m = /^\\/(?:wiki|entity)\\/(Q\\d+)(?:\\/|$)/i.exec(p);
          return m ? 'wikidata:' + m[1].toUpperCase() : '';
        }
      } catch (error) {
        console.warn('[touched.page] NeoDB external resource parse skipped:', error);
      }
      return '';
    };

    const normalizeNeodbCoverClient = (raw) => {
      const s = String(raw || '').trim();
      if (!s) return '';
      const full = s.startsWith('/') ? 'https://neodb.social' + s : normalizeClientHttps(s);
      if (!full) return '';
      try {
        const u = new URL(full);
        const h = u.hostname.toLowerCase();
        return u.protocol === 'https:' && (h === 'neodb.social' || h.endsWith('.neodb.social')) ? u.href : '';
      } catch (error) {
        console.warn('[touched.page] NeoDB cover URL skipped:', error);
        return '';
      }
    };

    const normalizeNeodbItemClient = (item, locale, allowPerformance) => {
      if (!item || typeof item !== 'object') return null;
      const externalId = parseNeodbExternalIdFromUrl(item.url) || parseNeodbExternalIdFromUrl(item.id);
      if (!externalId) return null;
      const cat = String(item.category || '').trim().toLowerCase();
      const prefix = externalId.split('/')[0];
      let mediaType = '', subtype = '';
      if (cat === 'book' || prefix === 'book') { mediaType = 'book'; }
      else if (cat === 'movie' || prefix === 'movie') { mediaType = 'film'; subtype = 'movie'; }
      else if (cat === 'tv' || prefix === 'tv') { mediaType = 'film'; subtype = 'tv'; }
      else if (cat === 'game' || prefix === 'game') { mediaType = 'game'; }
      else if (cat === 'music' || prefix === 'album') { mediaType = 'audio'; subtype = 'album'; }
      else if (cat === 'podcast' || prefix === 'podcast') { mediaType = 'audio'; subtype = 'podcast'; }
      else if (allowPerformance && (cat === 'performance' || prefix === 'performance')) { mediaType = 'other'; subtype = 'performance'; }
      else return null;

      const altTitles = {};
      const pushAlt = (langKey, rawText) => {
        const txt = String(rawText || '').replace(/\\s+/g, ' ').trim();
        if (!txt || /https?:\\/\\//i.test(txt) || TP_NEODB_BARE_SEASON_RE.test(txt)) return;
        const k = langKey || (/[\\u3040-\\u30FF\\uFF66-\\uFF9F]/.test(txt) ? 'ja' : /[\\uAC00-\\uD7AF]/.test(txt) ? 'ko' : /[\\u4E00-\\u9FFF]/.test(txt) ? 'zh-CN' : 'en');
        if (!altTitles[k]) altTitles[k] = [];
        if (altTitles[k].length < 8 && !altTitles[k].some((v) => v.toLowerCase() === txt.toLowerCase())) altTitles[k].push(txt);
      };
      if (Array.isArray(item.localized_title)) {
        for (const entry of item.localized_title) {
          pushAlt(mapNeodbLangClient(entry?.lang), entry?.text);
        }
      }
      const displayTitle = String(item.display_title || '').trim();
      const rawTitle = String(item.title || '').trim();
      const origTitle = String(item.orig_title || '').trim();
      if (displayTitle) pushAlt('', displayTitle);
      if (rawTitle) pushAlt('', rawTitle);
      if (origTitle) pushAlt('', origTitle);

      const loc = String(locale || 'zh-CN').toLowerCase();
      const locKey = loc === 'zh-tw' ? 'zh-TW' : loc.startsWith('zh') ? 'zh-CN' : (loc === 'ja' || loc === 'ko' || loc === 'en') ? loc : 'en';
      const title = altTitles[locKey]?.[0] || (locKey === 'zh-TW' ? altTitles['zh-CN']?.[0] : '') || displayTitle || rawTitle || origTitle;
      if (!title) return null;

      const names = [];
      for (const field of ['author', 'director', 'developer', 'artist', 'host', 'hosts', 'orig_creator', 'playwright']) {
        const val = item[field];
        if (Array.isArray(val)) val.forEach((v) => { const s = String(v || '').trim(); if (s && !names.includes(s)) names.push(s); });
        else if (typeof val === 'string' && val.trim() && !names.includes(val.trim())) names.push(val.trim());
        if (names.length >= 3) break;
      }
      if (!names.length && Array.isArray(item.credits)) {
        for (const cr of item.credits) {
          const role = String(cr?.role || '').trim().toLowerCase();
          const nm = String(cr?.name || '').trim();
          if (TP_NEODB_CREDIT_ROLES.has(role) && nm && !names.includes(nm)) names.push(nm);
          if (names.length >= 3) break;
        }
      }
      const creator = names.slice(0, 3).join(', ').slice(0, 200) || undefined;
      const relatedSourceKeys = [];
      if (Array.isArray(item.external_resources)) {
        for (const res of item.external_resources) {
          const rk = parseNeodbResourceKeyClient(res?.url);
          if (rk && !relatedSourceKeys.includes(rk)) relatedSourceKeys.push(rk);
          if (relatedSourceKeys.length >= 8) break;
        }
      }
      const coverUrl = normalizeNeodbCoverClient(item.cover_image_url) || undefined;
      const releaseYear = extractClientYear(item.year ?? item.pub_year ?? item.release_date ?? item.opening_date);
      return {
        namespace: 'neodb',
        externalId,
        title,
        ...(Object.keys(altTitles).length ? { altTitles } : {}),
        mediaType,
        ...(subtype ? { subtype } : {}),
        ...(creator ? { creator } : {}),
        releaseYear,
        ...(coverUrl ? { coverUrl } : {}),
        canonicalUrl: 'https://neodb.social/' + externalId,
        isNsfw: item.nsfw === true || item.is_nsfw === true,
        ...(relatedSourceKeys.length ? { relatedSourceKeys } : {}),
        sourceName: 'NeoDB',
        badge: TP_CATALOG_SOURCE_META.neodb?.badge,
      };
    };

    const waitNeodbPoliteSpacing = (outerSignal) => {
      const waitMs = Math.max(0, 220 - (Date.now() - tpNeodbLastFetchAt));
      if (waitMs <= 0) return Promise.resolve();
      return new Promise((resolve, reject) => {
        if (outerSignal?.aborted) { const e = new Error('Aborted'); e.name = 'AbortError'; reject(e); return; }
        const onAbort = () => { clearTimeout(t); const e = new Error('Aborted'); e.name = 'AbortError'; reject(e); };
        const t = setTimeout(() => { if (outerSignal) outerSignal.removeEventListener('abort', onAbort); resolve(); }, waitMs);
        if (outerSignal) outerSignal.addEventListener('abort', onAbort, { once: true });
      });
    };

    const clientSearchNeodb = async (query, media, locale, outerSignal) => {
      await waitNeodbPoliteSpacing(outerSignal);
      tpNeodbLastFetchAt = Date.now();
      const categories = media === 'book' ? ['book']
        : media === 'game' ? ['game']
        : media === 'film' ? ['movie', 'tv']
        : media === 'audio' ? ['music', 'podcast']
        : [''];
      const fetchCat = async (cat) => {
        const qs = 'query=' + encodeURIComponent(query) + (cat ? '&category=' + encodeURIComponent(cat) : '') + '&page=1';
        const payload = await fetchProviderJsonDirect(
          'https://neodb.social/api/catalog/search?' + qs,
          { method: 'GET', headers: { accept: 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer' },
          TP_CLIENT_DIRECT_TIMEOUT_MS,
          outerSignal,
        );
        if (!payload || !Array.isArray(payload.data)) throw new Error('Invalid NeoDB payload');
        const list = [];
        for (const item of payload.data) {
          const norm = normalizeNeodbItemClient(item, locale, false);
          if (!norm || (media !== 'all' && norm.mediaType !== media)) continue;
          list.push(norm);
          if (list.length >= 10) break;
        }
        return list;
      };
      if (categories.length === 1) return fetchCat(categories[0]);
      const settled = await Promise.allSettled(categories.map(fetchCat));
      const lists = settled.filter((r) => r.status === 'fulfilled').map((r) => r.value);
      if (!lists.length) throw settled.find((r) => r.status === 'rejected')?.reason || new Error('NeoDB search failed');
      const out = [], seen = new Set();
      const maxLen = lists.reduce((m, l) => Math.max(m, l.length), 0);
      for (let i = 0; i < maxLen && out.length < 10; i += 1) {
        for (const list of lists) {
          const c = list[i];
          if (!c || seen.has(c.externalId)) continue;
          seen.add(c.externalId);
          out.push(c);
          if (out.length >= 10) break;
        }
      }
      return out;
    };

    const clientExtractNeodbUrl = async (rawUrl, locale, outerSignal) => {
      const extId = parseNeodbExternalIdFromUrl(rawUrl);
      if (!extId) return null;
      const item = await fetchProviderJsonDirect(
        'https://neodb.social/api/' + extId,
        { method: 'GET', headers: { accept: 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer' },
        4500,
        outerSignal,
      );
      if (!item || typeof item !== 'object') return null;
      const canonicalUrl = 'https://neodb.social/' + extId;
      const norm = normalizeNeodbItemClient({ ...item, url: item.url || ('/' + extId), id: item.id || canonicalUrl }, locale, true);
      if (!norm) return null;
      const category = norm.mediaType === 'film' ? 'screen' : norm.mediaType;
      return {
        ok: true,
        status: 'ok',
        source: { namespace: 'neodb', externalId: extId, url: canonicalUrl, verified: true },
        candidate: {
          ...norm,
          externalId: extId,
          canonicalUrl,
          primaryTitle: norm.title,
          ...(norm.altTitles ? { titlesI18n: norm.altTitles } : {}),
          category,
          ...(norm.creator ? { creatorText: norm.creator } : {}),
        },
      };
    };
`;
}
