import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp } from '../src/index.js';

function createTopicTestEnv(viewerHandle: string | null = null) {
  const dir = mkdtempSync('/tmp/opencode/topic-page-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: viewerHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  const study = app.store.studyFor('lin');
  const states = study.states.slice(0, 4);
  const [safe1, priv1, nsfw1, arch1] = states;

  const wSafe = app.store.state.works[safe1.workId];
  const wPriv = app.store.state.works[priv1.workId];
  const wNsfw = app.store.state.works[nsfw1.workId];
  const wArch = app.store.state.works[arch1.workId];

  wSafe.isNsfw = false;
  wSafe.coverUrl = 'https://cdn.example.com/safe-cover-1.jpg';
  safe1.visibility = 'public';
  safe1.systemList = '5';
  safe1.rating = 5;
  safe1.summaryNote = '公开代表作总评';

  wPriv.isNsfw = false;
  wPriv.primaryTitle = 'SECRET_PRIVATE_WORK_TITLE';
  wPriv.titlesI18n = {};
  wPriv.coverUrl = 'https://cdn.example.com/private-secret.jpg';
  priv1.workTitle = 'SECRET_PRIVATE_WORK_TITLE';
  priv1.sortTitle = undefined;
  priv1.visibility = 'private';
  priv1.systemList = '4';
  priv1.rating = 4;
  priv1.summaryNote = 'SECRET_PRIVATE_NOTE_BODY';

  wNsfw.isNsfw = true;
  wNsfw.primaryTitle = 'Adult VN Sample';
  wNsfw.titlesI18n = {};
  wNsfw.coverUrl = 'https://pics.dmm.co.jp/nsfw-cover-never-og.jpg';
  nsfw1.workTitle = 'Adult VN Sample';
  nsfw1.sortTitle = undefined;
  nsfw1.visibility = 'public';
  nsfw1.systemList = '5';
  nsfw1.rating = 5;
  nsfw1.summaryNote = '第一行摘要作为回退展示\n第二行详细补充内容';

  wArch.isNsfw = false;
  wArch.primaryTitle = 'ARCHIVED_WORK_TITLE';
  wArch.titlesI18n = {};
  arch1.workTitle = 'ARCHIVED_WORK_TITLE';
  arch1.sortTitle = undefined;
  arch1.visibility = 'public';
  arch1.systemList = 'archive';
  arch1.rating = undefined;

  study.states = [safe1, priv1, nsfw1, arch1];
  study.topics = [
    {
      id: 'pub12345',
      title: '王不见王',
      description: '跨媒介神仙打架清单',
      visibility: 'public',
      tierLabels: { '5': '真王', '4': '准王', '3': '候补', '2': '路人', '1': '退位' },
      items: [
        { workId: safe1.workId, workTitle: safe1.workTitle, category: safe1.category, globalRating: 5, topicScore: 5, contextNote: '开场神作评注' },
        { workId: priv1.workId, workTitle: priv1.workTitle, category: priv1.category, globalRating: 4, topicScore: 4, contextNote: 'SECRET_PRIVATE_CONTEXT' },
        { workId: nsfw1.workId, workTitle: nsfw1.workTitle, category: nsfw1.category, globalRating: 5, topicScore: 5, contextNote: '' },
        { workId: arch1.workId, workTitle: arch1.workTitle, category: arch1.category, globalRating: 0, topicScore: 3, contextNote: 'ARCHIVED_CONTEXT' },
      ],
    },
    {
      id: 'unl12345',
      title: '仅凭链接清单',
      description: '发给好友看的私藏清单',
      visibility: 'unlisted',
      items: [
        { workId: nsfw1.workId, workTitle: nsfw1.workTitle, category: nsfw1.category, globalRating: 5, topicScore: 5, contextNote: '仅含 NSFW 封面以验证 og:image 降级' },
      ],
    },
    {
      id: 'prv12345',
      title: '绝对私密主题',
      description: '不能被访客看到',
      visibility: 'private',
      items: [
        { workId: safe1.workId, workTitle: safe1.workTitle, category: safe1.category, globalRating: 5, topicScore: 5, contextNote: '' },
      ],
    },
  ];
  app.store.save();

  return {
    app,
    ids: { safeId: safe1.workId, privId: priv1.workId, nsfwId: nsfw1.workId, archId: arch1.workId },
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}

describe('Baton #4 — Shareable Topic Page (/t/:topicId & /@:handle/topics/:topicId) & 3-state visibility', () => {
  it('renders /t/:topicId for guests with strict private/archived filtering, NSFW Option A, safe mosaic/og:image, and /@handle alias redirect', async () => {
    const env = createTopicTestEnv(null);
    try {
      const res = await env.app.request('https://touched.page/t/pub12345');
      expect(res.status).toBe(200);
      const html = await res.text();

      // Title, description, custom tier label, contextNote & summaryNote fallback
      expect(html).toContain('王不见王');
      expect(html).toContain('跨媒介神仙打架清单');
      expect(html).toContain('真王');
      expect(html).toContain('开场神作评注');
      expect(html).toContain('第一行摘要作为回退展示');
      expect(html).not.toContain('+ + ');

      // Zero private or archived leaks for guests
      expect(html).not.toContain('SECRET_PRIVATE_WORK_TITLE');
      expect(html).not.toContain('SECRET_PRIVATE_NOTE_BODY');
      expect(html).not.toContain('SECRET_PRIVATE_CONTEXT');
      expect(html).not.toContain('private-secret.jpg');
      expect(html).not.toContain('ARCHIVED_WORK_TITLE');
      expect(html).not.toContain('ARCHIVED_CONTEXT');
      expect(html).not.toContain('data-topic-private-notice');

      // NSFW Option A: blurred clickable cover, raw URL without proxy
      expect(html).toContain('https://pics.dmm.co.jp/nsfw-cover-never-og.jpg');
      expect(html).toContain('data-no-proxy="1"');
      expect(html).toContain('tp-nsfw-cover is-nsfw-blurred');
      expect(html).not.toContain(`/api/proxy/image?url=${encodeURIComponent('https://pics.dmm.co.jp/nsfw-cover-never-og.jpg')}`);

      // Safe 2x2 Mosaic & safe og:image (1 safe cover only; never NSFW or private!)
      expect(html).toContain('data-safe-cover-count="1"');
      expect(html).toContain('property="og:type" content="website"');
      expect(html).toContain('name="twitter:card" content="summary_large_image"');
      expect(html).toContain('property="og:image" content="https://cdn.example.com/safe-cover-1.jpg"');
      expect(html).not.toMatch(/property="og:image"[^>]*nsfw-cover-never-og\.jpg/);
      expect(html).not.toContain('name="robots" content="noindex,nofollow"');

      // Canonical handle alias redirects cleanly preserving ?view=tier
      const aliasRes = await env.app.request('https://touched.page/@lin/topics/pub12345?view=tier');
      expect(aliasRes.status).toBe(302);
      expect(aliasRes.headers.get('location')).toBe('/t/pub12345?view=tier');

      // Wrong handle mismatch returns 404
      expect((await env.app.request('https://touched.page/@other/topics/pub12345')).status).toBe(404);
    } finally {
      env.cleanup();
    }
  });

  it('enforces 3-state visibility (public / unlisted + noindex + og:default fallback / private 404) across /@handle and /t/:topicId', async () => {
    const guestEnv = createTopicTestEnv(null);
    try {
      // Unlisted: hidden from /@lin bio pills and visitor library, accessible via /t/unl12345 with noindex
      const spaceHtml = await (await guestEnv.app.request('https://touched.page/@lin')).text();
      expect(spaceHtml).toContain('href="/t/pub12345"');
      expect(spaceHtml).toContain('王不见王');
      expect(spaceHtml).not.toContain('仅凭链接清单');
      expect(spaceHtml).not.toContain('unl12345');
      expect(spaceHtml).not.toContain('绝对私密主题');
      expect(spaceHtml).not.toContain('prv12345');

      const unlistedRes = await guestEnv.app.request('https://touched.page/t/unl12345');
      expect(unlistedRes.status).toBe(200);
      const unlistedHtml = await unlistedRes.text();
      expect(unlistedHtml).toContain('<meta name="robots" content="noindex,nofollow" />');
      expect(unlistedHtml).toContain('仅凭链接清单');
      // Only NSFW item in unlisted topic -> 0 safe covers in mosaic & og:image falls back to /og-default.png
      expect(unlistedHtml).toContain('data-safe-cover-count="0"');
      expect(unlistedHtml).toContain('property="og:image" content="https://touched.page/og-default.png"');
      expect(unlistedHtml).toContain('name="twitter:image" content="https://touched.page/og-default.png"');

      // Private: 404 for guests on both /t/:topicId and /@:handle/topics/:topicId
      expect((await guestEnv.app.request('https://touched.page/t/prv12345')).status).toBe(404);
      expect((await guestEnv.app.request('https://touched.page/@lin/topics/prv12345')).status).toBe(404);
    } finally {
      guestEnv.cleanup();
    }

    // Signed-in visitor with nsfwMode === 'hide' filters out NSFW works cleanly
    const hideEnv = createTopicTestEnv('haruka');
    try {
      await hideEnv.app.repo.updateUserPreferences('haruka', { nsfwMode: 'hide' });
      const hideHtml = await (await hideEnv.app.request('https://touched.page/t/pub12345')).text();
      expect(hideHtml).toContain('开场神作评注');
      expect(hideHtml).not.toContain('Adult VN Sample');
      expect(hideHtml).not.toContain('nsfw-cover-never-og.jpg');
      expect((await hideEnv.app.request('https://touched.page/t/prv12345')).status).toBe(404);
    } finally {
      hideEnv.cleanup();
    }

    // Owner sees private topic, private work lock badge, calm notice, poster/edit icon actions, and Topic Editor 3-state selector
    const ownerEnv = createTopicTestEnv('lin');
    try {
      expect((await ownerEnv.app.request('https://touched.page/t/prv12345')).status).toBe(200);
      const ownerPubHtml = await (await ownerEnv.app.request('https://touched.page/t/pub12345')).text();
      expect(ownerPubHtml).toContain('SECRET_PRIVATE_WORK_TITLE');
      expect(ownerPubHtml).toContain('data-work-visibility="private"');
      expect(ownerPubHtml).toContain('data-topic-private-notice');
      expect(ownerPubHtml).toContain('/@lin/poster?topic=pub12345');
      expect(ownerPubHtml).toContain('/@lin/topics/pub12345/edit');
      // Even for owner, og:image & mosaic strictly exclude private and NSFW covers!
      expect(ownerPubHtml).toContain('data-safe-cover-count="1"');
      expect(ownerPubHtml).not.toMatch(/property="og:image"[^>]*private-secret\.jpg/);
      expect(ownerPubHtml).not.toMatch(/property="og:image"[^>]*nsfw-cover-never-og\.jpg/);

      // Topic Editor exposes 3-state visibility selector & Share button
      const editHtml = await (await ownerEnv.app.request('https://touched.page/@lin/topics/pub12345/edit')).text();
      expect(editHtml).toContain('name="visibility" value="public"');
      expect(editHtml).toContain('name="visibility" value="unlisted"');
      expect(editHtml).toContain('name="visibility" value="private"');
      expect(editHtml).toContain('data-copy-topic-url="/t/pub12345"');

      // Saving visibility via Topic Editor persists 'unlisted'
      const saveRes = await ownerEnv.app.request('https://touched.page/@lin/topics/pub12345/edit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ title: '王不见王', description: '跨媒介神仙打架清单', visibility: 'unlisted' }),
      });
      expect(saveRes.status).toBe(200);
      const savedJson = await saveRes.json() as { ok: boolean; topic: { visibility: string } };
      expect(savedJson.topic.visibility).toBe('unlisted');

      // Owner Library 按主题 includes share button
      const ownerLibHtml = await (await ownerEnv.app.request('https://touched.page/@lin?tab=library')).text();
      expect(ownerLibHtml).toContain('data-copy-topic-url="/t/pub12345"');
    } finally {
      ownerEnv.cleanup();
    }
  });

  it('switches List <-> Tier instantaneously client-side updating ?view=tier|list via replaceState and shows Toast on copy link', async () => {
    const env = createTopicTestEnv(null);
    try {
      const html = await (await env.app.request('https://touched.page/t/pub12345')).text();
      const win = new Window({ url: 'https://touched.page/t/pub12345' });
      try {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(win.navigator, 'clipboard', { value: { writeText }, configurable: true });
        win.document.write(html);
        win.document.close();

        const doc = win.document;
        const listPanel = doc.querySelector('[data-topic-view-panel="list"]') as HappyElement;
        const tierPanel = doc.querySelector('[data-topic-view-panel="tier"]') as HappyElement;
        const listBtn = doc.querySelector('[data-topic-view-btn="list"]') as HappyElement;
        const tierBtn = doc.querySelector('[data-topic-view-btn="tier"]') as HappyElement;

        expect(listPanel.hidden).toBe(false);
        expect(tierPanel.hidden).toBe(true);
        // Empty tiers (4, 3, 2, 1 for guest since priv1 is hidden and arch1 is hidden) are omitted in Tier Wall
        expect(tierPanel.querySelectorAll('.tp-topic-tier-row').length).toBe(1);
        expect(tierPanel.querySelector('.tp-topic-tier-row[data-tier="5"]')).not.toBeNull();
        expect(tierPanel.querySelector('.tm-ready-pool')).toBeNull();

        // Click Tier -> instant zero-reload switch
        tierBtn.click();
        expect(listPanel.hidden).toBe(true);
        expect(tierPanel.hidden).toBe(false);
        expect(tierBtn.getAttribute('aria-selected')).toBe('true');
        expect(listBtn.getAttribute('aria-selected')).toBe('false');
        expect(win.location.search).toBe('?view=tier');

        // Click List -> instant switch back
        listBtn.click();
        expect(listPanel.hidden).toBe(false);
        expect(tierPanel.hidden).toBe(true);
        expect(win.location.search).toBe('?view=list');

        // Click Copy Link -> copies canonical /t/pub12345 and shows global Toast
        const copyBtn = doc.querySelector('[data-copy-topic-url="/t/pub12345"]') as HappyElement;
        copyBtn.click();
        await new Promise(r => setTimeout(r, 10));
        expect(writeText).toHaveBeenCalledWith('https://touched.page/t/pub12345');
        const toast = doc.getElementById('tp-global-toast');
        expect(toast?.textContent).toContain('主题链接已复制');
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      env.cleanup();
    }
  });
});
