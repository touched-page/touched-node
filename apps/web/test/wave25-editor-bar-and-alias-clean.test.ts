import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  addWorkTitleAlias,
  cleanWorkAliasTitle,
  createWebApp,
  detectTitleLocale,
  getAllWorkTitleAliases,
  localizedWorkTitle,
  matchesWorkSearchQuery,
  mergeTitlesI18n,
  mergeWorkTitlesI18n,
  normalizeAliasDedupKey,
  removeWorkTitleAlias,
  sanitizeWorkTitlesI18n,
} from '../src/index.js';
import { withDisplayContext } from '../src/i18n.js';
import { GLOBAL_STUDY_CSS } from '../src/styles/index.js';
import { WORK_EDITOR_UNIFIED_CSS } from '../src/styles/work-editor-unified.js';
import { WORKBENCH_FULL_PAGE_EDITOR_CSS } from '../src/styles/workbench-full-page-editor.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave25-web-');
  const app = createWebApp({ persistFilePath: join(dir, 'state.json'), defaultUserHandle, allowLiveFetch: false });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

describe('Wave 25 — Part 1: Work Editor Top-Bar Font-Size Alignment & Discover CJK 《 Spacing', () => {
  it('sizes .pn-edit-card-tab to 0.95rem on desktop & mobile while keeping .pn-edit-save-btn at 0.8rem', () => {
    expect(WORK_EDITOR_UNIFIED_CSS).toContain('font-family: var(--tp-font-sans); font-size: 0.95rem; font-weight: 600;');
    expect(WORK_EDITOR_UNIFIED_CSS).not.toContain('font-size: 0.84rem; font-weight: 600;');
    expect(WORK_EDITOR_UNIFIED_CSS).toContain('height: 46px; padding: 0 0.56rem; font-size: 0.95rem;');
    expect(WORKBENCH_FULL_PAGE_EDITOR_CSS).toContain('.tp-btn-solid.tp-btn-sm.pn-edit-save-btn {\n    height: var(--tp-ctrl-sm); padding: 0 0.95rem; border-radius: 9px; font-size: 0.8rem;');
  });

  it('removes negative -0.32em margin on Discover CJK 《 headline verb while keeping natural zero-margin spacing', () => {
    expect(GLOBAL_STUDY_CSS).toContain('.tp-feed-action-headline > .tp-feed-action-verb:has(+ .tp-feed-work-link.is-cjk-quoted) { margin-right: 0; }');
    expect(GLOBAL_STUDY_CSS).not.toContain('margin-right: -0.32em');
  });
});

describe('Wave 25 — Part 2: Dirty Site-Suffix Cleaning, Script-First Locale & Cross-Locale Alias Dedup', () => {
  it('strips unmistakable scraped site suffixes conservatively without damaging legitimate titles', () => {
    expect(cleanWorkAliasTitle('WHITE ALBUM2 ～closing chapter～ ErogameScape -エロゲー批評空間-')).toBe(
      'WHITE ALBUM2 ～closing chapter～',
    );
    expect(cleanWorkAliasTitle('WHITE ALBUM2 -introductory chapter- - ErogameScape -エロゲー批評空間-')).toBe(
      'WHITE ALBUM2 -introductory chapter-',
    );
    expect(cleanWorkAliasTitle('WHITE ALBUM2 ～closing chapter～ (Leaf) (2011-12-22) - ErogameScape -エロゲー批評空間-')).toBe(
      'WHITE ALBUM2 ～closing chapter～',
    );
    expect(cleanWorkAliasTitle('WHITE ALBUM2 ～closing chapter～ (Leaf) (2011-12-22)')).toBe(
      'WHITE ALBUM2 ～closing chapter～',
    );
    expect(cleanWorkAliasTitle('WHITE ALBUM2 - エロゲー批評空間')).toBe('WHITE ALBUM2');
    expect(cleanWorkAliasTitle('极乐迪斯科 - 豆瓣')).toBe('极乐迪斯科');
    expect(cleanWorkAliasTitle('极乐迪斯科 (豆瓣)')).toBe('极乐迪斯科');
    expect(cleanWorkAliasTitle('极乐迪斯科 - 游戏 - 豆瓣')).toBe('极乐迪斯科');
    expect(cleanWorkAliasTitle('葬送的芙莉莲 | Bangumi 番组计划')).toBe('葬送的芙莉莲');
    expect(cleanWorkAliasTitle('Disco Elysium on Steam')).toBe('Disco Elysium');
    expect(cleanWorkAliasTitle('WHITE ALBUM2 | VNDB')).toBe('WHITE ALBUM2');
    expect(cleanWorkAliasTitle('Steins;Gate - MyAnimeList.net')).toBe('Steins;Gate');
    expect(cleanWorkAliasTitle('Frieren - AniList')).toBe('Frieren');

    // Pure site banner titles become empty
    expect(cleanWorkAliasTitle('ErogameScape -エロゲー批評空間-')).toBe('');

    // Legitimate titles and year disambiguators stay untouched
    expect(cleanWorkAliasTitle('Dune (2021)')).toBe('Dune (2021)');
    expect(cleanWorkAliasTitle('Neon Genesis Evangelion (TV)')).toBe('Neon Genesis Evangelion (TV)');
    expect(cleanWorkAliasTitle('Steam')).toBe('Steam');
    expect(cleanWorkAliasTitle('Rance X -決戦-')).toBe('Rance X -決戦-');
  });

  it('classifies pure ASCII/Latin from ErogameScape as en and Chinese titles as zh-CN without misclassifying into ja', () => {
    expect(detectTitleLocale('WHITE ALBUM2', 'erogamescape')).toBe('en');
    expect(detectTitleLocale('WHITE ALBUM2 ～closing chapter～', 'erogamescape')).toBe('en');
    expect(detectTitleLocale('WHITE ALBUM2 ～closing chapter～ ErogameScape -エロゲー批評空間-', 'erogamescape')).toBe('en');

    expect(detectTitleLocale('白色相簿2')).toBe('zh-CN');
    expect(detectTitleLocale('白色相簿2', 'vndb')).toBe('zh-CN');
    expect(detectTitleLocale('白色相簿2', 'erogamescape')).toBe('zh-CN');
    expect(detectTitleLocale('白色相簿2', 'dlsite')).toBe('zh-CN');
    expect(detectTitleLocale('兰斯 10', 'erogamescape')).toBe('zh-CN');
    expect(detectTitleLocale('命运石之门', 'dlsite')).toBe('zh-CN');

    expect(detectTitleLocale('ホワイトアルバム2', 'erogamescape')).toBe('ja');
    expect(detectTitleLocale('十三機兵防衛圏', 'erogamescape')).toBe('ja');
    expect(detectTitleLocale('攻殻機動隊')).toBe('ja');
    expect(detectTitleLocale('極樂迪斯科')).toBe('zh-TW');
    expect(detectTitleLocale('命運石之門')).toBe('zh-TW');
    expect(detectTitleLocale('화이트 앨범 2')).toBe('ko');
  });

  it('sanitizes live 59wjs5ud dirty & cross-locale duplicate aliases cleanly and preserves 5-locale search & display', () => {
    const dirtyWa2 = {
      en: ['WHITE ALBUM2 ～closing chapter～', 'WHITE ALBUM2'],
      ja: [
        'WHITE ALBUM2',
        '白色相簿2',
        'WHITE ALBUM2 ～closing chapter～ ErogameScape -エロゲー批評空間-',
        'WHITE ALBUM2 ～closing chapter～',
      ],
      'zh-CN': ['白色相簿2'],
    };

    const sanitized = sanitizeWorkTitlesI18n(dirtyWa2);
    expect(sanitized).toEqual({
      en: ['WHITE ALBUM2 ～closing chapter～'],
      'zh-CN': ['白色相簿2'],
      aliases: ['WHITE ALBUM2'],
    });
    expect(sanitized.ja).toBeUndefined();

    // Idempotent second pass
    expect(sanitizeWorkTitlesI18n(sanitized)).toEqual(sanitized);

    // Merging ErogameScape pure-Latin ja entry or tilde/case variants never clones into ja or duplicates
    const afterMerge = mergeWorkTitlesI18n(sanitized, [
      { title: 'WHITE ALBUM2', locale: 'ja', namespace: 'erogamescape' },
      { title: 'WHITE ALBUM2 ~closing chapter~', locale: 'ja', namespace: 'erogamescape' },
      { title: 'white album2 ～closing chapter～ ErogameScape -エロゲー批評空間-', namespace: 'erogamescape' },
      { title: '白色相簿2', locale: 'ja', namespace: 'erogamescape' },
      { title: '白色相簿2 - 豆瓣', namespace: 'douban' },
    ]);
    expect(afterMerge).toEqual(sanitized);

    // Tilde & whitespace normalization matches across variants
    expect(normalizeAliasDedupKey('WHITE ALBUM2 ～closing chapter～ ErogameScape -エロゲー批評空間-')).toBe(
      normalizeAliasDedupKey('white album2 ~closing chapter~'),
    );

    // Migrating lone ja Chinese entry when zh-CN arrives keeps single zh-CN entry
    expect(
      mergeTitlesI18n({ ja: ['白色相簿2'] }, [{ title: '白色相簿2', namespace: 'vndb' }]),
    ).toEqual({ 'zh-CN': ['白色相簿2'] });

    // addWorkTitleAlias deduplicates cross-locale & strips dirty suffixes
    const dupEnFromJa = addWorkTitleAlias(sanitized, { title: 'WHITE ALBUM2', locale: 'ja' });
    expect(dupEnFromJa).toMatchObject({ ok: true, duplicate: true, locale: 'aliases' });
    const dupZhFromJa = addWorkTitleAlias(sanitized, { title: '白色相簿2', locale: 'ja' });
    expect(dupZhFromJa).toMatchObject({ ok: true, duplicate: true, locale: 'zh-CN', badge: 'ZH' });
    const pureSite = addWorkTitleAlias(sanitized, { title: 'ErogameScape -エロゲー批評空間-', locale: 'auto' });
    expect(pureSite).toEqual({ ok: false, reason: 'placeholder' });

    // 5-locale localizedWorkTitle & cross-language search work cleanly
    const wa2Work = { primaryTitle: '白色相簿2', titlesI18n: sanitized };
    expect(withDisplayContext({ locale: 'zh-CN' }, () => localizedWorkTitle(wa2Work))).toBe('白色相簿2');
    expect(withDisplayContext({ locale: 'zh-TW' }, () => localizedWorkTitle(wa2Work))).toBe('白色相簿2');
    expect(withDisplayContext({ locale: 'en' }, () => localizedWorkTitle(wa2Work))).toBe('WHITE ALBUM2 ～closing chapter～');
    expect(withDisplayContext({ locale: 'ja' }, () => localizedWorkTitle(wa2Work))).toBe('白色相簿2');
    expect(withDisplayContext({ locale: 'ko' }, () => localizedWorkTitle(wa2Work))).toBe('白色相簿2');

    const allAliases = getAllWorkTitleAliases(wa2Work);
    expect(allAliases).toEqual(['白色相簿2', 'WHITE ALBUM2 ～closing chapter～', 'WHITE ALBUM2']);
    for (const q of ['WHITE ALBUM2', 'white album 2', 'closing chapter', '白色相簿2', '白色相簿']) {
      expect(matchesWorkSearchQuery(allAliases, q)).toBe(true);
    }

    // removeWorkTitleAlias removes cross-locale duplicates cleanly on un-migrated dirty rows
    const removed = removeWorkTitleAlias(dirtyWa2, 'en', 'WHITE ALBUM2 ～closing chapter～');
    expect(removed.removed).toBe(true);
    expect(sanitizeWorkTitlesI18n(removed.next)).toEqual({
      en: ['WHITE ALBUM2'],
      'zh-CN': ['白色相簿2'],
    });
  });

  it('defensively sanitizes and separates Tab 3 display-title chips from Search Aliases even for un-migrated dirty DB rows', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const work = app.store.state.works.frieren;
      work.primaryTitle = '白色相簿2';
      work.titlesI18n = {
        en: ['WHITE ALBUM2 ～closing chapter～', 'WHITE ALBUM2'],
        ja: [
          'WHITE ALBUM2',
          '白色相簿2',
          'WHITE ALBUM2 ～closing chapter～ ErogameScape -エロゲー批評空間-',
          'WHITE ALBUM2 ～closing chapter～',
        ],
        'zh-CN': ['白色相簿2'],
      };

      const html = await (await app.request('/@lin/works/frieren/edit?tab=media')).text();
      const win = new Window({ url: 'http://localhost/@lin/works/frieren/edit?tab=media' });
      try {
        win.document.write(html);
        // Extra non-canonical alias renders cleanly in Search Aliases without dirty site suffixes
        const aliasChips = Array.from(win.document.querySelectorAll('[data-work-existing-aliases] [data-alias-chip]'));
        const renderedAliases = aliasChips.map(chip => ({
          locale: chip.getAttribute('data-alias-locale'),
          title: chip.querySelector('span')?.textContent?.trim(),
        }));
        expect(renderedAliases).toEqual([
          { locale: 'aliases', title: 'WHITE ALBUM2' },
        ]);
        // Canonical localized display titles appear as quick-pick chips under Display Title, not Search Aliases
        const titleChips = Array.from(win.document.querySelectorAll('[data-meta-quick-pick="title"] [data-meta-quick-pick-value]')).map(
          el => el.getAttribute('data-meta-quick-pick-value'),
        );
        expect(titleChips).toContain('WHITE ALBUM2 ～closing chapter～');
        expect(titleChips).toContain('白色相簿2');
        expect(html).not.toContain('エロゲー批評空間');
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });
});
