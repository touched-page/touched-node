import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement, type HTMLInputElement as HappyInput } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS, type CreateWebAppOptions } from '../src/index.js';
import { classifySoftNavRoute } from '../src/client/soft-nav-routes.js';
import { INVITES_MESSAGES } from '../src/locales/invites.js';

function createIsolatedApp(opts: Partial<CreateWebAppOptions> = {}) {
  const dir = mkdtempSync('/tmp/opencode/wave7-poster-invites-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: 'lin',
    enableDemoAuth: true,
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

describe('Wave 7 — Poster Studio Unified Pure-Text Pill & Smart-Sticky Action Bar', () => {
  it('renders pure-text [ 库  海报 ] pill across all 5 locales, retires legacy ← header, and exposes smart-sticky 32px action bar + custom selects', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const locales: Array<[string, [string, string]]> = [
        ['zh-CN', ['库', '海报']],
        ['zh-TW', ['庫', '海報']],
        ['en', ['Library', 'Poster']],
        ['ja', ['ライブラリ', 'ポスター']],
        ['ko', ['라이브러리', '포스터']],
      ];
      for (const [hl, expected] of locales) {
        const res = await app.request(`/@lin/poster?hl=${hl}`, { headers: { accept: 'text/html' } });
        expect(res.status).toBe(200);
        const html = await res.text();
        const { doc, close } = parseDoc(html, `http://localhost/@lin/poster?hl=${hl}`);
        try {
          const nav = doc.querySelector('.header-space-tabs');
          expect(nav).not.toBeNull();
          expect(nav?.querySelectorAll('svg')).toHaveLength(0);
          expect((nav?.textContent || '').trim()).not.toMatch(/[←‹<>|]/);

          const items = Array.from(doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
          expect(items.map(el => el.textContent?.trim())).toEqual(expected);
          expect(items[0].getAttribute('href')).toBe('/@lin?tab=library');
          expect(items[0].getAttribute('data-pill-return-link')).toBe('poster');
          expect(items[1].classList.contains('is-active')).toBe(true);
          expect(items[1].getAttribute('aria-current')).toBe('page');

          // Return target is Soft-Nav eligible for FLIP morph back to [ 我 随笔 库 ]
          expect(classifySoftNavRoute(items[0].getAttribute('href')!, 'http://localhost')).toBe('space-library');

          // Legacy left back/title row is completely removed
          expect(doc.querySelector('.tp-poster-topbar-left')).toBeNull();
          expect(doc.querySelector('.tp-poster-studio > h1.sr-only')).not.toBeNull();

          // Smart-sticky action bar holds only compact right-aligned actions
          const bar = doc.querySelector('header.tp-poster-action-bar.tp-mobile-smart-sticky[data-mobile-smart-sticky]');
          expect(bar).not.toBeNull();
          expect(bar?.querySelector('[data-download-share-png]')).not.toBeNull();
          expect(bar?.querySelector('[data-copy-discourse-md="poster"]')).not.toBeNull();

          // Both selects opt into progressive glass custom-select enhancement
          expect(doc.querySelector('[data-poster-scope]')?.hasAttribute('data-tp-select')).toBe(true);
          expect(doc.querySelector('[data-poster-cat]')?.hasAttribute('data-tp-select')).toBe(true);
        } finally {
          await close();
        }
      }

      // Verify custom-select DOM enhancement produces 2 glassmorphic .tp-custom-select controls on Poster Studio
      const zhHtml = await (await app.request('/@lin/poster?hl=zh-CN', { headers: { accept: 'text/html' } })).text();
      const enhWin = new Window({ url: 'http://localhost/@lin/poster?hl=zh-CN' });
      const origHappyDom = enhWin.happyDOM;
      try {
        Object.defineProperty(enhWin, 'happyDOM', { value: undefined, configurable: true });
        enhWin.document.write(zhHtml);
        expect(enhWin.document.querySelectorAll('.tp-poster-field .tp-custom-select')).toHaveLength(2);
        expect(enhWin.document.querySelector('[data-poster-scope]')?.classList.contains('sr-only')).toBe(true);
        expect(enhWin.document.querySelector('[data-poster-cat]')?.classList.contains('sr-only')).toBe(true);
      } finally {
        Object.defineProperty(enhWin, 'happyDOM', { value: origHappyDom, configurable: true });
        await origHappyDom.close();
      }

      // Smart-sticky safe-area CSS is emitted (top sits flush below status-bar shield with zero double inset)
      expect(GLOBAL_STUDY_CSS).toContain('.tp-poster-action-bar.tp-mobile-smart-sticky');
      expect(GLOBAL_STUDY_CSS).toContain('top: var(--tp-safe-top, env(safe-area-inset-top, 0px));');
      expect(GLOBAL_STUDY_CSS).toContain('padding-top: 0.55rem !important;');
    } finally {
      cleanup();
    }
  });

  it('points Poster Studio return pill to /?tab=library in Personal Node mode', async () => {
    const { app, cleanup } = createIsolatedApp({
      defaultUserHandle: 'lin',
      personalNode: {
        getOwnerHandle: async () => 'lin',
        isOwnerAuthenticated: async () => true,
        isOwnerMutationAllowed: async () => true,
        hasOwnerKey: () => false,
        isCloudLinked: async () => false,
      },
    });
    try {
      const html = await (await app.request('/@lin/poster', { headers: { accept: 'text/html' } })).text();
      const { doc, close } = parseDoc(html, 'http://localhost/@lin/poster');
      try {
        const ret = doc.querySelector('.header-space-tabs [data-pill-return-link="poster"]');
        expect(ret?.getAttribute('href')).toBe('/?tab=library');
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });
});

describe('Wave 7 — Anonymous Invite Codes Settings UI, Login Banner & 5-Locale Hygiene', () => {
  it('keeps 5-locale invite copy free of emojis and 书房, and renders interactive Redeem + Admin Invite flows cleanly', async () => {
    const emojiRe = /\p{Extended_Pictographic}/u;
    for (const [loc, dict] of Object.entries(INVITES_MESSAGES)) {
      for (const [key, val] of Object.entries(dict)) {
        expect(val, `${loc}.${key} emoji`).not.toMatch(emojiRe);
        expect(val, `${loc}.${key} forbidden term`).not.toContain('书房');
        expect(val, `${loc}.${key} forbidden term TW`).not.toContain('書房');
      }
    }

    vi.stubEnv('TOUCHED_ADMIN_HANDLES', 'lin');
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      // Admin sees Admin Invite Generator (zero raw <select> inside), not Redeem box (lin is unlocked)
      const adminHtml = await (await app.request('/settings')).text();
      const adminDom = parseDoc(adminHtml, 'http://localhost/settings');
      try {
        const adminSec = adminDom.doc.querySelector('[data-settings-admin-invites-section]');
        expect(adminSec).not.toBeNull();
        expect(adminSec?.querySelectorAll('select')).toHaveLength(0);
        expect(adminDom.doc.querySelector('[data-settings-invite-redeem-section]')).toBeNull();

        // Simulate creating & revoking an invite via AJAX
        adminDom.win.fetch = (async (url: string, init?: RequestInit) =>
          app.request(url, {
            method: init?.method || 'GET',
            headers: init?.headers as Record<string, string>,
            body: init?.body as string | undefined,
          })) as unknown as typeof adminDom.win.fetch;

        (adminDom.doc.querySelector('[data-admin-invite-uses="5"]') as unknown as HappyElement).click();
        (adminDom.doc.querySelector('[data-admin-invite-expiry="30"]') as unknown as HappyElement).click();
        const noteInput = adminDom.doc.querySelector('[data-admin-invite-note-input]') as unknown as HappyInput;
        noteInput.value = '给朋友试玩';
        const form = adminDom.doc.querySelector('[data-admin-invite-form]') as unknown as HappyElement;
        form.dispatchEvent(new adminDom.win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 30));

        const rows = adminDom.doc.querySelectorAll('[data-admin-invite-row]');
        expect(rows).toHaveLength(1);
        const createdCode = rows[0].querySelector('.tp-invite-code-tag')?.textContent?.trim() || '';
        expect(createdCode).toMatch(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/);
        expect(rows[0].textContent).toContain('已用 0/5');
        expect(rows[0].textContent).toContain('给朋友试玩');

        // Signed-in user visiting /login?invite=CODE redirects 302 to /settings?invite=CODE#settings-account
        const signedInInviteRes = await app.request(`/login?invite=${createdCode}`);
        expect(signedInInviteRes.status).toBe(302);
        expect(signedInInviteRes.headers.get('location')).toBe(`/settings?invite=${encodeURIComponent(createdCode)}#settings-account`);

        // Guest visiting /login?invite=CODE displays banner, defaults to signup tab, and carries hidden input + OAuth query
        const loginRes = await app.request(`/login?invite=${createdCode}`, { headers: { cookie: 'tp_session_user=guest' } });
        expect(loginRes.status).toBe(200);
        expect(loginRes.headers.get('set-cookie')).toContain(`tp_invite_code=${createdCode}`);
        const loginHtml = await loginRes.text();
        const loginDom = parseDoc(loginHtml, `http://localhost/login?invite=${createdCode}`);
        try {
          expect(loginDom.doc.querySelector('[data-login-invite-banner]')).not.toBeNull();
          expect(loginDom.doc.querySelector('[data-auth-tab="signup"]')?.classList.contains('is-active')).toBe(true);
          const hiddenInvites = Array.from(loginDom.doc.querySelectorAll('input[name="invite"]')) as unknown as HappyInput[];
          expect(hiddenInvites.length).toBeGreaterThanOrEqual(2);
          expect(hiddenInvites.every(i => i.value === createdCode)).toBe(true);
        } finally {
          await loginDom.close();
        }

        // Revoke from UI removes row cleanly from DOM and reveals empty-state hint (while DB retains revoked_at)
        const revokeBtn = rows[0].querySelector('[data-admin-invite-revoke]') as unknown as HappyElement;
        revokeBtn.click();
        await new Promise(r => setTimeout(r, 30));
        expect(adminDom.doc.querySelectorAll('[data-admin-invite-row]')).toHaveLength(0);
        expect((adminDom.doc.querySelector('[data-admin-invite-empty]') as unknown as { hidden?: boolean })?.hidden).toBe(false);
        const reloadedHtml = await (await app.request('/settings')).text();
        expect(reloadedHtml).not.toContain(createdCode);
      } finally {
        await adminDom.close();
      }
    } finally {
      cleanup();
    }
  });

  it('shows inline Invite Redeem box to locked non-admin user and unlocks live via AJAX', async () => {
    vi.stubEnv('TOUCHED_ADMIN_HANDLES', 'lin');
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'newbie' });
    try {
      const created = await app.repo.createAdminInvite!('lin', { maxUses: 1, expiresInDays: 7, note: 'vip' });
      expect(created.ok).toBe(true);
      const code = created.ok ? created.invite.code : '';

      const html = await (await app.request('/settings')).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/settings');
      try {
        expect(doc.querySelector('[data-settings-admin-invites-section]')).toBeNull();
        expect(doc.querySelector('[data-settings-invite-redeem-section]')).not.toBeNull();
        expect(doc.querySelector('[data-settings-publish-status]')?.classList.contains('is-ok')).toBe(false);

        win.fetch = (async (url: string, init?: RequestInit) =>
          app.request(url, {
            method: init?.method || 'GET',
            headers: init?.headers as Record<string, string>,
            body: init?.body as string | undefined,
          })) as unknown as typeof win.fetch;

        const input = doc.querySelector('[data-invite-redeem-input]') as unknown as HappyInput;
        input.value = code.toLowerCase();
        const form = doc.querySelector('[data-invite-redeem-form]') as unknown as HappyElement;
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 30));

        expect(doc.querySelector('[data-invite-unlocked-badge]')).not.toBeNull();
        expect(doc.querySelector('[data-settings-publish-status]')?.classList.contains('is-ok')).toBe(true);
        expect(doc.querySelector('[data-settings-mob-status]')?.classList.contains('is-ok')).toBe(true);
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });
});
