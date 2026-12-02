import { escapeHtml } from '@touched/widgets';
import { normalizeTopicVisibility, type DemoTopic } from '../data.js';
import { t } from '../i18n.js';

export interface ActiveTopicRef {
  id: string;
  title: string;
}

const ELLIPSIS_SVG =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="5" cy="12" r="1.65" fill="currentColor"/><circle cx="12" cy="12" r="1.65" fill="currentColor"/><circle cx="19" cy="12" r="1.65" fill="currentColor"/></svg>';
const POSTER_SVG =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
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
  scope: 'mobile' | 'desktop';
  activeTopic?: ActiveTopicRef;
}): string {
  const { handle, scope, activeTopic } = input;
  const baseHref = `/@${encodeURIComponent(handle)}/topics`;
  const tpl = t('topicPage.editActiveTopic', { title: '{title}' });
  const label = activeTopic ? t('topicPage.editActiveTopic', { title: activeTopic.title }) : '';
  const href = activeTopic ? `${baseHref}/${encodeURIComponent(activeTopic.id)}/edit` : '#';
  return `<a href="${escapeHtml(href)}" class="tp-mob-more-item tp-more-edit-topic-item" role="menuitem" data-edit-active-topic data-edit-topic-scope="${scope}" data-edit-topic-base="${escapeHtml(baseHref)}" data-edit-topic-tpl="${escapeHtml(tpl)}"${activeTopic ? ` title="${escapeHtml(label)}"` : ' hidden'}>${EDIT_PEN_SVG}<span class="tp-mob-more-label" data-edit-active-topic-label>${escapeHtml(label)}</span></a>`;
}

export function renderManageTopicsMenuItem(scope: 'mobile' | 'desktop'): string {
  const markerAttr = scope === 'mobile' ? 'data-mob-more-manage-topics' : 'data-pc-more-manage-topics';
  return `<button type="button" class="tp-mob-more-item" role="menuitem" data-open-manage-topics ${markerAttr}>${MANAGE_TOPICS_SVG}<span class="tp-mob-more-label">${escapeHtml(t('topicPage.manageTopics'))}</span></button>`;
}

export function renderDesktopLibraryMoreMenu(input: {
  handle: string;
  activeTopic?: ActiveTopicRef;
}): string {
  const { handle, activeTopic } = input;
  const moreLabel = escapeHtml(t('wave2.mobMoreActions'));
  const posterHref = `/@${encodeURIComponent(handle)}/poster`;
  return `<div class="tp-mob-more-wrap tp-pc-more-wrap" data-mob-more-wrap data-pc-more-wrap>
    <button type="button" class="pn-sidebar-ghost-btn tp-mob-more-trigger" data-mob-more-trigger data-pc-more-trigger aria-haspopup="menu" aria-expanded="false" aria-controls="pn-pc-more-menu" title="${moreLabel}" aria-label="${moreLabel}">${ELLIPSIS_SVG}<span class="sr-only">${moreLabel}</span></button>
    <div id="pn-pc-more-menu" class="tp-select-popover tp-mob-more-popover" data-mob-more-menu="desktop" role="menu" aria-label="${moreLabel}" hidden>
      ${renderEditActiveTopicMenuItem({ handle, scope: 'desktop', activeTopic })}
      ${renderManageTopicsMenuItem('desktop')}
      <div class="tp-mob-more-sep" role="separator"></div>
      <a href="${escapeHtml(posterHref)}" class="tp-mob-more-item" role="menuitem" data-open-poster-page data-pc-more-poster>${POSTER_SVG}<span class="tp-mob-more-label">${escapeHtml(t('wave2.mobMenuPoster'))}</span></a>
    </div>
  </div>`;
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

export function renderManageTopicsDialog(handle: string, topics: DemoTopic[]): string {
  const encodedHandle = encodeURIComponent(handle);
  const newTopicHref = `/@${encodedHandle}/topics/new`;
  const manageTitle = t('topicPage.manageTopics');
  const newTopicLabel = t('topicPage.newTopicBtn');
  const closeLabel = t('common.close');
  const shareLabel = t('topicPage.shareTopic');
  const editLabel = t('topicPage.editTopic');

  const bodyHtml =
    topics.length > 0
      ? `<ul class="tp-manage-topics-list" data-manage-topics-list>
          ${topics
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
            .join('')}
        </ul>`
      : `<div class="tp-manage-topics-empty" data-manage-topics-empty>
          <p class="tp-manage-topics-empty-text">${escapeHtml(t('topicPage.manageEmpty'))}</p>
          <a href="${escapeHtml(newTopicHref)}" class="tp-btn-solid tp-btn-sm" data-manage-topics-empty-new>${escapeHtml(newTopicLabel)}</a>
        </div>`;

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
