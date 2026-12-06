import {
  filterPublicSourceRefs,
  isVerifiedSourceRef,
  resolveSourceBadge,
  type SourceRefLike,
} from '@touched/shared';
import { escapeHtml } from '@touched/widgets';
import {
  DEFAULT_UNVERIFIED_BADGE,
  renderClientSourceBadgeHelpers,
  renderSourceBadgeSvg,
} from './source-badge-icons.js';

export {
  AUTHORITATIVE_VERIFIED_SOURCES,
  filterPublicSourceRefs,
  getVerifiedSourceDisplayName,
  hasVerifiedWorkSource,
  isInternalManualSourceRef,
  isVerifiedSourceHost,
  isVerifiedSourceRef,
  isVerifiedSourceUrl,
  isVerifiedWorkSourceRef,
  matchesHostPattern,
  matchVerifiedSourceByHost,
  matchVerifiedSourceByNamespace,
  matchVerifiedSourceByUrl,
  parseSafeHttpHostname,
  passesPublicCatalogSourceGate,
  resolveSourceBadge,
  VERIFIED_SOURCE_ALL_NAMESPACES,
  VERIFIED_SOURCE_HOSTS,
  VERIFIED_SOURCE_NAMESPACES,
  VERIFIED_SOURCE_REGISTRY,
  type ResolvedSourceBadge,
  type SourceRefLike,
  type VerifiedSourceDefinition,
} from '@touched/shared';

export {
  DEFAULT_UNVERIFIED_BADGE,
  renderClientSourceBadgeHelpers,
  renderSourceBadgeSvg,
};

export function filterOwnerVisibleSourceRefs<T extends SourceRefLike>(
  refs: readonly T[],
  ownerUserId?: string | null,
): T[] {
  if (!ownerUserId) return filterPublicSourceRefs(refs);
  return refs.filter(ref => {
    if (ref.isPendingConsensus) return ref.createdByUserId === ownerUserId;
    return isVerifiedSourceRef(ref) || !ref.createdByUserId || ref.createdByUserId === ownerUserId;
  });
}

export interface SourcePillItem extends SourceRefLike {
  namespace: string;
  externalId: string;
  canonicalUrl: string;
  label?: string;
  extractedTitle?: string;
  extractedReleaseYear?: number;
  isPendingConsensus?: boolean;
}

export interface SourceRefNamespaceGroup<T extends SourceRefLike = SourceRefLike> {
  namespace: string;
  displayName: string;
  badge: ReturnType<typeof resolveSourceBadge>['badge'];
  verified: boolean;
  items: T[];
}

export function groupSourceRefsByNamespace<T extends SourceRefLike>(
  refs: readonly T[],
  options: { resolvePlatformName?: (ns: string, rawUrl?: string) => string | undefined } = {},
): SourceRefNamespaceGroup<T>[] {
  const groups = new Map<string, { group: SourceRefNamespaceGroup<T>; seenKeys: Set<string> }>();
  for (const sr of refs) {
    const resolved = resolveSourceBadge(sr);
    const nsKey = (resolved.verified ? resolved.namespace : (sr.namespace || resolved.namespace || 'web'))
      .trim()
      .toLowerCase() || 'web';
    const rawUrl = (sr.canonicalUrl || sr.url || '').trim();
    const extId = (sr.externalId || '').trim();
    const dedupKey = `${extId}::${rawUrl}`;
    const existing = groups.get(nsKey);
    if (existing) {
      if (!existing.seenKeys.has(dedupKey)) {
        existing.seenKeys.add(dedupKey);
        existing.group.items.push(sr);
      }
      continue;
    }
    const displayName =
      options.resolvePlatformName?.(nsKey, rawUrl || undefined) ||
      resolved.displayName ||
      (sr.label && sr.label !== sr.namespace ? sr.label : '') ||
      sr.namespace ||
      nsKey;
    groups.set(nsKey, {
      seenKeys: new Set([dedupKey]),
      group: {
        namespace: nsKey,
        displayName,
        badge: resolved.badge,
        verified: resolved.verified,
        items: [sr],
      },
    });
  }
  return [...groups.values()].map(entry => entry.group);
}

export function renderSourcePillHtml(
  sr: { namespace: string; externalId: string; canonicalUrl: string; label?: string; isPendingConsensus?: boolean },
  extraClass = '',
  options: { resolvedName?: string; pendingBadgeLabel?: string } = {},
): string {
  const ns = (sr.namespace || '').toLowerCase();
  const resolved = resolveSourceBadge(sr);
  const name = options.resolvedName || resolved.displayName || sr.label || sr.namespace;
  const icon = renderSourceBadgeSvg(resolved.badge);
  const fullRef = `${sr.namespace}:${sr.externalId}`;
  const baseTooltip = `${sr.label && sr.label !== sr.namespace ? sr.label : name} · ${sr.externalId}`;
  const pendingSuffix = sr.isPendingConsensus && options.pendingBadgeLabel ? ` (${options.pendingBadgeLabel})` : '';
  const tooltip = `${baseTooltip}${pendingSuffix}`;
  const pendingAttr = sr.isPendingConsensus ? ' data-source-pending="true"' : '';
  return `<a href="${escapeHtml(sr.canonicalUrl)}" target="_blank" rel="noopener noreferrer" class="pn-source-pill pn-source-icon-only${extraClass ? ' ' + extraClass : ''}" data-source-ns="${escapeHtml(ns)}" data-source-namespace="${escapeHtml(sr.namespace)}" data-source-id="${escapeHtml(sr.externalId)}" data-source-verified="${resolved.verified ? 'true' : 'false'}"${pendingAttr} title="${escapeHtml(tooltip)}" aria-label="${escapeHtml(tooltip)}">${icon}<span class="sr-only">${escapeHtml(fullRef)}</span></a>`;
}

export function renderGroupedSourcePillsHtml(
  refs: readonly SourcePillItem[],
  extraClass = '',
  options: { resolvePlatformName?: (ns: string, rawUrl?: string) => string | undefined; pendingBadgeLabel?: string } = {},
): string {
  return groupSourceRefsByNamespace(refs, options)
    .map(group => {
      if (group.items.length === 1) {
        return renderSourcePillHtml(group.items[0], extraClass, {
          resolvedName: group.displayName,
          pendingBadgeLabel: options.pendingBadgeLabel,
        });
      }
      const icon = renderSourceBadgeSvg(group.badge);
      const allPending = group.items.every(sr => Boolean(sr.isPendingConsensus));
      const baseTooltip = `${group.displayName} (${group.items.length})`;
      const tooltip = allPending && options.pendingBadgeLabel ? `${baseTooltip} (${options.pendingBadgeLabel})` : baseTooltip;
      const popoverItems = group.items.map(sr => ({
        title: (sr.extractedTitle || '').trim() || sr.externalId,
        externalId: sr.externalId,
        ...(typeof sr.extractedReleaseYear === 'number' && sr.extractedReleaseYear > 0
          ? { year: sr.extractedReleaseYear }
          : {}),
        ...(sr.isPendingConsensus ? { pending: true, ...(options.pendingBadgeLabel ? { pendingLabel: options.pendingBadgeLabel } : {}) } : {}),
        url: sr.canonicalUrl,
      }));
      const pendingAttr = allPending ? ' data-source-pending="true"' : '';
      return `<button type="button" class="pn-source-pill pn-source-icon-only tp-source-group-trigger${extraClass ? ' ' + extraClass : ''}" data-source-ns="${escapeHtml(group.namespace)}" data-source-namespace="${escapeHtml(group.namespace)}" data-source-verified="${group.verified ? 'true' : 'false'}"${pendingAttr} data-source-group-count="${group.items.length}" data-source-group-name="${escapeHtml(group.displayName)}" data-source-group-items="${escapeHtml(JSON.stringify(popoverItems))}" aria-haspopup="menu" aria-expanded="false" title="${escapeHtml(tooltip)}" aria-label="${escapeHtml(tooltip)}">${icon}<span class="sr-only">${escapeHtml(tooltip)}</span></button>`;
    })
    .join('');
}
