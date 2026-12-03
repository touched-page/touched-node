import { describe, expect, it } from 'vitest';
import {
  Window,
  type Document as HappyDocument,
  type HTMLElement as HappyElement,
  type HTMLSelectElement as HappySelect,
} from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, type CreateWebAppOptions } from '../src/index.js';
import { renderWorkEditPage } from '../src/views/work-edit.view.js';
import { renderLibraryWorkbenchEvents, renderLibraryWorkbenchFilters } from '../src/client/library-workbench-events.js';
import { renderLibraryWorkbenchSetup } from '../src/client/library-workbench-setup.js';
import type { ClientScriptConfig } from '../src/client/index.js';

type SupportedLocale = 'zh-CN' | 'zh-TW' | 'en' | 'ja' | 'ko';

function createIsolatedApp(opts: Partial<CreateWebAppOptions> = {}) {
  const dir = mkdtempSync('/tmp/opencode/work-edit-nsfw-select-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: 'lin',
    enableDemoAuth: true,
    allowLiveFetch: false,
    ...opts,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/@lin/works/disco-elysium/edit?tab=media') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

const formPost = (fields: Record<string, string>) => ({
  method: 'POST',
  headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams(fields).toString(),
});

const jsonPost = (body: Record<string, unknown>) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', accept: 'application/json' },
  body: JSON.stringify(body),
});

function readNsfwOptions(doc: HappyDocument) {
  const field = doc.querySelector('[data-work-nsfw-field]') as HappyElement | null;
  const sel = field?.querySelector('select[name="customNsfw"]') as HappySelect | null;
  const opts = sel
    ? Array.from(sel.options).map(o => ({ value: o.value, text: o.textContent?.trim() || '', selected: o.selected }))
    : [];
  return { field, sel, opts };
}

describe('Work Editor Tab 3 — 2-option contextual NSFW glassmorphic dropdown', () => {
  it.each([
    {
      name: 'global isNsfw=false',
      isNsfw: false,
      adultRef: false,
      defaultLabel: '沿用默认（当前：常规）',
      oppositeVal: 'true',
      oppositeLabel: '标为 NSFW',
      legacyVal: false,
      overrideVal: true,
    },
    {
      name: 'global isNsfw=true (adult namespace)',
      isNsfw: true,
      adultRef: true,
      defaultLabel: '沿用默认（当前：NSFW）',
      oppositeVal: 'false',
      oppositeLabel: '改为常规',
      legacyVal: true,
      overrideVal: false,
    },
  ])('$name: renders 2 options, handles null / legacy equal-to-global / opposite override & reset across form + AJAX', async (tc) => {
    const { app, cleanup } = createIsolatedApp();
    try {
      const work = app.store.state.works['disco-elysium'];
      work.isNsfw = tc.isNsfw;
      if (tc.adultRef) {
        work.sourceRefs = [{
          id: 'sr-ero-24567', workId: work.id, namespace: 'erogamescape', externalId: '24567',
          label: 'ErogameScape', extractedTitle: work.primaryTitle,
          canonicalUrl: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=24567',
        }];
      }
      const getState = () => app.store.studyFor('lin').states.find(s => s.workId === 'disco-elysium')!;
      const fetchEdit = async () => parseDoc(await (await app.request('/@lin/works/disco-elysium/edit?tab=media')).text());

      // Table-driven initial states: inherited null, legacy equal-to-global, and opposite override
      const initialCases: Array<{ saved: boolean | null; expectedVal: string; postResult: boolean | null }> = [
        { saved: null, expectedVal: '', postResult: null },
        { saved: tc.legacyVal, expectedVal: '', postResult: null },
        { saved: tc.overrideVal, expectedVal: tc.oppositeVal, postResult: tc.overrideVal },
      ];
      for (const row of initialCases) {
        getState().customNsfw = row.saved;
        app.store.save();
        const parsed = await fetchEdit();
        try {
          const { field, sel, opts } = readNsfwOptions(parsed.doc);
          expect(sel?.hasAttribute('data-tp-select')).toBe(true);
          expect(sel?.hasAttribute('data-edit-custom-nsfw')).toBe(true);
          expect(field?.querySelector('[data-reset-field-btn], [data-reset-nsfw-btn]')).toBeNull();
          expect(opts).toEqual([
            { value: '', text: tc.defaultLabel, selected: row.expectedVal === '' },
            { value: tc.oppositeVal, text: tc.oppositeLabel, selected: row.expectedVal === tc.oppositeVal },
          ]);
          expect(sel?.value).toBe(row.expectedVal);
        } finally {
          await parsed.close();
        }
        const unchangedRes = await app.request('/@lin/works/disco-elysium/edit?tab=media', formPost({
          activeTab: 'media', customNsfw: row.expectedVal,
        }));
        expect(unchangedRes.status).toBe(303);
        expect(getState().customNsfw).toBe(row.postResult);
      }

      // Form POST set opposite -> reload -> reset to default ("") -> JSON AJAX set & reset; global isNsfw unchanged
      expect((await app.request('/@lin/works/disco-elysium/edit?tab=media', formPost({ activeTab: 'media', customNsfw: tc.oppositeVal }))).status).toBe(303);
      expect(getState().customNsfw).toBe(tc.overrideVal);
      expect(work.isNsfw).toBe(tc.isNsfw);
      expect((await app.request('/@lin/works/disco-elysium/edit?tab=media', formPost({ activeTab: 'media', customNsfw: '' }))).status).toBe(303);
      expect(getState().customNsfw).toBeNull();

      const ajaxSet = await app.request('/@lin/works/disco-elysium/edit?tab=media', jsonPost({ activeTab: 'media', customNsfw: tc.oppositeVal }));
      expect(ajaxSet.status).toBe(200);
      expect((await ajaxSet.json()).state.customNsfw).toBe(tc.overrideVal);
      const ajaxReset = await app.request('/@lin/works/disco-elysium/edit?tab=media', jsonPost({ activeTab: 'media', customNsfw: '' }));
      expect(ajaxReset.status).toBe(200);
      expect((await ajaxReset.json()).state.customNsfw).toBeNull();
    } finally {
      cleanup();
    }
  });

  it('renders exact 5-locale contextual copy with zero emojis for both global NSFW states (including adult namespace fallback)', async () => {
    const { app, cleanup } = createIsolatedApp();
    const emojiRe = /\p{Extended_Pictographic}/u;
    const expected: Record<SupportedLocale, { safe: [string, string]; nsfw: [string, string] }> = {
      'zh-CN': { safe: ['沿用默认（当前：常规）', '标为 NSFW'], nsfw: ['沿用默认（当前：NSFW）', '改为常规'] },
      'zh-TW': { safe: ['沿用預設（目前：一般）', '標為 NSFW'], nsfw: ['沿用預設（目前：NSFW）', '改為一般'] },
      en: { safe: ['Use default (Standard)', 'Mark as NSFW'], nsfw: ['Use default (NSFW)', 'Mark as standard'] },
      ja: { safe: ['デフォルトを使用（一般）', 'NSFW に変更'], nsfw: ['デフォルトを使用（NSFW）', '一般に変更'] },
      ko: { safe: ['기본값 사용(일반)', 'NSFW로 표시'], nsfw: ['기본값 사용(NSFW)', '일반으로 변경'] },
    };
    try {
      const study = app.store.studyFor('lin');
      const baseWork = app.store.state.works['disco-elysium'];
      for (const locale of Object.keys(expected) as SupportedLocale[]) {
        for (const isNsfw of [false, true]) {
          const html = renderWorkEditPage({
            display: { locale, viewer: { handle: 'lin', displayName: 'Lin' }, avatars: {} },
            handle: 'lin', study, work: { ...baseWork, isNsfw }, activeTab: 'media',
          });
          const { doc, close } = parseDoc(html);
          try {
            const { opts } = readNsfwOptions(doc);
            expect(opts.map(o => o.text)).toEqual(isNsfw ? expected[locale].nsfw : expected[locale].safe);
            expect(opts.map(o => o.value)).toEqual(['', isNsfw ? 'false' : 'true']);
            for (const o of opts) expect(emojiRe.test(o.text)).toBe(false);
          } finally {
            await close();
          }
        }
      }
      // Adult namespace derives NSFW even when explicit work.isNsfw is omitted
      const adultHtml = renderWorkEditPage({
        display: { locale: 'en', viewer: { handle: 'lin', displayName: 'Lin' }, avatars: {} },
        handle: 'lin', study, activeTab: 'media',
        work: {
          ...baseWork,
          isNsfw: undefined,
          sourceRefs: [{
            id: 'sr-ero-adult', workId: baseWork.id, namespace: 'erogamescape', externalId: '99999',
            label: 'ErogameScape', extractedTitle: baseWork.primaryTitle,
            canonicalUrl: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=99999',
          }],
        },
      });
      const adultDoc = parseDoc(adultHtml);
      try {
        expect(readNsfwOptions(adultDoc.doc).opts.map(o => [o.value, o.text])).toEqual([['', 'Use default (NSFW)'], ['false', 'Mark as standard']]);
      } finally {
        await adultDoc.close();
      }
    } finally {
      cleanup();
    }
  });

  it('client .tp-custom-select enhances the 2-option dropdown, tracks dirty state, and preserves cover no-proxy guard', async () => {
    const { app, cleanup } = createIsolatedApp();
    try {
      const work = app.store.state.works['disco-elysium'];
      work.coverUrl = 'https://cdn.cloudflare.steamstatic.com/steam/apps/632470/library_600x900.jpg';
      const st = app.store.studyFor('lin').states.find(s => s.workId === 'disco-elysium')!;
      st.customNsfw = null;

      const cfg = {
        locale: 'zh-CN',
        i18nStrings: { saved: 'Saved', saveFailed: 'Failed', sourceNames: {}, stageCollectedLabel: 'In library', stageUncollectedLabel: 'Add' },
      } as unknown as ClientScriptConfig;
      const runGlassClient = (win: Window, doc: HappyDocument) => {
        // HappyDOM's HTMLSelectElement proxy drops nextElementSibling/afterend placement; bridge only in test harness.
        const setupSrc = renderLibraryWorkbenchSetup(cfg)
          .replace("if (typeof window !== 'undefined' && typeof window.happyDOM !== 'undefined') return;", '')
          .replaceAll('select.nextElementSibling', "select.parentElement?.querySelector('.tp-custom-select')");
        const filtersSrc = renderLibraryWorkbenchFilters(cfg)
          .replace('wrap?.previousElementSibling', "wrap?.parentElement?.querySelector('select')");
        const script = setupSrc + renderLibraryWorkbenchEvents(cfg) + `document.addEventListener('click', (e) => { ${filtersSrc} });`;
        new Function('window', 'document', 'location', 'history', 'Event', script)(win, doc, win.location, win.history, win.Event);
      };

      // Case 1: global safe -> select "true" marks dirty & disables proxy -> select "" clears dirty & restores proxy
      work.isNsfw = false;
      app.store.save();
      const safe = parseDoc(await (await app.request('/@lin/works/disco-elysium/edit?tab=media')).text());
      try {
        runGlassClient(safe.win, safe.doc);
        const mediaPanel = safe.doc.querySelector('[data-work-edit-panel="media"]') as HappyElement;
        const field = mediaPanel.querySelector('[data-work-nsfw-field]') as HappyElement;
        const sel = field.querySelector('select[name="customNsfw"]') as HappySelect;
        const wrap = field.querySelector('.tp-custom-select') as HappyElement;
        expect(wrap).not.toBeNull();
        const opts = () => Array.from(wrap.querySelectorAll('.tp-select-option')) as HappyElement[];
        expect(opts().map(b => [b.getAttribute('data-val'), b.textContent?.trim()])).toEqual([['', '沿用默认（当前：常规）'], ['true', '标为 NSFW']]);
        opts()[1].click();
        expect(sel.value).toBe('true');
        expect(wrap.querySelector('.tp-select-label')?.textContent?.trim()).toBe('标为 NSFW');
        expect(mediaPanel.getAttribute('data-panel-dirty')).toBe('true');
        const cover = safe.doc.getElementById('pn-edit-cover-preview') as HappyElement;
        expect(cover.getAttribute('data-no-proxy')).toBe('1');
        expect(cover.getAttribute('src')).toBe(work.coverUrl);
        opts()[0].click();
        expect(sel.value).toBe('');
        expect(mediaPanel.getAttribute('data-panel-dirty')).toBeNull();
        expect(cover.getAttribute('data-no-proxy')).toBeNull();
      } finally {
        await safe.close();
      }

      // Case 2: global NSFW -> select "false" marks dirty yet preserves no-proxy invariant
      work.isNsfw = true;
      app.store.save();
      const nsfw = parseDoc(await (await app.request('/@lin/works/disco-elysium/edit?tab=media')).text());
      try {
        runGlassClient(nsfw.win, nsfw.doc);
        const field = nsfw.doc.querySelector('[data-work-nsfw-field]') as HappyElement;
        const sel = field.querySelector('select[name="customNsfw"]') as HappySelect;
        const wrap = field.querySelector('.tp-custom-select') as HappyElement;
        const opts = Array.from(wrap.querySelectorAll('.tp-select-option')) as HappyElement[];
        expect(opts.map(b => [b.getAttribute('data-val'), b.textContent?.trim()])).toEqual([['', '沿用默认（当前：NSFW）'], ['false', '改为常规']]);
        opts[1].click();
        expect(sel.value).toBe('false');
        expect(nsfw.doc.getElementById('pn-edit-cover-preview')?.getAttribute('data-no-proxy')).toBe('1');
      } finally {
        await nsfw.close();
      }
    } finally {
      cleanup();
    }
  });
});
