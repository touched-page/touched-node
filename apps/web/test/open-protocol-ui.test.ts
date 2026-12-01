import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp } from '../src/index.js';

function createIsolatedApp() {
  const dir = mkdtempSync('/tmp/opencode/open-protocol-ui-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: 'lin',
    seedDemo: true,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string) {
  const win = new Window({ url: 'http://localhost/settings' });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe('Wave 1 — Open Protocol Web Endpoint & /settings Data Sovereignty UI', () => {
  it('serves GET /@lin/touched.json with public headers and excludes private/archive/unrated items', async () => {
    const { app, cleanup } = createIsolatedApp();
    try {
      const lin = app.store.studyFor('lin');
      lin.states.push(
        {
          id: 'st-private-mem',
          workId: 'w-priv-mem',
          workTitle: 'Private Mem Work',
          category: 'book',
          systemList: '5',
          rating: 5,
          status: '',
          summaryNote: 'MEM_PRIVATE_SECRET',
          workUrl: 'https://touched.page/works/w-priv-mem',
          discussUrl: '/works/w-priv-mem',
          reconsumeCount: 0,
          visibility: 'private',
          updatedAt: '2026-11-29T00:00:00.000Z',
        },
        {
          id: 'st-silent-ready-mem',
          workId: 'w-silent-mem',
          workTitle: 'Silent Ready Mem',
          category: 'game',
          systemList: 'ready',
          status: '',
          summaryNote: '',
          workUrl: 'https://touched.page/works/w-silent-mem',
          discussUrl: '/works/w-silent-mem',
          reconsumeCount: 0,
          visibility: 'public',
          updatedAt: '2026-11-29T00:00:00.000Z',
        },
      );

      const res = await app.request('https://touched.page/@lin/touched.json', {
        headers: { Origin: 'https://example.com' },
      });
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toContain('application/json');
      expect(res.headers.get('access-control-allow-origin')).toBe('*');
      expect(res.headers.get('access-control-allow-methods')).toBe('GET, HEAD, OPTIONS');
      expect(res.headers.get('cache-control')).toBe('public, max-age=60');

      const optRes = await app.request('https://touched.page/@lin/touched.json', {
        method: 'OPTIONS',
        headers: { Origin: 'https://example.com', 'Access-Control-Request-Method': 'GET' },
      });
      expect(optRes.status).toBe(204);
      expect(optRes.headers.get('access-control-allow-origin')).toBe('*');
      expect(optRes.headers.get('access-control-allow-methods')).toBe('GET, HEAD, OPTIONS');

      const text = await res.text();
      expect(text).not.toContain('MEM_PRIVATE_SECRET');
      expect(text).not.toContain('Silent Ready Mem');

      const json = JSON.parse(text);
      expect(json.protocol).toBe('touched.page/v1');
      expect(json.profile.handle).toBe('lin');
      expect(json.profile.touchedJsonUrl).toBe('https://touched.page/@lin/touched.json');
      expect(json.profile.rssUrl).toBe('https://touched.page/@lin/rss.xml');
      expect(Array.isArray(json.reviews)).toBe(true);
      expect(json.reviews.length).toBeGreaterThan(0);

      // /@lin <head> contains touched.json alongside rss.xml
      const profileHtml = await (await app.request('https://touched.page/@lin')).text();
      const parsed = parseDoc(profileHtml);
      try {
        expect(
          parsed.doc.querySelector('head link[rel="alternate"][type="application/json"]')?.getAttribute('href'),
        ).toBe('/@lin/touched.json');
        expect(
          parsed.doc.querySelector('head link[rel="alternate"][type="application/rss+xml"]')?.getAttribute('href'),
        ).toBe('/@lin/rss.xml');
      } finally {
        parsed.close();
      }
    } finally {
      cleanup();
    }
  });

  it('renders clean Data & Open Protocol controls in /settings across all 5 locales with zero emojis or 书房', async () => {
    const { app, cleanup } = createIsolatedApp();
    try {
      const expectations: Record<
        string,
        { title: string; opml: string; followingJson: string; backup: string; importBtn: string }
      > = {
        'zh-CN': {
          title: '数据与开放协议',
          opml: '导出关注 OPML',
          followingJson: '导出关注 JSON',
          backup: '导出全量备份',
          importBtn: '导入备份 JSON',
        },
        'zh-TW': {
          title: '資料與開放協議',
          opml: '匯出關注 OPML',
          followingJson: '匯出關注 JSON',
          backup: '匯出完整備份',
          importBtn: '匯入備份 JSON',
        },
        ja: {
          title: 'データとオープンプロトコル',
          opml: 'フォロー OPML を書き出す',
          followingJson: 'フォロー JSON を書き出す',
          backup: '全データバックアップを書き出す',
          importBtn: 'バックアップ JSON を読み込む',
        },
        ko: {
          title: '데이터 및 오픈 프로토콜',
          opml: '팔로우 OPML 내보내기',
          followingJson: '팔로우 JSON 내보내기',
          backup: '전체 백업 내보내기',
          importBtn: '백업 JSON 가져오기',
        },
        en: {
          title: 'Data & Open Protocol',
          opml: 'Export following OPML',
          followingJson: 'Export following JSON',
          backup: 'Export full backup',
          importBtn: 'Import backup JSON',
        },
      };

      for (const [locale, expected] of Object.entries(expectations)) {
        const html = await (await app.request(`/settings?hl=${encodeURIComponent(locale)}`)).text();
        const parsed = parseDoc(html);
        try {
          // Existing outbound section preserved cleanly
          const outbound = parsed.doc.querySelector('[data-settings-outbound-section]');
          expect(outbound?.querySelectorAll('.tp-outbound-pill')).toHaveLength(3);

          const sec = parsed.doc.querySelector('[data-settings-protocol-section]');
          expect(sec).not.toBeNull();
          expect(sec!.querySelector('.tp-sec-title')?.textContent?.trim()).toBe(expected.title);

          const jsonLink = sec!.querySelector('a[data-protocol-json-link]');
          expect(jsonLink?.getAttribute('href')).toBe('/@lin/touched.json');
          expect(jsonLink?.textContent?.trim()).toBe('/@lin/touched.json');

          const docsLink = sec!.querySelector('a[data-protocol-docs-link]');
          expect(docsLink?.getAttribute('href')).toBe('/docs/guide/protocol');
          expect(docsLink?.getAttribute('target')).toBe('_blank');
          expect(docsLink?.getAttribute('rel')).toContain('noopener');

          const footerDocsLink = parsed.doc.querySelector('[data-site-footer] a[data-footer-docs-link]');
          expect(footerDocsLink?.getAttribute('href')).toBe('/docs');
          expect(footerDocsLink?.textContent?.trim().length).toBeGreaterThan(0);

          const opmlLink = sec!.querySelector('a[data-export-following-opml]');
          expect(opmlLink?.getAttribute('href')).toBe('/api/me/following.opml');
          expect(opmlLink?.textContent?.trim()).toBe(expected.opml);

          const followingJsonLink = sec!.querySelector('a[data-export-following-json]');
          expect(followingJsonLink?.getAttribute('href')).toBe('/api/me/following.json');
          expect(followingJsonLink?.textContent?.trim()).toBe(expected.followingJson);

          const backupLink = sec!.querySelector('a[data-export-backup-json]');
          expect(backupLink?.getAttribute('href')).toBe('/api/me/export.json');
          expect(backupLink?.textContent?.trim()).toBe(expected.backup);

          const importBtn = sec!.querySelector('button[data-import-backup-trigger]');
          expect(importBtn?.classList.contains('tp-outbound-pill')).toBe(true);
          expect(importBtn?.textContent?.trim()).toBe(expected.importBtn);

          const fileInput = sec!.querySelector('input[type="file"][data-import-backup-input]');
          expect(fileInput).not.toBeNull();
          expect(fileInput?.hasAttribute('hidden')).toBe(true);
          expect(fileInput?.getAttribute('accept')).toBe('application/json,.json');

          const statusEl = sec!.querySelector('[data-import-backup-status]');
          expect(statusEl).not.toBeNull();
          expect(statusEl?.hasAttribute('hidden')).toBe(true);

          const secText = sec!.textContent || '';
          expect(EMOJI_RE.test(secText)).toBe(false);
          expect(secText).not.toContain('书房');
        } finally {
          parsed.close();
        }
      }
    } finally {
      cleanup();
    }
  });

  it('redirects /docs and /docs/* cleanly to https://touched-page.github.io/ by viewer locale with safe subpath fallback', async () => {
    const { app, cleanup } = createIsolatedApp();
    try {
      const zhCn = await app.request('/docs?hl=zh-CN', { redirect: 'manual' });
      expect(zhCn.status).toBe(302);
      expect(zhCn.headers.get('location')).toBe('https://touched-page.github.io/zh/');

      const zhTw = await app.request('/docs', {
        headers: { 'Accept-Language': 'zh-TW,zh;q=0.9' },
        redirect: 'manual',
      });
      expect(zhTw.status).toBe(302);
      expect(zhTw.headers.get('location')).toBe('https://touched-page.github.io/zh/');

      const enRoot = await app.request('/docs?hl=en', { redirect: 'manual' });
      expect(enRoot.status).toBe(302);
      expect(enRoot.headers.get('location')).toBe('https://touched-page.github.io/');

      const jaRoot = await app.request('/docs?hl=ja', { redirect: 'manual' });
      expect(jaRoot.status).toBe(302);
      expect(jaRoot.headers.get('location')).toBe('https://touched-page.github.io/');

      const zhProto = await app.request('/docs/guide/protocol?hl=zh-CN', { redirect: 'manual' });
      expect(zhProto.status).toBe(302);
      expect(zhProto.headers.get('location')).toBe('https://touched-page.github.io/zh/guide/protocol');

      const enProto = await app.request('/docs/guide/protocol?hl=en', { redirect: 'manual' });
      expect(enProto.status).toBe(302);
      expect(enProto.headers.get('location')).toBe('https://touched-page.github.io/guide/protocol');

      const unsafe = await app.request('/docs/..%2F..%2Fevil?hl=en', { redirect: 'manual' });
      expect(unsafe.status).toBe(302);
      expect(unsafe.headers.get('location')).toBe('https://touched-page.github.io/');
    } finally {
      cleanup();
    }
  });
});
