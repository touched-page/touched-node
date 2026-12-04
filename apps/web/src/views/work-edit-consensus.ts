import { escapeHtml } from '@touched/widgets';
import type { WorkPendingConsensusProposal } from '../data/work-merge.js';
import { t } from '../i18n.js';
import { renderSourceBadgeSvg, resolveSourceBadge } from '../utils/verified-sources.js';
import { getSourcePlatformName } from './space-library.view.js';

export interface RenderWorkEditConsensusOptions {
  handle: string;
  workId: string;
  proposals?: readonly WorkPendingConsensusProposal[];
}

function formatTally(proposal: WorkPendingConsensusProposal): string {
  return t(proposal.kind === 'merge' ? 'consensus.tallyMerge' : 'consensus.tallySplit', {
    yes: proposal.yesCount,
    no: proposal.noCount,
    quorum: proposal.quorum,
  });
}

function renderConsensusRow(proposal: WorkPendingConsensusProposal): string {
  const ns = (proposal.sourceNamespace || '').trim().toLowerCase();
  const resolved = resolveSourceBadge({
    namespace: ns,
    canonicalUrl: proposal.sourceCanonicalUrl || '',
  });
  const badgeSvg = renderSourceBadgeSvg(resolved.badge);
  const sourceName =
    getSourcePlatformName(ns, proposal.sourceCanonicalUrl) || resolved.displayName || proposal.sourceNamespace;
  const summaryText =
    proposal.kind === 'merge'
      ? t('consensus.mergeSummary', { title: proposal.targetWorkTitle })
      : t('consensus.splitSummary', { source: sourceName });
  const titleHtml =
    proposal.kind === 'merge' && proposal.targetWorkSlug
      ? `<a href="/works/${encodeURIComponent(proposal.targetWorkSlug)}" target="_blank" rel="noopener noreferrer" class="pn-consensus-title-link">${escapeHtml(summaryText)}</a>`
      : `<strong class="pn-consensus-title">${escapeHtml(summaryText)}</strong>`;
  const agreePressed = proposal.viewerVote === 'yes' ? 'true' : 'false';
  const opposePressed = proposal.viewerVote === 'no' ? 'true' : 'false';

  return `
    <div class="pn-consensus-row" data-consensus-proposal="${escapeHtml(proposal.id)}" data-consensus-kind="${escapeHtml(proposal.kind)}" data-consensus-status="${escapeHtml(proposal.status)}">
      <div class="pn-consensus-row-left">
        <span class="pn-source-pill pn-source-icon-only pn-consensus-badge" data-source-ns="${escapeHtml(ns)}" aria-hidden="true">${badgeSvg}</span>
        <div class="pn-consensus-meta">
          <div class="pn-consensus-title-line">
            ${titleHtml}
            <span class="pn-consensus-disputed-pill" data-consensus-disputed${proposal.status === 'disputed' ? '' : ' hidden'}>${escapeHtml(t('consensus.disputed'))}</span>
          </div>
          <span class="pn-consensus-tally" data-consensus-tally>${escapeHtml(formatTally(proposal))}</span>
        </div>
      </div>
      <div class="pn-consensus-actions" role="group" aria-label="${escapeHtml(summaryText)}">
        <button type="button" class="tp-btn-outline tp-btn-xs pn-consensus-btn" data-consensus-vote="yes" data-proposal-id="${escapeHtml(proposal.id)}" aria-pressed="${agreePressed}">${escapeHtml(t('consensus.agree'))}</button>
        <button type="button" class="tp-btn-outline tp-btn-xs pn-consensus-btn" data-consensus-vote="no" data-proposal-id="${escapeHtml(proposal.id)}" aria-pressed="${opposePressed}">${escapeHtml(t('consensus.oppose'))}</button>
      </div>
    </div>`;
}

export function renderWorkEditConsensusSlot(options: RenderWorkEditConsensusOptions): string {
  const { handle, workId, proposals = [] } = options;
  const base = `/@${encodeURIComponent(handle)}/works/${encodeURIComponent(workId)}`;
  const labels = {
    sectionTitle: t('consensus.sectionTitle'),
    mergeSummary: t('consensus.mergeSummary'),
    splitSummary: t('consensus.splitSummary'),
    tallyMerge: t('consensus.tallyMerge'),
    tallySplit: t('consensus.tallySplit'),
    agree: t('consensus.agree'),
    oppose: t('consensus.oppose'),
    disputed: t('consensus.disputed'),
    voteRecorded: t('consensus.voteRecorded'),
    voteDisputed: t('consensus.voteDisputed'),
    mergedDone: t('consensus.mergedDone'),
    splitDone: t('consensus.splitDone'),
    splitProposed: t('consensus.splitProposed'),
    ineligible: t('consensus.ineligible'),
    openWork: t('merge.openWork'),
    failed: t('merge.failed'),
    conflict: t('merge.conflict'),
    refresh: t('merge.refresh'),
    topicPrivacy: t('merge.topicPrivacy'),
    dirty: t('merge.dirty'),
  };

  if (proposals.length === 0) {
    return `<div class="pn-consensus-slot" data-work-consensus-slot data-base="${escapeHtml(base)}" data-consensus-labels="${escapeHtml(JSON.stringify(labels))}" hidden></div>`;
  }

  return `
    <div class="pn-consensus-slot" data-work-consensus-slot data-base="${escapeHtml(base)}" data-consensus-labels="${escapeHtml(JSON.stringify(labels))}">
      <div class="pn-edit-consensus-sec" data-work-consensus-section>
        <div class="pn-edit-sec-head pn-edit-sources-head">
          <span class="pn-edit-label">${escapeHtml(t('consensus.sectionTitle'))}</span>
          <span class="badge-mono pn-sources-count" data-consensus-count>${proposals.length}</span>
        </div>
        <div class="pn-consensus-list" data-work-consensus-list>
          ${proposals.map(renderConsensusRow).join('')}
        </div>
      </div>
    </div>`;
}
