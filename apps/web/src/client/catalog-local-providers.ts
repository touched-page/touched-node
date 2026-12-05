/**
 * Keyless non-CORS search providers executed on-device via `fetchPublicTextViaBridge`.
 * Returns unsigned candidates (zero `catalogSig`).
 */
export function renderCatalogLocalProvidersScript(): string {
  return `    const TP_LOCAL_BRIDGE_PROVIDERS = new Set(['steam', 'xbox', 'gog', 'openlibrary', 'musicbrainz', 'mal', 'imdb', 'ranobedb', 'syosetsu']);
    const TP_LOCAL_STEAM_LANG = { 'zh-CN': 'schinese', 'zh-TW': 'tchinese', ja: 'japanese', ko: 'koreana', en: 'english' };
    const TP_LOCAL_GOG_STOP = new Set(['the', 'of', 'and', 'in', 'to', 'for', 'on', 'at', 'by', 'a', 'an']);
    const TP_LOCAL_IMDB_QIDS = new Set(['movie', 'tvSeries', 'tvMiniSeries', 'tvMovie', 'tvSpecial', 'short']);
    const TP_LOCAL_XBOX_NON_GAME_CAT = /^(?:add-?ons?|dlc|加载项|附加元件|追加コンテンツ|アドオン|추가\\s*기능|애드온|utilities|productivity|developer\\s*tools|entertainment|photo\\s*&\\s*video|music|lifestyle|business|education|social|books\\s*&\\s*reference)$/i;
    const TP_LOCAL_XBOX_NON_GAME_SFX = /(?:[(（\\[【](?:dlc|add-?on)[)）\\]】]|[\\s\\-–—:](?:add-?on|dlc|season\\s*pass|expansion\\s*pass|car\\s*pass|welcome\\s*pack)|(?:车辆通行证|欢迎包))$/iu;

    const fetchLocalBridgeProviderJson = async (url, outerSignal) => {
      const res = await fetchPublicTextViaBridge(url, { accept: 'application/json', timeoutMs: 6500, signal: outerSignal });
      if (!res || res.status < 200 || res.status >= 300) {
        throw new Error('HTTP ' + (res ? res.status : 'bridge_error'));
      }
      try {
        return JSON.parse(res.body);
      } catch (error) {
        console.warn('[touched.page] Local bridge JSON parse failed:', error);
        throw new Error('Invalid JSON from local bridge');
      }
    };

    const mkLocalCand = (ns, extId, title, extra) => ({
      namespace: ns,
      externalId: extId,
      title,
      isNsfw: false,
      sourceName: typeof resolveCatalogSourceName === 'function' ? resolveCatalogSourceName(ns) : ns,
      badge: TP_CATALOG_SOURCE_META[ns]?.badge,
      ...extra,
    });

    const localBridgeSearchSteam = async (query, media, locale, signal) => {
      if (media !== 'all' && media !== 'game') return [];
      const l = TP_LOCAL_STEAM_LANG[locale] || 'english';
      const qs = new URLSearchParams({ term: query, l, cc: 'us' }).toString();
      const data = await fetchLocalBridgeProviderJson('https://store.steampowered.com/api/storesearch/?' + qs, signal);
      const items = data && data.total === 0 && !data.items ? [] : (Array.isArray(data?.items) ? data.items : []);
      const out = [];
      for (const item of items) {
        const extId = item && item.id != null ? String(item.id).trim() : '';
        const title = String(item?.name || '').replace(/\\s+/g, ' ').trim().replace(/^《([^《》]+)》$/, '$1');
        if (!/^\\d+$/.test(extId) || !title) continue;
        const fb = normalizeClientHttps(item.tiny_image);
        out.push(mkLocalCand('steam', extId, title, {
          mediaType: 'game',
          altTitles: { [locale]: [title] },
          coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' + extId + '/library_600x900.jpg',
          ...(fb ? { coverFallbackUrl: fb } : {}),
          canonicalUrl: 'https://store.steampowered.com/app/' + extId + '/',
        }));
        if (out.length >= 8) break;
      }
      return out;
    };

    const localBridgeSearchGog = async (query, media, _locale, signal) => {
      if (media !== 'all' && media !== 'game') return [];
      const hasCjk = /[\\u3040-\\u30ff\\uff66-\\uff9f\\u4e00-\\u9fff\\u3400-\\u4dbf\\uac00-\\ud7af]/.test(query);
      const latinTokens = query.toLowerCase().match(/[a-z0-9]{2,}/g) || [];
      if (hasCjk && latinTokens.length === 0) return [];
      const filtered = latinTokens.filter((t) => !TP_LOCAL_GOG_STOP.has(t));
      const tokens = filtered.length > 0 ? filtered : latinTokens;
      const normPhrase = query.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const minMatches = Math.max(1, Math.ceil(tokens.length * 0.6));
      const qs = new URLSearchParams({ limit: '8', query: 'like:' + query, productType: 'in:game,pack' }).toString();
      const data = await fetchLocalBridgeProviderJson('https://catalog.gog.com/v1/catalog?' + qs, signal);
      const items = Array.isArray(data?.products) ? data.products : [];
      const out = [];
      for (const item of items) {
        const extId = typeof item?.slug === 'string' && /^[a-z0-9_-]+$/i.test(item.slug.trim()) ? item.slug.trim() : '';
        const title = String(item?.title || '').replace(/\\s+/g, ' ').trim();
        if (!extId || !title) continue;
        const hay = (title + ' ' + extId.replace(/[_-]+/g, ' ')).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        const phraseOk = Boolean(normPhrase && hay.includes(normPhrase));
        const matched = tokens.filter((t) => hay.includes(t)).length;
        if (!phraseOk && (tokens.length === 0 || matched < minMatches)) continue;
        const creator = Array.isArray(item.developers) ? item.developers.map((d) => String(d || '').trim()).filter(Boolean).slice(0, 3).join(', ') || undefined : undefined;
        const coverUrl = normalizeClientHttps(item.coverVertical) || undefined;
        out.push(mkLocalCand('gog', extId, title, {
          mediaType: 'game', ...(creator ? { creator } : {}), releaseYear: extractClientYear(item.releaseDate),
          ...(coverUrl ? { coverUrl } : {}), canonicalUrl: 'https://www.gog.com/en/game/' + extId,
        }));
        if (out.length >= 8) break;
      }
      return out;
    };

    const localBridgeSearchOpenLibrary = async (query, media, _locale, signal) => {
      if ((media !== 'all' && media !== 'book') || Array.from(query.trim()).length < 3) return [];
      const qs = new URLSearchParams({ q: query, limit: '8', fields: 'key,title,author_name,first_publish_year,cover_i,language' }).toString();
      const data = await fetchLocalBridgeProviderJson('https://openlibrary.org/search.json?' + qs, signal);
      const out = [];
      for (const item of Array.isArray(data?.docs) ? data.docs : []) {
        const rawKey = typeof item?.key === 'string' ? item.key.replace(/^\\/works\\//, '').trim() : '';
        const extId = /^[a-z0-9_-]+$/i.test(rawKey) ? rawKey : '';
        const title = String(item?.title || '').replace(/\\s+/g, ' ').trim();
        if (!extId || !title) continue;
        const coverId = item.cover_i != null && /^\\d+$/.test(String(item.cover_i)) ? String(item.cover_i) : '';
        const creator = Array.isArray(item.author_name) ? item.author_name.map((a) => String(a || '').trim()).filter(Boolean).slice(0, 3).join(', ') || undefined : undefined;
        out.push(mkLocalCand('openlibrary', extId, title, {
          mediaType: 'book', ...(creator ? { creator } : {}), releaseYear: extractClientYear(item.first_publish_year),
          ...(coverId ? { coverUrl: 'https://covers.openlibrary.org/b/id/' + coverId + '-L.jpg', coverFallbackUrl: 'https://covers.openlibrary.org/b/id/' + coverId + '-M.jpg' } : {}),
          canonicalUrl: 'https://openlibrary.org/works/' + extId,
        }));
        if (out.length >= 8) break;
      }
      return out;
    };

    const localBridgeSearchMusicBrainz = async (query, media, _locale, signal) => {
      if (media !== 'all' && media !== 'audio') return [];
      const qs = new URLSearchParams({ query, limit: '8', fmt: 'json' }).toString();
      const data = await fetchLocalBridgeProviderJson('https://musicbrainz.org/ws/2/release-group?' + qs, signal);
      const out = [];
      for (const rg of Array.isArray(data?.['release-groups']) ? data['release-groups'] : []) {
        const rawId = typeof rg?.id === 'string' ? rg.id.trim().toLowerCase() : '';
        const extId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(rawId) ? rawId : '';
        const title = String(rg?.title || '').replace(/\\s+/g, ' ').trim();
        if (!extId || !title) continue;
        const credits = Array.isArray(rg['artist-credit']) ? rg['artist-credit'].map((ac) => String(ac?.name || ac?.artist?.name || '').trim()).filter(Boolean).slice(0, 3).join(', ') || undefined : undefined;
        out.push(mkLocalCand('musicbrainz', extId, title, {
          mediaType: 'audio', subtype: 'album', ...(credits ? { creator: credits } : {}),
          releaseYear: extractClientYear(rg['first-release-date']),
          coverUrl: 'https://coverartarchive.org/release-group/' + extId + '/front-500',
          canonicalUrl: 'https://musicbrainz.org/release-group/' + extId,
        }));
        if (out.length >= 8) break;
      }
      return out;
    };

    const localBridgeSearchMal = async (query, media, locale, signal) => {
      if (media !== 'all' && media !== 'film' && media !== 'book') return [];
      const isBook = media === 'book';
      const kind = isBook ? 'manga' : 'anime';
      const qs = new URLSearchParams({ q: query, limit: '8', sfw: 'false' }).toString();
      const data = await fetchLocalBridgeProviderJson('https://api.jikan.moe/v4/' + kind + '?' + qs, signal);
      const out = [];
      for (const item of Array.isArray(data?.data) ? data.data : []) {
        const rawId = item?.mal_id != null ? String(item.mal_id).trim() : '';
        if (!/^\\d+$/.test(rawId)) continue;
        const defT = String(item.title || '').trim(), enT = String(item.title_english || '').trim(), jaT = String(item.title_japanese || '').trim();
        const title = locale === 'ja' ? (jaT || defT || enT) : locale === 'en' ? (enT || defT || jaT) : (defT || enT || jaT);
        if (!title) continue;
        const extId = kind + '/' + rawId;
        const jpg = item.images?.jpg || {};
        const coverUrl = normalizeClientHttps(jpg.large_image_url || jpg.image_url) || undefined;
        const fbCover = normalizeClientHttps(jpg.image_url);
        const people = Array.isArray(isBook ? item.authors : item.studios) ? (isBook ? item.authors : item.studios).map((e) => String(e?.name || '').trim()).filter(Boolean).slice(0, 3).join(', ') || undefined : undefined;
        const altTitles = {};
        if (enT) altTitles.en = [enT];
        if (jaT) altTitles.ja = [jaT];
        out.push(mkLocalCand('mal', extId, title, {
          ...(Object.keys(altTitles).length ? { altTitles } : {}),
          mediaType: isBook ? 'book' : 'film',
          subtype: isBook ? (/novel/i.test(String(item.type || '')) ? 'light_novel' : 'comic') : 'anime',
          ...(people ? { creator: people } : {}),
          releaseYear: extractClientYear(item.year || item.aired?.prop?.from?.year || item.aired?.from || item.published?.from),
          ...(coverUrl ? { coverUrl } : {}), ...(fbCover && fbCover !== coverUrl ? { coverFallbackUrl: fbCover } : {}),
          canonicalUrl: 'https://myanimelist.net/' + extId,
          isNsfw: /rx|r\\+|hentai/i.test(String(item.rating || '')),
        }));
        if (out.length >= 8) break;
      }
      return out;
    };

    const localBridgeSearchImdb = async (query, media, _locale, signal) => {
      if (media !== 'all' && media !== 'film') return [];
      const slug = encodeURIComponent(query.slice(0, 60));
      const data = await fetchLocalBridgeProviderJson('https://v3.sg.media-imdb.com/suggestion/x/' + slug + '.json', signal);
      const out = [];
      for (const item of Array.isArray(data?.d) ? data.d : []) {
        const extId = typeof item?.id === 'string' && /^tt\\d+$/.test(item.id.trim()) ? item.id.trim() : '';
        const qid = typeof item?.qid === 'string' ? item.qid : '';
        const title = String(item?.l || '').replace(/\\s+/g, ' ').trim();
        if (!extId || !TP_LOCAL_IMDB_QIDS.has(qid) || !title) continue;
        const coverUrl = normalizeClientHttps(item.i?.imageUrl) || undefined;
        out.push(mkLocalCand('imdb', extId, title, {
          mediaType: 'film', subtype: qid.startsWith('tv') ? 'tv' : 'movie',
          ...(item.s ? { creator: String(item.s).trim().slice(0, 200) } : {}),
          releaseYear: extractClientYear(item.y),
          ...(coverUrl ? { coverUrl } : {}), canonicalUrl: 'https://www.imdb.com/title/' + extId + '/',
        }));
        if (out.length >= 8) break;
      }
      return out;
    };

    const localBridgeSearchRanobedb = async (query, media, locale, signal) => {
      if (media !== 'all' && media !== 'book') return [];
      const qs = new URLSearchParams({ q: query, limit: '8' }).toString();
      const data = await fetchLocalBridgeProviderJson('https://ranobedb.org/api/v0/series?' + qs, signal);
      const out = [];
      for (const item of Array.isArray(data?.series) ? data.series : []) {
        const extId = item?.id != null ? String(item.id).trim() : '';
        const enT = String(item?.title || '').trim(), jaT = String(item?.title_orig || '').trim(), rom = String(item?.romaji_orig || '').trim();
        const title = locale === 'ja' ? (jaT || enT || rom) : (enT || jaT || rom);
        if (!extId || !title) continue;
        const img = item?.book?.image || {};
        const fn = typeof img.filename === 'string' ? img.filename.replace(/^\\/+/, '') : '';
        const altTitles = {};
        if (enT) altTitles.en = [enT];
        if (jaT) altTitles.ja = [jaT];
        out.push(mkLocalCand('ranobedb', extId, title, {
          ...(Object.keys(altTitles).length ? { altTitles } : {}),
          mediaType: 'book', subtype: 'light_novel',
          releaseYear: extractClientYear(item.c_start_date || item.start_date),
          ...(fn ? { coverUrl: 'https://images.ranobedb.org/' + fn } : {}),
          canonicalUrl: 'https://ranobedb.org/series/' + extId, isNsfw: Boolean(img.nsfw),
        }));
        if (out.length >= 8) break;
      }
      return out;
    };

    const localBridgeSearchSyosetsu = async (query, media, _locale, signal) => {
      if (media !== 'all' && media !== 'book') return [];
      const qs = new URLSearchParams({ out: 'json', lim: '8', word: query, of: 't-n-w-g-f' }).toString();
      const raw = await fetchLocalBridgeProviderJson('https://api.syosetsu.com/novelapi/api/?' + qs, signal);
      const rows = Array.isArray(raw) ? raw.slice(1) : [];
      const out = [];
      for (const item of rows) {
        const extId = typeof item?.ncode === 'string' && /^[a-z0-9]+$/i.test(item.ncode.trim()) ? item.ncode.trim().toLowerCase() : '';
        const title = String(item?.title || '').replace(/\\s+/g, ' ').trim();
        if (!extId || !title) continue;
        out.push(mkLocalCand('syosetsu', extId, title, {
          altTitles: { ja: [title] }, mediaType: 'book', subtype: 'web_novel',
          ...(item.writer ? { creator: String(item.writer).trim().slice(0, 200) } : {}),
          releaseYear: extractClientYear(item.general_firstup),
          canonicalUrl: 'https://ncode.syosetsu.com/' + extId + '/',
        }));
        if (out.length >= 8) break;
      }
      return out;
    };

    const localBridgeSearchXbox = async (query, media, locale, signal) => {
      if (media !== 'all' && media !== 'game') return [];
      const cfg = /[\\u3040-\\u30ff\\uff66-\\uff9f]/.test(query) ? { market: 'JP', dcLang: 'ja-JP,en-US', gl: 'JP', hl: 'ja-jp' }
        : /[\\uac00-\\ud7af]/.test(query) ? { market: 'KR', dcLang: 'ko-KR,en-US', gl: 'KR', hl: 'ko-kr' }
        : /[\\u4e00-\\u9fff]/.test(query) ? (locale === 'zh-TW' ? { market: 'TW', dcLang: 'zh-TW,zh-CN,en-US', gl: 'TW', hl: 'zh-tw' } : { market: 'US', dcLang: 'zh-CN,en-US', gl: 'US', hl: 'zh-cn' })
        : (locale === 'zh-TW' ? { market: 'TW', dcLang: 'zh-TW,zh-CN,en-US', gl: 'TW', hl: 'zh-tw' } : locale === 'ja' ? { market: 'JP', dcLang: 'ja-JP,en-US', gl: 'JP', hl: 'ja-jp' } : locale === 'ko' ? { market: 'KR', dcLang: 'ko-KR,en-US', gl: 'KR', hl: 'ko-kr' } : locale.startsWith('zh') ? { market: 'US', dcLang: 'zh-CN,en-US', gl: 'US', hl: 'zh-cn' } : { market: 'US', dcLang: 'en-US', gl: 'US', hl: 'en-us' });
      const dcUrl = 'https://displaycatalog.mp.microsoft.com/v7.0/productFamilies/Games/products?' + new URLSearchParams({ query, market: cfg.market, languages: cfg.dcLang, $top: '10' }).toString();
      const appsUrl = 'https://apps.microsoft.com/api/products/search?' + new URLSearchParams({ gl: cfg.gl, hl: cfg.hl, query, mediaType: 'games', cursor: '' }).toString();
      const [dcRes, appsRes] = await Promise.allSettled([fetchLocalBridgeProviderJson(dcUrl, signal), fetchLocalBridgeProviderJson(appsUrl, signal)]);
      if (dcRes.status === 'rejected' && appsRes.status === 'rejected') throw dcRes.reason;
      const pickCovers = (imgs) => {
        const list = Array.isArray(imgs) ? imgs : [];
        const findImg = (p) => normalizeClientHttps(list.find((i) => i && String(i.ImagePurpose || i.imageType || '').toLowerCase() === p)?.Uri || list.find((i) => i && String(i.ImagePurpose || i.imageType || '').toLowerCase() === p)?.url || '');
        const c1 = findImg('poster') || findImg('brandedkeyart') || findImg('boxart');
        const c2 = [findImg('poster'), findImg('brandedkeyart'), findImg('boxart')].find((u) => u && u !== c1);
        return { ...(c1 ? { coverUrl: c1 } : {}), ...(c2 ? { coverFallbackUrl: c2 } : {}) };
      };
      const out = [], seen = new Set();
      const maxYear = new Date().getUTCFullYear() + 5;
      for (const p of (dcRes.status === 'fulfilled' && Array.isArray(dcRes.value?.Products) ? dcRes.value.Products : [])) {
        if (String(p?.ProductKind || '').toLowerCase() !== 'game') continue;
        const bigId = /^[A-Z0-9]{12}$/i.test(String(p.ProductId || '').trim()) ? String(p.ProductId).trim().toUpperCase() : '';
        const lp = Array.isArray(p.LocalizedProperties) ? p.LocalizedProperties[0] : null;
        const title = String(lp?.ProductTitle || '').replace(/\\s+/g, ' ').trim().replace(/^《([^《》]+)》$/, '$1');
        if (!bigId || !title || seen.has(bigId)) continue;
        seen.add(bigId);
        const yr = extractClientYear(p.MarketProperties?.[0]?.OriginalReleaseDate);
        const creator = String(lp?.DeveloperName || lp?.PublisherName || '').trim() || undefined;
        out.push(mkLocalCand('xbox', bigId, title, {
          mediaType: 'game', ...(creator ? { creator } : {}), ...(yr && yr <= maxYear ? { releaseYear: yr } : {}),
          ...pickCovers(lp.Images), canonicalUrl: 'https://www.xbox.com/games/store/_/' + bigId,
        }));
        if (out.length >= 8) return out;
      }
      const appsRaw = appsRes.status === 'fulfilled' ? (appsRes.value?.productsList || appsRes.value?.products || appsRes.value?.items || []) : [];
      for (const it of Array.isArray(appsRaw) ? appsRaw : []) {
        const bigId = /^[A-Z0-9]{12}$/i.test(String(it?.productId || it?.ProductId || '').trim()) ? String(it.productId || it.ProductId).trim().toUpperCase() : '';
        const title = String(it?.title || '').replace(/\\s+/g, ' ').trim().replace(/^《([^《》]+)》$/, '$1');
        if (!bigId || !title || seen.has(bigId)) continue;
        if (it.isApplication === true || it.isGame === false || (it.productFamilyName && String(it.productFamilyName).toLowerCase() !== 'games') || TP_LOCAL_XBOX_NON_GAME_SFX.test(title)) continue;
        if (Array.isArray(it.categories) && it.categories.some((c) => typeof c === 'string' && TP_LOCAL_XBOX_NON_GAME_CAT.test(c.trim()))) continue;
        seen.add(bigId);
        const yr = extractClientYear(it.releaseDateUtc);
        const creator = String(it.developerName || it.publisherName || '').trim() || undefined;
        const c1 = normalizeClientHttps(it.posterArtUrl || it.boxArtUrl) || pickCovers(it.images).coverUrl;
        out.push(mkLocalCand('xbox', bigId, title, {
          mediaType: 'game', ...(creator ? { creator } : {}), ...(yr && yr <= maxYear ? { releaseYear: yr } : {}),
          ...(c1 ? { coverUrl: c1 } : {}), canonicalUrl: 'https://www.xbox.com/games/store/_/' + bigId,
        }));
        if (out.length >= 8) break;
      }
      return out;
    };

    const runLocalBridgeProvider = (providerId, query, media, locale, outerSignal) => {
      if (providerId === 'steam') return localBridgeSearchSteam(query, media, locale, outerSignal);
      if (providerId === 'xbox') return localBridgeSearchXbox(query, media, locale, outerSignal);
      if (providerId === 'gog') return localBridgeSearchGog(query, media, locale, outerSignal);
      if (providerId === 'openlibrary') return localBridgeSearchOpenLibrary(query, media, locale, outerSignal);
      if (providerId === 'musicbrainz') return localBridgeSearchMusicBrainz(query, media, locale, outerSignal);
      if (providerId === 'mal') return localBridgeSearchMal(query, media, locale, outerSignal);
      if (providerId === 'imdb') return localBridgeSearchImdb(query, media, locale, outerSignal);
      if (providerId === 'ranobedb') return localBridgeSearchRanobedb(query, media, locale, outerSignal);
      if (providerId === 'syosetsu') return localBridgeSearchSyosetsu(query, media, locale, outerSignal);
      return Promise.resolve([]);
    };
`;
}
