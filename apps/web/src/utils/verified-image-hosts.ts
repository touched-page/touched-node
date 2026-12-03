export const VERIFIED_IMAGE_HOSTS: readonly string[] = Object.freeze([
  // Steam
  '*.steamstatic.com',
  'steamcdn-a.akamaihd.net',
  // Bangumi
  'lain.bgm.tv',
  'bgm.tv',
  '*.bgm.tv',
  '*.chii.in',
  // TMDB
  'image.tmdb.org',
  // VNDB
  't.vndb.org',
  '*.vndb.org',
  // Apple Music / iTunes
  '*.mzstatic.com',
  // Google Books
  'books.google.com',
  '*.googleusercontent.com',
  '*.gstatic.com',
  // Amazon / IMDb / Goodreads
  'm.media-amazon.com',
  '*.media-amazon.com',
  '*.ssl-images-amazon.com',
  '*.gr-assets.com',
  // Douban
  '*.doubanio.com',
  // Bilibili
  '*.hdslb.com',
  // IGDB / Twitch
  'images.igdb.com',
  // MAL / AniList
  'cdn.myanimelist.net',
  's4.anilist.co',
  // Letterboxd
  'a.ltrbxd.com',
  '*.ltrbxd.com',
  // Spotify / MusicBrainz / Cover Art Archive / RYM
  'i.scdn.co',
  'coverartarchive.org',
  '*.archive.org',
  'e.snmc.io',
  // Qidian / WeRead / TapTap
  '*.qpic.cn',
  '*.qidian.com',
  '*.taptap.com',
  '*.tapimg.com',
  // Adult verified catalog CDNs (still never proxied when NSFW)
  '*.dlsite.jp',
  '*.dlsite.com',
  'img.dlsite.jp',
  'pics.dmm.co.jp',
  '*.dmm.co.jp',
  '*.getchu.com',
]);

function isIpOrLocalHostname(host: string): boolean {
  if (!host || host === 'localhost' || host.endsWith('.localhost')) return true;
  if (host.startsWith('[') || host.includes(':')) return true;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) return true;
  if (/^(?:\d+|0x[0-9a-f]+)$/i.test(host)) return true;
  return false;
}

function hostMatchesPattern(host: string, pattern: string): boolean {
  const normalized = pattern.toLowerCase();
  if (normalized.startsWith('*.')) {
    const suffix = normalized.slice(1);
    return host.endsWith(suffix) && host.length > suffix.length;
  }
  return host === normalized;
}

export function isVerifiedImageHostUrl(rawUrl?: string | null): boolean {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return false;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch (error) {
    console.warn('[touched.page] Invalid image host URL:', error);
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  if (parsed.username || parsed.password) return false;
  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (!host || !host.includes('.') || isIpOrLocalHostname(host)) return false;
  return VERIFIED_IMAGE_HOSTS.some(pattern => hostMatchesPattern(host, pattern));
}

export function sanitizeGlobalCoverUrl(rawUrl?: string | null): string | undefined {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return undefined;
  return isVerifiedImageHostUrl(trimmed) ? trimmed : undefined;
}

export function isStrictPublicCustomCoverAllowlistEnabled(
  env?: Record<string, string | undefined>,
): boolean {
  const source = env ?? (typeof process !== 'undefined' ? process.env : undefined);
  return source?.STRICT_PUBLIC_CUSTOM_COVER_ALLOWLIST === 'true';
}
