import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLButtonElement as HappyButton, type HTMLInputElement as HappyInput } from 'happy-dom';
import { createWebApp } from '../src/index.js';
import { renderSettingsProfileEvents } from '../src/client/settings-profile.js';
import { GLOBAL_STUDY_CSS } from '../src/styles/index.js';

describe('/settings SSR & Interactive UI — OAuth Unbinding & 7-Day Handle Change', () => {
  it('renders disabled unbind button + sole-auth hint when user has only 1 OAuth method and no password credential', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const profile = app.store.profileFor('lin');
    profile.hasPasswordCredential = false;
    profile.oauthAccounts = [
      {
        id: 'oa-sole-1',
        provider: 'linuxdo',
        providerAccountId: 'ld-sole',
        isPublic: false,
        username: 'sole_ld',
        trustLevel: 2,
        active: true,
        silenced: false,
        highWeight: true,
      },
    ];
    app.store.save();

    const html = await (await app.request('/settings')).text();
    const win = new Window({ url: 'https://touched.page/settings' });
    try {
      win.document.body.innerHTML = html;
      const disabledBtn = win.document.querySelector('[data-oauth-unbind-disabled="1"]') as HappyButton | null;
      expect(disabledBtn).not.toBeNull();
      expect(disabledBtn?.disabled).toBe(true);
      expect(disabledBtn?.getAttribute('aria-disabled')).toBe('true');
      expect(disabledBtn?.getAttribute('title')).toContain('唯一的登录方式');
      expect(win.document.querySelector('[data-oauth-sole-hint]')?.textContent).toContain('唯一的登录方式');
      expect(win.document.querySelector('[data-oauth-unbind-trigger]')).toBeNull();

      // Handle row is present inside Basic Info and strictly OUTSIDE submitted form inputs
      const handleRow = win.document.querySelector('[data-settings-handle-field]');
      expect(handleRow).not.toBeNull();
      expect(handleRow?.querySelector('[data-current-handle="lin"]')?.textContent).toBe('@lin');
      expect(win.document.querySelector('#tp-settings-profile-form input[name="handle"]')).toBeNull();
      expect(win.document.querySelector('[data-handle-change-trigger]')).not.toBeNull();
    } finally {
      await win.happyDOM.close();
    }
  });

  it('renders enabled unbind buttons with accurate eligibility-drop flags and runs 2-step confirmation modals via AJAX', async () => {
    const app = createWebApp({ defaultUserHandle: 'newbie', allowLiveFetch: false });
    const profile = app.store.profileFor('newbie');
    profile.checkinDays = ['2026-11-01', '2026-11-02'];
    profile.checkinDaysCount = 2;
    profile.hasHighWeightOAuth = true;
    profile.canPublishPublicly = true;
    profile.hasPasswordCredential = false;
    profile.oauthAccounts = [
      {
        id: 'oa-ld',
        provider: 'linuxdo',
        providerAccountId: 'ld-1',
        isPublic: true,
        username: 'neo_ld',
        trustLevel: 3,
        active: true,
        silenced: false,
        highWeight: true,
      },
      {
        id: 'oa-gh',
        provider: 'github',
        providerAccountId: 'gh-1',
        isPublic: false,
        username: 'neo_gh',
        providerCreatedAt: new Date(Date.now() - 10 * 86400000).toISOString(),
        highWeight: false,
      },
    ];
    app.store.save();

    const html = await (await app.request('/settings')).text();
    const win = new Window({ url: 'https://touched.page/settings' });
    try {
      const doc = win.document;
      doc.body.innerHTML = html;

      const ldBtn = doc.querySelector('[data-oauth-unbind-trigger][data-provider="linuxdo"]') as HappyButton | null;
      const ghBtn = doc.querySelector('[data-oauth-unbind-trigger][data-provider="github"]') as HappyButton | null;
      expect(ldBtn).not.toBeNull();
      expect(ghBtn).not.toBeNull();
      // Unbinding Linux.DO TL3 drops eligibility (GitHub is <1yr and checkinDays=2 < 30)
      expect(ldBtn?.getAttribute('data-will-drop-eligibility')).toBe('1');
      // Unbinding GitHub keeps Linux.DO TL3 so eligibility is preserved
      expect(ghBtn?.getAttribute('data-will-drop-eligibility')).toBe('0');

      const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
        const res = await app.request(url, init);
        return res;
      });
      const showToastMock = vi.fn();
      (win as any).fetch = fetchMock;
      const reloadSpy = vi.fn();
      Object.defineProperty(win.location, 'reload', { value: reloadSpy, configurable: true });

      new Function('window', 'document', 'fetch', 'showToast', renderSettingsProfileEvents())(
        win,
        doc,
        fetchMock,
        showToastMock,
      );

      // Step 1: Click unbind on Linux.DO -> opens modal with eligibility warning visible
      ldBtn!.click();
      const unbindDlg = doc.querySelector('[data-oauth-unbind-dialog]')!;
      expect(unbindDlg.hasAttribute('open')).toBe(true);
      expect(unbindDlg.querySelector('[data-unbind-target-label]')?.textContent).toBe('Linux.DO @neo_ld');
      expect((unbindDlg.querySelector('[data-unbind-eligibility-warn]') as HTMLElement).hidden).toBe(false);

      // Step 2: Confirm unbind -> calls POST /api/me/oauth/linuxdo/unbind, shows toast, triggers reload
      (unbindDlg.querySelector('[data-unbind-confirm-btn]') as HappyButton).click();
      await vi.waitFor(() => expect(reloadSpy).toHaveBeenCalledTimes(1));
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/me/oauth/linuxdo/unbind',
        expect.objectContaining({ method: 'POST' }),
      );
      expect(showToastMock).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining('Linux.DO') }));
      expect(app.store.profileFor('newbie').oauthAccounts).toHaveLength(1);
      expect(app.store.profileFor('newbie').canPublishPublicly).toBe(false);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('handles handle-change modal validation errors, success flow, and 7-day cooldown SSR state', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const html = await (await app.request('/settings')).text();
    const win = new Window({ url: 'https://touched.page/settings' });
    try {
      const doc = win.document;
      doc.body.innerHTML = html;

      const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => app.request(url, init));
      const showToastMock = vi.fn();
      (win as any).fetch = fetchMock;
      const reloadSpy = vi.fn();
      Object.defineProperty(win.location, 'reload', { value: reloadSpy, configurable: true });

      new Function('window', 'document', 'fetch', 'showToast', renderSettingsProfileEvents())(
        win,
        doc,
        fetchMock,
        showToastMock,
      );

      const trigger = doc.querySelector('[data-handle-change-trigger]') as HappyButton;
      expect(trigger).not.toBeNull();
      trigger.click();

      const dlg = doc.querySelector('[data-handle-change-dialog]')!;
      expect(dlg.hasAttribute('open')).toBe(true);
      const input = dlg.querySelector('[data-handle-change-input]') as HappyInput;
      expect(input.value).toBe('lin');
      const form = dlg.querySelector('[data-handle-change-form]')!;

      // Submitting unchanged handle -> shows inline error, does NOT close or reload
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      const errEl = dlg.querySelector('[data-handle-change-error]') as HTMLElement;
      await vi.waitFor(() => expect(errEl.hidden).toBe(false));
      expect(errEl.textContent).toContain('相同');
      expect(reloadSpy).not.toHaveBeenCalled();

      // Submitting reserved handle -> inline reserved error
      input.value = 'admin';
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      await vi.waitFor(() => expect(errEl.textContent).toContain('保留字'));

      // Submitting valid new handle -> succeeds, shows Toast, updates hash & reloads!
      input.value = 'lin_renamed_26';
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      await vi.waitFor(() => expect(reloadSpy).toHaveBeenCalledTimes(1));
      expect(showToastMock).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining('@lin_renamed_26') }));

      // Re-render /settings as the renamed handle -> shows 7-day cooldown disabled state!
      const appAfter = createWebApp({ defaultUserHandle: 'lin_renamed_26', allowLiveFetch: false });
      appAfter.store.state.studiesByHandle['lin_renamed_26'] = app.store.state.studiesByHandle['lin_renamed_26'];
      appAfter.store.state.profilesByHandle['lin_renamed_26'] = app.store.state.profilesByHandle['lin_renamed_26'];
      const cooldownHtml = await (await appAfter.request('/settings')).text();
      expect(cooldownHtml).toContain('data-handle-cooldown-disabled="1"');
      expect(cooldownHtml).toContain('data-handle-cooldown-note');
      expect(cooldownHtml).toContain('7 天后可修改');
    } finally {
      await win.happyDOM.close();
    }
  });

  it('supports all 5 locales without emojis or forbidden terminology and includes light/mobile modal styles', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko']) {
      const res = await app.request(`/settings?lang=${locale}`);
      expect(res.status).toBe(200);
      const html = await res.text();
      expect(html).toContain('id="tp-oauth-unbind-dialog"');
      expect(html).toContain('id="tp-handle-change-dialog"');
      expect(html).toContain('data-settings-handle-field');
      expect(html).not.toContain('书房');
    }
    expect(GLOBAL_STUDY_CSS).toContain('.tp-btn-solid.tp-btn-danger-solid');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-account-modal');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-settings-shell .tp-handle-current-value');
  });
});
