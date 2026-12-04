import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { NAV_CSS } from '../src/styles/nav.js';
import { WORKBENCH_CSS } from '../src/styles/workbench.js';
import { TOPIC_PAGE_CSS } from '../src/styles/topic-page.js';
import { CONTENT_READING_CSS } from '../src/styles/content-reading.js';
import { SETTINGS_NAV_CSS } from '../src/styles/settings-nav.js';
import { SETTINGS_MOBILE_CSS } from '../src/styles/settings-mobile.js';
import { SETTINGS_NAV_MESSAGES } from '../src/locales/settings-nav.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/mobile-polish-wave-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

describe('Mobile Polish Wave — Commit 1 Surgical Fixes', () => {
  it('fixes Topic Editor mobile search specificity (32px, never 210px), deduplicates picker divider & guards post work-picker search', () => {
    const mobWorkbench = WORKBENCH_CSS.slice(WORKBENCH_CSS.indexOf('@media (max-width: 768px)'));
    expect(mobWorkbench).toContain('.pn-edit-input.pn-topic-search-input,\n    .pn-topic-search-input {\n      flex: none; width: 100%; max-width: 100%; height: var(--tp-ctrl-sm, 32px);');
    expect(mobWorkbench).toContain('.pn-topic-picker-head {\n      gap: 0.6rem; padding-bottom: 0; border-bottom: none;');
    expect(mobWorkbench).toContain('.pn-topic-work-grid {\n      grid-template-columns: 1fr; gap: 0; border-top: 1px solid var(--tp-border);');
    const mobContent = CONTENT_READING_CSS.slice(CONTENT_READING_CSS.lastIndexOf('@media (max-width: 768px)'));
    expect(mobContent).toContain('.tp-work-picker-search-wrap { flex: 1 1 100%; width: 100%; min-width: 0; }');
  });

  it('keeps Topic Editor desktop TierMaker links intact while using compact top-right smart-sticky Save bar and quiet bottom-right Delete footer', async () => {
    const mobWorkbench = WORKBENCH_CSS.slice(WORKBENCH_CSS.indexOf('@media (max-width: 768px)'));
    expect(mobWorkbench).toContain('.pn-edit-card-bar {\n      order: 1; flex-wrap: nowrap; align-items: center; justify-content: space-between;');
    expect(mobWorkbench).toContain('.pn-topic-card-bar .pn-topic-save-rank-btn {\n      display: none !important;');
    expect(mobWorkbench).toContain('.pn-topic-edit-footer {\n      order: 4;');

    const mobTopicCss = TOPIC_PAGE_CSS.slice(TOPIC_PAGE_CSS.indexOf('@media (max-width: 768px)'));
    expect(mobTopicCss).toContain('.pn-topic-edit-actions-bar { flex-wrap: nowrap; gap: 0.38rem; flex-shrink: 0; }');
    expect(mobTopicCss).toContain('.pn-topic-tiermaker-link { display: none !important; }');

    expect(WORKBENCH_CSS).toContain('.pn-topic-card-bar-actions .pn-topic-save-rank-btn {\n    order: 1;');
    expect(WORKBENCH_CSS).toContain('.pn-topic-card-bar-actions .pn-topic-save-only-btn {\n    order: 2;');

    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const topic = app.store.studyFor('lin').topics[0];
      expect(topic).toBeTruthy();
      const html = await (await app.request(`/@lin/topics/${topic.id}/edit`)).text();
      const win = new Window({ url: `http://localhost/@lin/topics/${topic.id}/edit` });
      try {
        win.document.write(html);
        expect(win.document.querySelector('.pn-edit-topbar')).toBeNull();
        const pillItems = Array.from(win.document.querySelectorAll('.header-space-tabs .np-tab-trigger')).map(el => el.textContent?.trim());
        expect(pillItems).toEqual(['库', '主题']);
        const actionsBar = win.document.querySelector('.pn-topic-picker-titles .pn-topic-edit-actions-bar');
        expect(actionsBar?.querySelector('.pn-topic-tiermaker-link')).not.toBeNull();
        expect(actionsBar?.querySelector('[data-copy-topic-url]')).not.toBeNull();
        expect(actionsBar?.querySelector(`a[href="/t/${topic.id}"]`)).not.toBeNull();
        const cardBar = win.document.querySelector('[data-topic-edit-bar]');
        expect(cardBar?.classList.contains('tp-mobile-smart-sticky')).toBe(true);
        expect(cardBar?.hasAttribute('data-mobile-smart-sticky')).toBe(true);
        const submitBtns = Array.from(win.document.querySelectorAll('[data-topic-edit-bar] button[name="afterSave"]'));
        expect(submitBtns.map(b => b.getAttribute('value'))).toEqual(['library', 'tiermaker']);
        expect(submitBtns[0].classList.contains('pn-topic-save-only-btn')).toBe(true);
        expect(submitBtns[0].textContent?.trim()).toBe('保存');
        expect(submitBtns[1].classList.contains('pn-topic-save-rank-btn')).toBe(true);
        const footer = win.document.querySelector('[data-topic-edit-footer]');
        expect(footer?.querySelector('[data-delete-topic-btn]')?.classList.contains('pn-delete-work-btn')).toBe(true);
        expect(win.document.querySelector('.pn-topic-studio-actions')).toBeNull();
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('overrides html[data-theme="light"] .site-header::before on mobile to eliminate hard-edged frosted blur slab', () => {
    const mobNav = NAV_CSS.slice(NAV_CSS.indexOf('@media (max-width: 768px)'));
    expect(mobNav).toContain('.site-header::before,\n    html[data-theme="light"] .site-header::before {');
    expect(mobNav).toContain('backdrop-filter: none; -webkit-backdrop-filter: none; box-shadow: none;');
    const desktopNav = NAV_CSS.slice(0, NAV_CSS.indexOf('@media (max-width: 768px)'));
    expect(desktopNav).toContain('html[data-theme="light"] .site-header::before {\n    backdrop-filter: blur(26px) saturate(190%);');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .site-header::before');
  });
});

describe('Mobile Polish Wave — Commit 2 Mobile /settings Scheme A Redesign', () => {
  it('keeps Desktop (> 860px) /settings 100% intact while scoping Scheme A overview, grouped inset cards & borderless toggles strictly to <= 860px', () => {
    expect(SETTINGS_NAV_CSS).toContain('grid-template-columns: 192px minmax(0, 1fr);');
    expect(SETTINGS_NAV_CSS).not.toContain('has-scroll-right');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-settings-mob-home,');
    // Default (desktop > 860px): mobile overview & subbar stay display: none
    const beforeMedia = SETTINGS_MOBILE_CSS.slice(0, SETTINGS_MOBILE_CSS.indexOf('@media (max-width: 860px)'));
    expect(beforeMedia).toContain('.tp-settings-mob-home,\n  .tp-settings-mob-subbar,');
    expect(beforeMedia).toContain('display: none;');
    // Inside <= 860px: grouped inset cards, single profile Save CTA, borderless toggles, hidden duplicate status badges, zero box-in-box
    const mobileBlock = SETTINGS_MOBILE_CSS.slice(SETTINGS_MOBILE_CSS.indexOf('@media (max-width: 860px)'));
    expect(mobileBlock).toContain('.tp-settings-shell #settings-profile .tp-settings-profile-footer');
    expect(mobileBlock).toContain('.tp-settings-shell .tp-oauth-consent-bar [data-oauth-visibility-status]');
    expect(mobileBlock).toContain('.tp-settings-shell .tp-consent-check [data-blog-public-status]');
    expect(mobileBlock).toContain('.tp-settings-shell .tp-key-empty-hint {\n      padding: 0.1rem 0;\n      border: none;');
    expect(mobileBlock).toContain('.tp-settings-shell .tp-mcp-details,');
  });

  it('renders localized Scheme A Overview with monochrome SVGs across all 5 locales and supports Personal Node mode', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      for (const hl of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko'] as const) {
        const html = await (await app.request(`/settings?hl=${hl}`)).text();
        const win = new Window({ url: `http://localhost/settings?hl=${hl}`, width: 360, height: 700 });
        try {
          win.document.write(html);
          const shell = win.document.querySelector('[data-settings-shell]');
          expect(shell?.getAttribute('data-mobile-view')).toBe('home');
          const accountCard = win.document.querySelector('[data-settings-mob-account]');
          expect(accountCard?.textContent).toContain('@lin');
          expect(accountCard?.querySelector('[data-settings-mob-status]')?.textContent?.trim()).toBe(
            SETTINGS_NAV_MESSAGES[hl]['settingsNav.unlockedShort'],
          );
          const rows = Array.from(win.document.querySelectorAll('[data-settings-mob-row]'));
          expect(rows).toHaveLength(4);
          for (const row of rows) {
            expect(row.querySelector('.tp-settings-mob-row-icon svg')).not.toBeNull();
            expect(row.querySelector('.tp-settings-mob-row-chevron svg')).not.toBeNull();
            expect(row.querySelector('.tp-settings-mob-row-sub')?.textContent?.trim().length).toBeGreaterThan(0);
            expect(row.textContent || '').not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
            expect(row.textContent || '').not.toContain('书房');
          }
        } finally {
          await win.happyDOM.close();
        }
      }

      // Locked eligibility badge shows N/3 progress for newbie (Tier A default)
      const newbieCookie = `tp_session_user=${await app.repo.createSession('newbie')}`;
      const newbieHtml = await (await app.request('/settings', { headers: { cookie: newbieCookie } })).text();
      const nw = new Window({ url: 'http://localhost/settings', width: 360, height: 700 });
      try {
        nw.document.write(newbieHtml);
        expect(nw.document.querySelector('[data-settings-mob-status]')?.textContent).toMatch(/\/3\)/);
      } finally {
        await nw.happyDOM.close();
      }
    } finally {
      cleanup();
    }

    // Personal Node mode renders Personal Node badge & tailored subtitles
    const dir = mkdtempSync('/tmp/opencode/mobile-settings-pn-');
    try {
      const pnApp = createWebApp({
        persistFilePath: join(dir, 'state.json'),
        defaultUserHandle: 'lin',
        allowLiveFetch: false,
        personalNode: {
          getOwnerHandle: async () => 'lin',
          isOwnerAuthenticated: async () => true,
          isOwnerMutationAllowed: async () => true,
          hasOwnerKey: () => true,
          isCloudLinked: async () => false,
        },
      });
      const pnHtml = await (await pnApp.request('/settings')).text();
      const pw = new Window({ url: 'http://localhost/settings', width: 360, height: 700 });
      try {
        pw.document.write(pnHtml);
        expect(pw.document.querySelector('[data-settings-mob-status]')?.textContent?.trim()).toBe('独立节点');
        const keysSub = pw.document.querySelector('[data-settings-mob-row="settings-keys"] .tp-settings-mob-row-sub');
        expect(keysSub?.textContent?.trim()).toBe('浏览器扩展、MCP');
      } finally {
        await pw.happyDOM.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('auto-opens #settings-keys on newly created API key, #settings-profile on ?saved=1/POST, #settings-account on #pwa-install, and handles popstate/hashchange', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      // 1. POST /settings/api-keys renders raw one-time key banner and auto-opens #settings-keys on mobile
      const keyRes = await app.request('/settings/api-keys', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ name: 'Mobile Key Test' }).toString(),
      });
      expect(keyRes.status).toBe(200);
      const keyHtml = await keyRes.text();
      const kw = new Window({ url: 'http://localhost/settings/api-keys#settings-account', width: 360, height: 700 });
      try {
        kw.document.write(keyHtml);
        const shell = kw.document.querySelector('[data-settings-shell]') as unknown as HTMLElement;
        expect(shell.getAttribute('data-mobile-view')).toBe('section');
        expect(shell.getAttribute('data-mobile-section')).toBe('settings-keys');
        expect(kw.document.querySelector('.tp-raw-key-banner')).not.toBeNull();
        expect(kw.document.querySelector('[data-settings-mob-title]')?.textContent?.trim()).toBe('扩展与密钥');
        expect(kw.location.hash).toBe('#settings-keys');
      } finally {
        await kw.happyDOM.close();
      }

      // 2. GET /settings?saved=1 opens #settings-profile with toast & visible single top Save button
      const savedHtml = await (await app.request('/settings?saved=1')).text();
      const sw = new Window({ url: 'http://localhost/settings?saved=1', width: 360, height: 700 });
      try {
        sw.document.write(savedHtml);
        const shell = sw.document.querySelector('[data-settings-shell]') as unknown as HTMLElement;
        expect(shell.getAttribute('data-mobile-view')).toBe('section');
        expect(shell.getAttribute('data-mobile-section')).toBe('settings-profile');
        expect((sw.document.querySelector('[data-settings-mob-save]') as unknown as HTMLButtonElement).hidden).toBe(false);
        expect(sw.document.querySelector('[data-settings-toast]')?.textContent?.trim()).toBeTruthy();
      } finally {
        await sw.happyDOM.close();
      }

      // 3. Direct #pwa-install opens #settings-account on mobile, and popstate/hashchange to empty hash returns to Overview
      const baseHtml = await (await app.request('/settings')).text();
      const dw = new Window({ url: 'http://localhost/settings#pwa-install', width: 360, height: 700 });
      try {
        dw.document.write(baseHtml);
        const shell = dw.document.querySelector('[data-settings-shell]') as unknown as HTMLElement;
        expect(shell.getAttribute('data-mobile-view')).toBe('section');
        expect(shell.getAttribute('data-mobile-section')).toBe('settings-account');
        expect(dw.document.querySelector('[data-settings-mob-title]')?.textContent?.trim()).toBe('应用与账号');

        // Simulate browser Back to empty hash via popstate
        dw.history.replaceState(null, '', '/settings');
        dw.dispatchEvent(new dw.Event('popstate'));
        expect(shell.getAttribute('data-mobile-view')).toBe('home');
        expect(shell.hasAttribute('data-mobile-section')).toBe(false);

        // Simulate hashchange directly to #settings-protocol
        dw.location.hash = '#settings-protocol';
        dw.dispatchEvent(new dw.Event('hashchange'));
        expect(shell.getAttribute('data-mobile-view')).toBe('section');
        expect(shell.getAttribute('data-mobile-section')).toBe('settings-protocol');
        expect(dw.document.querySelector('[data-settings-mob-title]')?.textContent?.trim()).toBe('数据与协议');
      } finally {
        await dw.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });
});
