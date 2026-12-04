import {
  DeclarativeRuleBadgeSchema,
  STARTER_RULE_PACK,
  type DeclarativeRuleBadge,
} from '../site-rules/index.js';
import { escapeHtml } from '@touched/widgets';
import {
  DEFAULT_UNVERIFIED_BADGE,
  renderClientSourceBadgeHelpers,
  renderSourceBadgeSvg,
} from './source-badge-icons.js';
import {
  CURATED_VERIFIED_SOURCES,
  STARTER_ALIASES,
  STARTER_DISPLAY_NAMES,
  STARTER_EXTRA_HOSTS,
  type VerifiedSourceDefinition,
} from './verified-sources-data.js';

export {
  DEFAULT_UNVERIFIED_BADGE,
  renderClientSourceBadgeHelpers,
  renderSourceBadgeSvg,
  type VerifiedSourceDefinition,
};

export interface SourceRefLike {
  namespace?: string | null;
  externalId?: string | null;
  canonicalUrl?: string | null;
  url?: string | null;
  rawUrl?: string | null;
  label?: string | null;
  createdByUserId?: string | null;
}

export interface ResolvedSourceBadge {
  badge: DeclarativeRuleBadge;
  verified: boolean;
  namespace: string;
  displayName: string;
}

function buildVerifiedRegistry(): readonly VerifiedSourceDefinition[] {
  const byNamespace = new Map<string, VerifiedSourceDefinition>();

  for (const entry of CURATED_VERIFIED_SOURCES) {
    const parsedBadge = DeclarativeRuleBadgeSchema.safeParse(entry.badge);
    byNamespace.set(entry.namespace, {
      ...entry,
      hosts: [...new Set(entry.hosts.map(h => h.toLowerCase()))],
      badge: parsedBadge.success ? parsedBadge.data : DEFAULT_UNVERIFIED_BADGE,
    });
  }

  for (const rule of STARTER_RULE_PACK.rules) {
    const ns = rule.namespace.trim().toLowerCase();
    const extraHosts = STARTER_EXTRA_HOSTS[ns] ?? [];
    const ruleHosts = [...rule.hosts, ...extraHosts].map(h => h.toLowerCase());
    const existing = byNamespace.get(ns);
    if (existing) {
      byNamespace.set(ns, {
        ...existing,
        hosts: [...new Set([...existing.hosts, ...ruleHosts])],
        badge: rule.badge ?? existing.badge,
      });
    } else {
      const parsedBadge = DeclarativeRuleBadgeSchema.safeParse(rule.badge);
      byNamespace.set(ns, {
        namespace: ns,
        aliases: STARTER_ALIASES[ns],
        displayName: STARTER_DISPLAY_NAMES[ns] ?? rule.name,
        hosts: [...new Set(ruleHosts)],
        badge: parsedBadge.success ? parsedBadge.data : DEFAULT_UNVERIFIED_BADGE,
      });
    }
  }

  return Object.freeze([...byNamespace.values()]);
}

export const VERIFIED_SOURCE_REGISTRY: readonly VerifiedSourceDefinition[] = buildVerifiedRegistry();

export const VERIFIED_SOURCE_NAMESPACES: readonly string[] = Object.freeze(
  VERIFIED_SOURCE_REGISTRY.map(def => def.namespace),
);

const VERIFIED_BY_NAMESPACE = new Map<string, VerifiedSourceDefinition>();
for (const def of VERIFIED_SOURCE_REGISTRY) {
  VERIFIED_BY_NAMESPACE.set(def.namespace.toLowerCase(), def);
  for (const alias of def.aliases ?? []) {
    VERIFIED_BY_NAMESPACE.set(alias.toLowerCase(), def);
  }
}

export const VERIFIED_SOURCE_ALL_NAMESPACES: readonly string[] = Object.freeze([
  ...VERIFIED_BY_NAMESPACE.keys(),
]);

function hostMatchesRule(hostname: string, pattern: string): boolean {
  if (pattern.startsWith('*.')) {
    const suffix = pattern.slice(1); // ".domain.tld"
    return hostname.endsWith(suffix) && hostname.length > suffix.length;
  }
  return hostname === pattern;
}

function parseSafeHttpHostname(rawUrl?: string | null): string | null {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
    return host || null;
  } catch (error) {
    void error;
    return null;
  }
}

export function matchVerifiedSourceByUrl(rawUrl?: string | null): VerifiedSourceDefinition | undefined {
  const host = parseSafeHttpHostname(rawUrl);
  if (!host) return undefined;
  return VERIFIED_SOURCE_REGISTRY.find(def => def.hosts.some(pattern => hostMatchesRule(host, pattern)));
}

export function isVerifiedSourceUrl(rawUrl?: string | null): boolean {
  return Boolean(matchVerifiedSourceByUrl(rawUrl));
}

export function isVerifiedSourceRef(ref?: SourceRefLike | null): boolean {
  if (!ref) return false;
  const candidateUrl = (ref.canonicalUrl ?? ref.url ?? ref.rawUrl ?? '').trim();
  if (candidateUrl) return isVerifiedSourceUrl(candidateUrl);
  const ns = (ref.namespace ?? '').trim().toLowerCase();
  return Boolean(ns && VERIFIED_BY_NAMESPACE.has(ns));
}

/**
 * Recognizes the synthetic internal `web` anchor automatically synthesized for manually
 * created works with no external URL (`https://touched.page/works/<slug>` or `/works/<slug>`).
 */
export function isInternalManualSourceRef(ref?: SourceRefLike | null): boolean {
  if (!ref) return false;
  if ((ref.namespace ?? '').trim().toLowerCase() !== 'web') return false;
  const candidateUrl = (ref.canonicalUrl ?? ref.url ?? ref.rawUrl ?? '').trim();
  return !candidateUrl || /^https:\/\/touched\.page\/works\//i.test(candidateUrl) || /^\/works\//i.test(candidateUrl);
}

/**
 * Single source of truth for whether a `source_ref` qualifies a work for Public WorkDB
 * and public discovery traffic (Scheme A):
 * - Must belong to a real Verified namespace (`VERIFIED_SOURCE_NAMESPACES` / alias, never `web`)
 * - Must have a non-empty `externalId`
 * - Must pass `isVerifiedSourceRef(ref)` and, when a URL is present, match the same Verified source definition
 */
export function isVerifiedWorkSourceRef(ref?: SourceRefLike | null): boolean {
  if (!ref || isInternalManualSourceRef(ref)) return false;
  const ns = (ref.namespace ?? '').trim().toLowerCase();
  if (!ns || ns === 'web') return false;
  const nsDef = VERIFIED_BY_NAMESPACE.get(ns);
  if (!nsDef) return false;
  const extId = (ref.externalId ?? '').trim();
  if (!extId) return false;
  if (!isVerifiedSourceRef(ref)) return false;
  const candidateUrl = (ref.canonicalUrl ?? ref.url ?? ref.rawUrl ?? '').trim();
  if (candidateUrl) {
    const urlDef = matchVerifiedSourceByUrl(candidateUrl);
    if (!urlDef || urlDef.namespace !== nsDef.namespace) return false;
  }
  return true;
}

/**
 * Returns true if the work has at least 1 Verified `source_ref` qualifying it for
 * public WorkDB search and public discovery surfaces (Home `/` 推荐 & 按作品找同好).
 */
export function hasVerifiedWorkSource(refs?: readonly SourceRefLike[] | null): boolean {
  if (!refs || refs.length === 0) return false;
  return refs.some(ref => isVerifiedWorkSourceRef(ref));
}

/**
 * Public catalog search gate (Scheme A):
 * A work qualifies for public WorkDB search for guests and other users ONLY IF
 * it has >= 1 real Verified `source_ref` (synthetic `web` manual anchors and
 * unverified external URLs never qualify for public discovery).
 */
export function passesPublicCatalogSourceGate(refs: readonly SourceRefLike[]): boolean {
  return hasVerifiedWorkSource(refs);
}

export function filterPublicSourceRefs<T extends SourceRefLike>(
  refs: readonly T[],
  options: { includeUnverified?: boolean } = {},
): T[] {
  if (options.includeUnverified) return [...refs];
  return refs.filter(ref => isVerifiedSourceRef(ref));
}

export function filterOwnerVisibleSourceRefs<T extends SourceRefLike>(
  refs: readonly T[],
  ownerUserId?: string | null,
): T[] {
  if (!ownerUserId) return filterPublicSourceRefs(refs);
  return refs.filter(
    ref => isVerifiedSourceRef(ref) || !ref.createdByUserId || ref.createdByUserId === ownerUserId,
  );
}

export function getVerifiedSourceDisplayName(namespace?: string | null, rawUrl?: string | null): string | undefined {
  const byUrl = matchVerifiedSourceByUrl(rawUrl);
  if (byUrl) return byUrl.displayName;
  const ns = (namespace ?? '').trim().toLowerCase();
  return ns ? VERIFIED_BY_NAMESPACE.get(ns)?.displayName : undefined;
}

export function resolveSourceBadge(
  ref?: SourceRefLike | null,
  customBadge?: unknown,
): ResolvedSourceBadge {
  const candidateUrl = (ref?.canonicalUrl ?? ref?.url ?? ref?.rawUrl ?? '').trim();
  const rawNs = (ref?.namespace ?? '').trim().toLowerCase();
  const matchedByUrl = candidateUrl ? matchVerifiedSourceByUrl(candidateUrl) : undefined;
  const matchedByNs = !candidateUrl && rawNs ? VERIFIED_BY_NAMESPACE.get(rawNs) : undefined;
  const matched = matchedByUrl ?? matchedByNs;

  if (matched) {
    return {
      badge: matched.badge,
      verified: true,
      namespace: matched.namespace,
      displayName: matched.displayName,
    };
  }

  const parsedCustom = customBadge !== undefined ? DeclarativeRuleBadgeSchema.safeParse(customBadge) : undefined;
  const fallbackHost = parseSafeHttpHostname(candidateUrl) ?? rawNs;
  return {
    badge: parsedCustom?.success ? parsedCustom.data : DEFAULT_UNVERIFIED_BADGE,
    verified: false,
    namespace: rawNs || fallbackHost || 'web',
    displayName: (ref?.label && ref.label !== rawNs ? ref.label : fallbackHost || rawNs || 'Web'),
  };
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
