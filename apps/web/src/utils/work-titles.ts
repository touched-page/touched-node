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

export const WORK_TITLE_ALIASES_PER_LOCALE_CAP = 8;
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

function resolveCanonicalAliasLocale(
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
  type DedupEntry = { locale: string; title: string; fitness: number; order: number };
  const byDedupKey = new Map<string, DedupEntry>();
  let seq = 0;

  const consider = (rawValue: string, rawLocale?: string | null, namespace?: string) => {
    const rawTrimmed = normalizeWorkTitleText(rawValue);
    if (!rawTrimmed || isPlaceholderWorkTitle(rawTrimmed)) return;
    const cleaned = cleanWorkAliasTitle(rawTrimmed);
    if (!cleaned || isPlaceholderWorkTitle(cleaned)) return;
    const dedupKey = normalizeAliasDedupKey(cleaned);
    if (!dedupKey) return;

    const locale = resolveCanonicalAliasLocale(cleaned, rawLocale, namespace, false);
    const fitness = aliasLocaleFitness(cleaned, locale);
    const prev = byDedupKey.get(dedupKey);
    if (!prev) {
      byDedupKey.set(dedupKey, { locale, title: cleaned, fitness, order: seq++ });
    } else if (fitness > prev.fitness) {
      prev.locale = locale;
      prev.fitness = fitness;
    }
  };

  if (existing && typeof existing === 'object') {
    for (const [rawLocale, values] of Object.entries(existing)) {
      const localeKey = normalizeTitleLocaleKey(rawLocale) ?? rawLocale.trim();
      if (!localeKey || !Array.isArray(values)) continue;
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
  for (const item of ordered) {
    const list = result[item.locale] ?? (result[item.locale] = []);
    if (list.length >= WORK_TITLE_ALIASES_PER_LOCALE_CAP) continue;
    list.push(item.title);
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

export function removeWorkTitleAlias(
  existing: Record<string, string[]> | null | undefined,
  locale: string,
  title: string,
): { next: Record<string, string[]>; removed: boolean } {
  const targetLocale = (normalizeTitleLocaleKey(locale) ?? locale.trim()).toLowerCase();
  const targetTitle = normalizeWorkTitleText(title).toLowerCase();
  const targetDedup = normalizeAliasDedupKey(title);
  const next: Record<string, string[]> = {};
  let removed = false;

  if (existing && typeof existing === 'object') {
    for (const [rawLocale, values] of Object.entries(existing)) {
      if (!Array.isArray(values)) continue;
      const keyNorm = (normalizeTitleLocaleKey(rawLocale) ?? rawLocale.trim()).toLowerCase();
      const filtered: string[] = [];
      for (const value of values) {
        if (typeof value !== 'string') continue;
        const cleaned = normalizeWorkTitleText(value);
        if (!cleaned) continue;
        const isExactLocaleMatch =
          keyNorm === targetLocale ||
          (targetLocale === 'zh-cn' && keyNorm === 'zh') ||
          (targetLocale === 'zh' && keyNorm === 'zh-cn');
        const matchesTitle =
          (targetTitle && cleaned.toLowerCase() === targetTitle) ||
          (targetDedup && normalizeAliasDedupKey(cleaned) === targetDedup);
        if (isExactLocaleMatch && matchesTitle) {
          removed = true;
          continue;
        }
        filtered.push(cleaned);
      }
      if (filtered.length > 0) next[rawLocale] = filtered;
    }

    // Also remove any cross-locale duplicate matching the sanitized target when deleting a sanitized chip
    if (removed && targetDedup) {
      for (const [rawLocale, values] of Object.entries(next)) {
        const kept = values.filter(v => normalizeAliasDedupKey(v) !== targetDedup);
        if (kept.length > 0) next[rawLocale] = kept;
        else delete next[rawLocale];
      }
    } else if (!removed && targetDedup) {
      for (const [rawLocale, values] of Object.entries(next)) {
        const kept = values.filter(v => {
          if (normalizeAliasDedupKey(v) === targetDedup) {
            removed = true;
            return false;
          }
          return true;
        });
        if (kept.length > 0) next[rawLocale] = kept;
        else delete next[rawLocale];
      }
    }
  }
  return { next, removed };
}

export function formatAliasLocaleBadge(localeKey: string): string {
  const normalized = normalizeTitleLocaleKey(localeKey);
  switch (normalized) {
    case 'zh-CN':
    case 'zh':
      return 'ZH';
    case 'zh-TW':
      return 'ZH-TW';
    case 'ja':
      return 'JA';
    case 'ko':
      return 'KO';
    case 'en':
      return 'EN';
    default:
      return localeKey.toUpperCase().slice(0, 6);
  }
}

export function resolveWorkAliasLocale(
  title: string,
  rawLocale?: string | null,
  sourceNamespace?: string,
): string {
  const cleaned = cleanWorkAliasTitle(title) || normalizeWorkTitleText(title);
  const trimmed = (rawLocale || '').trim();
  if (!trimmed || trimmed.toLowerCase() === 'auto') {
    return detectTitleLocale(cleaned, sourceNamespace);
  }
  const normalized = normalizeTitleLocaleKey(trimmed);
  if (!normalized) return detectTitleLocale(cleaned, sourceNamespace);
  return resolveCanonicalAliasLocale(cleaned, normalized, sourceNamespace, true);
}

export type AddWorkTitleAliasResult =
  | { ok: true; duplicate: boolean; locale: string; badge: string; title: string; next: Record<string, string[]> }
  | { ok: false; reason: 'empty' | 'too_long' | 'placeholder' | 'cap_exceeded' };

export function addWorkTitleAlias(
  existing: Record<string, string[]> | null | undefined,
  input: { title: string; locale?: string | null; primaryTitle?: string | null; sourceNamespace?: string | null },
): AddWorkTitleAliasResult {
  const rawTrimmed = (input.title || '').trim();
  if (!rawTrimmed) return { ok: false, reason: 'empty' };
  if (Array.from(rawTrimmed).length > WORK_TITLE_ALIAS_MAX_CHARS) {
    return { ok: false, reason: 'too_long' };
  }
  if (isPlaceholderWorkTitle(rawTrimmed)) return { ok: false, reason: 'placeholder' };
  const cleaned = cleanWorkAliasTitle(rawTrimmed);
  if (!cleaned) return { ok: false, reason: 'placeholder' };
  if (isPlaceholderWorkTitle(cleaned)) return { ok: false, reason: 'placeholder' };

  const targetLocale = resolveWorkAliasLocale(cleaned, input.locale, input.sourceNamespace ?? undefined);
  let base = sanitizeWorkTitlesI18n(existing);
  if (Object.keys(base).length === 0 && input.primaryTitle) {
    base = mergeTitlesI18n(existing, [
      { title: input.primaryTitle },
    ]);
  }

  const dedupKey = normalizeAliasDedupKey(cleaned);
  for (const [loc, list] of Object.entries(base)) {
    const existingMatch = list.find(item => normalizeAliasDedupKey(item) === dedupKey);
    if (existingMatch) {
      return {
        ok: true,
        duplicate: true,
        locale: loc,
        badge: formatAliasLocaleBadge(loc),
        title: existingMatch,
        next: base,
      };
    }
  }

  const existingList = base[targetLocale] ?? [];
  if (existingList.length >= WORK_TITLE_ALIASES_PER_LOCALE_CAP) {
    return { ok: false, reason: 'cap_exceeded' };
  }
  const next = mergeTitlesI18n(base, [{ title: cleaned, locale: targetLocale }]);
  return {
    ok: true,
    duplicate: false,
    locale: targetLocale,
    badge: formatAliasLocaleBadge(targetLocale),
    title: cleaned,
    next,
  };
}
