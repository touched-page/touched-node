import { describe, expect, it, vi } from 'vitest';
import {
  Window,
  type HTMLButtonElement as HappyButton,
  type HTMLElement as HappyElement,
  type HTMLInputElement as HappyInput,
  type HTMLSelectElement as HappySelect,
  type HTMLTextAreaElement as HappyTextarea,
} from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS, type CreateWebAppOptions } from '../src/index.js';
import { extractSourceMetadataCandidates } from '../src/views/work-edit-quick-pick.js';

function createIsolatedApp(opts: Partial<CreateWebAppOptions> = {}) {
  const dir = mkdtempSync('/tmp/opencode/wave13-lane-b-');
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

describe('Wave 13 — Lane B: Shared WorkEditor, Multi-Source Quick-Pick, Following Empty Copy & Exact-Match Search Boost', () => {
  it('1. Shared WorkEditor Edit Mode: 2-item pill (库 编辑), card-bar inline tabs, right-aligned saved toast, and current-pill dirty guard', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const html = await (await app.request('/@lin/works/disco-elysium/edit?tab=media&saved=1')).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/@lin/works/disco-elysium/edit?tab=media&saved=1');
      try {
        // 2-item top pill
        const pillItems = Array.from(doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
        expect(pillItems.map(el => el.textContent?.trim())).toEqual(['库', '编辑']);
        expect(pillItems[1].getAttribute('aria-current')).toBe('page');
        expect(pillItems[1].getAttribute('href')).toBe('/@lin/works/disco-elysium/edit');

        // Card-bar left holds tabs; card-bar right holds saved toast + save button
        const leftBar = doc.querySelector('.pn-edit-card-bar-left')!;
        const rightBar = doc.querySelector('.pn-edit-card-bar-right')!;
        expect(leftBar.querySelector('[data-work-edit-saved]')).toBeNull();
        expect(rightBar.querySelector('[data-work-edit-saved]')).not.toBeNull();
        const tabs = Array.from(leftBar.querySelectorAll('[role="tab"][data-work-edit-tab]'));
        expect(tabs.map(el => el.getAttribute('data-work-edit-tab'))).toEqual(['general', 'curation', 'media']);
        expect(tabs[2].classList.contains('is-active')).toBe(true);
        expect(tabs[2].getAttribute('aria-selected')).toBe('true');
        expect((doc.querySelector('[data-work-edit-panel="media"]') as HappyElement).hidden).toBe(false);

        // Dirtying form: clicking active 编辑 pill must NOT open leave dialog; clicking 库 pill MUST open leave dialog
        const titleIn = doc.querySelector('input[name="customTitle"]') as HappyInput;
        titleIn.value = '极乐迪斯科 终极版';
        titleIn.dispatchEvent(new win.Event('input', { bubbles: true }));
        expect(tabs[2].classList.contains('is-dirty')).toBe(true);
        expect((rightBar.querySelector('[data-work-edit-saved]') as HappyElement).hidden).toBe(true);

        const editPill = doc.querySelector('[data-work-edit-pill-current]') as HappyElement;
        editPill.click();
        expect(doc.getElementById('pn-edit-confirm-dialog')?.hasAttribute('open')).toBe(false);

        const returnPill = doc.querySelector('[data-pill-return-link="work-edit"]') as HappyElement;
        returnPill.click();
        expect(doc.getElementById('pn-edit-confirm-dialog')?.hasAttribute('open')).toBe(true);
      } finally {
        await close();
      }

      // Unified stylesheet tokens for card-bar tabs, sticky desktop bar, create width, mobile pairs, checklist & quick-pick chips
      expect(GLOBAL_STUDY_CSS).toContain('.tp-works-search-page[data-ws-active-tab="create"]');
      expect(GLOBAL_STUDY_CSS).toContain('.pn-edit-card-tabs');
      expect(GLOBAL_STUDY_CSS).toContain('position: sticky; top: 64px; z-index: 20;');
      expect(GLOBAL_STUDY_CSS).toContain('.pn-create-pair-equal');
      expect(GLOBAL_STUDY_CSS).toContain('grid-template-columns: minmax(0, 1fr) 96px;');
      expect(GLOBAL_STUDY_CSS).toContain('.pn-create-checklist');
      expect(GLOBAL_STUDY_CSS).toContain('.pn-meta-quick-chip');
      expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .pn-meta-quick-chip');
    } finally {
      cleanup();
    }
  });

  it('2. Shared WorkEditor Create Mode (?mode=create & ?tab=create): disabled CTA until title+mediaType, live preview, checklist, full-field submit & persistence', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const linStudy = app.store.studyFor('lin');
      linStudy.topics = [
        { id: 'tp-scifi', title: '科幻必看', description: '', visibility: 'public', items: [] },
      ];
      linStudy.states[0].tags = ['神作叙事', '硬科幻'];
      app.store.save();

      // Accepts ?mode=create as well as ?tab=create, plus ?sourceUrl=...
      const modeHtml = await (
        await app.request('/works/search?mode=create&q=%E8%AF%A1%E7%A7%98%E4%B9%8B%E4%B8%BB&sourceUrl=https%3A%2F%2Fbook.qidian.com%2Finfo%2F1010868264%2F', {
          headers: { accept: 'text/html' },
        })
      ).text();
      const prefilled = parseDoc(modeHtml, 'http://localhost/works/search?mode=create&q=%E8%AF%A1%E7%A7%98%E4%B9%8B%E4%B8%BB');
      try {
        expect(prefilled.doc.querySelector('[data-works-search-page]')?.getAttribute('data-ws-active-tab')).toBe('create');
        const createPanel = prefilled.doc.querySelector('[data-ws-panel="create"]') as HappyElement;
        expect(createPanel.hidden).toBe(false);
        expect((createPanel.querySelector('[data-add-work-title-input]') as HappyInput).value).toBe('诡秘之主');
        expect((createPanel.querySelector('input[name="sourceUrl"]') as HappyInput).value).toBe('https://book.qidian.com/info/1010868264/');
        // Title prefilled -> title checklist done, mediaType unselected -> submit still disabled, missing hint says 还差：类型
        expect(createPanel.querySelector('[data-req-item="title"]')?.classList.contains('is-done')).toBe(true);
        expect(createPanel.querySelector('[data-req-item="mediaType"]')?.classList.contains('is-done')).toBe(false);
        expect((createPanel.querySelector('[data-create-missing-hint]') as HappyElement).textContent?.trim()).toBe('还差：类型');
        expect((createPanel.querySelector('[data-add-work-submit]') as HappyButton).disabled).toBe(true);
      } finally {
        await prefilled.close();
      }

      // Fresh ?tab=create interactive flow across all 3 tabs + full-field POST /works/create
      const html = await (await app.request('/works/search?tab=create&from=library', { headers: { accept: 'text/html' } })).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/works/search?tab=create&from=library');
      try {
        const form = doc.querySelector('[data-add-work-create-form]') as HappyElement;
        const cardTabs = Array.from(form.querySelectorAll('.pn-edit-card-bar [role="tab"][data-work-edit-tab]'));
        expect(cardTabs.map(el => el.getAttribute('data-work-edit-tab'))).toEqual(['media', 'general', 'curation']);
        expect(cardTabs.map(el => el.textContent?.trim())).toEqual(['基本信息', '评价', '主题']);

        const titleIn = form.querySelector('[data-add-work-title-input]') as HappyInput;
        const mediaSel = form.querySelector('[data-create-media-select]') as HappySelect;
        const subSel = form.querySelector('[data-edit-custom-subtype-select]') as HappySelect;
        const creatorIn = form.querySelector('input[name="creatorText"]') as HappyInput;
        const yearIn = form.querySelector('input[name="releaseYear"]') as HappyInput;
        const coverIn = form.querySelector('input[name="coverUrl"]') as HappyInput;
        const backdropIn = form.querySelector('input[name="backdropUrl"]') as HappyInput;
        const origTitleIn = form.querySelector('input[name="originalTitle"]') as HappyInput;
        const nsfwSel = form.querySelector('select[name="isNsfw"]') as HappySelect;
        const submitBtn = form.querySelector('[data-add-work-submit]') as HappyButton;
        const reqDot = form.querySelector('[data-create-req-dot]') as HappyElement;
        const missingHint = form.querySelector('[data-create-missing-hint]') as HappyElement;

        // Initial state: mediaType unselected, submit disabled, missing both title & type
        expect(mediaSel.value).toBe('');
        expect(submitBtn.disabled).toBe(true);
        expect(reqDot.hidden).toBe(false);
        expect(missingHint.textContent?.trim()).toBe('还差：名称、类型');
        expect(form.querySelector('[data-edit-title-text]')?.textContent?.trim()).toBe('未命名作品');
        expect(form.querySelector('[data-create-source-url-hint]')?.textContent?.trim()).toBe(
          '填写权威站点链接可进入全站作品库；留空则仅保存在个人库。',
        );

        // Type title -> live preview updates (including editorial fallback poster SVG!), still disabled until mediaType chosen
        titleIn.value = '球状闪电';
        titleIn.dispatchEvent(new win.Event('input', { bubbles: true }));
        expect(form.querySelector('[data-edit-title-text]')?.textContent?.trim()).toBe('球状闪电');
        expect(decodeURIComponent(form.querySelector('#pn-edit-cover-preview')?.getAttribute('src') || '')).toContain('球状闪电');
        expect(form.querySelector('[data-req-item="title"]')?.classList.contains('is-done')).toBe(true);
        expect(missingHint.textContent?.trim()).toBe('还差：类型');
        expect(submitBtn.disabled).toBe(true);

        // Select mediaType = book -> checklist completes, submit enables, subtype presets rebuild, fallback poster updates to BOOK, live meta updates
        mediaSel.value = 'book';
        mediaSel.dispatchEvent(new win.Event('change', { bubbles: true }));
        expect(form.querySelector('[data-req-item="mediaType"]')?.classList.contains('is-done')).toBe(true);
        expect(reqDot.hidden).toBe(true);
        expect(missingHint.hidden).toBe(true);
        expect(submitBtn.disabled).toBe(false);
        expect(decodeURIComponent(form.querySelector('#pn-edit-cover-preview')?.getAttribute('src') || '')).toContain('>BOOK<');
        expect(form.querySelector('.pn-create-pair-equal')).not.toBeNull();
        expect(form.querySelector('.pn-create-pair-year')).not.toBeNull();
        expect((form.querySelector('input[name="sourceUrl"]')?.getAttribute('placeholder') || '').length).toBeLessThanOrEqual(42);
        expect(Array.from(subSel.options).map(o => o.value)).toContain('novel');

        subSel.value = 'novel';
        subSel.dispatchEvent(new win.Event('change', { bubbles: true }));
        creatorIn.value = '刘慈欣';
        creatorIn.dispatchEvent(new win.Event('input', { bubbles: true }));
        yearIn.value = '2004';
        yearIn.dispatchEvent(new win.Event('input', { bubbles: true }));
        coverIn.value = 'https://cdn.example/ball-lightning-cover.jpg';
        coverIn.dispatchEvent(new win.Event('input', { bubbles: true }));
        backdropIn.value = 'https://cdn.example/ball-lightning-bg.jpg';
        origTitleIn.value = 'Ball Lightning';
        nsfwSel.value = 'false';

        expect(form.querySelector('[data-edit-meta-preview]')?.textContent).toContain('刘慈欣');
        expect(form.querySelector('[data-edit-meta-preview]')?.textContent).toContain('2004');
        expect(form.querySelector('#pn-edit-cover-preview')?.getAttribute('src')).toBe('https://cdn.example/ball-lightning-cover.jpg');

        // Switch to 评价 tab (no unsaved-changes confirm dialog in create mode!)
        (cardTabs[1] as HappyElement).click();
        expect((form.querySelector('[data-work-edit-panel="general"]') as HappyElement).hidden).toBe(false);
        expect((form.querySelector('[data-work-edit-panel="media"]') as HappyElement).hidden).toBe(true);
        const tier5Radio = form.querySelector('input[name="rating"][value="5"]') as HappyInput;
        tier5Radio.checked = true;
        tier5Radio.dispatchEvent(new win.Event('change', { bubbles: true }));
        const statusIn = form.querySelector('input[name="statusText"]') as HappyInput;
        statusIn.value = '已读完';
        statusIn.dispatchEvent(new win.Event('input', { bubbles: true }));
        const noteIn = form.querySelector('textarea[name="note"]') as HappyTextarea;
        noteIn.value = '宏电子设定很有意思。';
        const privRadio = form.querySelector('input[name="visibility"][value="private"]') as HappyInput;
        privRadio.checked = true;
        privRadio.dispatchEvent(new win.Event('change', { bubbles: true }));
        expect(form.querySelector('#pn-edit-tier-preview')?.getAttribute('data-tier')).toBe('5');
        expect(form.querySelector('#pn-edit-status-preview')?.textContent).toBe('已读完');
        expect(form.querySelector('[data-create-vis-preview]')?.textContent?.trim()).toBe('私密');

        // Switch to 主题 tab -> pick existing topic suggestion + existing personal #tag suggestion
        (cardTabs[2] as HappyElement).click();
        expect((form.querySelector('[data-work-edit-panel="curation"]') as HappyElement).hidden).toBe(false);
        const topicSug = form.querySelector('[data-toggle-tag-sug="科幻必看"]') as HappyButton;
        expect(topicSug).not.toBeNull();
        topicSug.click();
        const topicScoreSel = form.querySelector('select[name="topicScore_tp-scifi"]') as HappySelect;
        topicScoreSel.value = '5';
        const topicNoteIn = form.querySelector('input[name="topicNote_tp-scifi"]') as HappyInput;
        topicNoteIn.value = '中国科幻里程碑';
        const tagSug = form.querySelector('[data-toggle-personal-tag-sug="硬科幻"]') as HappyButton;
        expect(tagSug).not.toBeNull();
        tagSug.click();

        // Submit to real app.request('/works/create') and verify complete persistence!
        let postedPayload: Record<string, unknown> | null = null;
        let postFinished = false;
        win.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          if (url === '/works/create') {
            postedPayload = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
            const res = await app.request(url, init);
            postFinished = true;
            return res;
          }
          return new Response('{}', { status: 404 });
        }) as unknown as typeof win.fetch;

        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await vi.waitFor(() => expect(postFinished).toBe(true));

        expect(postedPayload).toMatchObject({
          title: '球状闪电',
          mediaType: 'book',
          subtype: 'novel',
          creatorText: '刘慈欣',
          releaseYear: 2004,
          coverUrl: 'https://cdn.example/ball-lightning-cover.jpg',
          backdropUrl: 'https://cdn.example/ball-lightning-bg.jpg',
          originalTitle: 'Ball Lightning',
          rating: '5',
          statusText: '已读完',
          visibility: 'private',
          note: '宏电子设定很有意思。',
          tags: ['硬科幻'],
          topicIds: ['tp-scifi'],
        });

        // Verify persisted state in memory repo
        const createdWork = Object.values(app.store.state.works).find(w => w.primaryTitle === '球状闪电')!;
        expect(createdWork).toBeTruthy();
        expect(createdWork.category).toBe('book');
        expect(createdWork.subtype).toBe('novel');
        expect(createdWork.backdropUrl).toBe('https://cdn.example/ball-lightning-bg.jpg');
        expect(createdWork.creatorText).toBe('刘慈欣');
        expect(createdWork.releaseYear).toBe(2004);
        const createdState = app.store.studyFor('lin').states.find(st => st.workId === createdWork.id)!;
        expect(createdState.rating).toBe(5);
        expect(createdState.statusText).toBe('已读完');
        expect(createdState.visibility).toBe('private');
        expect(createdState.tags).toEqual(['硬科幻']);
        const topicItem = app.store.studyFor('lin').topics.find(tp => tp.id === 'tp-scifi')?.items.find(i => i.workId === createdWork.id);
        expect(topicItem).toMatchObject({ topicScore: 5, contextNote: '中国科幻里程碑' });
      } finally {
        await close();
      }

      // Verify Create Mode verified-source hint renders cleanly across all 5 locales
      const expectedHints: Record<string, string> = {
        'zh-CN': '填写权威站点链接可进入全站作品库；留空则仅保存在个人库。',
        'zh-TW': '填寫權威站點連結可進入全站作品庫；留空則僅儲存在個人庫。',
        en: 'Add a verified site link to list in the public catalog; leave blank to keep in your library only.',
        ja: '対応サイトのURLを入力すると全サイトのカタログに掲載されます。空欄の場合は個人ライブラリのみに保存されます。',
        ko: '지원 사이트 링크를 입력하면 전체 카탈로그에 등록됩니다. 비워 두면 개인 라이브러리에만 저장됩니다.',
      };
      for (const [loc, expectedText] of Object.entries(expectedHints)) {
        const locHtml = await (
          await app.request(`/works/search?mode=create&hl=${loc}`, {
            headers: { accept: 'text/html', cookie: `tp_hl=${loc}` },
          })
        ).text();
        const locParsed = parseDoc(locHtml, `http://localhost/works/search?mode=create&hl=${loc}`);
        try {
          expect(locParsed.doc.querySelector('[data-create-source-url-hint]')?.textContent?.trim()).toBe(expectedText);
        } finally {
          await locParsed.close();
        }
      }
    } finally {
      cleanup();
    }
  });

  it('3. Multi-Source Metadata Quick-Pick Chips: omitted when single/identical, shown for multi-source or differing values, interactive click updates fields, custom subtype & dirty state', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const work = app.store.state.works['disco-elysium'];
      // Single source identical to global work -> 0 quick-pick chips
      work.sourceRefs = [
        {
          id: 'sr-single',
          workId: work.id,
          namespace: 'steam',
          label: 'Steam',
          externalId: '632470',
          canonicalUrl: 'https://store.steampowered.com/app/632470/',
          extractedTitle: work.primaryTitle,
          extractedCategory: work.category,
          extractedSubtype: work.subtype,
          extractedCreator: work.creatorText,
          extractedReleaseYear: work.releaseYear,
          extractedBackdropUrl: work.backdropUrl,
        },
      ];
      const identical = extractSourceMetadataCandidates(work.sourceRefs, work);
      expect(identical.title).toEqual([]);
      expect(identical.category).toEqual([]);
      expect(identical.subtype).toEqual([]);
      expect(identical.creator).toEqual([]);
      expect(identical.releaseYear).toEqual([]);
      expect(identical.backdropUrl).toEqual([]);

      // Multi-source refs with distinct values (including custom non-preset subtype + backdrop URL)
      work.sourceRefs = [
        {
          id: 'sr-steam',
          workId: work.id,
          namespace: 'steam',
          label: 'Steam',
          externalId: '632470',
          canonicalUrl: 'https://store.steampowered.com/app/632470/',
          extractedTitle: 'Disco Elysium - The Final Cut',
          extractedCategory: 'game',
          extractedSubtype: 'rpg',
          extractedCreator: 'ZA/UM',
          extractedReleaseYear: 2019,
          extractedBackdropUrl: 'https://cdn.akamai.steamstatic.com/steam/apps/632470/library_hero.jpg',
        },
        {
          id: 'sr-bgm',
          workId: work.id,
          namespace: 'bangumi',
          label: 'Bangumi',
          externalId: '293049',
          canonicalUrl: 'https://bgm.tv/subject/293049',
          extractedTitle: '极乐迪斯科 最终剪辑版',
          extractedCategory: 'book',
          extractedSubtype: 'crpg_narrative',
          extractedCreator: 'ZA/UM Studio',
          extractedReleaseYear: 2021,
          extractedBackdropUrl: 'https://lain.bgm.tv/pic/cover/l/293049_hero.jpg',
        },
      ];
      app.store.save();

      const html = await (await app.request('/@lin/works/disco-elysium/edit?tab=media')).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/@lin/works/disco-elysium/edit?tab=media');
      try {
        const mediaPanel = doc.querySelector('[data-work-edit-panel="media"]') as HappyElement;
        expect(mediaPanel.querySelectorAll('[data-meta-quick-pick-field="title"]')).toHaveLength(2);
        expect(mediaPanel.querySelectorAll('[data-meta-quick-pick-field="category"]')).toHaveLength(2);
        expect(mediaPanel.querySelectorAll('[data-meta-quick-pick-field="subtype"]')).toHaveLength(2);
        expect(mediaPanel.querySelectorAll('[data-meta-quick-pick-field="creator"]')).toHaveLength(2);
        expect(mediaPanel.querySelectorAll('[data-meta-quick-pick-field="releaseYear"]')).toHaveLength(2);
        const backdropChips = Array.from(mediaPanel.querySelectorAll('[data-meta-quick-pick-field="backdropUrl"]'));
        expect(backdropChips).toHaveLength(2);
        // Backdrop chips display platform name, never raw https:// URL text
        expect(backdropChips[0].textContent?.trim()).not.toContain('https://');
        expect(backdropChips[0].textContent?.trim()).toBe('Steam');

        // Click title chip -> populates customTitle, updates sidebar preview, sets aria-pressed & marks dirty
        const bgmTitleChip = mediaPanel.querySelector('[data-meta-quick-pick-field="title"][data-meta-quick-pick-ns="bangumi"]') as HappyButton;
        bgmTitleChip.click();
        expect((mediaPanel.querySelector('input[name="customTitle"]') as HappyInput).value).toBe('极乐迪斯科 最终剪辑版');
        expect(doc.querySelector('[data-edit-title-text]')?.textContent).toBe('极乐迪斯科 最终剪辑版');
        expect(bgmTitleChip.classList.contains('is-active')).toBe(true);
        expect(bgmTitleChip.getAttribute('aria-pressed')).toBe('true');
        expect(mediaPanel.getAttribute('data-panel-dirty')).toBe('true');

        // Click custom non-preset subtype chip ('crpg_narrative') -> switches select to __custom__ & fills custom input!
        const customSubChip = mediaPanel.querySelector('[data-meta-quick-pick-field="subtype"][data-meta-quick-pick-value="crpg_narrative"]') as HappyButton;
        customSubChip.click();
        const subSel = mediaPanel.querySelector('select[name="customSubtype"]') as HappySelect;
        const subCustomWrap = mediaPanel.querySelector('[data-edit-subtype-custom-wrap]') as HappyElement;
        const subCustomIn = mediaPanel.querySelector('input[name="customSubtypeCustom"]') as HappyInput;
        expect(subSel.value).toBe('__custom__');
        expect(subCustomWrap.hidden).toBe(false);
        expect(subCustomIn.value).toBe('crpg_narrative');
        expect(customSubChip.classList.contains('is-active')).toBe(true);

        // Click preset subtype chip ('rpg') -> switches select to 'rpg', hides custom wrap
        const presetSubChip = mediaPanel.querySelector('[data-meta-quick-pick-field="subtype"][data-meta-quick-pick-value="rpg"]') as HappyButton;
        presetSubChip.click();
        expect(subSel.value).toBe('rpg');
        expect(subCustomWrap.hidden).toBe(true);
        expect(presetSubChip.classList.contains('is-active')).toBe(true);
        expect(customSubChip.classList.contains('is-active')).toBe(false);

        // Click creator, year, and backdrop chips
        (mediaPanel.querySelector('[data-meta-quick-pick-field="creator"][data-meta-quick-pick-ns="bangumi"]') as HappyButton).click();
        expect((mediaPanel.querySelector('input[name="customCreator"]') as HappyInput).value).toBe('ZA/UM Studio');
        (mediaPanel.querySelector('[data-meta-quick-pick-field="releaseYear"][data-meta-quick-pick-value="2021"]') as HappyButton).click();
        expect((mediaPanel.querySelector('input[name="customReleaseYear"]') as HappyInput).value).toBe('2021');
        (backdropChips[1] as HappyButton).click();
        expect((mediaPanel.querySelector('input[name="customBackdropUrl"]') as HappyInput).value).toBe('https://lain.bgm.tv/pic/cover/l/293049_hero.jpg');
        expect(backdropChips[1].classList.contains('is-active')).toBe(true);

        // Typing custom title to something else clears chip active state
        const titleIn = mediaPanel.querySelector('input[name="customTitle"]') as HappyInput;
        titleIn.value = '手动改名';
        titleIn.dispatchEvent(new win.Event('input', { bubbles: true }));
        expect(bgmTitleChip.classList.contains('is-active')).toBe(false);
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });
});
