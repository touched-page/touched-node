import {
  WORK_TITLE_ALIAS_MAX_CHARS,
  cleanWorkAliasTitle,
  normalizeAliasDedupKey,
  normalizeWorkTitleText,
} from './work-title-clean.js';
import {
  detectTitleLocale,
  isPlaceholderWorkTitle,
  mergeTitlesI18n,
  normalizeTitleLocaleKey,
  resolveCanonicalAliasLocale,
  sanitizeWorkTitlesI18n,
  type WorkTitleEntryInput,
} from './work-titles.js';

export const WORK_DISPLAY_TITLE_LOCALES = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko'] as const;
export type WorkDisplayTitleLocale = (typeof WORK_DISPLAY_TITLE_LOCALES)[number];
export const WORK_SEARCH_ALIASES_KEY = 'aliases' as const;
export const WORK_SEARCH_ALIASES_CAP = 16;
export const WORK_COMMUNITY_SEARCH_ALIAS_MAX_CHARS = 40;

const DISPLAY_LOCALE_SET = new Set<string>(WORK_DISPLAY_TITLE_LOCALES);

export function isDisplayTitleLocale(raw?: string | null): raw is WorkDisplayTitleLocale {
  const norm = normalizeTitleLocaleKey(raw);
  const canonical = norm === 'zh' ? 'zh-CN' : norm;
  return Boolean(canonical && DISPLAY_LOCALE_SET.has(canonical));
}

export function getWorkDisplayTitles(
  titlesI18n?: Record<string, string[]> | null,
): Array<{ locale: WorkDisplayTitleLocale; title: string }> {
  const sanitized = sanitizeWorkTitlesI18n(titlesI18n);
  const out: Array<{ locale: WorkDisplayTitleLocale; title: string }> = [];
  for (const loc of WORK_DISPLAY_TITLE_LOCALES) {
    const first = sanitized[loc]?.[0];
    if (first) out.push({ locale: loc, title: first });
  }
  return out;
}

export function getWorkSearchAliases(titlesI18n?: Record<string, string[]> | null): string[] {
  const sanitized = sanitizeWorkTitlesI18n(titlesI18n);
  return sanitized[WORK_SEARCH_ALIASES_KEY] ? [...sanitized[WORK_SEARCH_ALIASES_KEY]] : [];
}

export type AddWorkSearchAliasResult =
  | {
      ok: true;
      duplicate: boolean;
      locale: typeof WORK_SEARCH_ALIASES_KEY;
      badge: string;
      title: string;
      next: Record<string, string[]>;
    }
  | { ok: false; reason: 'empty' | 'too_long' | 'placeholder' | 'cap_exceeded' };

export function addWorkSearchAlias(
  existing: Record<string, string[]> | null | undefined,
  input: { title: string; primaryTitle?: string | null },
): AddWorkSearchAliasResult {
  const rawTrimmed = (input.title || '').trim();
  if (!rawTrimmed) return { ok: false, reason: 'empty' };
  if (Array.from(rawTrimmed).length > WORK_TITLE_ALIAS_MAX_CHARS) {
    return { ok: false, reason: 'too_long' };
  }
  if (isPlaceholderWorkTitle(rawTrimmed)) return { ok: false, reason: 'placeholder' };
  const cleaned = cleanWorkAliasTitle(rawTrimmed);
  if (!cleaned || isPlaceholderWorkTitle(cleaned)) return { ok: false, reason: 'placeholder' };

  const base = sanitizeWorkTitlesI18n(existing);
  const dedupKey = normalizeAliasDedupKey(cleaned);
  if (!dedupKey) return { ok: false, reason: 'placeholder' };

  if (input.primaryTitle) {
    const cleanedPrimary = cleanWorkAliasTitle(input.primaryTitle);
    if (cleanedPrimary && normalizeAliasDedupKey(cleanedPrimary) === dedupKey) {
      return {
        ok: true,
        duplicate: true,
        locale: WORK_SEARCH_ALIASES_KEY,
        badge: '',
        title: cleanedPrimary,
        next: base,
      };
    }
  }

  for (const values of Object.values(base)) {
    const match = values.find(item => normalizeAliasDedupKey(item) === dedupKey);
    if (match) {
      return {
        ok: true,
        duplicate: true,
        locale: WORK_SEARCH_ALIASES_KEY,
        badge: '',
        title: match,
        next: base,
      };
    }
  }

  const existingAliases = base[WORK_SEARCH_ALIASES_KEY] ?? [];
  if (existingAliases.length >= WORK_SEARCH_ALIASES_CAP) {
    return { ok: false, reason: 'cap_exceeded' };
  }

  const next: Record<string, string[]> = {
    ...base,
    [WORK_SEARCH_ALIASES_KEY]: [...existingAliases, cleaned],
  };
  return {
    ok: true,
    duplicate: false,
    locale: WORK_SEARCH_ALIASES_KEY,
    badge: '',
    title: cleaned,
    next,
  };
}

export function removeWorkSearchAlias(
  existing: Record<string, string[]> | null | undefined,
  title: string,
): { next: Record<string, string[]>; removed: boolean } {
  const targetLower = normalizeWorkTitleText(title).toLowerCase();
  const targetDedup = normalizeAliasDedupKey(title);
  if (!existing || typeof existing !== 'object') return { next: {}, removed: false };

  const next: Record<string, string[]> = {};
  let removed = false;
  for (const [key, values] of Object.entries(existing)) {
    if (!Array.isArray(values)) continue;
    if (key.trim().toLowerCase() !== WORK_SEARCH_ALIASES_KEY) {
      if (values.length > 0) next[key] = [...values];
      continue;
    }
    const kept = values.filter(val => {
      if (typeof val !== 'string') return false;
      const trimmed = normalizeWorkTitleText(val);
      if (!trimmed) return false;
      const matches =
        (targetLower && trimmed.toLowerCase() === targetLower) ||
        (targetDedup && normalizeAliasDedupKey(trimmed) === targetDedup);
      if (matches) {
        removed = true;
        return false;
      }
      return true;
    });
    if (kept.length > 0) next[WORK_SEARCH_ALIASES_KEY] = kept;
  }
  return { next, removed };
}

/**
 * Sets the single canonical display title for a locale (e.g. after Tier 2 >=2/3
 * consensus promotes primaryTitle), demoting the previous canonical title of that
 * locale into `aliases` so search recall for the prior title is preserved.
 */
export function setCanonicalDisplayTitle(
  existing: Record<string, string[]> | null | undefined,
  newTitle: string,
  localeHint?: string | null,
): Record<string, string[]> {
  const cleaned = cleanWorkAliasTitle(newTitle) || normalizeWorkTitleText(newTitle);
  const base = sanitizeWorkTitlesI18n(existing);
  if (!cleaned || isPlaceholderWorkTitle(cleaned)) return base;

  const normalizedHint = normalizeTitleLocaleKey(localeHint);
  const detected = detectTitleLocale(cleaned, undefined, normalizedHint === 'zh' ? 'zh-CN' : normalizedHint);
  const targetLocale: WorkDisplayTitleLocale =
    detected === 'zh-TW' || detected === 'en' || detected === 'ja' || detected === 'ko' ? detected : 'zh-CN';
  const targetDedup = normalizeAliasDedupKey(cleaned);

  const prevTitle = base[targetLocale]?.[0];
  const entries: WorkTitleEntryInput[] = [];
  for (const loc of WORK_DISPLAY_TITLE_LOCALES) {
    if (loc === targetLocale) {
      entries.push({ title: cleaned, locale: targetLocale });
    } else if (base[loc]?.[0] && normalizeAliasDedupKey(base[loc][0]) !== targetDedup) {
      entries.push({ title: base[loc][0], locale: loc });
    }
  }
  if (prevTitle && normalizeAliasDedupKey(prevTitle) !== targetDedup) {
    entries.push({ title: prevTitle, locale: WORK_SEARCH_ALIASES_KEY });
  }
  for (const alias of base[WORK_SEARCH_ALIASES_KEY] ?? []) {
    if (normalizeAliasDedupKey(alias) !== targetDedup) {
      entries.push({ title: alias, locale: WORK_SEARCH_ALIASES_KEY });
    }
  }
  return mergeTitlesI18n({}, entries);
}

export function removeWorkTitleAlias(
  existing: Record<string, string[]> | null | undefined,
  locale: string,
  title: string,
): { next: Record<string, string[]>; removed: boolean } {
  const rawLoc = (locale || '').trim().toLowerCase();
  if (rawLoc === WORK_SEARCH_ALIASES_KEY) {
    return removeWorkSearchAlias(existing, title);
  }
  const targetLocale = (normalizeTitleLocaleKey(locale) ?? locale.trim()).toLowerCase();
  const targetTitle = normalizeWorkTitleText(title).toLowerCase();
  const targetDedup = normalizeAliasDedupKey(title);
  const next: Record<string, string[]> = {};
  let removed = false;

  if (existing && typeof existing === 'object') {
    for (const [rawLocale, values] of Object.entries(existing)) {
      if (!Array.isArray(values)) continue;
      const keyTrim = rawLocale.trim().toLowerCase();
      const keyNorm = keyTrim === WORK_SEARCH_ALIASES_KEY
        ? WORK_SEARCH_ALIASES_KEY
        : (normalizeTitleLocaleKey(rawLocale) ?? rawLocale.trim()).toLowerCase();
      const filtered: string[] = [];
      for (const value of values) {
        if (typeof value !== 'string') continue;
        const cleaned = normalizeWorkTitleText(value);
        if (!cleaned) continue;
        const isExactLocaleMatch =
          !targetLocale ||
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

    if (targetDedup) {
      if (removed) {
        for (const [rawLocale, values] of Object.entries(next)) {
          const kept = values.filter(v => normalizeAliasDedupKey(v) !== targetDedup);
          if (kept.length > 0) next[rawLocale] = kept;
          else delete next[rawLocale];
        }
      } else {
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
  }
  return { next, removed };
}

export function formatAliasLocaleBadge(localeKey: string): string {
  if ((localeKey || '').trim().toLowerCase() === WORK_SEARCH_ALIASES_KEY) return '';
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
  if (trimmed.toLowerCase() === WORK_SEARCH_ALIASES_KEY) return WORK_SEARCH_ALIASES_KEY;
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
  const rawLoc = (input.locale || '').trim().toLowerCase();
  if (rawLoc === WORK_SEARCH_ALIASES_KEY) {
    return addWorkSearchAlias(existing, { title: input.title, primaryTitle: input.primaryTitle });
  }
  const rawTrimmed = (input.title || '').trim();
  if (!rawTrimmed) return { ok: false, reason: 'empty' };
  if (Array.from(rawTrimmed).length > WORK_TITLE_ALIAS_MAX_CHARS) {
    return { ok: false, reason: 'too_long' };
  }
  if (isPlaceholderWorkTitle(rawTrimmed)) return { ok: false, reason: 'placeholder' };
  const cleaned = cleanWorkAliasTitle(rawTrimmed);
  if (!cleaned || isPlaceholderWorkTitle(cleaned)) return { ok: false, reason: 'placeholder' };

  const targetLocale = resolveWorkAliasLocale(cleaned, input.locale, input.sourceNamespace ?? undefined);
  let base = sanitizeWorkTitlesI18n(existing);
  if (Object.keys(base).length === 0 && input.primaryTitle) {
    base = mergeTitlesI18n(existing, [{ title: input.primaryTitle }]);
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

  const localeOccupied = (base[targetLocale] ?? []).length >= 1;
  if (localeOccupied) {
    return addWorkSearchAlias(base, { title: cleaned, primaryTitle: input.primaryTitle });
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
