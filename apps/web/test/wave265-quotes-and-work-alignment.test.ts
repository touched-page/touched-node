import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  cleanWorkAliasTitle,
  createWebApp,
  GLOBAL_STUDY_CSS,
  localizedWorkTitle,
  mergeTitlesI18n,
  stripOuterBookQuotes,
} from '../src/index.js';

describe('Wave 26.5 — Outer Book Quote Stripping & /works/:id Sibling Alignment', () => {
  it('strips whole-string outer book quotes in cleanWorkAliasTitle & mergeTitlesI18n without mangling partial multi-quote titles', () => {
    expect(stripOuterBookQuotes('《都市：天际线2》')).toBe('都市：天际线2');
    expect(stripOuterBookQuotes('『千と千尋』')).toBe('千と千尋');
    expect(stripOuterBookQuotes('《A》与《B》')).toBe('《A》与《B》');
    expect(stripOuterBookQuotes('『A』と『B』')).toBe('『A』と『B』');

    expect(cleanWorkAliasTitle('《都市：天际线2》')).toBe('都市：天际线2');
    expect(cleanWorkAliasTitle('《都市：天际线2》 on Steam')).toBe('都市：天际线2');
    expect(cleanWorkAliasTitle('《都市：天际线2》 - 豆瓣')).toBe('都市：天际线2');
    expect(cleanWorkAliasTitle('『千と千尋の神隠し』 | Bangumi 番组计划')).toBe('千と千尋の神隠し');
    expect(cleanWorkAliasTitle('《A》与《B》')).toBe('《A》与《B》');
    expect(cleanWorkAliasTitle('『A』と『B』')).toBe('『A』と『B』');

    const merged = mergeTitlesI18n({}, [
      { title: '《都市：天际线2》', locale: 'zh-CN' },
      { title: '『シティーズ：スカイライン2』', locale: 'ja' },
      { title: '《A》与《B》', locale: 'zh-CN' },
    ]);
    expect(merged['zh-CN']).toEqual(['都市：天际线2']);
    expect(merged.aliases).toEqual(['《A》与《B》']);
    expect(merged.ja).toEqual(['シティーズ：スカイライン2']);

    expect(
      localizedWorkTitle({
        primaryTitle: '《都市：天际线2》',
        titlesI18n: { 'zh-CN': ['《都市：天际线2》'] },
      }),
    ).toBe('都市：天际线2');
  });

  it('strips outer quotes in local /works/catalog-materialize while preserving partial multi-quote titles', async () => {
    const dir = mkdtempSync('/tmp/opencode/wave265-web-');
    try {
      const app = createWebApp({
        persistFilePath: join(dir, 'state.json'),
        defaultUserHandle: 'lin',
        enableDemoAuth: false,
        allowLiveFetch: false,
      });

      const res1 = await app.request('/works/catalog-materialize', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          namespace: 'steam',
          externalId: '949230',
          title: '《都市：天际线2》',
          altTitles: { 'zh-CN': ['《都市：天际线2》'] },
          mediaType: 'game',
          canonicalUrl: 'https://store.steampowered.com/app/949230/',
          isNsfw: false,
        }),
      });
      expect(res1.status).toBe(200);
      const body1 = (await res1.json()) as { workId: string };
      expect(app.store.state.works[body1.workId].primaryTitle).toBe('都市：天际线2');
      expect(app.store.state.works[body1.workId].titlesI18n?.['zh-CN']).toEqual(['都市：天际线2']);

      const res2 = await app.request('/works/catalog-materialize', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          namespace: 'steam',
          externalId: '949231',
          title: '《A》与《B》',
          altTitles: { 'zh-CN': ['《A》与《B》'] },
          mediaType: 'game',
          canonicalUrl: 'https://store.steampowered.com/app/949231/',
          isNsfw: false,
        }),
      });
      expect(res2.status).toBe(200);
      const body2 = (await res2.json()) as { workId: string };
      expect(app.store.state.works[body2.workId].primaryTitle).toBe('《A》与《B》');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('locks exact 28px sibling height on .tp-card-meta-actions rating + follow button and centered .tp-work-tabs-toolbar tabs', () => {
    expect(GLOBAL_STUDY_CSS).toMatch(
      /\.tp-card-meta-actions\s+\.rating\s*\{[^}]*height:\s*var\(--tp-ctrl-xs,\s*28px\);/,
    );
    expect(GLOBAL_STUDY_CSS).toMatch(
      /\.tp-card-meta-actions\s+\.rating\s+\.rating-score\s*\{[^}]*height:\s*var\(--tp-ctrl-xs,\s*28px\);/,
    );
    expect(GLOBAL_STUDY_CSS).toMatch(
      /\.tp-card-meta-actions\s+\.tp-inline-sub-btn\s*\{[^}]*height:\s*var\(--tp-ctrl-xs,\s*28px\);/,
    );
    expect(GLOBAL_STUDY_CSS).toMatch(
      /\.tp-work-tabs-toolbar\s*\{[^}]*align-items:\s*center;/,
    );
    expect(GLOBAL_STUDY_CSS).toMatch(
      /\.tp-work-dual-tab\s*\{[^}]*align-items:\s*center;[^}]*height:\s*44px;/,
    );
    expect(GLOBAL_STUDY_CSS).toMatch(
      /\.tp-work-dual-tab\.is-active::after\s*\{[^}]*background:\s*var\(--tp-accent\);/,
    );
  });
});
