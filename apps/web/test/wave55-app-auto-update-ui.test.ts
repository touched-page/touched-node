import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp } from '../src/index.js';
import { renderStaticClientScript } from '../src/client/index.js';
import { APP_CLIENT_MESSAGES } from '../src/locales/app-client.js';
import {
  ALTSTORE_SOURCE_URL,
  isTrustedAppApkUrl,
  isValidSha256Hex,
  resolveAppUpdateMode,
} from '../src/client/app-update-check.js';

function bootWebScript(win: Window, html: string) {
  win.document.write(html);
  win.document.close();
  const scriptEl = win.document.createElement('script');
  scriptEl.textContent = renderStaticClientScript();
  win.document.body.appendChild(scriptEl);
}

const VALID_SHA = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
const VALID_APK_URL =
  'https://github.com/touched-page/touched-app/releases/download/v0.2.0/touched-android-arm64.apk';
const VALID_RELEASE_URL = 'https://github.com/touched-page/touched-app/releases/tag/v0.2.0';

describe('Wave 55 — touched-app All-5-Platform Auto-Update UI', () => {
  it('provides plain factual 5-locale copy for auto-update actions with zero emojis', () => {
    const emojiRe = /\p{Extended_Pictographic}/u;
    const keys = [
      'appClient.updateAvailableVersion',
      'appClient.updateInstallDesktop',
      'appClient.updateInstallingDesktop',
      'appClient.updateInstallAndroid',
      'appClient.updateInstallingAndroid',
      'appClient.updateViewRelease',
      'appClient.updateGoDownload',
      'appClient.updateCopyAltStore',
      'appClient.updateAltStoreCopiedToast',
      'appClient.updateAltStoreCopyFailedToast',
      'appClient.updateDesktopFailedToast',
      'appClient.updateAndroidStartedToast',
      'appClient.updateAndroidPermissionToast',
      'appClient.updateAndroidFailedToast',
    ] as const;

    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      const dict = APP_CLIENT_MESSAGES[locale];
      for (const key of keys) {
        const val = dict[key];
        expect(val.trim().length, `${locale}.${key} must be non-empty`).toBeGreaterThan(0);
        expect(emojiRe.test(val), `${locale}.${key} must not contain color emojis`).toBe(false);
        expect(val, `${locale}.${key} must not contain 书房`).not.toContain('书房');
      }
      expect(dict['appClient.updateAvailableVersion']).toContain('{version}');
    }
  });

  it('validates pinned APK URLs, SHA-256 hex, and platform update modes strictly', () => {
    expect(isTrustedAppApkUrl(VALID_APK_URL)).toBe(true);
    for (const bad of [
      '',
      VALID_RELEASE_URL,
      'http://github.com/touched-page/touched-app/releases/download/v0.2.0/touched-android-arm64.apk',
      'https://github.com/other/touched-app/releases/download/v0.2.0/touched-android-arm64.apk',
      'https://github.com/touched-page/touched-app/releases/download/v0.2.0/touched.exe',
      'https://evil.example/touched-android-arm64.apk',
    ]) {
      expect(isTrustedAppApkUrl(bad), `expected ${bad} to be rejected`).toBe(false);
    }

    expect(isValidSha256Hex(VALID_SHA)).toBe(true);
    expect(isValidSha256Hex(VALID_SHA.toUpperCase())).toBe(true);
    expect(isValidSha256Hex('short')).toBe(false);
    expect(isValidSha256Hex('z'.repeat(64))).toBe(false);

    expect(
      resolveAppUpdateMode({
        hasDesktopInstall: true,
        hasAndroidInstall: false,
        platform: 'linux',
      }),
    ).toBe('desktop');
    expect(
      resolveAppUpdateMode({
        hasDesktopInstall: false,
        hasAndroidInstall: true,
        apkUrl: VALID_APK_URL,
        apkSha256: VALID_SHA,
        platform: 'android',
      }),
    ).toBe('android');
    expect(
      resolveAppUpdateMode({
        hasDesktopInstall: false,
        hasAndroidInstall: true,
        apkUrl: VALID_APK_URL,
        apkSha256: '',
        platform: 'android',
      }),
    ).toBe('fallback');
    expect(
      resolveAppUpdateMode({
        hasDesktopInstall: false,
        hasAndroidInstall: false,
        platform: 'ios',
      }),
    ).toBe('ios');
    expect(
      resolveAppUpdateMode({
        hasDesktopInstall: false,
        hasAndroidInstall: false,
        platform: 'linux',
      }),
    ).toBe('fallback');
  });

  it('hides update controls in ordinary browsers and handles Desktop, Android, and iOS update flows cleanly', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const html = await (await app.request('/settings?hl=zh-CN')).text();

    // 1. Ordinary browser: version row strictly hidden
    const browserWin = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      bootWebScript(browserWin, html);
      expect(
        (browserWin.document.querySelector('[data-settings-app-version-row]') as HTMLElement).hidden,
      ).toBe(true);
      expect(
        (browserWin.document.querySelector('[data-settings-app-update-notice]') as HTMLElement)
          .hidden,
      ).toBe(true);
    } finally {
      await browserWin.happyDOM.close();
    }

    // 2. Desktop Tauri App: shows 立即更新并重启 + 查看更新, invokes installDesktopUpdate, handles errors
    let desktopCalls = 0;
    let desktopShouldFail = true;
    const deskWin = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      (deskWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: true,
        getAppInfo: () => Promise.resolve({ version: '0.1.0', platform: 'macos', arch: 'aarch64' }),
        checkAppUpdate: () =>
          Promise.resolve({
            status: 'update_available',
            currentVersion: '0.1.0',
            latestVersion: '0.2.0',
            releaseUrl: VALID_RELEASE_URL,
            downloadUrl: VALID_RELEASE_URL,
            canInstallInApp: true,
          }),
        installDesktopUpdate: () => {
          desktopCalls += 1;
          if (desktopShouldFail) return Promise.reject(new Error('updater_check_failed'));
          return Promise.resolve('restarting');
        },
      };
      bootWebScript(deskWin, html);
      await new Promise((r) => setTimeout(r, 15));

      const checkBtn = deskWin.document.querySelector(
        '[data-settings-app-update-check]',
      ) as HTMLButtonElement;
      const notice = deskWin.document.querySelector(
        '[data-settings-app-update-notice]',
      ) as HTMLElement;
      const versionEl = deskWin.document.querySelector(
        '[data-settings-app-update-version]',
      ) as HTMLElement;
      const desktopBtn = deskWin.document.querySelector(
        '[data-settings-app-update-install-desktop]',
      ) as HTMLButtonElement;
      const androidBtn = deskWin.document.querySelector(
        '[data-settings-app-update-install-android]',
      ) as HTMLButtonElement;
      const altstoreBtn = deskWin.document.querySelector(
        '[data-settings-app-update-copy-altstore]',
      ) as HTMLButtonElement;
      const link = deskWin.document.querySelector(
        '[data-settings-app-update-link]',
      ) as HTMLAnchorElement;

      checkBtn.click();
      await vi.waitFor(() => expect(notice.hidden).toBe(false));
      expect(versionEl.hidden).toBe(false);
      expect(versionEl.textContent).toBe('发现新版本 v0.2.0');
      expect(desktopBtn.hidden).toBe(false);
      expect(desktopBtn.textContent).toBe('立即更新并重启');
      expect(androidBtn.hidden).toBe(true);
      expect(altstoreBtn.hidden).toBe(true);
      expect(link.textContent).toBe('查看更新');
      expect(link.getAttribute('href')).toBe(VALID_RELEASE_URL);

      // Click install -> failure re-enables button & renders real error Toast
      desktopBtn.click();
      await vi.waitFor(() => expect(desktopCalls).toBe(1));
      await vi.waitFor(() => expect(desktopBtn.disabled).toBe(false));
      expect(desktopBtn.textContent).toBe('立即更新并重启');
      const deskToast = deskWin.document.getElementById('tp-global-toast') as HTMLElement;
      expect(deskToast.classList.contains('is-error')).toBe(true);
      expect(deskWin.document.querySelector('[data-tp-toast-msg]')?.textContent).toContain('自动更新失败');

      // Click install -> success keeps busy state cleanly while app restarts
      desktopShouldFail = false;
      desktopBtn.click();
      await vi.waitFor(() => expect(desktopCalls).toBe(2));
    } finally {
      await deskWin.happyDOM.close();
    }

    // 3. Android Tauri App: shows 下载并安装 + 前往下载 → when apkUrl & apkSha256 are valid
    const androidCalls: Array<[string, string]> = [];
    let androidOutcome: 'installer_opened' | 'permission_required' | 'error' = 'installer_opened';
    let androidUpdatePayload: Record<string, unknown> = {
      status: 'update_available',
      currentVersion: '0.1.0',
      latestVersion: '0.2.0',
      releaseUrl: VALID_RELEASE_URL,
      downloadUrl: VALID_RELEASE_URL,
      apkUrl: VALID_APK_URL,
      apkSha256: VALID_SHA,
      canInstallInApp: true,
    };
    const androidWin = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      (androidWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: false,
        getAppInfo: () => Promise.resolve({ version: '0.1.0', platform: 'android', arch: 'aarch64' }),
        checkAppUpdate: () => Promise.resolve(androidUpdatePayload),
        installAndroidUpdate: (url: string, sha: string) => {
          androidCalls.push([url, sha]);
          if (androidOutcome === 'error') return Promise.reject(new Error('checksum_mismatch'));
          return Promise.resolve(androidOutcome);
        },
      };
      bootWebScript(androidWin, html);
      await new Promise((r) => setTimeout(r, 15));

      const checkBtn = androidWin.document.querySelector(
        '[data-settings-app-update-check]',
      ) as HTMLButtonElement;
      const desktopBtn = androidWin.document.querySelector(
        '[data-settings-app-update-install-desktop]',
      ) as HTMLButtonElement;
      const androidBtn = androidWin.document.querySelector(
        '[data-settings-app-update-install-android]',
      ) as HTMLButtonElement;
      const altstoreBtn = androidWin.document.querySelector(
        '[data-settings-app-update-copy-altstore]',
      ) as HTMLButtonElement;
      const link = androidWin.document.querySelector(
        '[data-settings-app-update-link]',
      ) as HTMLAnchorElement;

      checkBtn.click();
      await vi.waitFor(() => expect(androidBtn.hidden).toBe(false));
      expect(desktopBtn.hidden).toBe(true);
      expect(altstoreBtn.hidden).toBe(true);
      expect(androidBtn.textContent).toBe('下载并安装');
      expect(link.textContent).toBe('前往下载 →');

      androidBtn.click();
      await vi.waitFor(() => expect(androidCalls.length).toBe(1));
      await vi.waitFor(() => expect(androidBtn.disabled).toBe(false));
      expect(androidCalls[0]).toEqual([VALID_APK_URL, VALID_SHA]);
      expect(androidWin.document.querySelector('[data-tp-toast-msg]')?.textContent).toContain('系统安装器');

      androidOutcome = 'permission_required';
      androidBtn.click();
      await vi.waitFor(() => expect(androidCalls.length).toBe(2));
      await vi.waitFor(() => expect(androidBtn.disabled).toBe(false));
      expect(androidWin.document.querySelector('[data-tp-toast-msg]')?.textContent).toContain('未知应用');

      androidOutcome = 'error';
      androidBtn.click();
      await vi.waitFor(() => expect(androidCalls.length).toBe(3));
      await vi.waitFor(() => expect(androidBtn.disabled).toBe(false));
      expect(
        (androidWin.document.getElementById('tp-global-toast') as HTMLElement).classList.contains(
          'is-error',
        ),
      ).toBe(true);

      // Missing apkSha256 falls back safely and hides in-app Android install button
      androidUpdatePayload = {
        status: 'update_available',
        currentVersion: '0.1.0',
        latestVersion: '0.2.0',
        releaseUrl: VALID_RELEASE_URL,
        downloadUrl: VALID_RELEASE_URL,
        apkUrl: VALID_APK_URL,
        canInstallInApp: false,
      };
      checkBtn.click();
      await vi.waitFor(() => expect(androidBtn.hidden).toBe(true));
      expect(link.textContent).toContain('v0.2.0');
    } finally {
      await androidWin.happyDOM.close();
    }

    // 4. iOS Tauri App: shows 复制 AltStore 源 + 前往下载 → and copies ALTSTORE_SOURCE_URL
    const iosWin = new Window({ url: 'https://touched.page/settings?hl=zh-CN' });
    try {
      const copied: string[] = [];
      Object.defineProperty(iosWin.navigator, 'clipboard', {
        value: {
          writeText: async (text: string) => {
            copied.push(text);
          },
        },
        configurable: true,
      });
      (iosWin as unknown as { __TOUCHED_TAURI_BRIDGE__: unknown }).__TOUCHED_TAURI_BRIDGE__ = {
        platform: 'tauri',
        isDesktop: false,
        getAppInfo: () => Promise.resolve({ version: '0.1.0', platform: 'ios', arch: 'aarch64' }),
        checkAppUpdate: () =>
          Promise.resolve({
            status: 'update_available',
            currentVersion: '0.1.0',
            latestVersion: '0.2.0',
            releaseUrl: VALID_RELEASE_URL,
            downloadUrl: VALID_RELEASE_URL,
            canInstallInApp: false,
          }),
      };
      bootWebScript(iosWin, html);
      await new Promise((r) => setTimeout(r, 15));

      const checkBtn = iosWin.document.querySelector(
        '[data-settings-app-update-check]',
      ) as HTMLButtonElement;
      const desktopBtn = iosWin.document.querySelector(
        '[data-settings-app-update-install-desktop]',
      ) as HTMLButtonElement;
      const androidBtn = iosWin.document.querySelector(
        '[data-settings-app-update-install-android]',
      ) as HTMLButtonElement;
      const altstoreBtn = iosWin.document.querySelector(
        '[data-settings-app-update-copy-altstore]',
      ) as HTMLButtonElement;
      const link = iosWin.document.querySelector(
        '[data-settings-app-update-link]',
      ) as HTMLAnchorElement;

      checkBtn.click();
      await vi.waitFor(() => expect(altstoreBtn.hidden).toBe(false));
      expect(desktopBtn.hidden).toBe(true);
      expect(androidBtn.hidden).toBe(true);
      expect(altstoreBtn.textContent).toBe('复制 AltStore 源');
      expect(link.textContent).toBe('前往下载 →');

      altstoreBtn.click();
      await vi.waitFor(() => expect(copied.length).toBe(1));
      expect(copied[0]).toBe(ALTSTORE_SOURCE_URL);
      await vi.waitFor(() =>
        expect(iosWin.document.querySelector('[data-tp-toast-msg]')?.textContent).toContain(
          'AltStore',
        ),
      );
    } finally {
      await iosWin.happyDOM.close();
    }
  });
});
