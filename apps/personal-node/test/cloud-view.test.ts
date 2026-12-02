import { describe, expect, it } from 'vitest';
import { buildCloudTargetUrl, getCloudCopy, type SupportedLocale } from '../src/cloud-html.js';
import type { NodeCloudState } from '../src/cloud-store.js';
import { CLOUD_BRIDGE_CSS } from '../src/cloud-styles.js';
import { renderCloudManagementPage } from '../src/cloud-view.js';

const ALL_LOCALES: readonly SupportedLocale[] = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko'];

function makeState(overrides: Partial<NodeCloudState> = {}): NodeCloudState {
  return {
    handle: 'lin',
    displayName: '林间来信',
    siteTitle: '林间来信',
    avatarUrl: undefined,
    tierLabels: {},
    nsfwMode: 'blur',
    personalizationEnabled: true,
    cloudApiUrl: 'http://127.0.0.1:4410',
    cloudApiKey: 'tp_live_secret_must_never_leak_9999',
    cloudHandle: 'veteran',
    nodeUrl: '',
    nodeUrlPublic: false,
    followedNodes: [],
    lastSyncedAt: '2026-12-01T13:59:00.000Z',
    linked: true,
    maskedKey: 'tp_live_••••9999',
    ...overrides,
  };
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map(i => {
    const s = parseInt(clean.slice(i, i + 2), 16) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe('Cloud Bridge View — Contrast, Copy Simplification & URL Safety', () => {
  it('simplifies sync copy, omits raw scope IDs & plumbing counts, and keeps contextual key link across all 5 locales', () => {
    const expectedSyncBtn: Record<SupportedLocale, string> = {
      'zh-CN': '立即同步',
      'zh-TW': '立即同步',
      en: 'Sync Now',
      ja: '今すぐ同期',
      ko: '지금 동기화',
    };

    for (const locale of ALL_LOCALES) {
      const copy = getCloudCopy(locale);
      expect(copy.syncNowBtn).toBe(expectedSyncBtn[locale]);
      expect(copy.syncNowBtn).not.toMatch(/push|pull|推送|拉取|送信|取得|푸시|풀/i);
      expect(copy.syncSummaryTpl).not.toMatch(/\{push|\{pull|\{mapped|mapped|已映射|IDs/i);
      expect(copy.cloudKeyHint).not.toMatch(/read:self|mark:write/i);
      expect(copy.cloudKeyHint).toContain('{link}');

      const html = renderCloudManagementPage({
        locale,
        themeMode: 'dark',
        state: makeState(),
        stats: { totalWorks: 60, syncedWorks: 60 },
        hasOwnerKey: true,
      });

      expect(html).toContain(expectedSyncBtn[locale]);
      expect(html).toContain('href="/discover"');
      expect(html).toContain('data-cloud-discover-link');
      expect(html).toContain('href="http://127.0.0.1:4410/settings#settings-keys"');
      expect(html).toContain('data-cloud-keys-link');
      expect(html).not.toContain('read:self');
      expect(html).not.toContain('mark:write');
      expect(html).not.toContain('tp_live_secret_must_never_leak_9999');
      expect(html).toContain('tp_live_••••9999');
    }

    const zhHtml = renderCloudManagementPage({
      locale: 'zh-CN',
      themeMode: 'dark',
      state: makeState(),
      stats: { totalWorks: 60, syncedWorks: 60 },
      hasOwnerKey: true,
    });
    expect(zhHtml).toContain('进入云端跨媒介推荐流');
    expect(zhHtml).toContain('立即同步');
    expect(zhHtml).not.toContain('已映射');
    expect(zhHtml).not.toContain('推送 + 拉取');

    const cloudScriptMatch = zhHtml.match(/<script>\s*(\(\(\) => \{[\s\S]*?data-cloud-page[\s\S]*?\}\)\(\);)\s*<\/script>/);
    expect(cloudScriptMatch?.[1]).toBeTruthy();
    expect(() => new Function(cloudScriptMatch![1])).not.toThrow();
  });

  it('enforces explicit HTTP(S) and same-origin safety for cloud links on SSR and rejects unsafe schemes', () => {
    expect(buildCloudTargetUrl('https://touched.page', '/settings#settings-keys')).toBe(
      'https://touched.page/settings#settings-keys',
    );
    expect(buildCloudTargetUrl('http://127.0.0.1:4410/', '/settings#settings-keys')).toBe(
      'http://127.0.0.1:4410/settings#settings-keys',
    );
    expect(buildCloudTargetUrl('https://cloud.example.com/app/?q=1#old', '/settings#settings-keys')).toBe(
      'https://cloud.example.com/app/settings#settings-keys',
    );
    expect(buildCloudTargetUrl('javascript:alert(1)', '/settings#settings-keys')).toBe(
      'https://touched.page/settings#settings-keys',
    );
    expect(buildCloudTargetUrl('data:text/html,<script>alert(1)</script>', '/settings#settings-keys')).toBe(
      'https://touched.page/settings#settings-keys',
    );
    expect(buildCloudTargetUrl('https://user:pass@evil.example', '/settings#settings-keys')).toBe(
      'https://touched.page/settings#settings-keys',
    );
    const sameOriginOnly = buildCloudTargetUrl('https://touched.page', '//evil.example/settings#settings-keys');
    expect(new URL(sameOriginOnly).origin).toBe('https://touched.page');

    const unsafeHtml = renderCloudManagementPage({
      locale: 'en',
      themeMode: 'light',
      state: makeState({ cloudApiUrl: 'javascript:alert(1)' }),
      stats: { totalWorks: 2, syncedWorks: 1 },
      hasOwnerKey: false,
    });
    expect(unsafeHtml).not.toContain('href="javascript:');
    expect(unsafeHtml).toContain('href="https://touched.page"');
    expect(unsafeHtml).toContain('href="https://touched.page/settings#settings-keys"');
  });

  it('guarantees >= 4.5:1 label & link contrast across dark carbon-gallery and light surfaces and preserves equal-height actions', () => {
    expect(CLOUD_BRIDGE_CSS).toContain('--tp-cloud-glass-label: #A1A1AA;');
    expect(CLOUD_BRIDGE_CSS).toContain('--tp-cloud-glass-label: #475569;');
    expect(CLOUD_BRIDGE_CSS).not.toMatch(/\.tp-cloud-meta-k\s*\{[^}]*var\(--tp-ink-muted\)/);
    expect(CLOUD_BRIDGE_CSS).toMatch(/\.tp-cloud-actions \.tp-btn-solid,[\s\S]*height:\s*var\(--tp-ctrl-md\)/);

    // Brightest dark carbon card gradient stop (#17171C) & base (#121216)
    expect(contrastRatio('#A1A1AA', '#17171C')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#A1A1AA', '#121216')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#60A5FA', '#17171C')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#6EE7B7', '#132420')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#FDA4AF', '#2A141C')).toBeGreaterThanOrEqual(4.5);

    // Light card (#FFFFFF) & light canvas (#F4F5F8)
    expect(contrastRatio('#475569', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#475569', '#F4F5F8')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#1D4ED8', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#1D4ED8', '#F4F5F8')).toBeGreaterThanOrEqual(4.5);
  });
});
