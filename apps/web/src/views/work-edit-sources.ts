import { escapeHtml } from '@touched/widgets';
import type { DemoSourceRef, DemoWork } from '../data.js';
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
  isNsfw?: boolean | null;
  createdByUserId?: string | null;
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
    });
  }

  const all = [...byCoverUrl.values()];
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
}

const UNLINK_ICON_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
const EXT_ARROW_SVG =
  '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>';

function resolveFeedbackTone(status: string): 'success' | 'info' | 'error' {
  if (['linked', 'already_linked', 'merged', 'unlinked', 'split'].includes(status)) {
    return 'success';
  }
  if (status === 'proposed') {
    return 'info';
  }
  return 'error';
}

function renderSourceRow(handle: string, workId: string, sr: SourceRefWithCover, canUnlink: boolean, canSplit: boolean): string {
  const ns = sr.namespace.toLowerCase();
  const pName = getSourcePlatformName(ns, sr.canonicalUrl) || sr.label || sr.namespace;
  const verified = isVerifiedSourceRef(sr);
  const safeCover = sanitizeSourceCoverUrl(sr.extractedCoverUrl);
  const adultNs = isAdultNamespace(ns);
  const sourceNsfw = adultNs || sr.isNsfw === true;
  const unlinkAction = `/@${encodeURIComponent(handle)}/works/${encodeURIComponent(workId)}/sources/${encodeURIComponent(sr.id)}/delete`;
  const unlinkLabel = t('sources.unlinkBtn');
  const personalBadgeHtml = verified
    ? ''
    : `<span class="pn-source-personal-badge" data-source-unverified="true" title="${escapeHtml(t('sources.personalLinkHint'))}">${escapeHtml(t('sources.personalLinkBadge'))}</span>`;
  return `
    <div class="pn-edit-source-row" data-source-ref-id="${escapeHtml(sr.id)}" data-source-verified="${verified ? 'true' : 'false'}" data-source-ns="${escapeHtml(ns)}" data-source-name="${escapeHtml(pName)}" data-source-adult="${adultNs ? 'true' : 'false'}" data-source-nsfw="${sourceNsfw ? 'true' : 'false'}"${safeCover ? ` data-source-cover-url="${escapeHtml(safeCover)}"` : ''}>
      <div class="pn-edit-source-row-left">
        ${renderSourcePillHtml(sr)}
        <div class="pn-edit-source-meta">
          <strong class="pn-edit-source-name">${escapeHtml(pName)}</strong>${personalBadgeHtml}
          <a href="${escapeHtml(sr.canonicalUrl)}" target="_blank" rel="noopener noreferrer" class="tp-link-muted pn-source-id-link">${escapeHtml(sr.namespace)}:${escapeHtml(sr.externalId)} ${EXT_ARROW_SVG}</a>
        </div>
      </div>
      ${canUnlink ? `<div class="pn-source-row-actions">
      ${canSplit ? renderSplitButton(sr.id) : ''}
      ${
        canUnlink
          ? `<button type="submit" formaction="${escapeHtml(unlinkAction)}" formnovalidate class="pn-fp-action-btn is-danger pn-source-unlink-btn" data-source-unlink-btn="${escapeHtml(sr.id)}" title="${escapeHtml(unlinkLabel)}" aria-label="${escapeHtml(unlinkLabel)}">${UNLINK_ICON_SVG}<span class="sr-only">${escapeHtml(unlinkLabel)}</span></button>`
          : ''
      }</div>` : ''}
    </div>`;
}

function renderSplitButton(sourceRefId = ''): string {
  return `<button type="button" class="tp-btn-outline tp-btn-sm pn-source-split-btn" data-source-split="${escapeHtml(sourceRefId)}">${escapeHtml(t('merge.split'))}</button>`;
}

export function renderWorkEditSourcesSection(options: RenderWorkEditSourcesOptions): string {
  const { handle, work, feedback, canMerge } = options;
  const linkAction = `/@${encodeURIComponent(handle)}/works/${encodeURIComponent(work.id)}/sources`;
  const canUnlink = work.sourceRefs.length > 1;
  const hasFeedback = Boolean(feedback && feedback.message.trim());
  const tone = feedback ? resolveFeedbackTone(feedback.status) : '';

  return `
    <div class="pn-edit-sources-sec"
      data-work-sources-section
      data-handle="${escapeHtml(handle)}"
      data-work-id="${escapeHtml(work.id)}"
      data-link-action="${escapeHtml(linkAction)}"
      data-unlink-label="${escapeHtml(t('sources.unlinkBtn'))}"
      data-linking-label="${escapeHtml(t('sources.linking'))}"
      data-unlinking-label="${escapeHtml(t('sources.unlinking'))}"
      data-link-btn-label="${escapeHtml(t('sources.linkBtn'))}"
      data-empty-msg="${escapeHtml(t('sources.emptyInput'))}"
      data-error-msg="${escapeHtml(t('sources.requestFailed'))}"
      data-personal-link-badge="${escapeHtml(t('sources.personalLinkBadge'))}"
      data-personal-link-hint="${escapeHtml(t('sources.personalLinkHint'))}"
      data-cover-picker-label="${escapeHtml(t('workEdit.sourceCoversLabel'))}"
      data-cover-picker-aria-tpl="${escapeHtml(t('workEdit.useSourceCoverAria', { source: '{source}' }))}">
      <div class="pn-edit-sec-head pn-edit-sources-head">
        <span class="pn-edit-label">${t('sources.sectionTitle')}</span>
        <span class="badge-mono pn-sources-count" data-sources-count>${work.sourceRefs.length}</span>
      </div>
      <div class="pn-edit-sources-list" data-work-sources-list>
        ${(work.sourceRefs as readonly SourceRefWithCover[]).map((sr) => renderSourceRow(handle, work.id, sr, canUnlink, Boolean(canMerge))).join('')}
      </div>
      <div class="pn-source-link-composer">
        <input type="text" name="sourceInput" class="pn-edit-input" data-source-link-input autocomplete="off" placeholder="${escapeHtml(t('sources.inputPlaceholder'))}" aria-label="${escapeHtml(t('sources.sectionTitle'))}" />
        <button type="submit" formaction="${escapeHtml(linkAction)}" formnovalidate class="tp-btn-outline pn-source-link-btn" data-source-link-submit>${t('sources.linkBtn')}</button>
      </div>
      ${canMerge ? `<template data-source-split-template>${renderSplitButton()}</template>` : ''}
      <p class="pn-source-feedback" role="status" aria-live="polite" data-source-feedback${hasFeedback ? ` data-tone="${escapeHtml(tone)}"` : ' hidden'}>${hasFeedback ? escapeHtml(feedback!.message) : ''}</p>
    </div>`;
}
