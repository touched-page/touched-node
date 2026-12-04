export type NotificationEventType = 'article_comment' | 'comment_reply' | 'user_followed';

export interface NotificationActor {
  handle: string;
  displayName: string;
  avatarUrl?: string;
}

export interface NotificationArticleSummary {
  id: string;
  title: string;
}

export interface NotificationItem {
  id: string;
  eventType: NotificationEventType;
  read: boolean;
  readAt: string | null;
  createdAt: string;
  actor: NotificationActor;
  article?: NotificationArticleSummary;
  commentId?: string;
  excerpt?: string;
  href: string;
}

export interface NotificationsPageResult {
  hasUnread: boolean;
  unreadCount: number;
  items: NotificationItem[];
  nextCursor: string | null;
}
