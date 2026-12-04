import { afterEach, describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement, type HTMLInputElement as HappyInput } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, formatWorkTitleRef, GLOBAL_STUDY_CSS, stripOuterBookQuotes, wrapWorkTitleHtml, type CreateWebAppOptions } from '../src/index.js';

function createIsolatedApp(opts: Partial<CreateWebAppOptions> = {}) {
  const dir = mkdtempSync('/tmp/opencode/wave26-web-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: 'lin',
    enableDemoAuth: false,
    allowLiveFetch: false,
    ...opts,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('Wave 26 — Official 4-Color Google G SVG, OAuth Avatar Quick-Pick, Revoked Invite Hiding & Work Review Card Alignment', () => {
  it('renders official 4-color Google G inline SVG across /login and /settings (connected row, connect button & avatar picker)', async () => {
    vi.stubEnv('LINUXDO_CLIENT_ID', 'ld-id');
    vi.stubEnv('LINUXDO_CLIENT_SECRET', 'ld-sec');
    vi.stubEnv('GITHUB_CLIENT_ID', 'gh-id');
    vi.stubEnv('GITHUB_CLIENT_SECRET', 'gh-sec');
    vi.stubEnv('GOOGLE_CLIENT_ID', 'gg-id');
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'gg-sec');

    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      // 1. /login displays official 4-color Google G SVG
      const loginHtml = await (await app.request('/login', { headers: { cookie: 'tp_session_user=guest' } })).text();
      const loginDom = parseDoc(loginHtml, 'http://localhost/login');
      try {
        const gSvg = loginDom.doc.querySelector('[data-oauth-provider="google"] svg[data-google-logo="4color"]');
        expect(gSvg).not.toBeNull();
        expect(gSvg?.getAttribute('viewBox')).toBe('0 0 24 24');
        const svgHtml = gSvg?.outerHTML || '';
        expect(svgHtml).toContain('#4285F4');
        expect(svgHtml).toContain('#34A853');
        expect(svgHtml).toContain('#FBBC05');
        expect(svgHtml).toContain('#EA4335');
      } finally {
        await loginDom.close();
      }

      // 2. /settings connect button renders 4-color Google G when unlinked
      const unlinkedHtml = await (await app.request('/settings')).text();
      expect(unlinkedHtml).toContain('data-google-logo="4color"');

      // 3. /settings connected row & avatar quick-pick both render 4-color Google G when linked with avatarUrl
      app.store.profileFor('lin').oauthAccounts = [
        {
          id: 'oa-google',
          provider: 'google',
          providerAccountId: 'g-1001',
          username: 'lin_google',
          avatarUrl: 'https://lh3.googleusercontent.com/a/lin-pic=s96-c',
        },
        {
          id: 'oa-gh',
          provider: 'github',
          providerAccountId: '1234567',
          username: 'lin_gh',
          // Omit avatarUrl to verify deterministic GitHub fallback in memory repo too
        },
      ];
      const linkedHtml = await (await app.request('/settings')).text();
      const linkedDom = parseDoc(linkedHtml, 'http://localhost/settings');
      try {
        expect(
          linkedDom.doc.querySelector('.tp-oauth-account-row[data-oauth-provider="google"] svg[data-google-logo="4color"]'),
        ).not.toBeNull();
        expect(
          linkedDom.doc.querySelector('[data-avatar-pick-provider="google"] svg[data-google-logo="4color"]'),
        ).not.toBeNull();
        expect(
          linkedDom.doc.querySelector('[data-avatar-pick-url="https://avatars.githubusercontent.com/u/1234567?v=4"]'),
        ).not.toBeNull();
      } finally {
        await linkedDom.close();
      }
    } finally {
      cleanup();
    }
  });

  it('supports OAuth avatar quick-pick chips, live circular preview update, default monogram reset, and 5-locale labels without auto-saving', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      // No OAuth avatars & no custom avatar -> picker row omitted
      delete app.store.studyFor('lin').avatarUrl;
      app.store.profileFor('lin').oauthAccounts = [];
      const emptyHtml = await (await app.request('/settings')).text();
      expect(emptyHtml).not.toContain('data-settings-avatar-picker');

      // Add Linux.DO (cdn.ldstatic.com) + GitHub (fallback) + Google OAuth avatars
      const ldUrl = 'https://cdn.ldstatic.com/user_avatar/linux.do/lin/288/10_2.png';
      const ghUrl = 'https://avatars.githubusercontent.com/u/7654321?v=4';
      const ggUrl = 'https://lh3.googleusercontent.com/a/lin-gg=s96-c';
      app.store.profileFor('lin').oauthAccounts = [
        { id: '1', provider: 'linuxdo', providerAccountId: '11', username: 'lin_ld', avatarUrl: ldUrl },
        { id: '2', provider: 'github', providerAccountId: '7654321', username: 'lin_gh' },
        { id: '3', provider: 'google', providerAccountId: '33', username: 'lin_gg', avatarUrl: ggUrl },
      ];

      // Check all 5 locales render clean plain factual labels
      const expectedResetByLocale: Array<[string, string]> = [
        ['zh-CN', '默认文字头像'],
        ['zh-TW', '預設文字頭像'],
        ['en', 'Default monogram'],
        ['ja', 'デフォルト文字アイコン'],
        ['ko', '기본 문자 아바타'],
      ];
      for (const [hl, label] of expectedResetByLocale) {
        const html = await (await app.request(`/settings?hl=${hl}`)).text();
        expect(html).toContain(label);
      }

      const settingsHtml = await (await app.request('/settings')).text();
      const { doc, close } = parseDoc(settingsHtml, 'http://localhost/settings');
      try {
        const form = doc.querySelector('[data-settings-profile-form]') as unknown as HappyElement;
        const input = doc.querySelector('[data-settings-avatar-input]') as unknown as HappyInput;
        const resetBtn = doc.querySelector('[data-avatar-pick-reset]') as unknown as HappyElement;
        const ldBtn = doc.querySelector(`[data-avatar-pick-url="${ldUrl}"]`) as unknown as HappyElement;
        const ghBtn = doc.querySelector(`[data-avatar-pick-url="${ghUrl}"]`) as unknown as HappyElement;
        const ggBtn = doc.querySelector(`[data-avatar-pick-url="${ggUrl}"]`) as unknown as HappyElement;
        const previews = Array.from(doc.querySelectorAll('[data-settings-avatar-preview]')) as unknown as HappyElement[];

        expect(ldBtn.querySelector('img')?.getAttribute('referrerpolicy')).toBe('no-referrer');
        expect(previews.length).toBeGreaterThanOrEqual(2);
        expect(input.value).toBe('');
        expect(resetBtn.getAttribute('aria-pressed')).toBe('true');
        expect(ghBtn.getAttribute('aria-pressed')).toBe('false');

        // Clicking GitHub chip updates input, aria-pressed, dirty state, and ALL live previews without saving to store!
        ghBtn.click();
        expect(input.value).toBe(ghUrl);
        expect(ghBtn.getAttribute('aria-pressed')).toBe('true');
        expect(resetBtn.getAttribute('aria-pressed')).toBe('false');
        expect(form.getAttribute('data-form-dirty')).toBe('true');
        for (const p of previews) {
          const img = p.querySelector('img.tp-avatar-img');
          expect(img?.getAttribute('src')).toBe(ghUrl);
          expect(p.querySelector('.author-avatar')?.classList.contains('has-avatar-img')).toBe(true);
        }
        expect(app.store.studyFor('lin').avatarUrl).toBeUndefined();

        // Clicking Google chip switches live preview
        ggBtn.click();
        expect(input.value).toBe(ggUrl);
        expect(ggBtn.getAttribute('aria-pressed')).toBe('true');
        expect(ghBtn.getAttribute('aria-pressed')).toBe('false');
        expect(previews[0].querySelector('img.tp-avatar-img')?.getAttribute('src')).toBe(ggUrl);

        // Clicking Default monogram resets input and restores monogram preview
        resetBtn.click();
        expect(input.value).toBe('');
        expect(resetBtn.getAttribute('aria-pressed')).toBe('true');
        expect(ggBtn.getAttribute('aria-pressed')).toBe('false');
        for (const p of previews) {
          expect(p.querySelector('img.tp-avatar-img')).toBeNull();
          expect(p.querySelector('.author-avatar')?.classList.contains('has-avatar-img')).toBe(false);
          expect(p.querySelector('.author-avatar')?.getAttribute('data-avatar-hue')).toBeTruthy();
        }
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('omits pre-revoked invite codes from /settings SSR while preserving non-revoked invites', async () => {
    vi.stubEnv('TOUCHED_ADMIN_HANDLES', 'lin');
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const a = await app.repo.createAdminInvite!('lin', { maxUses: 2, expiresInDays: 7, note: 'keep-me' });
      const b = await app.repo.createAdminInvite!('lin', { maxUses: 2, expiresInDays: 7, note: 'hide-me' });
      expect(a.ok && b.ok).toBe(true);
      if (b.ok) {
        await app.repo.revokeAdminInvite!('lin', b.invite.id);
      }
      const html = await (await app.request('/settings')).text();
      if (a.ok && b.ok) {
        expect(html).toContain(a.invite.code);
        expect(html).not.toContain(b.invite.code);
        expect(html).not.toContain('hide-me');
      }
    } finally {
      cleanup();
    }
  });

  it('places .rating beside follow button inside .tp-card-meta-actions on /works/:id review cards for dead-level vertical centering', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const workId = Object.keys(app.store.state.works)[0];
      const html = await (await app.request(`/works/${encodeURIComponent(workId)}`)).text();
      const { doc, close } = parseDoc(html, `http://localhost/works/${workId}`);
      try {
        const cards = Array.from(doc.querySelectorAll('[data-impressions-list] article[data-feed-kind="review"]'));
        expect(cards.length).toBeGreaterThan(0);
        for (const card of cards) {
          const metaRow = card.querySelector('.card-meta-row');
          expect(metaRow?.classList.contains('has-reviewer-action')).toBe(true);
          expect(metaRow?.querySelector('.tp-card-meta-main .rating')).toBeNull();
          const actions = metaRow?.querySelector('.tp-card-meta-actions');
          expect(actions).not.toBeNull();
          expect(actions?.querySelector('.rating')).not.toBeNull();
        }
      } finally {
        await close();
      }
      expect(GLOBAL_STUDY_CSS).toMatch(/\.tp-card-meta-actions\s*\{[^}]*display:\s*inline-flex;[^}]*align-items:\s*center;/);
    } finally {
      cleanup();
    }
  });

  it('prevents double book quotes on already-quoted work titles and centers collapsed .feed-media-layout against poster', async () => {
    expect(formatWorkTitleRef('《都市：天际线2》', 'zh-CN')).toBe('《都市：天际线2》');
    expect(formatWorkTitleRef('都市：天际线2', 'zh-CN')).toBe('《都市：天际线2》');
    expect(formatWorkTitleRef('『千と千尋』', 'ja')).toBe('『千と千尋』');
    expect(formatWorkTitleRef('〈기생충〉', 'ko')).toBe('〈기생충〉');
    expect(wrapWorkTitleHtml('《都市：天际线2》', '', 'zh-CN')).toBe('《都市：天际线2》');
    expect(wrapWorkTitleHtml('『千と千尋』', '', 'ja')).toBe('『千と千尋』');
    expect(wrapWorkTitleHtml('都市：天际线2', '', 'zh-CN')).toBe('《都市：天际线2》');
    expect(stripOuterBookQuotes('《都市：天际线2》')).toBe('都市：天际线2');
    expect(stripOuterBookQuotes('『千と千尋』')).toBe('千と千尋');
    expect(stripOuterBookQuotes('《A》与《B》')).toBe('《A》与《B》');
    expect(GLOBAL_STUDY_CSS).toMatch(/\.feed-media-layout\s*\{[^}]*align-items:\s*center;/);
    expect(GLOBAL_STUDY_CSS).not.toMatch(/\.feed-media-layout\s*\{[^}]*align-items:\s*start;/);

    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      // Saving a manual new work with accidental outer 《...》 stores clean title without book quotes
      const createdRes = await app.request('/works/create', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ title: '《都市：天际线2》', mediaType: 'game', rating: 4, note: '好玩，爱玩' }),
      });
      expect(createdRes.status).toBe(200);
      const createdJson = (await createdRes.json()) as { work?: { id: string; primaryTitle: string } };
      const createdId = createdJson.work?.id ?? '';
      expect(createdId).toBeTruthy();
      expect(app.store.state.works[createdId].primaryTitle).toBe('都市：天际线2');

      // Saving personal customTitle with accidental outer 『...』 strips outer quotes cleanly
      const editRes = await app.request(`/@lin/works/${encodeURIComponent(createdId)}/edit`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ activeTab: 'media', customTitle: '『城市天际线2』' }),
      });
      expect(editRes.status).toBe(200);
      const editedState = app.store.studyFor('lin').states.find(s => s.workId === createdId);
      expect(editedState?.customTitle).toBe('城市天际线2');

      // Existing legacy DB work still storing 《都市：天际线2》 renders single 《都市：天际线2》, never 《《...》》
      const workId = Object.keys(app.store.state.works)[0];
      app.store.state.works[workId].primaryTitle = '《都市：天际线2》';
      app.store.state.works[workId].titlesI18n = { 'zh-CN': ['《都市：天际线2》'] };
      const st = app.store.studyFor('lin').states.find(s => s.workId === workId);
      if (st) {
        st.workTitle = '《都市：天际线2》';
        st.summaryNote = '好玩，爱玩';
        st.rating = 4;
        st.systemList = '4';
      }
      const discoverHtml = await (await app.request('/?tab=recommended')).text();
      expect(discoverHtml).toContain('《都市：天际线2》');
      expect(discoverHtml).not.toContain('《《都市：天际线2》》');
    } finally {
      cleanup();
    }
  });
});
