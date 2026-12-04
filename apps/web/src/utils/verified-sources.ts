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
  return refs.filter(
    ref => isVerifiedSourceRef(ref) || !ref.createdByUserId || ref.createdByUserId === ownerUserId,
  );
}

export function renderSourcePillHtml(
  sr: { namespace: string; externalId: string; canonicalUrl: string; label?: string },
  extraClass = '',
  options: { resolvedName?: string } = {},
): string {
  const ns = (sr.namespace || '').toLowerCase();
  const resolved = resolveSourceBadge(sr);
  const name = options.resolvedName || resolved.displayName || sr.label || sr.namespace;
  const icon = renderSourceBadgeSvg(resolved.badge);
  const fullRef = `${sr.namespace}:${sr.externalId}`;
  const tooltip = `${sr.label && sr.label !== sr.namespace ? sr.label : name} · ${sr.externalId}`;
  return `<a href="${escapeHtml(sr.canonicalUrl)}" target="_blank" rel="noopener noreferrer" class="pn-source-pill pn-source-icon-only${extraClass ? ' ' + extraClass : ''}" data-source-ns="${escapeHtml(ns)}" data-source-namespace="${escapeHtml(sr.namespace)}" data-source-verified="${resolved.verified ? 'true' : 'false'}" title="${escapeHtml(tooltip)}" aria-label="${escapeHtml(tooltip)}">${icon}<span class="sr-only">${escapeHtml(fullRef)}</span></a>`;
}
