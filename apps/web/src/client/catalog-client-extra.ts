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

    const clientExtractDirectCorsUrl = async (rawUrl, locale, outerSignal) => {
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
