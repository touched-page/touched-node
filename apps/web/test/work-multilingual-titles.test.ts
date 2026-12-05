import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  createWebApp,
  detectTitleLocale,
  getAllWorkTitleAliases,
  isSyntheticOAuthEmail,
  localizedWorkTitle,
  mergeTitlesI18n,
  resolveWorkOriginalSubtitle,
} from '../src/index.js';
import { withDisplayContext } from '../src/i18n.js';
import { renderLibraryWorkbenchSetup } from '../src/client/library-workbench-setup.js';
import type { ClientScriptConfig } from '../src/client/index.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/i18n-titles-web-');
  const app = createWebApp({ persistFilePath: join(dir, 'state.json'), defaultUserHandle, allowLiveFetch: false });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

const scriptConfig = {
  locale: 'zh-CN',
  currentUserHandle: 'lin',
  i18nStrings: {
    saved: '已保存',
    saveFailed: '保存失败',
    stageCollectedLabel: '已在我的库中',
    stageUncollectedLabel: '收藏到我的库',
    mobCollectedLabel: '已入库',
    sourceNames: {},
  },
} as unknown as ClientScriptConfig;

describe('Automatic Multilingual Work Titles (Web)', () => {
  it('classifies titles by script + namespace and merges aliases immutably with dedupe & cap', () => {
    expect(detectTitleLocale('ランス10')).toBe('ja');
    expect(detectTitleLocale('魔法使いの夜', 'bangumi')).toBe('ja');
    expect(detectTitleLocale('디스코 엘리시움')).toBe('ko');
    expect(detectTitleLocale('十三機兵防衛圏', 'erogamescape')).toBe('ja');
    expect(detectTitleLocale('幽遊白書', 'dlsite')).toBe('ja');
    expect(detectTitleLocale('白色相簿2', 'dlsite')).toBe('zh-CN');
    expect(detectTitleLocale('WHITE ALBUM2 ～closing chapter～', 'erogamescape')).toBe('en');
    expect(detectTitleLocale('兰斯 10', 'bangumi')).toBe('zh-CN');
    expect(detectTitleLocale('極樂迪斯科', 'douban', 'zh-TW')).toBe('zh-TW');
    expect(detectTitleLocale('Rance X', 'vndb')).toBe('en');

    const original = { ja: ['ランス10'] };
    const merged = mergeTitlesI18n(original, [
      { title: 'ランス10', namespace: 'erogamescape' },
      { title: '兰斯 10', namespace: 'bangumi' },
      { title: 'Rance X', namespace: 'vndb' },
      { title: 'rance x', namespace: 'steam' }, // case-insensitive dup
      { title: '   ' },
      { title: 'https://example.com/ignored' },
    ]);
    expect(original).toEqual({ ja: ['ランス10'] }); // never mutates input
    expect(merged).toEqual({ ja: ['ランス10'], 'zh-CN': ['兰斯 10'], en: ['Rance X'] });

    // 1 canonical display title per locale + up to 16 search aliases
    const many = Array.from({ length: 20 }, (_, i) => ({ title: `Alias ${i + 1}`, locale: 'en' }));
    const mergedMany = mergeTitlesI18n({}, many);
    expect(mergedMany.en).toEqual(['Alias 1']);
    expect(mergedMany.aliases).toHaveLength(16);

    const aliases = getAllWorkTitleAliases({
      primaryTitle: 'ランス10',
      titlesI18n: { ja: ['ランス10'], 'zh-CN': ['兰斯 10'], en: ['Rance X'] },
    });
    expect(aliases).toEqual(['ランス10', '兰斯 10', 'Rance X']);
  });

  it('resolves all 5 locales including zh-CN without bypassing titlesI18n and derives subtle original subtitle', () => {
    const rance = {
      primaryTitle: 'ランス10',
      titlesI18n: {
        ja: ['ランス10'],
        'zh-CN': ['兰斯 10'],
        en: ['Rance X'],
      },
    };
    expect(withDisplayContext({ locale: 'zh-CN' }, () => localizedWorkTitle(rance))).toBe('兰斯 10');
    expect(withDisplayContext({ locale: 'zh-TW' }, () => localizedWorkTitle(rance))).toBe('兰斯 10');
    expect(withDisplayContext({ locale: 'en' }, () => localizedWorkTitle(rance))).toBe('Rance X');
    expect(withDisplayContext({ locale: 'ja' }, () => localizedWorkTitle(rance))).toBe('ランス10');
    expect(withDisplayContext({ locale: 'ko' }, () => localizedWorkTitle(rance))).toBe('ランス10');

    expect(resolveWorkOriginalSubtitle(rance, '兰斯 10')).toBe('ランス10');
    expect(resolveWorkOriginalSubtitle(rance, 'Rance X')).toBe('ランス10');
    expect(resolveWorkOriginalSubtitle(rance, 'ランス10')).toBeNull();

    // Chinese primaryTitle with distinct Japanese native title
    const chinesePrimaryWithJa = {
      primaryTitle: '兰斯 10',
      titlesI18n: { 'zh-CN': ['兰斯 10'], ja: ['ランス10'] },
    };
    expect(resolveWorkOriginalSubtitle(chinesePrimaryWithJa, '兰斯 10')).toBe('ランス10');
  });

  it('renders localized title + quiet original-title subtitle on /works/:id across locales and supports cross-language search in /works/search & Client 库', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      app.store.state.works['rance-10'] = {
        id: 'rance-10',
        primaryTitle: 'ランス10',
        titlesI18n: {
          ja: ['ランス10'],
          'zh-CN': ['兰斯 10'],
          en: ['Rance X'],
        },
        category: 'game',
        subtype: 'visual_novel',
        releaseYear: 2018,
        creatorText: 'AliceSoft',
        ratingAverage: '5.0',
        ratingCount: 1,
        sourceRefs: [
          {
            id: 'sr-egs-24567',
            workId: 'rance-10',
            namespace: 'erogamescape',
            label: 'erogamescape',
            externalId: '24567',
            canonicalUrl: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=24567',
            extractedTitle: 'ランス10',
          },
        ],
        topicTags: [],
        impressions: [],
        articles: [],
      };
      app.store.studyFor('lin').states.unshift({
        id: 'st-lin-rance-10',
        workId: 'rance-10',
        workTitle: 'ランス10',
        category: 'game',
        subtype: 'visual_novel',
        systemList: '5',
        status: '',
        statusText: '全结局通关',
        rating: 5,
        summaryNote: '收官之作的气魄无与伦比。',
        tags: [],
        visibility: 'public',
        allowComments: true,
        workUrl: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=24567',
        discussUrl: '/works/rance-10',
        reconsumeCount: 0,
        updatedAt: '2026-11-30',
      });

      // 1. /works/rance-10 in zh-CN shows "兰斯 10" + quiet subtitle "ランス10"
      const zhHtml = await (await app.request('/works/rance-10?hl=zh-CN')).text();
      const zhParsed = parseDoc(zhHtml);
      try {
        expect(zhParsed.doc.querySelector('h1.serif-heading')?.textContent?.trim()).toBe('兰斯 10');
        expect(zhParsed.doc.querySelector('[data-work-original-subtitle]')?.textContent?.trim()).toBe('ランス10');
      } finally {
        zhParsed.close();
      }

      // 2. /works/rance-10 in en shows "Rance X" + quiet subtitle "ランス10"
      const enHtml = await (await app.request('/works/rance-10?hl=en')).text();
      const enParsed = parseDoc(enHtml);
      try {
        expect(enParsed.doc.querySelector('h1.serif-heading')?.textContent?.trim()).toBe('Rance X');
        expect(enParsed.doc.querySelector('[data-work-original-subtitle]')?.textContent?.trim()).toBe('ランス10');
      } finally {
        enParsed.close();
      }

      // 3. /works/rance-10 in ja shows "ランス10" with NO redundant subtitle
      const jaHtml = await (await app.request('/works/rance-10?hl=ja')).text();
      const jaParsed = parseDoc(jaHtml);
      try {
        expect(jaParsed.doc.querySelector('h1.serif-heading')?.textContent?.trim()).toBe('ランス10');
        expect(jaParsed.doc.querySelector('[data-work-original-subtitle]')).toBeNull();
      } finally {
        jaParsed.close();
      }

      // 4. Server /works/search hits rance-10 via Chinese, Japanese, and English queries
      for (const q of ['兰斯', '兰斯10', 'ランス', 'Rance X']) {
        const res = await app.request(`/works/search?q=${encodeURIComponent(q)}`);
        expect(res.status).toBe(200);
        const json = (await res.json()) as { works: Array<{ id: string; title: string }> };
        expect(json.works.some(w => w.id === 'rance-10')).toBe(true);
      }

      // 5. Client 库 PC & Mobile cross-language search matches by alias with 0 network requests
      const libHtml = await (await app.request('/@lin?tab=library&hl=ja')).text();
      const libParsed = parseDoc(libHtml, 'http://localhost/@lin?tab=library&hl=ja');
      try {
        const doc = libParsed.doc;
        const pcItem = doc.querySelector('[data-pn-work-select="rance-10"]')!;
        expect(pcItem.getAttribute('data-pn-aliases')).toContain('兰斯 10');
        expect(pcItem.getAttribute('data-pn-aliases')).toContain('Rance X');

        const mobCard = doc.querySelector('[data-mob-card-work="rance-10"]')!;
        expect(mobCard.getAttribute('data-mob-search')).toContain('兰斯 10');

        const fns = new Function(
          'window',
          'document',
          renderLibraryWorkbenchSetup(scriptConfig) + '\nreturn { applyLibraryFilters, applyMobileStreamFilters };',
        )(libParsed.win, doc) as { applyLibraryFilters: () => void; applyMobileStreamFilters: () => void };

        const pcSearch = doc.querySelector('[data-pn-search]') as unknown as { value: string };
        pcSearch.value = '兰斯';
        fns.applyLibraryFilters();
        expect((pcItem as unknown as HTMLElement).style.display).toBe('');
        const otherItem = doc.querySelector('[data-pn-work-select="disco-elysium"]') as unknown as HTMLElement;
        expect(otherItem.style.display).toBe('none');

        const mobSearch = doc.querySelector('[data-mob-lib-search]') as unknown as { value: string };
        mobSearch.value = 'rance x';
        fns.applyMobileStreamFilters();
        expect((mobCard as unknown as HTMLElement).style.display).toBe('');
        const otherMob = doc.querySelector('[data-mob-card-work="disco-elysium"]') as unknown as HTMLElement;
        expect(otherMob.style.display).toBe('none');
      } finally {
        libParsed.close();
      }
    } finally {
      cleanup();
    }
  });

  it('supports adding aliasTitle on Work Editor Tab 3 and never pre-fills work.coverUrl into customBackdropUrl', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const frieren = app.store.state.works.frieren;
      frieren.backdropUrl = undefined;
      frieren.coverUrl = 'https://lain.bgm.tv/pic/cover/l/13/c5/400602_ZI8Y9.jpg';
      const frierenState = app.store.studyFor('lin').states.find(st => st.workId === 'frieren')!;
      frierenState.customTitle = undefined;
      frierenState.customCoverUrl = undefined;
      frierenState.customBackdropUrl = undefined;
      frierenState.sortTitle = undefined;

      const editHtml = await (await app.request('/@lin/works/frieren/edit?tab=media')).text();
      const parsed = parseDoc(editHtml);
      try {
        const customTitleIn = parsed.doc.querySelector('input[name="customTitle"]') as unknown as { value: string; placeholder: string };
        const coverIn = parsed.doc.querySelector('input[name="customCoverUrl"]') as unknown as { value: string; placeholder: string; getAttribute(k: string): string | null };
        const backdropIn = parsed.doc.querySelector('input[name="customBackdropUrl"]') as unknown as { value: string; placeholder: string; getAttribute(k: string): string | null };
        const aliasIn = parsed.doc.querySelector('input[name="aliasTitle"]') as unknown as { value: string };
        expect(customTitleIn.value).toBe('');
        expect(customTitleIn.placeholder).toContain('葬送的芙莉莲');
        expect(coverIn.value).toBe('');
        expect(coverIn.placeholder).toBe('沿用默认');
        expect(coverIn.getAttribute('data-default-value')).toBe(frieren.coverUrl);
        expect(backdropIn.value).toBe('');
        expect(backdropIn.placeholder).toBe('可选，输入图片网址');
        expect(backdropIn.getAttribute('data-default-value')).toBe('');
        expect(aliasIn.value).toBe('');
      } finally {
        parsed.close();
      }

      // Saving Tab 3 with a new search alias and empty media fields keeps customBackdropUrl undefined and adds search alias without overwriting display locales
      const saveRes = await app.request('/@lin/works/frieren/edit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          activeTab: 'media',
          customTitle: '',
          customCoverUrl: '',
          customBackdropUrl: '',
          aliasTitle: '芙莉莲',
        }),
      });
      expect(saveRes.status).toBe(200);
      expect(frierenState.customBackdropUrl).toBeUndefined();
      expect(frierenState.customCoverUrl).toBeUndefined();
      expect(frieren.titlesI18n.aliases).toContain('芙莉莲');

      // Reloading Tab 3 displays the newly saved search alias quietly
      const reloadedHtml = await (await app.request('/@lin/works/frieren/edit?tab=media')).text();
      expect(reloadedHtml).toContain('data-work-existing-aliases');
      expect(reloadedHtml).toContain('芙莉莲');
    } finally {
      cleanup();
    }
  });

  it('hides synthetic OAuth emails, deduplicates API key scopes, and renders clean RSS & Embeds pills on /settings', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      expect(isSyntheticOAuthEmail('4dxqb81ryp95e5tca71ikps86@privaterelay.linux.do')).toBe(true);
      expect(isSyntheticOAuthEmail('12345+user@users.noreply.github.com')).toBe(true);
      expect(isSyntheticOAuthEmail('uid@oauth.touched.page')).toBe(true);
      expect(isSyntheticOAuthEmail('reader@gmail.com')).toBe(false);

      const profile = app.store.profileFor('lin');
      profile.email = '4dxqb81ryp95e5tca71ikps86hqtbc5u6v4ht8wbqb@privaterelay.linux.do';
      app.store.generateApiKey('Ext Key', ['read:self', 'read:shelf', 'write:log', 'mark:write', 'topics:write'], 'lin');

      const html = await (await app.request('/settings')).text();
      const parsed = parseDoc(html);
      try {
        const emailIn = parsed.doc.querySelector('input[name="email"]') as unknown as { value: string; placeholder: string };
        expect(emailIn.value).toBe('');
        expect(emailIn.placeholder).toContain('可选');
        expect(html).not.toContain('privaterelay.linux.do');

        const scopesEls = Array.from(parsed.doc.querySelectorAll('.tp-key-scopes')).map(el => el.textContent?.trim() || '');
        const extScopes = scopesEls.find(text => text.includes('主题清单')) || '';
        expect(extScopes).toBe('读取空间数据 · 写入评价 · 主题清单');
        expect(extScopes).not.toContain('扩展权限 · 扩展权限');

        const outboundSec = parsed.doc.querySelector('[data-settings-outbound-section]')!;
        expect(outboundSec.querySelector('.tp-sec-title')?.textContent?.trim()).toBe('RSS 与外嵌');
        expect(outboundSec.querySelector('.tp-sec-actions')).toBeNull();
        expect(outboundSec.textContent).not.toContain('</>');
        expect(outboundSec.querySelectorAll('.tp-outbound-pill')).toHaveLength(3);
      } finally {
        parsed.close();
      }

      // Submitting /settings/profile with blank email preserves existing synthetic DB email cleanly
      const saveRes = await app.request('/settings/profile', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ displayName: '林深', email: '' }),
      });
      expect(saveRes.status).toBe(200);
      expect(app.store.profileFor('lin').email).toBe('4dxqb81ryp95e5tca71ikps86hqtbc5u6v4ht8wbqb@privaterelay.linux.do');
    } finally {
      cleanup();
    }
  });
});
