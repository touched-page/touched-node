import { escapeHtml } from '@touched/widgets';
import { normalizeTopicVisibility, type DemoTopic } from '../data.js';
import { t } from '../i18n.js';

export interface ActiveTopicRef {
  id: string;
  title: string;
}

const MANAGE_TOPICS_SVG =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>';
const EDIT_PEN_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
const SHARE_LINK_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
const CLOSE_X_SVG =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
const VIS_PUBLIC_SVG =
  '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';
const VIS_UNLISTED_SVG =
  '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
const VIS_PRIVATE_SVG =
  '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';

export function renderEditActiveTopicMenuItem(input: {
  handle: string;
  scope: 'mobile';
  activeTopic?: ActiveTopicRef;
}): string {
  const { handle, scope, activeTopic } = input;
  const baseHref = `/@${encodeURIComponent(handle)}/topics`;
  const tpl = t('topicPage.editActiveTopic', { title: '{title}' });
  const label = activeTopic ? t('topicPage.editActiveTopic', { title: activeTopic.title }) : '';
  const href = activeTopic ? `${baseHref}/${encodeURIComponent(activeTopic.id)}/edit` : '#';
  return `<a href="${escapeHtml(href)}" class="tp-mob-more-item tp-more-edit-topic-item" role="menuitem" data-edit-active-topic data-edit-topic-scope="${scope}" data-edit-topic-base="${escapeHtml(baseHref)}" data-edit-topic-tpl="${escapeHtml(tpl)}"${activeTopic ? ` title="${escapeHtml(label)}"` : ' hidden'}>${EDIT_PEN_SVG}<span class="tp-mob-more-label" data-edit-active-topic-label>${escapeHtml(label)}</span></a>`;
}

export function renderManageTopicsMenuItem(scope: 'mobile'): string {
  return `<button type="button" class="tp-mob-more-item" role="menuitem" data-open-manage-topics data-mob-more-manage-topics data-manage-scope="${scope}">${MANAGE_TOPICS_SVG}<span class="tp-mob-more-label">${escapeHtml(t('topicPage.manageTopics'))}</span></button>`;
}

function renderTopicVisibilityBadge(rawVisibility?: DemoTopic['visibility']): string {
  const vis = normalizeTopicVisibility(rawVisibility);
  const icon = vis === 'private' ? VIS_PRIVATE_SVG : vis === 'unlisted' ? VIS_UNLISTED_SVG : VIS_PUBLIC_SVG;
  const label =
    vis === 'private'
      ? t('topicPage.visPrivate')
      : vis === 'unlisted'
        ? t('topicPage.visUnlistedShort')
        : t('topicPage.visPublic');
  return `<span class="tp-manage-topic-vis" data-topic-visibility="${vis}">${icon}<span>${escapeHtml(label)}</span></span>`;
}

export function renderManageTopicsDialog(
  handle: string,
  topics: DemoTopic[],
  nonArchivedWorkCount = 0,
): string {
  const encodedHandle = encodeURIComponent(handle);
  const newTopicHref = `/@${encodedHandle}/topics/new`;
  const libraryHref = `/@${encodedHandle}?tab=library`;
  const tierLabelsHref = '/settings#settings-tier-labels';
  const manageTitle = t('topicPage.manageTopics');
  const newTopicLabel = t('topicPage.newTopicBtn');
  const closeLabel = t('common.close');
  const shareLabel = t('topicPage.shareTopic');
  const editLabel = t('topicPage.editTopic');
  const fullLibraryLabel = t('topicPage.fullLibrary');
  const defaultBadgeLabel = t('topicPage.defaultBadge');
  const copyLibraryLabel = t('topicPage.copyLibraryLink');
  const libraryCopiedLabel = t('topicPage.libraryLinkCopied');
  const editGlobalLabel = t('topicPage.editGlobalTierLabels');
  const safeGlobalCount = Math.max(0, Math.floor(nonArchivedWorkCount));
  const globalCountText = safeGlobalCount === 1
    ? t('topicPage.worksCountOne')
    : t('topicPage.worksCount', { count: safeGlobalCount });

  const pinnedGlobalRowHtml = `<li class="tp-manage-topic-row tp-manage-topic-row-global" data-manage-topic-global>
    <div class="tp-manage-topic-main">
      <a href="${escapeHtml(libraryHref)}" class="tp-manage-topic-title" data-manage-topic-global-link title="${escapeHtml(fullLibraryLabel)}">${escapeHtml(fullLibraryLabel)}</a>
      <div class="tp-manage-topic-meta">
        <span class="tp-manage-topic-count" data-manage-global-count>${escapeHtml(globalCountText)}</span>
        <span class="tp-manage-topic-sep" aria-hidden="true">·</span>
        <span class="tp-manage-topic-vis" data-topic-visibility="default">${escapeHtml(defaultBadgeLabel)}</span>
      </div>
    </div>
    <div class="tp-manage-topic-actions">
      <button type="button" class="tp-btn-outline tp-icon-btn tp-manage-topic-btn" data-copy-topic-url="${escapeHtml(libraryHref)}" data-copy-toast-message="${escapeHtml(libraryCopiedLabel)}" data-manage-global-share title="${escapeHtml(copyLibraryLabel)}" aria-label="${escapeHtml(copyLibraryLabel)}">${SHARE_LINK_SVG}<span class="sr-only">${escapeHtml(copyLibraryLabel)}</span></button>
      <a href="${escapeHtml(tierLabelsHref)}" class="tp-btn-outline tp-icon-btn tp-manage-topic-btn" data-manage-global-edit title="${escapeHtml(editGlobalLabel)}" aria-label="${escapeHtml(editGlobalLabel)}">${EDIT_PEN_SVG}<span class="sr-only">${escapeHtml(editGlobalLabel)}</span></a>
    </div>
  </li>`;

  const customRowsHtml = topics
    .map((tp) => {
      const count = tp.items.length;
      const countText = count === 1 ? t('topicPage.worksCountOne') : t('topicPage.worksCount', { count });
      const shareUrl = `/t/${encodeURIComponent(tp.id)}`;
      const editUrl = `/@${encodedHandle}/topics/${encodeURIComponent(tp.id)}/edit`;
      return `<li class="tp-manage-topic-row" data-manage-topic-row="${escapeHtml(tp.id)}">
        <div class="tp-manage-topic-main">
          <a href="${escapeHtml(shareUrl)}" class="tp-manage-topic-title" data-manage-topic-link="${escapeHtml(tp.id)}" title="${escapeHtml(tp.title)}">${escapeHtml(tp.title)}</a>
          <div class="tp-manage-topic-meta">
            <span class="tp-manage-topic-count">${escapeHtml(countText)}</span>
            <span class="tp-manage-topic-sep" aria-hidden="true">·</span>
            ${renderTopicVisibilityBadge(tp.visibility)}
          </div>
        </div>
        <div class="tp-manage-topic-actions">
          <button type="button" class="tp-btn-outline tp-icon-btn tp-manage-topic-btn" data-copy-topic-url="${escapeHtml(shareUrl)}" data-manage-topic-share="${escapeHtml(tp.id)}" title="${escapeHtml(shareLabel)}" aria-label="${escapeHtml(shareLabel)}">${SHARE_LINK_SVG}<span class="sr-only">${escapeHtml(shareLabel)}</span></button>
          <a href="${escapeHtml(editUrl)}" class="tp-btn-outline tp-icon-btn tp-manage-topic-btn" data-manage-topic-edit="${escapeHtml(tp.id)}" title="${escapeHtml(editLabel)}" aria-label="${escapeHtml(editLabel)}">${EDIT_PEN_SVG}<span class="sr-only">${escapeHtml(editLabel)}</span></a>
        </div>
      </li>`;
    })
    .join('');

  const emptyHintHtml =
    topics.length === 0
      ? `<div class="tp-manage-topics-empty" data-manage-topics-empty>
          <p class="tp-manage-topics-empty-text">${escapeHtml(t('topicPage.manageEmpty'))}</p>
          <a href="${escapeHtml(newTopicHref)}" class="tp-btn-solid tp-btn-sm" data-manage-topics-empty-new>${escapeHtml(newTopicLabel)}</a>
        </div>`
      : '';

  const bodyHtml = `<ul class="tp-manage-topics-list" data-manage-topics-list>
      ${pinnedGlobalRowHtml}
      ${customRowsHtml}
    </ul>${emptyHintHtml}`;

  return `
<dialog id="tp-manage-topics-dialog" class="pn-modal-dialog tp-manage-topics-dialog" data-manage-topics-dialog data-study-handle="${escapeHtml(handle)}" aria-labelledby="tp-manage-topics-title" tabindex="-1">
  <div class="tp-manage-topics-shell">
    <div class="tp-manage-topics-head">
      <div class="tp-manage-topics-heading">
        <h3 id="tp-manage-topics-title" class="serif-heading tp-manage-topics-title">${escapeHtml(manageTitle)}</h3>
        <span class="tp-manage-topics-count" data-manage-topics-count>(${topics.length})</span>
      </div>
      <div class="tp-manage-topics-head-actions">
        <a href="${escapeHtml(newTopicHref)}" class="tp-btn-solid tp-btn-sm tp-manage-topics-new-btn" data-manage-topics-new>${escapeHtml(newTopicLabel)}</a>
        <button type="button" class="tp-close-btn tp-manage-topics-close" data-close-stage-dialog title="${escapeHtml(closeLabel)}" aria-label="${escapeHtml(closeLabel)}">${CLOSE_X_SVG}</button>
      </div>
    </div>
    <div class="tp-manage-topics-body">
      ${bodyHtml}
    </div>
  </div>
</dialog>`;
}
