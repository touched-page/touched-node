import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp } from '../src/index.js';
import { renderStaticClientScript } from '../src/client/index.js';
import { APP_CLIENT_MESSAGES } from '../src/locales/app-client.js';
import { normalizeClientNodeOrigin } from '../src/client/app-node-switcher.js';
import {
  buildOfflineSnapshotFromBackup,
  buildOfflineSnapshotFromTouchedJson,
  OFFLINE_SYNC_AT_KEY,
  OFFLINE_SYNC_INTERVAL_MS,
} from '../src/client/app-offline-sync.js';

function bootWebScript(win: Window, html: string) {
  win.document.write(html);
  win.document.close();
  const scriptEl = win.document.createElement('script');
  scriptEl.textContent = renderStaticClientScript();
  win.document.body.appendChild(scriptEl);
}

describe('Wave 48 — touched-app Native Feel Phase 2 (Web Node Switcher & Offline Cache)', () => {
  it('ships complete plain factual 5-locale copy with zero emojis or banned terms', () => {
    const emojiRe = /\p{Extended_Pictographic}/u;
    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      const dict = APP_CLIENT_MESSAGES[locale];
      for (const [key, val] of Object.entries(dict)) {
        expect(val.trim().length, `${locale}.${key} must be non-empty`).toBeGreaterThan(0);
        expect(emojiRe.test(val), `${locale}.${key} must not contain color emojis`).toBe(false);
        expect(val, `${locale}.${key} must not contain 书房`).not.toContain('书房');
      }
    }
  });

  it('validates custom node origins strictly on client side', () => {
    expect(normalizeClientNodeOrigin('https://touched.page/')).toBe('https://touched.page');
    expect(normalizeClientNodeOrigin('HTTPS://My-Node.Example.COM:8443/')).toBe('https://my-node.example.com:8443');
    expect(normalizeClientNodeOrigin('https://192.168.1.25:4411')).toBe('https://192.168.1.25:4411');
    expect(normalizeClientNodeOrigin('http://127.0.0.1:4411')).toBe('http://127.0.0.1:4411');
    expect(normalizeClientNodeOrigin('http://LOCALHOST:4411/')).toBe('http://localhost:4411');

    for (const bad of [
      '',
      'http://example.com',
      'http://touched.page',
      'http://192.168.1.25:4411',
      'http://127.0.0.1',
      'http://localhost',
      'https://touched.page:8443',
      'https://node.example.com/path',
      'https://node.example.com/?q=1',
      'https://node.example.com/#top',
      'https://user:pass@node.example.com',
      'file:///etc/passwd',
      'javascript:alert(1)',
    ]) {
      expect(normalizeClientNodeOrigin(bad), `expected ${bad} to be rejected`).toBeNull();
    }
  });

  it('builds strictly whitelisted offline snapshots from backup and touched.json payloads', () => {
    const backup = {
      format: 'touched.page/backup/v1',
      profile: {
        handle: 'lin',
        displayName: 'Lin',
        bio: 'Games and books.',
        email: 'should-not-appear@example.com',
        tierLabels: { '5': '夯', '4': '顶级', '3': '人上人', '2': 'NPC', '1': '拉完了' },
      },
      works: [
        { publicId: 'w1', primaryTitle: 'Disco Elysium', category: 'game' },
        { publicId: 'w2', primaryTitle: 'Archived Work', category: 'book' },
      ],
      states: [
        {
          workPublicId: 'w1',
          systemList: 'tier_5',
          rating: 5,
          customTitle: '极乐迪斯科',
          statusText: '二周目通关',
          summaryNote: '台词密度惊人',
          updatedAt: '2026-12-05T10:00:00.000Z',
        },
        {
          workPublicId: 'w2',
          systemList: 'archive',
          rating: 3,
          statusText: '归档',
          summaryNote: '不应该进入离线快照',
          updatedAt: '2026-12-04T10:00:00.000Z',
        },
      ],
      articles: [
        {
          slug: 'winter-notes',
          title: '冬日阅读笔记',
          summary: '三本书',
          contentMarkdown: '## 第一本\n\n正文内容',
          publishedAt: '2026-12-03T12:00:00.000Z',
        },
      ],
      mutes: { mutedWorks: ['secret-mute'], mutedUsers: ['muted-user'] },
      apiKey: 'tp_live_secret_never_copied',
    };

    const snap = buildOfflineSnapshotFromBackup(backup, {
      nodeOrigin: 'https://touched.page/',
      syncedAt: '2026-12-05T21:30:00.000Z',
    });
    expect(snap).toBeTruthy();
    expect(snap?.version).toBe(1);
    expect(snap?.nodeOrigin).toBe('https://touched.page');
    expect(snap?.profile).toEqual({ handle: 'lin', displayName: 'Lin', bio: 'Games and books.' });
    expect(snap?.works).toHaveLength(1);
    expect(snap?.works[0]).toMatchObject({
      publicId: 'w1',
      title: '极乐迪斯科',
      category: 'game',
      rating: 5,
      tierLabel: '夯',
      statusText: '二周目通关',
      summaryNote: '台词密度惊人',
    });
    expect(snap?.posts).toHaveLength(1);
    expect(snap?.posts[0]?.bodyMarkdown).toContain('## 第一本');
    const jsonText = JSON.stringify(snap);
    expect(jsonText).not.toContain('should-not-appear@example.com');
    expect(jsonText).not.toContain('tp_live_secret');
    expect(jsonText).not.toContain('secret-mute');
    expect(jsonText).not.toContain('Archived Work');

    const touchedDoc = {
      protocol: 'touched.page/v1',
      profile: { handle: 'lin', displayName: 'Lin', bio: 'Bio', tierLabels: { '4': '顶级' } },
      reviews: [
        {
          id: 'r1',
          rating: 4,
          tierLabel: '顶级',
          statusText: '已看',
          note: '很稳的一部片',
          updatedAt: '2026-12-05T09:00:00.000Z',
          work: { publicId: 'f1', title: 'Perfect Days', category: 'screen' },
        },
      ],
      posts: [
        {
          id: 'p1',
          slug: 'film-notes',
          title: '观影随笔',
          summary: '简短记录',
          publishedAt: '2026-12-01T08:00:00.000Z',
        },
      ],
    };
    const fallbackSnap = buildOfflineSnapshotFromTouchedJson(touchedDoc, {
      nodeOrigin: 'https://touched.page',
      syncedAt: '2026-12-05T21:30:00.000Z',
    });
    expect(fallbackSnap?.works).toHaveLength(1);
    expect(fallbackSnap?.works[0]?.title).toBe('Perfect Days');
    expect(fallbackSnap?.posts[0]?.bodyMarkdown).toBe('简短记录');
  });

  it('hides App node switcher & offline cache rows in ordinary browsers and runs full probe/switch/sync flow inside Tauri App', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const html = await (await app.request('/settings?hl=zh-CN')).text();

    // 1. Ordinary browser: strictly hidden
    const browserWin = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      bootWebScript(browserWin, html);
      expect((browserWin.document.querySelector('[data-settings-app-notif-section]') as HTMLElement).hidden).toBe(true);
      expect((browserWin.document.querySelector('[data-settings-app-node-row]') as HTMLElement).hidden).toBe(true);
      expect((browserWin.document.querySelector('[data-settings-app-offline-row]') as HTMLElement).hidden).toBe(true);
    } finally {
      await browserWin.happyDOM.close();
    }

    // 2. Tauri App bridge present: node switcher + offline sync + open reader
    let activeNode = 'https://touched.page';
    const probeCalls: string[] = [];
    const setNodeCalls: Array<{ origin: string; navigate: boolean }> = [];
    const savedSnapshots: string[] = [];
    let openReaderCalls = 0;

    const appWin = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      // Pre-seed recent sync timestamp so auto-sync stays throttled until manual sync
      appWin.localStorage.setItem(OFFLINE_SYNC_AT_KEY, String(Date.now()));

      const fetchMock = vi.fn(async (input: unknown) => {
        const url = String(input);
        if (url === '/api/me/export.json') {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              format: 'touched.page/backup/v1',
              profile: { handle: 'lin', displayName: 'Lin', bio: 'Reader', tierLabels: { '5': '夯' } },
              works: [{ publicId: 'w1', primaryTitle: 'Elden Ring', category: 'game' }],
              states: [
                {
                  workPublicId: 'w1',
                  systemList: 'tier_5',
                  rating: 5,
                  statusText: '白金',
                  summaryNote: '地图设计顶级',
                  updatedAt: '2026-12-05T12:00:00.000Z',
                },
              ],
              articles: [
                {
                  slug: 'er-notes',
                  title: '法环笔记',
                  summary: '探索体验',
                  contentMarkdown: '## 探索\n\n自由度很高。',
                  publishedAt: '2026-12-05T12:00:00.000Z',
                },
              ],
            }),
          };
        }
        return { ok: false, status: 404, json: async () => ({}) };
      });
      (appWin as unknown as { fetch: unknown }).fetch = fetchMock;

      (appWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: true,
        setNativeTheme: () => Promise.resolve(),
        getNotificationPermission: () => Promise.resolve('prompt'),
        sendNativeNotification: () => Promise.resolve(),
        getMinimizeToTray: () => Promise.resolve(true),
        setMinimizeToTray: (v: boolean) => Promise.resolve(v),
        getActiveNode: () => Promise.resolve(activeNode),
        probeNodeHealth: (origin: string) => {
          probeCalls.push(origin);
          if (origin.includes('offline.example')) return Promise.reject(new Error('node_health_request_failed'));
          return Promise.resolve({ ok: true, origin, mode: 'personal-node', storage: 'pglite' });
        },
        setActiveNode: (origin: string, navigate: boolean) => {
          setNodeCalls.push({ origin, navigate });
          activeNode = origin;
          return Promise.resolve(origin);
        },
        getOfflineSnapshotMeta: () =>
          Promise.resolve({ exists: false, syncedAt: null, nodeOrigin: null, worksCount: 0, postsCount: 0, bytes: 0 }),
        saveOfflineSnapshot: (json: string) => {
          savedSnapshots.push(json);
          const parsed = JSON.parse(json) as { syncedAt: string; works: unknown[]; posts: unknown[] };
          return Promise.resolve({
            exists: true,
            syncedAt: parsed.syncedAt,
            nodeOrigin: 'https://touched.page',
            worksCount: parsed.works.length,
            postsCount: parsed.posts.length,
            bytes: json.length,
          });
        },
        openOfflineReader: () => {
          openReaderCalls += 1;
          return Promise.resolve();
        },
      };

      bootWebScript(appWin, html);
      await new Promise((r) => setTimeout(r, 20));

      expect((appWin.document.querySelector('[data-settings-app-notif-section]') as HTMLElement).hidden).toBe(false);
      expect((appWin.document.querySelector('[data-settings-app-node-row]') as HTMLElement).hidden).toBe(false);
      expect((appWin.document.querySelector('[data-settings-app-offline-row]') as HTMLElement).hidden).toBe(false);
      expect(appWin.document.querySelector('[data-settings-app-node-current]')?.textContent).toBe('https://touched.page');

      // Throttled auto-sync must NOT have run yet
      expect(savedSnapshots).toHaveLength(0);

      // Expand node switcher panel
      const toggleBtn = appWin.document.querySelector('[data-settings-app-node-toggle]') as unknown as HTMLButtonElement;
      const panel = appWin.document.querySelector('[data-settings-app-node-panel]') as HTMLElement;
      expect(panel.hidden).toBe(true);
      toggleBtn.click();
      expect(panel.hidden).toBe(false);

      // Invalid public http:// rejected before bridge probe
      const input = appWin.document.querySelector('[data-settings-app-node-input]') as unknown as HTMLInputElement;
      const submitBtn = appWin.document.querySelector('[data-settings-app-node-submit]') as unknown as HTMLButtonElement;
      input.value = 'http://public-insecure.example';
      submitBtn.click();
      await new Promise((r) => setTimeout(r, 15));
      expect(probeCalls).toHaveLength(0);

      // Unhealthy node rejected after probe, does not call setActiveNode
      input.value = 'https://offline.example';
      submitBtn.click();
      await new Promise((r) => setTimeout(r, 15));
      expect(probeCalls).toEqual(['https://offline.example']);
      expect(setNodeCalls).toHaveLength(0);

      // Healthy custom node probes then switches
      input.value = 'https://my-node.example:8443/';
      submitBtn.click();
      await new Promise((r) => setTimeout(r, 20));
      expect(probeCalls).toEqual(['https://offline.example', 'https://my-node.example:8443']);
      expect(setNodeCalls).toEqual([{ origin: 'https://my-node.example:8443', navigate: true }]);
      expect(appWin.document.querySelector('[data-settings-app-node-current]')?.textContent).toBe(
        'https://my-node.example:8443',
      );

      // Restore official node
      const resetBtn = appWin.document.querySelector('[data-settings-app-node-reset]') as unknown as HTMLButtonElement;
      expect(resetBtn.disabled).toBe(false);
      resetBtn.click();
      await new Promise((r) => setTimeout(r, 15));
      expect(setNodeCalls[setNodeCalls.length - 1]).toEqual({ origin: 'https://touched.page', navigate: false });
      expect(appWin.document.querySelector('[data-settings-app-node-current]')?.textContent).toBe('https://touched.page');

      // Manual sync bypasses 15-min throttle and persists sanitized snapshot
      const syncBtn = appWin.document.querySelector('[data-settings-app-offline-sync]') as unknown as HTMLButtonElement;
      syncBtn.click();
      await new Promise((r) => setTimeout(r, 30));
      expect(savedSnapshots).toHaveLength(1);
      const savedObj = JSON.parse(savedSnapshots[0]) as { version: number; works: Array<{ title: string }>; posts: Array<{ slug: string }> };
      expect(savedObj.version).toBe(1);
      expect(savedObj.works[0]?.title).toBe('Elden Ring');
      expect(savedObj.posts[0]?.slug).toBe('er-notes');
      expect(appWin.document.querySelector('[data-settings-app-offline-meta]')?.textContent).toContain('1');

      // Open offline reader triggers bridge
      const openBtn = appWin.document.querySelector('[data-settings-app-offline-open]') as unknown as HTMLButtonElement;
      openBtn.click();
      await new Promise((r) => setTimeout(r, 10));
      expect(openReaderCalls).toBe(1);

      // Stale timestamp (> 15 min) allows background sync via __tpRunAppOfflineSync
      appWin.localStorage.setItem(OFFLINE_SYNC_AT_KEY, String(Date.now() - OFFLINE_SYNC_INTERVAL_MS - 1000));
      const runSync = (appWin as unknown as { __tpRunAppOfflineSync: (o?: { manual?: boolean }) => Promise<{ synced: boolean }> }).__tpRunAppOfflineSync;
      const bgRes = await runSync({ manual: false });
      expect(bgRes.synced).toBe(true);
      expect(savedSnapshots).toHaveLength(2);
    } finally {
      await appWin.happyDOM.close();
    }
  });
});
