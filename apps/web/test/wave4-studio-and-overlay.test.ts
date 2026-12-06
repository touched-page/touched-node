import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement, type HTMLInputElement as HappyInput } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS, type CreateWebAppOptions, type DemoWork } from '../src/index.js';
import { renderTopicPage } from '../src/views/topic-page.view.js';
import { renderWorkPageHtml } from '../src/views/work.view.js';
import { renderLibraryWorkbenchClicks } from '../src/client/library-workbench-clicks.js';
import { renderLibraryWorkbenchEvents } from '../src/client/library-workbench-events.js';

function createIsolatedApp(opts: Partial<CreateWebAppOptions> = {}) {
  const dir = mkdtempSync('/tmp/opencode/wave4-studio-overlay-');
  const app = createWebApp({ persistFilePath: join(dir, 'state.json'), defaultUserHandle: 'lin', enableDemoAuth: true, allowLiveFetch: false, ...opts });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/works/search?from=library') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

const jsonPost = (body: Record<string, unknown>) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
  body: JSON.stringify(body),
});

describe('Wave 4 — Full-Page Add Work Studio, 1-Click 关联已有, Personal Overlay Isolation & Community #tags', () => {
  it('1. Full-Page Add Work Studio (/works/search): signed-in pill + panels + guest restriction + zero retired dialog on library', async () => {
    const signed = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const libHtml = await (await signed.app.request('/@lin?tab=library')).text();
      const libParsed = parseDoc(libHtml, 'http://localhost/@lin?tab=library');
      try {
        expect(libParsed.doc.getElementById('pn-add-work-dialog')).toBeNull();
        expect(libParsed.doc.querySelector('.pn-sidebar-toprow [data-add-work-link]')?.getAttribute('href')).toBe('/works/search?from=library');
      } finally { await libParsed.close(); }

      const studioHtml = await (await signed.app.request('/works/search?from=library', { headers: { accept: 'text/html' } })).text();
      const { doc, close } = parseDoc(studioHtml, 'http://localhost/works/search?from=library');
      try {
        const pillItems = Array.from(doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
        expect(pillItems.map(el => el.textContent?.trim())).toEqual(['库', '搜索', '新建']);
        expect(pillItems[0].getAttribute('href')).toBe('/@lin?tab=library');
        expect(pillItems[0].getAttribute('data-pill-return-link')).toBe('works-search');
        const pillTabs = Array.from(doc.querySelectorAll('.header-space-tabs [data-ws-studio-tab]'));
        expect(pillTabs.map(el => el.getAttribute('data-ws-studio-tab'))).toEqual(['search', 'create']);
        expect(pillTabs.map(el => el.textContent?.trim())).toEqual(['搜索', '新建']);
        expect(pillTabs[0].getAttribute('aria-selected')).toBe('true');
        expect(pillTabs[1].getAttribute('aria-selected')).toBe('false');
        expect(doc.querySelector('.tp-ws-head')).toBeNull();
        expect(doc.querySelector('a[data-ws-back-library]')).toBeNull();

        const searchPanel = doc.querySelector('[data-ws-panel="search"]') as HappyElement;
        const createPanel = doc.querySelector('[data-ws-panel="create"]') as HappyElement;
        expect(searchPanel.hidden).toBe(false);
        expect(createPanel.hidden).toBe(true);
        const createSelects = Array.from(createPanel.querySelectorAll('select'));
        expect(createSelects.length).toBeGreaterThanOrEqual(2);
        for (const sel of createSelects) expect(sel.hasAttribute('data-tp-select')).toBe(true);

        (pillTabs[1] as unknown as HappyElement).click();
        expect(searchPanel.hidden).toBe(true);
        expect(createPanel.hidden).toBe(false);
        expect(pillTabs[1].getAttribute('aria-selected')).toBe('true');
      } finally { await close(); }
    } finally { signed.cleanup(); }

    const guest = createIsolatedApp({ defaultUserHandle: null });
    try {
      const guestHtml = await (await guest.app.request('/works/search', { headers: { accept: 'text/html' } })).text();
      const { doc, close } = parseDoc(guestHtml, 'http://localhost/works/search');
      try {
        expect(doc.querySelector('.header-space-tabs')).toBeNull();
        expect(doc.querySelector('[data-ws-panel="create"]')).toBeNull();
        expect(doc.querySelector('[data-ws-back-library]')).toBeNull();
        expect(doc.querySelector('[data-ws-guest-hint] a[href="/login?returnTo=/works/search"]')).not.toBeNull();
      } finally { await close(); }
    } finally { guest.cleanup(); }
  });

  it('2. 1-Click 关联已有 interactive flow (HappyDOM): opens .tp-ws-link-popover, calls POST /works/:id/link-source, updates linked/proposed badge, clears cache & fires Toast', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin', catalogEdgeUrl: 'https://edge.example' });
    try {
      const html = await (await app.request('/works/search?from=library&q=%E6%9E%81%E4%B9%90', { headers: { accept: 'text/html' } })).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/works/search?from=library&q=%E6%9E%81%E4%B9%90');
      try {
        expect(doc.querySelectorAll('[data-ws-local-results] [data-ws-work-id]').length).toBeGreaterThan(0);

        const clearCacheSpy = vi.fn();
        (win as unknown as { __tpClearSoftNavCache?: () => void }).__tpClearSoftNavCache = clearCacheSpy;

        const linkCalls: Array<{ url: string; body: Record<string, unknown> }> = [];
        win.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          if (url.startsWith('/works/search')) {
            return new Response(
              JSON.stringify({
                works: [{
                  id: 'disco-elysium', title: '极乐迪斯科', primaryTitle: '极乐迪斯科', category: 'game',
                  subtype: 'rpg', releaseYear: 2019, creatorText: 'ZA/UM', coverUrl: '', isNsfw: false, inLibrary: true, sources: [],
                }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url.startsWith('https://api.bgm.tv/')) {
            return new Response(
              JSON.stringify({
                data: [{
                  id: 999001, type: 4, name: 'Disco Elysium', name_cn: '极乐迪斯科 最终剪辑版',
                  date: '2021-03-30', nsfw: false, images: { large: 'https://lain.bgm.tv/pic/cover/l/de.jpg' },
                }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url.startsWith('https://edge.example/v1/steam/search')) {
            return new Response(
              JSON.stringify({
                query: '极乐', media: 'all', providersUsed: ['steam'], degradedProviders: [], cached: false,
                candidates: [{
                  namespace: 'steam', externalId: '999002', canonicalUrl: 'https://store.steampowered.com/app/999002/',
                  title: 'Disco Elysium Final Cut', mediaType: 'game', releaseYear: 2021, creator: 'ZA/UM',
                  coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/999002/library_600x900.jpg', isNsfw: false, sourceName: 'Steam', inLibrary: false,
                }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url.startsWith('https://edge.example/')) {
            return new Response(JSON.stringify({ candidates: [], providersUsed: [], degradedProviders: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          if (url === 'https://api.vndb.org/kana/vn' || url.startsWith('https://itunes.apple.com/') || url.startsWith('https://www.googleapis.com/')) {
            return new Response(JSON.stringify({ results: [], totalItems: 0 }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          if (url === '/works/catalog-overlay') {
            return new Response(JSON.stringify({ overlay: {} }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          if (url === '/works/disco-elysium/link-source') {
            const parsedBody = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
            linkCalls.push({ url, body: parsedBody });
            if (parsedBody.namespace === 'steam') {
              return new Response(
                JSON.stringify({ ok: true, status: 'proposed', workId: 'disco-elysium', canonicalKey: 'disco-elysium', proposalId: 'prop-1' }),
                { status: 200, headers: { 'content-type': 'application/json' } },
              );
            }
            return new Response(
              JSON.stringify({ ok: true, status: 'linked', workId: 'disco-elysium', canonicalKey: 'disco-elysium' }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          return new Response('{}', { status: 404 });
        }) as unknown as typeof win.fetch;

        const form = doc.querySelector('[data-works-search-form]') as HappyElement;
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 40));

        const rows = Array.from(doc.querySelectorAll('[data-ws-external-results] .tp-catalog-row')) as HappyElement[];
        expect(rows).toHaveLength(2);
        const bgmRow = rows.find(r => r.getAttribute('data-catalog-namespace') === 'bangumi')!;
        const steamRow = rows.find(r => r.getAttribute('data-catalog-namespace') === 'steam')!;
        for (const row of [bgmRow, steamRow]) {
          const linkBtn = row.querySelector('[data-catalog-link-existing]') as HappyElement | null;
          const matBtn = row.querySelector('[data-catalog-materialize]') as HappyElement | null;
          expect(linkBtn).not.toBeNull();
          expect(linkBtn?.hidden).toBe(false);
          expect(linkBtn?.textContent?.trim()).toBe('关联已有');
          expect(matBtn).not.toBeNull();
          expect(matBtn?.textContent?.trim()).toBe('+ 入库');
        }

        // Bangumi row -> linked status
        (bgmRow.querySelector('[data-catalog-link-existing]') as HappyElement).click();
        const pop1 = doc.querySelector('.tp-ws-link-popover[data-ws-link-popover]') as HappyElement | null;
        expect(pop1).not.toBeNull();
        const target1 = pop1?.querySelector('[data-ws-link-target="disco-elysium"]') as HappyElement | null;
        expect(target1).not.toBeNull();
        target1!.click();
        await new Promise(r => setTimeout(r, 30));

        expect(linkCalls).toHaveLength(1);
        expect(linkCalls[0].body).toMatchObject({ namespace: 'bangumi', externalId: '999001' });
        expect(doc.querySelector('.tp-ws-link-popover')).toBeNull();
        const linkedBadge = bgmRow.querySelector('a.tp-ws-linked-badge[data-ws-linked="linked"]');
        expect(linkedBadge?.textContent?.trim()).toBe('✓ 已关联');
        expect(linkedBadge?.getAttribute('href')).toBe('/works/disco-elysium');
        expect(bgmRow.querySelector('a[data-catalog-title-slot]')?.getAttribute('href')).toBe('/works/disco-elysium');
        const toast = doc.getElementById('tp-global-toast') as HappyElement;
        expect(toast.hidden).toBe(false);
        expect(toast.textContent).toContain('已关联到《');
        expect(clearCacheSpy).toHaveBeenCalledTimes(1);

        // Steam row -> proposed status
        (steamRow.querySelector('[data-catalog-link-existing]') as HappyElement).click();
        const pop2 = doc.querySelector('.tp-ws-link-popover[data-ws-link-popover]') as HappyElement | null;
        expect(pop2).not.toBeNull();
        (pop2?.querySelector('[data-ws-link-target="disco-elysium"]') as HappyElement).click();
        await new Promise(r => setTimeout(r, 30));

        expect(linkCalls).toHaveLength(2);
        const proposedBadge = steamRow.querySelector('span.tp-ws-linked-badge.is-proposed[data-ws-linked="proposed"]');
        expect(proposedBadge?.textContent?.trim()).toBe('✓ 已提交关联');
        expect(toast.textContent).toContain('已提交关联建议');
        expect(clearCacheSpy).toHaveBeenCalledTimes(2);
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('3. Personal Overlay Isolation & STRICT_PUBLIC_CUSTOM_COVER_ALLOWLIST across Library, Topic, Discover, Work & Search', async () => {
    const ownerEnv = createIsolatedApp({ defaultUserHandle: 'lin' });
    const visitorEnv = createIsolatedApp({ defaultUserHandle: 'haruka' });
    const globalCover = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/632470/library_600x900.jpg';
    const unverifiedCover = 'https://my-blog.example/poster.jpg';
    const verifiedCustomCover = 'https://lain.bgm.tv/pic/cover/l/custom-verified.jpg';
    const personalTitle = '极乐迪斯科·私人导演剪辑版';

    const work = ownerEnv.app.store.state.works['disco-elysium'];
    work.primaryTitle = '极乐迪斯科';
    work.titlesI18n = { 'zh-CN': ['极乐迪斯科'], en: ['Disco Elysium'] };
    work.category = 'game';
    work.subtype = 'rpg';
    work.coverUrl = globalCover;
    work.isNsfw = false;

    const linStudy = ownerEnv.app.store.studyFor('lin');
    const st = linStudy.states.find(s => s.workId === 'disco-elysium')!;
    st.visibility = 'public'; st.systemList = '5'; st.rating = 5; st.summaryNote = '个人覆盖测试评语';
    linStudy.topics = [{
      id: 'topic-overlay-1', title: '私人覆盖清单', description: '验证个人覆盖隔离', visibility: 'public',
      items: [{ workId: 'disco-elysium', workTitle: '极乐迪斯科', category: 'game', globalRating: 5, topicScore: 5, contextNote: '' }],
    }];
    ownerEnv.app.store.save();

    try {
      const saveRes = await ownerEnv.app.request('/@lin/works/disco-elysium/edit?tab=media', jsonPost({
        activeTab: 'media', customTitle: personalTitle, customCategory: 'book', customCoverUrl: unverifiedCover, customNsfw: 'true',
      }));
      expect(saveRes.status).toBe(200);
      const savedState = ownerEnv.app.store.studyFor('lin').states.find(s => s.workId === 'disco-elysium')!;
      expect(savedState).toMatchObject({ customTitle: personalTitle, customCategory: 'book', customCoverUrl: unverifiedCover, customNsfw: true });

      Object.assign(visitorEnv.app.store.state.works['disco-elysium'], ownerEnv.app.store.state.works['disco-elysium']);
      visitorEnv.app.store.state.studiesByHandle.lin = JSON.parse(JSON.stringify(ownerEnv.app.store.studyFor('lin')));

      // Owner Library & /t/:topicId render personal overlay
      const ownLib = parseDoc(await (await ownerEnv.app.request('/@lin?tab=library&work=disco-elysium')).text());
      try {
        expect(ownLib.doc.querySelector('#pn-stage-title')?.textContent).toContain(personalTitle);
        expect(ownLib.doc.querySelector('#pn-stage-cat')?.textContent).toBe('书籍');
        expect(ownLib.doc.querySelector('#pn-stage-boxart')?.getAttribute('src')).toBe(unverifiedCover);
        expect(ownLib.doc.querySelector('[data-pn-work-select="disco-elysium"]')?.getAttribute('data-pn-category')).toBe('book');
        expect(ownLib.doc.querySelector('[data-pn-work-select="disco-elysium"]')?.getAttribute('data-pn-nsfw')).toBe('true');
      } finally { await ownLib.close(); }

      const ownTopicHtml = await (await ownerEnv.app.request('/t/topic-overlay-1')).text();
      expect(ownTopicHtml).toContain(personalTitle);
      expect(ownTopicHtml).toContain(unverifiedCover);

      // renderTopicPage directly verifies full personal customCategory + customNsfw + customTitle + customCoverUrl support
      const directTopicHtml = renderTopicPage({
        display: { locale: 'zh-CN', viewer: { handle: 'lin', displayName: '林深' }, avatars: {} },
        siteOrigin: 'https://touched.page',
        initialView: 'list',
        data: {
          topic: ownerEnv.app.store.studyFor('lin').topics[0],
          owner: { handle: 'lin', displayName: '林深', bio: '' },
          items: [{
            workId: 'disco-elysium', work: ownerEnv.app.store.state.works['disco-elysium'], topicScore: 5, contextNote: '', sortOrder: 0,
            ownerState: {
              rating: 5, systemList: '5', summaryNote: '个人覆盖测试评语', customTitle: personalTitle,
              customCategory: 'book', customNsfw: true, customCoverUrl: unverifiedCover, visibility: 'public', updatedAt: '2026-12-03',
            },
          }],
          hiddenPrivateCount: 0, isOwner: true, viewerFollowingOwner: false, viewerLibraryWorkIds: ['disco-elysium'], avatars: {},
        },
      });
      const directParsed = parseDoc(directTopicHtml, 'https://touched.page/t/topic-overlay-1');
      try {
        expect(directParsed.doc.querySelector('.tp-track-title')?.textContent).toContain(personalTitle);
        expect(directParsed.doc.querySelector('.tp-track-meta-text')?.textContent).toContain('书籍');
        expect(directParsed.doc.querySelector('.tp-track-poster img')?.getAttribute('src')).toBe(unverifiedCover);
        expect(directParsed.doc.querySelector('.tp-track-poster.is-nsfw-blurred')).not.toBeNull();
      } finally { await directParsed.close(); }

      // Home / strictly shows global canonical values even for owner; visitors & guests strictly see global canonical across /, /works/:id, and /works/search
      for (const [env, path] of [
        [ownerEnv, '/?tab=latest'],
        [visitorEnv, '/?tab=latest'],
        [visitorEnv, '/works/disco-elysium'],
        [visitorEnv, '/works/search?q=%E6%9E%81%E4%B9%90'],
      ] as const) {
        const parsed = parseDoc(await (await env.app.request(path, { headers: { accept: 'text/html' } })).text());
        try {
          const mainHtml = parsed.doc.querySelector('main')?.innerHTML || '';
          expect(mainHtml, `${path} main must not leak personal customTitle`).not.toContain(personalTitle);
          expect(mainHtml, `${path} main must not leak personal customCoverUrl`).not.toContain(unverifiedCover);
          expect(mainHtml, `${path} main must keep global coverUrl`).toContain(globalCover);
        } finally { await parsed.close(); }
      }
      // Wave 32: Owner viewing /works/:id sees own personal overlay in hero while OG tags stay strictly safe/global; visitor sees global canonical only
      const workOwnerDoc = parseDoc(await (await ownerEnv.app.request('/works/disco-elysium')).text());
      try {
        expect(workOwnerDoc.doc.querySelector('h1')?.textContent).toContain(personalTitle);
        expect(workOwnerDoc.doc.querySelector('.emby-meta-ribbon')?.textContent).toContain('书籍');
        expect(workOwnerDoc.doc.querySelector('[data-work-cover] img')?.getAttribute('src')).toBe(unverifiedCover);
        expect(workOwnerDoc.doc.querySelector('meta[property="og:title"]')?.getAttribute('content')).not.toContain(personalTitle);
        expect(workOwnerDoc.doc.querySelector('meta[property="og:image"]')?.getAttribute('content')).not.toContain(unverifiedCover);
      } finally { await workOwnerDoc.close(); }
      const workVisitorDoc = parseDoc(await (await visitorEnv.app.request('/works/disco-elysium')).text());
      try {
        expect(workVisitorDoc.doc.querySelector('.emby-meta-ribbon')?.textContent).toContain('游戏');
        expect(workVisitorDoc.doc.querySelector('.emby-meta-ribbon')?.textContent).not.toContain('书籍');
      } finally { await workVisitorDoc.close(); }
      const searchJson = (await (await visitorEnv.app.request('/works/search?format=json&q=%E6%9E%81%E4%B9%90')).json()) as {
        works: Array<{ id: string; title: string; category: string; coverUrl: string; isNsfw: boolean }>;
      };
      expect(searchJson.works.find(w => w.id === 'disco-elysium')).toMatchObject({ title: '极乐迪斯科', category: 'game', coverUrl: globalCover, isNsfw: false });

      const readCover = async (env: ReturnType<typeof createIsolatedApp>, path: string, sel: string) => {
        const p = parseDoc(await (await env.app.request(path)).text());
        try { return { src: p.doc.querySelector(sel)?.getAttribute('src') ?? '', mainHtml: p.doc.querySelector('main')?.innerHTML || '' }; }
        finally { await p.close(); }
      };

      // STRICT_PUBLIC_CUSTOM_COVER_ALLOWLIST=false (default): visitor sees owner's https:// customCoverUrl
      vi.stubEnv('STRICT_PUBLIC_CUSTOM_COVER_ALLOWLIST', 'false');
      expect((await readCover(visitorEnv, '/@lin?tab=library&work=disco-elysium', '#pn-stage-boxart')).src).toBe(unverifiedCover);
      expect((await readCover(visitorEnv, '/t/topic-overlay-1', '.tp-track-poster img')).src).toBe(unverifiedCover);

      // STRICT_PUBLIC_CUSTOM_COVER_ALLOWLIST=true: visitor falls back to global coverUrl, while owner keeps seeing own unverified cover
      vi.stubEnv('STRICT_PUBLIC_CUSTOM_COVER_ALLOWLIST', 'true');
      const vLibStrict = await readCover(visitorEnv, '/@lin?tab=library&work=disco-elysium', '#pn-stage-boxart');
      const vTopicStrict = await readCover(visitorEnv, '/t/topic-overlay-1', '.tp-track-poster img');
      expect(vLibStrict.mainHtml).not.toContain(unverifiedCover);
      expect(vLibStrict.src).toBe(globalCover);
      expect(vTopicStrict.mainHtml).not.toContain(unverifiedCover);
      expect(vTopicStrict.src).toBe(globalCover);
      expect((await readCover(ownerEnv, '/@lin?tab=library&work=disco-elysium', '#pn-stage-boxart')).src).toBe(unverifiedCover);
      expect((await readCover(ownerEnv, '/t/topic-overlay-1', '.tp-track-poster img')).src).toBe(unverifiedCover);

      // Verified CDN custom cover still renders to visitor even with STRICT_PUBLIC_CUSTOM_COVER_ALLOWLIST=true
      visitorEnv.app.store.studyFor('lin').states.find(s => s.workId === 'disco-elysium')!.customCoverUrl = verifiedCustomCover;
      expect((await readCover(visitorEnv, '/@lin?tab=library&work=disco-elysium', '#pn-stage-boxart')).src).toBe(verifiedCustomCover);
      expect((await readCover(visitorEnv, '/t/topic-overlay-1', '.tp-track-poster img')).src).toBe(verifiedCustomCover);
    } finally {
      vi.unstubAllEnvs();
      ownerEnv.cleanup();
      visitorEnv.cleanup();
    }
  });

  it('4. Work Editor Tab 3 calm controls (customTitle reset, customCategory, customNsfw, zero box-in-box/emojis) & /works/:id Community #tag pills', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const emojiRe = /\p{Extended_Pictographic}/u;
      const editHtml = await (await app.request('/@lin/works/disco-elysium/edit?tab=media')).text();
      const { win, doc, close } = parseDoc(editHtml, 'http://localhost/@lin/works/disco-elysium/edit?tab=media');
      try {
        expect(emojiRe.test(doc.querySelector('.pn-edit-shell')?.textContent || '')).toBe(false);
        const mediaPanel = doc.querySelector('[data-work-edit-panel="media"]') as HappyElement;
        const customTitleIn = mediaPanel.querySelector('input[name="customTitle"]') as HappyInput;
        const resetBtn = customTitleIn.closest('.pn-edit-input-with-reset')?.querySelector('[data-reset-field-btn]') as HappyElement;
        expect(customTitleIn.getAttribute('placeholder')).toContain('沿用默认');
        expect(resetBtn).not.toBeNull();

        const catSel = mediaPanel.querySelector('select[name="customCategory"]') as HappyElement;
        const nsfwSel = mediaPanel.querySelector('select[name="customNsfw"]') as HappyElement;
        expect(catSel.hasAttribute('data-tp-select')).toBe(true);
        expect(nsfwSel.hasAttribute('data-tp-select')).toBe(true);

        // Zero box-in-box nesting inside Tab 3, short placeholders, >=32px reset hit target, borderless shared notice & #F4F5F8 light canvas
        const coverIn = mediaPanel.querySelector('input[name="customCoverUrl"]') as HappyInput;
        const backdropIn = mediaPanel.querySelector('input[name="customBackdropUrl"]') as HappyInput;
        expect(coverIn.getAttribute('placeholder')).toBe('沿用默认');
        expect(coverIn.getAttribute('placeholder')).not.toContain('http');
        expect(coverIn.getAttribute('data-default-value')).toMatch(/^https?:\/\//);
        expect(backdropIn.getAttribute('placeholder')).not.toContain('http');
        const sharedNotice = mediaPanel.querySelector('[data-work-shared-meta-notice]');
        expect(sharedNotice).not.toBeNull();
        expect(sharedNotice?.textContent).toContain('不直接修改全局');
        expect(sharedNotice?.querySelector('a.pn-edit-shared-link[href="/guidelines"]')).not.toBeNull();
        expect(mediaPanel.querySelector('.pn-edit-meta-cluster .study-card')).toBeNull();
        expect(mediaPanel.querySelector('.pn-edit-global-meta-sec .study-card')).toBeNull();
        expect(GLOBAL_STUDY_CSS).toContain('.tp-work-community-tag');
        expect(GLOBAL_STUDY_CSS).toContain('width: var(--tp-ctrl-sm, 32px); height: var(--tp-ctrl-sm, 32px);');
        expect(GLOBAL_STUDY_CSS).toContain('.pn-edit-shared-notice {\n    margin: 0.2rem 0 0; padding: 0; border: none; border-radius: 0; background: transparent;');
        expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] body:has(.emby-ambient-shell) { background-color: var(--tp-bg, #F4F5F8); }');
        expect(GLOBAL_STUDY_CSS).not.toContain('#F4F6FA');

        // Clicking reset clears customTitle, restores fallback sidebar preview & clears dirty dots when reverted to initial snapshot
        const eventsCfg = { i18nStrings: { saved: 'Saved', saveFailed: 'Failed', sourceNames: {} } } as Parameters<typeof renderLibraryWorkbenchEvents>[0];
        new Function('document', 'rebuildCustomSelectMenu', renderLibraryWorkbenchEvents(eventsCfg))(doc, () => {});
        const handleClick = new Function('document', 'openStageDialog', 'return (e) => {' + renderLibraryWorkbenchClicks().work + '};')(doc, () => {});
        doc.addEventListener('click', handleClick);
        const mediaTab = doc.querySelector('[role="tab"][data-work-edit-tab="media"]') as HappyElement;
        const saveBtn = doc.querySelector('[data-work-edit-save-btn]') as HappyElement;
        const dirtyDot = doc.querySelector('[data-work-edit-dirty-dot]') as HappyElement;
        const expectDirty = (dirty: boolean) => {
          expect(mediaPanel.getAttribute('data-panel-dirty')).toBe(dirty ? 'true' : null);
          expect(mediaTab.classList.contains('is-dirty')).toBe(dirty);
          expect(saveBtn.classList.contains('is-dirty')).toBe(dirty);
          expect(dirtyDot.hidden).toBe(!dirty);
        };
        customTitleIn.value = '临时别名';
        customTitleIn.dispatchEvent(new win.Event('input', { bubbles: true }));
        expect(doc.querySelector('[data-edit-title-text]')?.textContent).toBe('临时别名');
        expectDirty(true);
        resetBtn.click();
        expect(customTitleIn.value).toBe('');
        expect(doc.querySelector('[data-edit-title-text]')?.textContent).toBe('极乐迪斯科');
        expectDirty(false);

        // Preserve dirty state when another field (customCategory) remains changed after resetting customTitle
        (catSel as unknown as HTMLSelectElement).value = 'book';
        catSel.dispatchEvent(new win.Event('change', { bubbles: true }));
        customTitleIn.value = '临时别名';
        customTitleIn.dispatchEvent(new win.Event('input', { bubbles: true }));
        resetBtn.click();
        expect(customTitleIn.value).toBe('');
        expectDirty(true);
        (catSel as unknown as HTMLSelectElement).value = '';
        catSel.dispatchEvent(new win.Event('change', { bubbles: true }));
        expectDirty(false);
      } finally {
        await close();
      }

      // Community #tags hidden when < 3 taggers, shown on majority (>= 3 taggers)
      for (const st of Object.values(app.store.state.studiesByHandle).flatMap(s => s.states)) {
        if (st.workId === 'disco-elysium') st.tags = [];
      }
      const linSt = app.store.studyFor('lin').states.find(s => s.workId === 'disco-elysium')!;
      const harukaSt = app.store.studyFor('haruka').states.find(s => s.workId === 'disco-elysium');
      linSt.tags = ['侦探', '哲学'];
      if (harukaSt) harukaSt.tags = ['侦探', '哲学'];
      const under3Doc = parseDoc(await (await app.request('/works/disco-elysium')).text());
      try {
        expect(under3Doc.doc.querySelectorAll('.tp-work-community-tags')).toHaveLength(0);
        expect(under3Doc.doc.querySelectorAll('.tp-work-community-tag')).toHaveLength(0);
      } finally {
        await under3Doc.close();
      }

      // Add a 3rd eligible tagger so majority threshold (>= 3 taggers, > 50%) is satisfied
      app.store.registerStudy({ handle: 'mika', displayName: 'Mika', email: 'mika@gmail.com' });
      app.store.studyFor('mika').states.push({
        id: 'st-mika-de', workId: 'disco-elysium', workTitle: '极乐迪斯科', category: 'game', subtype: 'rpg',
        systemList: '5', status: '', rating: 5, summaryNote: '', tags: ['侦探', '冷门个人标签'],
        visibility: 'public', allowComments: true, workUrl: 'https://store.steampowered.com/app/632470/',
        discussUrl: '/works/disco-elysium', reconsumeCount: 0, updatedAt: '2026-12-03',
      });
      const over3Doc = parseDoc(await (await app.request('/works/disco-elysium')).text());
      try {
        const pills = Array.from(over3Doc.doc.querySelectorAll('.tp-work-community-tag')).map(el => el.textContent?.trim());
        expect(pills).toContain('#侦探');
        expect(pills).toContain('#哲学');
        expect(pills).not.toContain('#冷门个人标签');
      } finally { await over3Doc.close(); }

      const workObj: DemoWork = app.store.state.works['disco-elysium'];
      const directWorkDoc = parseDoc(renderWorkPageHtml({
        display: { locale: 'zh-CN', viewer: null, avatars: {} }, work: workObj, relatedWorks: [],
        impressions: [], articles: [], alsoLikedStates: [],
        communityTags: [{ tag: '神作叙事', count: 4 }, { tag: '意识流', count: 3 }],
        worksMap: { [workObj.id]: workObj }, viewerWorkState: null, langParam: 'all', sort: 'top',
      }));
      try {
        const pills = Array.from(directWorkDoc.doc.querySelectorAll('.tp-work-community-tag')).map(el => el.textContent?.trim());
        expect(pills).toEqual(['#神作叙事', '#意识流']);
      } finally { await directWorkDoc.close(); }
    } finally { cleanup(); }
  });
});
