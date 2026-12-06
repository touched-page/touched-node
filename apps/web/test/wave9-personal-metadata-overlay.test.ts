import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { Window, type HTMLElement as HappyElement, type HTMLInputElement as HappyInput, type HTMLSelectElement as HappySelect } from 'happy-dom';
import { describe, expect, it } from 'vitest';
import {
  CATEGORY_SUBTYPE_PRESETS,
  createWebApp,
  GLOBAL_STUDY_CSS,
  parseCustomCreator,
  parseCustomReleaseYear,
  parseCustomSubtype,
  resolvePersonalCreator,
  resolvePersonalReleaseYear,
  resolvePersonalSubtype,
  withDisplayContext,
  type CreateWebAppOptions,
  type DemoUserState,
  type DemoWork,
} from '../src/index.js';
import { renderLibraryWorkbenchClicks } from '../src/client/library-workbench-clicks.js';
import { renderLibraryWorkbenchEvents } from '../src/client/library-workbench-events.js';
import { renderWorkEditMetaPreviewScript } from '../src/client/work-edit-meta-preview.js';
import { buildTierHoverAttrs } from '../src/utils/tier-hover.js';
import { renderStudyPage } from '../src/views/space.view.js';
import { renderTopicEditPage } from '../src/views/topic-edit.view.js';
import { renderTopicPage } from '../src/views/topic-page.view.js';
import { renderWorkEditMergeRegion } from '../src/views/work-edit-merge.js';
import { createPersonalNode } from '../../personal-node/src/index.js';

function createIsolatedApp(opts: Partial<CreateWebAppOptions> = {}) {
  const dir = mkdtempSync('/tmp/opencode/wave9-meta-overlay-');
  const app = createWebApp({ persistFilePath: join(dir, 'state.json'), defaultUserHandle: 'lin', enableDemoAuth: true, allowLiveFetch: false, ...opts });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/@lin/works/disco-elysium/edit?tab=media') {
  const win = new Window({ url });
  win.document.write(html);
  // HappyDOM 17.4.0's HTML parser ignores trailing <option selected> on 3+ option <select>s; sync to match browser DOM.
  for (const sel of Array.from(win.document.querySelectorAll('select'))) {
    const selectedOpt = sel.querySelector('option[selected]') as HappyElement | null;
    if (selectedOpt) (sel as unknown as HappySelect).value = selectedOpt.getAttribute('value') ?? '';
  }
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

const jsonPost = (body: Record<string, unknown>) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
  body: JSON.stringify(body),
});

describe('Wave 9 Items 3 & 4 — Personal Metadata Overlay, Live Preview, Personal Node Parity & Editor Hairline Symmetry', () => {
  it('1. Parsers, category-linked presets & resolvePersonalSubtype/Creator/ReleaseYear semantics', () => {
    expect(CATEGORY_SUBTYPE_PRESETS).toEqual({
      book: ['novel', 'web_novel', 'light_novel', 'comic', 'nonfiction', 'essay', 'artbook'],
      screen: ['movie', 'tv', 'anime', 'documentary', 'variety', 'short'],
      game: [
        'visual_novel', 'rpg', 'action', 'adventure', 'strategy', 'simulation',
        'shooter', 'puzzle', 'sandbox', 'roguelike', 'platformer', 'metroidvania',
        'rhythm', 'tabletop',
      ],
      audio: ['album', 'single', 'ost', 'podcast', 'radio_drama', 'audiobook'],
      other: ['performance'],
    });

    expect(parseCustomSubtype('  visual_novel  ')).toBe('visual_novel');
    expect(parseCustomSubtype('default')).toBeNull();
    expect(parseCustomSubtype('')).toBeNull();
    expect(parseCustomSubtype('__custom__')).toBeNull();
    expect(parseCustomSubtype('a'.repeat(41))).toBeNull();

    expect(parseCustomCreator('  AUGUST  ')).toBe('AUGUST');
    expect(parseCustomCreator('DEFAULT')).toBeNull();
    expect(parseCustomCreator('b'.repeat(121))).toBeNull();

    expect(parseCustomReleaseYear(2011)).toBe(2011);
    expect(parseCustomReleaseYear(' 2019 ')).toBe(2019);
    expect(parseCustomReleaseYear('0')).toBeNull();
    expect(parseCustomReleaseYear('default')).toBeNull();
    expect(parseCustomReleaseYear(999)).toBeNull();
    expect(parseCustomReleaseYear(2101)).toBeNull();
    expect(parseCustomReleaseYear('20ab')).toBeNull();

    const vnWork = { category: 'game' as const, subtype: 'visual_novel', creatorText: 'AUGUST', releaseYear: 2011 };
    expect(resolvePersonalSubtype({ category: 'game' }, vnWork)).toBe('visual_novel');
    // Different customCategory without customSubtype suppresses mismatched default subtype
    expect(resolvePersonalSubtype({ customCategory: 'book', category: 'game' }, vnWork)).toBeUndefined();
    // Explicit customSubtype still wins even under overridden category
    expect(resolvePersonalSubtype({ customCategory: 'book', customSubtype: '散文', category: 'game' }, vnWork)).toBe('散文');
    expect(resolvePersonalCreator({ customCreator: 'Personal Studio' }, vnWork)).toBe('Personal Studio');
    expect(resolvePersonalCreator({}, vnWork)).toBe('AUGUST');
    expect(resolvePersonalReleaseYear({ customReleaseYear: 2024 }, vnWork)).toBe(2024);
    expect(resolvePersonalReleaseYear({}, vnWork)).toBe(2011);
    expect(resolvePersonalReleaseYear({}, { releaseYear: 0 })).toBeUndefined();
  });

  it('2. Work Editor Tab 3 SSR markup (5 locales, 2-col rows, presets, custom preservation, reset buttons) & HappyDOM live preview', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const work = app.store.state.works['disco-elysium'];
      work.category = 'game';
      work.subtype = 'rpg';
      work.creatorText = 'ZA/UM';
      work.releaseYear = 2019;
      const st = app.store.studyFor('lin').states.find(s => s.workId === 'disco-elysium')!;
      st.customSubtype = 'Galgame';
      st.customCreator = 'ZA/UM Studio';
      st.customReleaseYear = 2021;
      app.store.save();

      // Check 5 locales render cleanly with zero emojis
      const emojiRe = /\p{Extended_Pictographic}/u;
      for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko']) {
        const res = await app.request('/@lin/works/disco-elysium/edit?tab=media', {
          headers: { cookie: `tp_locale=${locale}` },
        });
        expect(res.status).toBe(200);
        const html = await res.text();
        const { doc, close } = parseDoc(html);
        try {
          const shellText = doc.querySelector('.pn-edit-shell')?.textContent || '';
          expect(emojiRe.test(shellText)).toBe(false);
          const panel = doc.querySelector('[data-work-edit-panel="media"]')!;
          const grids = panel.querySelectorAll('.pn-edit-overlay-grid');
          expect(grids).toHaveLength(2);
          expect(panel.querySelector('select[name="customCategory"]')).not.toBeNull();
          expect(panel.querySelector('select[name="customSubtype"]')).not.toBeNull();
          expect(panel.querySelector('input[name="customSubtypeCustom"]')).not.toBeNull();
          expect(panel.querySelector('input[name="customCreator"]')).not.toBeNull();
          expect(panel.querySelector('input[name="customReleaseYear"]')).not.toBeNull();
        } finally {
          await close();
        }
      }

      const editHtml = await (await app.request('/@lin/works/disco-elysium/edit?tab=media')).text();
      const { win, doc, close } = parseDoc(editHtml);
      try {
        const panel = doc.querySelector('[data-work-edit-panel="media"]') as HappyElement;
        const catSel = panel.querySelector('select[name="customCategory"]') as unknown as HappySelect;
        const subSel = panel.querySelector('select[name="customSubtype"]') as unknown as HappySelect;
        const subCustomIn = panel.querySelector('input[name="customSubtypeCustom"]') as unknown as HappyInput;
        const subWrap = panel.querySelector('[data-edit-subtype-custom-wrap]') as HappyElement;
        const creatorIn = panel.querySelector('input[name="customCreator"]') as unknown as HappyInput;
        const yearIn = panel.querySelector('input[name="customReleaseYear"]') as unknown as HappyInput;
        const metaPreview = doc.querySelector('[data-edit-meta-preview]') as HappyElement;

        // Initial SSR preserves custom subtype "Galgame", creator, year & sidebar preview
        expect(subSel.querySelector('option[selected]')?.getAttribute('value')).toBe('__custom__');
        expect(subSel.value).toBe('__custom__');
        expect(subCustomIn.value).toBe('Galgame');
        expect(subWrap.hidden).toBe(false);
        expect(creatorIn.value).toBe('ZA/UM Studio');
        expect(yearIn.value).toBe('2021');
        expect(metaPreview.textContent).toContain('游戏 · Galgame');
        expect(metaPreview.textContent).toContain('ZA/UM Studio');
        expect(metaPreview.textContent).toContain('2021');

        // Eval workbench events, clicks & new meta preview script
        const eventsCfg = { i18nStrings: { saved: 'Saved', saveFailed: 'Failed', sourceNames: {} } } as Parameters<typeof renderLibraryWorkbenchEvents>[0];
        new Function('document', 'rebuildCustomSelectMenu', renderLibraryWorkbenchEvents(eventsCfg))(doc, () => {});
        const handleClick = new Function('document', 'openStageDialog', 'return (e) => {' + renderLibraryWorkbenchClicks().work + '};')(doc, () => {});
        doc.addEventListener('click', handleClick);
        new Function('window', 'document', 'rebuildCustomSelectMenu', renderWorkEditMetaPreviewScript())(win, doc, () => {});

        // Switching customCategory to "book" updates subtype presets WITHOUT destroying "Galgame"
        catSel.value = 'book';
        catSel.dispatchEvent(new win.Event('change', { bubbles: true }));
        const bookPresets = Array.from(subSel.querySelectorAll('[data-subtype-preset-opt]')).map(o => o.getAttribute('value'));
        expect(bookPresets).toEqual(['novel', 'web_novel', 'light_novel', 'comic', 'nonfiction', 'essay', 'artbook']);
        expect(subSel.value).toBe('__custom__');
        expect(subCustomIn.value).toBe('Galgame');
        expect(subWrap.hidden).toBe(false);
        expect(metaPreview.textContent).toContain('书籍 · Galgame');
        expect(panel.getAttribute('data-panel-dirty')).toBe('true');

        // Selecting preset "novel", editing creator & year updates sidebar preview live
        subSel.value = 'novel';
        subSel.dispatchEvent(new win.Event('change', { bubbles: true }));
        expect(subWrap.hidden).toBe(true);
        creatorIn.value = 'New Author';
        creatorIn.dispatchEvent(new win.Event('input', { bubbles: true }));
        yearIn.value = '2025';
        yearIn.dispatchEvent(new win.Event('input', { bubbles: true }));
        expect(metaPreview.textContent).toContain('书籍 · 小说');
        expect(metaPreview.textContent).toContain('New Author');
        expect(metaPreview.textContent).toContain('2025');

        // Reset buttons clear creator & year back to global defaults in live preview
        (creatorIn.closest('.pn-edit-input-with-reset')?.querySelector('[data-reset-field-btn]') as HappyElement).click();
        (yearIn.closest('.pn-edit-input-with-reset')?.querySelector('[data-reset-field-btn]') as HappyElement).click();
        expect(creatorIn.value).toBe('');
        expect(yearIn.value).toBe('');
        expect(metaPreview.textContent).toContain('ZA/UM');
        expect(metaPreview.textContent).toContain('2019');

        // Reset subtype button reverts to 沿用默认
        subSel.value = '__custom__';
        subSel.dispatchEvent(new win.Event('change', { bubbles: true }));
        subCustomIn.value = '散文';
        subCustomIn.dispatchEvent(new win.Event('input', { bubbles: true }));
        expect(metaPreview.textContent).toContain('书籍 · 散文');
        (panel.querySelector('[data-reset-subtype-btn]') as HappyElement).click();
        expect(subSel.value).toBe('');
        expect(subCustomIn.value).toBe('');
        expect(subWrap.hidden).toBe(true);
        // Under overridden category 'book' with default subtype cleared, mismatched global 'rpg' is hidden
        expect(metaPreview.textContent).toBe('书籍 · ZA/UM · 2019');
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('3. Personal surface overlays (Library, /t/:id, Topic Edit, Tier Hover, Merge Preview, Space recentReviews rating guard) & canonical public isolation', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const work: DemoWork = app.store.state.works['disco-elysium'];
      work.category = 'game';
      work.subtype = 'rpg';
      work.creatorText = 'ZA/UM';
      work.releaseYear = 2019;

      const saveRes = await app.request('/@lin/works/disco-elysium/edit', jsonPost({
        activeTab: 'media',
        customCategory: 'book',
        customSubtype: '散文',
        customCreator: '林深自注作者',
        customReleaseYear: 2024,
      }));
      expect(saveRes.status).toBe(200);

      const st = app.store.studyFor('lin').states.find(s => s.workId === 'disco-elysium')!;
      st.visibility = 'public';
      st.rating = 5;
      st.systemList = '5';
      app.store.studyFor('lin').topics = [{
        id: 'tp-w9',
        title: 'Wave 9 Topic',
        description: '',
        visibility: 'public',
        items: [{ workId: 'disco-elysium', workTitle: work.primaryTitle, category: 'game', globalRating: 5, topicScore: 5, contextNote: '' }],
      }];
      app.store.save();

      // Library Stage & Sidebar attrs
      const libDoc = parseDoc(await (await app.request('/@lin?tab=library&work=disco-elysium')).text(), 'http://localhost/@lin?tab=library');
      try {
        expect(libDoc.doc.querySelector('#pn-stage-cat')?.textContent).toBe('书籍 · 散文');
        expect(libDoc.doc.querySelector('#pn-stage-creator')?.textContent).toBe('林深自注作者');
        const sidebarBtn = libDoc.doc.querySelector('[data-pn-work-select="disco-elysium"]');
        expect(sidebarBtn?.getAttribute('data-pn-cat')).toBe('书籍 · 散文');
        expect(sidebarBtn?.getAttribute('data-pn-creator')).toBe('林深自注作者');
      } finally {
        await libDoc.close();
      }

      // Topic Share Page /t/:id
      const topicDoc = parseDoc(await (await app.request('/t/tp-w9')).text(), 'http://localhost/t/tp-w9');
      try {
        const metaText = topicDoc.doc.querySelector('.tp-track-meta-text')?.textContent || '';
        expect(metaText).toContain('书籍 · 散文');
        expect(metaText).toContain('林深自注作者');
        expect(metaText).toContain('2024');
      } finally {
        await topicDoc.close();
      }

      // Tier Hover attrs
      const hoverAttrs = withDisplayContext({ locale: 'zh-CN' }, () =>
        buildTierHoverAttrs({ work, state: st, isOwner: true, tier: 5, tierLabel: '夯' }),
      );
      expect(hoverAttrs).toContain('data-tier-hover-meta="书籍 · 散文 · 林深自注作者 · 2024"');

      // Merge preview & Topic edit
      const mergeHtml = withDisplayContext({ locale: 'zh-CN' }, () =>
        renderWorkEditMergeRegion({
          handle: 'lin',
          work,
          state: st,
          libraryWorks: [app.store.state.works['outer-wilds']],
          libraryStates: app.store.studyFor('lin').states,
          active: true,
        }),
      );
      expect(mergeHtml).toContain('书籍 · 散文');
      expect(mergeHtml).toContain('2024');

      const topicEditHtml = renderTopicEditPage({
        display: { locale: 'zh-CN', viewer: { handle: 'lin', displayName: '林深' }, avatars: {} },
        handle: 'lin',
        study: app.store.studyFor('lin'),
        works: app.store.state.works,
        topic: app.store.studyFor('lin').topics[0],
      });
      expect(topicEditHtml).toContain('书籍 · 散文');

      // Wave 32: Owner sees personal overlay on /works/:id while guest/visitor sees strictly canonical global metadata
      const ownerWorkHtml = await (await app.request('/works/disco-elysium')).text();
      expect(ownerWorkHtml).toContain('书籍 · 散文');
      expect(ownerWorkHtml).toContain('林深自注作者');
      const guestWorkHtml = await (await app.request('/works/disco-elysium', {
        headers: { cookie: 'tp_session_user=guest' },
      })).text();
      expect(guestWorkHtml).toContain('游戏 · 角色扮演');
      expect(guestWorkHtml).toContain('ZA/UM');
      expect(guestWorkHtml).not.toContain('林深自注作者');
      expect(guestWorkHtml).not.toContain('散文');

      // Also verify direct renderTopicPage & renderStudyPage recentReviews rating guard (only 1..5 rated reviews)
      const study = structuredClone(app.store.studyFor('lin'));
      study.footprints = [
        {
          id: 'fp-unrated',
          workId: 'disco-elysium',
          workTitle: '极乐迪斯科',
          category: 'game',
          userHandle: 'lin',
          userName: '林深',
          sourceRef: work.sourceRefs[0],
          statusAtLog: '',
          ratingAtLog: undefined,
          content: 'Unrated note should be excluded from recentReviews',
          language: 'zh',
          visibility: 'public',
          allowComments: false,
          createdAt: '2026-12-03',
          comments: [],
        },
        {
          id: 'fp-rated',
          workId: 'disco-elysium',
          workTitle: '极乐迪斯科',
          category: 'game',
          userHandle: 'lin',
          userName: '林深',
          sourceRef: work.sourceRefs[0],
          statusAtLog: '通关',
          ratingAtLog: 5,
          content: 'Rated review appears',
          language: 'zh',
          visibility: 'public',
          allowComments: false,
          createdAt: '2026-12-02',
          comments: [],
        },
      ];
      const meHtml = renderStudyPage({
        display: { locale: 'zh-CN', viewer: { handle: 'lin', displayName: '林深' }, avatars: {} },
        study,
        archiveStates: [],
        blogArticles: [],
        works: app.store.state.works,
        followingUsers: [],
        followerUsers: [],
        viewerStudy: study,
        viewerFollowingHandles: [],
        activeDays: 1,
        checkinDays: ['2026-12-03'],
        query: { tab: 'me' },
      });
      expect(meHtml).toContain('Rated review appears');
      expect(meHtml).not.toContain('Unrated note should be excluded from recentReviews');

      const directTopic = renderTopicPage({
        display: { locale: 'zh-CN', viewer: { handle: 'lin', displayName: '林深' }, avatars: {} },
        siteOrigin: 'https://touched.page',
        initialView: 'list',
        data: {
          topic: study.topics[0],
          owner: { handle: 'lin', displayName: '林深', bio: '' },
          items: [{
            workId: 'disco-elysium',
            work,
            topicScore: 5,
            contextNote: '',
            sortOrder: 0,
            ownerState: {
              rating: 5,
              systemList: '5',
              summaryNote: '',
              customCategory: 'book',
              customSubtype: '散文',
              customCreator: '林深自注作者',
              customReleaseYear: 2024,
              visibility: 'public',
              updatedAt: '2026-12-03',
            },
          }],
          hiddenPrivateCount: 0,
          isOwner: true,
          viewerFollowingOwner: false,
          viewerLibraryWorkIds: ['disco-elysium'],
          avatars: {},
        },
      });
      expect(directTopic).toContain('书籍 · 散文 · 林深自注作者 · 2024');
    } finally {
      cleanup();
    }
  });

  it('4. Personal Node parity (DDL, saveWorkEdit, backup export/import) & Item 4 Work/Topic Editor 1px top bar hairline symmetry', async () => {
    const node = await createPersonalNode({ dataDir: ':memory:', handle: 'lin', ownerKey: 'tp_live_wave9_node' });
    try {
      const cap = await node.app.request('http://127.0.0.1:4411/api/works/capture', {
        method: 'POST',
        headers: { Authorization: 'Bearer tp_live_wave9_node', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namespace: 'steam',
          externalId: '632470',
          title: 'Disco Elysium',
          category: 'game',
          subtype: 'rpg',
          creatorText: 'ZA/UM',
          releaseYear: 2019,
        }),
      });
      expect(cap.status).toBe(200);
      const { work } = (await cap.json()) as { work: { id: string } };

      const saved = await node.repo.saveWorkEdit('lin', work.id, {
        isJson: true,
        body: {
          activeTab: 'media',
          customCategory: 'book',
          customSubtype: '散文',
          customCreator: 'Node Creator',
          customReleaseYear: 2023,
        },
      });
      expect(saved.kind).toBe('saved_state');
      if (saved.kind === 'saved_state') {
        expect(saved.state).toMatchObject({
          customCategory: 'book',
          customSubtype: '散文',
          customCreator: 'Node Creator',
          customReleaseYear: 2023,
        } satisfies Partial<DemoUserState>);
      }

      const backup = await node.repo.exportBackup();
      expect(backup.states[0]).toMatchObject({
        customCategory: 'book',
        customSubtype: '散文',
        customCreator: 'Node Creator',
        customReleaseYear: 2023,
      });

      await node.repo.saveWorkEdit('lin', work.id, {
        isJson: true,
        body: { activeTab: 'media', customCategory: '', customSubtype: '', customCreator: '', customReleaseYear: '' },
      });
      await node.repo.importBackup(backup);
      const afterImport = await node.repo.getSpacePageData('lin', 'lin');
      expect(afterImport?.study.states[0]).toMatchObject({
        customCategory: 'book',
        customSubtype: '散文',
        customCreator: 'Node Creator',
        customReleaseYear: 2023,
      });
      expect(afterImport?.works[work.id]).toMatchObject({ category: 'game', subtype: 'rpg', creatorText: 'ZA/UM', releaseYear: 2019 });
    } finally {
      await node.close();
    }

    // Item 4: Work Editor & Topic Editor top action bar 1px bottom hairline divider symmetry (Desktop & Mobile)
    expect(GLOBAL_STUDY_CSS).toContain('.pn-edit-card-bar {\n    display: flex; flex-wrap: nowrap; align-items: center; justify-content: space-between;\n    gap: 0.75rem; padding: 0.85rem 1.5rem; border-bottom: 1px solid var(--tp-border);');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-edit-panel {\n    display: flex; flex-direction: column; padding: 1.15rem 1.5rem 1.35rem;');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-topic-card-bar {\n    grid-column: 2; grid-row: 1;\n    display: flex; flex-wrap: nowrap; align-items: center; justify-content: flex-end; gap: 0.55rem;\n    padding: 0 0 0.72rem; border-bottom: 1px solid var(--tp-border);');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-edit-footer.pn-topic-edit-footer {\n    grid-column: 2; grid-row: 3;\n    padding: 0.85rem 0 0.25rem;');
    expect(GLOBAL_STUDY_CSS).toContain('border-bottom: 1px solid var(--tp-border);');
  });
});
