import { escapeHtml } from '@touched/widgets';
import type { DemoSourceRef, DemoWork } from '../data.js';
import type { WorkPendingConsensusProposal } from '../data/work-merge.js';
import { t } from '../i18n.js';
import { URL_MAX } from '../utils/limits.js';
import { isAdultNamespace } from '../utils/nsfw.js';
import { normalizeKnownHdCoverUrl } from '../utils/verified-image-hosts.js';
import {
  filterOwnerVisibleSourceRefs,
  isVerifiedSourceRef,
  resolveSourceBadge,
  type ResolvedSourceBadge,
} from '../utils/verified-sources.js';
import { getSourcePlatformName, renderSourcePillHtml } from './space-library.view.js';

export type SourceRefWithCover = DemoSourceRef & {
  extractedCoverUrl?: string | null;
  extractedBackdropUrl?: string | null;
  isNsfw?: boolean | null;
  createdByUserId?: string | null;
  isPendingConsensus?: boolean;
};

export interface WorkSourceCoverOption {
  sourceRefId: string;
  namespace: string;
  platformName: string;
  coverUrl: string;
  badge: ResolvedSourceBadge['badge'];
  verified: boolean;
  isAdultSource: boolean;
  isNsfwSource: boolean;
  isPendingConsensus?: boolean;
}

export interface WorkSourceBackdropOption {
  sourceRefId: string;
  namespace: string;
  platformName: string;
  backdropUrl: string;
  badge: ResolvedSourceBadge['badge'];
  verified: boolean;
  isAdultSource: boolean;
  isNsfwSource: boolean;
  isPendingConsensus?: boolean;
}

export function sanitizeSourceCoverUrl(raw?: string | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed || trimmed.length > URL_MAX || /^data:image\//i.test(trimmed)) return '';
  if (!URL.canParse(trimmed)) return '';
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return '';
  return normalizeKnownHdCoverUrl(trimmed);
}

export function collectWorkSourceCovers(
  sourceRefs: readonly SourceRefWithCover[],
  options: { ownerUserId?: string | null; includeNsfwSources?: boolean } = {},
): WorkSourceCoverOption[] {
  const visibleRefs =
    options.ownerUserId !== undefined
      ? filterOwnerVisibleSourceRefs(sourceRefs, options.ownerUserId)
      : sourceRefs;
  const byCoverUrl = new Map<string, WorkSourceCoverOption>();

  for (const sr of visibleRefs) {
    const coverUrl = sanitizeSourceCoverUrl(sr.extractedCoverUrl);
    if (!coverUrl) continue;
    const ns = (sr.namespace || '').trim().toLowerCase();
    const isAdultSource = isAdultNamespace(ns);
    const isNsfwSource = isAdultSource || sr.isNsfw === true;
    const existing = byCoverUrl.get(coverUrl);
    if (existing) {
      if (isAdultSource) existing.isAdultSource = true;
      if (isNsfwSource) existing.isNsfwSource = true;
      continue;
    }
    const resolved = resolveSourceBadge(sr);
    const platformName = getSourcePlatformName(ns, sr.canonicalUrl) || resolved.displayName || sr.label || sr.namespace;
    byCoverUrl.set(coverUrl, {
      sourceRefId: sr.id,
      namespace: ns || 'web',
      platformName,
      coverUrl,
      badge: resolved.badge,
      verified: resolved.verified,
      isAdultSource,
      isNsfwSource,
      ...(sr.isPendingConsensus ? { isPendingConsensus: true } : {}),
    });
  }

  const all = [...byCoverUrl.values()];
  return options.includeNsfwSources === false ? all.filter((item) => !item.isNsfwSource) : all;
}

/** Collects all distinct source backdrops without visual deduplication (skips only byte-identical URLs). */
export function collectWorkSourceBackdrops(
  sourceRefs: readonly SourceRefWithCover[],
  options: { ownerUserId?: string | null; includeNsfwSources?: boolean } = {},
): WorkSourceBackdropOption[] {
  const visibleRefs =
    options.ownerUserId !== undefined
      ? filterOwnerVisibleSourceRefs(sourceRefs, options.ownerUserId)
      : sourceRefs;
  const byBackdropUrl = new Map<string, WorkSourceBackdropOption>();

  for (const sr of visibleRefs) {
    const backdropUrl = sanitizeSourceCoverUrl(sr.extractedBackdropUrl);
    if (!backdropUrl) continue;
    const ns = (sr.namespace || '').trim().toLowerCase();
    const isAdultSource = isAdultNamespace(ns);
    const isNsfwSource = isAdultSource || sr.isNsfw === true;
    const existing = byBackdropUrl.get(backdropUrl);
    if (existing) {
      if (isAdultSource) existing.isAdultSource = true;
      if (isNsfwSource) existing.isNsfwSource = true;
      continue;
    }
    const resolved = resolveSourceBadge(sr);
    const platformName = getSourcePlatformName(ns, sr.canonicalUrl) || resolved.displayName || sr.label || sr.namespace;
    byBackdropUrl.set(backdropUrl, {
      sourceRefId: sr.id,
      namespace: ns || 'web',
      platformName,
      backdropUrl,
      badge: resolved.badge,
      verified: resolved.verified,
      isAdultSource,
      isNsfwSource,
      ...(sr.isPendingConsensus ? { isPendingConsensus: true } : {}),
    });
  }

  const all = [...byBackdropUrl.values()];
  return options.includeNsfwSources === false ? all.filter((item) => !item.isNsfwSource) : all;
}

export interface WorkEditSourceFeedback {
  status: string;
  message: string;
}

export interface RenderWorkEditSourcesOptions {
  handle: string;
  work: DemoWork;
  feedback?: WorkEditSourceFeedback;
  canMerge?: boolean;
  pendingProposals?: readonly WorkPendingConsensusProposal[];
  catalogEdgeUrl?: string;
  catalogEdgeToken?: string;
  catalogEdgeTokenExp?: number;
}

const UNLINK_ICON_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
const REFRESH_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>';
const EXT_ARROW_SVG =
  '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>';

function resolveFeedbackTone(status: string): 'success' | 'info' | 'error' {
  if (['linked', 'already_linked', 'merged', 'unlinked', 'split', 'withdrawn'].includes(status)) {
    return 'success';
  }
  if (status === 'proposed' || status === 'split_proposed') {
    return 'info';
  }
  return 'error';
}

function renderRefreshButton(sr: SourceRefWithCover): string {
  const refreshLabel = t('sources.refreshBtn');
  return `<button type="button" class="pn-fp-action-btn tp-source-refresh-btn" data-source-refresh-btn="${escapeHtml(sr.id)}" data-source-url="${escapeHtml(sr.canonicalUrl)}" title="${escapeHtml(refreshLabel)}" aria-label="${escapeHtml(refreshLabel)}">${REFRESH_ICON_SVG}<span class="sr-only">${escapeHtml(refreshLabel)}</span></button>`;
}

function renderSourceRow(
  handle: string,
  workId: string,
  sr: SourceRefWithCover,
  canUnlink: boolean,
  hasEdgeUrl: boolean,
  pendingProposal?: WorkPendingConsensusProposal,
): string {
  const ns = sr.namespace.toLowerCase();
  const pName = getSourcePlatformName(ns, sr.canonicalUrl) || sr.label || sr.namespace;
  const verified = isVerifiedSourceRef(sr);
  const isPending = Boolean(sr.isPendingConsensus);
  const safeCover = sanitizeSourceCoverUrl(sr.extractedCoverUrl);
  const safeBackdrop = sanitizeSourceCoverUrl(sr.extractedBackdropUrl);
  const adultNs = isAdultNamespace(ns);
  const sourceNsfw = adultNs || sr.isNsfw === true;
  const unlinkAction = `/@${encodeURIComponent(handle)}/works/${encodeURIComponent(workId)}/sources/${encodeURIComponent(sr.id)}/delete`;
  const unlinkLabel = t('sources.unlinkBtn');
  const unlinkBtnHtml = `<button type="submit" formaction="${escapeHtml(unlinkAction)}" formnovalidate class="pn-fp-action-btn is-danger pn-source-unlink-btn" data-source-unlink-btn="${escapeHtml(sr.id)}" title="${escapeHtml(unlinkLabel)}" aria-label="${escapeHtml(unlinkLabel)}">${UNLINK_ICON_SVG}<span class="sr-only">${escapeHtml(unlinkLabel)}</span></button>`;
  const withdrawProposalId = isPending
    ? (pendingProposal?.id || sr.pendingProposalId || (sr.id.startsWith('pending:') ? sr.id.slice('pending:'.length) : ''))
    : '';
  const pendingYes = pendingProposal?.yesCount ?? sr.pendingYesCount;
  const pendingQuorum = pendingProposal?.quorum ?? sr.pendingQuorum;
  const pendingBadgeText =
    typeof pendingYes === 'number' && typeof pendingQuorum === 'number' && pendingQuorum > 0
      ? t('sources.pendingConsensusProgressBadge', { yes: pendingYes, quorum: pendingQuorum })
      : t('sources.pendingConsensusBadge');
  const withdrawLabel = t('sources.withdrawPendingBtn');
  const withdrawBtnHtml =
    isPending && withdrawProposalId
      ? `<button type="submit" formaction="${escapeHtml(unlinkAction)}" formnovalidate class="pn-fp-action-btn is-danger pn-source-withdraw-btn" data-source-withdraw-btn="${escapeHtml(withdrawProposalId)}" data-source-withdraw-ref="${escapeHtml(sr.id)}" title="${escapeHtml(withdrawLabel)}" aria-label="${escapeHtml(withdrawLabel)}">${UNLINK_ICON_SVG}<span class="sr-only">${escapeHtml(withdrawLabel)}</span></button>`
      : '';
  const rowCanUnlink = canUnlink && !isPending;
  const canRefresh = verified && hasEdgeUrl && !isPending;
  const statusBadgeHtml = isPending
    ? `<span class="pn-source-personal-badge pn-source-pending-badge" data-source-pending-badge="true" title="${escapeHtml(t('sources.pendingConsensusHint'))}">${escapeHtml(pendingBadgeText)}</span>`
    : verified
      ? ''
      : `<span class="pn-source-personal-badge" data-source-unverified="true" title="${escapeHtml(t('sources.personalLinkHint'))}">${escapeHtml(t('sources.personalLinkBadge'))}</span>`;
  const extractedTitle = (sr.extractedTitle || '').trim();
  const extractedYear = typeof sr.extractedReleaseYear === 'number' && sr.extractedReleaseYear > 0 ? String(sr.extractedReleaseYear) : '';
  return `
    <div class="pn-edit-source-row" data-source-ref-id="${escapeHtml(sr.id)}" data-source-verified="${verified ? 'true' : 'false'}" data-source-pending="${isPending ? 'true' : 'false'}"${withdrawProposalId ? ` data-pending-proposal-id="${escapeHtml(withdrawProposalId)}"` : ''} data-source-ns="${escapeHtml(ns)}" data-source-ext-id="${escapeHtml(sr.externalId)}" data-source-url="${escapeHtml(sr.canonicalUrl)}"${extractedTitle ? ` data-source-title="${escapeHtml(extractedTitle)}"` : ''}${extractedYear ? ` data-source-year="${escapeHtml(extractedYear)}"` : ''} data-source-name="${escapeHtml(pName)}" data-source-adult="${adultNs ? 'true' : 'false'}" data-source-nsfw="${sourceNsfw ? 'true' : 'false'}"${safeCover ? ` data-source-cover-url="${escapeHtml(safeCover)}"` : ''}${safeBackdrop ? ` data-source-backdrop-url="${escapeHtml(safeBackdrop)}"` : ''}>
      <div class="pn-edit-source-row-left">
        ${renderSourcePillHtml(sr)}
        <div class="pn-edit-source-meta">
          <strong class="pn-edit-source-name">${escapeHtml(pName)}</strong>${statusBadgeHtml}
          <a href="${escapeHtml(sr.canonicalUrl)}" target="_blank" rel="noopener noreferrer" class="tp-link-muted pn-source-id-link">${escapeHtml(sr.namespace)}:${escapeHtml(sr.externalId)} ${EXT_ARROW_SVG}</a>
        </div>
      </div>
      ${
        canRefresh || rowCanUnlink || withdrawBtnHtml
          ? `<div class="pn-source-row-actions">${canRefresh ? renderRefreshButton(sr) : ''}${rowCanUnlink ? unlinkBtnHtml : ''}${withdrawBtnHtml}</div>`
          : ''
      }
    </div>`;
}

export function renderWorkEditSourcesSection(options: RenderWorkEditSourcesOptions): string {
  const { handle, work, feedback, pendingProposals = [], catalogEdgeUrl, catalogEdgeToken, catalogEdgeTokenExp } = options;
  const linkAction = `/@${encodeURIComponent(handle)}/works/${encodeURIComponent(work.id)}/sources`;
  const consensusVoteAction = `/@${encodeURIComponent(handle)}/works/${encodeURIComponent(work.id)}/consensus-vote`;
  const pendingProposalByPair = new Map<string, WorkPendingConsensusProposal>();
  for (const prop of pendingProposals) {
    if (prop.kind !== 'link_source') continue;
    pendingProposalByPair.set(`${prop.sourceNamespace.toLowerCase()}::${prop.sourceExternalId}`, prop);
  }
  const edgeUrl = (catalogEdgeUrl || '').trim();
  const hasEdgeUrl = Boolean(edgeUrl);
  const confirmedRefsCount = (work.sourceRefs as readonly SourceRefWithCover[]).filter((sr) => !sr.isPendingConsensus).length;
  const canUnlink = confirmedRefsCount > 1;
  const hasFeedback = Boolean(feedback && feedback.message.trim());
  const tone = feedback ? resolveFeedbackTone(feedback.status) : '';
  const refreshAction = `/@${encodeURIComponent(handle)}/works/${encodeURIComponent(work.id)}/refresh-source`;
  const refreshFieldLabels = {
    primaryTitle: t('sources.fieldPrimaryTitle'),
    category: t('sources.fieldCategory'),
    subtype: t('sources.fieldSubtype'),
    creatorText: t('sources.fieldCreator'),
    releaseYear: t('sources.fieldReleaseYear'),
    coverUrl: t('sources.fieldCover'),
    backdropUrl: t('sources.fieldBackdrop'),
    titlesI18n: t('sources.fieldAliases'),
  };
  const edgeRefreshAttrs = hasEdgeUrl
    ? `
      data-catalog-edge-url="${escapeHtml(edgeUrl)}"${catalogEdgeToken ? `
      data-catalog-edge-token="${escapeHtml(catalogEdgeToken)}"` : ''}${catalogEdgeTokenExp ? `
      data-catalog-edge-token-exp="${escapeHtml(String(catalogEdgeTokenExp))}"` : ''}
      data-catalog-token-endpoint="/works/catalog-token"
      data-refresh-action="${escapeHtml(refreshAction)}"
      data-refresh-label="${escapeHtml(t('sources.refreshBtn'))}"
      data-refreshing-label="${escapeHtml(t('sources.refreshing'))}"
      data-refresh-updated-tpl="${escapeHtml(t('sources.refreshUpdated'))}"
      data-refresh-up-to-date="${escapeHtml(t('sources.refreshUpToDate'))}"
      data-refresh-failed="${escapeHtml(t('sources.refreshFailed'))}"
      data-refresh-field-sep="${escapeHtml(t('sources.fieldSep'))}"
      data-refresh-field-labels="${escapeHtml(JSON.stringify(refreshFieldLabels))}"`
    : '';

  return `
    <div class="pn-edit-sources-sec"
      data-work-sources-section
      data-handle="${escapeHtml(handle)}"
      data-work-id="${escapeHtml(work.id)}"
      data-link-action="${escapeHtml(linkAction)}"
      data-consensus-vote-action="${escapeHtml(consensusVoteAction)}"
      data-unlink-label="${escapeHtml(t('sources.unlinkBtn'))}"
      data-unlinked-msg="${escapeHtml(t('sources.unlinkedSuccess'))}"
      data-split-success-msg="${escapeHtml(t('merge.splitSuccess'))}"
      data-split-proposed-msg="${escapeHtml(t('consensus.splitProposed'))}"
      data-view-work-label="${escapeHtml(t('sources.viewSplitWork'))}"
      data-ineligible-msg="${escapeHtml(t('consensus.ineligible'))}"
      data-topic-privacy-msg="${escapeHtml(t('merge.topicPrivacy'))}"
      data-must-own-msg="${escapeHtml(t('workEdit.mustOwnToEditMedia'))}"
      data-withdraw-label="${escapeHtml(t('sources.withdrawPendingBtn'))}"
      data-withdrawn-msg="${escapeHtml(t('sources.withdrawnSuccess'))}"
      data-linking-label="${escapeHtml(t('sources.linking'))}"
      data-unlinking-label="${escapeHtml(t('sources.unlinking'))}"
      data-link-btn-label="${escapeHtml(t('sources.linkBtn'))}"
      data-empty-msg="${escapeHtml(t('sources.emptyInput'))}"
      data-error-msg="${escapeHtml(t('sources.requestFailed'))}"
      data-personal-link-badge="${escapeHtml(t('sources.personalLinkBadge'))}"
      data-personal-link-hint="${escapeHtml(t('sources.personalLinkHint'))}"
      data-pending-consensus-badge="${escapeHtml(t('sources.pendingConsensusBadge'))}"
      data-pending-progress-tpl="${escapeHtml(t('sources.pendingConsensusProgressBadge'))}"
      data-pending-consensus-hint="${escapeHtml(t('sources.pendingConsensusHint'))}"
      data-cover-picker-label="${escapeHtml(t('workEdit.sourceCoversLabel'))}"
      data-cover-picker-aria-tpl="${escapeHtml(t('workEdit.useSourceCoverAria', { source: '{source}' }))}"
      data-backdrop-picker-label="${escapeHtml(t('workEdit.sourceBackdropsLabel'))}"
      data-backdrop-picker-aria-tpl="${escapeHtml(t('workEdit.useSourceBackdropAria', { source: '{source}' }))}"${edgeRefreshAttrs}>
      <div class="pn-edit-sec-head pn-edit-sources-head">
        <span class="pn-edit-label">${t('sources.sectionTitle')}</span>
        <span class="badge-mono pn-sources-count" data-sources-count>${work.sourceRefs.length}</span>
      </div>
      <div class="pn-edit-sources-list" data-work-sources-list>
        ${(work.sourceRefs as readonly SourceRefWithCover[]).map((sr) => {
          const pairKey = `${sr.namespace.toLowerCase()}::${sr.externalId}`;
          return renderSourceRow(handle, work.id, sr, canUnlink, hasEdgeUrl, sr.isPendingConsensus ? pendingProposalByPair.get(pairKey) : undefined);
        }).join('')}
      </div>
      <div class="pn-source-link-composer">
        <input type="text" name="sourceInput" class="pn-edit-input" data-source-link-input autocomplete="off" placeholder="${escapeHtml(t('sources.inputPlaceholder'))}" aria-label="${escapeHtml(t('sources.sectionTitle'))}" />
        <button type="submit" formaction="${escapeHtml(linkAction)}" formnovalidate class="tp-btn-outline pn-source-link-btn" data-source-link-submit>${t('sources.linkBtn')}</button>
      </div>
      <p class="pn-source-feedback" role="status" aria-live="polite" data-source-feedback${hasFeedback ? ` data-tone="${escapeHtml(tone)}"` : ' hidden'}>${hasFeedback ? escapeHtml(feedback!.message) : ''}</p>
    </div>`;
}
