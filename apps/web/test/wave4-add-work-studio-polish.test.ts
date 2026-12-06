import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement, type HTMLInputElement as HappyInput } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS, type CreateWebAppOptions } from '../src/index.js';

function createIsolatedApp(opts: Partial<CreateWebAppOptions> = {}) {
  const dir = mkdtempSync('/tmp/opencode/wave4-studio-polish-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: 'lin',
    enableDemoAuth: true,
    allowLiveFetch: false,
    ...opts,
  });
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

describe('Wave 4 Polish — Searchable Link Picker, Honest Separation, Blocked Consensus, Catalog Identity & Mobile Layout', () => {
  it('1. Shows candidate source context, ranks title+media matches first, separates unrelated current results, supports local-only search with stale abort, and handles blockedDoNotMerge distinctly', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const html = await (await app.request('/works/search?from=library&q=One', { headers: { accept: 'text/html' } })).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/works/search?from=library&q=One');
      try {
        let externalCalls = 0;
        const pickerSignals: Array<{ q: string; signal?: AbortSignal | null }> = [];
        let resolveSlowFirstSearch: ((res: Response) => void) | null = null;

        win.fetch = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          if (url.startsWith('/works/search')) {
            const u = new URL(url, 'http://localhost');
            const q = u.searchParams.get('q') || '';
            if (q === 'One') {
              return Promise.resolve(
                new Response(
                  JSON.stringify({
                    works: [
                      {
                        id: 'outer-wilds', title: 'Outer Wilds', primaryTitle: 'Outer Wilds',
                        category: 'game', subtype: 'adventure', releaseYear: 2019, creatorText: 'Mobius Digital',
                        coverUrl: '', isNsfw: false, inLibrary: true, sources: [],
                      },
                      {
                        id: 'one-last-kiss', title: 'One Last Kiss', primaryTitle: 'One Last Kiss',
                        category: 'audio', subtype: 'album', releaseYear: 2021, creatorText: '宇多田ヒカル',
                        coverUrl: '', isNsfw: false, inLibrary: true, sources: [],
                      },
                    ],
                  }),
                  { status: 200, headers: { 'content-type': 'application/json' } },
                ),
              );
            }
            if (q === '极') {
              pickerSignals.push({ q, signal: init?.signal });
              return new Promise<Response>((resolve, reject) => {
                resolveSlowFirstSearch = resolve;
                init?.signal?.addEventListener('abort', () => {
                  const err = new Error('Aborted');
                  err.name = 'AbortError';
                  reject(err);
                });
              });
            }
            if (q === '极乐') {
              pickerSignals.push({ q, signal: init?.signal });
              return Promise.resolve(
                new Response(
                  JSON.stringify({
                    works: [
                      {
                        id: 'disco-elysium', title: '极乐迪斯科', primaryTitle: '极乐迪斯科',
                        titlesI18n: { 'zh-CN': ['极乐迪斯科'], en: ['Disco Elysium'] },
                        category: 'game', subtype: 'rpg', releaseYear: 2019, creatorText: 'ZA/UM',
                        coverUrl: '', isNsfw: false, inLibrary: true, sources: [],
                      },
                      {
                        id: 'outer-wilds', title: 'Outer Wilds', primaryTitle: 'Outer Wilds',
                        category: 'game', subtype: 'adventure', releaseYear: 2019, creatorText: 'Mobius Digital',
                        coverUrl: '', isNsfw: false, inLibrary: true, sources: [],
                      },
                      {
                        id: 'one-last-kiss', title: 'One Last Kiss', primaryTitle: 'One Last Kiss',
                        category: 'audio', subtype: 'album', releaseYear: 2021, creatorText: '宇多田ヒカル',
                        coverUrl: '', isNsfw: false, inLibrary: true, sources: [],
                      },
                    ],
                  }),
                  { status: 200, headers: { 'content-type': 'application/json' } },
                ),
              );
            }
            return Promise.resolve(new Response(JSON.stringify({ works: [] }), { status: 200, headers: { 'content-type': 'application/json' } }));
          }
          if (url.startsWith('https://api.bgm.tv/')) {
            externalCalls += 1;
            return Promise.resolve(
              new Response(
                JSON.stringify({
                  data: [
                    {
                      id: 999001, type: 4, name: 'Disco Elysium', name_cn: '极乐迪斯科 最终剪辑版',
                      date: '2021-03-30', nsfw: false, images: { large: 'https://lain.bgm.tv/pic/cover/l/de.jpg' },
                    },
                    {
                      id: 999002, type: 3, name: 'One Last Kiss - EP', name_cn: 'One Last Kiss - EP',
                      date: '2021-03-09', nsfw: false, images: { large: 'https://lain.bgm.tv/pic/cover/l/olk.jpg' },
                    },
                  ],
                }),
                { status: 200, headers: { 'content-type': 'application/json' } },
              ),
            );
          }
          if (url === 'https://api.vndb.org/kana/vn' || url.startsWith('https://itunes.apple.com/') || url.startsWith('https://www.googleapis.com/')) {
            return Promise.resolve(new Response(JSON.stringify({ results: [], totalItems: 0 }), { status: 200, headers: { 'content-type': 'application/json' } }));
          }
          if (url === '/works/catalog-overlay') {
            return Promise.resolve(new Response(JSON.stringify({ overlay: {} }), { status: 200, headers: { 'content-type': 'application/json' } }));
          }
          if (url === '/works/disco-elysium/link-source') {
            return Promise.resolve(
              new Response(
                JSON.stringify({
                  ok: true, status: 'proposed', workId: 'disco-elysium', canonicalKey: 'disco-elysium',
                  proposalId: 'prop-blocked', deduplicated: true,
                  consensus: { yesCount: 0, noCount: 0, total: 0, blockedDoNotMerge: true },
                  message: '该作品组合已被标记为禁止自动合并',
                }),
                { status: 200, headers: { 'content-type': 'application/json' } },
              ),
            );
          }
          return Promise.resolve(new Response('{}', { status: 404 }));
        }) as unknown as typeof win.fetch;

        const form = doc.querySelector('[data-works-search-form]') as HappyElement;
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 40));
        const externalCallsAfterSubmit = externalCalls;
        expect(externalCallsAfterSubmit).toBeGreaterThanOrEqual(1);

        const rows = Array.from(doc.querySelectorAll('[data-ws-external-results] .tp-catalog-row')) as HappyElement[];
        expect(rows).toHaveLength(2);

        // Open picker on unrelated candidate "极乐迪斯科 最终剪辑版" when local has unrelated game "Outer Wilds" and incompatible audio "One Last Kiss"
        const linkBtn0 = rows[0].querySelector('[data-catalog-link-existing]') as HappyElement;
        linkBtn0.click();
        const pop = doc.querySelector('[data-ws-link-popover]') as HappyElement;
        expect(pop).not.toBeNull();
        expect(pop.querySelector('[data-ws-link-source-context]')?.textContent).toContain('极乐迪斯科 最终剪辑版');
        expect(pop.querySelector('[data-ws-link-no-match-hint]')).not.toBeNull();
        expect(pop.querySelector('[data-ws-link-group="other"] [data-ws-link-target="outer-wilds"]')).not.toBeNull();
        expect(pop.querySelector('[data-ws-link-target="one-last-kiss"]')).toBeNull();

        // Compact in-picker local-only search: first query gets aborted by newer query, zero external calls
        const pickerInput = pop.querySelector('[data-ws-link-search]') as HappyInput;
        pickerInput.value = '极';
        pickerInput.dispatchEvent(new win.Event('input', { bubbles: true }));
        await new Promise(r => setTimeout(r, 170));
        expect(pickerSignals).toHaveLength(1);
        expect(pickerSignals[0].q).toBe('极');
        expect(pickerSignals[0].signal?.aborted).toBe(false);

        pickerInput.value = '极乐';
        pickerInput.dispatchEvent(new win.Event('input', { bubbles: true }));
        await new Promise(r => setTimeout(r, 170));
        expect(pickerSignals[0].signal?.aborted).toBe(true);
        expect(externalCalls).toBe(externalCallsAfterSubmit);

        // Ranked search results place title+media match "极乐迪斯科" ahead of "Outer Wilds" and exclude cross-media "One Last Kiss"
        const optIds = Array.from(pop.querySelectorAll('[data-ws-link-target]')).map(el => el.getAttribute('data-ws-link-target'));
        expect(optIds).toEqual(['disco-elysium', 'outer-wilds']);
        if (resolveSlowFirstSearch) {
          resolveSlowFirstSearch(new Response(JSON.stringify({ works: [] }), { status: 200 }));
        }

        // Clicking target that returns consensus.blockedDoNotMerge MUST NOT show "✓ 已提交关联"
        (pop.querySelector('[data-ws-link-target="disco-elysium"]') as HappyElement).click();
        await new Promise(r => setTimeout(r, 30));

        expect(rows[0].querySelector('[data-ws-linked="proposed"]')).toBeNull();
        expect(rows[0].textContent).not.toContain('已提交关联');
        const reEnabledLinkBtn = rows[0].querySelector('[data-catalog-link-existing]') as HappyElement;
        expect(reEnabledLinkBtn).not.toBeNull();
        expect((reEnabledLinkBtn as unknown as HTMLButtonElement).disabled).toBe(false);
        const toast = doc.getElementById('tp-global-toast') as HappyElement;
        expect(toast.hidden).toBe(false);
        expect(toast.textContent).toContain('禁止合并');
        expect(toast.textContent).not.toContain('已提交关联建议');

        // Matching candidate ("One Last Kiss - EP") shows direct matched group without no-match hint
        (rows[1].querySelector('[data-catalog-link-existing]') as HappyElement).click();
        const pop2 = doc.querySelector('[data-ws-link-popover]') as HappyElement;
        expect(pop2.querySelector('[data-ws-link-source-context]')?.textContent).toContain('One Last Kiss - EP');
        expect(pop2.querySelector('[data-ws-link-no-match-hint]')).toBeNull();
        expect(pop2.querySelector('[data-ws-link-group="matched"] [data-ws-link-target="one-last-kiss"]')).not.toBeNull();
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('2. Enforces exact matchesCatalogSourceIdentity and metadata filtering on /works/:workId/link-source and /works/catalog-materialize fallback', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      // Mismatched externalId vs canonicalUrl on verified domain -> 400
      const mismatchMat = await app.request(
        '/works/catalog-materialize',
        jsonPost({
          namespace: 'steam', externalId: '632470',
          canonicalUrl: 'https://store.steampowered.com/app/999999/',
          title: 'Disco Elysium', mediaType: 'game',
        }),
      );
      expect(mismatchMat.status).toBe(400);

      // Verified domain non-work path -> 400
      const nonWorkPathLink = await app.request(
        '/works/disco-elysium/link-source',
        jsonPost({
          namespace: 'steam', externalId: '632470',
          canonicalUrl: 'https://store.steampowered.com/about/',
          title: 'Disco Elysium',
        }),
      );
      expect(nonWorkPathLink.status).toBe(400);

      // Oversized title or cover URL -> 400
      const longTitleLink = await app.request(
        '/works/disco-elysium/link-source',
        jsonPost({
          namespace: 'bangumi', externalId: '292522',
          canonicalUrl: 'https://bgm.tv/subject/292522',
          title: 'A'.repeat(305),
        }),
      );
      expect(longTitleLink.status).toBe(400);

      const longCoverMat = await app.request(
        '/works/catalog-materialize',
        jsonPost({
          namespace: 'bangumi', externalId: '292522',
          canonicalUrl: 'https://bgm.tv/subject/292522',
          title: 'Disco Elysium', mediaType: 'game',
          coverUrl: 'https://lain.bgm.tv/' + 'x'.repeat(2050),
        }),
      );
      expect(longCoverMat.status).toBe(400);

      // Exact verified identity succeeds, filtering unverified coverUrl & bogus altTitles keys/URLs
      const okMat = await app.request(
        '/works/catalog-materialize',
        jsonPost({
          namespace: 'bangumi', externalId: '404040',
          canonicalUrl: 'https://bgm.tv/subject/404040',
          title: 'Valid Catalog Entry', mediaType: 'game',
          coverUrl: 'https://evil-unverified.example/fake.jpg',
          altTitles: {
            'zh-CN': ['正常译名', 'https://spam.example/promo'],
            bad_locale: ['should be dropped'],
          },
        }),
      );
      expect(okMat.status).toBe(200);
      const okMatJson = (await okMat.json()) as { ok: boolean; workId: string };
      expect(okMatJson.ok).toBe(true);
      const createdWork = app.store.state.works[okMatJson.workId];
      expect(createdWork.coverUrl || '').not.toContain('evil-unverified.example');
      expect(createdWork.titlesI18n?.['zh-CN'] || []).toContain('正常译名');
      expect(JSON.stringify(createdWork.titlesI18n || {})).not.toContain('spam.example');
      expect(JSON.stringify(createdWork.titlesI18n || {})).not.toContain('should be dropped');

      // Exact verified identity on POST /works/:workId/link-source succeeds
      const okLink = await app.request(
        '/works/disco-elysium/link-source',
        jsonPost({
          namespace: 'bangumi', externalId: '292522',
          canonicalUrl: 'https://bgm.tv/subject/292522',
          title: '极乐迪斯科',
          altTitles: { en: ['Disco Elysium', 'https://spam.example/x'] },
        }),
      );
      expect(okLink.status).toBe(200);
      const okLinkJson = (await okLink.json()) as { ok: boolean; status: string };
      expect(okLinkJson.ok).toBe(true);
    } finally {
      cleanup();
    }
  });

  it('3. Hides redundant manual-create shortcut on mobile with safe-area padding, exact poster box-sizing, and 2-line mobile title clamp', () => {
    expect(GLOBAL_STUDY_CSS).toContain('.tp-ws-manual-footer { display: none; }');
    expect(GLOBAL_STUDY_CSS).toContain('env(safe-area-inset-top, 0px)');
    expect(GLOBAL_STUDY_CSS).toContain('env(safe-area-inset-bottom, 0px)');
    expect(GLOBAL_STUDY_CSS).toContain('box-sizing: border-box; position: relative; width: 80px; min-width: 80px; height: 120px;');
    expect(GLOBAL_STUDY_CSS).toContain('box-sizing: border-box; width: 56px; min-width: 56px; height: 84px;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-ws-link-search-input');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-ws-link-pop-source');
    expect(GLOBAL_STUDY_CSS).toContain('-webkit-line-clamp: 2');
  });

  it('4. Keyboard Enter/detail===0 focuses picker search, Tab moves to results (not adjacent + Add), Escape restores trigger, and touch does not force search focus', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const html = await (await app.request('/works/search?from=library&q=Disco&hl=en', { headers: { accept: 'text/html' } })).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/works/search?from=library&q=Disco&hl=en');
      try {
        win.fetch = vi.fn(async (input: RequestInfo | URL) => {
          const url = String(input);
          if (url.startsWith('/works/search')) {
            return new Response(
              JSON.stringify({
                works: [
                  {
                    id: 'disco-elysium', title: 'Disco Elysium', primaryTitle: 'Disco Elysium',
                    category: 'game', subtype: 'rpg', releaseYear: 2019, creatorText: 'ZA/UM',
                    coverUrl: '', isNsfw: false, inLibrary: true, sources: [],
                  },
                ],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url.startsWith('https://api.bgm.tv/')) {
            return new Response(
              JSON.stringify({
                data: [{
                  id: 292522, type: 4, name: 'Disco Elysium', name_cn: '极乐迪斯科 最终剪辑版',
                  date: '2021-03-30', nsfw: false, images: { large: 'https://lain.bgm.tv/pic/cover/l/de.jpg' },
                }],
              }),
              { status: 200, headers: { 'content-type': 'application/json' } },
            );
          }
          if (url === 'https://api.vndb.org/kana/vn' || url.startsWith('https://itunes.apple.com/') || url.startsWith('https://www.googleapis.com/')) {
            return new Response(JSON.stringify({ results: [], totalItems: 0 }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
          return new Response(JSON.stringify({ overlay: {} }), { status: 200, headers: { 'content-type': 'application/json' } });
        }) as unknown as typeof win.fetch;

        const form = doc.querySelector('[data-works-search-form]') as HappyElement;
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 40));

        const row = doc.querySelector('[data-ws-external-results] .tp-catalog-row') as HappyElement;
        const linkBtn = row.querySelector('[data-catalog-link-existing]') as HappyElement;
        const addBtn = row.querySelector('[data-catalog-materialize]') as HappyElement;

        // 1. Keyboard activation (detail === 0, simulating Enter on focused Link existing) -> focuses picker search
        linkBtn.focus();
        linkBtn.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }));
        const pop = doc.querySelector('[data-ws-link-popover]') as HappyElement;
        expect(pop).not.toBeNull();
        const searchIn = pop.querySelector('[data-ws-link-search]') as HappyInput;
        const firstResult = pop.querySelector('[data-ws-link-target="disco-elysium"]') as HappyElement;
        expect(doc.activeElement).toBe(searchIn);

        // 2. Tab from picker search moves straight to first result (NEVER adjacent + Add)
        const tabEv = new win.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
        searchIn.dispatchEvent(tabEv);
        expect(tabEv.defaultPrevented).toBe(true);
        expect(doc.activeElement).toBe(firstResult);
        expect(doc.activeElement).not.toBe(addBtn);

        // 3. Escape closes picker and restores focus to Link existing trigger
        const escEv = new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        firstResult.dispatchEvent(escEv);
        expect(doc.querySelector('[data-ws-link-popover]')).toBeNull();
        expect(doc.activeElement).toBe(linkBtn);

        // 4. Touch activation (pointerType === 'touch') opens picker WITHOUT forcing search input focus (no unwanted soft keyboard)
        linkBtn.dispatchEvent(new win.PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
        linkBtn.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }));
        const touchPop = doc.querySelector('[data-ws-link-popover]') as HappyElement;
        expect(touchPop).not.toBeNull();
        const touchSearchIn = touchPop.querySelector('[data-ws-link-search]') as HappyInput;
        expect(doc.activeElement).not.toBe(touchSearchIn);
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });
});
