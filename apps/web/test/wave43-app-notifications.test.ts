import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp, GLOBAL_STUDY_CSS, type NotificationItem } from '../src/index.js';
import { APP_NATIVE_NOTIF_PREF_KEY, normalizeAppNotificationUrl } from '../src/client/app-notifications.js';
import { NOTIFICATIONS_MESSAGES } from '../src/locales/notifications.js';

function createAppWithNotifications(items: NotificationItem[], defaultUserHandle: string | null = 'lin') {
  const app = createWebApp({ defaultUserHandle, allowLiveFetch: false });
  if (defaultUserHandle) {
    app.store.state.notificationsByHandle = { [defaultUserHandle]: structuredClone(items) };
  }
  return app;
}

function attachAppFetch(win: Window, app: ReturnType<typeof createWebApp>, calls: string[]) {
  (win as unknown as { fetch: typeof fetch }).fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    calls.push(url);
    const rel = url.startsWith('http') ? new URL(url).pathname + new URL(url).search : url;
    return app.request(rel, {
      method: init?.method ?? 'GET',
      headers: init?.headers as Record<string, string> | undefined,
      body: init?.body,
    });
  }) as typeof fetch;
}

describe('Wave 43 — App-Only Native OS Notifications & Settings Toggle', () => {
  it('enforces same-origin URL restriction and covers all 5 locales with honest background copy', () => {
    expect(normalizeAppNotificationUrl('/notifications')).toBe('/notifications');
    expect(normalizeAppNotificationUrl('/articles/post-1#comment-9')).toBe('/articles/post-1#comment-9');
    expect(normalizeAppNotificationUrl('https://touched.page/@lin?tab=blog')).toBe('/@lin?tab=blog');

    for (const bad of [
      '',
      '   ',
      '//evil.example/phish',
      '/\\evil.example/phish',
      'https://evil.example/notifications',
      'https://touched.page.evil.example/a',
      'http://touched.page/notifications',
      'javascript:alert(1)',
      'data:text/html,hi',
      'file:///etc/passwd',
      'mailto:a@b.com',
      '/bad path with spaces',
      `/oversized/${'a'.repeat(2100)}`,
    ]) {
      expect(normalizeAppNotificationUrl(bad)).toBe('/notifications');
    }

    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      const msgs = NOTIFICATIONS_MESSAGES[locale];
      expect(msgs['notif.appNativeLabel'].length).toBeGreaterThan(0);
      expect(msgs['notif.appNativeDesc'].length).toBeGreaterThan(10);
      expect(msgs['notif.appNativeEnabledToast'].length).toBeGreaterThan(0);
      expect(msgs['notif.appNativeDeniedToast'].length).toBeGreaterThan(0);
    }

    // CSS guarantees hidden state in ordinary web browsers & clean Mobile Scheme A row
    expect(GLOBAL_STUDY_CSS).toContain('[data-settings-app-notif-section][hidden]');
    expect(GLOBAL_STUDY_CSS).toContain('[data-settings-app-notif-row] > .tp-setting-label');
    expect(GLOBAL_STUDY_CSS).toContain('[data-settings-app-notif-status]');
  });

  it('hides the App notification section in ordinary web browsers and never polls when bridge is absent', async () => {
    const app = createAppWithNotifications([
      {
        id: '11111111-1111-4111-8111-111111111111',
        eventType: 'user_followed',
        read: false,
        readAt: null,
        createdAt: new Date(Date.now() - 60_000).toISOString(),
        actor: { handle: 'haruka', displayName: '遥' },
        href: '/@haruka',
      },
    ]);
    const html = await (await app.request('/settings?hl=zh-CN')).text();
    expect(html).toContain('data-settings-app-notif-section hidden');

    const win = new Window({ url: 'https://touched.page/settings' });
    try {
      const fetchCalls: string[] = [];
      attachAppFetch(win, app, fetchCalls);
      win.localStorage.setItem(APP_NATIVE_NOTIF_PREF_KEY, '1');

      win.document.write(html);
      win.document.close();
      await new Promise(r => setTimeout(r, 40));

      const appSec = win.document.querySelector('[data-settings-app-notif-section]') as HTMLElement;
      const pwaSec = win.document.querySelector('[data-pwa-install-section]') as HTMLElement;
      expect(appSec.hidden).toBe(true);
      expect(pwaSec.hidden).toBe(false);
      expect(fetchCalls.some(u => u.includes('/api/notifications'))).toBe(false);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('shows toggle in App mode, seeds without spam on enable, dispatches only new unread notifications, and handles denied permission', async () => {
    const t0 = new Date(Date.now() - 120_000).toISOString();
    const t1 = new Date(Date.now() - 30_000).toISOString();
    const initialItems: NotificationItem[] = [
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        eventType: 'user_followed',
        read: false,
        readAt: null,
        createdAt: t0,
        actor: { handle: 'haruka', displayName: '遥' },
        href: '/@haruka',
      },
    ];
    const app = createAppWithNotifications(initialItems);
    const html = await (await app.request('/settings?hl=zh-CN')).text();

    const win = new Window({ url: 'https://touched.page/settings' });
    try {
      const fetchCalls: string[] = [];
      attachAppFetch(win, app, fetchCalls);

      let permissionMode: 'granted' | 'denied' = 'denied';
      let requestCalls = 0;
      const sent: Array<{ title: string; body: string; url?: string; id?: string }> = [];

      (win as unknown as Record<string, unknown>).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        getNotificationPermission: async () => permissionMode,
        requestNotificationPermission: async () => {
          requestCalls += 1;
          return permissionMode;
        },
        sendNativeNotification: async (payload: { title: string; body: string; url?: string; id?: string }) => {
          sent.push(payload);
        },
      };

      win.document.write(html);
      win.document.close();
      await new Promise(r => setTimeout(r, 30));

      const appSec = win.document.querySelector('[data-settings-app-notif-section]') as HTMLElement;
      const pwaSec = win.document.querySelector('[data-pwa-install-section]') as HTMLElement;
      const toggleBtn = win.document.querySelector('[data-settings-app-notif-toggle]') as HTMLButtonElement;
      expect(appSec.hidden).toBe(false);
      expect(pwaSec.hidden).toBe(true);
      expect(toggleBtn.getAttribute('aria-checked')).toBe('false');

      // 1) Permission denied: toggle stays OFF, preference NOT saved, error toast shown
      toggleBtn.click();
      await new Promise(r => setTimeout(r, 40));
      expect(requestCalls).toBe(1);
      expect(toggleBtn.getAttribute('aria-checked')).toBe('false');
      expect(win.localStorage.getItem(APP_NATIVE_NOTIF_PREF_KEY)).toBeNull();
      const toastEl = win.document.getElementById('tp-global-toast');
      expect(toastEl?.textContent).toContain('未获得系统通知权限');
      expect(sent).toHaveLength(0);

      // 2) Grant permission & enable: seeds historical unread notification without spamming OS
      permissionMode = 'granted';
      toggleBtn.click();
      await new Promise(r => setTimeout(r, 50));
      expect(requestCalls).toBe(2);
      expect(toggleBtn.getAttribute('aria-checked')).toBe('true');
      expect(win.localStorage.getItem(APP_NATIVE_NOTIF_PREF_KEY)).toBe('1');
      expect(fetchCalls.some(u => u.includes('/api/notifications?limit=5'))).toBe(true);
      expect(sent).toHaveLength(0);

      // 3) New unread notification arrives -> next poll dispatches ONLY the new one with safe relative URL
      app.store.state.notificationsByHandle.lin.unshift({
        id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        eventType: 'comment_reply',
        read: false,
        readAt: null,
        createdAt: t1,
        actor: { handle: 'seoyeon', displayName: '서연' },
        article: { id: 'art-1', title: '长评笔记' },
        excerpt: '这段分析很精准',
        href: '/articles/art-1#comment-c1',
      });
      const ctrl = (win as unknown as { __tpAppNotifications: { pollNow: () => Promise<{ dispatched: number }>; stop: () => void } }).__tpAppNotifications;
      const pollRes = await ctrl.pollNow();
      expect(pollRes.dispatched).toBe(1);
      expect(sent).toHaveLength(1);
      expect(sent[0].title).toContain('서연');
      expect(sent[0].title).toContain('长评笔记');
      expect(sent[0].body).toBe('这段分析很精准');
      expect(sent[0].url).toBe('/articles/art-1#comment-c1');
      expect(sent[0].id).toBe('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');

      // 4) Polling again with no new items sends nothing
      const pollRes2 = await ctrl.pollNow();
      expect(pollRes2.dispatched).toBe(0);
      expect(sent).toHaveLength(1);

      // 5) Malicious external href in payload is sanitized to /notifications
      app.store.state.notificationsByHandle.lin.unshift({
        id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        eventType: 'user_followed',
        read: false,
        readAt: null,
        createdAt: new Date(Date.now() - 5_000).toISOString(),
        actor: { handle: 'mallory', displayName: 'Mallory' },
        href: 'https://evil.example/phish',
      });
      const pollRes3 = await ctrl.pollNow();
      expect(pollRes3.dispatched).toBe(1);
      expect(sent[1].url).toBe('/notifications');

      ctrl.stop();
    } finally {
      await win.happyDOM.close();
    }
  });
});
