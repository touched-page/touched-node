import { escapeHtml } from '@touched/widgets';
import type { DemoSourceRef, DemoWork } from '../data.js';
import {
  cleanWorkTitle,
  getCategoryBadgeLabel,
  getSubtypeLabel,
  localizedCreator,
  localizedWorkTitle,
  t,
} from '../i18n.js';
import { isAdultNamespace } from '../utils/nsfw.js';
import { parseCustomCategory, parseCustomCreator, parseCustomSubtype } from '../utils/personal-overlay.js';
import {
  filterOwnerVisibleSourceRefs,
  renderSourceBadgeSvg,
  resolveSourceBadge,
  type ResolvedSourceBadge,
} from '../utils/verified-sources.js';
import { getSourcePlatformName } from './space-library.view.js';
import { sanitizeSourceCoverUrl } from './work-edit-sources.js';

export type MetaQuickPickField = 'title' | 'category' | 'subtype' | 'creator' | 'releaseYear' | 'backdropUrl';

export interface MetaQuickPickCandidate {
  value: string;
  displayValue: string;
  namespace: string;
  platformName: string;
  badge: ResolvedSourceBadge['badge'];
  isNsfwSource?: boolean;
}

export type SourceMetadataCandidatesMap = Record<MetaQuickPickField, MetaQuickPickCandidate[]>;

export type SourceRefWithMeta = DemoSourceRef & {
  createdByUserId?: string | null;
};

const YEAR_MIN = 1800;
const YEAR_MAX = 2100;

function parseValidReleaseYear(raw: unknown): string {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= YEAR_MIN && raw <= YEAR_MAX) {
    return String(raw);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (/^\d{4}$/.test(trimmed)) {
      const n = Number(trimmed);
      if (n >= YEAR_MIN && n <= YEAR_MAX) return String(n);
    }
  }
  return '';
}

function shouldShowFieldCandidates(
  candidates: MetaQuickPickCandidate[],
  globalMatches: (cand: MetaQuickPickCandidate) => boolean,
): MetaQuickPickCandidate[] {
  if (candidates.length >= 2) return candidates;
  if (candidates.length === 1 && !globalMatches(candidates[0])) return candidates;
  return [];
}

export function extractSourceMetadataCandidates(
  sourceRefs: readonly SourceRefWithMeta[],
  work: DemoWork,
  options: { ownerUserId?: string | null; includeNsfwSources?: boolean } = {},
): SourceMetadataCandidatesMap {
  const visibleRefs =
    options.ownerUserId !== undefined
      ? filterOwnerVisibleSourceRefs(sourceRefs, options.ownerUserId)
      : sourceRefs;

  const byField: Record<MetaQuickPickField, Map<string, MetaQuickPickCandidate>> = {
    title: new Map(),
    category: new Map(),
    subtype: new Map(),
    creator: new Map(),
    releaseYear: new Map(),
    backdropUrl: new Map(),
  };

  for (const sr of visibleRefs) {
    const ns = (sr.namespace || '').trim().toLowerCase() || 'web';
    const resolved = resolveSourceBadge(sr);
    const platformName = getSourcePlatformName(ns, sr.canonicalUrl) || resolved.displayName || sr.label || sr.namespace;
    const isNsfwSource = isAdultNamespace(ns) || sr.isNsfw === true;

    const add = (field: MetaQuickPickField, key: string, value: string, displayValue = value) => {
      if (!key || !value || byField[field].has(key)) return;
      byField[field].set(key, {
        value,
        displayValue,
        namespace: ns,
        platformName,
        badge: resolved.badge,
        isNsfwSource,
      });
    };

    const rawTitle = (sr.extractedTitle || '').trim();
    if (rawTitle && rawTitle !== sr.canonicalUrl && !/^https?:\/\//i.test(rawTitle)) {
      add('title', rawTitle.toLowerCase(), rawTitle, rawTitle);
    }

    const cat = parseCustomCategory(sr.extractedCategory);
    if (cat) {
      add('category', cat, cat, getCategoryBadgeLabel(cat) || cat);
    }

    const sub = parseCustomSubtype(sr.extractedSubtype);
    if (sub) {
      const subLabel = getSubtypeLabel(sub) || sub;
      add('subtype', sub.toLowerCase(), sub, subLabel);
    }

    const creator = parseCustomCreator(sr.extractedCreator);
    if (creator) {
      add('creator', creator.toLowerCase(), creator, creator);
    }

    const yearStr = parseValidReleaseYear(sr.extractedReleaseYear);
    if (yearStr) {
      add('releaseYear', yearStr, yearStr, yearStr);
    }

    if (options.includeNsfwSources !== false || !isNsfwSource) {
      const safeBackdrop = sanitizeSourceCoverUrl(sr.extractedBackdropUrl);
      if (safeBackdrop) {
        add('backdropUrl', safeBackdrop, safeBackdrop, platformName);
      }
    }
  }

  const globalPrimaryTitle = (work.primaryTitle || '').trim().toLowerCase();
  const globalDisplayTitle = cleanWorkTitle(localizedWorkTitle(work) || work.primaryTitle || '').trim().toLowerCase();
  const globalCategory = (work.category || '').trim().toLowerCase();
  const globalSubtype = (work.subtype || '').trim().toLowerCase();
  const globalCreator = (localizedCreator(work) || work.creatorText || '').trim().toLowerCase();
  const globalYear = work.releaseYear && work.releaseYear > 0 ? String(work.releaseYear) : '';
  const globalBackdrop = (work.backdropUrl || '').trim();

  return {
    title: shouldShowFieldCandidates(
      [...byField.title.values()],
      (c) => {
        const lower = c.value.trim().toLowerCase();
        return lower === globalPrimaryTitle || lower === globalDisplayTitle;
      },
    ),
    category: shouldShowFieldCandidates(
      [...byField.category.values()],
      (c) => c.value.toLowerCase() === globalCategory,
    ),
    subtype: shouldShowFieldCandidates(
      [...byField.subtype.values()],
      (c) => c.value.toLowerCase() === globalSubtype,
    ),
    creator: shouldShowFieldCandidates(
      [...byField.creator.values()],
      (c) => c.value.trim().toLowerCase() === globalCreator,
    ),
    releaseYear: shouldShowFieldCandidates(
      [...byField.releaseYear.values()],
      (c) => c.value === globalYear,
    ),
    backdropUrl: shouldShowFieldCandidates(
      [...byField.backdropUrl.values()],
      (c) => c.value === globalBackdrop,
    ),
  };
}

export function renderMetaQuickPickChips(
  field: MetaQuickPickField,
  candidates: readonly MetaQuickPickCandidate[],
  activeValue?: string | null,
): string {
  if (!candidates.length) return '';
  const activeTrim = (activeValue ?? '').trim();
  const activeLower = activeTrim.toLowerCase();

  const chipsHtml = candidates
    .map((cand) => {
      const isActive = Boolean(
        activeTrim &&
          (field === 'subtype' || field === 'category'
            ? activeLower === cand.value.toLowerCase()
            : activeTrim === cand.value),
      );
      const ariaLabel =
        field === 'backdropUrl'
          ? t('workEdit.quickPickBackdropAria', { source: cand.platformName })
          : t('workEdit.quickPickAria', { source: cand.platformName, value: cand.displayValue });
      const badgeSvg = renderSourceBadgeSvg(cand.badge, { size: 14, className: 'pn-meta-quick-badge-svg' });
      return `<button type="button" class="pn-meta-quick-chip${isActive ? ' is-active' : ''}" aria-pressed="${isActive ? 'true' : 'false'}" data-meta-quick-pick-field="${field}" data-meta-quick-pick-value="${escapeHtml(cand.value)}" data-meta-quick-pick-ns="${escapeHtml(cand.namespace)}" title="${escapeHtml(ariaLabel)}" aria-label="${escapeHtml(ariaLabel)}"><span class="pn-meta-quick-badge" aria-hidden="true">${badgeSvg}</span><span class="pn-meta-quick-val">${escapeHtml(cand.displayValue)}</span></button>`;
    })
    .join('');

  return `<div class="pn-meta-quick-pick" data-meta-quick-pick="${field}" role="group" aria-label="${escapeHtml(t('workEdit.quickPickGroupAria'))}">${chipsHtml}</div>`;
}
