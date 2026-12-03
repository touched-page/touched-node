const KANA_RE = /[\u3040-\u30ff\uff66-\uff9f]/;
const HANGUL_RE = /[\uac00-\ud7af]/;
const HAN_RE = /[\u4e00-\u9fff]/;

export const WORK_TITLE_ALIAS_MAX_CHARS = 300;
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

export function normalizeWorkTitleText(raw?: string | null): string {
  const collapsed = (raw || '').replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';
  const chars = Array.from(collapsed);
  return chars.length > WORK_TITLE_ALIAS_MAX_CHARS
    ? chars.slice(0, WORK_TITLE_ALIAS_MAX_CHARS).join('').trim()
    : collapsed;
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
  'applepodcasts', 'apple_podcasts', 'podcasts',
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
  const normalized = normalizeWorkTitleText(title);
  if (KANA_RE.test(normalized)) return 'ja';
  if (HANGUL_RE.test(normalized)) return 'ko';
  if (HAN_RE.test(normalized)) {
    const ns = (sourceNamespace || '').trim().toLowerCase();
    if (ns && STRICT_JAPANESE_NAMESPACES.has(ns)) return 'ja';
    const hint = normalizeTitleLocaleKey(localeHint);
    if (hint === 'zh-TW') return 'zh-TW';
    return 'zh-CN';
  }
  return 'en';
}

export function mergeTitlesI18n(
  existing: Record<string, string[]> | null | undefined,
  entries: ReadonlyArray<WorkTitleEntryInput>,
): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  const addValue = (localeKey: string, rawValue: string) => {
    const cleaned = normalizeWorkTitleText(rawValue);
    if (!cleaned || /^https?:\/\//i.test(cleaned) || isRawSourceKeyLike(cleaned)) return;
    const list = result[localeKey] ?? (result[localeKey] = []);
    if (list.length >= WORK_TITLE_ALIASES_PER_LOCALE_CAP) return;
    const lower = cleaned.toLowerCase();
    if (list.some(item => item.toLowerCase() === lower)) return;
    list.push(cleaned);
  };

  if (existing && typeof existing === 'object') {
    for (const [rawLocale, values] of Object.entries(existing)) {
      const localeKey = normalizeTitleLocaleKey(rawLocale) ?? rawLocale.trim();
      if (!localeKey || !Array.isArray(values)) continue;
      for (const value of values) {
        if (typeof value === 'string') addValue(localeKey, value);
      }
    }
  }

  for (const entry of entries) {
    if (!entry || typeof entry.title !== 'string') continue;
    const cleaned = normalizeWorkTitleText(entry.title);
    if (!cleaned || isPlaceholderWorkTitle(cleaned)) continue;
    const explicitLocale = normalizeTitleLocaleKey(entry.locale);
    const targetLocale =
      explicitLocale && explicitLocale !== 'zh'
        ? explicitLocale
        : explicitLocale === 'zh'
          ? 'zh-CN'
          : detectTitleLocale(cleaned, entry.namespace);
    addValue(targetLocale, cleaned);
  }

  return result;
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
  if (input.title && !isPlaceholderWorkTitle(input.title, ns, input.externalId)) {
    entries.push({ title: input.title, namespace: ns });
  }
  if (input.originalTitle && !isPlaceholderWorkTitle(input.originalTitle, ns, input.externalId)) {
    entries.push({ title: input.originalTitle, namespace: ns });
  }
  if (input.localizedTitles && typeof input.localizedTitles === 'object') {
    for (const [rawLocale, values] of Object.entries(input.localizedTitles)) {
      if (!Array.isArray(values)) continue;
      const explicitLocale = normalizeTitleLocaleKey(rawLocale);
      for (const value of values) {
        if (typeof value !== 'string' || isPlaceholderWorkTitle(value, ns, input.externalId)) continue;
        entries.push({ title: value, ...(explicitLocale ? { locale: explicitLocale } : {}), namespace: ns });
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
    const cleaned = normalizeWorkTitleText(raw);
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    aliases.push(cleaned);
  };
  push(work.primaryTitle);
  if (work.titlesI18n && typeof work.titlesI18n === 'object') {
    for (const values of Object.values(work.titlesI18n)) {
      if (!Array.isArray(values)) continue;
      for (const value of values) {
        if (typeof value === 'string') push(value);
      }
    }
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
        if (!removed && targetTitle && keyNorm === targetLocale && cleaned.toLowerCase() === targetTitle) {
          removed = true;
          continue;
        }
        filtered.push(cleaned);
      }
      if (filtered.length > 0) next[rawLocale] = filtered;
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
  const trimmed = (rawLocale || '').trim();
  if (!trimmed || trimmed.toLowerCase() === 'auto') {
    return detectTitleLocale(title, sourceNamespace);
  }
  const normalized = normalizeTitleLocaleKey(trimmed);
  if (normalized === 'zh') return 'zh-CN';
  if (normalized) return normalized;
  return detectTitleLocale(title, sourceNamespace);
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
  const cleaned = normalizeWorkTitleText(rawTrimmed);
  if (!cleaned) return { ok: false, reason: 'empty' };
  if (isPlaceholderWorkTitle(cleaned)) return { ok: false, reason: 'placeholder' };

  const targetLocale = resolveWorkAliasLocale(cleaned, input.locale, input.sourceNamespace ?? undefined);
  let base = mergeTitlesI18n(existing, []);
  if (Object.keys(base).length === 0 && input.primaryTitle) {
    base = mergeTitlesI18n(existing, [
      { title: input.primaryTitle, namespace: input.sourceNamespace ?? undefined },
    ]);
  }
  const existingList = base[targetLocale] ?? [];
  const duplicatePool = targetLocale === 'zh-CN' ? [...existingList, ...(base.zh ?? [])] : existingList;
  const lower = cleaned.toLowerCase();
  if (duplicatePool.some(item => item.toLowerCase() === lower)) {
    return {
      ok: true,
      duplicate: true,
      locale: targetLocale,
      badge: formatAliasLocaleBadge(targetLocale),
      title: cleaned,
      next: base,
    };
  }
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
