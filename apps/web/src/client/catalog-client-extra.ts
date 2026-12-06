export function renderCatalogClientExtraProvidersScript(): string {
  return `    const clientSearchAnilist = async (query, media, locale, outerSignal) => {
      if (media !== 'all' && media !== 'film' && media !== 'book') return [];
      const typeVar = media === 'film' ? 'ANIME' : media === 'book' ? 'MANGA' : undefined;
      const gql = 'query ($q: String, $type: MediaType) { Page(perPage: 8) { media(search: $q, type: $type, sort: SEARCH_MATCH) { id type format isAdult title { native romaji english } startDate { year } coverImage { large medium } studios(isMain: true) { nodes { name } } } } }';
      const payload = await fetchProviderJsonDirect(
        'https://graphql.anilist.co',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ query: gql, variables: { q: query, ...(typeVar ? { type: typeVar } : {}) } }),
        },
        TP_CLIENT_DIRECT_TIMEOUT_MS,
        outerSignal,
      );
      const list = payload?.data?.Page?.media;
      if (!Array.isArray(list)) throw new Error('Invalid AniList payload');
      const loc = String(locale || 'zh-CN').toLowerCase();
      const out = [];
      for (const item of list) {
        const kind = item?.type === 'ANIME' ? 'anime' : item?.type === 'MANGA' ? 'manga' : '';
        const rawId = item?.id != null ? String(item.id).trim() : '';
        if (!kind || !rawId) continue;
        const mediaType = kind === 'anime' ? 'film' : 'book';
        if (media !== 'all' && media !== mediaType) continue;
        const native = String(item.title?.native || '').trim();
        const romaji = String(item.title?.romaji || '').trim();
        const english = String(item.title?.english || '').trim();
        const title = loc === 'ja' ? (native || romaji || english)
          : loc === 'en' ? (english || romaji || native)
            : (native || english || romaji);
        if (!title) continue;
        const altTitles = {};
        if (native) altTitles.ja = [native];
        if (english) altTitles.en = [english];
        if (romaji && romaji.toLowerCase() !== english.toLowerCase()) {
          if (!altTitles.en) altTitles.en = [];
          altTitles.en.push(romaji);
        }
        const coverUrl = normalizeClientHttps(item.coverImage?.large || item.coverImage?.medium || '');
        const fbCover = normalizeClientHttps(item.coverImage?.medium || '');
        const creator = Array.isArray(item.studios?.nodes)
          ? item.studios.nodes.map((n) => String(n?.name || '').trim()).filter(Boolean).slice(0, 3).join(', ') || undefined
          : undefined;
        const externalId = kind + '/' + rawId;
        out.push({
          namespace: 'anilist', externalId, title,
          ...(Object.keys(altTitles).length ? { altTitles } : {}),
          mediaType, subtype: kind === 'anime' ? 'anime' : (item.format === 'NOVEL' ? 'light_novel' : 'comic'),
          ...(creator ? { creator } : {}), releaseYear: extractClientYear(item.startDate?.year),
          ...(coverUrl ? { coverUrl } : {}), ...(fbCover && fbCover !== coverUrl ? { coverFallbackUrl: fbCover } : {}),
          canonicalUrl: 'https://anilist.co/' + externalId,
          isNsfw: item.isAdult === true, sourceName: 'AniList', badge: TP_CATALOG_SOURCE_META.anilist?.badge,
        });
        if (out.length >= 8) break;
      }
      return out;
    };

    const normalizeAppleMusicUrl = (rawUrl, fallbackUrl, isSong, expectedId) => {
      if (typeof rawUrl === 'string' && rawUrl.trim()) {
        try {
          const parsed = new URL(rawUrl.trim());
          if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            parsed.protocol = 'https:';
            if (parsed.hostname.toLowerCase() === 'itunes.apple.com') parsed.hostname = 'music.apple.com';
            if (parsed.hostname.toLowerCase() === 'music.apple.com') {
              parsed.searchParams.delete('uo');
              if (isSong) {
                const isSongPath = /^\\/(?:[a-z]{2}\\/)?song\\/(?:[^/]+\\/)?(\\d+)\\/?$/i.exec(parsed.pathname)?.[1] === expectedId;
                const isAlbumPath = /^\\/(?:[a-z]{2}\\/)?album\\/(?:[^/]+\\/)?\\d+\\/?$/i.test(parsed.pathname);
                const hasTrackParam = parsed.searchParams.getAll('i').length === 1 && parsed.searchParams.get('i') === expectedId;
                if (isSongPath || (isAlbumPath && hasTrackParam)) return parsed.toString();
              } else {
                const isAlbumPath = /^\\/(?:[a-z]{2}\\/)?album\\/(?:[^/]+\\/)?(\\d+)\\/?$/i.exec(parsed.pathname)?.[1] === expectedId;
                if (isAlbumPath && !parsed.searchParams.has('i')) return parsed.toString();
              }
            }
          }
        } catch (error) { console.warn('[touched.page] Apple Music URL normalize skipped:', error); }
      }
      return fallbackUrl;
    };

    const distinctItunesAlbumTitle = (trackTitle, rawAlbum) => {
      const album = String(rawAlbum || '').trim();
      if (!album) return undefined;
      const normTrack = String(trackTitle || '').trim().toLowerCase();
      const normAlbum = album.replace(/\\s*-\\s*(?:Single|EP)$/i, '').trim().toLowerCase();
      return normAlbum && normAlbum !== normTrack ? album : undefined;
    };

    const clientSearchItunes = async (query, media, _locale, outerSignal) => {
      if (media !== 'all' && media !== 'audio') return [];
      const encodedTerm = encodeURIComponent(query);
      const fetchEntity = async (entity) => {
        const payload = await fetchProviderJsonDirect(
          'https://itunes.apple.com/search?term=' + encodedTerm + '&media=music&entity=' + entity + '&limit=8',
          { method: 'GET', headers: { accept: 'application/json' } },
          TP_CLIENT_DIRECT_TIMEOUT_MS,
          outerSignal,
        );
        if (!payload || !Array.isArray(payload.results)) throw new Error('Invalid iTunes payload');
        return payload.results;
      };
      const [songRes, albumRes] = await Promise.allSettled([fetchEntity('song'), fetchEntity('album')]);
      if (songRes.status === 'rejected' && albumRes.status === 'rejected') throw songRes.reason;
      const mapArt = (item) => {
        const rawArt = String(item.artworkUrl100 || item.artworkUrl60 || '').trim();
        const coverUrl = normalizeClientHttps(rawArt.replace(/\\d+x\\d+bb\\.(jpg|png|webp)$/i, '600x600bb.jpg'));
        const fbArt = normalizeClientHttps(rawArt);
        return { coverUrl, coverFallbackUrl: fbArt && fbArt !== coverUrl ? fbArt : undefined };
      };
      const songs = [];
      for (const item of songRes.status === 'fulfilled' ? songRes.value : []) {
        if (!item || item.trackId == null) continue;
        if (item.wrapperType && item.wrapperType !== 'track') continue;
        if (item.kind && item.kind !== 'song') continue;
        const trackId = String(item.trackId).trim();
        const title = String(item.trackName || '').trim();
        if (!/^\\d+$/.test(trackId) || !title) continue;
        const { coverUrl, coverFallbackUrl } = mapArt(item);
        const canonicalUrl = normalizeAppleMusicUrl(item.trackViewUrl, 'https://music.apple.com/song/' + encodeURIComponent(trackId), true, trackId);
        const creator = String(item.artistName || '').trim() || undefined;
        const albumTitle = distinctItunesAlbumTitle(title, item.collectionName);
        songs.push({
          namespace: 'applemusic', externalId: 'song/' + trackId, title, mediaType: 'audio', subtype: 'single',
          ...(creator ? { creator } : {}), ...(albumTitle ? { albumTitle } : {}), releaseYear: extractClientYear(item.releaseDate),
          ...(coverUrl ? { coverUrl } : {}), ...(coverFallbackUrl ? { coverFallbackUrl } : {}),
          canonicalUrl, isNsfw: false, sourceName: 'Apple Music', badge: TP_CATALOG_SOURCE_META.applemusic.badge,
        });
        if (songs.length >= 8) break;
      }
      const albums = [];
      for (const item of albumRes.status === 'fulfilled' ? albumRes.value : []) {
        if (!item || item.collectionId == null) continue;
        if (item.wrapperType && item.wrapperType !== 'collection') continue;
        const externalId = String(item.collectionId).trim();
        const title = String(item.collectionName || '').trim();
        if (!/^\\d+$/.test(externalId) || !title) continue;
        const { coverUrl, coverFallbackUrl } = mapArt(item);
        const canonicalUrl = normalizeAppleMusicUrl(item.collectionViewUrl, 'https://music.apple.com/album/' + encodeURIComponent(externalId), false, externalId);
        const creator = String(item.artistName || '').trim() || undefined;
        albums.push({
          namespace: 'applemusic', externalId, title, mediaType: 'audio', subtype: 'album',
          ...(creator ? { creator } : {}), releaseYear: extractClientYear(item.releaseDate),
          ...(coverUrl ? { coverUrl } : {}), ...(coverFallbackUrl ? { coverFallbackUrl } : {}),
          canonicalUrl, isNsfw: false, sourceName: 'Apple Music', badge: TP_CATALOG_SOURCE_META.applemusic.badge,
        });
        if (albums.length >= 8) break;
      }
      const out = [], seen = new Set(), maxLen = Math.max(songs.length, albums.length);
      for (let i = 0; i < maxLen; i += 1) {
        if (songs[i] && !seen.has(songs[i].externalId)) { seen.add(songs[i].externalId); out.push(songs[i]); }
        if (albums[i] && !seen.has(albums[i].externalId)) { seen.add(albums[i].externalId); out.push(albums[i]); }
      }
      return out;
    };

    const clientSearchApplePodcasts = async (query, media, _locale, outerSignal) => {
      if (media !== 'all' && media !== 'audio') return [];
      const payload = await fetchProviderJsonDirect(
        'https://itunes.apple.com/search?term=' + encodeURIComponent(query) + '&media=podcast&entity=podcast&limit=8',
        { method: 'GET', headers: { accept: 'application/json' } },
        TP_CLIENT_DIRECT_TIMEOUT_MS,
        outerSignal,
      );
      if (!payload || !Array.isArray(payload.results)) throw new Error('Invalid Apple Podcasts payload');
      const out = [];
      for (const item of payload.results) {
        if (!item || item.collectionId == null) continue;
        const isPodcast = item.kind === 'podcast' || Boolean(item.feedUrl) || String(item.collectionViewUrl || '').includes('podcasts.apple.com');
        if (!isPodcast) continue;
        const externalId = String(item.collectionId).trim();
        const title = String(item.collectionName || '').trim();
        if (!externalId || !title) continue;
        const coverUrl = normalizeClientHttps(item.artworkUrl600 || item.artworkUrl100 || '');
        const fbArt = normalizeClientHttps(item.artworkUrl100 || '');
        const creator = String(item.artistName || '').trim() || undefined;
        out.push({
          namespace: 'applepodcasts', externalId, title, mediaType: 'audio', subtype: 'podcast',
          ...(creator ? { creator } : {}), releaseYear: extractClientYear(item.releaseDate),
          ...(coverUrl ? { coverUrl } : {}), ...(fbArt && fbArt !== coverUrl ? { coverFallbackUrl: fbArt } : {}),
          canonicalUrl: 'https://podcasts.apple.com/podcast/id' + encodeURIComponent(externalId),
          isNsfw: item.collectionExplicitness === 'explicit',
          sourceName: 'Apple Podcasts', badge: TP_CATALOG_SOURCE_META.applepodcasts?.badge,
        });
        if (out.length >= 8) break;
      }
      return out;
    };

    const parseBangumiSubjectIdFromUrl = (rawUrl) => {
      const m = /^https?:\\/\\/(?:bgm\\.tv|bangumi\\.tv|chii\\.in)\\/subject\\/(\\d+)(?:[/?#]|$)/i.exec(String(rawUrl || '').trim());
      return m ? m[1] : '';
    };

    const parseXboxBigIdFromUrl = (rawUrl) => {
      const s = String(rawUrl || '').trim();
      const m = /^https?:\\/\\/(?:www\\.)?xbox\\.com\\/(?:[a-z]{2}(?:-[a-z]{2})?\\/)?games\\/store\\/(?:[^/]+\\/)?([A-Za-z0-9]{12})(?:[/?#]|$)/i.exec(s)
        || /^https?:\\/\\/apps\\.microsoft\\.com\\/(?:store\\/)?detail\\/(?:[^/]+\\/)?([A-Za-z0-9]{12})(?:[/?#]|$)/i.exec(s)
        || /^https?:\\/\\/(?:www\\.)?microsoft\\.com\\/(?:[a-z]{2}(?:-[a-z]{2})?\\/)?p\\/[^/]+\\/([A-Za-z0-9]{12})(?:[/?#]|$)/i.exec(s);
      return m ? m[1].toUpperCase() : '';
    };

    const isDirectCorsExtractableUrl = (rawUrl) => {
      const s = String(rawUrl || '').trim();
      return Boolean(
        parseBangumiSubjectIdFromUrl(s) ||
        parseNeodbExternalIdFromUrl(s) ||
        parseXboxBigIdFromUrl(s) ||
        /^https?:\\/\\/(?:www\\.)?anilist\\.co\\/(anime|manga)\\/(\\d+)/i.test(s),
      );
    };

    const extractBangumiInfoboxCreatorClient = (infobox) => {
      if (!Array.isArray(infobox)) return '';
      const hit = infobox.find((e) => e && /^(?:作者|导演|监督|开发|原作)$/.test(String(e.key || '').trim()));
      if (!hit) return '';
      if (typeof hit.value === 'string') return hit.value.replace(/\\s+/g, ' ').trim().slice(0, 160);
      if (Array.isArray(hit.value)) {
        return hit.value.map((v) => String(v?.v || v?.value || '').trim()).filter(Boolean).slice(0, 3).join(', ').slice(0, 160);
      }
      return '';
    };

    const clientExtractDirectCorsUrl = async (rawUrl, locale, outerSignal, byok) => {
      if (parseNeodbExternalIdFromUrl(rawUrl)) {
        return clientExtractNeodbUrl(rawUrl, locale, outerSignal);
      }
      const xboxId = parseXboxBigIdFromUrl(rawUrl);
      if (xboxId) {
        const dcLang = locale === 'zh-TW' ? 'zh-TW,zh-CN,en-US' : locale === 'ja' ? 'ja-JP,en-US' : locale === 'ko' ? 'ko-KR,en-US' : String(locale || '').startsWith('zh') ? 'zh-CN,en-US' : 'en-US';
        const data = await fetchProviderJsonDirect(
          'https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=' + encodeURIComponent(xboxId) + '&market=US&languages=' + encodeURIComponent(dcLang),
          { method: 'GET', headers: { accept: 'application/json' } },
          4500,
          outerSignal,
        );
        const prod = Array.isArray(data?.Products) ? data.Products[0] : null;
        const lp = Array.isArray(prod?.LocalizedProperties) ? prod.LocalizedProperties[0] : null;
        const rawTitle = String(lp?.ProductTitle || '').trim().replace(/^《([^《》]+)》$/, '$1');
        if (!rawTitle) return null;
        const imgs = Array.isArray(lp?.Images) ? lp.Images : [];
        const pickImg = (p) => normalizeClientHttps(imgs.find((i) => i && i.ImagePurpose === p)?.Uri || '');
        const coverUrl = pickImg('Poster') || pickImg('BrandedKeyArt') || pickImg('BoxArt') || undefined;
        const creator = String(lp?.DeveloperName || lp?.PublisherName || '').trim() || undefined;
        const rawYear = extractClientYear(prod?.MarketProperties?.[0]?.OriginalReleaseDate);
        const releaseYear = rawYear && rawYear <= new Date().getUTCFullYear() + 5 ? rawYear : undefined;
        const canonicalUrl = 'https://www.xbox.com/games/store/_/' + xboxId;
        return {
          ok: true, status: 'ok',
          source: { namespace: 'xbox', externalId: xboxId, url: canonicalUrl, verified: true },
          candidate: {
            namespace: 'xbox', externalId: xboxId, canonicalUrl, title: rawTitle, primaryTitle: rawTitle,
            mediaType: 'game', category: 'game', ...(creator ? { creator, creatorText: creator } : {}),
            ...(releaseYear ? { releaseYear } : {}), ...(coverUrl ? { coverUrl } : {}),
            isNsfw: false, sourceName: 'Xbox', badge: TP_CATALOG_SOURCE_META.xbox?.badge,
          },
        };
      }
      const bgmId = parseBangumiSubjectIdFromUrl(rawUrl);
      if (bgmId) {
        const headers = { accept: 'application/json' };
        const cleanToken = String(byok?.bangumiToken || '').trim();
        if (cleanToken) headers.Authorization = 'Bearer ' + cleanToken;
        const item = await fetchProviderJsonDirect(
          'https://api.bgm.tv/v0/subjects/' + encodeURIComponent(bgmId),
          { method: 'GET', headers },
          4500,
          outerSignal,
        );
        if (!item || typeof item !== 'object') return null;
        const mapped = mapBangumiTypeClient(item.type);
        const rawName = String(item.name || '').trim();
        const rawCn = String(item.name_cn || '').trim();
        const isZh = String(locale || '').toLowerCase().startsWith('zh');
        const title = isZh ? (rawCn || rawName) : (rawName || rawCn);
        if (!mapped || !title) return null;
        const altTitles = {};
        if (rawCn) altTitles['zh-CN'] = [rawCn];
        if (rawName && rawName !== rawCn) altTitles.ja = [rawName];
        const coverUrl = normalizeClientHttps(item.images?.large || item.images?.common || item.images?.medium || item.image) || undefined;
        const rawFb = normalizeClientHttps(item.images?.common || item.images?.medium || item.images?.small);
        const coverFallbackUrl = rawFb && rawFb !== coverUrl ? rawFb : undefined;
        const creator = extractBangumiInfoboxCreatorClient(item.infobox) || undefined;
        const canonicalUrl = 'https://bgm.tv/subject/' + encodeURIComponent(bgmId);
        const category = mapped.mediaType === 'film' ? 'screen' : mapped.mediaType;
        return {
          ok: true,
          status: 'ok',
          source: { namespace: 'bangumi', externalId: bgmId, url: canonicalUrl, verified: true },
          candidate: {
            namespace: 'bangumi',
            externalId: bgmId,
            canonicalUrl,
            title,
            primaryTitle: title,
            ...(Object.keys(altTitles).length ? { altTitles, titlesI18n: altTitles } : {}),
            mediaType: mapped.mediaType,
            category,
            ...(mapped.subtype ? { subtype: mapped.subtype } : {}),
            ...(creator ? { creator, creatorText: creator } : {}),
            releaseYear: extractClientYear(item.date),
            ...(coverUrl ? { coverUrl } : {}),
            ...(coverFallbackUrl ? { coverFallbackUrl } : {}),
            isNsfw: Boolean(item.nsfw),
            sourceName: 'Bangumi',
            badge: TP_CATALOG_SOURCE_META.bangumi?.badge,
          },
        };
      }
      const m = /^https?:\\/\\/(?:www\\.)?anilist\\.co\\/(anime|manga)\\/(\\d+)/i.exec(String(rawUrl || '').trim());
      if (!m) return null;
      const kind = m[1].toLowerCase();
      const numId = Number(m[2]);
      const gql = 'query ($id: Int, $type: MediaType) { Media(id: $id, type: $type) { id type format isAdult title { native romaji english } startDate { year } coverImage { large medium } studios(isMain: true) { nodes { name } } } }';
      const payload = await fetchProviderJsonDirect(
        'https://graphql.anilist.co',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ query: gql, variables: { id: numId, type: kind.toUpperCase() } }),
        },
        4500,
        outerSignal,
      );
      const item = payload?.data?.Media;
      if (!item?.id) return null;
      const native = String(item.title?.native || '').trim();
      const romaji = String(item.title?.romaji || '').trim();
      const english = String(item.title?.english || '').trim();
      const loc = String(locale || 'zh-CN').toLowerCase();
      const title = loc === 'ja' ? (native || romaji || english)
        : loc === 'en' ? (english || romaji || native) : (native || english || romaji);
      if (!title) return null;
      const altTitles = {};
      if (native) altTitles.ja = [native];
      if (english) altTitles.en = [english];
      const externalId = kind + '/' + numId;
      return {
        ok: true,
        status: 'ok',
        source: { namespace: 'anilist', externalId, url: 'https://anilist.co/' + externalId, verified: true },
        candidate: {
          namespace: 'anilist', externalId, title,
          ...(Object.keys(altTitles).length ? { altTitles } : {}),
          mediaType: kind === 'anime' ? 'film' : 'book',
          subtype: kind === 'anime' ? 'anime' : (item.format === 'NOVEL' ? 'light_novel' : 'comic'),
          creator: Array.isArray(item.studios?.nodes) ? item.studios.nodes.map((n) => String(n?.name || '').trim()).filter(Boolean).slice(0, 3).join(', ') || undefined : undefined,
          releaseYear: extractClientYear(item.startDate?.year),
          coverUrl: normalizeClientHttps(item.coverImage?.large || item.coverImage?.medium || '') || undefined,
          canonicalUrl: 'https://anilist.co/' + externalId,
          isNsfw: item.isAdult === true,
        },
      };
    };
`;
}
