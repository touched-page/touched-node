import { escapeHtml } from '@touched/widgets';
import type { NotificationItem, NotificationsPageResult } from '../data/notification-types.js';
import { cleanPersonName, localizedPersonName, renderUserAvatarHtml, t, withDisplayContext } from '../i18n.js';
import { renderPageLayout, type CustomSpaceTabItem, type RenderDisplayContext } from '../layout.js';
import { formatEditorialDate } from '../utils/format-editorial.js';

export interface NotificationsPageViewModel {
  display: RenderDisplayContext;
  viewerHandle: string;
  initialPage: NotificationsPageResult;
}

const BELL_EMPTY_SVG =
  '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';

export function formatNotificationRelativeTime(iso: string, nowMs = Date.now()): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return formatEditorialDate(iso);
  const diffSec = Math.floor((nowMs - ts) / 1000);
  if (diffSec < 60) return t('justNow');
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return t('notif.relMinutes', { n: diffMin });
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return t('notif.relHours', { n: diffHr });
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return t('notif.relDays', { n: diffDay });
  return formatEditorialDate(iso);
}

export function formatNotificationAction(item: NotificationItem): string {
  if (item.eventType === 'comment_reply') {
    return t('notif.actionReply', { title: item.article?.title || t('untitledPost') });
  }
  if (item.eventType === 'article_comment') {
    return t('notif.actionComment', { title: item.article?.title || t('untitledPost') });
  }
  return t('notif.actionFollow');
}

export function renderNotificationRowHtml(item: NotificationItem): string {
  const actorName = cleanPersonName(localizedPersonName(item.actor.displayName || '', item.actor.handle || ''));
  const actionText = formatNotificationAction(item);
  const timeText = formatNotificationRelativeTime(item.createdAt);
  const unreadCls = item.read ? '' : ' is-unread';
  const unreadSr = item.read ? '' : `<span class="sr-only" data-notif-unread-sr>${escapeHtml(t('notif.unreadLabel'))}</span>`;
  return `<a class="tp-notif-item${unreadCls}" href="${escapeHtml(item.href)}" data-notif-item="${escapeHtml(item.id)}" data-notif-read="${item.read ? 'true' : 'false'}" data-notif-type="${escapeHtml(item.eventType)}">
    ${renderUserAvatarHtml({ handle: item.actor.handle, name: actorName, avatarUrl: item.actor.avatarUrl, className: 'author-avatar tp-notif-avatar' })}
    <div class="tp-notif-item-body">
      <div class="tp-notif-item-line"><strong class="tp-notif-actor">${escapeHtml(actorName)}</strong> <span class="tp-notif-action">${escapeHtml(actionText)}</span>${unreadSr}</div>
      ${item.excerpt ? `<p class="tp-notif-item-excerpt">${escapeHtml(item.excerpt)}</p>` : ''}
      <time class="tp-notif-item-time" datetime="${escapeHtml(item.createdAt)}">${escapeHtml(timeText)}</time>
    </div>
    <span class="tp-notif-row-dot" aria-hidden="true"></span>
  </a>`;
}

export function renderNotificationsEmptyHtml(): string {
  return `<div class="tp-notif-empty" data-notif-empty>
    <span class="tp-notif-empty-icon" aria-hidden="true">${BELL_EMPTY_SVG}</span>
    <p class="tp-notif-empty-title">${escapeHtml(t('notif.empty'))}</p>
  </div>`;
}

export function renderNotificationsPage(vm: NotificationsPageViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { display, viewerHandle, initialPage } = vm;
    const customSpaceTabs: CustomSpaceTabItem[] = [
      {
        id: 'return',
        label: t('nav.pillSpace'),
        href: `/@${encodeURIComponent(viewerHandle)}`,
        active: false,
        attrs: 'data-pill-return-link="notifications" data-return-kind="space"',
      },
      {
        id: 'notifications',
        label: t('notif.title'),
        active: true,
        attrs: 'aria-current="page" data-notifications-pill-current',
      },
    ];
    const itemsHtml =
      initialPage.items.length > 0
        ? initialPage.items.map(renderNotificationRowHtml).join('\n')
        : renderNotificationsEmptyHtml();

    const bodyHtml = `<section class="tp-notif-page-shell" data-notif-page aria-label="${escapeHtml(t('notif.title'))}">
      <header class="tp-notif-page-head">
        <h1 class="serif-heading tp-notif-page-title">${escapeHtml(t('notif.title'))}</h1>
        <button type="button" class="tp-btn-outline tp-btn-sm tp-notif-page-mark-all" data-notif-mark-all${initialPage.hasUnread ? '' : ' disabled'}>${escapeHtml(t('notif.markAllRead'))}</button>
      </header>
      <div class="tp-notif-page-card${initialPage.items.length === 0 ? ' is-empty' : ''}" data-notif-page-list>
        ${itemsHtml}
      </div>
      <div class="tp-notif-page-more" data-notif-more-wrap${initialPage.nextCursor ? '' : ' hidden'}>
        <button type="button" class="tp-btn-outline tp-btn-sm tp-notif-load-more-btn" data-notif-load-more data-next-cursor="${escapeHtml(initialPage.nextCursor || '')}">${escapeHtml(t('notif.loadMore'))}</button>
      </div>
    </section>`;

    return renderPageLayout({
      title: t('notif.title'),
      activeNav: 'study',
      customSpaceTabs,
      customSpaceTabsLabel: t('notif.title'),
      bodyHtml,
      locale: display.locale,
      currentUser: display.viewer,
      hasUnreadNotifications: initialPage.hasUnread,
      tierLabels: display.tierLabels,
      avatars: display.avatars,
    });
  });
}
