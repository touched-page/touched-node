import { describe, expect, it, vi } from 'vitest';
import {
  Window,
  type HTMLButtonElement as HappyButton,
  type HTMLElement as HappyElement,
  type HTMLImageElement as HappyImg,
  type HTMLInputElement as HappyInput,
  type HTMLSelectElement as HappySelect,
} from 'happy-dom';
import {
  addWorkSearchAlias,
  createWebApp,
  getAllWorkTitleAliases,
  getAppJs,
  getWorkDisplayTitles,
  getWorkSearchAliases,
  localizedWorkTitle,
  matchesWorkSearchQuery,
  mergeTitlesI18n,
  setCanonicalDisplayTitle,
  WORK_SEARCH_ALIASES_CAP,
  type DemoWork,
  type WorkEditCommunityCandidates,
} from '../src/index.js';
import { withDisplayContext } from '../src/i18n.js';
import type { RenderDisplayContext } from '../src/layout.js';
import { GLOBAL_STUDY_CSS } from '../src/styles/index.js';
import {
  extractSourceMetadataCandidates,
  renderMetaQuickPickChips,
  type SourceRefWithMeta,
} from '../src/views/work-edit-quick-pick.js';
import {
  renderWorkEditAliasField,
  renderWorkEditBackdropPicker,
} from '../src/views/work-edit-sections.js';
import { collectWorkSourceBackdrops, type SourceRefWithCover } from '../src/views/work-edit-sources.js';

const EMOJI_RE = /\p{Extended_Pictographic}/u;

const mkRef = (
  id: string,
  ns: SourceRefWithCover['namespace'],
  url: string,
  extra: Partial<SourceRefWithMeta> = {},
): SourceRefWithMeta => ({
  id,
  workId: 'test-work',
  namespace: ns,
  label: ns,
  externalId: id,
  canonicalUrl: url,
  extractedTitle: 'WHITE ALBUM2',
  ...extra,
});

const mkWork = (sourceRefs: SourceRefWithMeta[], overrides: Partial<DemoWork> = {}): DemoWork => ({
  id: 'test-work',
  primaryTitle: '白色相簿2',
  titlesI18n: { 'zh-CN': ['白色相簿2'], en: ['WHITE ALBUM2'] },
  category: 'game',
  subtype: 'visual_novel',
  releaseYear: 2011,
  creatorText: 'Leaf',
  coverUrl: sourceRefs[0]?.extractedCoverUrl ?? undefined,
  backdropUrl: sourceRefs[0]?.extractedBackdropUrl ?? undefined,
  isNsfw: false,
  ratingAverage: '',
  ratingCount: 0,
  sourceRefs,
  topicTags: [],
  impressions: [],
  articles: [],
  ...overrides,
});

const mkDisplay = (overrides: Partial<RenderDisplayContext> = {}): RenderDisplayContext => ({
  locale: 'zh-CN',
  viewer: null,
  avatars: {},
  nsfwMode: 'blur',
  ...overrides,
});

function mountEditPage(html: string, url: string) {
  const win = new Window({ url });
  win.document.documentElement.innerHTML = html;
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

function runInlineClientScript(win: Window, fetchImpl?: typeof fetch) {
  const doc = win.document;
  const scripts = doc.querySelectorAll('script');
  const lastScript = scripts[scripts.length - 1];
  const script = lastScript?.getAttribute('src')?.startsWith('/assets/app.')
    ? getAppJs()
    : (lastScript?.textContent ?? '');
  new Function(
    'window', 'document', 'location', 'history', 'localStorage', 'sessionStorage', 'fetch',
    'requestAnimationFrame', 'getComputedStyle', 'Event', 'CustomEvent', 'URL', 'URLSearchParams', 'queueMicrotask',
    script,
  )(
    win, doc, win.location, win.history, win.localStorage, win.sessionStorage, fetchImpl ?? vi.fn(),
    (cb: FrameRequestCallback) => { cb(0); return 0; }, win.getComputedStyle.bind(win),
    win.Event, win.CustomEvent, URL, URLSearchParams, queueMicrotask,
  );
}

describe('Wave 46 — Separated Localized Display Titles vs Search Aliases & Tab 3 Candidate Pool', () => {
  it('strictly separates localized display titles from search aliases and never lets search aliases overwrite localizedWorkTitle', () => {
    // Work with only zh-CN display title + user search aliases (English & Chinese abbreviations)
    let titles: Record<string, string[]> = { 'zh-CN': ['白色相簿2'] };
    const r1 = addWorkSearchAlias(titles, { title: 'WA2', primaryTitle: '白色相簿2' });
    expect(r1).toMatchObject({ ok: true, duplicate: false, locale: 'aliases', badge: '', title: 'WA2' });
    if (!r1.ok) return;
    titles = r1.next;

    const r2 = addWorkSearchAlias(titles, { title: '白2', primaryTitle: '白色相簿2' });
    expect(r2).toMatchObject({ ok: true, duplicate: false, locale: 'aliases', title: '白2' });
    if (!r2.ok) return;
    titles = r2.next;

    // NFKC duplicate detection (full-width ＷＡ２ matches WA2)
    const dupFullWidth = addWorkSearchAlias(titles, { title: 'ＷＡ２', primaryTitle: '白色相簿2' });
    expect(dupFullWidth).toMatchObject({ ok: true, duplicate: true, title: 'WA2' });

    expect(titles.en).toBeUndefined();
    expect(titles['zh-CN']).toEqual(['白色相簿2']);
    expect(getWorkSearchAliases(titles)).toEqual(['WA2', '白2']);
    expect(getWorkDisplayTitles(titles)).toEqual([{ locale: 'zh-CN', title: '白色相簿2' }]);

    // localizedWorkTitle NEVER picks search aliases in ANY locale (even when en has no display title!)
    const workLike = { primaryTitle: '白色相簿2', titlesI18n: titles };
    for (const loc of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'aliases']) {
      expect(localizedWorkTitle(workLike, loc)).toBe('白色相簿2');
    }
    // Even if primaryTitle were a raw source key, localizedWorkTitle skips `aliases`
    expect(localizedWorkTitle({ primaryTitle: 'steam:123', titlesI18n: { aliases: ['WA2'] } }, 'en')).toBe('steam:123');

    // Search recall includes both display titles AND search aliases (including NFKC)
    const searchable = getAllWorkTitleAliases(workLike);
    expect(searchable).toEqual(['白色相簿2', 'WA2', '白2']);
    expect(matchesWorkSearchQuery(searchable, 'wa2')).toBe(true);
    expect(matchesWorkSearchQuery(searchable, 'ＷＡ２')).toBe(true);
    expect(matchesWorkSearchQuery(searchable, '白2')).toBe(true);

    // Official extra titles beyond 1 canonical title per locale automatically overflow into `aliases`
    const mergedOfficial = mergeTitlesI18n(titles, [
      { title: 'WHITE ALBUM2', locale: 'en' },
      { title: 'WHITE ALBUM2 Closing Chapter', locale: 'en' },
      { title: 'ホワイトアルバム2', locale: 'ja' },
    ]);
    expect(mergedOfficial.en).toEqual(['WHITE ALBUM2']);
    expect(mergedOfficial.ja).toEqual(['ホワイトアルバム2']);
    expect(mergedOfficial.aliases).toEqual(['WHITE ALBUM2 Closing Chapter', 'WA2', '白2']);
    expect(localizedWorkTitle({ primaryTitle: '白色相簿2', titlesI18n: mergedOfficial }, 'en')).toBe('WHITE ALBUM2');

    // setCanonicalDisplayTitle promotes new consensus title for its locale and demotes prior canonical title to `aliases`
    const promoted = setCanonicalDisplayTitle(mergedOfficial, '白色相簿 2');
    expect(promoted['zh-CN']).toEqual(['白色相簿 2']);
    expect(promoted.aliases).toContain('白色相簿2');
    expect(promoted.en).toEqual(['WHITE ALBUM2']);

    // Enforces 16 search alias cap per work
    let capped: Record<string, string[]> = { 'zh-CN': ['测试作品'] };
    for (let i = 1; i <= WORK_SEARCH_ALIASES_CAP; i++) {
      const addRes = addWorkSearchAlias(capped, { title: `别名${i}` });
      expect(addRes.ok).toBe(true);
      if (addRes.ok) capped = addRes.next;
    }
    expect(addWorkSearchAlias(capped, { title: '别名17' })).toEqual({ ok: false, reason: 'cap_exceeded' });
  });

  it('merges badges onto one chip when multiple sources agree, hides rows with <= 1 distinct value, and renders anonymous community chips on short/discrete fields only', () => {
    // 1. All sources agree on creator & year & category -> zero chip clutter!
    const agreeingRefs: SourceRefWithMeta[] = [
      mkRef('sr-1', 'steam', 'https://store.steampowered.com/app/632470/', {
        extractedTitle: 'Disco Elysium',
        extractedCategory: 'game',
        extractedSubtype: 'rpg',
        extractedCreator: 'ZA/UM',
        extractedReleaseYear: 2019,
      }),
      mkRef('sr-2', 'vndb', 'https://vndb.org/v1', {
        extractedTitle: 'Disco Elysium',
        extractedCategory: 'game',
        extractedSubtype: 'rpg',
        extractedCreator: 'za/um',
        extractedReleaseYear: 2019,
      }),
    ];
    const agreeWork = mkWork(agreeingRefs, {
      primaryTitle: 'Disco Elysium',
      titlesI18n: { en: ['Disco Elysium'] },
      category: 'game',
      subtype: 'rpg',
      creatorText: 'ZA/UM',
      releaseYear: 2019,
    });
    const hiddenAll = withDisplayContext(mkDisplay(), () =>
      extractSourceMetadataCandidates(agreeingRefs, agreeWork),
    );
    expect(hiddenAll.title).toEqual([]);
    expect(hiddenAll.category).toEqual([]);
    expect(hiddenAll.subtype).toEqual([]);
    expect(hiddenAll.creator).toEqual([]);
    expect(hiddenAll.releaseYear).toEqual([]);

    // 2. Multiple sources disagree on creator -> merged badge [Steam][VN] ZA/UM + [BGM] Studio ZA/UM
    const mixedRefs: SourceRefWithMeta[] = [
      ...agreeingRefs,
      mkRef('sr-3', 'bangumi', 'https://bgm.tv/subject/292970', {
        extractedTitle: '极乐迪斯科',
        extractedLocalizedTitles: { 'zh-CN': ['极乐迪斯科'], ja: ['ディスコ エリジウム'] },
        extractedCategory: 'game',
        extractedSubtype: 'adventure',
        extractedCreator: 'Studio ZA/UM',
        extractedReleaseYear: 2021,
      }),
    ];
    const community: WorkEditCommunityCandidates = {
      title: ['极乐迪斯科：最终剪辑版'],
      category: ['book'],
      subtype: ['visual_novel'],
      releaseYear: [2020],
      searchAliases: ['DE'],
    };

    const extracted = withDisplayContext(mkDisplay(), () =>
      extractSourceMetadataCandidates(mixedRefs, agreeWork, { communityCandidates: community }),
    );
    // Creator merges Steam + VNDB onto one chip alongside Bangumi, with ZERO community chips
    expect(extracted.creator).toHaveLength(2);
    expect(extracted.creator[0].value).toBe('ZA/UM');
    expect(extracted.creator[0].sources.map(s => s.namespace)).toEqual(['steam', 'vndb']);
    expect(extracted.creator[1].value).toBe('Studio ZA/UM');
    expect(extracted.creator.every(c => c.kind === 'source')).toBe(true);

    // Title surfaces source localized titles + calm community title chip
    expect(extracted.title.map(c => c.value)).toEqual([
      'Disco Elysium',
      '极乐迪斯科',
      'ディスコ エリジウム',
      '极乐迪斯科：最终剪辑版',
    ]);
    expect(extracted.title[0].sources.map(s => s.namespace)).toEqual(['steam', 'vndb']);
    expect(extracted.title[3].kind).toBe('community');

    // Category, subtype, releaseYear include both merged sources and calm community chips
    expect(extracted.category.map(c => c.value)).toEqual(['game', 'book']);
    expect(extracted.category[0].sources.map(s => s.namespace)).toEqual(['steam', 'vndb', 'bangumi']);
    expect(extracted.category[1].kind).toBe('community');
    expect(extracted.subtype.map(c => c.value)).toEqual(['rpg', 'adventure', 'visual_novel']);
    expect(extracted.releaseYear.map(c => c.value)).toEqual(['2019', '2021', '2020']);

    // Verify rendered HTML across all 5 locales: calm badge, zero emojis, zero vote counts, merged SVGs
    const expectedCommunityBadges = {
      'zh-CN': '社区', 'zh-TW': '社群', ja: 'コミュニティ', ko: '커뮤니티', en: 'Community',
    };
    for (const [locale, badgeText] of Object.entries(expectedCommunityBadges)) {
      const titleHtml = withDisplayContext(mkDisplay({ locale }), () =>
        renderMetaQuickPickChips('title', extracted.title, '极乐迪斯科：最终剪辑版'),
      );
      expect(titleHtml).toContain(badgeText);
      expect(titleHtml).toContain('data-meta-quick-pick-source="community"');
      expect(EMOJI_RE.test(titleHtml)).toBe(false);
      const win = new Window();
      try {
        win.document.body.innerHTML = titleHtml;
        const firstChipSvgs = win.document.querySelectorAll('[data-meta-quick-pick-value="Disco Elysium"] svg');
        expect(firstChipSvgs).toHaveLength(2);
        const commChip = win.document.querySelector('[data-meta-quick-pick-source="community"]')!;
        expect(commChip.classList.contains('is-active')).toBe(true);
        expect(commChip.getAttribute('aria-pressed')).toBe('true');
      } finally {
        win.happyDOM.close();
      }
    }
  });

  it('renders 16:9 Backdrop Picker without visual dedup, enforces NSFW Option A, and supports interactive selection, reset & dynamic source sync', async () => {
    const bd1 = 'https://shared.fastly.steamstatic.com/bd-steam.jpg';
    const bd2 = 'https://image.tmdb.org/t/p/original/bd-tmdb.jpg';
    const bdNsfw = 'https://img9.doubanio.com/view/photo/l/public/bd-nsfw.jpg';

    // Byte-identical URL deduped -> < 2 hides picker; 2 distinct URLs -> both kept without visual dedup
    const sameRefs = [
      mkRef('sr-1', 'steam', 'https://store.steampowered.com/app/1/', { extractedBackdropUrl: bd1 }),
      mkRef('sr-2', 'bangumi', 'https://bgm.tv/subject/1', { extractedBackdropUrl: `  ${bd1}  ` }),
    ];
    expect(collectWorkSourceBackdrops(sameRefs)).toHaveLength(1);
    expect(withDisplayContext(mkDisplay(), () => renderWorkEditBackdropPicker({ work: mkWork(sameRefs) }))).toBe('');

    const distinctRefs = [
      mkRef('sr-1', 'steam', 'https://store.steampowered.com/app/1/', { extractedBackdropUrl: bd1 }),
      mkRef('sr-2', 'imdb', 'https://www.imdb.com/title/tt0133093/', { extractedBackdropUrl: bd2 }),
      mkRef('sr-3', 'douban', 'https://movie.douban.com/subject/1291843/', { extractedBackdropUrl: bdNsfw, isNsfw: true }),
    ];
    // Safe target hides NSFW source backdrop; shows the 2 safe backdrops
    const safeHtml = withDisplayContext(mkDisplay({ nsfwMode: 'blur' }), () =>
      renderWorkEditBackdropPicker({ work: mkWork(distinctRefs, { backdropUrl: bd1 }), effectiveNsfw: false, coverNoProxy: false }),
    );
    expect(safeHtml).toContain('来源背景图');
    expect(safeHtml).toContain(bd1);
    expect(safeHtml).toContain(bd2);
    expect(safeHtml).not.toContain(bdNsfw);

    // NSFW target renders all 3 with data-no-proxy="1", zero /api/proxy/image, and blur in blur mode
    const nsfwHtml = withDisplayContext(mkDisplay({ nsfwMode: 'blur' }), () =>
      renderWorkEditBackdropPicker({ work: mkWork(distinctRefs, { isNsfw: true, backdropUrl: bd1 }), effectiveNsfw: true, coverNoProxy: true }),
    );
    const nsfwWin = new Window();
    try {
      nsfwWin.document.body.innerHTML = nsfwHtml;
      const cards = Array.from(nsfwWin.document.querySelectorAll('[data-backdrop-picker-option]'));
      expect(cards).toHaveLength(3);
      for (const card of cards) {
        const img = card.querySelector('img')!;
        expect(img.getAttribute('data-no-proxy')).toBe('1');
        expect(img.getAttribute('data-nsfw-img')).toBe('1');
        expect(img.getAttribute('src')).not.toContain('/api/proxy/image');
        expect(card.querySelector('[data-backdrop-pick-thumb]')?.classList.contains('is-nsfw-blurred')).toBe(true);
      }
    } finally {
      nsfwWin.happyDOM.close();
    }

    // Full interactive E2E in HappyDOM: click backdrop card -> fills input & marks dirty -> reset clears
    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });
    const work = app.store.state.works['disco-elysium'];
    work.isNsfw = false;
    work.backdropUrl = bd1;
    work.sourceRefs = [
      { ...work.sourceRefs[0], extractedBackdropUrl: bd1 },
      { ...work.sourceRefs[1], extractedBackdropUrl: bd2 },
    ];
    app.store.studyFor('lin').states.find(s => s.workId === 'disco-elysium')!.customBackdropUrl = undefined;

    const html = await (await app.request('/@lin/works/disco-elysium/edit?tab=media')).text();
    const { win, doc, close } = mountEditPage(html, 'http://localhost/@lin/works/disco-elysium/edit?tab=media');
    try {
      runInlineClientScript(win);
      const panel = doc.querySelector('[data-work-edit-panel="media"]') as unknown as HappyElement;
      const bdIn = doc.querySelector('[data-edit-backdrop-input]') as unknown as HappyInput;
      const cards = Array.from(doc.querySelectorAll('[data-backdrop-picker-option]')) as unknown as HappyButton[];
      expect(cards).toHaveLength(2);
      expect(cards[0].classList.contains('is-selected')).toBe(true);

      cards[1].click();
      expect(bdIn.value).toBe(bd2);
      expect(cards[1].classList.contains('is-selected')).toBe(true);
      expect(cards[1].getAttribute('aria-pressed')).toBe('true');
      expect(panel.getAttribute('data-panel-dirty')).toBe('true');

      const resetBtn = bdIn.closest('.pn-edit-input-with-reset')?.querySelector('[data-reset-field-btn]') as unknown as HappyButton;
      resetBtn.click();
      expect(bdIn.value).toBe('');
      expect(cards[0].classList.contains('is-selected')).toBe(true);
      expect(panel.getAttribute('data-panel-dirty')).toBeNull();
    } finally {
      await close();
    }

    expect(GLOBAL_STUDY_CSS).toContain('.pn-backdrop-pick-card');
    expect(GLOBAL_STUDY_CSS).toContain('width: 96px; height: 54px;');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-meta-community-badge');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .pn-meta-community-badge');
  });

  it('supports 1-click adoption of anonymous community search alias chips via AJAX without dirtying the form', async () => {
    const work = mkWork([], {
      id: 'wa2',
      primaryTitle: '白色相簿2',
      titlesI18n: { 'zh-CN': ['白色相簿2'], en: ['WHITE ALBUM2'], aliases: ['白2'] },
    });
    const html = withDisplayContext(mkDisplay({ locale: 'zh-CN' }), () =>
      renderWorkEditAliasField({
        handle: 'lin',
        work,
        canManageGlobalMeta: false,
        ownerSearchAliasKeys: ['白2'],
        communitySearchAliases: ['WA2', '白2'],
      }),
    );
    expect(html).toContain('搜索别名');
    expect(html).toContain('仅用于搜索与去重匹配，不改变作品显示标题。');
    expect(html).not.toContain('译名或别名');

    const win = new Window({ url: 'http://localhost/@lin/works/wa2/edit?tab=media' });
    try {
      win.document.body.innerHTML = `<form data-work-edit-form><section data-work-edit-panel="media">${html}</section></form>`;
      // Already-adopted '白2' is hidden from community chips; 'WA2' renders as calm community chip
      const adoptBtns = Array.from(win.document.querySelectorAll('[data-community-alias-adopt]')) as unknown as HappyButton[];
      expect(adoptBtns).toHaveLength(1);
      expect(adoptBtns[0].getAttribute('data-community-alias-adopt')).toBe('WA2');
      // Owner's own '白2' has a remove button even though canManageGlobalMeta is false!
      expect(win.document.querySelector('[data-work-alias-delete][data-alias-title="白2"]')).not.toBeNull();

      const fetchMock = vi.fn(async () => new Response(
        JSON.stringify({ ok: true, locale: 'aliases', badge: '', title: 'WA2', duplicate: false, message: '已添加搜索别名' }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ));
      new Function(
        'window', 'document', 'location', 'history', 'localStorage', 'sessionStorage', 'fetch',
        'requestAnimationFrame', 'getComputedStyle', 'Event', 'CustomEvent', 'URL', 'URLSearchParams', 'queueMicrotask',
        getAppJs(),
      )(
        win, win.document, win.location, win.history, win.localStorage, win.sessionStorage, fetchMock,
        (cb: FrameRequestCallback) => { cb(0); return 0; }, win.getComputedStyle.bind(win),
        win.Event, win.CustomEvent, URL, URLSearchParams, queueMicrotask,
      );

      adoptBtns[0].click();
      await new Promise(r => setTimeout(r, 15));

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(win.document.querySelector('[data-alias-community-pick]')).toBeNull();
      expect(win.document.querySelector('[data-work-alias-delete][data-alias-title="WA2"]')).not.toBeNull();
      expect(win.document.querySelector('[data-work-edit-panel="media"]')?.getAttribute('data-panel-dirty')).toBeNull();
    } finally {
      await win.happyDOM.close();
    }
  });
});
