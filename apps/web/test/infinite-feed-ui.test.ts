import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { GUARDRAILS_MESSAGES } from '../src/locales/guardrails.js';
import { INFINITE_FEED_MESSAGES } from '../src/locales/infinite-feed.js';

function createIsolatedWebApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/inf-feed-web-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('Infinite Feed UI, Batch Drawer, Personalization Toggle & Mutes', () => {
  it('keeps all 5 locales aligned in INFINITE_FEED_MESSAGES with zero color emojis or forbidden terminology', () => {
    const baseKeys = Object.keys(INFINITE_FEED_MESSAGES['zh-CN']).sort();
    const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      const dict = INFINITE_FEED_MESSAGES[locale];
      expect(Object.keys(dict).sort()).toEqual(baseKeys);
      for (const value of Object.values(dict)) {
        expect(emojiRe.test(value)).toBe(false);
        expect(value).not.toContain('书房');
        expect(value).not.toContain('書房');
      }
    }
  });

  it('renders 推荐 / 关注 pill, 1-tap 个性化 toggle on 推荐, and switches cleanly via PATCH /api/me/preferences', async () => {
    const { app, cleanup } = createIsolatedWebApp('lin');
    try {
      const html = await (await app.request('/?tab=recommended')).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/?tab=recommended');
      try {
        const recTab = doc.querySelector('.header-space-tabs [data-discover-tab-switch="latest"]');
        const folTab = doc.querySelector('.header-space-tabs [data-discover-tab-switch="following"]');
        expect(recTab?.textContent?.trim()).toBe('推荐');
        expect(folTab?.textContent?.trim()).toBe('关注');
        expect(recTab?.getAttribute('aria-selected')).toBe('true');

        const toggle = doc.querySelector('[data-personalization-toggle]') as HappyElement;
        expect(toggle).not.toBeNull();
        expect(toggle.hidden).toBe(false);
        expect(toggle.getAttribute('aria-checked')).toBe('true');

        // Switching to 关注 hides personalization toggle
        (folTab as HappyElement).click();
        expect(toggle.hidden).toBe(true);
        (recTab as HappyElement).click();
        expect(toggle.hidden).toBe(false);

        // Wire fetch to app and toggle personalization OFF
        win.fetch = vi.fn(async (url: string, init?: RequestInit) =>
          app.request(url, {
            method: init?.method || 'GET',
            headers: init?.headers as Record<string, string>,
            body: init?.body as string | undefined,
          }),
        ) as unknown as typeof win.fetch;

        toggle.click();
        await new Promise(resolve => setTimeout(resolve, 35));
        expect(toggle.getAttribute('aria-checked')).toBe('false');
        expect(toggle.classList.contains('is-on')).toBe(false);
        expect(app.store.state.personalizationByHandle?.lin).toBe(false);
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('renders batch ratings poster strip with interactive inline drawer switching', async () => {
    const { app, cleanup } = createIsolatedWebApp('lin');
    try {
      // Give haruka (followed by lin) 3 same-day rating-only updates
      const haruka = app.store.state.studiesByHandle.haruka;
      haruka.states = [
        {
          id: 'st-h-b1',
          workId: 'disco-elysium',
          workTitle: '极乐迪斯科',
          category: 'game',
          systemList: '5',
          status: '',
          statusText: '二周目',
          rating: 5,
          summaryNote: '',
          workUrl: '/works/disco-elysium',
          discussUrl: '/works/disco-elysium',
          reconsumeCount: 0,
          visibility: 'public',
          updatedAt: '2026-12-01T08:00:00.000Z',
        },
        {
          id: 'st-h-b2',
          workId: 'frieren',
          workTitle: '葬送的芙莉莲',
          category: 'screen',
          systemList: '4',
          status: '',
          statusText: '看完第一季',
          rating: 4,
          summaryNote: '',
          workUrl: '/works/frieren',
          discussUrl: '/works/frieren',
          reconsumeCount: 0,
          visibility: 'public',
          updatedAt: '2026-12-01T08:05:00.000Z',
        },
        {
          id: 'st-h-b3',
          workId: 'invisible-cities',
          workTitle: '看不见的城市',
          category: 'book',
          systemList: '5',
          status: '',
          statusText: '',
          rating: 5,
          summaryNote: '',
          workUrl: '/works/invisible-cities',
          discussUrl: '/works/invisible-cities',
          reconsumeCount: 0,
          visibility: 'public',
          updatedAt: '2026-12-01T08:10:00.000Z',
        },
      ];

      const html = await (await app.request('/?tab=following')).text();
      const { doc, close } = parseDoc(html, 'http://localhost/?tab=following');
      try {
        const batchCard = doc.querySelector('.tp-feed-batch-card');
        expect(batchCard).not.toBeNull();
        const batchAvatar = batchCard!.querySelector('.tp-batch-head .author-avatar');
        expect(batchAvatar).not.toBeNull();
        expect(batchAvatar!.classList.contains('tp-micro-avatar')).toBe(false);
        expect(GLOBAL_STUDY_CSS).toContain('--tp-feed-avatar-size: 34px;');
        expect(GLOBAL_STUDY_CSS).not.toContain('width: 22px !important;');
        const posters = Array.from(batchCard!.querySelectorAll('[data-batch-poster-idx]'));
        expect(posters).toHaveLength(3);
        expect(posters[0].getAttribute('aria-pressed')).toBe('true');

        const titleEl = batchCard!.querySelector('[data-batch-drawer-link]')!;
        expect(titleEl.textContent).toContain('看不见的城市');

        // Click second poster -> drawer updates cleanly to 葬送的芙莉莲
        (posters[1] as HappyElement).click();
        expect(posters[1].getAttribute('aria-pressed')).toBe('true');
        expect(posters[0].getAttribute('aria-pressed')).toBe('false');
        expect(titleEl.textContent).toContain('葬送的芙莉莲');
        expect(batchCard!.querySelector('[data-batch-drawer-status]')?.textContent).toBe('看完第一季');
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('supports quiet mute menu on feed cards, /works/:id mute button, and /settings mute management', async () => {
    const { app, cleanup } = createIsolatedWebApp('lin');
    try {
      // Mute a work via standalone API
      const muteRes = await app.request('/api/me/mutes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ targetType: 'work', workId: 'disco-elysium' }),
      });
      expect(muteRes.status).toBe(200);
      const muteData = (await muteRes.json()) as { ok: true; mute: { id: string } };

      // /works/disco-elysium shows muted state on quiet mute icon button
      const workHtml = await (await app.request('/works/disco-elysium')).text();
      expect(workHtml).toContain('data-work-page-mute-btn');
      expect(workHtml).toContain(`data-mute-id="${muteData.mute.id}"`);

      // /settings renders 静音与推荐偏好 with muted work and 解除静音 button
      const settingsHtml = await (await app.request('/settings')).text();
      expect(settingsHtml).toContain('静音与推荐偏好');
      expect(settingsHtml).toContain('极乐迪斯科');
      expect(settingsHtml).toContain(`data-mute-id="${muteData.mute.id}"`);
      expect(settingsHtml).toContain('解除静音');

      // Delete mute via API -> /settings shows empty state
      const delRes = await app.request(`/api/me/mutes/${muteData.mute.id}`, { method: 'DELETE' });
      expect(delRes.status).toBe(200);
      const afterSettingsHtml = await (await app.request('/settings')).text();
      expect(afterSettingsHtml).toContain('暂无静音作品');
    } finally {
      cleanup();
    }
  });

  it('enforces Q3B polish invariants: keyboard-accessible NSFW hero cover, plain /guidelines copy, mobile /settings 2x2 nav & Poster 3-col controls', async () => {
    // 1. /guidelines copy across all 5 locales: zero og:image/disk-cache jargon & clean mute privacy sentence
    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      const m = GUARDRAILS_MESSAGES[locale];
      expect(m['guardrails.sec3Item1']).not.toMatch(/og:image|服务器磁盘缓存|伺服器磁碟快取|服务器图片代理|server disk/i);
      expect(m['guardrails.sec2Item2']).not.toContain('静音列表均默认私密，仅在用户主动');
    }

    // 2. CSS invariants: mobile /settings 2x2 nav grid, Poster Studio 3-col NSFW grid, report close btn borderless, tag scroll fade
    expect(GLOBAL_STUDY_CSS).toContain('grid-template-columns: repeat(2, minmax(0, 1fr));');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-poster-nsfw-bar .tp-nsfw-segmented');
    expect(GLOBAL_STUDY_CSS).toContain('grid-template-columns: repeat(3, minmax(0, 1fr));');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-report-head .tp-close-btn');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-tag-pills-wrap.has-scroll-bottom');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-nsfw-cover:focus-visible');

    // 3. Keyboard Enter & Space toggle blurred NSFW hero cover on /works/:id
    const { app, cleanup } = createIsolatedWebApp('lin');
    try {
      const work = Object.values(app.store.state.works)[0];
      work.isNsfw = true;
      work.coverUrl = 'https://example.test/adult-cover.jpg';
      const html = await (await app.request(`/works/${work.id}`)).text();
      const { win, doc, close } = parseDoc(html, `http://localhost/works/${work.id}`);
      try {
        const heroCover = doc.querySelector('[data-work-cover][data-nsfw-cover="1"]') as HappyElement;
        expect(heroCover).not.toBeNull();
        expect(heroCover.getAttribute('role')).toBe('button');
        expect(heroCover.getAttribute('tabindex')).toBe('0');
        expect(heroCover.getAttribute('aria-pressed')).toBe('false');
        expect(heroCover.getAttribute('aria-label')).toBeTruthy();

        heroCover.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        expect(heroCover.classList.contains('is-nsfw-revealed')).toBe(true);
        expect(heroCover.getAttribute('aria-pressed')).toBe('true');

        heroCover.dispatchEvent(new win.KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
        const lbDlg = doc.getElementById('tp-cover-lightbox');
        expect(lbDlg?.hasAttribute('open')).toBe(true);
        (lbDlg?.querySelector('[data-cover-lightbox-close]') as HappyElement | null)?.click();
        (heroCover.querySelector('[data-nsfw-reblur-chip]') as HappyElement).click();
        expect(heroCover.classList.contains('is-nsfw-blurred')).toBe(true);
        expect(heroCover.getAttribute('aria-pressed')).toBe('false');
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });
});
