import {
  DeclarativeRuleBadgeSchema,
  STARTER_RULE_PACK,
  type DeclarativeRuleBadge,
} from '../site-rules/index.js';
import { escapeHtml } from '@touched/widgets';
import {
  DEFAULT_UNVERIFIED_BADGE,
  renderClientSourceBadgeHelpers,
  renderSourceBadgeSvg,
} from './source-badge-icons.js';

export { DEFAULT_UNVERIFIED_BADGE, renderClientSourceBadgeHelpers, renderSourceBadgeSvg };

export interface VerifiedSourceDefinition {
  namespace: string;
  aliases?: readonly string[];
  displayName: string;
  hosts: readonly string[];
  badge: DeclarativeRuleBadge;
}

export interface SourceRefLike {
  namespace?: string | null;
  externalId?: string | null;
  canonicalUrl?: string | null;
  url?: string | null;
  rawUrl?: string | null;
  label?: string | null;
  createdByUserId?: string | null;
}

export interface ResolvedSourceBadge {
  badge: DeclarativeRuleBadge;
  verified: boolean;
  namespace: string;
  displayName: string;
}

const STARTER_EXTRA_HOSTS: Record<string, readonly string[]> = {
  qidian: ['qidian.com', 'www.qidian.com', 'm.qidian.com'],
  bilibili: ['m.bilibili.com'],
  weread: ['weread.qq.com'],
};

const STARTER_DISPLAY_NAMES: Record<string, string> = {
  letterboxd: 'Letterboxd',
  mal: 'MyAnimeList',
  goodreads: 'Goodreads',
  howlongtobeat: 'HowLongToBeat',
  taptap: 'TapTap',
  igdb: 'IGDB',
  qidian: 'Qidian',
  tmdb: 'TMDB',
  bilibili: 'Bilibili',
  weread: 'WeRead',
  rym: 'RateYourMusic',
  musicbrainz: 'MusicBrainz',
};

const STARTER_ALIASES: Record<string, readonly string[]> = {
  mal: ['myanimelist'],
  rym: ['rateyourmusic'],
};

const CURATED_VERIFIED_SOURCES: readonly VerifiedSourceDefinition[] = [
  {
    namespace: 'steam',
    displayName: 'Steam',
    hosts: ['store.steampowered.com', 'steamcommunity.com', 'steampowered.com'],
    badge: { label: 'ST', bg: '#132E53', fg: '#FFFFFF', icon: 'steam' },
  },
  {
    namespace: 'douban',
    aliases: ['douban_game', 'douban_book', 'douban_movie', 'douban_music'],
    displayName: 'Douban',
    hosts: ['douban.com', 'www.douban.com', 'book.douban.com', 'movie.douban.com', 'music.douban.com', 'm.douban.com'],
    badge: { label: 'DB', bg: '#00B51D', fg: '#FFFFFF', icon: 'douban' },
  },
  {
    namespace: 'bangumi',
    aliases: ['bgm'],
    displayName: 'Bangumi',
    hosts: ['bgm.tv', 'bangumi.tv', 'chii.in'],
    badge: { label: 'BG', bg: '#F09199', fg: '#FFFFFF', icon: 'bangumi' },
  },
  {
    namespace: 'vndb',
    displayName: 'VNDB',
    hosts: ['vndb.org', 'www.vndb.org'],
    badge: { label: 'VN', bg: '#142841', fg: '#FFFFFF', icon: 'vndb' },
  },
  {
    namespace: 'erogamescape',
    aliases: ['egs'],
    displayName: 'ErogameScape',
    hosts: ['erogamescape.dyndns.org', 'erogamescape.org'],
    badge: { label: 'ES', bg: '#D97706', fg: '#FFFFFF', icon: 'game' },
  },
  {
    namespace: 'dlsite',
    displayName: 'DLsite',
    hosts: ['dlsite.com', 'www.dlsite.com'],
    badge: { label: 'DL', bg: '#052A83', fg: '#FFFFFF', icon: 'dlsite' },
  },
  {
    namespace: 'fanza',
    aliases: ['dmm'],
    displayName: 'FANZA',
    hosts: ['dmm.co.jp', 'www.dmm.co.jp', 'dlsoft.dmm.co.jp', 'fanza.com', 'www.fanza.com'],
    badge: { label: 'FZ', bg: '#B91C1C', fg: '#FFFFFF', icon: 'fanza' },
  },
  {
    namespace: 'getchu',
    displayName: 'Getchu',
    hosts: ['getchu.com', 'www.getchu.com'],
    badge: { label: 'GC', bg: '#BE185D', fg: '#FFFFFF', icon: 'game' },
  },
  {
    namespace: 'imdb',
    displayName: 'IMDb',
    hosts: ['imdb.com', 'www.imdb.com', 'm.imdb.com'],
    badge: { label: 'IM', bg: '#F5C518', fg: '#111827', icon: 'film' },
  },
  {
    namespace: 'spotify',
    displayName: 'Spotify',
    hosts: ['open.spotify.com', 'spotify.com', 'www.spotify.com'],
    badge: { label: 'SP', bg: '#14833B', fg: '#FFFFFF', icon: 'spotify' },
  },
  {
    namespace: 'applemusic',
    aliases: ['apple_music', 'apple-music', 'itunes'],
    displayName: 'Apple Music',
    hosts: ['music.apple.com', 'itunes.apple.com'],
    badge: { label: 'AM', bg: '#D9264E', fg: '#FFFFFF', icon: 'music' },
  },
  {
    namespace: 'googlebooks',
    aliases: ['google_books', 'gbooks'],
    displayName: 'Google Books',
    hosts: [
      'books.google.com',
      'books.google.co.jp',
      'books.google.co.uk',
      'books.google.com.tw',
      'books.google.com.hk',
    ],
    badge: { label: 'GB', bg: '#1A73E8', fg: '#FFFFFF', icon: 'book' },
  },
  {
    namespace: 'netease',
    aliases: ['ncm'],
    displayName: 'NetEase Cloud Music',
    hosts: ['music.163.com'],
    badge: { label: 'NCM', bg: '#C20C0C', fg: '#FFFFFF', icon: 'netease' },
  },
  {
    namespace: 'discogs',
    displayName: 'Discogs',
    hosts: ['discogs.com', 'www.discogs.com'],
    badge: { label: 'DC', bg: '#222222', fg: '#FFFFFF', icon: 'music' },
  },
  {
    namespace: 'anilist',
    displayName: 'AniList',
    hosts: ['anilist.co', 'www.anilist.co'],
    badge: { label: 'AL', bg: '#1E293B', fg: '#3DB4F2', icon: 'film' },
  },
  {
    namespace: 'gog',
    displayName: 'GOG',
    hosts: ['gog.com', 'www.gog.com'],
    badge: { label: 'GOG', bg: '#5C2D91', fg: '#FFFFFF', icon: 'game' },
  },
  {
    namespace: 'itch',
    aliases: ['itchio', 'itch.io'],
    displayName: 'Itch.io',
    hosts: ['itch.io', '*.itch.io'],
    badge: { label: 'IT', bg: '#D93848', fg: '#FFFFFF', icon: 'game' },
  },
  {
    namespace: 'epic',
    aliases: ['epicgames'],
    displayName: 'Epic Games',
    hosts: ['store.epicgames.com', 'epicgames.com', 'www.epicgames.com'],
    badge: { label: 'EG', bg: '#18181B', fg: '#FFFFFF', icon: 'game' },
  },
  {
    namespace: 'metacritic',
    displayName: 'Metacritic',
    hosts: ['metacritic.com', 'www.metacritic.com'],
    badge: { label: 'MC', bg: '#1F2937', fg: '#FFCC34', icon: 'globe' },
  },
  {
    namespace: 'opencritic',
    displayName: 'OpenCritic',
    hosts: ['opencritic.com', 'www.opencritic.com'],
    badge: { label: 'OC', bg: '#C62828', fg: '#FFFFFF', icon: 'game' },
  },
  {
    namespace: 'bookwalker',
    displayName: 'BookWalker',
    hosts: ['bookwalker.jp', 'global.bookwalker.jp', 'bookwalker.com.tw', 'www.bookwalker.com.tw'],
    badge: { label: 'BW', bg: '#1B5E20', fg: '#FFFFFF', icon: 'book' },
  },
  {
    namespace: 'books_tw',
    aliases: ['books.com.tw'],
    displayName: 'Books.com.tw',
    hosts: ['books.com.tw', 'www.books.com.tw'],
    badge: { label: 'BK', bg: '#0E7C5B', fg: '#FFFFFF', icon: 'book' },
  },
  {
    namespace: 'amazon',
    displayName: 'Amazon',
    hosts: [
      'amazon.com', 'www.amazon.com',
      'amazon.co.jp', 'www.amazon.co.jp',
      'amazon.co.uk', 'www.amazon.co.uk',
      'amazon.de', 'www.amazon.de',
      'amazon.fr', 'www.amazon.fr',
      'amazon.ca', 'www.amazon.ca',
      'amazon.cn', 'www.amazon.cn',
    ],
    badge: { label: 'AZ', bg: '#232F3E', fg: '#FF9900', icon: 'book' },
  },
  {
    namespace: 'wikipedia',
    aliases: ['wiki'],
    displayName: 'Wikipedia',
    hosts: ['wikipedia.org', '*.wikipedia.org'],
    badge: { label: 'WK', bg: '#27272A', fg: '#FFFFFF', icon: 'globe' },
  },
  {
    namespace: 'moegirl',
    displayName: 'Moegirlpedia',
    hosts: ['moegirl.org.cn', 'zh.moegirl.org.cn', 'mzh.moegirl.org.cn', 'moegirl.org', 'zh.moegirl.org'],
    badge: { label: 'MG', bg: '#15803D', fg: '#FFFFFF', icon: 'globe' },
  },
];

function buildVerifiedRegistry(): readonly VerifiedSourceDefinition[] {
  const byNamespace = new Map<string, VerifiedSourceDefinition>();

  for (const entry of CURATED_VERIFIED_SOURCES) {
    byNamespace.set(entry.namespace, {
      ...entry,
      hosts: [...new Set(entry.hosts.map(h => h.toLowerCase()))],
    });
  }

  for (const rule of STARTER_RULE_PACK.rules) {
    const ns = rule.namespace.trim().toLowerCase();
    const extraHosts = STARTER_EXTRA_HOSTS[ns] ?? [];
    const ruleHosts = [...rule.hosts, ...extraHosts].map(h => h.toLowerCase());
    const existing = byNamespace.get(ns);
    if (existing) {
      byNamespace.set(ns, {
        ...existing,
        hosts: [...new Set([...existing.hosts, ...ruleHosts])],
        badge: rule.badge ?? existing.badge,
      });
    } else {
      const parsedBadge = DeclarativeRuleBadgeSchema.safeParse(rule.badge);
      byNamespace.set(ns, {
        namespace: ns,
        aliases: STARTER_ALIASES[ns],
        displayName: STARTER_DISPLAY_NAMES[ns] ?? rule.name,
        hosts: [...new Set(ruleHosts)],
        badge: parsedBadge.success ? parsedBadge.data : DEFAULT_UNVERIFIED_BADGE,
      });
    }
  }

  return Object.freeze([...byNamespace.values()]);
}

export const VERIFIED_SOURCE_REGISTRY: readonly VerifiedSourceDefinition[] = buildVerifiedRegistry();

const VERIFIED_BY_NAMESPACE = new Map<string, VerifiedSourceDefinition>();
for (const def of VERIFIED_SOURCE_REGISTRY) {
  VERIFIED_BY_NAMESPACE.set(def.namespace.toLowerCase(), def);
  for (const alias of def.aliases ?? []) {
    VERIFIED_BY_NAMESPACE.set(alias.toLowerCase(), def);
  }
}

function hostMatchesRule(hostname: string, pattern: string): boolean {
  if (pattern.startsWith('*.')) {
    const suffix = pattern.slice(1); // ".domain.tld"
    return hostname.endsWith(suffix) && hostname.length > suffix.length;
  }
  return hostname === pattern;
}

function parseSafeHttpHostname(rawUrl?: string | null): string | null {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
    return host || null;
  } catch (error) {
    void error;
    return null;
  }
}

export function matchVerifiedSourceByUrl(rawUrl?: string | null): VerifiedSourceDefinition | undefined {
  const host = parseSafeHttpHostname(rawUrl);
  if (!host) return undefined;
  return VERIFIED_SOURCE_REGISTRY.find(def => def.hosts.some(pattern => hostMatchesRule(host, pattern)));
}

export function isVerifiedSourceUrl(rawUrl?: string | null): boolean {
  return Boolean(matchVerifiedSourceByUrl(rawUrl));
}

export function isVerifiedSourceRef(ref?: SourceRefLike | null): boolean {
  if (!ref) return false;
  const candidateUrl = (ref.canonicalUrl ?? ref.url ?? ref.rawUrl ?? '').trim();
  if (candidateUrl) return isVerifiedSourceUrl(candidateUrl);
  const ns = (ref.namespace ?? '').trim().toLowerCase();
  return Boolean(ns && VERIFIED_BY_NAMESPACE.has(ns));
}

/**
 * Recognizes the synthetic internal `web` anchor automatically synthesized for manually
 * created works with no external URL (`https://touched.page/works/<slug>` or `/works/<slug>`).
 */
export function isInternalManualSourceRef(ref?: SourceRefLike | null): boolean {
  if (!ref) return false;
  if ((ref.namespace ?? '').trim().toLowerCase() !== 'web') return false;
  const candidateUrl = (ref.canonicalUrl ?? ref.url ?? ref.rawUrl ?? '').trim();
  return !candidateUrl || /^https:\/\/touched\.page\/works\//i.test(candidateUrl) || /^\/works\//i.test(candidateUrl);
}

/**
 * Public catalog search gate:
 * - Works with 0 external source_refs (manually created works) pass once they have public activity.
 * - Works with >= 1 external source_ref pass ONLY if at least one external ref is on a verified domain.
 */
export function passesPublicCatalogSourceGate(refs: readonly SourceRefLike[]): boolean {
  const externalRefs = refs.filter(ref => !isInternalManualSourceRef(ref));
  if (externalRefs.length === 0) return true;
  return externalRefs.some(ref => isVerifiedSourceRef(ref));
}

export function filterPublicSourceRefs<T extends SourceRefLike>(
  refs: readonly T[],
  options: { includeUnverified?: boolean } = {},
): T[] {
  if (options.includeUnverified) return [...refs];
  return refs.filter(ref => isVerifiedSourceRef(ref));
}

export function filterOwnerVisibleSourceRefs<T extends SourceRefLike>(
  refs: readonly T[],
  ownerUserId?: string | null,
): T[] {
  if (!ownerUserId) return filterPublicSourceRefs(refs);
  return refs.filter(
    ref => isVerifiedSourceRef(ref) || !ref.createdByUserId || ref.createdByUserId === ownerUserId,
  );
}

export function getVerifiedSourceDisplayName(namespace?: string | null, rawUrl?: string | null): string | undefined {
  const byUrl = matchVerifiedSourceByUrl(rawUrl);
  if (byUrl) return byUrl.displayName;
  const ns = (namespace ?? '').trim().toLowerCase();
  return ns ? VERIFIED_BY_NAMESPACE.get(ns)?.displayName : undefined;
}

export function resolveSourceBadge(
  ref?: SourceRefLike | null,
  customBadge?: unknown,
): ResolvedSourceBadge {
  const candidateUrl = (ref?.canonicalUrl ?? ref?.url ?? ref?.rawUrl ?? '').trim();
  const rawNs = (ref?.namespace ?? '').trim().toLowerCase();
  const matchedByUrl = candidateUrl ? matchVerifiedSourceByUrl(candidateUrl) : undefined;
  const matchedByNs = !candidateUrl && rawNs ? VERIFIED_BY_NAMESPACE.get(rawNs) : undefined;
  const matched = matchedByUrl ?? matchedByNs;

  if (matched) {
    return {
      badge: matched.badge,
      verified: true,
      namespace: matched.namespace,
      displayName: matched.displayName,
    };
  }

  const parsedCustom = customBadge !== undefined ? DeclarativeRuleBadgeSchema.safeParse(customBadge) : undefined;
  const fallbackHost = parseSafeHttpHostname(candidateUrl) ?? rawNs;
  return {
    badge: parsedCustom?.success ? parsedCustom.data : DEFAULT_UNVERIFIED_BADGE,
    verified: false,
    namespace: rawNs || fallbackHost || 'web',
    displayName: (ref?.label && ref.label !== rawNs ? ref.label : fallbackHost || rawNs || 'Web'),
  };
}

export function renderSourcePillHtml(
  sr: { namespace: string; externalId: string; canonicalUrl: string; label?: string },
  extraClass = '',
  options: { resolvedName?: string } = {},
): string {
  const ns = (sr.namespace || '').toLowerCase();
  const resolved = resolveSourceBadge(sr);
  const name = options.resolvedName || resolved.displayName || sr.label || sr.namespace;
  const icon = renderSourceBadgeSvg(resolved.badge);
  const fullRef = `${sr.namespace}:${sr.externalId}`;
  const tooltip = `${sr.label && sr.label !== sr.namespace ? sr.label : name} · ${sr.externalId}`;
  return `<a href="${escapeHtml(sr.canonicalUrl)}" target="_blank" rel="noopener noreferrer" class="pn-source-pill pn-source-icon-only${extraClass ? ' ' + extraClass : ''}" data-source-ns="${escapeHtml(ns)}" data-source-namespace="${escapeHtml(sr.namespace)}" data-source-verified="${resolved.verified ? 'true' : 'false'}" title="${escapeHtml(tooltip)}" aria-label="${escapeHtml(tooltip)}">${icon}<span class="sr-only">${escapeHtml(fullRef)}</span></a>`;
}
