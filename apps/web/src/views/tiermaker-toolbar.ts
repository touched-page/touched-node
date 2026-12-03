import { escapeHtml } from '@touched/widgets';
import type { DemoTopic } from '../data.js';
import { t } from '../i18n.js';
import { renderCopyDiscourseButton } from '../utils/discourse-markdown.js';

export interface RenderTiermakerToolbarOptions {
  handle: string;
  libraryView: string;
  isOwner: boolean;
  hasPublicExport: boolean;
  hasInitialOverflowRows: boolean;
  topics: DemoTopic[];
  activeTopicId?: string;
}

const BACK_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>';
const MANAGE_TOPIC_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>';
const SHARE_TOPIC_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
const EXPAND_ALL_ICON_SVG =
  '<svg class="tm-expand-all-icon tm-icon-expand" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 9 5-5 5 5"/><path d="m7 15 5 5 5-5"/><line x1="4" y1="12" x2="20" y2="12"/></svg>';
const COLLAPSE_ALL_ICON_SVG =
  '<svg class="tm-expand-all-icon tm-icon-collapse" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 4 5 5 5-5"/><path d="m7 20 5-5 5 5"/><line x1="4" y1="12" x2="20" y2="12"/></svg>';
const EXPORT_POSTER_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>';

export function renderTiermakerToolbar(opts: RenderTiermakerToolbarOptions): string {
  const { handle, libraryView, isOwner, hasPublicExport, hasInitialOverflowRows, topics, activeTopicId } = opts;
  const escapedHandle = escapeHtml(handle);
  const expandAllLabel = t('library.expandAllRows');
  const topicOptions = topics
    .map(tp => `<option value="${escapeHtml(tp.id)}" ${activeTopicId === tp.id ? 'selected' : ''}>${escapeHtml(tp.title)} (${tp.items.length})</option>`)
    .join('');

  return `<div class="section-title-row tm-toolbar" data-tm-toolbar>
              <div class="tm-toolbar-left"><a href="/@${escapedHandle}?tab=library" class="pill tp-icon-pill ${libraryView === 'workbench' ? 'is-active' : ''}" data-library-view-btn="workbench" title="${escapeHtml(t('library.backToLibrary'))}" aria-label="${escapeHtml(t('library.backToLibrary'))}">${BACK_ICON_SVG}<span class="sr-only">← ${t('library.backToLibrary')}</span></a><select class="pill tm-scope-select" data-tm-scope-select aria-label="Ranking scope"><option value="">${t('library.globalRankings')}</option>${topicOptions}${isOwner ? `<option value="__new__">${t('topicEdit.newBtn')}</option>` : ''}</select>${isOwner ? `<a id="tm-manage-topic-link" data-base-href="/@${escapedHandle}/topics" href="/@${escapedHandle}/topics/${escapeHtml(activeTopicId || 'global')}/edit" class="pill tp-icon-pill" title="${escapeHtml(t('topicEdit.manageBtn'))}" aria-label="${escapeHtml(t('topicEdit.manageBtn'))}">${MANAGE_TOPIC_ICON_SVG}<span class="sr-only">${t('topicEdit.manageBtn')}</span></a>` : ''}<button type="button" id="tm-share-topic-btn" class="pill tp-icon-pill" data-copy-topic-url="${activeTopicId ? `/t/${escapeHtml(activeTopicId)}` : ''}"${activeTopicId ? '' : ' hidden'} title="${escapeHtml(t('topicPage.shareTopic'))}" aria-label="${escapeHtml(t('topicPage.shareTopic'))}">${SHARE_TOPIC_ICON_SVG}<span class="sr-only">${escapeHtml(t('topicPage.shareTopic'))}</span></button></div>
              <div class="pill-bar tm-toolbar-right"><button type="button" class="pill tp-icon-pill tm-expand-all-btn" data-tm-expand-all aria-pressed="false"${isOwner && hasInitialOverflowRows ? '' : ' hidden'} title="${escapeHtml(expandAllLabel)}" aria-label="${escapeHtml(expandAllLabel)}">${EXPAND_ALL_ICON_SVG}${COLLAPSE_ALL_ICON_SVG}<span class="sr-only" data-tm-expand-all-label>${escapeHtml(expandAllLabel)}</span></button><div class="tm-zoom-pill" role="group" aria-label="Poster zoom"><button type="button" class="tm-zoom-btn" data-tm-zoom="out" aria-label="Zoom out">−</button><span class="tm-zoom-val" data-tm-zoom-label>100%</span><button type="button" class="tm-zoom-btn" data-tm-zoom="in" aria-label="Zoom in">+</button></div>${hasPublicExport ? renderCopyDiscourseButton('tiermaker') : ''}<a href="/@${escapedHandle}/poster" class="pill tp-icon-pill" data-open-poster-page title="${escapeHtml(t('library.exportPoster'))}" aria-label="${escapeHtml(t('library.exportPoster'))}">${EXPORT_POSTER_ICON_SVG}<span class="sr-only">${t('library.exportPoster')}</span></a><span role="status" class="badge-mono" data-tier-save-status hidden></span><span role="status" class="sr-only" data-copy-md-status aria-live="polite"></span></div>
            </div>`;
}
