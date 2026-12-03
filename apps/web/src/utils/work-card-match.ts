import { parseWorkCards, type ParsedWorkCard } from '../site-rules/index.js';
import type { DemoWork } from '../data/types.js';

function normalizeUrlBase(raw?: string | null): string {
  return (raw || '').trim().split(/[?#]/)[0].replace(/\/+$/, '').toLowerCase();
}

function isLocalOrPlatformWorkUrl(raw?: string | null): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/works/')) return true;
  try {
    const host = new URL(trimmed).hostname.toLowerCase();
    return host === 'touched.page' || host.endsWith('.touched.page') || host === 'localhost' || host === '127.0.0.1';
  } catch (error) {
    console.warn('[touched.page] Invalid URL while checking work path host:', error);
    return false;
  }
}

export function extractWorkKeyFromCardUrl(rawUrl?: string | null): string | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed, 'https://touched.page');
    const match = /^\/works\/([^/?#]+)\/?$/i.exec(parsed.pathname);
    return match ? decodeURIComponent(match[1]) : null;
  } catch (error) {
    console.warn('[touched.page] Invalid work card URL:', error);
    return null;
  }
}

export function collectInlineWorkCardKeys(markdown: string): string[] {
  if (!markdown || !/<touched-work-card\b/i.test(markdown)) return [];
  const keys = new Set<string>();
  for (const card of parseWorkCards(markdown)) {
    const workId = (card['work-id'] || '').trim();
    if (workId) keys.add(workId);
    const fromWorkUrl = extractWorkKeyFromCardUrl(card['work-url']);
    if (fromWorkUrl) keys.add(fromWorkUrl);
    const fromDiscussUrl = extractWorkKeyFromCardUrl(card['discuss-url']);
    if (fromDiscussUrl) keys.add(fromDiscussUrl);
  }
  return [...keys];
}

function lookupWorkByKey(
  rawKey: string | null | undefined,
  worksMap: Record<string, DemoWork>,
  allWorks: DemoWork[],
  workKeyAliases?: Record<string, string>,
): DemoWork | undefined {
  const key = (rawKey || '').trim();
  if (!key) return undefined;
  const aliased = workKeyAliases?.[key] ?? key;
  if (Object.hasOwn(worksMap, aliased)) return worksMap[aliased];
  if (Object.hasOwn(worksMap, key)) return worksMap[key];
  return allWorks.find(w => w.id === aliased || w.id === key);
}

export function resolveWorkForCard(
  card: ParsedWorkCard,
  worksMap: Record<string, DemoWork>,
  workKeyAliases?: Record<string, string>,
): DemoWork | undefined {
  const allWorks = Object.values(worksMap);

  // (a) Exact work-id (work.id / publicId / alias)
  const byWorkId = lookupWorkByKey(card['work-id'], worksMap, allWorks, workKeyAliases);
  if (byWorkId) return byWorkId;

  // (b) /works/<slugOrId> extracted from work-url (when platform/local) or discuss-url
  const workUrlSlug = extractWorkKeyFromCardUrl(card['work-url']);
  if (workUrlSlug && isLocalOrPlatformWorkUrl(card['work-url'])) {
    const bySlug = lookupWorkByKey(workUrlSlug, worksMap, allWorks, workKeyAliases);
    if (bySlug) return bySlug;
  }
  const discussSlug = extractWorkKeyFromCardUrl(card['discuss-url']);
  if (discussSlug) {
    const byDiscuss = lookupWorkByKey(discussSlug, worksMap, allWorks, workKeyAliases);
    if (byDiscuss) return byDiscuss;
  }

  // (c) Canonical source URL or namespace:externalId match in work.sourceRefs
  const targetUrl = normalizeUrlBase(card['work-url']);
  const ns = (card.namespace || '').trim().toLowerCase();
  const extId = (card['external-id'] || '').trim();
  if (targetUrl || (ns && extId)) {
    const bySource = allWorks.find(w =>
      w.sourceRefs.some(sr => {
        if (ns && extId && sr.namespace.toLowerCase() === ns && sr.externalId === extId) return true;
        if (!targetUrl) return false;
        const canonical = normalizeUrlBase(sr.canonicalUrl);
        return Boolean(canonical && (targetUrl === canonical || targetUrl.startsWith(`${canonical}/`)));
      }),
    );
    if (bySource) return bySource;
  }

  // Fallback for non-platform/self-hosted /works/<slugOrId> URLs when not matched by sourceRefs
  if (workUrlSlug) {
    const byCustomOriginSlug = lookupWorkByKey(workUrlSlug, worksMap, allWorks, workKeyAliases);
    if (byCustomOriginSlug) return byCustomOriginSlug;
  }

  // (d) Title / alias match
  const cardTitle = (card['work-title'] || '').trim();
  if (!cardTitle) return undefined;
  const exactTitleMatch = allWorks.find(w =>
    [w.primaryTitle, ...Object.values(w.titlesI18n ?? {}).flat()].includes(cardTitle),
  );
  if (exactTitleMatch) return exactTitleMatch;
  const lowerCardTitle = cardTitle.toLowerCase();
  return allWorks.find(w =>
    [w.primaryTitle, ...Object.values(w.titlesI18n ?? {}).flat()].some(
      t => typeof t === 'string' && t.trim().toLowerCase() === lowerCardTitle,
    ),
  );
}
