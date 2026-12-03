import { matchVerifiedSourceByUrl } from './verified-sources.js';

/** A verified hostname is not evidence that a URL names the submitted catalog entry. */
export function matchesCatalogSourceIdentity(namespace: string, externalId: string, rawUrl: string): boolean {
  if (!externalId || externalId.length > 200 || rawUrl.length > 2048) return false;
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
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
    case 'applemusic': key = /^\/(?:[a-z]{2}\/)?album\/(?:[^/]+\/)?(\d+)\/?$/i.exec(path)?.[1]; break;
    case 'googlebooks':
      key = /^\/books\/?$/.test(path) && url.searchParams.getAll('id').length === 1
        ? url.searchParams.get('id') : null;
      break;
    case 'tmdb': key = /^\/((?:movie|tv)\/\d+)\/?$/.exec(path)?.[1]; break;
    case 'imdb': key = /^\/title\/(tt\d+)\/?$/.exec(path)?.[1]; break;
    case 'igdb': key = /^\/games\/([a-z0-9-]+)\/?$/.exec(path)?.[1]; break;
  }
  return key === externalId;
}
