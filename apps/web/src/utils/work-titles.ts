import {
  WORK_TITLE_ALIAS_MAX_CHARS,
  aliasLocaleFitness,
  cleanWorkAliasTitle,
  inspectTitleScript,
  normalizeAliasDedupKey,
  normalizeWorkTitleText,
  stripOuterBookQuotes,
} from './work-title-clean.js';

export {
  WORK_TITLE_ALIAS_MAX_CHARS,
  cleanWorkAliasTitle,
  normalizeAliasDedupKey,
  normalizeWorkTitleText,
  stripOuterBookQuotes,
};

export const WORK_TITLE_ALIASES_PER_LOCALE_CAP = 1;
export const WORK_SEARCH_ALIASES_KEY_INTERNAL = 'aliases' as const;
export const WORK_SEARCH_ALIASES_CAP_INTERNAL = 16;
export const WORK_ALIAS_LOCALE_OPTIONS = ['auto', 'zh-CN', 'zh-TW', 'en', 'ja', 'ko'] as const;

export const STRICT_JAPANESE_NAMESPACES: ReadonlySet<string> = new Set([
  'erogamescape',
  'dlsite',
  'amazon_jp',
  'getchu',
  'fanza',
  'syosetsu',
  'kakuyomu',
  'bookwalker',
  'kadokawa',
  'dengekibunko',
  'mfbunkoj',
  'gabunko',
  'fantasiabunko',
  'sneakerbunko',
  'gagagabunko',
  'overlap',
  'dashx',
  'ndl',
  'hameln',
  'alphapolis',
]);

export interface WorkTitleEntryInput {
  title: string;
  locale?: string;
  namespace?: string;
}

export interface WorkTitleLike {
  primaryTitle?: string | null;
  titlesI18n?: Record<string, string[]> | null;
}

export function normalizeTitleLocaleKey(locale?: string | null): string | undefined {
  const raw = (locale || '').trim().replace(/_/g, '-');
  if (!raw) return undefined;
  const lower = raw.toLowerCase();
  if (lower === 'zh-cn' || lower === 'zh-hans' || lower === 'zh-sg') return 'zh-CN';
  if (lower === 'zh-tw' || lower === 'zh-hant' || lower === 'zh-hk' || lower === 'zh-mo') return 'zh-TW';
  if (lower === 'zh') return 'zh';
  if (lower === 'ja' || lower.startsWith('ja-')) return 'ja';
  if (lower === 'ko' || lower.startsWith('ko-')) return 'ko';
  if (lower === 'en' || lower.startsWith('en-')) return 'en';
  return undefined;
}

const KNOWN_SOURCE_KEY_NAMESPACES: ReadonlySet<string> = new Set([
  'steam', 'douban', 'bangumi', 'bgm', 'vndb', 'erogamescape', 'egs',
  'goodreads', 'imdb', 'letterboxd', 'mal', 'myanimelist', 'howlongtobeat', 'hltb',
  'taptap', 'igdb', 'qidian', 'tmdb', 'bilibili', 'weread', 'rym', 'rateyourmusic', 'musicbrainz',
  'dlsite', 'fanza', 'dmm', 'getchu', 'amazon', 'amazon_jp', 'anilist', 'bookmeter',
  'filmarks', 'melonbooks', 'booth', 'itch', 'itchio', 'gog', 'epic', 'epicgames', 'psn', 'xbox', 'nintendo',
  'spotify', 'applemusic', 'apple_music', 'itunes', 'googlebooks', 'google_books', 'gbooks',
  'netease', 'ncm', 'discogs', 'metacritic', 'opencritic', 'wikipedia', 'wiki', 'moegirl',
  'fanqie', 'jjwxc', 'ciweimao', 'sfacg', 'wenku8', 'gongzicp', 'books_tw', 'readmoo', 'ypshuo',
  'ranobedb', 'syosetsu', 'narou', 'kakuyomu', 'bookwalker', 'kadokawa', 'dengekibunko',
  'mfbunkoj', 'gabunko', 'fantasiabunko', 'sneakerbunko', 'gagagabunko', 'overlap', 'dashx',
  'ndl', 'hameln', 'alphapolis',
  'novelpia', 'munpia', 'kakaopage', 'naverseries', 'ridibooks', 'novelupdates',
  'ao3', 'archiveofourown', 'mangaupdates', 'bakaupdates', 'openlibrary', 'storygraph',
  'worldcat', 'bnf', 'bibliotek_dk', 'bookwyrm', 'royalroad',
  '2dfan', 'bgg', 'boardgamegeek', 'mobygames',
  'thetvdb', 'tvdb', 'bandcamp', 'youtubemusic', 'ytmusic', 'xiaoyuzhou',
  'applepodcasts', 'apple_podcasts', 'podcasts', 'neodb',
  'web', 'url', 'http', 'https', 'urn', 'isbn', 'issn', 'doi', 'asin', 'qid', 'wikidata',
]);

const KNOWN_SOURCE_KEY_RE = /^([a-z0-9][a-z0-9_-]{1,23}):([a-z0-9._-]{1,120})$/i;
const GENERIC_SOURCE_KEY_RE = /^[a-z][a-z0-9_-]{1,23}:[a-z0-9._-]*\d[a-z0-9._-]*$/;

export function isRawSourceKeyLike(rawTitle?: string | null): boolean {
  const title = (rawTitle || '').trim();
  if (!title || /\s/.test(title)) return false;
  const match = KNOWN_SOURCE_KEY_RE.exec(title);
  if (!match) return false;
  if (KNOWN_SOURCE_KEY_NAMESPACES.has(match[1].toLowerCase())) return true;
  return GENERIC_SOURCE_KEY_RE.test(title);
}

export function isPlaceholderWorkTitle(
  rawTitle?: string | null,
  namespace?: string | null,
  externalId?: string | null,
): boolean {
  const title = (rawTitle || '').trim();
  if (!title) return true;
  if (/^https?:\/\//i.test(title)) return true;
  if (isRawSourceKeyLike(title)) return true;
  const ns = (namespace || '').trim();
  const ext = (externalId || '').trim();
  if (ns && ext && title.toLowerCase() === `${ns}:${ext}`.toLowerCase()) return true;
  if (/^[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S*$/i.test(title) && !/\s/.test(title)) return true;
  return false;
}

export function detectTitleLocale(
  title: string,
  sourceNamespace?: string,
  localeHint?: string,
): string {
  const cleaned = cleanWorkAliasTitle(title) || normalizeWorkTitleText(title);
  const s = inspectTitleScript(cleaned);
  if (s.hasKana) return 'ja';
  if (s.hasHangul) return 'ko';
  if (!s.hasHan) return 'en';

  if (s.hasSimplifiedOnlyHan && !s.hasJapaneseOnlyHan) return 'zh-CN';
  if (s.hasJapaneseOnlyHan && !s.hasSimplifiedOnlyHan) return 'ja';

  const hint = normalizeTitleLocaleKey(localeHint);
  if (hint === 'zh-TW') return 'zh-TW';
  if (hint === 'zh-CN' || hint === 'zh') return 'zh-CN';
  if (hint === 'ja') return 'ja';

  if (s.hasTraditionalOnlyHan) {
    const ns = (sourceNamespace || '').trim().toLowerCase();
    if (ns && STRICT_JAPANESE_NAMESPACES.has(ns)) return 'ja';
    return 'zh-TW';
  }
  return 'zh-CN';
}

export function resolveCanonicalAliasLocale(
  cleanedTitle: string,
  rawLocale?: string | null,
  sourceNamespace?: string,
  explicitFromUser = false,
): string {
  const s = inspectTitleScript(cleanedTitle);
  if (s.hasKana) return 'ja';
  if (s.hasHangul) return 'ko';
  if (!s.hasHan) return 'en';

  if (s.hasSimplifiedOnlyHan && !s.hasJapaneseOnlyHan) return 'zh-CN';
  if (s.hasJapaneseOnlyHan && !s.hasSimplifiedOnlyHan) return 'ja';

  const normalizedHint = normalizeTitleLocaleKey(rawLocale);
  const canonicalHint = normalizedHint === 'zh' ? 'zh-CN' : normalizedHint;

  if (canonicalHint === 'zh-TW' || canonicalHint === 'zh-CN') return canonicalHint;
  if (canonicalHint === 'ja') {
    if (explicitFromUser || s.hasTraditionalOnlyHan) return 'ja';
    return 'ja';
  }
  return detectTitleLocale(cleanedTitle, sourceNamespace, canonicalHint);
}

export function mergeTitlesI18n(
  existing: Record<string, string[]> | null | undefined,
  entries: ReadonlyArray<WorkTitleEntryInput>,
): Record<string, string[]> {
  type DedupEntry = { locale: string; title: string; fitness: number; order: number; isSearchAlias: boolean };
  const byDedupKey = new Map<string, DedupEntry>();
  let seq = 0;

  const consider = (rawValue: string, rawLocale?: string | null, namespace?: string) => {
    const rawTrimmed = normalizeWorkTitleText(rawValue);
    if (!rawTrimmed || isPlaceholderWorkTitle(rawTrimmed)) return;
    const cleaned = cleanWorkAliasTitle(rawTrimmed);
    if (!cleaned || isPlaceholderWorkTitle(cleaned)) return;
    const dedupKey = normalizeAliasDedupKey(cleaned);
    if (!dedupKey) return;

    const isSearchAlias = (rawLocale || '').trim().toLowerCase() === WORK_SEARCH_ALIASES_KEY_INTERNAL;
    if (isSearchAlias) {
      if (!byDedupKey.has(dedupKey)) {
        byDedupKey.set(dedupKey, {
          locale: WORK_SEARCH_ALIASES_KEY_INTERNAL,
          title: cleaned,
          fitness: 0,
          order: seq++,
          isSearchAlias: true,
        });
      }
      return;
    }

    const locale = resolveCanonicalAliasLocale(cleaned, rawLocale, namespace, false);
    const fitness = aliasLocaleFitness(cleaned, locale);
    const prev = byDedupKey.get(dedupKey);
    if (!prev) {
      byDedupKey.set(dedupKey, { locale, title: cleaned, fitness, order: seq++, isSearchAlias: false });
    } else if (prev.isSearchAlias || fitness > prev.fitness) {
      prev.locale = locale;
      prev.fitness = fitness;
      prev.isSearchAlias = false;
    }
  };

  if (existing && typeof existing === 'object') {
    for (const [rawLocale, values] of Object.entries(existing)) {
      if (!Array.isArray(values)) continue;
      const trimmedKey = rawLocale.trim();
      const isAliasBucket = trimmedKey.toLowerCase() === WORK_SEARCH_ALIASES_KEY_INTERNAL;
      const localeKey = isAliasBucket
        ? WORK_SEARCH_ALIASES_KEY_INTERNAL
        : (normalizeTitleLocaleKey(rawLocale) ?? trimmedKey);
      if (!localeKey) continue;
      for (const value of values) {
        if (typeof value === 'string') consider(value, localeKey);
      }
    }
  }

  for (const entry of entries) {
    if (!entry || typeof entry.title !== 'string') continue;
    consider(entry.title, entry.locale, entry.namespace);
  }

  const ordered = [...byDedupKey.values()].sort((a, b) => a.order - b.order);
  const result: Record<string, string[]> = {};
  const overflowAliases: string[] = [];
  const explicitAliases: string[] = [];

  for (const item of ordered) {
    if (item.isSearchAlias) {
      explicitAliases.push(item.title);
      continue;
    }
    if (!result[item.locale]) {
      result[item.locale] = [item.title];
    } else {
      overflowAliases.push(item.title);
    }
  }

  const combinedAliases = [...overflowAliases, ...explicitAliases].slice(0, WORK_SEARCH_ALIASES_CAP_INTERNAL);
  if (combinedAliases.length > 0) {
    result[WORK_SEARCH_ALIASES_KEY_INTERNAL] = combinedAliases;
  }
  return result;
}

export const mergeWorkTitlesI18n = mergeTitlesI18n;

export function sanitizeWorkTitlesI18n(
  existing: Record<string, string[]> | null | undefined,
): Record<string, string[]> {
  return mergeTitlesI18n(existing, []);
}

export function collectTitleEntriesFromSource(input: {
  title?: string | null;
  originalTitle?: string | null;
  localizedTitles?: Record<string, string[]> | null;
  namespace?: string | null;
  externalId?: string | null;
}): WorkTitleEntryInput[] {
  const entries: WorkTitleEntryInput[] = [];
  const ns = input.namespace?.trim() || undefined;
  const pushClean = (raw?: string | null, explicitLocale?: string) => {
    if (!raw || isPlaceholderWorkTitle(raw, ns, input.externalId)) return;
    const cleaned = cleanWorkAliasTitle(raw);
    if (!cleaned || isPlaceholderWorkTitle(cleaned, ns, input.externalId)) return;
    entries.push({ title: cleaned, ...(explicitLocale ? { locale: explicitLocale } : {}), namespace: ns });
  };

  pushClean(input.title);
  pushClean(input.originalTitle);
  if (input.localizedTitles && typeof input.localizedTitles === 'object') {
    for (const [rawLocale, values] of Object.entries(input.localizedTitles)) {
      if (!Array.isArray(values)) continue;
      if (rawLocale.trim().toLowerCase() === WORK_SEARCH_ALIASES_KEY_INTERNAL) {
        for (const value of values) {
          if (typeof value === 'string') pushClean(value, WORK_SEARCH_ALIASES_KEY_INTERNAL);
        }
        continue;
      }
      const explicitLocale = normalizeTitleLocaleKey(rawLocale);
      for (const value of values) {
        if (typeof value === 'string') pushClean(value, explicitLocale);
      }
    }
  }
  return entries;
}

export function getAllWorkTitleAliases(work?: WorkTitleLike | null): string[] {
  if (!work) return [];
  const aliases: string[] = [];
  const seen = new Set<string>();
  const push = (raw?: string | null) => {
    const cleaned = cleanWorkAliasTitle(raw);
    if (!cleaned || isPlaceholderWorkTitle(cleaned)) return;
    const key = normalizeAliasDedupKey(cleaned);
    if (!key || seen.has(key)) return;
    seen.add(key);
    aliases.push(cleaned);
  };
  push(work.primaryTitle);
  const sanitized = sanitizeWorkTitlesI18n(work.titlesI18n);
  for (const values of Object.values(sanitized)) {
    for (const value of values) push(value);
  }
  return aliases;
}

export function titlesI18nEqual(
  left: Record<string, string[]> | null | undefined,
  right: Record<string, string[]> | null | undefined,
): boolean {
  const a = left ?? {};
  const b = right ?? {};
  const keysA = Object.keys(a).sort();
  const keysB = Object.keys(b).sort();
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    if (keysA[i] !== keysB[i]) return false;
    const valsA = a[keysA[i]] ?? [];
    const valsB = b[keysB[i]] ?? [];
    if (valsA.length !== valsB.length) return false;
    for (let j = 0; j < valsA.length; j++) {
      if (valsA[j] !== valsB[j]) return false;
    }
  }
  return true;
}

export function compactSearchKey(raw?: string | null): string {
  return (raw || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, '');
}

export function matchesWorkSearchQuery(
  fields: ReadonlyArray<string | null | undefined>,
  rawQuery: string,
): boolean {
  const q = (rawQuery || '').trim().toLowerCase();
  if (!q) return true;
  const qCompact = compactSearchKey(q);
  return fields.some(field => {
    if (!field) return false;
    const text = String(field);
    if (text.toLowerCase().includes(q)) return true;
    return Boolean(qCompact && compactSearchKey(text).includes(qCompact));
  });
}

export {
  WORK_DISPLAY_TITLE_LOCALES,
  WORK_SEARCH_ALIASES_KEY,
  WORK_SEARCH_ALIASES_CAP,
  WORK_COMMUNITY_SEARCH_ALIAS_MAX_CHARS,
  isDisplayTitleLocale,
  getWorkDisplayTitles,
  getWorkSearchAliases,
  addWorkSearchAlias,
  removeWorkSearchAlias,
  setCanonicalDisplayTitle,
  removeWorkTitleAlias,
  formatAliasLocaleBadge,
  resolveWorkAliasLocale,
  addWorkTitleAlias,
  type WorkDisplayTitleLocale,
  type AddWorkSearchAliasResult,
  type AddWorkTitleAliasResult,
} from './work-title-aliases.js';
