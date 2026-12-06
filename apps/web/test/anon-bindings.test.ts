import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { createBlogTemplateApp, createWebApp, weightedTextLength } from '../src/index.js';
import { ONBOARDING_MESSAGES } from '../src/locales/onboarding.js';
import { renderOnboarding } from '../src/views/onboarding.view.js';

describe('Batch A (Web) — 5-Locale Onboarding, Random Pseudonym Generator & Opt-In Binding Consent Parity', () => {
  it('provides clean 5-locale translations with zero color emojis and zero forbidden 书房 terminology', () => {
    const locales = ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const;
    const baseKeys = Object.keys(ONBOARDING_MESSAGES['zh-CN']).sort();
    const emojiRe = /\p{Extended_Pictographic}/u;

    for (const locale of locales) {
      const dict = ONBOARDING_MESSAGES[locale];
      expect(Object.keys(dict).sort()).toEqual(baseKeys);
      for (const [key, value] of Object.entries(dict)) {
        expect(value.trim().length, `${locale}.${key} should be non-empty`).toBeGreaterThan(0);
        expect(emojiRe.test(value), `${locale}.${key} must not contain system color emoji`).toBe(false);
        expect(value, `${locale}.${key} must never use 书房`).not.toContain('书房');
      }
    }
  });

  it('generates unrelated neutral pseudonyms client-side on /onboarding click across locales', () => {
    for (const locale of ['zh-CN', 'ja', 'ko', 'en'] as const) {
      const html = renderOnboarding({
        display: { locale, viewer: null, avatars: {} },
        provider: 'linuxdo',
      });
      const win = new Window({ url: 'https://touched.page/onboarding' });
      win.document.write(html);
      win.document.close();

      const handleInput = win.document.querySelector('[data-onboarding-handle]') as unknown as HTMLInputElement;
      const nameInput = win.document.querySelector('[data-onboarding-display-name]') as unknown as HTMLInputElement;
      const randomBtn = win.document.querySelector('[data-onboarding-random-btn]') as unknown as HTMLButtonElement;
      expect(handleInput.value).toBe('');
      expect(nameInput.value).toBe('');

      for (let i = 0; i < 8; i++) {
        randomBtn.click();
        expect(handleInput.value).toMatch(/^[a-z0-9_][a-z0-9_-]{1,15}$/);
        expect(nameInput.value.trim().length).toBeGreaterThan(0);
        expect(weightedTextLength(nameInput.value)).toBeLessThanOrEqual(16);
      }
    }
  });

  it('enforces MemoryWebRepository opt-in parity for blogUrlPublic & per-binding OAuth visibility toggles', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    app.store.profileFor('lin')!.oauthAccounts = [
      {
        provider: 'github',
        providerAccountId: 'gh-mem-1',
        username: 'LinPrivateGH',
        isPublic: false,
        highWeight: true,
      },
      {
        provider: 'linuxdo',
        providerAccountId: 'ld-mem-1',
        username: 'LinPrivateLD',
        isPublic: false,
        trustLevel: 3,
        highWeight: true,
      },
    ];
    app.store.studyFor('lin').blogUrlPublic = false;

    // 1. Default private: /@lin hides blog header link and both OAuth bindings, while /settings shows them
    const defaultProfileHtml = await (await app.request('/@lin')).text();
    expect(defaultProfileHtml).not.toContain('data-public-bindings');
    expect(defaultProfileHtml).not.toContain('LinPrivateGH');
    expect(defaultProfileHtml).not.toContain('LinPrivateLD');

    const settingsHtml = await (await app.request('/settings')).text();
    expect(settingsHtml).toContain('公开绑定');
    expect(settingsHtml).toContain('公开博客链接');
    expect(settingsHtml).toContain('https://lin-notes.me');
    expect(settingsHtml).toContain('@LinPrivateGH');
    expect(settingsHtml).toContain('@LinPrivateLD');
    // Verify no nested <form> tags inside data-settings-profile-form
    const doc = new Window().document;
    doc.documentElement.innerHTML = settingsHtml;
    const profileForm = doc.querySelector('[data-settings-profile-form]');
    expect(profileForm).not.toBeNull();
    expect(profileForm?.querySelector('form')).toBeNull();

    // 2. Toggle Linux.DO binding public + blogUrlPublic via routes
    const toggleLd = await app.request('/settings/oauth-visibility', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ provider: 'linuxdo', isPublic: true }),
    });
    expect(toggleLd.status).toBe(200);
    expect(await toggleLd.json()).toMatchObject({ ok: true, provider: 'linuxdo', isPublic: true });

    const saveBlog = await app.request('/settings/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        displayName: '林深 (Lin)',
        blogUrl: 'https://lin-notes.me',
        blogUrlPublicPresent: '1',
        blogUrlPublic: '1',
      }).toString(),
    });
    expect(saveBlog.status).toBe(200);

    const optedInHtml = await (await app.request('/@lin')).text();
    expect(optedInHtml).toContain('data-public-binding="linuxdo"');
    expect(optedInHtml).toContain('https://linux.do/u/LinPrivateLD');
    expect(optedInHtml).toContain('data-public-binding="blog"');
    expect(optedInHtml).toContain('https://lin-notes.me');
    expect(optedInHtml).not.toContain('LinPrivateGH');

    // 3. Submitting unchecked form resets blogUrlPublic back to false
    const uncheckBlog = await app.request('/settings/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        displayName: '林深 (Lin)',
        blogUrl: 'https://lin-notes.me',
        blogUrlPublicPresent: '1',
      }).toString(),
    });
    expect(uncheckBlog.status).toBe(200);
    const afterUncheck = await (await app.request('/@lin')).text();
    expect(afterUncheck).not.toContain('data-public-binding="blog"');
    expect(afterUncheck).toContain('data-public-binding="linuxdo"');
  });

  it('guards /onboarding without pending cookie cleanly in standalone web mode', async () => {
    const guestApp = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    const guestRes = await guestApp.request('/onboarding');
    expect(guestRes.status).toBe(302);
    expect(guestRes.headers.get('location')).toBe('/login');

    const signedInApp = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const signedInRes = await signedInApp.request('/onboarding');
    expect(signedInRes.status).toBe(302);
    expect(signedInRes.headers.get('location')).toBe('/@lin');
  });

  it('renders consented publicBindings and respects blogUrlPublic in single-tenant DIY blog mode', async () => {
    const app = createBlogTemplateApp({
      space: {
        user: {
          handle: 'quiet_reader',
          displayName: '静默读者',
          bio: '只留文字。',
          blogUrl: 'https://private-blog.example',
          blogUrlPublic: false,
          publicBindings: [
            { provider: 'github', username: 'QuietOcto', profileUrl: 'https://github.com/QuietOcto' },
          ],
        },
        works: [],
        articles: [],
        topics: [],
        footprints: [],
      },
    });
    const html = await (await app.request('/?tab=me')).text();
    expect(html).not.toContain('private-blog.example');
    expect(html).toContain('data-public-binding="github"');
    expect(html).toContain('https://github.com/QuietOcto');
  });
});
