import { areWorkSetsEquivalenceCompatible } from '@touched/shared';
import { escapeHtml } from '@touched/widgets';
import type { DemoUserState, DemoWork } from '../data.js';
import { getCategoryBadgeLabel, getRatingSemanticLabel, getSystemList, localizedWorkTitle, t } from '../i18n.js';
import { currentNsfwMode, isWorkNsfw } from '../utils/nsfw.js';
import {
  resolvePersonalCategory,
  resolvePersonalNsfw,
  resolvePersonalReleaseYear,
  resolvePersonalSubtype,
  resolvePersonalTitle,
} from '../utils/personal-overlay.js';
import { normalizeMergeTitle } from '../utils/work-merge-title.js';
import { isVerifiedSourceRef, resolveSourceBadge } from '../utils/verified-sources.js';
import { getSourcePlatformName } from './space-library.view.js';
import { renderWorkCoverImg, resolveWorkCoverUrl } from './work-cover.js';

type DuplicateWork = Pick<DemoWork, 'id' | 'primaryTitle' | 'titlesI18n' | 'category' | 'releaseYear'> & {
  subtype?: DemoWork['subtype'];
  sourceRefs?: DemoWork['sourceRefs'];
};

function normalizedTitles(work: DuplicateWork): string[] {
  return [work.primaryTitle, ...Object.values(work.titlesI18n ?? {}).flat()].map(normalizeMergeTitle).filter(Boolean);
}

/** Inputs are canonical works already joined to the current owner's library. */
export function findWorkDuplicates<T extends DuplicateWork>(
  work: DuplicateWork,
  library: readonly T[],
  excluded: ReadonlySet<string> = new Set(),
): T[] {
  const keys = new Set(normalizedTitles(work));
  return library.filter((candidate) => (
    candidate.id !== work.id && !excluded.has(candidate.id)
    && areWorkSetsEquivalenceCompatible(work, candidate)
    && (!(work.releaseYear > 0 && candidate.releaseYear > 0) || Math.abs(work.releaseYear - candidate.releaseYear) <= 3)
    && normalizedTitles(candidate).some((title) => keys.has(title))
  ));
}

function entryFor(work: DemoWork, state: DemoUserState, tierLabel: (rating: number) => string) {
  const tier = getSystemList(state);
  const source = work.sourceRefs[0];
  const nsfw = resolvePersonalNsfw({ state, work, isOwner: true });
  const hideArtwork = currentNsfwMode() === 'hide' && nsfw;
  const title = resolvePersonalTitle(state, localizedWorkTitle(work) || work.primaryTitle);
  const effCat = resolvePersonalCategory(state, work);
  const effSubtype = resolvePersonalSubtype(state, work);
  const effYear = resolvePersonalReleaseYear(state, work);
  const resolvedCov = resolveWorkCoverUrl({
    customCoverUrl: hideArtwork ? '' : state.customCoverUrl,
    coverUrl: hideArtwork ? '' : work.coverUrl,
    isOwner: true,
    fallbackTitle: title,
    fallbackCategory: effCat,
    isNsfw: nsfw,
    noProxy: isWorkNsfw(work),
  });
  const review = (state.summaryNote || '').trim();
  const rated = /^[1-5]$/.test(tier) || (state.rating != null && state.rating >= 1 && state.rating <= 5);
  return {
    id: work.id,
    title,
    keys: [...new Set([...normalizedTitles(work), normalizeMergeTitle(title)])],
    meta: [
      source && (getSourcePlatformName(source.namespace.toLowerCase(), source.canonicalUrl) || source.label || source.namespace),
      getCategoryBadgeLabel(effCat, effSubtype).trim() || t('wave2.mediaTypeOther'),
      effYear ? effYear : '',
      /^[1-5]$/.test(tier) ? tierLabel(Number(tier)) : tier === 'archive' ? t('archive') : t('saved'),
    ].filter(Boolean).join(' · '),
    cover: resolvedCov.src,
    noProxy: resolvedCov.noProxy,
    blurred: Boolean(resolvedCov.hasArtwork && nsfw && currentNsfwMode() === 'blur'),
    review,
    verifiedSources: work.sourceRefs
      .filter((sr) => isVerifiedSourceRef(sr))
      .map((sr) => ({ ns: resolveSourceBadge(sr).namespace.toLowerCase(), id: String(sr.externalId || '').trim() }))
      .filter((sr) => Boolean(sr.ns && sr.id)),
    score: (rated ? 16 : 0) + [review, state.customTitle, state.customCoverUrl, state.statusText].filter(Boolean).length,
  };
}

export interface WorkEditMergeOptions {
  handle: string;
  work: DemoWork;
  state: DemoUserState;
  libraryWorks?: readonly DemoWork[];
  libraryStates: readonly DemoUserState[];
  dismissed?: readonly string[];
  blocked?: readonly string[];
  hasSnapshot?: boolean;
  active: boolean;
  tierLabel?: (rating: number) => string;
}

export function renderWorkEditMergeRegion(opts: WorkEditMergeOptions): string {
  const base = `/@${encodeURIComponent(opts.handle)}/works/${encodeURIComponent(opts.work.id)}`;
  if (!opts.active) {
    return `<div data-work-merge data-base="${escapeHtml(base)}" data-merge-unloaded hidden></div>`;
  }
  const states = new Map(opts.libraryStates.map((state) => [state.workId, state]));
  const hardLocks = new Set(opts.blocked);
  // Actor dismissals (including their splits) hide suggestions, not manual entries.
  // Incompatible media/form pairs are always excluded from both suggestions and manual lookup.
  const manualCandidates = (opts.libraryWorks ?? []).filter(
    (candidate) =>
      candidate.id !== opts.work.id &&
      states.has(candidate.id) &&
      !hardLocks.has(candidate.id) &&
      areWorkSetsEquivalenceCompatible(opts.work, candidate),
  );
  const duplicates = new Set(findWorkDuplicates(opts.work, manualCandidates, new Set(opts.dismissed)).map((candidate) => candidate.id));
  const tierLabel = opts.tierLabel ?? ((rating) => getRatingSemanticLabel(rating) ?? String(rating));
  const current = entryFor(opts.work, opts.state, tierLabel);
  const entries = manualCandidates.map((candidate) => entryFor(candidate, states.get(candidate.id)!, tierLabel));
  const rows = entries.filter((entry) => duplicates.has(entry.id)).map((entry) => `
    <div class="pn-merge-row" data-merge-suggestion="${escapeHtml(entry.id)}">
      <div class="pn-merge-entry">
        <span class="pn-merge-cover${entry.blurred ? ' is-blurred' : ''}">${renderWorkCoverImg({ src: entry.cover, alt: '', loading: 'lazy', noProxy: entry.noProxy })}</span>
        <span class="pn-merge-entry-text"><strong>${escapeHtml(entry.title)}</strong><small>${escapeHtml(entry.meta)}</small></span>
      </div>
      <div class="pn-merge-actions">
        <button type="button" class="tp-btn-solid tp-btn-sm" data-merge-pick="${escapeHtml(entry.id)}">${escapeHtml(t('merge.action'))}</button>
        <button type="button" class="tp-btn-outline tp-btn-sm" data-merge-dismiss="${escapeHtml(entry.id)}">${escapeHtml(t('merge.dismiss'))}</button>
      </div>
    </div>`).join('');
  const sectionHeading = t('merge.sectionTitle');
  return `<div class="pn-merge-region" data-work-merge data-base="${escapeHtml(base)}"
      data-merge-library="${escapeHtml(JSON.stringify({ current, entries }))}">
    ${opts.hasSnapshot ? `<p class="pn-merge-note" role="note">${escapeHtml(t('merge.snapshot'))}</p>` : ''}
    <div class="pn-merge-suggestions">
      <div class="pn-merge-head">
        ${rows
          ? `<h3 id="pn-merge-suggestions-label" class="pn-edit-label" data-merge-section-heading data-merge-suggestions-label data-default-heading="${escapeHtml(sectionHeading)}">${escapeHtml(t('merge.suggestions'))}</h3>`
          : `<h3 class="pn-edit-label" data-merge-section-heading>${escapeHtml(sectionHeading)}</h3>`}
        <button type="button" class="tp-btn-outline tp-btn-sm" data-merge-search>${escapeHtml(t('merge.search'))}</button>
      </div>
      ${rows ? `<section data-merge-suggestions aria-labelledby="pn-merge-suggestions-label">${rows}</section>` : ''}
    </div>
  </div>`;
}

export function renderWorkEditMergeDialog(base: string): string {
  const labels = {
    success: t('merge.success'),
    pending: t('merge.pending'),
    dismissed: t('merge.dismissed'),
    undone: t('merge.undone'),
    splitSuccess: t('merge.splitSuccess'),
    splitProposed: t('consensus.splitProposed'),
    consensusMerged: t('consensus.mergedDone'),
    consensusSplit: t('consensus.splitDone'),
    consensusLinked: t('consensus.linkedDone'),
    openWork: t('merge.openWork'),
    failed: t('merge.failed'),
    refreshFailed: t('merge.refreshFailed'),
    undoStale: t('merge.undoStale'),
    conflict: t('merge.conflict'),
    refresh: t('merge.refresh'),
    topicPrivacy: t('merge.topicPrivacy'),
    sharedSplit: t('merge.sharedSplit'),
    dirty: t('merge.dirty'),
    errMediaMismatch: t('merge.errMediaMismatch'),
    errFormMismatch: t('merge.errFormMismatch'),
    errAudioSingleAlbum: t('merge.errAudioSingleAlbum'),
    errAudioPodcast: t('merge.errAudioPodcast'),
    errBookComicText: t('merge.errBookComicText'),
    errScreenMovieTv: t('merge.errScreenMovieTv'),
    errGameTabletopVideo: t('merge.errGameTabletopVideo'),
    reviewTooLong: t('limits.reviewNoteTooLong'),
    undo: t('wave2.undo'),
  };
  return `<dialog class="pn-modal-dialog pn-merge-dialog" data-merge-dialog data-base="${escapeHtml(base)}" aria-labelledby="pn-merge-title"
      data-merge-labels="${escapeHtml(JSON.stringify(labels))}">
    <div class="pn-modal-head">
      <h3 id="pn-merge-title" class="pn-modal-title" data-merge-heading-search>${escapeHtml(t('merge.search'))}</h3>
      <h3 id="pn-merge-confirm-title" class="pn-modal-title" data-merge-heading-confirm hidden>${escapeHtml(t('merge.action'))}</h3>
      <button type="button" class="pn-modal-close tp-close-btn tp-ctrl-xs" data-merge-close aria-label="${escapeHtml(t('common.close'))}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>
    <div class="pn-modal-body">
      <div data-merge-search-stage>
        <input type="search" class="pn-edit-input" data-merge-search-input autocomplete="off" placeholder="${escapeHtml(t('merge.searchHint'))}" aria-label="${escapeHtml(t('merge.searchHint'))}">
        <p class="pn-merge-note" role="status" data-merge-no-results hidden>${escapeHtml(t('merge.searchEmpty'))}</p>
        <div class="pn-merge-results" data-merge-results></div>
      </div>
      <div data-merge-confirm-stage hidden>
        <p class="pn-edit-label" id="pn-merge-primary-label">${escapeHtml(t('merge.primary'))}</p>
        <p class="pn-merge-note">${escapeHtml(t('merge.fields'))}</p>
        <p class="pn-merge-same-ns-hint" data-merge-same-ns-hint role="note" hidden>${escapeHtml(t('merge.sameNamespaceHint'))}</p>
        <div class="pn-merge-choices" role="group" aria-labelledby="pn-merge-primary-label" data-merge-choices></div>
        <div class="pn-merge-reviews" data-merge-reviews hidden>
          <p class="pn-edit-label" id="pn-merge-review-label">${escapeHtml(t('merge.review'))}</p>
          <div class="pn-merge-review-texts" data-merge-review-texts></div>
          <div class="pn-merge-actions" role="group" aria-labelledby="pn-merge-review-label">
            <button type="button" class="tp-btn-outline tp-btn-sm" data-merge-review="a" aria-pressed="false">${escapeHtml(t('merge.keepA'))}</button>
            <button type="button" class="tp-btn-outline tp-btn-sm" data-merge-review="b" aria-pressed="false">${escapeHtml(t('merge.keepB'))}</button>
            <button type="button" class="tp-btn-outline tp-btn-sm" data-merge-review="concat" aria-pressed="false">${escapeHtml(t('merge.concat'))}</button>
          </div>
        </div>
        <div class="pn-confirm-actions">
          <button type="button" class="tp-btn-outline tp-btn-sm" data-merge-back>${escapeHtml(t('common.cancel'))}</button>
          <button type="button" class="tp-btn-solid tp-btn-sm" data-merge-submit>${escapeHtml(t('merge.action'))}</button>
        </div>
      </div>
    </div>
  </dialog>`;
}
