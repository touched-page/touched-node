import { escapeHtml, type WorkCategory } from '@touched/widgets';
import type { DemoWork } from '../data.js';
import { cleanWorkTitle, getCategoryBadgeLabel, localizedCreator, localizedWorkTitle } from '../i18n.js';
import { sanitizeEditorialStatus } from './format-editorial.js';
import { splitReviewQuoteAndBody, truncateToVisualWeight } from './limits.js';
import {
  resolvePersonalCategory,
  resolvePersonalCreator,
  resolvePersonalReleaseYear,
  resolvePersonalSubtype,
  resolvePersonalTitle,
} from './personal-overlay.js';

export interface TierHoverStateInput {
  workTitle?: string;
  category?: WorkCategory;
  subtype?: string | null;
  statusText?: string;
  partContext?: string;
  summaryNote?: string;
  visibility?: 'public' | 'private';
  customTitle?: string;
  customCategory?: WorkCategory;
  customSubtype?: string | null;
  customCreator?: string | null;
  customReleaseYear?: number | null;
}

export interface TierHoverAttrsInput {
  work?: DemoWork;
  state?: TierHoverStateInput | null;
  isOwner: boolean;
  tier?: number | string;
  tierLabel?: string;
  contextNote?: string;
  allowStateNote?: boolean;
}

export function buildTierHoverMeta(
  work: DemoWork | undefined,
  category: WorkCategory,
  subtype?: string | null,
  state?: TierHoverStateInput | null,
): string {
  const catLabel = getCategoryBadgeLabel(category, subtype).trim();
  const creatorLabel = (resolvePersonalCreator(state ?? undefined, work, work ? localizedCreator(work) : undefined) || '').trim();
  const yearNum = resolvePersonalReleaseYear(state ?? undefined, work);
  const yearLabel = yearNum ? String(yearNum) : '';
  return [catLabel, creatorLabel, yearLabel]
    .map(part => part.trim())
    .filter(Boolean)
    .join(' · ');
}

export function formatTierHoverNote(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const firstLine = splitReviewQuoteAndBody(trimmed).quote || trimmed.replace(/\s+/g, ' ').trim();
  return truncateToVisualWeight(firstLine, 220).text;
}

export function buildTierHoverAttrs(input: TierHoverAttrsInput): string {
  const { work, state, isOwner, tier, tierLabel, contextNote, allowStateNote = true } = input;
  const fullTitle = (work ? localizedWorkTitle(work) : '') || state?.workTitle || work?.primaryTitle || '';
  const title = resolvePersonalTitle(state ?? undefined, cleanWorkTitle(fullTitle));
  const effCat = resolvePersonalCategory(state ?? undefined, work);
  const effSubtype = resolvePersonalSubtype(state ?? undefined, work);
  const meta = buildTierHoverMeta(work, effCat, effSubtype, state);
  const canExposeState = isOwner || state?.visibility !== 'private';
  const status = canExposeState
    ? (sanitizeEditorialStatus(state?.statusText) || sanitizeEditorialStatus(state?.partContext))
    : '';
  const rawNote = (contextNote || '').trim()
    ? contextNote
    : (allowStateNote && canExposeState ? state?.summaryNote : '');
  const note = formatTierHoverNote(rawNote);

  const attrs = [
    'data-tier-hover-item="1"',
    `data-tier-hover-title="${escapeHtml(title)}"`,
  ];
  if (tier !== undefined && tier !== '') attrs.push(`data-tier-hover-tier="${escapeHtml(String(tier))}"`);
  if (tierLabel) attrs.push(`data-tier-hover-tier-label="${escapeHtml(tierLabel)}"`);
  if (meta) attrs.push(`data-tier-hover-meta="${escapeHtml(meta)}"`);
  if (status) attrs.push(`data-tier-hover-status="${escapeHtml(status)}"`);
  if (note) attrs.push(`data-tier-hover-note="${escapeHtml(note)}"`);
  return attrs.join(' ');
}
