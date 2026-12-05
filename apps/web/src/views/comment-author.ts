import { escapeHtml } from '@touched/widgets';
import { cleanPersonName, renderUserAvatarHtml, t } from '../i18n.js';
import type { DemoComment } from '../data/types.js';

export type CommentDisplayItem = DemoComment & {
  pid?: string;
  rid?: string;
  like?: number;
  sticky?: boolean;
  avatarUrl?: string;
};

const DELETED_AVATAR_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';

export function isDeletedCommentAuthor(c: CommentDisplayItem): boolean {
  return Boolean(
    c.isDeletedAuthor ||
      (c.isGuest && c.authorHandle === 'deleted') ||
      (!c.authorName && c.authorHandle === 'deleted'),
  );
}

export function resolveCommentReplyTargetName(c: CommentDisplayItem): string {
  if (isDeletedCommentAuthor(c)) return t('accountActions.deletedUser');
  const safeHandle = c.authorHandle && c.authorHandle !== 'deleted' ? c.authorHandle.replace(/^@+/, '').trim() : '';
  return cleanPersonName((c.authorName || '').trim() || safeHandle);
}

export function renderCommentAuthorInfo(c: CommentDisplayItem): {
  deleted: boolean;
  cleanAuthor: string;
  replyTarget: string;
  replyHandle: string;
  avatarHtml: string;
  authorHtml: string;
} {
  if (isDeletedCommentAuthor(c)) {
    const label = t('accountActions.deletedUser');
    return {
      deleted: true,
      cleanAuthor: label,
      replyTarget: label,
      replyHandle: '',
      avatarHtml: `<span class="author-avatar tp-comment-avatar is-deleted-user" aria-hidden="true">${DELETED_AVATAR_SVG}</span>`,
      authorHtml: `<span class="tp-comment-author-deleted">${escapeHtml(label)}</span>`,
    };
  }
  const safeHandle = c.authorHandle && c.authorHandle !== 'deleted'
    ? c.authorHandle.replace(/^@+/, '').trim() || undefined
    : undefined;
  const rawAuthorName = (c.authorName || '').trim();
  const cleanAuthor = cleanPersonName(rawAuthorName || safeHandle || '');
  const rawNormalized = rawAuthorName.replace(/^@+/, '').trim();
  const authorMarkup = `${escapeHtml(cleanAuthor)}${rawAuthorName && cleanAuthor !== rawNormalized ? `<span class="sr-only"> ${escapeHtml(rawAuthorName)}</span>` : ''}`;
  const authorHtml = safeHandle
    ? `<a href="/@${escapeHtml(safeHandle)}" class="comment-author-link">${authorMarkup}</a>`
    : authorMarkup;
  return {
    deleted: false,
    cleanAuthor,
    replyTarget: cleanAuthor.replace(/^@+/, '').trim(),
    replyHandle: safeHandle || '',
    avatarHtml: renderUserAvatarHtml({
      handle: safeHandle,
      name: cleanAuthor,
      avatarUrl: c.avatarUrl,
      className: 'author-avatar tp-comment-avatar',
      href: safeHandle ? `/@${safeHandle}` : undefined,
      ariaLabel: cleanAuthor,
    }),
    authorHtml,
  };
}
