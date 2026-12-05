import { matchVerifiedSourceByUrl } from './verified-sources.js';

const SAFE_FLEXIBLE_EXTERNAL_ID_RE = /^[A-Za-z0-9._:/%-]{1,200}$/;

const FLEXIBLE_IDENTITY_NAMESPACES: ReadonlySet<string> = new Set([
  'kadokawa', 'dengekibunko', 'mfbunkoj', 'gabunko', 'fantasiabunko',
  'sneakerbunko', 'gagagabunko', 'overlap', 'dashx', 'hameln', 'alphapolis',
  'novelupdates', 'storygraph', 'worldcat', 'bnf', 'bibliotek_dk', 'bookwyrm',
  'fanza', 'itch', 'epic', 'howlongtobeat', 'taptap', 'mobygames', 'thetvdb',
  'metacritic', 'opencritic', 'netease', 'discogs', 'rym', 'bandcamp',
  'wikipedia', 'moegirl', 'amazon',
]);

const GENERIC_NON_TERMINAL_SEGMENTS: ReadonlySet<string> = new Set([
  'en', 'en-us', 'en-gb', 'ja', 'jp', 'zh', 'zh-cn', 'zh-tw', 'zh-hans', 'zh-hant',
  'ko', 'kr', 'fr', 'de', 'es', 'it', 'pt', 'ru',
  'product', 'products', 'game', 'games', 'book', 'books', 'novel', 'novels',
  'series', 'release', 'releases', 'master', 'album', 'track', 'artist', 'wiki',
  'p', 's', 'dp', 'gp', 'detail', 'details', 'index', 'spec', 'special',
  'materiale', 'title', 'titles', 'info', 'bookdetail', 'dereferrer', 'movies',
  'movie', 'tv', 'music', 'show', 'works', 'work', 'fiction', 'form', 'ark:',
]);

const FLEXIBLE_ID_QUERY_PARAMS: Record<string, readonly string[]> = {
  overlap: ['pid'],
  thetvdb: ['id'],
  worldcat: ['oclc'],
  moegirl: ['title'],
  fanza: ['cid'],
};

function singleQueryParam(params: URLSearchParams, name: string, pattern: RegExp): string | null {
  const values = params.getAll(name);
  if (values.length !== 1) return null;
  const val = values[0];
  return pattern.test(val) ? val : null;
}

function safeDecodeSegment(value: string): string {
  if (!value.includes('%')) return value;
  try {
    return decodeURIComponent(value);
  } catch (error) {
    void error;
    return value;
  }
}

function isSafeFlexibleExternalId(externalId: string): boolean {
  if (!SAFE_FLEXIBLE_EXTERNAL_ID_RE.test(externalId)) return false;
  if (externalId === '.' || externalId === '..') return false;
  if (externalId.startsWith('/') || externalId.endsWith('/') || externalId.includes('//')) return false;
  if (externalId.split('/').some(seg => seg === '.' || seg === '..')) return false;
  const decoded = safeDecodeSegment(externalId);
  return !/[\s\u0000-\u001f\u007f]/.test(decoded);
}

function addTokenVariants(target: Set<string>, rawToken: string): void {
  if (!rawToken) return;
  target.add(rawToken);
  const decoded = safeDecodeSegment(rawToken);
  if (decoded && !/[\s\u0000-\u001f\u007f]/.test(decoded)) target.add(decoded);
}

function collectGenericSegmentCandidates(segments: readonly string[]): Set<string> {
  const out = new Set<string>();
  const len = segments.length;
  for (let i = 0; i < len; i++) {
    const rawSeg = segments[i];
    if (!rawSeg || rawSeg === '-' || rawSeg === '=' || /^ref=/i.test(rawSeg)) continue;
    for (let j = i + 1; j <= len; j++) {
      const slice = segments.slice(i, j);
      if (slice.some(s => !s || s === '-' || s === '=' || /^ref=/i.test(s))) continue;
      if (slice.length === 1 && j < len && GENERIC_NON_TERMINAL_SEGMENTS.has(slice[0].toLowerCase())) continue;
      const joinedRaw = slice.join('/');
      addTokenVariants(out, joinedRaw);
      const last = slice[slice.length - 1];
      const strippedLast = last.replace(/\.(?:html?|aspx?|php)$/i, '');
      if (strippedLast && strippedLast !== last) {
        addTokenVariants(out, [...slice.slice(0, -1), strippedLast].join('/'));
      }
    }
  }
  return out;
}

function matchesFlexibleCatalogIdentity(namespace: string, externalId: string, url: URL): boolean {
  if (!isSafeFlexibleExternalId(externalId)) return false;
  const decodedExt = safeDecodeSegment(externalId);
  const matchesAny = (tokens: Set<string>) => tokens.has(externalId) || tokens.has(decodedExt);

  const path = url.pathname;
  const segments = path.split('/').filter(Boolean);
  const host = url.hostname.toLowerCase();

  switch (namespace) {
    case 'howlongtobeat':
      return /^\/game\/(\d+)(?:\/|$)/.exec(path)?.[1] === externalId;
    case 'taptap':
      return /^\/app\/(\d+)(?:\/|$)/.exec(path)?.[1] === externalId;
    case 'amazon': {
      const m = /(?:^|\/)(?:dp|gp\/product)\/([A-Za-z0-9]{6,32})(?:\/|$)/i.exec(path);
      return Boolean(m && m[1].toUpperCase() === externalId.toUpperCase());
    }
    case 'fanza': {
      const tokens = new Set<string>();
      for (const seg of segments) {
        const m = /^cid=([A-Za-z0-9_-]+)$/i.exec(seg);
        if (m) { tokens.add(m[1]); tokens.add(seg); }
      }
      const qCid = singleQueryParam(url.searchParams, 'cid', /^[A-Za-z0-9_-]+$/);
      if (qCid) { tokens.add(qCid); tokens.add(`cid=${qCid}`); }
      return matchesAny(tokens);
    }
    case 'netease': {
      const tokens = new Set<string>();
      const checkParams = (p: string, params: URLSearchParams) => {
        const id = singleQueryParam(params, 'id', /^\d+$/);
        if (!id) return;
        tokens.add(id);
        const type = p.replace(/^\/+|\/+$/g, '').split('/')[0];
        if (type && /^(?:album|song|dj|playlist|program)$/i.test(type)) {
          tokens.add(`${type.toLowerCase()}/${id}`);
        }
      };
      checkParams(path, url.searchParams);
      if (url.hash.startsWith('#/')) {
        try {
          const hashUrl = new URL(`https://hash.invalid${url.hash.slice(1)}`);
          checkParams(hashUrl.pathname, hashUrl.searchParams);
        } catch (error) {
          void error;
        }
      }
      return matchesAny(tokens);
    }
    case 'discogs': {
      const m = /^\/(?:[a-z]{2}\/)?(master|release)\/(\d+)(?:-([^/]+))?(?:\/|$)/i.exec(path);
      if (!m) return false;
      const kind = m[1].toLowerCase();
      const tokens = new Set<string>([m[2], `${kind}/${m[2]}`]);
      if (m[3]) { tokens.add(`${m[2]}-${m[3]}`); tokens.add(`${kind}/${m[2]}-${m[3]}`); }
      return matchesAny(tokens);
    }
    case 'opencritic': {
      const m = /^\/game\/(\d+)(?:\/([a-z0-9_-]+))?(?:\/|$)/i.exec(path);
      if (!m) return false;
      const tokens = new Set<string>([m[1], `game/${m[1]}`]);
      if (m[2]) { tokens.add(`${m[1]}/${m[2]}`); tokens.add(`game/${m[1]}/${m[2]}`); }
      return matchesAny(tokens);
    }
    case 'rym': {
      const m = /^\/release\/([A-Za-z0-9_-]+(?:\/[A-Za-z0-9_./%-]*[A-Za-z0-9_%-])?)\/?$/.exec(path);
      if (!m) return false;
      const tokens = new Set<string>();
      addTokenVariants(tokens, m[1]);
      addTokenVariants(tokens, `release/${m[1]}`);
      return matchesAny(tokens);
    }
    case 'itch': {
      if (segments.length === 0) return false;
      const tokens = collectGenericSegmentCandidates(segments);
      if (host.endsWith('.itch.io')) {
        const sub = host.slice(0, -'.itch.io'.length);
        if (sub && segments[0]) {
          addTokenVariants(tokens, `${sub}/${segments[0]}`);
          addTokenVariants(tokens, `${host}/${segments[0]}`);
        }
      }
      return matchesAny(tokens);
    }
    case 'bandcamp': {
      const m = /^\/(album|track)\/([^/]+)(?:\/|$)/.exec(path);
      if (!m) return false;
      const tokens = new Set<string>();
      addTokenVariants(tokens, m[2]);
      addTokenVariants(tokens, `${m[1]}/${m[2]}`);
      if (host.endsWith('.bandcamp.com')) {
        const sub = host.slice(0, -'.bandcamp.com'.length);
        if (sub) {
          addTokenVariants(tokens, `${sub}/${m[1]}/${m[2]}`);
          addTokenVariants(tokens, `${host}/${m[1]}/${m[2]}`);
        }
      }
      return matchesAny(tokens);
    }
    case 'wikipedia': {
      const m = /^\/wiki\/(.+?)\/?$/.exec(path);
      if (!m) return false;
      const tokens = new Set<string>();
      const sub = host.split('.')[0];
      addTokenVariants(tokens, m[1]);
      if (sub && sub !== 'wikipedia') {
        addTokenVariants(tokens, `${sub}:${m[1]}`);
        addTokenVariants(tokens, `${sub}:${safeDecodeSegment(m[1])}`);
      }
      return matchesAny(tokens);
    }
    default: {
      const tokens = collectGenericSegmentCandidates(segments);
      const allowedParams = FLEXIBLE_ID_QUERY_PARAMS[namespace];
      if (allowedParams) {
        for (const paramName of allowedParams) {
          const val = singleQueryParam(url.searchParams, paramName, /^[A-Za-z0-9._:/%-]{1,200}$/);
          if (val) addTokenVariants(tokens, val);
        }
      }
      if (namespace === 'moegirl') {
        const sub = host.split('.')[0];
        if (sub && sub !== 'moegirl') {
          for (const existing of [...tokens]) {
            tokens.add(`${sub}:${existing}`);
          }
        }
      }
      return matchesAny(tokens);
    }
  }
}

/** A verified hostname is not evidence that a URL names the submitted catalog entry. */
export function matchesCatalogSourceIdentity(namespace: string, externalId: string, rawUrl: string): boolean {
  if (!externalId || externalId.length > 200 || rawUrl.length > 2048) return false;
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch (error) {
    void error;
    return false;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      matchVerifiedSourceByUrl(url.href)?.namespace !== namespace) return false;
  const path = url.pathname;
  let key: string | null | undefined;
  switch (namespace) {
    case 'steam': key = /^\/app\/(\d+)(?:\/[^/]*)?\/?$/.exec(path)?.[1]; break;
    case 'bangumi': key = /^\/subject\/(\d+)\/?$/.exec(path)?.[1]; break;
    case 'vndb': key = /^\/(v\d+)\/?$/.exec(path)?.[1]; break;
    case 'applemusic': {
      const songMatch = /^\/(?:[a-z]{2}\/)?song\/(?:[^/]+\/)?(\d+)\/?$/i.exec(path);
      if (songMatch) {
        key = `song/${songMatch[1]}`;
        break;
      }
      const albumMatch = /^\/(?:[a-z]{2}\/)?album\/(?:[^/]+\/)?(\d+)\/?$/i.exec(path);
      if (!albumMatch) {
        key = null;
        break;
      }
      if (url.searchParams.has('i')) {
        const trackId = singleQueryParam(url.searchParams, 'i', /^\d+$/);
        key = trackId ? `song/${trackId}` : null;
      } else {
        key = albumMatch[1];
      }
      break;
    }
    case 'googlebooks':
      key = /^\/books\/?$/.test(path) && url.searchParams.getAll('id').length === 1
        ? url.searchParams.get('id') : null;
      break;
    case 'tmdb': key = /^\/((?:movie|tv)\/\d+)\/?$/.exec(path)?.[1]; break;
    case 'imdb': key = /^\/title\/(tt\d+)\/?$/.exec(path)?.[1]; break;
    case 'igdb': key = /^\/games\/([a-z0-9-]+)\/?$/.exec(path)?.[1]; break;
    case 'ranobedb': key = /^\/(?:series|book)\/(\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'syosetsu': key = /^\/(n[a-z0-9]+)\/?$/i.exec(path)?.[1]?.toLowerCase(); break;
    case 'openlibrary': key = /^\/(?:works|books)\/(OL\d+[WM])\/?$/.exec(path)?.[1]; break;
    case 'mangaupdates': key = /^\/series\/([a-z0-9]+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'anilist': key = /^\/((?:anime|manga)\/\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'mal': key = /^\/((?:anime|manga)\/\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'gog': key = /^\/(?:[a-z]{2}\/)?game\/([a-z0-9_-]+)\/?$/.exec(path)?.[1]; break;
    case 'applepodcasts': key = /^\/(?:[a-z]{2}\/)?podcast\/(?:[^/]+\/)?id(\d+)\/?$/i.exec(path)?.[1]; break;
    case 'musicbrainz': {
      const recMatch = /^\/recording\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i.exec(path);
      if (recMatch) {
        key = `recording/${recMatch[1].toLowerCase()}`;
        break;
      }
      const rgMatch = /^\/(?:release-group|release)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i.exec(path);
      key = rgMatch ? rgMatch[1].toLowerCase() : null;
      break;
    }
    case 'erogamescape': key = singleQueryParam(url.searchParams, 'game', /^\d+$/); break;
    case '2dfan': key = /^\/subjects\/(\d+)\/?$/.exec(path)?.[1]; break;
    case 'dlsite': key = /\/product_id\/([A-Z]{2}\d+)\.html(?:\/|$)/.exec(path)?.[1]; break;
    case 'getchu': key = singleQueryParam(url.searchParams, 'id', /^\d+$/); break;
    case 'qidian': key = /^\/(?:info|book)\/(\d+)(?:\/|\.html|$)/.exec(path)?.[1]; break;
    case 'fanqie': key = /^\/page\/(\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'weread': key = /^\/web\/bookDetail\/([a-zA-Z0-9_-]+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'jjwxc': key = singleQueryParam(url.searchParams, 'novelid', /^\d+$/); break;
    case 'ciweimao': key = /^\/book\/(\d+)(?:\/|\.html|$)/.exec(path)?.[1]; break;
    case 'sfacg': key = /^\/Novel\/(\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'wenku8': key = /^\/book\/(\d+)\.html?$/.exec(path)?.[1]; break;
    case 'gongzicp': key = /^\/novel-(\d+)\.html\/?$/.exec(path)?.[1]; break;
    case 'books_tw': key = /^\/products\/([A-Za-z0-9]+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'readmoo': key = /^\/book\/(\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'ypshuo': key = /^\/(?:book|novel)\/(\d+)(?:\/|\.html|$)/i.exec(path)?.[1]; break;
    case 'douban': key = /^\/(?:(?:book|movie|music)\/)?(?:subject|game)\/(\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'kakuyomu': key = /^\/works\/(\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'novelpia': key = /^\/novel\/(\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'munpia': key = /^\/(\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'kakaopage': key = /^\/content\/(\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'naverseries': key = singleQueryParam(url.searchParams, 'productNo', /^\d+$/); break;
    case 'ridibooks': key = /^\/books\/(\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'ao3': key = /^\/works\/(\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'bgg': key = /^\/boardgame\/(\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'spotify': key = /^\/(?:intl-[a-z-]+\/)?((?:album|track|show|episode)\/[A-Za-z0-9]+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'xiaoyuzhou': key = /^\/((?:podcast|episode)\/[a-f0-9]+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'wikidata': key = /^\/(?:wiki|entity)\/(Q\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'bilibili': {
      const m = /^\/bangumi\/(?:media\/(md\d+)|play\/((?:ss|ep)\d+))(?:\/|$)/.exec(path);
      key = m?.[1] ?? m?.[2];
      break;
    }
    case 'letterboxd': key = /^\/film\/([a-z0-9-]+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'goodreads': key = /^\/book\/show\/(\d+)(?:[.\-/]|$)/.exec(path)?.[1]; break;
    case 'royalroad': key = /^\/fiction\/(\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'bookwalker': key = /^\/(de[a-z0-9-]+|series\/\d+|product\/\d+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'youtubemusic':
      key = path === '/watch'
        ? singleQueryParam(url.searchParams, 'v', /^[A-Za-z0-9_-]{1,120}$/)
        : path === '/playlist'
          ? singleQueryParam(url.searchParams, 'list', /^[A-Za-z0-9_-]{1,120}$/)
          : null;
      break;
    case 'ndl': key = /^\/books\/([A-Za-z0-9_-]+)(?:\/|$)/.exec(path)?.[1]; break;
    case 'neodb':
      key = /^\/((?:book|movie|game|album|podcast|tv\/season|tv|performance\/production|performance)\/[A-Za-z0-9_-]{8,64})\/?$/.exec(path)?.[1];
      break;
    case 'xbox': {
      const m = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?games\/store\/(?:[^/]+\/)?([A-Za-z0-9]{12})\/?$/i.exec(path);
      return Boolean(m && /^[A-Za-z0-9]{12}$/.test(externalId) && m[1].toUpperCase() === externalId.toUpperCase());
    }
    default:
      if (FLEXIBLE_IDENTITY_NAMESPACES.has(namespace)) {
        return matchesFlexibleCatalogIdentity(namespace, externalId, url);
      }
      return false;
  }
  return key === externalId;
}
