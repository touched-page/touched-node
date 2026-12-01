/**
 * Shared text helpers for unified notes & long-form essays (`随笔`).
 * Ensures titleless notes render cleanly everywhere without fake "Untitled" headings
 * and produce valid non-empty RSS `<title>` / `<title>` tag excerpts.
 */

export function stripArticlePlainText(markdown = ''): string {
  return markdown
    .replace(/<touched-work-card\b[\s\S]*?<\/touched-work-card\s*>/gi, ' ')
    .replace(/<script\b[^>]*\bsrc=["'][^"']*\/widgets\.js["'][^>]*>\s*<\/script\s*>/gi, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/^[#>\-*+\s]+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function decodeBasicEntities(raw = ''): string {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export function isTitlelessArticle(article: { title?: string | null }): boolean {
  return !decodeBasicEntities(article.title ?? '').trim();
}

export function deriveNoteExcerpt(
  article: { summary?: string | null; contentMarkdown?: string | null; body?: string | null },
  maxChars = 48,
): string {
  const source = article.contentMarkdown || article.body || article.summary || '';
  const plain = decodeBasicEntities(stripArticlePlainText(source));
  if (!plain) return '';
  const chars = Array.from(plain);
  return chars.length > maxChars ? `${chars.slice(0, maxChars).join('').trimEnd()}…` : plain;
}

export function resolveRssArticleTitle(
  article: { title?: string | null; summary?: string | null; contentMarkdown?: string | null; body?: string | null },
  fallback = 'Note',
): string {
  const cleanTitle = decodeBasicEntities(article.title ?? '').trim();
  if (cleanTitle) return cleanTitle;
  return deriveNoteExcerpt(article, 48) || fallback;
}

export function resolveArticleDisplayLabel(
  article: { title?: string | null; summary?: string | null; contentMarkdown?: string | null; body?: string | null },
  maxChars = 34,
  fallback = '',
): string {
  const cleanTitle = decodeBasicEntities(article.title ?? '').trim();
  if (cleanTitle) return cleanTitle;
  return deriveNoteExcerpt(article, maxChars) || fallback;
}
