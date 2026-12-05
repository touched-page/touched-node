import { escapeHtml } from '@touched/widgets';
import type { DemoSourceRef, DemoWork, WorkEditCommunityCandidates } from '../data.js';
import {
  cleanWorkTitle,
  getCategoryBadgeLabel,
  getSubtypeLabel,
  localizedCreator,
  localizedWorkTitle,
  t,
} from '../i18n.js';
import { parseCustomCategory, parseCustomCreator, parseCustomSubtype } from '../utils/personal-overlay.js';
import {
  filterOwnerVisibleSourceRefs,
  renderSourceBadgeSvg,
  resolveSourceBadge,
  type ResolvedSourceBadge,
} from '../utils/verified-sources.js';
import {
  cleanWorkAliasTitle,
  formatAliasLocaleBadge,
  getWorkDisplayTitles,
  isPlaceholderWorkTitle,
} from '../utils/work-titles.js';
import { getSourcePlatformName } from './space-library.view.js';

export type MetaQuickPickField = 'title' | 'category' | 'subtype' | 'creator' | 'releaseYear';

export interface MetaQuickPickSourceBadge {
  namespace: string;
  platformName: string;
  badge: ResolvedSourceBadge['badge'];
}

export interface MetaQuickPickCandidate {
  value: string;
  displayValue: string;
  kind: 'source' | 'community';
  sources: MetaQuickPickSourceBadge[];
  localeBadge?: string;
}

export type SourceMetadataCandidatesMap = Record<MetaQuickPickField, MetaQuickPickCandidate[]>;

export type SourceRefWithMeta = DemoSourceRef & {
  createdByUserId?: string | null;
};

const YEAR_MIN = 1800;
const YEAR_MAX = 2100;

function normalizeMetaTextKey(raw?: string | null): string {
  return (raw ?? '')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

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

function resolveVisibleFieldCandidates(
  sourceCandidates: MetaQuickPickCandidate[],
  communityCandidates: MetaQuickPickCandidate[],
  globalKeys: ReadonlyArray<string>,
  keyOf: (cand: MetaQuickPickCandidate) => string,
): MetaQuickPickCandidate[] {
  if (communityCandidates.length > 0) {
    return [...sourceCandidates, ...communityCandidates];
  }
  if (sourceCandidates.length >= 2) {
    return sourceCandidates;
  }
  if (sourceCandidates.length === 1) {
    const nonEmptyGlobal = globalKeys.filter(Boolean);
    const candKey = keyOf(sourceCandidates[0]);
    if (nonEmptyGlobal.length > 0 && candKey && !nonEmptyGlobal.includes(candKey)) {
      return sourceCandidates;
    }
  }
  return [];
}

export function extractSourceMetadataCandidates(
  sourceRefs: readonly SourceRefWithMeta[],
  work: DemoWork,
  options: {
    ownerUserId?: string | null;
    communityCandidates?: WorkEditCommunityCandidates | null;
  } = {},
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
  };

  const addSource = (
    field: MetaQuickPickField,
    key: string,
    value: string,
    displayValue: string,
    sourceBadge: MetaQuickPickSourceBadge,
  ) => {
    if (!key || !value) return;
    const existing = byField[field].get(key);
    if (existing) {
      if (!existing.sources.some(s => s.namespace === sourceBadge.namespace)) {
        existing.sources.push(sourceBadge);
      }
      return;
    }
    byField[field].set(key, {
      value,
      displayValue,
      kind: 'source',
      sources: [sourceBadge],
    });
  };

  for (const sr of visibleRefs) {
    const ns = (sr.namespace || '').trim().toLowerCase() || 'web';
    const resolved = resolveSourceBadge(sr);
    const platformName = getSourcePlatformName(ns, sr.canonicalUrl) || resolved.displayName || sr.label || sr.namespace;
    const sourceBadge: MetaQuickPickSourceBadge = { namespace: ns, platformName, badge: resolved.badge };

    const addCleanTitle = (raw?: string | null) => {
      const cleaned = cleanWorkAliasTitle(raw);
      if (!cleaned || cleaned === sr.canonicalUrl || isPlaceholderWorkTitle(cleaned, ns, sr.externalId)) return;
      addSource('title', normalizeMetaTextKey(cleaned), cleaned, cleaned, sourceBadge);
    };
    addCleanTitle(sr.extractedTitle);
    if (sr.extractedLocalizedTitles) {
      for (const item of getWorkDisplayTitles(sr.extractedLocalizedTitles)) {
        addCleanTitle(item.title);
      }
    }

    const cat = parseCustomCategory(sr.extractedCategory);
    if (cat) {
      addSource('category', cat, cat, getCategoryBadgeLabel(cat) || cat, sourceBadge);
    }

    const sub = parseCustomSubtype(sr.extractedSubtype);
    if (sub) {
      const subLabel = getSubtypeLabel(sub) || sub;
      addSource('subtype', normalizeMetaTextKey(sub), sub, subLabel, sourceBadge);
    }

    const creator = parseCustomCreator(sr.extractedCreator);
    if (creator) {
      addSource('creator', normalizeMetaTextKey(creator), creator, creator, sourceBadge);
    }

    const yearStr = parseValidReleaseYear(sr.extractedReleaseYear);
    if (yearStr) {
      addSource('releaseYear', yearStr, yearStr, yearStr, sourceBadge);
    }
  }

  // Surface canonical localized display titles (NEVER search aliases) that aren't already listed by a source ref.
  for (const item of getWorkDisplayTitles(work.titlesI18n)) {
    const cleaned = cleanWorkAliasTitle(item.title);
    if (!cleaned || isPlaceholderWorkTitle(cleaned)) continue;
    const key = normalizeMetaTextKey(cleaned);
    if (!key || byField.title.has(key)) continue;
    byField.title.set(key, {
      value: cleaned,
      displayValue: cleaned,
      kind: 'source',
      sources: [],
      localeBadge: formatAliasLocaleBadge(item.locale),
    });
  }

  const comm = options.communityCandidates;
  const communityTitle: MetaQuickPickCandidate[] = [];
  for (const rawTitle of comm?.title ?? []) {
    const val = rawTitle.trim();
    const key = normalizeMetaTextKey(val);
    if (!val || !key || byField.title.has(key)) continue;
    communityTitle.push({ value: val, displayValue: val, kind: 'community', sources: [] });
  }

  const communityCategory: MetaQuickPickCandidate[] = [];
  for (const rawCat of comm?.category ?? []) {
    const cat = parseCustomCategory(rawCat);
    if (!cat || byField.category.has(cat)) continue;
    communityCategory.push({
      value: cat,
      displayValue: getCategoryBadgeLabel(cat) || cat,
      kind: 'community',
      sources: [],
    });
  }

  const communitySubtype: MetaQuickPickCandidate[] = [];
  for (const rawSub of comm?.subtype ?? []) {
    const sub = parseCustomSubtype(rawSub);
    const key = sub ? normalizeMetaTextKey(sub) : '';
    if (!sub || !key || byField.subtype.has(key)) continue;
    communitySubtype.push({
      value: sub,
      displayValue: getSubtypeLabel(sub) || sub,
      kind: 'community',
      sources: [],
    });
  }

  const communityYear: MetaQuickPickCandidate[] = [];
  for (const rawYear of comm?.releaseYear ?? []) {
    const yearStr = parseValidReleaseYear(rawYear);
    if (!yearStr || byField.releaseYear.has(yearStr)) continue;
    communityYear.push({ value: yearStr, displayValue: yearStr, kind: 'community', sources: [] });
  }

  const globalPrimaryTitleKey = normalizeMetaTextKey(cleanWorkAliasTitle(work.primaryTitle) || work.primaryTitle);
  const globalDisplayTitleKey = normalizeMetaTextKey(cleanWorkTitle(localizedWorkTitle(work) || work.primaryTitle || ''));
  const globalCategoryKey = (work.category || '').trim().toLowerCase();
  const globalSubtypeKey = normalizeMetaTextKey(work.subtype);
  const globalCreatorKey = normalizeMetaTextKey(localizedCreator(work) || work.creatorText);
  const globalYearKey = work.releaseYear && work.releaseYear > 0 ? String(work.releaseYear) : '';

  return {
    title: resolveVisibleFieldCandidates(
      [...byField.title.values()],
      communityTitle,
      [globalPrimaryTitleKey, globalDisplayTitleKey],
      c => normalizeMetaTextKey(c.value),
    ),
    category: resolveVisibleFieldCandidates(
      [...byField.category.values()],
      communityCategory,
      [globalCategoryKey],
      c => c.value.toLowerCase(),
    ),
    subtype: resolveVisibleFieldCandidates(
      [...byField.subtype.values()],
      communitySubtype,
      [globalSubtypeKey],
      c => normalizeMetaTextKey(c.value),
    ),
    // Creator strictly excludes blind community aggregation — multi-source snapshots only!
    creator: resolveVisibleFieldCandidates(
      [...byField.creator.values()],
      [],
      [globalCreatorKey],
      c => normalizeMetaTextKey(c.value),
    ),
    releaseYear: resolveVisibleFieldCandidates(
      [...byField.releaseYear.values()],
      communityYear,
      [globalYearKey],
      c => c.value,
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
  const activeKey = normalizeMetaTextKey(activeTrim);
  const sep = t('workEdit.quickPickSourceSep');
  const communityBadgeLabel = t('workEdit.communityBadge');

  const chipsHtml = candidates
    .map(cand => {
      const isActive = Boolean(
        activeTrim &&
          (field === 'subtype' || field === 'category'
            ? activeTrim.toLowerCase() === cand.value.toLowerCase()
            : activeKey === normalizeMetaTextKey(cand.value)),
      );
      if (cand.kind === 'community') {
        const ariaLabel = t('workEdit.quickPickCommunityAria', { value: cand.displayValue });
        return `<button type="button" class="pn-meta-quick-chip is-community${isActive ? ' is-active' : ''}" aria-pressed="${isActive ? 'true' : 'false'}" data-meta-quick-pick-field="${field}" data-meta-quick-pick-value="${escapeHtml(cand.value)}" data-meta-quick-pick-source="community" title="${escapeHtml(ariaLabel)}" aria-label="${escapeHtml(ariaLabel)}"><span class="pn-meta-community-badge" aria-hidden="true">${escapeHtml(communityBadgeLabel)}</span><span class="pn-meta-quick-val">${escapeHtml(cand.displayValue)}</span></button>`;
      }
      const sourceNames = cand.sources.map(s => s.platformName).join(sep) || cand.localeBadge || '';
      const ariaLabel = t('workEdit.quickPickAria', { source: sourceNames, value: cand.displayValue });
      const nsList = cand.sources.map(s => s.namespace).join(',');
      const prefixHtml = cand.sources.length > 0
        ? `<span class="pn-meta-quick-badges" aria-hidden="true">${cand.sources
            .slice(0, 4)
            .map(s => renderSourceBadgeSvg(s.badge, { size: 14, className: 'pn-meta-quick-badge-svg' }))
            .join('')}</span>`
        : cand.localeBadge
          ? `<span class="pn-meta-locale-badge" aria-hidden="true">${escapeHtml(cand.localeBadge)}</span>`
          : '';
      return `<button type="button" class="pn-meta-quick-chip${isActive ? ' is-active' : ''}" aria-pressed="${isActive ? 'true' : 'false'}" data-meta-quick-pick-field="${field}" data-meta-quick-pick-value="${escapeHtml(cand.value)}" data-meta-quick-pick-ns="${escapeHtml(nsList)}" title="${escapeHtml(ariaLabel)}" aria-label="${escapeHtml(ariaLabel)}">${prefixHtml}<span class="pn-meta-quick-val">${escapeHtml(cand.displayValue)}</span></button>`;
    })
    .join('');

  return `<div class="pn-meta-quick-pick" data-meta-quick-pick="${field}" role="group" aria-label="${escapeHtml(t('workEdit.quickPickGroupAria'))}">${chipsHtml}</div>`;
}
