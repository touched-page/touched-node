import { escapeHtml } from '@touched/widgets';
import { discoverContentHref, discoverWorkHref } from '../utils/discover-links.js';
import MarkdownIt from 'markdown-it';
import { makeEditorialCoverDataUri, type DemoArticle, type DemoFootprint, type DemoUserState, type DemoWork } from '../data.js';
import { workImageUrl, cleanWorkTitle, cleanPersonName, t, getBaseRatingSemanticLabel, getRatingSemanticLabel, renderRatingStars, localizedWorkTitle, localizedPersonName, renderUserAvatarHtml, wrapWorkTitleHtml } from '../i18n.js';
import { buildNsfwCoverPresentation, currentNsfwMode, isArticleNsfw, isWorkNsfw, renderNsfwBadgeHtml } from '../utils/nsfw.js';
import { resolvePersonalCategory, resolvePersonalCoverUrl, resolvePersonalNsfw, resolvePersonalTitle } from '../utils/personal-overlay.js';
import { formatEditorialDate, formatEditorialDateTime, resolveFootprintBadges, sanitizeEditorialStatus } from '../utils/format-editorial.js';
import { decodeBasicEntities, deriveNoteExcerpt, isTitlelessArticle, stripArticlePlainText } from '../utils/article-text.js';
import { COMMENT_BODY_MAX, splitReviewQuoteAndBody } from '../utils/limits.js';
import { renderArticleCardFooter, renderCardReviewParts, renderReviewLikeFooter } from './review-display.js';
import { renderPrivateLockBadgeHtml } from './private-badge.js';
import { renderReviewerOverlapHtml, renderReviewerSubscribeHtml, type ReviewerCardSocialOptions } from '../utils/work-discovery.js';
import { getAllWorkTitleAliases } from '../utils/work-titles.js';
import { normalizeDedupTitle } from '../utils/direct-node-dedup.js';
import { normalizeIsoTimestamp } from '../utils/touched-protocol.js';
import { isVerifiedSourceRef } from '../utils/verified-sources.js';
import { renderCommentMarkdownHtml } from '../utils/comment-markdown.js';
export { computeHeatmapActivity, renderCheckinCalendarHtml } from '../utils/heatmap.js';
export { renderArticleMarkdownHtml } from '../utils/article-markdown.js';
const mdQuick = new MarkdownIt({ html: false, linkify: true, breaks: true });
mdQuick.renderer.rules.paragraph_open = () => '<p>';
export function formatArticleDate(raw?: string): string {
  return formatEditorialDate(raw);
}
function formatCommentTime(raw?: string): string {
  return formatEditorialDateTime(raw);
}
export function estimateReadingMinutes(art: { readingMinutes?: number; contentMarkdown?: string; summary?: string }): number {
  if (typeof art.readingMinutes === 'number' && art.readingMinutes > 0) return art.readingMinutes;
  const raw = (art.contentMarkdown || art.summary || '')
    .replace(/<touched-work-card\b[\s\S]*?<\/touched-work-card\s*>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[#>*`~\-\s]+/g, '');
  return Math.max(1, Math.ceil(raw.length / 400));
}
export function renderCommentInlineHtml(raw: string): string {
  return renderCommentMarkdownHtml(raw);
}
export function renderInlineComments(
  allowComments: boolean,
  comments: DemoFootprint['comments'],
  target?: { type: 'work_state' | 'footprint' | 'article'; id: string },
  options: { viewerHandle?: string | null; ownerHandle?: string; fullArticleThread?: boolean; viewerCanPublish?: boolean } = {},
): string {
  if (!allowComments) {
    return `<div class="comment-list" data-comment-policy="${t('commentsAreDisabled')}"><span class="comment-quiet-note" title="${t('commentsAreDisabled2')}">${t('commentsOff')}</span><span class="sr-only">${t('commentsAreDisabled2')}</span></div>`;
  }
  type CommentItem = DemoFootprint['comments'][number] & { pid?: string; rid?: string; like?: number; sticky?: boolean; avatarUrl?: string };
  const typedComments = comments as CommentItem[];
  const byId = new Map(typedComments.map((c) => [c.id, c]));
  const roots: CommentItem[] = [];
  const childrenByRoot = new Map<string, CommentItem[]>();
  for (const c of typedComments) {
    const candidateRoot = c.rid || (c.pid && byId.has(c.pid) ? byId.get(c.pid)!.rid || c.pid : undefined);
    const rootId = candidateRoot && byId.has(candidateRoot) ? candidateRoot : undefined;
    if (rootId) {
      const list = childrenByRoot.get(rootId) || [];
      list.push(c);
      childrenByRoot.set(rootId, list);
    } else {
      roots.push(c);
    }
  }
  const effectiveViewer = options.viewerHandle ?? null;
  const isViewerIneligible = Boolean(effectiveViewer && options.viewerCanPublish === false);
  const eligibilityNoticeHtml = isViewerIneligible
    ? `<div class="tp-comment-eligibility-notice" data-comment-eligibility-notice role="note"><p>${escapeHtml(t('comments.eligibilityNotice'))}</p><a href="/settings#sec-profile" class="tp-comment-eligibility-link">${escapeHtml(t('comments.eligibilitySettingsCta'))}</a></div>`
    : '';
  const chronologicalAll = [...typedComments].map((c, idx) => ({ c, idx })).sort((a, b) => String(a.c.createdAt || '').localeCompare(String(b.c.createdAt || '')) || a.idx - b.idx);
  const floorMap = new Map(chronologicalAll.map((entry, i) => [entry.c.id, `#${i + 1}`]));
  const canDelete = (c: CommentItem) => {
    if (!effectiveViewer) return false;
    const viewerLower = effectiveViewer.toLowerCase();
    if (options.ownerHandle && options.ownerHandle.toLowerCase() === viewerLower) return true;
    if (c.isGuest || !c.authorHandle) return false;
    return c.authorHandle.toLowerCase() === viewerLower;
  };
  const renderCommentBody = (c: CommentItem, rootId?: string) => {
    const parent = c.pid ? byId.get(c.pid) : undefined;
    const replyTargetName = c.replyTo || (parent ? cleanPersonName(parent.authorName) : undefined);
    const cleanTarget = replyTargetName ? replyTargetName.replace(/^@+/, '').trim() : '';
    if (options.fullArticleThread && rootId) {
      const rawContent = c.content || '';
      const stripped = cleanTarget && rawContent.startsWith(`@${cleanTarget}`) ? rawContent.slice(1 + cleanTarget.length).replace(/^\s+/, '') : rawContent;
      return renderCommentInlineHtml(stripped);
    }
    return `${cleanTarget && !(c.content || '').trim().startsWith('@') ? `<span class="comment-mention">@${escapeHtml(cleanTarget)}</span> ` : ''}${renderCommentInlineHtml(c.content)}`;
  };
  const replyingBarHtml = `<div class="comment-replying-bar" data-replying-bar hidden><span class="comment-replying-label" data-replying-label></span><button type="button" class="comment-replying-cancel" data-replying-cancel aria-label="${t('common.close')}">×</button></div>`;
  if (options.fullArticleThread) {
    const replyActionLabel = t('comments.replyAction');
    const replyPlaceholder = t('comments.writePlaceholder');
    const articleReplyingBarHtml = `<div class="comment-replying-bar" data-replying-bar hidden><span class="tp-replying-prefix">${t('comments.replyingToPrefix')}</span> <span class="comment-replying-label" data-replying-label></span></div>`;
    const mdToolbarHtml = `<div class="tp-comment-md-toolbar" role="toolbar" aria-label="Markdown"><button type="button" data-comment-md="bold" title="Bold" aria-label="Bold"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/></svg></button><button type="button" data-comment-md="italic" title="Italic" aria-label="Italic"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg></button><button type="button" data-comment-md="heading" title="Heading" aria-label="Heading"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16"/><path d="M4 18V6"/><path d="M20 18V6"/></svg></button><button type="button" data-comment-md="quote" title="Quote" aria-label="Quote"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></button><button type="button" data-comment-md="code" title="Code" aria-label="Code"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg></button><button type="button" data-comment-md="link" title="Link" aria-label="Link"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg></button><button type="button" data-comment-md="list" title="List" aria-label="List"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg></button><button type="button" data-comment-md="strike" title="Strikethrough" aria-label="Strikethrough"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" y1="12" x2="20" y2="12"/></svg></button><button type="button" data-comment-md="spoiler" title="Spoiler" aria-label="Spoiler"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg></button></div>`;
    const renderArticleCommentNode = (c: CommentItem, rootId?: string): string => {
      const cleanAuthor = cleanPersonName(c.authorName);
      const replyTarget = cleanAuthor.replace(/^@+/, '').trim();
      const authorMarkup = `${escapeHtml(cleanAuthor)}${cleanAuthor !== c.authorName ? `<span class="sr-only"> ${escapeHtml(c.authorName)}</span>` : ''}`;
      const parent = c.pid ? byId.get(c.pid) : undefined;
      const rawTarget = c.replyTo || (parent ? cleanPersonName(parent.authorName) : undefined);
      const cleanTarget = rawTarget ? rawTarget.replace(/^@+/, '').trim() : '';
      const targetFloor = c.pid ? floorMap.get(c.pid) : undefined;
      const showHeaderReplyTo = Boolean(rootId && c.pid && c.pid !== rootId && (targetFloor || cleanTarget));
      const replyToDisplay = targetFloor || ('@' + cleanTarget);
      const proseMarkup = renderCommentBody(c, rootId);
      const floorLabel = floorMap.get(c.id) || '#1';
      const childNodes = !rootId ? (childrenByRoot.get(c.id) || []).map((child) => renderArticleCommentNode(child, c.id)) : [];
      const childrenMarkup =
        childNodes.length > 0
          ? `<details class="comment-more-drawer tp-child-more-drawer" data-comment-replies-drawer${childNodes.length <= 3 ? ' open' : ''}><summary class="comment-more-summary"><svg class="tp-replies-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg><span class="tp-replies-expand-label">${t('comments.expandAllReplies', { count: childNodes.length })}</span><span class="tp-replies-collapse-label">${t('comments.collapseAllReplies', { count: childNodes.length })}</span><span class="sr-only"> ${t('comments.showMoreReplies', { count: Math.max(1, childNodes.length - 3) })}</span></summary><div class="comment-more-items">${childNodes.join('')}</div></details>`
          : '';
      return `
        <div class="comment-item tp-article-comment-item${rootId ? ' is-child-comment' : ''}" data-comment-item="${escapeHtml(c.id)}" data-root-id="${escapeHtml(rootId || c.id)}" data-created-at="${escapeHtml(c.createdAt)}" data-likes="${Number(c.like) || 0}">
          <div class="tp-comment-row">
            ${renderUserAvatarHtml({ handle: c.authorHandle, name: cleanAuthor, avatarUrl: c.avatarUrl, className: 'author-avatar tp-comment-avatar' })}
            <div class="tp-comment-body">
              <div class="tp-comment-head">
                <span class="tp-comment-author-meta">
                  <strong class="tp-comment-author-name">${c.authorHandle ? `<a href="/@${escapeHtml(c.authorHandle)}" class="comment-author-link">${authorMarkup}</a>` : authorMarkup}</strong>
                  ${showHeaderReplyTo ? `<span class="tp-comment-reply-to"${targetFloor ? ` data-reply-target-floor="${escapeHtml(targetFloor)}"` : ''}>${escapeHtml(t('comments.replyTarget', { target: replyToDisplay }))}</span>` : ''}
                  <time class="tp-comment-time">${escapeHtml(formatCommentTime(c.createdAt))}</time>
                </span>
                <span class="tp-comment-floor" data-comment-floor="${escapeHtml(floorLabel)}">${escapeHtml(floorLabel)}</span>
              </div>
              <div class="comment-prose">${proseMarkup}</div>
              <div class="comment-meta tp-comment-actions-row">
                <button type="button" class="comment-action-btn comment-like-btn" data-like-comment="${escapeHtml(c.id)}" aria-label="Like"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg><span data-like-count>${Number(c.like) > 0 ? Number(c.like) : ''}</span></button>
                ${isViewerIneligible ? '' : `<button type="button" class="comment-action-btn comment-reply-trigger" data-reply-to="${escapeHtml(replyTarget)}" data-reply-handle="${escapeHtml(c.authorHandle || '')}" data-comment-id="${escapeHtml(c.id)}" data-reply-rid="${escapeHtml(rootId || c.id)}" title="${escapeHtml(replyActionLabel)}" aria-label="${escapeHtml(replyActionLabel)}"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg><span>${escapeHtml(replyActionLabel)}</span></button>`}
                ${canDelete(c) ? `<button type="button" class="comment-action-btn comment-delete-btn" data-delete-comment="${escapeHtml(c.id)}" title="${escapeHtml(t('workEdit.deleteFootprintBtn'))}" aria-label="${escapeHtml(t('workEdit.deleteFootprintBtn'))}"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg><span class="sr-only">×</span></button>` : ''}
              </div>
            </div>
          </div>
          ${!rootId ? `<div class="tp-comment-children" data-comment-children="${escapeHtml(c.id)}">${childrenMarkup}</div>` : ''}
        </div>`;
    };
    const sortedRoots = [...roots].sort((a, b) => Number(Boolean(b.sticky)) - Number(Boolean(a.sticky)) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const threadItems = sortedRoots.map((c) => renderArticleCommentNode(c)).join('');
    return `
      <section id="comments" class="comment-list tp-article-comments-section" data-inline-comments="enabled" aria-label="${escapeHtml(t('comments.sectionTitle'))}">
        <div class="tp-article-comments-head">
          <h2 class="serif-heading" style="font-size:1.15rem;">${t('comments.sectionTitle')} <span class="badge-mono" data-comment-count>${comments.length}</span></h2>
          ${roots.length > 1 ? `<div class="tp-segmented-control tp-comment-sort-bar" role="group"><button type="button" class="tp-seg-btn is-active" data-comment-sort="insertedAt_desc">${t('comments.sortLatest')}</button><button type="button" class="tp-seg-btn" data-comment-sort="insertedAt_asc">${t('comments.sortOldest')}</button><button type="button" class="tp-seg-btn" data-comment-sort="like_desc">${t('comments.sortLikes')}</button></div>` : ''}
        </div>
        <div data-reply-form-home hidden></div>
        ${isViewerIneligible ? eligibilityNoticeHtml : `<form class="comment-reply-form tp-article-reply-form" data-inline-reply-form data-target-type="${target?.type || 'article'}" data-target-id="${escapeHtml(target?.id || '')}" method="POST" action="#reply">
          ${articleReplyingBarHtml}
          <div class="tp-comment-composer-box">
            <div class="tp-comment-composer-tools">
              ${mdToolbarHtml}
              <button type="button" class="tp-comment-preview-btn" data-comment-preview-toggle aria-pressed="false" data-show-label="${escapeHtml(t('comments.showPreview'))}" data-hide-label="${escapeHtml(t('comments.hidePreview'))}">${t('comments.showPreview')}</button>
            </div>
            <div class="tp-comment-preview-stage comment-prose" data-comment-preview-stage data-empty-preview="${escapeHtml(t('comments.emptyPreview'))}" hidden></div>
            <textarea name="reply" rows="2" maxlength="${COMMENT_BODY_MAX}" class="tp-textarea comment-reply-input tp-article-reply-textarea" placeholder="${escapeHtml(replyPlaceholder)}" data-default-placeholder="${escapeHtml(replyPlaceholder)}" aria-label="${escapeHtml(t('writeAReply2'))}"></textarea>
            <div class="tp-article-reply-bar">
              <span class="tp-comment-char-count" data-comment-char-count>0 / ${COMMENT_BODY_MAX}</span>
              <div class="tp-comment-submit-group">
                <button type="button" class="tp-btn-ghost tp-btn-sm tp-comment-cancel-btn" data-replying-cancel>${t('common.cancel')}</button>
                <button type="submit" class="tp-btn-solid tp-btn-sm comment-reply-btn">${t('send')}</button>
              </div>
            </div>
          </div>
        </form>`}
        <div class="tp-article-comments-items" data-article-comments-items>
          ${threadItems}
        </div>
      </section>
    `;
  }
  const itemNodes = typedComments.map((c, idx) => {
    const cleanAuthor = cleanPersonName(c.authorName);
    const authorMarkup = `${escapeHtml(cleanAuthor)}${cleanAuthor !== c.authorName ? `<span class="sr-only"> ${escapeHtml(c.authorName)}</span>` : ''}`;
    const rootId = c.rid || (c.pid && byId.has(c.pid) ? byId.get(c.pid)!.rid || c.pid : undefined) || c.id;
    const floorLabel = floorMap.get(c.id) || `#${idx + 1}`;
    return `
      <div class="comment-item" data-comment-item="${escapeHtml(c.id)}" data-root-id="${escapeHtml(rootId)}">
        <span class="comment-prose"><span class="tp-comment-floor" data-comment-floor="${escapeHtml(floorLabel)}">${escapeHtml(floorLabel)}</span> <strong>${c.authorHandle ? `<a href="/@${escapeHtml(c.authorHandle)}" class="comment-author-link">${authorMarkup}</a>` : authorMarkup}</strong><span class="comment-colon">:</span>${renderCommentBody(c)}</span>
        <span class="comment-meta">
          <time>${escapeHtml(formatCommentTime(c.createdAt))}</time>
          <button type="button" class="comment-action-btn" data-comment-id="${escapeHtml(c.id)}" data-reply-rid="${escapeHtml(rootId)}" data-reply-to="${escapeHtml(cleanAuthor.replace(/^@+/, '').trim())}" data-reply-handle="${escapeHtml(c.authorHandle || '')}" title="${escapeHtml(t('reply'))}" aria-label="${escapeHtml(t('reply'))}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg><span class="sr-only">${t('reply')}</span></button>
          ${canDelete(c) ? `<button type="button" class="comment-action-btn comment-delete-btn" data-delete-comment="${escapeHtml(c.id)}" title="${escapeHtml(t('workEdit.deleteFootprintBtn'))}" aria-label="${escapeHtml(t('workEdit.deleteFootprintBtn'))}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg><span class="sr-only">×</span></button>` : ''}
        </span>
      </div>`;
  });
  const items =
    itemNodes.length > 3
      ? `${itemNodes.slice(0, 3).join('')}
      <details class="comment-more-drawer">
        <summary class="comment-more-summary">${t('comments.showMoreReplies', { count: itemNodes.length - 3 })}</summary>
        <div class="comment-more-items">${itemNodes.slice(3).join('')}</div>
      </details>`
      : itemNodes.join('');
  return `
    <div class="comment-list" data-inline-comments="enabled">
      ${items}
      <details class="reply-drawer">
        <summary>↳ ${t('writeAReply2')}${comments.length > 0 ? `<span class="sr-only"> (${comments.length === 1 ? t('comments.replyCountOne') : `${comments.length} ${t('replies')}`})</span>` : ''}</summary>
        <form class="comment-reply-form" data-inline-reply-form data-target-type="${target?.type || 'work_state'}" data-target-id="${escapeHtml(target?.id || '')}" method="POST" action="#reply">
          ${replyingBarHtml}
          <input type="text" name="reply" maxlength="${COMMENT_BODY_MAX}" class="comment-reply-input" placeholder="${t('writeAReply')}" aria-label="${t('writeAReply2')}" />
          <button type="submit" class="comment-reply-btn">${t('send')}</button>
        </form>
      </details>
    </div>
  `;
}
export function renderPosterCard(
  st: DemoUserState,
  worksMap: Record<string, DemoWork>,
  index = 0,
  options: { hideTierBadge?: boolean; tierLabels?: Partial<Record<'5' | '4' | '3' | '2' | '1', string>>; subtitleOverride?: string; workHref?: string; isOwner?: boolean; ignorePersonalOverlay?: boolean } = {},
): string {
  const work = worksMap[st.workId];
  const ignoreOverlay = options.ignorePersonalOverlay === true;
  const isOwner = Boolean(options.isOwner);
  const title = localizedWorkTitle(work) || st.workTitle;
  const cleanGlobalTitle = cleanWorkTitle(title);
  const displayTitle = ignoreOverlay ? cleanGlobalTitle : resolvePersonalTitle(st, cleanGlobalTitle);
  const effectiveCat = ignoreOverlay ? (work?.category || st.category) : resolvePersonalCategory(st, work);
  const globalNsfw = isWorkNsfw(work);
  const effectiveNsfw = ignoreOverlay ? globalNsfw : resolvePersonalNsfw({ state: st, work, isOwner });
  const noProxy = globalNsfw || effectiveNsfw;
  const nc = buildNsfwCoverPresentation(effectiveNsfw, { revealLabel: t('nsfw.veilRevealAria'), hideLabel: t('nsfw.veilHideAria') });
  const coverUrl = (ignoreOverlay ? work?.coverUrl : resolvePersonalCoverUrl({ customCoverUrl: st.customCoverUrl, globalCoverUrl: work?.coverUrl, isOwner })) || makeEditorialCoverDataUri(cleanGlobalTitle, effectiveCat.toUpperCase());
  const baseRating = getBaseRatingSemanticLabel(st.rating);
  const semanticRating = (st.rating ? options.tierLabels?.[String(st.rating) as '5'] : undefined) || getRatingSemanticLabel(st.rating);
  const scoreText = semanticRating || t('saved3');
  const srSemantic = semanticRating && baseRating && semanticRating !== baseRating ? `<span class="sr-only"> ${escapeHtml(baseRating)}</span>` : '';
  const tierKey = baseRating && st.rating ? String(st.rating) : 'ready';
  const workHref = escapeHtml(options.workHref ?? `/works/${st.workId}`);
  const subtitle = options.subtitleOverride !== undefined ? options.subtitleOverride : (sanitizeEditorialStatus(st.statusText) || sanitizeEditorialStatus(st.partContext));
  return `<article class="poster-card" draggable="true" style="--stagger-index:${index};" data-work-id="${escapeHtml(st.workId)}" data-category="${escapeHtml(effectiveCat)}" data-status="${escapeHtml(st.status)}">
      <a href="${workHref}" class="poster-art-wrap${nc.wrapClass}"${nc.wrapAttrs} style="text-decoration:none;">
        ${options.hideTierBadge ? `<span class="poster-tier-corner" data-tier="${tierKey}">${escapeHtml(scoreText)}${srSemantic}</span>` : `<span class="poster-badge-tr" data-tier="${tierKey}">${escapeHtml(scoreText)}${srSemantic}</span>`}
        <img referrerpolicy="no-referrer" src="${escapeHtml(workImageUrl(coverUrl, noProxy))}" alt="${escapeHtml(title)}" loading="lazy"${nc.imgAttrs}${noProxy && !nc.isNsfw ? ' data-no-proxy="1"' : ''} />${nc.veilHtml}
        <div class="poster-hover-quote">${escapeHtml(splitReviewQuoteAndBody(st.summaryNote).quote)}</div>
      </a>
      <div class="poster-meta">
        <h3 class="poster-title"><a href="${workHref}" style="color:inherit;">${escapeHtml(displayTitle)}<span class="sr-only"> ${escapeHtml(title)}</span></a></h3>
        <div class="poster-sub">${escapeHtml(subtitle)}</div>
      </div>
    </article>`;
}
function toEpochMsAttr(raw?: string): string {
  const ms = Date.parse(normalizeIsoTimestamp(raw));
  return Number.isNaN(ms) ? '0' : String(ms);
}
export function renderFootprintCard(
  fp: DemoFootprint,
  worksMap: Record<string, DemoWork>,
  options: { showWorkTitle?: boolean; viewerHandle?: string | null; reviewerSocial?: ReviewerCardSocialOptions; returnTo?: string } = {},
): string {
  const showWorkTitle = options.showWorkTitle ?? true;
  const tierLabel = fp.ratingAtLog ? getRatingSemanticLabel(fp.ratingAtLog) : undefined;
  const { statusText, showFallback } = resolveFootprintBadges(fp, tierLabel, t('saved4'));
  const work = worksMap[fp.workId];
  const nsfw = isWorkNsfw(work);
  const nc = buildNsfwCoverPresentation(nsfw, { compact: true, revealLabel: t('nsfw.veilRevealAria'), hideLabel: t('nsfw.veilHideAria') });
  const fullTitle = localizedWorkTitle(work) || fp.workTitle;
  const coverUrl = work?.coverUrl || makeEditorialCoverDataUri(cleanWorkTitle(fullTitle));
  const subBtnHtml = renderReviewerSubscribeHtml({ authorHandle: fp.userHandle, viewerHandle: options.viewerHandle ?? null, social: options.reviewerSocial });
  const overlapHtml = renderReviewerOverlapHtml({ authorHandle: fp.userHandle, viewerHandle: options.viewerHandle ?? null, social: options.reviewerSocial });
  const effectiveTierAttr = fp.ratingAtLog ? ` data-tier="${fp.ratingAtLog}"` : '';
  const bodyContent = (fp.content || '').trim();
  const reviewParts = renderCardReviewParts(bodyContent);
  const expandWrapCls = reviewParts.hasExpandableBody && reviewParts.isTruncatedLead ? 'tp-card-expand-wrap is-truncated-lead' : 'tp-card-expand-wrap';
  const expandRootCls = reviewParts.hasExpandableBody ? (reviewParts.isTruncatedLead ? ' tp-review-card-content is-truncated-lead' : ' tp-review-card-content') : '';
  const expandRootAttr = reviewParts.hasExpandableBody ? ' data-review-expand-root' : '';
  const workClean = cleanWorkTitle(fullTitle);
  const workSr = workClean !== fullTitle ? `<span class="sr-only"> ${escapeHtml(fullTitle)}</span>` : '';
  const reviewFooterHtml = renderReviewLikeFooter({
    stateId: fp.id,
    likeCount: fp.likeCount,
    viewerLiked: fp.viewerLiked,
    viewerHandle: options.viewerHandle ?? null,
    returnTo: options.returnTo ?? options.reviewerSocial?.returnTo,
    expandBtnHtml: reviewParts.expandBtnHtml,
  });
  const workAliasesAttr = work ? ` data-work-aliases="${escapeHtml(getAllWorkTitleAliases(work).join(' '))}"` : '';
  const sourceRefAttr = isVerifiedSourceRef(fp.sourceRef) ? ` data-source-ref="${escapeHtml(`${fp.sourceRef.label} · ${fp.sourceRef.externalId}`)}"` : '';
  return `
    <article class="study-card" data-feed-kind="review" data-feed-ts="${toEpochMsAttr(fp.createdAt)}" data-lang="${escapeHtml(fp.language)}" data-review-id="${escapeHtml(fp.id)}" data-footprint-id="${escapeHtml(fp.id)}" data-author-handle="${escapeHtml(fp.userHandle)}"${effectiveTierAttr}${workAliasesAttr}${sourceRefAttr}>
      <div class="card-meta-row${subBtnHtml ? ' has-reviewer-action' : ''}">
        ${renderUserAvatarHtml({ handle: fp.userHandle, name: localizedPersonName(fp.userName, fp.userHandle) })}
        <div class="tp-card-meta-main">
          <div style="display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;">
            <strong><a href="/@${escapeHtml(fp.userHandle)}" style="color:var(--tp-ink);font-size:0.9rem;">${escapeHtml(cleanPersonName(localizedPersonName(fp.userName, fp.userHandle)))}<span class="sr-only"> ${escapeHtml(localizedPersonName(fp.userName, fp.userHandle))}</span></a></strong>
            ${statusText ? `<span class="badge-mono badge-accent">${escapeHtml(statusText)}</span>` : showFallback ? `<span class="badge-mono badge-accent">${escapeHtml(t('saved4'))}</span>` : ''}
            ${fp.ratingAtLog ? renderRatingStars(fp.ratingAtLog) : ''}
          </div>
          <span style="font-size:0.74rem;color:var(--tp-ink-muted);margin-top:0.15rem;">${escapeHtml(formatEditorialDate(fp.createdAt))}</span>
        </div>
        ${subBtnHtml}
      </div>
      ${overlapHtml}
      ${
        showWorkTitle
          ? `<div class="${expandWrapCls}"${expandRootAttr}><div class="feed-media-layout">
        <div class="feed-media-main">
          <div class="feed-media-copy">
             <div class="feed-media-work-title"><a href="/works/${escapeHtml(fp.workId)}" style="color:var(--tp-ink);">${wrapWorkTitleHtml(escapeHtml(workClean), workSr)}</a></div>
            ${reviewParts.bodyHtml}
          </div>
        </div>
         <a href="/works/${escapeHtml(fp.workId)}" class="feed-mini-poster${nc.wrapClass}"${nc.wrapAttrs}${nc.blurred ? '' : ' aria-hidden="true"'}>
           <img referrerpolicy="no-referrer" src="${escapeHtml(workImageUrl(coverUrl, nsfw))}" alt="" loading="lazy"${nc.imgAttrs} />${nc.veilHtml}
        </a>
      </div>${reviewFooterHtml}</div>`
          : `<div class="tp-review-card-stack${expandRootCls}"${expandRootAttr}>
        ${reviewParts.bodyHtml}
        ${reviewFooterHtml}
      </div>`
      }
    </article>
  `;
}
export function renderHomeTimelineItem(fp: DemoFootprint, worksMap: Record<string, DemoWork>): string {
  const tierLabel = fp.ratingAtLog ? getRatingSemanticLabel(fp.ratingAtLog) : undefined;
  const { statusText, showFallback } = resolveFootprintBadges(fp, tierLabel, t('saved4'));
  const work = worksMap[fp.workId];
  const fullTitle = localizedWorkTitle(work) || fp.workTitle;
  const clean = cleanWorkTitle(fullTitle);
  const sr = clean !== fullTitle ? `<span class="sr-only"> ${escapeHtml(fullTitle)}</span>` : '';
  const bodyQuote = splitReviewQuoteAndBody(fp.content || '').quote;
  const privHtml = fp.visibility === 'private' ? renderPrivateLockBadgeHtml(t('private'), { attrs: 'data-work-visibility="private"' }) : '';
  return `
    <article class="gh-timeline-item" data-lang="${escapeHtml(fp.language)}" data-review-id="${escapeHtml(fp.id)}" data-footprint-id="${escapeHtml(fp.id)}">
      <div class="gh-timeline-meta">
        <span class="badge-mono">${escapeHtml(formatEditorialDate(fp.createdAt))}</span>
        ${fp.ratingAtLog ? renderRatingStars(fp.ratingAtLog) : ''}
        ${statusText ? `<span class="badge-mono badge-accent">${escapeHtml(statusText)}</span>` : showFallback ? `<span class="badge-mono badge-accent">${escapeHtml(t('saved4'))}</span>` : ''}
        ${privHtml}
      </div>
       <div><a href="/works/${escapeHtml(fp.workId)}" class="gh-timeline-work">${wrapWorkTitleHtml(escapeHtml(clean), sr)}</a>${renderNsfwBadgeHtml(isWorkNsfw(work))}</div>
      ${bodyQuote ? `<p class="gh-timeline-note">${escapeHtml(bodyQuote)}</p>` : ''}
    </article>
  `;
}
function renderQuickNoteStreamHtml(art: DemoArticle): string {
  const raw = (art.contentMarkdown || art.summary || '')
    .replace(/<touched-work-card\b[\s\S]*?<\/touched-work-card\s*>(?:\s*<script\b[^>]*\bsrc=["'][^"']*\/widgets\.js["'][^>]*>\s*<\/script\s*>)?/gi, '')
    .trim();
  if (!raw) return '';
  const plain = stripArticlePlainText(raw);
  if (Array.from(plain).length > 320) {
    return `<p>${escapeHtml(deriveNoteExcerpt(art, 320))}</p>`;
  }
  return mdQuick.render(raw);
}
export function renderArticleCard(
  art: DemoArticle,
  worksMap?: Record<string, DemoWork>,
  options: { compactAuthor?: boolean; showCommentMeta?: boolean; viewerHandle?: string | null; reviewerSocial?: ReviewerCardSocialOptions; returnTo?: string; steamActionHeadline?: boolean; feedDay?: string; entryId?: string; reasonHtml?: string; extraMenuHtml?: string; cloudContentBase?: string; localWorkByCloudId?: Record<string, { workId: string }> } = {},
): string {
  const linkedWorkIds = Array.from(new Set([art.workId, ...(art.workIds ?? [])].filter(Boolean)));
  const linkedWorks = linkedWorkIds.map(id => worksMap?.[id]).filter((w): w is DemoWork => Boolean(w));
  const work = linkedWorks[0] ?? (art.workId ? worksMap?.[art.workId] : undefined);
  const effectiveViewer = options.viewerHandle ?? null;
  const artNsfw = isArticleNsfw(art);
  const hideNsfwWorkCover = Boolean((options.steamActionHeadline && !effectiveViewer) || (currentNsfwMode() === 'hide' && (!effectiveViewer || effectiveViewer !== art.userHandle)));
  const coverWork = hideNsfwWorkCover ? linkedWorks.find(w => !isWorkNsfw(w)) ?? (work && !isWorkNsfw(work) ? work : undefined) : work;
  const fullTitle = localizedWorkTitle(coverWork);
  const covNsfw = isWorkNsfw(coverWork) || artNsfw;
  const nc = buildNsfwCoverPresentation(covNsfw, { compact: true, revealLabel: t('nsfw.veilRevealAria'), hideLabel: t('nsfw.veilHideAria') });
  const hasTitle = !isTitlelessArticle(art);
  const cleanArtTitle = decodeBasicEntities(art.title || '').trim();
  const rawSummary = decodeBasicEntities(art.summary || '').replace(/\s+/g, ' ').trim();
  const cappedSummary = rawSummary.length > 110 ? `${rawSummary.slice(0, 110).trim()}…` : rawSummary;
  const canEdit = Boolean(!options.cloudContentBase && effectiveViewer && effectiveViewer === art.userHandle);
  const readMins = estimateReadingMinutes(art);
  const isExternalSummaryOnly = Boolean(!options.cloudContentBase && hasTitle && art.originalUrl && (art.displayMode === 'title_only' || (art.displayMode === 'summary' && (!art.contentMarkdown || art.contentMarkdown.replace(/<[^>]*>/g, '').trim() === rawSummary))));
  const privateBadgeHtml = art.visibility === 'private' ? renderPrivateLockBadgeHtml(t('notes.privateBadge'), { attrs: 'data-note-visibility="private"' }) : '';
  const linkedAliases = linkedWorks.flatMap(w => getAllWorkTitleAliases(w)).join(' ');
  const linkedAliasesAttr = linkedAliases ? ` data-work-aliases="${escapeHtml(linkedAliases)}"` : '';
  const articleHref = discoverContentHref('/articles/', art.id, options.cloudContentBase);
  const authorHref = escapeHtml(discoverContentHref('/@', art.userHandle, options.cloudContentBase));
  const titleHref = escapeHtml(isExternalSummaryOnly && art.originalUrl ? art.originalUrl : articleHref);
  const renderWorkChips = (cls: string, wrapQuotes = false) => linkedWorks.map(w => {
    const wFull = localizedWorkTitle(w);
    const wClean = cleanWorkTitle(wFull);
    const sr = wClean !== wFull ? `<span class="sr-only"> ${escapeHtml(wFull)}</span>` : '';
    return `<a href="${escapeHtml(discoverWorkHref(w.id, options.cloudContentBase, options.localWorkByCloudId?.[w.id]?.workId))}" class="${cls}">${wrapQuotes ? wrapWorkTitleHtml(escapeHtml(wClean), sr) : `${escapeHtml(wClean)}${sr}`}</a>`;
  }).join('');
  const footerHtml = renderArticleCardFooter({
    art, hasTitle, canEdit, isExternalSummaryOnly, viewerHandle: effectiveViewer, articleHref,
    returnTo: options.returnTo ?? options.reviewerSocial?.returnTo, compact: Boolean(options.compactAuthor), readOnlyLikes: Boolean(options.cloudContentBase),
  });
  const renderCover = (cls: string, label: string) => coverWork ? `<a href="${escapeHtml(articleHref)}" class="${cls}${nc.wrapClass}"${nc.wrapAttrs}${nc.blurred ? '' : ` aria-label="${escapeHtml(label)}"`}><img referrerpolicy="no-referrer" src="${escapeHtml(workImageUrl(coverWork.coverUrl || makeEditorialCoverDataUri(cleanWorkTitle(fullTitle)), covNsfw))}" alt="${escapeHtml(fullTitle)}" loading="lazy"${nc.imgAttrs} />${nc.veilHtml}</a>` : '';
  if (options.compactAuthor) {
    if (!hasTitle) {
      const miniCoverHtml = renderCover('pn-mob-cover essay-feed-cover tp-note-mini-cover', t('notes.viewDetail'));
      return `
      <article class="study-card tp-blog-compact-card is-quick-note ${coverWork ? 'has-work-cover' : ''}" data-feed-kind="article" data-note-kind="quick" data-lang="${escapeHtml(art.language)}" data-article-id="${escapeHtml(art.id)}">
        <div class="tp-post-card-body-row${coverWork ? ' has-work-cover' : ''}">
          <div class="pn-mob-body">
            <div class="tp-note-body-row">
              <div class="tp-note-body-text tp-note-prose is-clickable-note" data-note-href="${escapeHtml(articleHref)}">${renderQuickNoteStreamHtml(art)}</div>
            </div>
            <div class="pn-mob-submeta tp-note-submeta">
              ${renderWorkChips('pn-mob-tier-badge tp-blog-work-badge')}
              <a href="${escapeHtml(articleHref)}" class="pn-mob-meta-text tp-note-permalink">${escapeHtml(formatArticleDate(art.publishedAt))}</a>
               ${privateBadgeHtml}${!coverWork ? renderNsfwBadgeHtml(artNsfw) : ''}
            </div>
          </div>
          ${miniCoverHtml}
        </div>
        ${footerHtml}
      </article>`;
    }
    const coverHtml = renderCover('pn-mob-cover essay-feed-cover', cleanArtTitle);
    return `
      <article class="study-card tp-blog-compact-card ${coverWork ? 'has-work-cover' : ''}" data-feed-kind="article" data-lang="${escapeHtml(art.language)}" data-article-id="${escapeHtml(art.id)}">
        <div class="tp-post-card-body-row${coverWork ? ' has-work-cover' : ''}">
          <div class="pn-mob-body">
            <div class="pn-mob-head">
               <h3 class="serif-heading pn-mob-title"><a href="${titleHref}"${isExternalSummaryOnly ? ' target="_blank" rel="noopener noreferrer"' : ''} style="color:inherit;">${escapeHtml(cleanArtTitle)}</a>${!coverWork ? renderNsfwBadgeHtml(artNsfw) : ''}</h3>
            </div>
            <div class="pn-mob-submeta">
              ${renderWorkChips('pn-mob-tier-badge tp-blog-work-badge')}
              <span class="pn-mob-meta-text">${escapeHtml(formatArticleDate(art.publishedAt))} · ${readMins} ${t('minRead')}</span>
              ${privateBadgeHtml}
            </div>
            ${art.displayMode === 'title_only' ? '' : `<p class="impression-body essay-excerpt-clamp pn-mob-note">${escapeHtml(cappedSummary)}</p>`}
          </div>
          ${coverHtml}
        </div>
        ${footerHtml}
      </article>`;
  }
  const subBtnHtml = renderReviewerSubscribeHtml({ authorHandle: art.userHandle, viewerHandle: effectiveViewer, social: options.reviewerSocial });
  const overlapHtml = renderReviewerOverlapHtml({ authorHandle: art.userHandle, viewerHandle: effectiveViewer, social: options.reviewerSocial });
  const feedDayAttr = options.feedDay ? ` data-feed-day="${escapeHtml(options.feedDay)}"` : '';
  const entryIdAttr = options.steamActionHeadline ? ` data-feed-entry-id="${escapeHtml(options.entryId || `post:${art.id}`)}"` : '';
  const workIdAttr = options.steamActionHeadline
    ? (work ? ` data-work-id="${escapeHtml(work.id)}"` : (art.workId ? ` data-work-id="${escapeHtml(art.workId)}"` : ''))
    : '';
  const reasonHtml = options.reasonHtml || '';
  const extraMenuHtml = options.extraMenuHtml || '';
  const postedVerbHtml = options.steamActionHeadline ? `<span class="tp-feed-action-verb">${escapeHtml(t('feed.postedEssay'))}</span>` : '';
  const postDedupAttrs = ` data-feed-author-handle="${escapeHtml(art.userHandle.toLowerCase())}" data-feed-post-slug="${escapeHtml((art.id || '').trim().toLowerCase())}"${cleanArtTitle ? ` data-feed-post-title-norm="${escapeHtml(normalizeDedupTitle(cleanArtTitle))}"` : ''}`;
  if (!hasTitle) {
    const noteBodyHtml = `<div class="feed-media-copy">
        <div class="tp-note-prose tp-note-card-prose is-clickable-note" data-note-href="${escapeHtml(articleHref)}">${renderQuickNoteStreamHtml(art)}</div>
        ${linkedWorks.length ? `<div class="tp-note-works-row">${renderWorkChips('pill tp-note-work-pill', true)}</div>` : ''}
      </div>`;
    return `
    <article class="study-card is-quick-note" data-feed-kind="article"${entryIdAttr}${workIdAttr}${postDedupAttrs} data-feed-ts="${toEpochMsAttr(art.publishedAt)}"${feedDayAttr} data-note-kind="quick" data-lang="${escapeHtml(art.language)}" data-article-id="${escapeHtml(art.id)}" data-author-handle="${escapeHtml(art.userHandle)}"${linkedAliasesAttr}>
      ${reasonHtml}
      <div class="card-meta-row${subBtnHtml ? ' has-reviewer-action' : ''}${extraMenuHtml ? ' has-card-more' : ''}">
        ${renderUserAvatarHtml({ handle: art.userHandle, name: localizedPersonName(art.userName, art.userHandle) })}
        <div class="tp-card-meta-main">
          <div style="display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;">
             <strong><a href="${authorHref}" style="color:var(--tp-ink);font-size:0.9rem;">${escapeHtml(cleanPersonName(localizedPersonName(art.userName, art.userHandle)))}<span class="sr-only"> ${escapeHtml(localizedPersonName(art.userName, art.userHandle))}</span></a></strong>
             ${postedVerbHtml}
             ${privateBadgeHtml}${!coverWork ? renderNsfwBadgeHtml(artNsfw) : ''}
          </div>
          <span style="font-size:0.74rem;color:var(--tp-ink-muted);margin-top:0.15rem;">${escapeHtml(formatArticleDate(art.publishedAt))}${readMins > 1 ? ` · ${readMins} ${t('minRead')}` : ''}</span>
        </div>
        ${subBtnHtml}${extraMenuHtml}
      </div>
      ${overlapHtml}
      ${coverWork ? `<div class="feed-media-layout essay-feed-layout is-quick-note-layout"><div class="feed-media-main">${noteBodyHtml}</div>${renderCover('feed-mini-poster essay-feed-cover', t('notes.viewDetail'))}</div>${footerHtml}` : `${noteBodyHtml}${footerHtml}`}
    </article>`;
  }

  const postBodyHtml = `<div class="feed-media-copy">
      <h3 class="serif-heading" style="font-size:1.05rem;margin:0 0 0.3rem;">
          <a href="${titleHref}"${isExternalSummaryOnly ? ' target="_blank" rel="noopener noreferrer"' : ''} style="color:var(--tp-ink);">${escapeHtml(cleanArtTitle)}</a>${!coverWork ? renderNsfwBadgeHtml(artNsfw) : ''}
      </h3>
      ${art.displayMode === 'title_only' ? '' : `<p class="impression-body essay-excerpt-clamp" style="color:var(--tp-ink-secondary);">${escapeHtml(cappedSummary)}</p>`}
      ${linkedWorks.length ? `<div class="tp-note-works-row">${renderWorkChips('pill tp-note-work-pill', true)}</div>` : ''}
    </div>`;
  return `
    <article class="study-card" data-feed-kind="article"${entryIdAttr}${workIdAttr}${postDedupAttrs} data-feed-ts="${toEpochMsAttr(art.publishedAt)}"${feedDayAttr} data-lang="${escapeHtml(art.language)}" data-article-id="${escapeHtml(art.id)}" data-author-handle="${escapeHtml(art.userHandle)}"${linkedAliasesAttr}>
      ${reasonHtml}
      <div class="card-meta-row${subBtnHtml ? ' has-reviewer-action' : ''}${extraMenuHtml ? ' has-card-more' : ''}">
        ${renderUserAvatarHtml({ handle: art.userHandle, name: localizedPersonName(art.userName, art.userHandle) })}
        <div class="tp-card-meta-main">
          <div style="display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;">
             <strong><a href="${authorHref}" style="color:var(--tp-ink);font-size:0.9rem;">${escapeHtml(cleanPersonName(localizedPersonName(art.userName, art.userHandle)))}<span class="sr-only"> ${escapeHtml(localizedPersonName(art.userName, art.userHandle))}</span></a></strong>
            ${postedVerbHtml}
            ${privateBadgeHtml}
            <span class="sr-only">${t('article')}</span>
          </div>
          <span style="font-size:0.74rem;color:var(--tp-ink-muted);margin-top:0.15rem;">${escapeHtml(formatArticleDate(art.publishedAt))} · ${readMins} ${t('minRead')}</span>
        </div>
        ${subBtnHtml}${extraMenuHtml}
      </div>
      ${overlapHtml}
      ${coverWork ? `<div class="feed-media-layout essay-feed-layout"><div class="feed-media-main">${postBodyHtml}</div>${renderCover('feed-mini-poster essay-feed-cover', cleanArtTitle)}</div>${footerHtml}` : `${postBodyHtml}${footerHtml}`}
    </article>
  `;
}
