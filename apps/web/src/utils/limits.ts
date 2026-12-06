import type { Context, MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import {
  codePointLength,
  getFirstReviewLine,
  REVIEW_NOTE_MAX,
  REVIEW_NOTE_MAX_WEIGHT,
  REVIEW_QUOTE_MAX_WEIGHT,
  truncateToVisualWeight,
  weightedTextLength,
} from '@touched/shared';

export {
  API_KEY_NAME_MAX,
  API_KEYS_MAX_ACTIVE,
  BIO_MAX,
  BIO_MAX_LEN,
  codePointLength,
  COMMENT_BODY_MAX,
  DISPLAY_NAME_MAX,
  DISPLAY_NAME_MAX_LEN,
  DISPLAY_NAME_MAX_WEIGHT,
  getFirstReviewLine,
  HANDLE_MAX_LEN,
  HANDLE_MIN_LEN,
  HANDLE_RE,
  isWithinCodePoints,
  isWithinUrlLimit,
  isWithinWeightedLength,
  parseValidatedTierLabelsInput,
  POST_CONTENT_HTML_MAX,
  POST_MARKDOWN_MAX,
  POST_SUMMARY_MAX,
  POST_TITLE_MAX,
  REVIEW_NOTE_MAX,
  REVIEW_NOTE_MAX_WEIGHT,
  REVIEW_QUOTE_MAX_CJK,
  REVIEW_QUOTE_MAX_WEIGHT,
  SORT_TITLE_MAX,
  STATUS_TEXT_MAX,
  STATUS_TEXT_MAX_LEN,
  TAG_MAX_LEN,
  TAGS_MAX_COUNT,
  TIER_LABEL_MAX,
  TIER_LABEL_MAX_WEIGHT,
  TOPIC_CONTEXT_NOTE_MAX,
  TOPIC_DESC_MAX,
  TOPIC_DESC_MAX_LEN,
  TOPIC_MAX_COUNT,
  TOPIC_NOTE_MAX_LEN,
  TOPIC_TITLE_MAX,
  TOPIC_TITLE_MAX_LEN,
  TOPICS_MAX_COUNT,
  truncateByWeight,
  truncateCodePoints,
  truncateToVisualWeight,
  URL_MAX,
  URL_MAX_LEN,
  VALID_TIER_LABEL_KEYS,
  validateTierLabelsRecord,
  weightedTextLength,
  WORK_TITLE_MAX,
  type ValidatedTierLabels,
  type ValidTierLabelKey,
} from '@touched/shared';

export const BODY_LIMIT_DEFAULT_BYTES = 256 * 1024;
export const BODY_LIMIT_CONTENT_BYTES = 512 * 1024;
export const BODY_LIMIT_IMPORT_BYTES = 2 * 1024 * 1024;

export interface SplitReviewResult {
  quote: string;
  quoteTruncated: boolean;
  body: string;
  isLongSinglePara: boolean;
}

/**
 * Normalizes a review/note string for multi-line preview surfaces:
 * converts `\r\n?` -> `\n`, trims each line, and drops blank lines
 * while preserving single line breaks.
 */
export function normalizePreviewMultilineNote(raw?: string | null): string {
  const normalized = String(raw ?? '').replace(/\r\n?/g, '\n');
  if (!normalized.trim()) return '';
  return normalized
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .join('\n');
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

export type DiscoverReviewDensity = 'rating' | 'compact' | 'full';

export interface DiscoverReviewDensityMetrics {
  density: DiscoverReviewDensity;
  estimatedLines: number;
  hasBody: boolean;
  split: SplitReviewResult;
}

/**
 * Deterministic SSR + client density classifier for Home / Discover review cards.
 * Estimates desktop visual lines using weightedTextLength (CJK=2, ASCII=1):
 * - 0 chars -> 'rating'
 * - 1..3 estimated lines without expand trigger -> 'compact'
 * - >= 4 estimated lines or triggers expand -> 'full'
 */
export function estimateDiscoverReviewDensity(
  summaryNote: string | null | undefined,
  hasExpand?: boolean,
): DiscoverReviewDensityMetrics {
  const raw = String(summaryNote ?? '').trim();
  const split = splitReviewQuoteAndBody(raw);
  if (!raw || (!split.quote && !split.body)) {
    return { density: 'rating', estimatedLines: 0, hasBody: false, split };
  }
  const quoteLines = split.quote ? Math.ceil(weightedTextLength(split.quote) / 60) : 0;
  const bodyLines = split.body
    ? split.body
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean)
        .reduce((sum, line) => sum + Math.max(1, Math.ceil(weightedTextLength(line) / 72)), 0)
    : 0;
  const estimatedLines = quoteLines + bodyLines;
  const triggersExpand = hasExpand !== undefined ? hasExpand : shouldClampCardReview(raw, split);
  const density: DiscoverReviewDensity = triggersExpand || estimatedLines >= 4 ? 'full' : 'compact';
  return {
    density,
    estimatedLines,
    hasBody: Boolean(split.body),
    split,
  };
}

export function classifyDiscoverReviewDensity(
  summaryNote: string | null | undefined,
  hasExpand?: boolean,
): DiscoverReviewDensity {
  return estimateDiscoverReviewDensity(summaryNote, hasExpand).density;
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
