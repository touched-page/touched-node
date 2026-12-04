import { normalizeRating } from '@touched/widgets';
import { httpUrl } from '../data/memory-repository.js';
import type { CreateWorkFromWebInput, CreateWorkTopicEntryInput } from '../data/repository.js';
import { t } from '../i18n.js';
import {
  codePointLength,
  STATUS_TEXT_MAX,
  TOPIC_CONTEXT_NOTE_MAX,
  TOPIC_TITLE_MAX,
  truncateCodePoints,
  URL_MAX,
  WORK_TITLE_MAX,
} from '../utils/limits.js';
import { CUSTOM_SUBTYPE_MAX } from '../utils/personal-overlay.js';
import { normalizeKnownHdCoverUrl } from '../utils/verified-image-hosts.js';
import { normalizeTitleLocaleKey, stripOuterBookQuotes } from '../utils/work-titles.js';

const CREATE_TITLE_LOCALES = new Set(['zh-CN', 'zh-TW', 'ja', 'ko', 'en']);

function firstScalar(raw: unknown): string {
  if (Array.isArray(raw)) return String(raw[raw.length - 1] ?? '');
  return raw === undefined || raw === null ? '' : String(raw);
}

function sanitizeSafeHttpsImageUrl(raw: string): string | undefined {
  if (!raw) return undefined;
  const candidate = httpUrl(raw);
  if (!candidate) return undefined;
  const parsed = new URL(candidate);
  if (
    parsed.protocol === 'https:' &&
    !parsed.username &&
    !parsed.password &&
    !/^\/api\/(?:proxy\/image|image-proxy)(?:\/|$)/i.test(parsed.pathname)
  ) {
    return normalizeKnownHdCoverUrl(candidate);
  }
  return undefined;
}

export function sanitizeCreateLocalizedTitles(raw: unknown): Record<string, string[]> | undefined {
  let obj: unknown = raw;
  if (typeof raw === 'string' && raw.trim().startsWith('{')) {
    try {
      obj = JSON.parse(raw);
    } catch (error) {
      console.warn('[touched.page] Invalid JSON localizedTitles in /works/create:', error);
      return undefined;
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return undefined;
  const out: Record<string, string[]> = {};
  for (const [rawLocale, rawList] of Object.entries(obj as Record<string, unknown>)) {
    const normalized = normalizeTitleLocaleKey(rawLocale);
    const localeKey = normalized === 'zh' ? 'zh-CN' : normalized;
    if (!localeKey || !CREATE_TITLE_LOCALES.has(localeKey) || !Array.isArray(rawList)) continue;
    const cleaned: string[] = [];
    const seen = new Set<string>();
    for (const item of rawList) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim();
      if (!trimmed || codePointLength(trimmed) > WORK_TITLE_MAX || /https?:\/\//i.test(trimmed)) continue;
      const dedupKey = trimmed.toLowerCase();
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);
      cleaned.push(trimmed);
      if (cleaned.length >= 8) break;
    }
    if (cleaned.length > 0) out[localeKey] = cleaned;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function parseCreateTags(raw: unknown): string[] | undefined {
  if (raw === undefined || raw === null) return undefined;
  const parts = Array.isArray(raw)
    ? raw.flatMap((v) => String(v ?? '').split(/[,，]/))
    : String(raw).split(/[,，]/);
  const cleaned = [
    ...new Set(
      parts
        .map((tg) => truncateCodePoints(tg.trim().replace(/^#+/, '').trim(), 40).trim())
        .filter(Boolean),
    ),
  ].slice(0, 50);
  return cleaned.length > 0 ? cleaned : undefined;
}

function parseCreateTopics(
  body: Record<string, unknown>,
): { ok: true; topicIds?: string[]; topicEntries?: CreateWorkTopicEntryInput[] } | { ok: false; error: string } {
  const entries: CreateWorkTopicEntryInput[] = [];
  const seenKeys = new Set<string>();

  if (Array.isArray(body.topicEntries)) {
    for (const item of body.topicEntries) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const key = String(rec.key ?? rec.id ?? '').trim();
      if (!key || seenKeys.has(key)) continue;
      const rawTitle = key.startsWith('new:') || key.startsWith('tag:') ? key.slice(4).trim() : '';
      if (rawTitle && codePointLength(rawTitle) > TOPIC_TITLE_MAX) {
        return { ok: false, error: t('library.invalidThemeListTitle') };
      }
      const note = String(rec.note ?? '').trim();
      if (codePointLength(note) > TOPIC_CONTEXT_NOTE_MAX) {
        return { ok: false, error: t('limits.topicNoteTooLong') };
      }
      const score = normalizeRating(rec.score as string | number | null | undefined) ?? undefined;
      seenKeys.add(key);
      entries.push({ key, ...(score ? { score } : {}), ...(note ? { note } : {}) });
      if (entries.length >= 50) break;
    }
  } else if (body.topicIds !== undefined) {
    const rawIds = Array.isArray(body.topicIds) ? body.topicIds : [body.topicIds];
    for (const rawId of rawIds) {
      const key = String(rawId ?? '').trim();
      if (!key || seenKeys.has(key)) continue;
      const rawTitle = key.startsWith('new:') || key.startsWith('tag:') ? key.slice(4).trim() : '';
      if (rawTitle && codePointLength(rawTitle) > TOPIC_TITLE_MAX) {
        return { ok: false, error: t('library.invalidThemeListTitle') };
      }
      const rawScore = firstScalar(body[`topicScore_${key}`]);
      const score = normalizeRating(rawScore) ?? undefined;
      const note = firstScalar(body[`topicNote_${key}`]).trim();
      if (codePointLength(note) > TOPIC_CONTEXT_NOTE_MAX) {
        return { ok: false, error: t('limits.topicNoteTooLong') };
      }
      seenKeys.add(key);
      entries.push({ key, ...(score ? { score } : {}), ...(note ? { note } : {}) });
      if (entries.length >= 50) break;
    }
  }

  if (entries.length === 0) return { ok: true };
  return { ok: true, topicIds: entries.map((e) => e.key), topicEntries: entries };
}

export function parseCreateWorkPayload(
  body: Record<string, unknown>,
  allowLiveFetchDefault: boolean,
): { ok: true; input: CreateWorkFromWebInput } | { ok: false; status: 400; error: string } {
  const title = stripOuterBookQuotes(firstScalar(body.title));
  const rawSourceUrl = firstScalar(body.sourceUrl).trim();
  if (!title && !rawSourceUrl) {
    return { ok: false, status: 400, error: t('wave2.titleRequired') };
  }
  if (rawSourceUrl.length > URL_MAX) return { ok: false, status: 400, error: t('limits.urlTooLong') };

  const rawCoverUrl = firstScalar(body.coverUrl).trim();
  if (rawCoverUrl.length > URL_MAX) return { ok: false, status: 400, error: t('limits.urlTooLong') };
  const coverUrl = sanitizeSafeHttpsImageUrl(rawCoverUrl);

  const rawBackdropUrl = firstScalar(body.backdropUrl).trim();
  if (rawBackdropUrl.length > URL_MAX) return { ok: false, status: 400, error: t('limits.urlTooLong') };
  const backdropUrl = sanitizeSafeHttpsImageUrl(rawBackdropUrl);

  const rawOriginalTitle = firstScalar(body.originalTitle).trim();
  if (rawOriginalTitle && codePointLength(rawOriginalTitle) > WORK_TITLE_MAX) {
    return { ok: false, status: 400, error: t('limits.workTitleTooLong') };
  }
  const originalTitle = rawOriginalTitle || undefined;
  const localizedTitles = sanitizeCreateLocalizedTitles(body.localizedTitles ?? body.altTitles);

  const rawCreator = firstScalar(body.creatorText !== undefined ? body.creatorText : body.creator).trim();
  const creatorText = rawCreator ? truncateCodePoints(rawCreator, 200) : undefined;

  const rawYearStr = firstScalar(body.releaseYear).trim();
  const parsedYear = rawYearStr !== '' ? Number(rawYearStr) : NaN;
  const releaseYear = Number.isInteger(parsedYear) && parsedYear >= 1000 && parsedYear <= 2200 ? parsedYear : undefined;

  const rawSubPrimary = firstScalar(body.subtype).trim();
  const rawSubCustom = firstScalar(body.subtypeCustom).trim();
  const resolvedSub = rawSubPrimary === '__custom__' ? rawSubCustom : rawSubPrimary;
  if (resolvedSub && codePointLength(resolvedSub) > CUSTOM_SUBTYPE_MAX) {
    return { ok: false, status: 400, error: t('limits.customSubtypeTooLong') };
  }
  const subtype = resolvedSub && resolvedSub !== '__custom__' ? resolvedSub : undefined;
  const hasExplicitSubtype = body.subtype !== undefined || body.subtypeCustom !== undefined;

  const rawMediaExplicit = body.mediaType !== undefined ? firstScalar(body.mediaType).trim() : undefined;
  if (rawMediaExplicit === '' && body.category === undefined && !rawSourceUrl) {
    return { ok: false, status: 400, error: t('workEdit.createMediaTypeRequired') };
  }
  const rawMedia =
    rawMediaExplicit ||
    firstScalar(body.category).trim() ||
    (subtype?.toLowerCase() === 'anime' ? 'anime' : 'game');
  const lowerMedia = rawMedia.toLowerCase();
  const effectiveMediaType =
    lowerMedia === 'film' || lowerMedia === 'screen'
      ? subtype?.toLowerCase() === 'anime'
        ? 'anime'
        : lowerMedia === 'film'
          ? 'movie'
          : 'screen'
      : rawMedia;

  const statusText = firstScalar(body.statusText).trim();
  if (codePointLength(statusText) > STATUS_TEXT_MAX) {
    return { ok: false, status: 400, error: t('limits.statusTooLong') };
  }

  const topicsRes = parseCreateTopics(body);
  if (!topicsRes.ok) return { ok: false, status: 400, error: topicsRes.error };

  const tags = parseCreateTags(body.tags);
  const rawTier = firstScalar(body.rating !== undefined ? body.rating : body.systemList).trim() || 'ready';
  const rating = rawTier === 'ready' || rawTier === 'archive' ? undefined : (normalizeRating(rawTier) ?? undefined);
  const note = firstScalar(body.note !== undefined ? body.note : body.summaryNote).trim();
  const rawVis = firstScalar(body.visibility).trim();
  const visibility = rawVis === 'private' || rawVis === 'public' ? rawVis : undefined;
  const rawNsfw = body.isNsfw;
  const isNsfw = rawNsfw === true || rawNsfw === 'true' || rawNsfw === 'on' || rawNsfw === '1';

  const hasSuppliedMetadata = Boolean(
    coverUrl || backdropUrl || originalTitle || localizedTitles || creatorText || releaseYear !== undefined || subtype,
  );
  const skipLiveFetch =
    body.skipLiveFetch === true ||
    body.skipLiveFetch === 'true' ||
    body.skipLiveFetch === '1' ||
    hasSuppliedMetadata;

  return {
    ok: true,
    input: {
      title,
      mediaType: effectiveMediaType,
      ...(hasExplicitSubtype ? { subtype: subtype ?? '' } : subtype ? { subtype } : {}),
      sourceUrl: rawSourceUrl ? httpUrl(rawSourceUrl) : undefined,
      ...(coverUrl ? { coverUrl } : {}),
      ...(backdropUrl ? { backdropUrl } : {}),
      ...(originalTitle ? { originalTitle } : {}),
      ...(localizedTitles ? { localizedTitles } : {}),
      ...(creatorText ? { creatorText } : {}),
      ...(releaseYear !== undefined ? { releaseYear } : {}),
      systemList: rating ? String(rating) : 'ready',
      rating,
      ...(statusText ? { statusText } : {}),
      note,
      isNsfw,
      ...(visibility ? { visibility } : {}),
      ...(tags ? { tags } : {}),
      ...(topicsRes.topicIds ? { topicIds: topicsRes.topicIds } : {}),
      ...(topicsRes.topicEntries ? { topicEntries: topicsRes.topicEntries } : {}),
      justNowLabel: t('justNow'),
      allowLiveFetch: skipLiveFetch ? false : allowLiveFetchDefault,
    },
  };
}
