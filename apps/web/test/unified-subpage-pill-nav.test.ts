import { describe, expect, it } from 'vitest';
import { Window, type HTMLElement as HappyElement, type HTMLInputElement as HappyInput } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS, type CreateWebAppOptions } from '../src/index.js';
import { NAV_CSS } from '../src/styles/nav.js';
import { parseSameOriginReferer } from '../src/utils/return-context.js';

function createIsolatedApp(opts: Partial<CreateWebAppOptions> = {}) {
  const dir = mkdtempSync('/tmp/opencode/unified-pill-nav-');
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

function assertZeroPillSymbols(doc: Window['document']) {
  const nav = doc.querySelector('.header-space-tabs');
  expect(nav).not.toBeNull();
  const text = (nav?.textContent || '').trim();
  expect(text).not.toMatch(/[←‹<>|]/);
  expect(nav?.querySelectorAll('svg')).toHaveLength(0);
}

describe('Deliverable 1 — Zero-Symbol Unified Pure-Text Liquid-Glass Pill & Retired Sub-Page Headers', () => {
  it('1. Add Work Studio (/works/search): concise 5-locale 搜索/新建 labels, dynamic return pill (from & Referer), rejects cross-origin Referer, retires sub-header row', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const locales: Array<[string, [string, string, string]]> = [
        ['zh-CN', ['库', '搜索', '新建']],
        ['zh-TW', ['庫', '搜尋', '新增']],
        ['en', ['Library', 'Search', 'New']],
        ['ja', ['ライブラリ', '検索', '新規']],
        ['ko', ['라이브러리', '검색', '새로 만들기']],
      ];
      for (const [hl, expected] of locales) {
        const html = await (await app.request(`/works/search?from=library&hl=${hl}`, { headers: { accept: 'text/html' } })).text();
        const { doc, close } = parseDoc(html, `http://localhost/works/search?from=library&hl=${hl}`);
        try {
          assertZeroPillSymbols(doc);
          const items = Array.from(doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
          expect(items.map(el => el.textContent?.trim())).toEqual(expected);
          expect(items[0].getAttribute('href')).toBe('/@lin?tab=library');
          expect(doc.querySelector('.tp-ws-head')).toBeNull();
          expect(doc.querySelector('[data-ws-back-library]')).toBeNull();
        } finally {
          await close();
        }
      }

      // Default (without from=library) and explicit from=discover both render [ 发现  搜索  新建 ] -> /
      for (const path of ['/works/search', '/works/search?from=discover']) {
        const fromDiscHtml = await (await app.request(path, { headers: { accept: 'text/html' } })).text();
        const fromDisc = parseDoc(fromDiscHtml, `http://localhost${path}`);
        try {
          const items = Array.from(fromDisc.doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
          expect(items.map(el => el.textContent?.trim())).toEqual(['发现', '搜索', '新建']);
          expect(items[0].getAttribute('href')).toBe('/');
        } finally {
          await fromDisc.close();
        }
      }

      const fromSpaceHtml = await (await app.request('/works/search?from=space', { headers: { accept: 'text/html' } })).text();
      const fromSpace = parseDoc(fromSpaceHtml, 'http://localhost/works/search?from=space');
      try {
        const items = Array.from(fromSpace.doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
        expect(items.map(el => el.textContent?.trim())).toEqual(['空间', '搜索', '新建']);
        expect(items[0].getAttribute('href')).toBe('/@lin');
      } finally {
        await fromSpace.close();
      }

      // Same-origin Referer resolves Discover and Space deterministically, while cross-origin Referer falls back to Library
      const refDiscHtml = await (
        await app.request('https://touched.page/works/search', {
          headers: { accept: 'text/html', referer: 'https://touched.page/?tab=following' },
        })
      ).text();
      const refDisc = parseDoc(refDiscHtml, 'https://touched.page/works/search');
      try {
        const first = refDisc.doc.querySelector('.header-space-tabs [data-pill-return-link="works-search"]');
        expect(first?.textContent?.trim()).toBe('发现');
        expect(first?.getAttribute('href')).toBe('/?tab=following');
      } finally {
        await refDisc.close();
      }

      const evilRefHtml = await (
        await app.request('https://touched.page/works/search', {
          headers: { accept: 'text/html', referer: 'https://evil.example/@lin?tab=library' },
        })
      ).text();
      const evilRef = parseDoc(evilRefHtml, 'https://touched.page/works/search');
      try {
        const first = evilRef.doc.querySelector('.header-space-tabs [data-pill-return-link="works-search"]');
        expect(first?.textContent?.trim()).toBe('发现');
        expect(first?.getAttribute('href')).toBe('/');
      } finally {
        await evilRef.close();
      }

      // Relative backslash / protocol-relative referers must never resolve to another origin
      expect(parseSameOriginReferer('/\\external.test/foo', 'https://touched.page')).toBeNull();
      expect(parseSameOriginReferer('//external.test/foo', 'https://touched.page')).toBeNull();
      expect(parseSameOriginReferer('/@lin?tab=library', 'https://touched.page')?.pathname).toBe('/@lin');
    } finally {
      cleanup();
    }
  }, 15000);

  it('2. Settings (/settings): dynamic pure-text pill ([ 空间/库/发现  设置 ]), retires desktop banner row, preserves Mobile Scheme A, and syncs dropdown links', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      // Discover SSR emits /settings?from=discover; own Space SSR avoids stale static ?from=library and relies on same-origin Referer + client sync
      const discHtml = await (await app.request('/')).text();
      const discDoc = parseDoc(discHtml, 'http://localhost/');
      try {
        expect(discDoc.doc.querySelector('[data-header-settings-link]')?.getAttribute('href')).toBe('/settings?from=discover');
      } finally {
        await discDoc.close();
      }

      const libHtml = await (await app.request('/@lin?tab=library')).text();
      expect(libHtml).toContain('href="/settings" class="dropdown-menu-item" data-header-settings-link');
      const libDoc = parseDoc(libHtml, 'http://localhost/@lin?tab=library');
      try {
        // After client mount on ?tab=library, nav-glider dynamically syncs href and switches cleanly back on me tab
        const link = libDoc.doc.querySelector('[data-header-settings-link]')!;
        expect(link.getAttribute('href')).toBe('/settings?from=library');
        (libDoc.doc.querySelector('.header-space-tabs [data-np-tab-btn="me"]') as unknown as HappyElement).click();
        expect(link.getAttribute('href')).toBe('/settings');
      } finally {
        await libDoc.close();
      }

      // Client-side space tab switch updates [data-header-settings-link] dynamically (me -> library -> me)
      const meHtml = await (await app.request('/@lin?tab=me')).text();
      const meDoc = parseDoc(meHtml, 'http://localhost/@lin?tab=me');
      try {
        const settingsLink = meDoc.doc.querySelector('[data-header-settings-link]')!;
        expect(settingsLink.getAttribute('href')).toBe('/settings');
        (meDoc.doc.querySelector('.header-space-tabs [data-np-tab-btn="library"]') as unknown as HappyElement).click();
        expect(settingsLink.getAttribute('href')).toBe('/settings?from=library');
        (meDoc.doc.querySelector('.header-space-tabs [data-np-tab-btn="me"]') as unknown as HappyElement).click();
        expect(settingsLink.getAttribute('href')).toBe('/settings');
      } finally {
        await meDoc.close();
      }

      // Default Settings -> [ 空间  设置 ], from=library -> [ 库  设置 ], Referer / -> [ 发现  设置 ]
      const cases: Array<{ url: string; referer?: string; expected: [string, string]; href: string }> = [
        { url: 'https://touched.page/settings', expected: ['空间', '设置'], href: '/@lin' },
        { url: 'https://touched.page/settings?from=library', expected: ['库', '设置'], href: '/@lin?tab=library' },
        { url: 'https://touched.page/settings', referer: 'https://touched.page/', expected: ['发现', '设置'], href: '/' },
      ];
      for (const tc of cases) {
        const html = await (
          await app.request(tc.url, { headers: tc.referer ? { referer: tc.referer } : undefined })
        ).text();
        const { doc, close } = parseDoc(html, tc.url);
        try {
          assertZeroPillSymbols(doc);
          const items = Array.from(doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
          expect(items.map(el => el.textContent?.trim())).toEqual(tc.expected);
          expect(items[0].getAttribute('href')).toBe(tc.href);
          expect(items[1].getAttribute('aria-current')).toBe('page');
          expect(items[1].hasAttribute('href')).toBe(false);
          // Desktop banner row & redundant mobile overview H1 retired; Mobile Scheme A Account Summary & subbar remain intact
          expect(doc.querySelector('.tp-settings-header')).toBeNull();
          expect(doc.querySelector('.tp-settings-mob-home-title')).toBeNull();
          expect(doc.querySelector('.tp-settings-mob-account-card')).not.toBeNull();
          expect(doc.querySelector('[data-settings-mob-subbar] [data-settings-mob-back]')).not.toBeNull();
        } finally {
          await close();
        }
      }

      // POST /settings/profile preserves `from` return pill & clicking active 设置 does NOT falsely open unsaved dialog
      const postRes = await app.request('/settings/profile', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ displayName: '林深', from: 'library' }).toString(),
      });
      expect(postRes.status).toBe(200);
      const { win, doc, close } = parseDoc(await postRes.text(), 'http://localhost/settings/profile');
      try {
        expect(doc.querySelector('.header-space-tabs [data-pill-return-link="settings"]')?.textContent?.trim()).toBe('库');
        const nameInput = doc.querySelector('[data-settings-profile-form] input[name="displayName"]') as unknown as HappyInput;
        nameInput.value = '临时昵称';
        nameInput.dispatchEvent(new win.Event('input', { bubbles: true }));
        const currentPill = doc.querySelector('.header-space-tabs [data-settings-pill-current]') as unknown as HappyElement;
        currentPill.click();
        expect(doc.getElementById('pn-edit-confirm-dialog')?.hasAttribute('open')).toBe(false);
        const returnPill = doc.querySelector('.header-space-tabs [data-pill-return-link="settings"]') as unknown as HappyElement;
        returnPill.click();
        expect(doc.getElementById('pn-edit-confirm-dialog')?.hasAttribute('open')).toBe(true);
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  }, 15000);

  it('3. Work Editor: exact 2-item [ 库  编辑 ] pill even from /works/:id, inline card-bar tabs [ 评价 主题 媒体 ], unsaved guard on 库, card-header Save, zero huddled [←][保存]', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      // Even when entered with ?from=work, first pill item stays exact 库 targeting Library
      const fromWorkHtml = await (await app.request('/@lin/works/disco-elysium/edit?from=work')).text();
      const fromWork = parseDoc(fromWorkHtml, 'http://localhost/@lin/works/disco-elysium/edit?from=work');
      try {
        assertZeroPillSymbols(fromWork.doc);
        const items = Array.from(fromWork.doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
        expect(items.map(el => el.textContent?.trim())).toEqual(['库', '编辑']);
        expect(items[0].getAttribute('href')).toBe('/@lin?tab=library&work=disco-elysium');
        expect(items[0].hasAttribute('data-work-edit-leave-link')).toBe(true);
        const cardTabs = Array.from(fromWork.doc.querySelectorAll('.pn-edit-card-bar [role="tab"][data-work-edit-tab]'));
        expect(cardTabs.map(el => el.textContent?.trim())).toEqual(['评价', '主题', '媒体']);
      } finally {
        await fromWork.close();
      }

      const locales: Array<[string, [string, string], [string, string, string]]> = [
        ['zh-CN', ['库', '编辑'], ['评价', '主题', '媒体']],
        ['zh-TW', ['庫', '編輯'], ['評價', '主題', '媒體']],
        ['en', ['Library', 'Edit'], ['Review', 'Themes', 'Media']],
        ['ja', ['ライブラリ', '編集'], ['レビュー', 'テーマ', 'メディア']],
        ['ko', ['라이브러리', '편집'], ['평가', '테마', '미디어']],
      ];
      for (const [hl, expectedPill, expectedCardTabs] of locales) {
        const html = await (await app.request(`/@lin/works/disco-elysium/edit?hl=${hl}`)).text();
        const { doc, close } = parseDoc(html, `http://localhost/@lin/works/disco-elysium/edit?hl=${hl}`);
        try {
          assertZeroPillSymbols(doc);
          const items = Array.from(doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
          expect(items.map(el => el.textContent?.trim())).toEqual(expectedPill);
          expect(items[0].getAttribute('href')).toBe('/@lin?tab=library&work=disco-elysium');
          expect(items[0].hasAttribute('data-work-edit-leave-link')).toBe(true);
          const cardTabs = Array.from(doc.querySelectorAll('.pn-edit-card-bar [role="tab"][data-work-edit-tab]'));
          expect(cardTabs.map(el => el.textContent?.trim())).toEqual(expectedCardTabs);
          expect(doc.querySelector('.pn-edit-topbar')).toBeNull();
          expect(doc.querySelector('.pn-work-edit-back')).toBeNull();
        } finally {
          await close();
        }
      }

      // Interactive: zero redundant card header title; card-bar tab switch toggles panels; dirty form + click 库 opens unsaved confirm with _pendingLeaveHref
      const html = await (await app.request('/@lin/works/disco-elysium/edit')).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/@lin/works/disco-elysium/edit');
      try {
        const cardBar = doc.querySelector('.pn-edit-main .pn-edit-card-bar')!;
        expect(cardBar).not.toBeNull();
        expect(cardBar.querySelector('.pn-edit-card-title')).toBeNull();
        expect(doc.querySelector('[data-work-edit-title-for]')).toBeNull();
        expect(doc.querySelector('.pn-edit-shell > h1.sr-only')).not.toBeNull();
        expect(cardBar.querySelector('[data-work-edit-save-btn]')).not.toBeNull();

        const generalP = doc.querySelector('[data-work-edit-panel="general"]') as unknown as HappyElement;
        const curationP = doc.querySelector('[data-work-edit-panel="curation"]') as unknown as HappyElement;
        const mediaP = doc.querySelector('[data-work-edit-panel="media"]') as unknown as HappyElement;
        expect(generalP.hidden).toBe(false);
        expect(curationP.hidden).toBe(true);
        expect(mediaP.hidden).toBe(true);

        (doc.querySelector('.pn-edit-card-bar [role="tab"][data-work-edit-tab="curation"]') as unknown as HappyElement).click();
        expect(generalP.hidden).toBe(true);
        expect(curationP.hidden).toBe(false);

        (doc.querySelector('.pn-edit-card-bar [role="tab"][data-work-edit-tab="general"]') as unknown as HappyElement).click();
        expect(generalP.hidden).toBe(false);
        expect(curationP.hidden).toBe(true);

        // Mobile right-swipe from 评价 does NOT accidentally navigate to 库
        const generalPanel = doc.querySelector('[data-work-edit-panel="general"]') as unknown as HappyElement;
        const ts = new win.Event('touchstart', { bubbles: true });
        (ts as unknown as { touches: Array<{ clientX: number; clientY: number }> }).touches = [{ clientX: 80, clientY: 200 }];
        generalPanel.dispatchEvent(ts);
        const te = new win.Event('touchend', { bubbles: true });
        (te as unknown as { changedTouches: Array<{ clientX: number; clientY: number }> }).changedTouches = [{ clientX: 280, clientY: 202 }];
        generalPanel.dispatchEvent(te);
        expect(generalPanel.hidden).toBe(false);

        // Dirty note + click 库 triggers unsaved-changes leave dialog targeting library
        const noteIn = doc.querySelector('textarea[name="note"]') as unknown as HappyInput;
        noteIn.value = '有未保存的评价';
        noteIn.dispatchEvent(new win.Event('input', { bubbles: true }));
        const libPill = doc.querySelector('.header-space-tabs [data-pill-return-link="work-edit"]') as unknown as HappyElement;
        libPill.click();
        const dlg = doc.getElementById('pn-edit-confirm-dialog') as unknown as {
          hasAttribute: (k: string) => boolean;
          _pendingLeaveHref?: string | null;
          _pendingSwitchTab?: string | null;
        };
        expect(dlg.hasAttribute('open')).toBe(true);
        expect(dlg._pendingLeaveHref).toBe('/@lin?tab=library&work=disco-elysium');
        expect(dlg._pendingSwitchTab).toBeNull();
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  }, 15000);

  it('4. Topic Editor ([ 库  主题 ] / [ 主题  编辑 ] / [ 设置  主题 ]) retires back banner, preserves mobile dock, and Post Editor keeps far-left Back + far-right Save', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const topic = app.store.studyFor('lin').topics[0];
      expect(topic).toBeTruthy();

      // Default Topic Editor (from Library) -> [ 库  主题 ]
      const libEditHtml = await (await app.request(`/@lin/topics/${topic.id}/edit`)).text();
      const libEdit = parseDoc(libEditHtml, `http://localhost/@lin/topics/${topic.id}/edit`);
      try {
        assertZeroPillSymbols(libEdit.doc);
        const items = Array.from(libEdit.doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
        expect(items.map(el => el.textContent?.trim())).toEqual(['库', '主题']);
        expect(items[0].getAttribute('href')).toBe('/@lin?tab=library');
        expect(items[1].getAttribute('aria-current')).toBe('page');
        expect(libEdit.doc.querySelector('.pn-edit-topbar')).toBeNull();
        expect(libEdit.doc.querySelector('.pn-topic-picker-titles .pn-topic-edit-actions-bar')).not.toBeNull();
      } finally {
        await libEdit.close();
      }

      // From Topic Share Page (?from=topic) -> [ 主题  编辑 ]
      const fromTopicHtml = await (await app.request(`/@lin/topics/${topic.id}/edit?from=topic`)).text();
      const fromTopic = parseDoc(fromTopicHtml, `http://localhost/@lin/topics/${topic.id}/edit?from=topic`);
      try {
        assertZeroPillSymbols(fromTopic.doc);
        const items = Array.from(fromTopic.doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
        expect(items.map(el => el.textContent?.trim())).toEqual(['主题', '编辑']);
        expect(items[0].getAttribute('href')).toBe(`/t/${topic.id}`);
      } finally {
        await fromTopic.close();
      }

      // From Settings (same-origin Referer /settings) -> [ 设置  主题 ]
      const fromSettingsHtml = await (
        await app.request('https://touched.page/@lin/topics/global/edit', {
          headers: { referer: 'https://touched.page/settings' },
        })
      ).text();
      const fromSettings = parseDoc(fromSettingsHtml, 'https://touched.page/@lin/topics/global/edit');
      try {
        assertZeroPillSymbols(fromSettings.doc);
        const items = Array.from(fromSettings.doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
        expect(items.map(el => el.textContent?.trim())).toEqual(['设置', '主题']);
        expect(items[0].getAttribute('href')).toBe('/settings#settings-profile');
      } finally {
        await fromSettings.close();
      }

      // New Topic (/topics/new) -> [ 库  主题 ] with zero .pn-edit-topbar
      const newTopicHtml = await (await app.request('/@lin/topics/new')).text();
      const newTopic = parseDoc(newTopicHtml, 'http://localhost/@lin/topics/new');
      try {
        assertZeroPillSymbols(newTopic.doc);
        expect(Array.from(newTopic.doc.querySelectorAll('.header-space-tabs .np-tab-trigger')).map(el => el.textContent?.trim())).toEqual(['库', '主题']);
        expect(newTopic.doc.querySelector('.pn-edit-topbar')).toBeNull();
      } finally {
        await newTopic.close();
      }

      // Mobile CSS: Topic Editor no longer hides .site-header bottom dock, 4-item pill fits 360px cleanly,
      // and mobile Work Editor flex column overrides desktop align-items: start with stretch + 100% bounds
      expect(NAV_CSS).not.toContain('body:has(.pn-topic-studio-layout) .site-header');
      expect(GLOBAL_STUDY_CSS).toContain('.header-space-tabs:has(.np-tab-trigger:nth-of-type(4)) .np-tab-trigger');
      expect(GLOBAL_STUDY_CSS).toContain('display: flex; flex-direction: column; align-items: stretch; gap: 0.25rem;');
      expect(GLOBAL_STUDY_CSS).toContain('width: 100%; max-width: 100%; box-sizing: border-box;');
      expect(GLOBAL_STUDY_CSS).toContain('position: sticky; top: var(--tp-safe-top, env(safe-area-inset-top, 0px)); z-index: 45; box-sizing: border-box; width: auto; align-self: stretch;');

      // Post Editor (/@lin/blog/new): verify Back sits far-left (.tp-writer-header-left) and Save/Publish far-right (.pill-bar) via justify-content: space-between
      const writerHtml = await (await app.request('/@lin/blog/new')).text();
      const writer = parseDoc(writerHtml, 'http://localhost/@lin/blog/new');
      try {
        const header = writer.doc.querySelector('.essay-reader-actions.tp-writer-header')!;
        expect(header).not.toBeNull();
        const left = header.children[0];
        const right = header.children[1];
        expect(left?.classList.contains('tp-writer-header-left')).toBe(true);
        expect(left?.querySelector('a[href="/@lin?tab=blog"]')).not.toBeNull();
        expect(right?.classList.contains('pill-bar')).toBe(true);
        expect(right?.querySelector('button[type="submit"][form="blog-publish-form"]')).not.toBeNull();
        expect(right?.querySelector('a[href="/@lin?tab=blog"]')).toBeNull();
        expect(GLOBAL_STUDY_CSS).toMatch(/\.essay-reader-actions\s*\{[^}]*justify-content:\s*space-between/);
      } finally {
        await writer.close();
      }
    } finally {
      cleanup();
    }
  }, 15000);
});
