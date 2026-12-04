import { escapeHtml } from '@touched/widgets';
import type { DemoArticle } from '../data.js';
import { t } from '../i18n.js';
import {
  shouldClampCardReview,
  shouldClampStageBody,
  splitReviewQuoteAndBody,
} from '../utils/limits.js';
import { renderReviewInlineHtml } from '../utils/review-inline.js';
import { buildLoginHref, sanitizeSafeRelativePath } from '../utils/auth-path.js';
import {
  FEED_CARD_BODY_CLASS,
  FEED_CARD_FOOTER_CLASS,
  FEED_CARD_TITLE_CLASS,
} from './feed-card.js';

const REVIEW_HEART_SVG =
  '<svg class="tp-review-like-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';

const EDIT_PENCIL_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';

const REPLY_BUBBLE_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';

const EXT_LINK_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';

function renderPublicLikeCount(count: number): string {
  return count > 0
    ? `<span class="tp-review-like-count" data-feed-public-like-count="${count}">${REVIEW_HEART_SVG} ${count}</span>`
    : '';
}

export function renderArticleLikeControl(opts: {
  articleId: string;
  visibility?: 'public' | 'private';
  likeCount?: number;
  likedByViewer?: boolean;
  viewerHandle?: string | null;
  returnTo?: string;
  className?: string;
  readOnly?: boolean;
}): string {
  if (opts.visibility === 'private') return '';
  const count = Math.max(0, Math.floor(Number(opts.likeCount) || 0));
  if (opts.readOnly) return renderPublicLikeCount(count);
  const countHtml = `<span class="tp-review-like-count" data-article-like-count>${count > 0 ? count : ''}</span>`;
  const extraCls = opts.className ? ` ${opts.className}` : '';
  if (!opts.viewerHandle) {
    const safeReturnTo =
      sanitizeSafeRelativePath(opts.returnTo) || `/articles/${encodeURIComponent(opts.articleId)}`;
    const loginHref = buildLoginHref(safeReturnTo);
    const label = escapeHtml(t('discover.likePost'));
    return `<a href="${escapeHtml(loginHref)}" class="tp-review-like-btn tp-article-like-btn tp-review-like-guest${extraCls}" data-article-like-guest data-article-id="${escapeHtml(opts.articleId)}" aria-label="${label}" title="${label}">${REVIEW_HEART_SVG}${countHtml}</a>`;
  }
  const liked = Boolean(opts.likedByViewer);
  const label = escapeHtml(liked ? t('discover.unlikePost') : t('discover.likePost'));
  return `<button type="button" class="tp-review-like-btn tp-article-like-btn${liked ? ' is-liked' : ''}${extraCls}" data-article-like-btn data-article-id="${escapeHtml(opts.articleId)}" data-like-count="${count}" aria-pressed="${liked ? 'true' : 'false'}" aria-label="${label}" title="${label}">${REVIEW_HEART_SVG}${countHtml}</button>`;
}

export function renderArticleCardFooter(opts: {
  art: DemoArticle;
  hasTitle: boolean;
  canEdit: boolean;
  isExternalSummaryOnly: boolean;
  viewerHandle?: string | null;
  returnTo?: string;
  compact?: boolean;
  articleHref?: string;
  readOnlyLikes?: boolean;
}): string {
  const { art, hasTitle, canEdit, isExternalSummaryOnly, viewerHandle, returnTo, compact } = opts;
  const articleHref = escapeHtml(opts.articleHref ?? `/articles/${art.id}`);
  const readLinkHtml = !hasTitle
    ? `<a href="${articleHref}" class="tp-post-footer-ctrl tp-post-footer-read tp-note-permalink-cta">${t('notes.viewDetail')}</a>`
    : isExternalSummaryOnly && art.originalUrl
      ? `<a href="${escapeHtml(art.originalUrl)}" target="_blank" rel="noopener noreferrer" class="tp-post-footer-ctrl tp-post-footer-read">${t('originalPost')}</a><a href="${articleHref}" class="sr-only">${t('readMore')}</a>`
      : `<a href="${articleHref}" class="tp-post-footer-ctrl tp-post-footer-read">${t('readMore')}</a>`;
  const editLinkHtml = canEdit
    ? `<a href="/write?edit=${encodeURIComponent(art.id)}" class="tp-post-footer-ctrl tp-post-footer-icon tp-link-muted" title="${escapeHtml(t('workEdit.editFootprintBtn'))}" aria-label="${escapeHtml(t('workEdit.editFootprintBtn'))}" data-edit-article-link="${escapeHtml(art.id)}">${EDIT_PENCIL_SVG}<span class="sr-only">${t('workEdit.editFootprintBtn')}</span></a>`
    : '';
  const replyCountAria = art.comments.length === 1 ? t('comments.replyCountOne') : `${art.comments.length} ${t('replies')}`;
  const commentHtml = !art.allowComments
    ? `<span class="tp-post-footer-ctrl comment-quiet-note" title="${escapeHtml(t('commentsAreDisabled2'))}">${t('commentsOff')}</span><span class="sr-only">${t('commentsAreDisabled2')}</span>`
    : art.comments.length > 0
      ? `<a href="${articleHref}#comments" class="tp-post-footer-ctrl tp-link-muted comment-count-link" data-article-comment-count="${art.comments.length}" title="${escapeHtml(replyCountAria)}" aria-label="${escapeHtml(replyCountAria)}">${REPLY_BUBBLE_SVG}<span>${art.comments.length}</span></a>`
      : !hasTitle
        ? `<a href="${articleHref}#comments" class="tp-post-footer-ctrl tp-post-footer-icon tp-link-muted comment-count-link" title="${escapeHtml(t('reply'))}" aria-label="${escapeHtml(t('reply'))}">${REPLY_BUBBLE_SVG}<span class="sr-only">${t('reply')}</span></a>`
        : '';
  const likeHtml = renderArticleLikeControl({
    articleId: art.id,
    visibility: art.visibility,
    likeCount: art.likeCount,
    likedByViewer: art.likedByViewer,
    viewerHandle,
    returnTo,
    readOnly: opts.readOnlyLikes,
    className: 'tp-post-footer-ctrl',
  });
  const extLinkHtml =
    !isExternalSummaryOnly && art.originalUrl
      ? `<a href="${escapeHtml(art.originalUrl)}" target="_blank" rel="noopener noreferrer" class="tp-post-footer-ctrl tp-post-footer-icon tp-link-muted" title="${escapeHtml(t('originalPost'))}" aria-label="${escapeHtml(t('originalPost'))}">${EXT_LINK_SVG}<span class="sr-only">${t('originalPost')}</span></a>`
      : '';
  const rightHtml = `${editLinkHtml}${extLinkHtml}`;
  return `<div class="tp-post-card-footer${compact ? ' tp-post-card-footer-compact' : ` ${FEED_CARD_FOOTER_CLASS}`}" data-post-card-footer><div class="tp-post-card-footer-left">${readLinkHtml}${commentHtml}${likeHtml}</div>${rightHtml ? `<div class="tp-post-card-footer-right tp-post-footer-right">${rightHtml}</div>` : ''}</div>`;
}

export function renderReviewLikeFooter(opts: {
  stateId: string;
  likeCount?: number;
  viewerLiked?: boolean;
  viewerHandle?: string | null;
  returnTo?: string;
  expandBtnHtml?: string;
  extraLeftHtml?: string;
  extraRightHtml?: string;
  readOnlyLikes?: boolean;
  feedCard?: boolean;
}): string {
  const count = Math.max(0, Math.floor(Number(opts.likeCount) || 0));
  const countHtml = `<span class="tp-review-like-count" data-review-like-count>${count > 0 ? count : ''}</span>`;
  const expandHtml = opts.expandBtnHtml || '';
  const extraLeft = opts.extraLeftHtml || '';
  const extraRight = opts.extraRightHtml || '';
  const footerCls = `tp-review-card-footer${opts.feedCard !== false ? ` ${FEED_CARD_FOOTER_CLASS}` : ''}${expandHtml ? ' has-expand' : ''}${extraRight ? ' has-right-action' : ''}`;
  const likeControlHtml = opts.readOnlyLikes ? renderPublicLikeCount(count) : !opts.viewerHandle
    ? (() => {
        const safeReturnTo = sanitizeSafeRelativePath(opts.returnTo) || '/';
        const loginHref = buildLoginHref(safeReturnTo);
        const label = escapeHtml(t('discover.likeReview'));
        return `<a href="${escapeHtml(loginHref)}" class="tp-review-like-btn tp-review-like-guest" data-review-like-guest data-state-id="${escapeHtml(opts.stateId)}" aria-label="${label}" title="${label}">${REVIEW_HEART_SVG}${countHtml}</a>`;
      })()
    : (() => {
        const liked = Boolean(opts.viewerLiked);
        const label = escapeHtml(liked ? t('discover.unlikeReview') : t('discover.likeReview'));
        return `<button type="button" class="tp-review-like-btn${liked ? ' is-liked' : ''}" data-review-like-btn data-state-id="${escapeHtml(opts.stateId)}" data-like-count="${count}" aria-pressed="${liked ? 'true' : 'false'}" aria-label="${label}" title="${label}">${REVIEW_HEART_SVG}${countHtml}</button>`;
      })();
  if (!expandHtml && !likeControlHtml && !extraLeft && !extraRight) return '';
  if (!extraLeft && !extraRight) {
    return `<div class="${footerCls}">${expandHtml}${likeControlHtml}</div>`;
  }
  return `<div class="${footerCls}"><div class="tp-review-footer-left">${expandHtml}${likeControlHtml}${extraLeft}</div>${extraRight ? `<div class="tp-review-footer-right">${extraRight}</div>` : ''}</div>`;
}

export interface CardReviewParts {
  bodyHtml: string;
  expandBtnHtml: string;
  hasExpandableBody: boolean;
  isTruncatedLead: boolean;
}

export function renderCardReviewParts(rawNote: string | null | undefined): CardReviewParts {
  const raw = (rawNote || '').trim();
  if (!raw) return { bodyHtml: '', expandBtnHtml: '', hasExpandableBody: false, isTruncatedLead: false };
  const split = splitReviewQuoteAndBody(raw);
  if (!split.quote) return { bodyHtml: '', expandBtnHtml: '', hasExpandableBody: false, isTruncatedLead: false };
  if (!split.body && !split.quoteTruncated) {
    return {
      bodyHtml: `<p class="tp-review-lead ${FEED_CARD_TITLE_CLASS}">${renderReviewInlineHtml(split.quote)}</p>`,
      expandBtnHtml: '',
      hasExpandableBody: false,
      isTruncatedLead: false,
    };
  }
  const clamped = shouldClampCardReview(raw, split);
  const expandLabel = escapeHtml(t('review.expandFull'));
  const collapseLabel = escapeHtml(t('review.collapse'));
  return {
    bodyHtml: `<p class="tp-review-lead ${FEED_CARD_TITLE_CLASS}">${renderReviewInlineHtml(split.quote)}</p><div class="impression-body tp-review-card-body ${FEED_CARD_BODY_CLASS}${clamped ? ' is-clamped' : ''}" data-review-body>${renderReviewParagraphsHtml(split.body)}</div>`,
    expandBtnHtml: clamped
      ? `<button type="button" class="tp-review-expand-btn" data-review-expand aria-expanded="false" data-expand-label="${expandLabel}" data-collapse-label="${collapseLabel}">${expandLabel}</button>`
      : '',
    hasExpandableBody: true,
    isTruncatedLead: split.quoteTruncated,
  };
}

export function renderReviewParagraphsHtml(text: string): string {
  const normalized = String(text ?? '').replace(/\r\n?/g, '\n').trim();
  if (!normalized) return '';
  return normalized
    .split(/\n{2,}/)
    .map(para => para.trim())
    .filter(Boolean)
    .map(para => `<p class="tp-review-p">${renderReviewInlineHtml(para)}</p>`)
    .join('');
}

export function renderStageReviewBlock(rawNote: string | null | undefined): string {
  const split = splitReviewQuoteAndBody(rawNote);
  const clamped = split.quoteTruncated || shouldClampStageBody(split.body);
  const expandLabel = escapeHtml(t('review.expandFull'));
  const collapseLabel = escapeHtml(t('review.collapse'));
  const wrapCls = split.quoteTruncated
    ? 'pn-editorial-body-wrap is-truncated-lead'
    : 'pn-editorial-body-wrap';
  return `<div class="pn-editorial-review" data-review-stage-block>
                <blockquote id="pn-stage-note" class="pn-editorial-quote">${renderReviewInlineHtml(split.quote)}</blockquote>
                <div id="pn-stage-note-body-wrap" class="${wrapCls}" data-review-expand-root${split.body ? '' : ' hidden'}>
                  <div id="pn-stage-note-body" class="pn-editorial-body${clamped ? ' is-clamped' : ''}" data-review-body>${renderReviewParagraphsHtml(split.body)}</div>
                  <button type="button" class="tp-review-expand-btn" data-review-expand-btn data-review-expand aria-expanded="false" data-expand-label="${expandLabel}" data-collapse-label="${collapseLabel}"${clamped ? '' : ' hidden'}>${expandLabel}</button>
                </div>
              </div>`;
}

export function renderCardReviewHtml(rawNote: string | null | undefined): string {
  const parts = renderCardReviewParts(rawNote);
  if (!parts.bodyHtml) return '';
  if (!parts.hasExpandableBody) return parts.bodyHtml;
  const cls = parts.isTruncatedLead
    ? 'tp-review-card-content is-truncated-lead'
    : 'tp-review-card-content';
  return `<div class="${cls}" data-review-expand-root>${parts.bodyHtml}${parts.expandBtnHtml}</div>`;
}
