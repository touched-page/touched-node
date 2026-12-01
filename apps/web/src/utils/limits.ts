import type { Context, MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';

export const REVIEW_NOTE_MAX_WEIGHT = 2_000;
export const REVIEW_NOTE_MAX = Math.floor(REVIEW_NOTE_MAX_WEIGHT / 2);
export const REVIEW_QUOTE_MAX_WEIGHT = 198;
export const REVIEW_QUOTE_MAX_CJK = Math.floor(REVIEW_QUOTE_MAX_WEIGHT / 2);
export const STATUS_TEXT_MAX = 120;
export const COMMENT_BODY_MAX = 2_000;
export const POST_TITLE_MAX = 200;
export const POST_SUMMARY_MAX = 300;
export const POST_MARKDOWN_MAX = 50_000;
export const POST_CONTENT_HTML_MAX = 100_000;
export const TOPIC_MAX_COUNT = 50;
export const TOPIC_TITLE_MAX = 60;
export const TOPIC_DESC_MAX = 300;
export const TOPIC_CONTEXT_NOTE_MAX = 200;
export const DISPLAY_NAME_MAX = 40;
export const BIO_MAX = 240;
export const TIER_LABEL_MAX = 12;
export const TIER_LABEL_MAX_WEIGHT = 24;
export const URL_MAX = 2048;
export const API_KEYS_MAX_ACTIVE = 10;
export const API_KEY_NAME_MAX = 60;
export const WORK_TITLE_MAX = 300;
export const SORT_TITLE_MAX = 200;

export const BODY_LIMIT_DEFAULT_BYTES = 256 * 1024;
export const BODY_LIMIT_CONTENT_BYTES = 512 * 1024;
export const BODY_LIMIT_IMPORT_BYTES = 2 * 1024 * 1024;

export const VALID_TIER_LABEL_KEYS = ['5', '4', '3', '2', '1'] as const;
export type ValidTierLabelKey = (typeof VALID_TIER_LABEL_KEYS)[number];
export type ValidatedTierLabels = Partial<Record<ValidTierLabelKey, string>>;

export function codePointLength(value: string): number {
  return Array.from(value).length;
}

export function isWithinCodePoints(value: string, max: number): boolean {
  return Array.from(value.trim()).length <= max;
}

/**
 * Visual-width weighted length (Twitter/Weibo-style):
 * - Half-width ASCII (U+0000..U+007F) & half-width Katakana (U+FF61..U+FF9F) = 1
 * - Full-width / CJK / Kana / Hangul / full-width punctuation / Emoji = 2
 */
export function weightedTextLength(str: string): number {
  let weight = 0;
  for (const ch of String(str ?? '').replace(/\r\n?/g, '\n').trim()) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    if (cp <= 0x7f || (cp >= 0xff61 && cp <= 0xff9f)) {
      weight += 1;
    } else {
      weight += 2;
    }
  }
  return weight;
}

export function isWithinWeightedLength(value: string, maxWeight: number): boolean {
  return weightedTextLength(value) <= maxWeight;
}

export function getFirstReviewLine(value: string): string {
  const normalized = String(value ?? '').replace(/\r\n?/g, '\n');
  for (const line of normalized.split('\n')) {
    const trimmed = line.trim();
    if (trimmed) return trimmed;
  }
  return '';
}

export function truncateToVisualWeight(
  str: string,
  maxWeight: number,
): { text: string; truncated: boolean } {
  const trimmed = String(str ?? '').replace(/\r\n?/g, '\n').trim();
  let weight = 0;
  let out = '';
  for (const ch of trimmed) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    const w = cp <= 0x7f || (cp >= 0xff61 && cp <= 0xff9f) ? 1 : 2;
    if (weight + w > maxWeight) {
      return { text: out.trimEnd(), truncated: true };
    }
    weight += w;
    out += ch;
  }
  return { text: out, truncated: false };
}

export interface SplitReviewResult {
  quote: string;
  quoteTruncated: boolean;
  body: string;
  isLongSinglePara: boolean;
}

/**
 * Splits a review into its serif pull-quote (first line, strictly <= 198 visual weight / 99 CJK)
 * and readable body below. Never loses any character of the original text.
 */
export function splitReviewQuoteAndBody(
  raw: string | null | undefined,
  maxQuoteWeight = REVIEW_QUOTE_MAX_WEIGHT,
): SplitReviewResult {
  const normalized = String(raw ?? '').replace(/\r\n?/g, '\n').trim();
  if (!normalized) {
    return { quote: '', quoteTruncated: false, body: '', isLongSinglePara: false };
  }
  const lines = normalized.split('\n');
  const firstIdx = lines.findIndex(line => line.trim().length > 0);
  if (firstIdx === -1) {
    return { quote: '', quoteTruncated: false, body: '', isLongSinglePara: false };
  }
  const firstLine = lines[firstIdx].trim();
  const restBody = lines.slice(firstIdx + 1).join('\n').trim();
  if (weightedTextLength(firstLine) <= maxQuoteWeight) {
    return {
      quote: firstLine,
      quoteTruncated: false,
      body: restBody,
      isLongSinglePara: false,
    };
  }
  const { text: prefix } = truncateToVisualWeight(firstLine, Math.max(1, maxQuoteWeight - 2));
  return {
    quote: `${prefix}…`,
    quoteTruncated: true,
    body: normalized,
    isLongSinglePara: restBody.length === 0,
  };
}

export function shouldClampStageBody(body: string): boolean {
  const trimmed = String(body ?? '').replace(/\r\n?/g, '\n').trim();
  if (!trimmed) return false;
  if (trimmed.split('\n').length > 4) return true;
  return codePointLength(trimmed) > 240 || weightedTextLength(trimmed) > 320;
}

export function shouldClampCardReview(raw: string, split: SplitReviewResult): boolean {
  if (!split.quote && !split.body) return false;
  if (split.quoteTruncated) return true;
  if (!split.body) return false;
  const normalized = String(raw ?? '').replace(/\r\n?/g, '\n').trim();
  const totalLines = normalized.split('\n').length;
  const bodyLines = split.body.split('\n').length;
  return totalLines > 4 || bodyLines > 4 || weightedTextLength(normalized) > 220;
}

export function formatReviewCounter(value: string, locale: string): {
  weight: number;
  firstLineWeight: number;
  displayCount: number;
  displayMax: number;
  quoteOver: boolean;
  over: boolean;
  text: string;
} {
  const weight = weightedTextLength(value);
  const firstLineWeight = weightedTextLength(getFirstReviewLine(value));
  const isEn = locale.toLowerCase().startsWith('en');
  const displayMax = isEn ? REVIEW_NOTE_MAX_WEIGHT : REVIEW_NOTE_MAX;
  const displayCount = isEn ? weight : Math.ceil(weight / 2);
  return {
    weight,
    firstLineWeight,
    displayCount,
    displayMax,
    quoteOver: firstLineWeight > REVIEW_QUOTE_MAX_WEIGHT,
    over: weight > REVIEW_NOTE_MAX_WEIGHT,
    text: `${displayCount} / ${displayMax}`,
  };
}

export function truncateCodePoints(value: string, max: number): string {
  const chars = Array.from(value);
  return chars.length <= max ? value : chars.slice(0, max).join('');
}

export function isWithinUrlLimit(value: string): boolean {
  return value.trim().length <= URL_MAX;
}

export function validateTierLabelsRecord(
  raw: unknown,
): { ok: true; value: ValidatedTierLabels | null } | { ok: false; error: string } {
  if (raw === null || raw === undefined) return { ok: true, value: null };
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'tierLabels must be an object with keys 1–5' };
  }
  const entries = Object.entries(raw as Record<string, unknown>);
  if (entries.length > VALID_TIER_LABEL_KEYS.length) {
    return { ok: false, error: 'At most 5 tier labels (keys 1–5) are allowed' };
  }
  const next: ValidatedTierLabels = {};
  for (const [key, val] of entries) {
    if (!(VALID_TIER_LABEL_KEYS as readonly string[]).includes(key)) {
      return { ok: false, error: `Invalid tier label key "${key}" (expected 1–5)` };
    }
    if (typeof val !== 'string') {
      return { ok: false, error: `Tier label for "${key}" must be a string` };
    }
    const trimmed = val.trim();
    if (weightedTextLength(trimmed) > TIER_LABEL_MAX_WEIGHT) {
      return {
        ok: false,
        error: `Tier label for "${key}" must be at most ${TIER_LABEL_MAX} CJK / ${TIER_LABEL_MAX_WEIGHT} ASCII characters`,
      };
    }
    if (trimmed) next[key as ValidTierLabelKey] = trimmed;
  }
  return { ok: true, value: Object.keys(next).length ? next : null };
}

export function parseValidatedTierLabelsInput(
  existing: ValidatedTierLabels | null | undefined,
  body: Record<string, unknown>,
):
  | { ok: true; hasInput: boolean; next: ValidatedTierLabels | null }
  | { ok: false; error: string } {
  const hasRawObj = body.tierLabels !== undefined;
  const hasFieldInputs = VALID_TIER_LABEL_KEYS.some(k => body[`tierLabel_${k}`] !== undefined);
  if (!hasRawObj && !hasFieldInputs) {
    return { ok: true, hasInput: false, next: existing ?? null };
  }

  if (hasRawObj && body.tierLabels === null && !hasFieldInputs) {
    return { ok: true, hasInput: true, next: null };
  }

  let base: ValidatedTierLabels = { ...(existing ?? {}) };
  if (hasRawObj) {
    const validated = validateTierLabelsRecord(body.tierLabels);
    if (!validated.ok) return validated;
    base = { ...(validated.value ?? {}) };
  }

  for (const key of VALID_TIER_LABEL_KEYS) {
    const rawField = body[`tierLabel_${key}`];
    if (rawField === undefined) continue;
    const trimmed = String(rawField).trim();
    if (weightedTextLength(trimmed) > TIER_LABEL_MAX_WEIGHT) {
      return {
        ok: false,
        error: `Tier label for "${key}" must be at most ${TIER_LABEL_MAX} CJK / ${TIER_LABEL_MAX_WEIGHT} ASCII characters`,
      };
    }
    if (trimmed) base[key] = trimmed;
    else delete base[key];
  }

  return { ok: true, hasInput: true, next: Object.keys(base).length ? base : null };
}

export function isContentBodyLimitPath(path: string): boolean {
  return (
    path === '/api/articles' ||
    path.startsWith('/api/articles/') ||
    path === '/api/rss' ||
    path.startsWith('/api/rss/') ||
    path === '/api/blogs/sync-rss' ||
    path === '/write/publish' ||
    path === '/write/preview' ||
    /^\/@[^/]+\/blog(?:\/.*)?$/.test(path) ||
    /^\/articles\/[^/]+\/edit$/.test(path) ||
    path === '/settings/rss-sync'
  );
}

export function isImportBodyLimitPath(path: string): boolean {
  return path === '/api/me/import' || path === '/api/me/sync/push' || path === '/api/import';
}

function respondPayloadTooLarge(c: Context, maxBytes: number) {
  const path = c.req.path;
  const ct = (c.req.header('content-type') || '').toLowerCase();
  const accept = (c.req.header('accept') || '').toLowerCase();
  if (
    path.startsWith('/api/') ||
    ct.includes('application/json') ||
    accept.includes('application/json') ||
    c.req.header('x-requested-with') === 'fetch'
  ) {
    return c.json({ error: 'payload_too_large', maxBytes }, 413);
  }
  return c.text('Payload Too Large', 413);
}

export function createBodyLimitMiddleware(opts?: { skipExternalApi?: boolean }): MiddlewareHandler {
  const standardLimit = bodyLimit({
    maxSize: BODY_LIMIT_DEFAULT_BYTES,
    onError: c => respondPayloadTooLarge(c, BODY_LIMIT_DEFAULT_BYTES),
  });
  const contentLimit = bodyLimit({
    maxSize: BODY_LIMIT_CONTENT_BYTES,
    onError: c => respondPayloadTooLarge(c, BODY_LIMIT_CONTENT_BYTES),
  });
  const importLimit = bodyLimit({
    maxSize: BODY_LIMIT_IMPORT_BYTES,
    onError: c => respondPayloadTooLarge(c, BODY_LIMIT_IMPORT_BYTES),
  });

  return async (c, next) => {
    const method = c.req.method;
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      return next();
    }
    if (opts?.skipExternalApi && c.req.path.startsWith('/api/') && !c.req.path.startsWith('/api/auth/')) {
      return next();
    }
    if (isImportBodyLimitPath(c.req.path)) return importLimit(c, next);
    return isContentBodyLimitPath(c.req.path) ? contentLimit(c, next) : standardLimit(c, next);
  };
}
