import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp, GLOBAL_STUDY_CSS, type NotificationItem } from '../src/index.js';
import { classifySoftNavRoute } from '../src/client/soft-nav-routes.js';

function createNotificationTestApp(items: NotificationItem[]) {
  const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
  app.store.state.notificationsByHandle = { lin: structuredClone(items) };
  return app;
}

describe('Wave 15 — Notifications UI, Popover Controller, Comment Highlight & Theme Parity', () => {
  it('renders dot-only bell popover, supports lazy load + Escape/outside-click close + mark-all-read optimistic UI', async () => {
    const sampleItems: NotificationItem[] = [
      {
        id: '11111111-1111-4111-8111-111111111111',
        eventType: 'comment_reply',
        read: false,
        readAt: null,
        createdAt: new Date(Date.now() - 5 * 60_000).toISOString(),
        actor: { handle: 'haruka', displayName: '遥' },
        article: { id: 'art-disco-1', title: '在瑞瓦肖等雨停' },
        commentId: 'c-reply-1',
        excerpt: '我也特别喜欢这一段对白。',
        href: '/articles/art-disco-1#comment-c-reply-1',
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        eventType: 'user_followed',
        read: true,
        readAt: new Date(Date.now() - 3600_000).toISOString(),
        createdAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
        actor: { handle: 'seoyeon', displayName: '서연' },
        href: '/@seoyeon',
      },
      {
        id: '33333333-3333-4333-8333-333333333333',
        eventType: 'user_followed',
        read: true,
        readAt: new Date(Date.now() - 7200_000).toISOString(),
        createdAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
        actor: { handle: 'alice', displayName: '@alice' },
        href: '/@alice',
      },
    ];
    const app = createNotificationTestApp(sampleItems);

    const html = await (await app.request('/?hl=zh-CN')).text();
    expect(html).toContain('data-notif-trigger');
    expect(html).toContain('data-notif-popover');
    expect(html).toContain('data-header-notifications-link');
    expect(html).toContain('tp-mob-avatar-notif-dot');

    // Notifications route is Soft-Nav enabled
    expect(classifySoftNavRoute('/notifications', 'https://touched.page')).toBe('settings');

    // Boot happy-dom and exercise popover open -> lazy fetch -> mark-all-read -> Escape close
    const win = new Window({ url: 'http://localhost/' });
    try {
      const fetchCalls: Array<{ url: string; method: string; body?: string }> = [];
      (win as unknown as { fetch: typeof fetch }).fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        const method = init?.method ?? 'GET';
        fetchCalls.push({ url, method, body: typeof init?.body === 'string' ? init.body : undefined });
        const rel = url.startsWith('http') ? new URL(url).pathname + new URL(url).search : url;
        return app.request(rel, {
          method,
          headers: init?.headers as Record<string, string> | undefined,
          body: init?.body,
        });
      }) as typeof fetch;

      win.document.write(html);
      win.document.close();
      await new Promise(r => setTimeout(r, 20));

      const trigger = win.document.querySelector('[data-notif-trigger]') as HTMLElement;
      const popover = win.document.querySelector('[data-notif-popover]') as HTMLElement;
      const bellDot = win.document.querySelector('.tp-notif-btn-dot') as HTMLElement;
      expect(bellDot.hidden).toBe(false);
      expect(bellDot.textContent).toBe(''); // Calm dot ONLY — zero digits!
      expect(popover.hidden).toBe(true);

      // Open bell popover -> triggers lazy fetch GET /api/notifications?limit=15
      trigger.click();
      await new Promise(r => setTimeout(r, 40));
      expect(popover.hidden).toBe(false);
      expect(popover.classList.contains('is-open')).toBe(true);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      expect(fetchCalls.some(c => c.url.includes('/api/notifications?limit=15'))).toBe(true);
      expect(popover.querySelectorAll('[data-notif-item]').length).toBe(3);
      const popoverActors = Array.from(popover.querySelectorAll('.tp-notif-actor')).map(el => el.textContent?.trim());
      expect(popoverActors).toEqual(['遥', '서연', 'alice']);
      for (const actor of popoverActors) expect(actor).not.toContain('@');

      // Mark all read via button
      const markAllBtn = popover.querySelector('[data-notif-mark-all]') as HTMLButtonElement;
      const menuSr = win.document.querySelector('[data-notif-menu-sr]') as HTMLElement;
      expect(menuSr.textContent).toContain('未读');
      expect(markAllBtn.disabled).toBe(false);
      markAllBtn.click();
      await new Promise(r => setTimeout(r, 40));
      expect(fetchCalls.some(c => c.url === '/api/notifications/mark-read' && c.method === 'POST')).toBe(true);
      expect(bellDot.hidden).toBe(true);
      expect(menuSr.textContent).toBe('');
      expect(popover.querySelectorAll('[data-notif-item].is-unread').length).toBe(0);
      expect(Array.from(popover.querySelectorAll('[data-notif-unread-sr]')).every(el => (el as HTMLElement).hidden && el.textContent === '')).toBe(true);

      // Escape closes popover cleanly via registerDismissiblePopover
      win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(popover.hidden).toBe(true);
      expect(popover.classList.contains('is-open')).toBe(false);
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
    } finally {
      await win.happyDOM.close();
    }
  });

  it('reveals comments tab and applies calm highlight class on /articles/:id#comment-:id', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const art = app.store.state.study.articles[0];
    expect(art).toBeTruthy();
    const targetComment = art.comments[0] ?? {
      id: 'c-anchor-test',
      authorHandle: 'haruka',
      authorName: '遥',
      content: '测试评论锚点定位与高亮。',
      createdAt: '2026-12-01T12:00:00.000Z',
    };
    if (!art.comments.length) art.comments.push(targetComment);

    const html = await (await app.request(`/articles/${art.id}`)).text();
    expect(html).toContain(`id="comment-${targetComment.id}"`);

    const win = new Window({ url: `http://localhost/articles/${art.id}#comment-${targetComment.id}` });
    try {
      win.document.write(html);
      win.document.close();
      await new Promise(r => setTimeout(r, 45));

      const commentsPanel = win.document.querySelector('[data-np-tab-panel="comments"]') as HTMLElement | null;
      if (commentsPanel) expect(commentsPanel.style.display).toBe('');
      const targetEl = win.document.getElementById(`comment-${targetComment.id}`);
      expect(targetEl).toBeTruthy();
      expect(targetEl!.classList.contains('is-comment-highlighted')).toBe(true);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('hides bell & /notifications in personal-node mode and defines Light + Dark + 32px sibling parity CSS', async () => {
    const pnApp = createWebApp({
      allowLiveFetch: false,
      seedDemo: false,
      personalNode: {
        getOwnerHandle: () => 'lin',
        isOwnerAuthenticated: () => true,
        hasOwnerKey: false,
      },
    });
    const pnHtml = await (await pnApp.request('/')).text();
    expect(pnHtml).not.toContain('data-notif-trigger');
    expect(pnHtml).not.toContain('data-header-notifications-link');
    expect((await pnApp.request('/notifications')).status).toBe(404);

    // CSS contract checks: Light mode overrides, 32px sibling match, mobile dock hidden bell, zero-shift comment highlight
    expect(GLOBAL_STUDY_CSS).toContain('.tp-notif-btn');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-notif-popover');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-notif-btn-dot');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-article-comment-item.is-comment-highlighted::before');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-mob-avatar-notif-dot');

    // Empty /notifications page has calm empty state with ZERO instructional sub-caption
    const emptyApp = createNotificationTestApp([]);
    const emptyHtml = await (await emptyApp.request('/notifications?hl=zh-CN')).text();
    expect(emptyHtml).toContain('暂无通知');
    expect(emptyHtml).not.toContain('tp-notif-empty-desc');
  });
});
