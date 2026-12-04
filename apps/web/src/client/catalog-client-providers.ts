import { VERIFIED_SOURCE_REGISTRY } from '../utils/verified-sources.js';
import { renderCatalogClientExtraProvidersScript } from './catalog-client-extra.js';

const COMPACT_SOURCE_META: Record<string, { name: string; badge: unknown }> = {};
for (const def of VERIFIED_SOURCE_REGISTRY) {
  const entry = { name: def.displayName, badge: def.badge };
  COMPACT_SOURCE_META[def.namespace.toLowerCase()] = entry;
  for (const alias of def.aliases ?? []) COMPACT_SOURCE_META[alias.toLowerCase()] ??= entry;
}
const SOURCE_META_JSON = JSON.stringify(COMPACT_SOURCE_META).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');

export function renderCatalogClientProvidersScript(): string {
  return `    const TP_CLIENT_DIRECT_TIMEOUT_MS = 4500;
    const TP_CLIENT_BYOK_TIMEOUT_MS = 4500;
    const TP_CATALOG_SOURCE_META = ${SOURCE_META_JSON};
    const resolveCatalogSourceName = (ns, fallbackName) => {
      const k = String(ns || '').trim().toLowerCase();
      if (k === 'qidian' && typeof TP_CATALOG_STR === 'object' && TP_CATALOG_STR.sourceQidian) return TP_CATALOG_STR.sourceQidian;
      const loc = typeof TP_CATALOG_SOURCE_NAMES === 'object' && TP_CATALOG_SOURCE_NAMES ? TP_CATALOG_SOURCE_NAMES[k] : '';
      return loc || fallbackName || TP_CATALOG_SOURCE_META[k]?.name || k;
    };

    const normalizeClientHttps = (raw) => {
      if (typeof raw !== 'string') return '';
      let s = raw.trim();
      if (!s) return '';
      if (s.startsWith('//')) s = 'https:' + s;
      if (s.startsWith('http://')) s = 'https://' + s.slice(7);
      try {
        const u = new URL(s);
        return u.protocol === 'https:' ? u.toString() : '';
      } catch (error) {
        console.warn('[touched.page] Ignored invalid client cover URL:', error);
        return '';
      }
    };

    const extractClientYear = (raw) => {
      if (typeof raw === 'number') { const y = Math.trunc(raw); return y >= 1800 && y <= 2200 ? y : undefined; }
      const m = /\\b(1[89]\\d{2}|20\\d{2}|21\\d{2})\\b/.exec(String(raw || ''));
      const y = m ? Number(m[1]) : 0;
      return y >= 1800 && y <= 2200 ? y : undefined;
    };

    const isClientNsfwHidden = () => (document.documentElement.getAttribute('data-nsfw-mode') || '').trim().toLowerCase() === 'hide';
    const isCatalogCandidateNsfw = (candidate) => Boolean(candidate.isNsfw || candidate.overlayIsNsfw);
    const markCatalogCandidateNsfw = (candidate) => {
      // WorkDB/dedup flags affect presentation, not the provider value covered by the signature.
      if (candidate.catalogSig) candidate.overlayIsNsfw = true;
      else candidate.isNsfw = true;
    };

    const fetchProviderJsonDirect = async (url, init, timeoutMs, outerSignal) => {
      if (outerSignal?.aborted) { const abErr = new Error('Aborted'); abErr.name = 'AbortError'; throw abErr; }
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      let timedOut = false;
      const onOuterAbort = () => { if (ctrl) ctrl.abort(); };
      if (outerSignal && ctrl) outerSignal.addEventListener('abort', onOuterAbort, { once: true });
      const timer = setTimeout(() => { timedOut = true; if (ctrl) ctrl.abort(); }, timeoutMs);
      try {
        const res = await fetch(url, { ...(init || {}), signal: ctrl ? ctrl.signal : undefined });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return await res.json();
      } catch (error) {
        if (timedOut) { const tErr = new Error('Timeout'); tErr.name = 'TimeoutError'; throw tErr; }
        throw error;
      } finally {
        clearTimeout(timer);
        if (outerSignal && ctrl) outerSignal.removeEventListener('abort', onOuterAbort);
      }
    };

    const mapBangumiTypeClient = (rawType) => {
      const n = Number(rawType);
      if (n === 1) return { mediaType: 'book' };
      if (n === 2) return { mediaType: 'film', subtype: 'anime' };
      if (n === 3) return { mediaType: 'audio' };
      if (n === 4) return { mediaType: 'game' };
      if (n === 6) return { mediaType: 'film', subtype: 'movie' };
      return null;
    };

    const clientSearchBangumi = async (query, media, locale, outerSignal) => {
      const typeMap = { game: [4], film: [2, 6], book: [1], audio: [3] };
      const types = typeMap[media];
      const payload = await fetchProviderJsonDirect(
        'https://api.bgm.tv/v0/search/subjects?limit=8',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ keyword: query, sort: 'match', ...(types ? { filter: { type: types } } : {}) }),
        },
        TP_CLIENT_DIRECT_TIMEOUT_MS,
        outerSignal,
      );
      if (!payload || !Array.isArray(payload.data)) throw new Error('Invalid Bangumi payload');
      const isZh = String(locale || '').toLowerCase().startsWith('zh');
      const out = [];
      for (const item of payload.data) {
        if (!item || (typeof item.id !== 'number' && typeof item.id !== 'string')) continue;
        const externalId = String(item.id).trim();
        const mapped = mapBangumiTypeClient(item.type);
        if (!externalId || !mapped || (media !== 'all' && mapped.mediaType !== media)) continue;
        const rawName = String(item.name || '').trim();
        const rawCn = String(item.name_cn || '').trim();
        const title = isZh ? (rawCn || rawName) : (rawName || rawCn);
        if (!title) continue;
        const altTitles = {};
        if (rawCn) altTitles['zh-CN'] = [rawCn];
        if (rawName && rawName !== rawCn) altTitles.ja = [rawName];
        const coverUrl = normalizeClientHttps(item.images?.large || item.images?.common || item.images?.medium || item.image);
        const rawFb = normalizeClientHttps(item.images?.common || item.images?.medium || item.images?.small);
        const coverFallbackUrl = rawFb && rawFb !== coverUrl ? rawFb : undefined;
        out.push({
          namespace: 'bangumi', externalId, title,
          ...(Object.keys(altTitles).length ? { altTitles } : {}),
          mediaType: mapped.mediaType, ...(mapped.subtype ? { subtype: mapped.subtype } : {}),
          releaseYear: extractClientYear(item.date),
          ...(coverUrl ? { coverUrl } : {}), ...(coverFallbackUrl ? { coverFallbackUrl } : {}),
          canonicalUrl: 'https://bgm.tv/subject/' + encodeURIComponent(externalId),
          isNsfw: Boolean(item.nsfw), sourceName: 'Bangumi', badge: TP_CATALOG_SOURCE_META.bangumi.badge,
        });
        if (out.length >= 8) break;
      }
      return out;
    };

    const clientSearchVndb = async (query, media, locale, outerSignal) => {
      if (media !== 'all' && media !== 'game') return [];
      const payload = await fetchProviderJsonDirect(
        'https://api.vndb.org/kana/vn',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({
            filters: ['search', '=', query],
            fields: 'id,title,alttitle,titles{lang,title,main},released,image{url,sexual,violence},developers{name}',
            results: 8,
          }),
        },
        TP_CLIENT_DIRECT_TIMEOUT_MS,
        outerSignal,
      );
      if (!payload || !Array.isArray(payload.results)) throw new Error('Invalid VNDB payload');
      const loc = String(locale || 'zh-CN').toLowerCase();
      const out = [];
      for (const item of payload.results) {
        const externalId = typeof item?.id === 'string' ? item.id.trim() : '';
        if (!externalId) continue;
        const altTitles = {};
        const titlesList = Array.isArray(item.titles)
          ? [...item.titles].sort((a, b) => Number(Boolean(b?.main)) - Number(Boolean(a?.main)))
          : [];
        for (const tEntry of titlesList) {
          const txt = typeof tEntry?.title === 'string' ? tEntry.title.trim() : '';
          const lang = String(tEntry?.lang || '').toLowerCase();
          if (!txt || !lang) continue;
          const k = lang === 'zh-hans' || lang === 'zh' ? 'zh-CN'
            : lang === 'zh-hant' ? 'zh-TW'
            : lang.startsWith('ja') ? 'ja'
            : lang.startsWith('ko') ? 'ko'
            : lang.startsWith('en') ? 'en' : '';
          if (k) { if (!altTitles[k]) altTitles[k] = []; if (!altTitles[k].includes(txt)) altTitles[k].push(txt); }
        }
        const rawTitle = String(item.title || '').trim();
        const rawAlt = String(item.alttitle || '').trim();
        const title = loc === 'zh-tw'
          ? (altTitles['zh-TW']?.[0] || altTitles['zh-CN']?.[0] || rawTitle || rawAlt)
          : loc.startsWith('zh') ? (altTitles['zh-CN']?.[0] || rawTitle || rawAlt)
          : loc === 'ja' ? (altTitles.ja?.[0] || rawAlt || rawTitle)
          : loc === 'ko' ? (altTitles.ko?.[0] || rawTitle || rawAlt)
          : (altTitles.en?.[0] || rawTitle || rawAlt);
        if (!title) continue;
        const creator = Array.isArray(item.developers)
          ? item.developers.map((d) => String(d?.name || '').trim()).filter(Boolean).slice(0, 3).join(', ') || undefined
          : undefined;
        const coverUrl = normalizeClientHttps(item.image?.url);
        const isNsfw = Number(item.image?.sexual ?? 0) >= 1 || Number(item.image?.violence ?? 0) >= 2;
        out.push({
          namespace: 'vndb', externalId, title,
          ...(Object.keys(altTitles).length ? { altTitles } : {}),
          mediaType: 'game', subtype: 'visual_novel',
          ...(creator ? { creator } : {}), releaseYear: extractClientYear(item.released),
          ...(coverUrl ? { coverUrl } : {}),
          canonicalUrl: 'https://vndb.org/' + encodeURIComponent(externalId),
          isNsfw, sourceName: 'VNDB', badge: TP_CATALOG_SOURCE_META.vndb.badge,
        });
        if (out.length >= 8) break;
      }
      return out;
    };

    const clientSearchItunes = async (query, media, _locale, outerSignal) => {
      if (media !== 'all' && media !== 'audio') return [];
      const payload = await fetchProviderJsonDirect(
        'https://itunes.apple.com/search?term=' + encodeURIComponent(query) + '&entity=album&limit=8',
        { method: 'GET', headers: { accept: 'application/json' } },
        TP_CLIENT_DIRECT_TIMEOUT_MS,
        outerSignal,
      );
      if (!payload || !Array.isArray(payload.results)) throw new Error('Invalid iTunes payload');
      const out = [];
      for (const item of payload.results) {
        if (!item || item.collectionId == null) continue;
        const externalId = String(item.collectionId).trim();
        const title = String(item.collectionName || '').trim();
        if (!externalId || !title) continue;
        const rawArt = String(item.artworkUrl100 || item.artworkUrl60 || '').trim();
        const coverUrl = normalizeClientHttps(rawArt.replace(/\\d+x\\d+bb\\.(jpg|png|webp)$/i, '600x600bb.jpg'));
        const fbArt = normalizeClientHttps(rawArt);
        const coverFallbackUrl = fbArt && fbArt !== coverUrl ? fbArt : undefined;
        let canonicalUrl = 'https://music.apple.com/album/' + encodeURIComponent(externalId);
        if (typeof item.collectionViewUrl === 'string' && item.collectionViewUrl.trim()) {
          try {
            const parsed = new URL(item.collectionViewUrl.trim());
            if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
              parsed.protocol = 'https:';
              if (parsed.hostname.toLowerCase() === 'itunes.apple.com') parsed.hostname = 'music.apple.com';
              if (parsed.hostname.toLowerCase() === 'music.apple.com') {
                parsed.searchParams.delete('uo');
                canonicalUrl = parsed.toString();
              }
            }
          } catch (error) { console.warn('[touched.page] Apple Music URL normalize skipped:', error); }
        }
        const creator = String(item.artistName || '').trim() || undefined;
        out.push({
          namespace: 'applemusic', externalId, title, mediaType: 'audio', subtype: 'album',
          ...(creator ? { creator } : {}), releaseYear: extractClientYear(item.releaseDate),
          ...(coverUrl ? { coverUrl } : {}), ...(coverFallbackUrl ? { coverFallbackUrl } : {}),
          canonicalUrl, isNsfw: false, sourceName: 'Apple Music', badge: TP_CATALOG_SOURCE_META.applemusic.badge,
        });
        if (out.length >= 8) break;
      }
      return out;
    };

    const clientSearchGoogleBooks = async (query, media, _locale, outerSignal, apiKey) => {
      if (media !== 'all' && media !== 'book') return [];
      const keyQs = apiKey ? '&key=' + encodeURIComponent(apiKey) : '';
      const payload = await fetchProviderJsonDirect(
        'https://www.googleapis.com/books/v1/volumes?q=' + encodeURIComponent(query) + '&maxResults=8' + keyQs,
        { method: 'GET', headers: { accept: 'application/json' } },
        TP_CLIENT_DIRECT_TIMEOUT_MS,
        outerSignal,
      );
      if (!payload || (typeof payload.totalItems !== 'number' && !Array.isArray(payload.items))) {
        throw new Error('Invalid Google Books payload');
      }
      const out = [];
      for (const item of Array.isArray(payload.items) ? payload.items : []) {
        const externalId = typeof item?.id === 'string' ? item.id.trim() : '';
        const info = item?.volumeInfo;
        const title = typeof info?.title === 'string' ? info.title.trim() : '';
        if (!externalId || !title || !info) continue;
        const cleanGbCover = (raw) => {
          const norm = normalizeClientHttps(raw);
          if (!norm) return '';
          try {
            const u = new URL(norm);
            if (u.searchParams.get('edge') === 'curl') u.searchParams.delete('edge');
            return u.toString();
          } catch (error) { console.warn('[touched.page] GB cover cleanup skipped:', error); return norm; }
        };
        const coverUrl = cleanGbCover(info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || '');
        const fbCover = cleanGbCover(info.imageLinks?.smallThumbnail || '');
        const coverFallbackUrl = fbCover && fbCover !== coverUrl ? fbCover : undefined;
        const creator = Array.isArray(info.authors)
          ? info.authors.map((a) => String(a || '').trim()).filter(Boolean).slice(0, 3).join(', ') || undefined
          : undefined;
        out.push({
          namespace: 'googlebooks', externalId, title, mediaType: 'book',
          ...(creator ? { creator } : {}), releaseYear: extractClientYear(info.publishedDate),
          ...(coverUrl ? { coverUrl } : {}), ...(coverFallbackUrl ? { coverFallbackUrl } : {}),
          canonicalUrl: 'https://books.google.com/books?id=' + encodeURIComponent(externalId),
          isNsfw: info.maturityRating === 'MATURE',
          sourceName: 'Google Books', badge: TP_CATALOG_SOURCE_META.googlebooks.badge,
        });
        if (out.length >= 8) break;
      }
      return out;
    };

    const clientSearchTmdbByok = async (query, media, locale, outerSignal, token) => {
      if ((media !== 'all' && media !== 'film') || !token) return [];
      const loc = String(locale || 'zh-CN');
      const tmdbLang = loc === 'zh-TW' ? 'zh-TW' : loc.startsWith('zh') ? 'zh-CN' : loc === 'ja' ? 'ja-JP' : loc === 'ko' ? 'ko-KR' : 'en-US';
      const payload = await fetchProviderJsonDirect(
        'https://api.themoviedb.org/3/search/multi?query=' + encodeURIComponent(query) + '&language=' + encodeURIComponent(tmdbLang) + '&include_adult=false',
        { method: 'GET', headers: { accept: 'application/json', Authorization: 'Bearer ' + token } },
        TP_CLIENT_BYOK_TIMEOUT_MS,
        outerSignal,
      );
      if (!payload || !Array.isArray(payload.results)) throw new Error('Invalid TMDB payload');
      const out = [];
      for (const item of payload.results) {
        if (!item || item.id == null || (item.media_type !== 'movie' && item.media_type !== 'tv')) continue;
        const rawId = String(item.id).trim();
        const title = String(item.media_type === 'movie' ? (item.title || item.original_title || '') : (item.name || item.original_name || '')).trim();
        const origTitle = String(item.media_type === 'movie' ? (item.original_title || '') : (item.original_name || '')).trim();
        if (!rawId || !title) continue;
        const poster = typeof item.poster_path === 'string' ? item.poster_path.trim() : '';
        const posterPath = poster ? (poster.startsWith('/') ? poster : '/' + poster) : '';
        const coverUrl = posterPath ? 'https://image.tmdb.org/t/p/w500' + posterPath : undefined;
        const coverFallbackUrl = posterPath ? 'https://image.tmdb.org/t/p/w342' + posterPath : undefined;
        const altTitles = {};
        const normLoc = loc === 'zh-TW' ? 'zh-TW' : loc.startsWith('zh') ? 'zh-CN' : (loc === 'ja' || loc === 'ko' || loc === 'en') ? loc : 'en';
        altTitles[normLoc] = [title];
        if (origTitle && origTitle.toLowerCase() !== title.toLowerCase()) {
          if (!altTitles.en) altTitles.en = [];
          if (!altTitles.en.includes(origTitle)) altTitles.en.push(origTitle);
        }
        out.push({
          namespace: 'tmdb', externalId: item.media_type + '/' + rawId, title, altTitles,
          mediaType: 'film', subtype: item.media_type,
          releaseYear: extractClientYear(item.release_date || item.first_air_date),
          ...(coverUrl ? { coverUrl } : {}), ...(coverFallbackUrl ? { coverFallbackUrl } : {}),
          canonicalUrl: 'https://www.themoviedb.org/' + item.media_type + '/' + encodeURIComponent(rawId),
          isNsfw: Boolean(item.adult), sourceName: 'TMDB', badge: TP_CATALOG_SOURCE_META.tmdb.badge,
        });
        if (out.length >= 8) break;
      }
      return out;
    };

    const clientSearchOmdbByok = async (query, media, _locale, outerSignal, apiKey) => {
      if ((media !== 'all' && media !== 'film') || !apiKey) return [];
      const payload = await fetchProviderJsonDirect(
        'https://www.omdbapi.com/?s=' + encodeURIComponent(query) + '&apikey=' + encodeURIComponent(apiKey),
        { method: 'GET', headers: { accept: 'application/json' } },
        TP_CLIENT_BYOK_TIMEOUT_MS,
        outerSignal,
      );
      if (!payload || typeof payload !== 'object') throw new Error('Invalid OMDb payload');
      if (payload.Response === 'False') {
        if (/not found|too many/i.test(String(payload.Error || ''))) return [];
        throw new Error(String(payload.Error || 'OMDb error'));
      }
      if (!Array.isArray(payload.Search)) return [];
      const out = [];
      for (const item of payload.Search) {
        const imdbID = typeof item?.imdbID === 'string' ? item.imdbID.trim() : '';
        const title = typeof item?.Title === 'string' ? item.Title.trim() : '';
        const rawType = String(item?.Type || '').trim().toLowerCase();
        if (!/^tt\\d+$/.test(imdbID) || !title) continue;
        if (rawType && rawType !== 'movie' && rawType !== 'series') continue;
        const rawPoster = typeof item?.Poster === 'string' && item.Poster !== 'N/A' ? item.Poster : '';
        const coverUrl = normalizeClientHttps(rawPoster) || undefined;
        out.push({
          namespace: 'imdb', externalId: imdbID, title,
          mediaType: 'film', subtype: rawType === 'series' ? 'tv' : 'movie',
          releaseYear: extractClientYear(item.Year),
          ...(coverUrl ? { coverUrl } : {}),
          canonicalUrl: 'https://www.imdb.com/title/' + imdbID + '/',
          isNsfw: false, sourceName: 'IMDb', badge: TP_CATALOG_SOURCE_META.imdb.badge,
        });
        if (out.length >= 8) break;
      }
      return out;
    };

${renderCatalogClientExtraProvidersScript()}
    const planClientCatalogProviders = (media, byok, query) => {
      const m = media || 'all';
      const q = String(query || '');
      const hasHangul = /[\\uAC00-\\uD7AF\\u1100-\\u11FF\\u3130-\\u318F]/.test(q);
      const hasHan = /[\\u4E00-\\u9FFF\\u3400-\\u4DBF]/.test(q);
      const hasKana = /[\\u3040-\\u30FF\\uFF66-\\uFF9F]/.test(q);
      const cjkBookProviders = Array.from(new Set([
        ...(hasHangul ? ['novelpia', 'naverseries'] : []),
        ...(hasHan ? ['weread', 'qidian'] : []),
        ...(hasKana ? ['bookwalker'] : []),
      ]));
      const hasTmdb = Boolean(byok && byok.tmdbToken);
      const hasOmdb = Boolean(byok && byok.omdbKey);
      const byokList = [];
      if ((m === 'all' || m === 'film') && hasTmdb) byokList.push('tmdb');
      if ((m === 'all' || m === 'film') && hasOmdb) byokList.push('omdb');
      if (m === 'game') return { directFree: ['bangumi', 'vndb'], directByok: [], edgeProviders: ['steam', 'igdb'], keylessEdgeProviders: ['gog'] };
      if (m === 'film') return { directFree: ['bangumi', 'anilist'], directByok: byokList, edgeProviders: hasTmdb ? [] : ['tmdb'], keylessEdgeProviders: ['imdb'] };
      if (m === 'book') return { directFree: ['bangumi', 'googlebooks', 'anilist'], directByok: [], edgeProviders: [], keylessEdgeProviders: [...cjkBookProviders, 'ranobedb', 'openlibrary'] };
      if (m === 'audio') return { directFree: ['itunes', 'applepodcasts', 'bangumi'], directByok: [], edgeProviders: [], keylessEdgeProviders: ['musicbrainz'] };
      return {
        directFree: ['bangumi', 'vndb', 'itunes', 'applepodcasts', 'googlebooks', 'anilist'],
        directByok: byokList,
        edgeProviders: hasTmdb ? ['steam', 'igdb'] : ['steam', 'tmdb', 'igdb'],
        keylessEdgeProviders: [...cjkBookProviders, 'ranobedb', 'openlibrary', 'imdb', 'gog', 'musicbrainz'],
      };
    };

    const runSingleClientProvider = (providerId, query, media, locale, outerSignal, byok) => {
      if (providerId === 'bangumi') return clientSearchBangumi(query, media, locale, outerSignal);
      if (providerId === 'vndb') return clientSearchVndb(query, media, locale, outerSignal);
      if (providerId === 'itunes') return clientSearchItunes(query, media, locale, outerSignal);
      if (providerId === 'applepodcasts') return clientSearchApplePodcasts(query, media, locale, outerSignal);
      if (providerId === 'anilist') return clientSearchAnilist(query, media, locale, outerSignal);
      if (providerId === 'googlebooks') return clientSearchGoogleBooks(query, media, locale, outerSignal, byok?.googleBooksKey || '');
      if (providerId === 'tmdb') return clientSearchTmdbByok(query, media, locale, outerSignal, byok?.tmdbToken || '');
      if (providerId === 'omdb') return clientSearchOmdbByok(query, media, locale, outerSignal, byok?.omdbKey || '');
      return Promise.resolve([]);
    };

    const mergeAndInterleaveCatalogCandidates = (lists, opts) => {
      const hideNsfw = Boolean(opts && opts.hideNsfw);
      const localIds = (opts && opts.localIds) || null;
      const byKey = new Map();
      const order = [];
      for (const list of lists || []) {
        for (const raw of list || []) {
          if (!raw || !raw.namespace || !raw.externalId) continue;
          const ns = String(raw.namespace).trim().toLowerCase();
          const extId = String(raw.externalId).trim();
          const key = ns + ':' + extId;
          const prev = byKey.get(key);
          if (prev) {
            if (!prev.existingWorkId && raw.existingWorkId) prev.existingWorkId = raw.existingWorkId;
            if (!prev.existingPublicId && raw.existingPublicId) prev.existingPublicId = raw.existingPublicId;
            if (!prev.inLibrary && raw.inLibrary) prev.inLibrary = true;
            if (isCatalogCandidateNsfw(raw)) markCatalogCandidateNsfw(prev);
            if (!prev.coverUrl && raw.coverUrl) prev.coverUrl = raw.coverUrl;
            continue;
          }
          const meta = TP_CATALOG_SOURCE_META[ns];
          const mat = typeof tpCatalogMaterialized === 'object' && tpCatalogMaterialized ? tpCatalogMaterialized.get(key) : null;
          const item = {
            ...raw,
            namespace: ns,
            externalId: extId,
            ...(mat ? { inLibrary: true, ...(mat.existingPublicId ? { existingPublicId: mat.existingPublicId } : {}) } : {}),
            sourceName: resolveCatalogSourceName(ns, raw.sourceName),
            badge: raw.badge || meta?.badge,
          };
          byKey.set(key, item);
          order.push(item);
        }
      }
      const buckets = new Map();
      for (const item of order) {
        if (hideNsfw && isCatalogCandidateNsfw(item)) continue;
        const eid = String(item.existingPublicId || item.existingWorkId || '').trim();
        if (localIds && eid && localIds.has(eid)) continue;
        if (!buckets.has(item.namespace)) buckets.set(item.namespace, []);
        buckets.get(item.namespace).push(item);
      }
      const bucketLists = Array.from(buckets.values());
      const maxLen = bucketLists.reduce((m, b) => Math.max(m, b.length), 0);
      const out = [];
      for (let i = 0; i < maxLen && out.length < 32; i += 1) {
        for (const b of bucketLists) {
          if (b[i] && out.length < 32) out.push(b[i]);
        }
      }
      return out;
    };

    const fetchCatalogOverlayClient = async (candidates, outerSignal) => {
      const keys = [], seen = new Set();
      for (const c of candidates || []) {
        if (!c || !c.namespace || !c.externalId || c.existingWorkId || c.existingPublicId) continue;
        const key = String(c.namespace).trim().toLowerCase() + ':' + String(c.externalId).trim();
        if (!seen.has(key)) { seen.add(key); keys.push(key); }
        if (keys.length >= 60) break;
      }
      if (!keys.length) return;
      try {
        const res = await fetch('/works/catalog-overlay', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify({ keys }),
          signal: outerSignal,
        });
        if (!res.ok) return;
        const data = await res.json().catch((error) => { console.warn('[touched.page] Catalog overlay JSON parse fallback:', error); return null; });
        const overlay = data?.overlay && typeof data.overlay === 'object' ? data.overlay : null;
        if (!overlay) return;
        for (const c of candidates) {
          const hit = overlay[String(c.namespace || '').trim().toLowerCase() + ':' + String(c.externalId || '').trim()];
          if (!hit) continue;
          c.existingWorkId = hit.existingWorkId; c.existingPublicId = hit.existingPublicId;
          c.inLibrary = Boolean(hit.inLibrary);
          if (hit.isNsfw) markCatalogCandidateNsfw(c);
        }
      } catch (error) {
        if (!error || error.name !== 'AbortError') console.warn('[touched.page] Catalog overlay request skipped:', error);
      }
    };
`;
}
