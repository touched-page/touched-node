import { Window } from 'happy-dom';
import { describe, expect, it } from 'vitest';
import { createWebApp } from '../src/index.js';
import { DISCOVERY_MESSAGES } from '../src/locales/discovery.js';

function parseDoc(html: string) {
  const win = new Window();
  win.document.write(html);
  return { doc: win.document, close: () => win.happyDOM.close() };
}

describe('Post Likes (Plan A) & Unified Post Card Footer in Web Standalone Mode', () => {
  it('defines plain localized post-like aria labels across all 5 locales without emojis', () => {
    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      const likeText = DISCOVERY_MESSAGES[locale]['discover.likePost'];
      const unlikeText = DISCOVERY_MESSAGES[locale]['discover.unlikePost'];
      expect(likeText.length).toBeGreaterThan(0);
      expect(unlikeText.length).toBeGreaterThan(0);
      expect(likeText).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
      expect(unlikeText).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
    }
  });

  it('toggles article likes via standalone /api/articles/:articleId/like and updates Discover, Space, Work, and Article Reader HTML', async () => {
    const app = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    const linArt = app.store.studyFor('lin').articles.find(a => a.id === 'art-disco-1');
    if (linArt) linArt.publishedAt = '2026-11-30T12:00:00.000Z';
    await app.repo.setPersonalizationEnabled('lin', false);
    const linCookie = `tp_session_user=${await app.repo.createSession('lin', false)}`;

    const guestRes = await app.request('/api/articles/art-disco-1/like', { method: 'POST' });
    expect(guestRes.status).toBe(401);

    const missingRes = await app.request('/api/articles/does-not-exist/like', {
      method: 'POST',
      headers: { cookie: linCookie },
    });
    expect(missingRes.status).toBe(404);

    // Zero count hidden in SSR HTML before like
    const beforeDoc = parseDoc(await (await app.request('/articles/art-disco-1', { headers: { cookie: linCookie } })).text());
    try {
      const btn = beforeDoc.doc.querySelector('[data-article-reader-reaction] [data-article-like-btn][data-article-id="art-disco-1"]');
      expect(btn).not.toBeNull();
      expect(btn?.getAttribute('aria-pressed')).toBe('false');
      expect(btn?.querySelector('[data-article-like-count]')?.textContent?.trim()).toBe('');
    } finally {
      beforeDoc.close();
    }

    // Toggle ON -> 1
    const likeRes = await app.request('/api/articles/art-disco-1/like', {
      method: 'POST',
      headers: { cookie: linCookie },
    });
    expect(likeRes.status).toBe(200);
    expect(await likeRes.json()).toEqual({ ok: true, articleId: 'art-disco-1', liked: true, likeCount: 1 });

    // Verify rendered across Space 我/随笔, Discover, Work, and Article Reader with unified footer
    for (const path of ['/?tab=latest', '/@lin', '/@lin?tab=blog', '/works/disco-elysium', '/articles/art-disco-1']) {
      const parsed = parseDoc(await (await app.request(path, { headers: { cookie: linCookie } })).text());
      try {
        const btn = parsed.doc.querySelector('[data-article-like-btn][data-article-id="art-disco-1"]');
        expect(btn, `Expected liked button on ${path}`).not.toBeNull();
        expect(btn?.classList.contains('is-liked')).toBe(true);
        expect(btn?.getAttribute('aria-pressed')).toBe('true');
        expect(btn?.querySelector('[data-article-like-count]')?.textContent?.trim()).toBe('1');
        if (path !== '/articles/art-disco-1') {
          const footer = btn?.closest('[data-post-card-footer]');
          expect(footer, `Expected [data-post-card-footer] on ${path}`).not.toBeNull();
          expect(footer?.querySelector('.tp-post-footer-read')).not.toBeNull();
          expect(footer?.querySelector('[data-edit-article-link="art-disco-1"] svg')).not.toBeNull();
        }
      } finally {
        parsed.close();
      }
    }

    // Toggle OFF -> 0
    const unlikeRes = await app.request('/api/articles/art-disco-1/like', {
      method: 'POST',
      headers: { cookie: linCookie },
    });
    expect(unlikeRes.status).toBe(200);
    expect(await unlikeRes.json()).toEqual({ ok: true, articleId: 'art-disco-1', liked: false, likeCount: 0 });
  });
});
