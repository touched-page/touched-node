import { extractFromHtmlAndUrl, STARTER_RULE_PACK } from '../site-rules/index.js';
import type { DemoWork } from '../data/types.js';
import { truncateCodePoints, URL_MAX, WORK_TITLE_MAX } from './limits.js';

export interface ParsedSharePayload {
  url: string;
  title: string;
  rawText: string;
}

const URL_FIND_RE = /https?:\/\/[^\s<>"'`\u3000，。！？；：、》」』】〉）…《「『【〈（]+/gi;
const TRAILING_PUNCT_RE = /[.,;:!?'"，。！？；：、》」』】〉）\])}>…]+$/;

function trimBalancedTrailingPunctuation(raw: string): string {
  let candidate = raw.trim();
  while (candidate.length > 0) {
    const last = candidate[candidate.length - 1];
    if (last === ')' || last === ']') {
      const open = last === ')' ? '(' : '[';
      const openCount = [...candidate].filter(ch => ch === open).length;
      const closeCount = [...candidate].filter(ch => ch === last).length;
      if (closeCount > openCount) {
        candidate = candidate.slice(0, -1);
        continue;
      }
      break;
    }
    if (TRAILING_PUNCT_RE.test(last)) {
      candidate = candidate.slice(0, -1);
      continue;
    }
    break;
  }
  return candidate;
}

export function extractFirstHttpUrl(raw: string | undefined): string {
  if (!raw) return '';
  const matches = raw.match(URL_FIND_RE);
  if (!matches) return '';
  for (const match of matches) {
    const cleaned = trimBalancedTrailingPunctuation(match);
    if (!cleaned || cleaned.length > URL_MAX) continue;
    try {
      const parsed = new URL(cleaned);
      if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && !parsed.username && !parsed.password) {
        return parsed.href;
      }
    } catch (error) {
      console.warn('[touched.page] Ignored invalid shared URL candidate:', error);
    }
  }
  return '';
}

function cleanFallbackTitle(raw: string, extractedUrl: string): string {
  let text = raw || '';
  if (extractedUrl) {
    text = text.replace(extractedUrl, ' ');
  }
  text = text
    .replace(URL_FIND_RE, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–—|·:：,，/()（）[\]【】。；！？]+|[\s\-–—|·:：,，/()（）[\]【】。；！？]+$/g, '')
    .trim();
  return truncateCodePoints(text, WORK_TITLE_MAX);
}

/**
 * Pure parser for Web Share Target GET params (?title=...&text=...&url=...).
 * Never performs any network request.
 */
export function parseShareTargetQuery(input: {
  title?: string;
  text?: string;
  url?: string;
}): ParsedSharePayload {
  const rawUrl = (input.url || '').trim();
  const rawText = (input.text || '').trim();
  const rawTitle = (input.title || '').trim();

  const url =
    extractFirstHttpUrl(rawUrl) ||
    extractFirstHttpUrl(rawText) ||
    extractFirstHttpUrl(rawTitle);

  const fromTitle = cleanFallbackTitle(rawTitle, url);
  const fromText = cleanFallbackTitle(rawText, url);
  const title = fromTitle || fromText;

  return { url, title, rawText };
}

export function normalizeUrlForMatch(raw: string): string {
  try {
    const u = new URL(raw);
    u.hash = '';
    for (const key of [...u.searchParams.keys()]) {
      if (/^(utm_.+|fbclid|gclid|spm_id_from|from|ref)$/i.test(key)) {
        u.searchParams.delete(key);
      }
    }
    return u.href.replace(/\/+$/, '').toLowerCase();
  } catch (error) {
    console.warn('[touched.page] Could not normalize URL for match:', error);
    return raw.trim().replace(/\/+$/, '').toLowerCase();
  }
}

export function extractTouchedWorkKeyFromUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();
    if (host !== 'touched.page' && !host.endsWith('.touched.page') && host !== 'localhost' && host !== '127.0.0.1') {
      return null;
    }
    const m = /^\/works\/([^/?#]+)\/?$/.exec(parsed.pathname);
    return m ? decodeURIComponent(m[1]) : null;
  } catch (error) {
    console.warn('[touched.page] Invalid URL while checking touched.page work key:', error);
    return null;
  }
}

export async function inferMediaTypeFromUrlOnly(url: string): Promise<string> {
  if (!url) return 'game';
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (host === 'anilist.co' || host === 'www.anilist.co') {
      if (/^\/manga\/\d+/i.test(parsed.pathname)) return 'book';
      if (/^\/anime\/\d+/i.test(parsed.pathname)) return 'anime';
    }
    const ext = await extractFromHtmlAndUrl({ url, html: '', declarativeRules: STARTER_RULE_PACK.rules });
    if (ext.extractedSubtype === 'anime') return 'anime';
    if (ext.extractedCategory === 'book') return 'book';
    if (ext.extractedCategory === 'audio') return 'music';
    if (ext.extractedCategory === 'screen') return ext.namespace === 'bangumi' ? 'anime' : 'movie';
    if (ext.extractedCategory === 'game') return 'game';
  } catch (error) {
    console.warn('[touched.page] Failed to infer media type from shared URL:', error);
  }
  return 'game';
}

export function workMatchesSourceUrl(
  work: DemoWork,
  url: string,
  extraction: { namespace: string; externalId: string; canonicalUrl: string },
): boolean {
  const normRaw = normalizeUrlForMatch(url);
  const normCanon = normalizeUrlForMatch(extraction.canonicalUrl);
  const targetNs = extraction.namespace.toLowerCase();
  return work.sourceRefs.some(sr => {
    if (sr.namespace.toLowerCase() === targetNs && sr.externalId === extraction.externalId) return true;
    const srNorm = normalizeUrlForMatch(sr.canonicalUrl);
    return srNorm === normCanon || srNorm === normRaw;
  });
}
