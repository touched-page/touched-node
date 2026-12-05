import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp } from '../src/index.js';
import { renderStaticClientScript } from '../src/client/index.js';
import { APP_CLIENT_MESSAGES } from '../src/locales/app-client.js';
import { classifyAppKeyboardShortcut, isEditableShortcutTarget } from '../src/client/app-shortcuts.js';
import { formatAppVersionDisplay, isTrustedAppReleaseUrl } from '../src/client/app-update-check.js';

function bootWebScript(win: Window, html: string) {
  win.document.write(html);
  win.document.close();
  const scriptEl = win.document.createElement('script');
  scriptEl.textContent = renderStaticClientScript();
  win.document.body.appendChild(scriptEl);
}

describe('Wave 49 — touched-app Native Feel Phase 3 (Shortcuts, Version & Update Checker)', () => {
  it('provides plain factual 5-locale copy for shortcuts and update checker with zero emojis', () => {
    const emojiRe = /\p{Extended_Pictographic}/u;
    const keys = [
      'appClient.shortcutLabel',
      'appClient.shortcutDesc',
      'appClient.shortcutEnabledToast',
      'appClient.shortcutDisabledToast',
      'appClient.shortcutFailedToast',
      'appClient.versionLabel',
      'appClient.checkUpdate',
      'appClient.checkingUpdate',
      'appClient.upToDateToast',
      'appClient.updateAvailableLink',
      'appClient.updateCheckFailedToast',
    ] as const;

    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      const dict = APP_CLIENT_MESSAGES[locale];
      for (const key of keys) {
        const val = dict[key];
        expect(val.trim().length, `${locale}.${key} must be non-empty`).toBeGreaterThan(0);
        expect(emojiRe.test(val), `${locale}.${key} must not contain color emojis`).toBe(false);
        expect(val, `${locale}.${key} must not contain 书房`).not.toContain('书房');
      }
      expect(dict['appClient.updateAvailableLink']).toContain('{version}');
    }
  });

  it('classifies desktop-only Mod+K / Mod+, shortcuts and skips editable targets', () => {
    expect(classifyAppKeyboardShortcut({ key: 'k', ctrlKey: true }, true)).toBe('search');
    expect(classifyAppKeyboardShortcut({ key: 'K', metaKey: true }, true)).toBe('search');
    expect(classifyAppKeyboardShortcut({ key: ',', ctrlKey: true }, true)).toBe('settings');
    expect(classifyAppKeyboardShortcut({ key: ',', metaKey: true, code: 'Comma' }, true)).toBe('settings');

    // Inactive outside desktop App
    expect(classifyAppKeyboardShortcut({ key: 'k', ctrlKey: true }, false)).toBeNull();
    expect(classifyAppKeyboardShortcut({ key: ',', metaKey: true }, false)).toBeNull();

    // Ignores extra modifiers, composing, prevented, and editable elements
    expect(classifyAppKeyboardShortcut({ key: 'k', ctrlKey: true, shiftKey: true }, true)).toBeNull();
    expect(classifyAppKeyboardShortcut({ key: 'k', ctrlKey: true, altKey: true }, true)).toBeNull();
    expect(classifyAppKeyboardShortcut({ key: 'k', ctrlKey: true, metaKey: true }, true)).toBeNull();
    expect(classifyAppKeyboardShortcut({ key: 'k', ctrlKey: true, isComposing: true }, true)).toBeNull();
    expect(classifyAppKeyboardShortcut({ key: 'k', ctrlKey: true, defaultPrevented: true }, true)).toBeNull();
    expect(classifyAppKeyboardShortcut({ key: 'k', ctrlKey: true, target: { tagName: 'INPUT' } }, true)).toBeNull();
    expect(classifyAppKeyboardShortcut({ key: 'k', ctrlKey: true, target: { tagName: 'TEXTAREA' } }, true)).toBeNull();
    expect(classifyAppKeyboardShortcut({ key: ',', ctrlKey: true, target: { tagName: 'SELECT' } }, true)).toBeNull();
    expect(
      classifyAppKeyboardShortcut({ key: 'k', ctrlKey: true, target: { tagName: 'DIV', isContentEditable: true } }, true),
    ).toBeNull();
    expect(isEditableShortcutTarget({ tagName: 'SPAN', closest: () => ({}) })).toBe(true);
    expect(isEditableShortcutTarget({ tagName: 'BUTTON', closest: () => null })).toBe(false);
  });

  it('formats app versions and strictly pins release download URLs', () => {
    expect(formatAppVersionDisplay('0.1.0')).toBe('v0.1.0');
    expect(formatAppVersionDisplay('v0.2.3')).toBe('v0.2.3');
    expect(formatAppVersionDisplay('0.2.0-alpha.1')).toBe('v0.2.0-alpha.1');
    expect(formatAppVersionDisplay('invalid')).toBe('v0.1.0');

    expect(isTrustedAppReleaseUrl('https://github.com/touched-page/touched-app/releases/tag/v0.2.0')).toBe(true);
    for (const bad of [
      '',
      'http://github.com/touched-page/touched-app/releases/tag/v0.2.0',
      'https://github.com/touched-page/touched-app/releases/',
      'https://github.com/other/touched-app/releases/tag/v0.2.0',
      'https://evil.example/touched-page/touched-app/releases/tag/v0.2.0',
      'https://github.com/touched-page/touched-app/releases/../issues',
      'javascript:alert(1)',
    ]) {
      expect(isTrustedAppReleaseUrl(bad), `expected ${bad} to be rejected`).toBe(false);
    }
  });

  it('controls visibility across browser, mobile App, and desktop App and handles shortcut toggle + update checker', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const html = await (await app.request('/settings?hl=zh-CN')).text();

    // 1. Ordinary browser: strictly hidden, Mod+K does nothing
    const browserWin = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      bootWebScript(browserWin, html);
      expect((browserWin.document.querySelector('[data-settings-app-notif-section]') as HTMLElement).hidden).toBe(true);
      expect((browserWin.document.querySelector('[data-settings-app-shortcut-row]') as HTMLElement).hidden).toBe(true);
      expect((browserWin.document.querySelector('[data-settings-app-version-row]') as HTMLElement).hidden).toBe(true);

      const softNavSpy = vi.fn();
      (browserWin as unknown as { __tpSoftNavigate: unknown }).__tpSoftNavigate = softNavSpy;
      browserWin.document.dispatchEvent(new browserWin.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
      expect(softNavSpy).not.toHaveBeenCalled();
    } finally {
      await browserWin.happyDOM.close();
    }

    // 2. Mobile Tauri App: version row visible, desktop shortcut row strictly hidden, Mod+K inactive
    const mobileWin = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      (mobileWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: false,
        getNotificationPermission: () => Promise.resolve('prompt'),
        sendNativeNotification: () => Promise.resolve(),
        setNativeTheme: () => Promise.resolve(),
        getAppInfo: () => Promise.resolve({ version: '0.1.0', platform: 'android', arch: 'aarch64' }),
        checkAppUpdate: () => Promise.resolve({ status: 'up_to_date', currentVersion: '0.1.0', latestVersion: null, downloadUrl: null }),
      };
      bootWebScript(mobileWin, html);
      await new Promise((r) => setTimeout(r, 15));

      expect((mobileWin.document.querySelector('[data-settings-app-notif-section]') as HTMLElement).hidden).toBe(false);
      expect((mobileWin.document.querySelector('[data-settings-app-shortcut-row]') as HTMLElement).hidden).toBe(true);
      expect((mobileWin.document.querySelector('[data-settings-app-version-row]') as HTMLElement).hidden).toBe(false);
      expect(mobileWin.document.querySelector('[data-settings-app-version-current]')?.textContent).toBe('v0.1.0');

      const softNavSpy = vi.fn();
      (mobileWin as unknown as { __tpSoftNavigate: unknown }).__tpSoftNavigate = softNavSpy;
      mobileWin.document.dispatchEvent(new mobileWin.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
      expect(softNavSpy).not.toHaveBeenCalled();
    } finally {
      await mobileWin.happyDOM.close();
    }

    // 3. Desktop Tauri App: shortcut toggle + rollback, version + update check (up_to_date, untrusted, update_available), Mod+K & Mod+,
    let persistedShortcut = true;
    let shortcutShouldFail = false;
    const shortcutSetCalls: boolean[] = [];
    let updateResponse: Record<string, unknown> = {
      status: 'up_to_date',
      currentVersion: '0.1.0',
      latestVersion: null,
      downloadUrl: null,
    };

    const deskWin = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      (deskWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: true,
        getNotificationPermission: () => Promise.resolve('prompt'),
        sendNativeNotification: () => Promise.resolve(),
        setNativeTheme: () => Promise.resolve(),
        getMinimizeToTray: () => Promise.resolve(true),
        setMinimizeToTray: (v: boolean) => Promise.resolve(v),
        getQuickAddShortcut: () => Promise.resolve(persistedShortcut),
        setQuickAddShortcut: (enabled: boolean) => {
          shortcutSetCalls.push(enabled);
          if (shortcutShouldFail) return Promise.reject(new Error('global_shortcut_unavailable'));
          persistedShortcut = enabled;
          return Promise.resolve(enabled);
        },
        getAppInfo: () => Promise.resolve({ version: '0.1.0', platform: 'linux', arch: 'x86_64' }),
        checkAppUpdate: () => Promise.resolve(updateResponse),
      };

      bootWebScript(deskWin, html);
      await new Promise((r) => setTimeout(r, 20));

      const shortcutRow = deskWin.document.querySelector('[data-settings-app-shortcut-row]') as HTMLElement;
      const shortcutBtn = deskWin.document.querySelector('[data-settings-app-shortcut-toggle]') as HTMLButtonElement;
      const versionRow = deskWin.document.querySelector('[data-settings-app-version-row]') as HTMLElement;
      const checkBtn = deskWin.document.querySelector('[data-settings-app-update-check]') as HTMLButtonElement;
      const notice = deskWin.document.querySelector('[data-settings-app-update-notice]') as HTMLElement;
      const link = deskWin.document.querySelector('[data-settings-app-update-link]') as HTMLAnchorElement;

      expect(shortcutRow.hidden).toBe(false);
      expect(versionRow.hidden).toBe(false);
      expect(shortcutBtn.getAttribute('aria-checked')).toBe('true');
      expect(deskWin.document.querySelector('[data-settings-app-version-current]')?.textContent).toBe('v0.1.0');

      // Toggle global shortcut off
      shortcutBtn.click();
      await vi.waitFor(() => expect(shortcutBtn.getAttribute('aria-checked')).toBe('false'));
      await vi.waitFor(() => expect(shortcutBtn.disabled).toBe(false));
      expect(shortcutSetCalls).toEqual([false]);

      // Failure rolls back toggle cleanly
      shortcutShouldFail = true;
      shortcutBtn.click();
      await vi.waitFor(() => expect(shortcutSetCalls).toEqual([false, true]));
      await vi.waitFor(() => expect(shortcutBtn.disabled).toBe(false));
      expect(shortcutBtn.getAttribute('aria-checked')).toBe('false');

      // Check update -> up_to_date keeps notice hidden
      checkBtn.click();
      await vi.waitFor(() => expect(checkBtn.disabled).toBe(false));
      expect(notice.hidden).toBe(true);

      // Check update -> untrusted URL stays hidden
      updateResponse = {
        status: 'update_available',
        currentVersion: '0.1.0',
        latestVersion: '0.9.9',
        downloadUrl: 'https://evil.example/fake.exe',
      };
      checkBtn.click();
      await vi.waitFor(() => expect(checkBtn.disabled).toBe(false));
      expect(notice.hidden).toBe(true);

      // Check update -> valid pinned GitHub Release shows calm inline download link
      updateResponse = {
        status: 'update_available',
        currentVersion: '0.1.0',
        latestVersion: '0.2.0',
        downloadUrl: 'https://github.com/touched-page/touched-app/releases/tag/v0.2.0',
      };
      checkBtn.click();
      await vi.waitFor(() => expect(notice.hidden).toBe(false));
      expect(link.getAttribute('href')).toBe('https://github.com/touched-page/touched-app/releases/tag/v0.2.0');
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.textContent).toContain('v0.2.0');

      // In-app Mod+K triggers Soft-Nav to /works/search
      const softNavCalls: string[] = [];
      (deskWin as unknown as { __tpSoftNavigate: (path: string) => Promise<boolean> }).__tpSoftNavigate = async (
        path: string,
      ) => {
        softNavCalls.push(path);
        return true;
      };

      deskWin.document.dispatchEvent(new deskWin.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
      expect(softNavCalls).toEqual(['/works/search']);

      // Mod+K inside an <input> does NOT fire shortcut
      const inputEl = deskWin.document.querySelector('input[name="displayName"]') as HTMLInputElement;
      expect(inputEl).toBeTruthy();
      inputEl.dispatchEvent(new deskWin.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
      expect(softNavCalls).toEqual(['/works/search']);
    } finally {
      await deskWin.happyDOM.close();
    }

    // 4. Mod+, from /works/search triggers Soft-Nav to /settings
    const searchHtml = await (await app.request('/works/search?hl=zh-CN')).text();
    const searchWin = new Window({ url: 'https://touched.page/works/search?hl=zh-CN' });
    try {
      (searchWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: true,
        setNativeTheme: () => Promise.resolve(),
      };
      bootWebScript(searchWin, searchHtml);

      const softNavCalls: string[] = [];
      (searchWin as unknown as { __tpSoftNavigate: (path: string) => Promise<boolean> }).__tpSoftNavigate = async (
        path: string,
      ) => {
        softNavCalls.push(path);
        return true;
      };

      searchWin.document.dispatchEvent(new searchWin.KeyboardEvent('keydown', { key: ',', metaKey: true, bubbles: true }));
      expect(softNavCalls).toEqual(['/settings']);
    } finally {
      await searchWin.happyDOM.close();
    }
  });
});
