import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLInputElement as HappyInput, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { WAVE2_MESSAGES } from '../src/locales/wave2.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/ux-wave2-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

const jsonReq = (body: Record<string, unknown>) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
  body: JSON.stringify(body),
});

describe('UX Polish Wave 2 — 9 High-Value P1 Upgrades', () => {
  it('P1 #1: exposes Web + Add Work studio links on PC & Mobile, moves + New Theme List to Theme panel, and supports /works/search studio & /works/create API', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const ownerRes = await app.request('/@lin?tab=library');
      expect(ownerRes.status).toBe(200);
      const { doc, close } = parseDoc(await ownerRes.text(), 'http://localhost/@lin?tab=library');
      try {
        const pcAdd = doc.querySelector('.pn-sidebar-toprow [data-add-work-link]');
        const mobAdd = doc.querySelector('.pn-mobile-toolbar [data-add-work-link]');
        expect(pcAdd?.tagName).toBe('A');
        expect(pcAdd?.getAttribute('href')).toBe('/works/search?from=library');
        expect(mobAdd?.tagName).toBe('A');
        expect(mobAdd?.getAttribute('href')).toBe('/works/search?from=library');
        expect(doc.querySelector('[data-pn-groups-panel="topic"] [data-pn-new-topic-link]')?.getAttribute('href')).toBe('/@lin/topics/new');
        expect(doc.getElementById('pn-add-work-dialog')).toBeNull();
      } finally {
        close();
      }

      const studioRes = await app.request('/works/search?from=library', { headers: { accept: 'text/html' } });
      expect(studioRes.status).toBe(200);
      const { doc: sdoc, close: sclose } = parseDoc(await studioRes.text(), 'http://localhost/works/search?from=library');
      try {
        expect(sdoc.querySelector('[data-ws-studio-tab="search"]')).not.toBeNull();
        expect(sdoc.querySelector('[data-ws-studio-tab="create"]')).not.toBeNull();
        expect(sdoc.querySelector('[data-ws-panel="search"]')).not.toBeNull();
        const createPanel = sdoc.querySelector('[data-ws-panel="create"]');
        expect(createPanel).not.toBeNull();
        const mediaOpts = Array.from(createPanel?.querySelectorAll('select[name="mediaType"] option') ?? []).map(o => o.getAttribute('value'));
        expect(mediaOpts).toEqual(['', 'game', 'screen', 'book', 'audio', 'other']);
        expect(createPanel?.querySelector('a[href="/extension.zip"]')).not.toBeNull();
      } finally {
        sclose();
      }

      const searchRes = await app.request('/works/search?q=%E6%9E%81%E4%B9%90');
      expect(searchRes.status).toBe(200);
      const searchData = (await searchRes.json()) as { works: Array<{ id: string; inLibrary: boolean }> };
      expect(searchData.works.some(w => w.id === 'disco-elysium' && w.inLibrary)).toBe(true);

      const beforeFootprints = app.store.state.discoverImpressions.length;
      const createRes = await app.request(
        '/works/create',
        jsonReq({ title: '银河英雄传说', mediaType: 'anime', rating: 'ready', note: '' }),
      );
      expect(createRes.status).toBe(200);
      const created = (await createRes.json()) as { ok: boolean; work: { id: string; category: string; subtype: string }; footprint: unknown };
      expect(created.ok).toBe(true);
      expect(created.work.category).toBe('screen');
      expect(created.work.subtype).toBe('anime');
      expect(created.footprint).toBeNull();
      expect(app.store.state.discoverImpressions.length).toBe(beforeFootprints);
      expect(app.store.state.studiesByHandle.lin.states.some(st => st.workId === created.work.id)).toBe(true);
    } finally {
      cleanup();
    }
  });

  it('P1 #2: adds Mobile library keyword search (title/note/status/tags) and keeps scope select strictly filter-only', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const html = await (await app.request('/@lin?tab=library')).text();
      const { doc, close } = parseDoc(html, 'http://localhost/@lin?tab=library');
      try {
        const searchIn = doc.querySelector('[data-mob-lib-search]') as HappyInput | null;
        expect(searchIn).not.toBeNull();
        expect(doc.querySelector('[data-mob-scope-select]')).toBeNull();
        expect(doc.querySelector('[data-mob-lib-filter-popover]')).not.toBeNull();

        const cards = Array.from(doc.querySelectorAll('.pn-mobile-card')) as HappyElement[];
        expect(cards.length).toBeGreaterThan(1);
        searchIn!.value = '极乐';
        searchIn!.dispatchEvent(new doc.defaultView!.Event('input', { bubbles: true }));
        const visibleAfter = cards.filter(c => c.style.display !== 'none');
        expect(visibleAfter.length).toBeGreaterThanOrEqual(1);
        expect(visibleAfter.length).toBeLessThan(cards.length);

        const clearBtn = doc.querySelector('[data-mob-lib-search-clear]') as HappyElement;
        expect(clearBtn.hidden).toBe(false);
        clearBtn.click();
        expect(searchIn!.value).toBe('');
        expect(cards.every(c => c.style.display !== 'none')).toBe(true);
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('P1 #3: splits /login into clean Sign-In (default) / Register dual tabs and cleans up signed-out header dropdown', async () => {
    const { app, cleanup } = createIsolatedApp(null);
    try {
      const loginHtml = await (await app.request('/login')).text();
      const { doc, close } = parseDoc(loginHtml, 'http://localhost/login');
      try {
        const signInTab = doc.querySelector('[data-auth-tab="signin"]');
        const signUpTab = doc.querySelector('[data-auth-tab="signup"]');
        const signInPanel = doc.querySelector('[data-auth-panel="signin"]') as HappyElement | null;
        const signUpPanel = doc.querySelector('[data-auth-panel="signup"]') as HappyElement | null;
        expect(signInTab?.getAttribute('aria-selected')).toBe('true');
        expect(signUpTab?.getAttribute('aria-selected')).toBe('false');
        expect(signInPanel?.getAttribute('action')).toBe('/auth/signin');
        expect(signInPanel?.hidden).toBe(false);
        expect(signInPanel?.querySelector('input[name="handle"]')).toBeNull();
        expect(signUpPanel?.getAttribute('action')).toBe('/auth/signup');
        expect(signUpPanel?.hidden).toBe(true);
        expect(signUpPanel?.querySelector('input[name="handle"]')).not.toBeNull();

        (signUpTab as HappyElement).click();
        expect(signInPanel?.hidden).toBe(true);
        expect(signUpPanel?.hidden).toBe(false);

        // Visitor header dropdown hides Settings and shows Login / Register
        expect(doc.querySelector('[data-header-settings-link]')).toBeNull();
        expect(doc.querySelector('[data-header-logout-btn]')).toBeNull();
        expect(doc.querySelector('[data-header-auth-link]')?.textContent).toContain('登录 / 注册');
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('P1 #4: renders continuous reading flow on /articles/:id?tab=comments (body + author card + #comments visible simultaneously) for both essays and titleless notes', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const essayHtml = await (await app.request('/articles/art-disco-1?tab=comments')).text();
      const { doc, close } = parseDoc(essayHtml, 'http://localhost/articles/art-disco-1?tab=comments');
      try {
        expect(doc.querySelector('[data-np-tab-panel="comments"]')).toBeNull();
        expect(doc.querySelector('[data-comments-context-card]')).toBeNull();
        expect(doc.querySelector('[data-article-reader-flow="with-comments"]')).not.toBeNull();
        expect(doc.querySelector('[data-essay-body]')).not.toBeNull();
        expect(doc.querySelector('.essay-author-card')).not.toBeNull();
        expect(doc.querySelector('#comments.tp-article-comments-section')).not.toBeNull();
        expect(doc.querySelector('.essay-byline strong a')?.getAttribute('href')).toBe('/@lin');
        expect(doc.querySelector('.essay-byline strong a')?.textContent?.trim()).toBe('林深');
        expect(doc.querySelector('.header-space-tabs [data-article-section-link="comments"]')?.classList.contains('is-active')).toBe(true);
      } finally {
        close();
      }

      const legacyNoteId = 'legnote1';
      app.store.studyFor('lin').articles.unshift({
        id: legacyNoteId,
        workId: 'disco-elysium',
        workIds: ['disco-elysium'],
        workTitle: '极乐迪斯科',
        userHandle: 'lin',
        userName: '林深',
        title: '',
        summary: '深夜重听原声带，雨声和长号依然让人瞬间回到瑞瓦肖的码头。',
        contentMarkdown: '深夜重听原声带，雨声和长号依然让人瞬间回到瑞瓦肖的码头。',
        publishedAt: '2026-11-28',
        language: 'zh',
        displayMode: 'full_text',
        visibility: 'public',
        allowComments: true,
        comments: [],
      });
      const noteCommentsHtml = await (await app.request(`/articles/${legacyNoteId}?tab=comments`)).text();
      const { doc: ndoc, close: nclose } = parseDoc(noteCommentsHtml);
      try {
        expect(ndoc.querySelector('[data-np-tab-panel="comments"]')).toBeNull();
        expect(ndoc.querySelector('[data-comments-context-card]')).toBeNull();
        expect(ndoc.querySelector('.tp-note-reader-body')?.textContent).toContain('深夜重听原声带');
        expect(ndoc.querySelector('.tp-note-reader-comments #comments.tp-article-comments-section')).not.toBeNull();
      } finally {
        nclose();
      }
    } finally {
      cleanup();
    }
  });

  it('P1 #5: performs silent 1-click collect with zero Discover ghost card and folds multiple (userId, workId) logs', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const beforeCount = app.store.state.discoverImpressions.length;
      const beforeWorkLogs = app.store.state.works['invisible-cities'].impressions.length;
      const collectRes = await app.request('/works/invisible-cities/mark', jsonReq({ systemList: 'ready', rating: 'ready' }));
      expect(collectRes.status).toBe(200);
      const payload = (await collectRes.json()) as { ok: boolean; state: { systemList: string }; footprint: unknown };
      expect(payload.ok).toBe(true);
      expect(payload.state.systemList).toBe('ready');
      expect(payload.footprint).toBeNull();
      expect(app.store.state.discoverImpressions.length).toBe(beforeCount);
      expect(app.store.state.works['invisible-cities'].impressions.length).toBe(beforeWorkLogs);

      // Multiple updates from same (user, work) converge to 1 unified Review on /works/:id with no folded-log drawer
      const r1 = await app.request('/works/disco-elysium/mark', jsonReq({ rating: 5, note: '第一次在雨天走进瑞瓦肖。' }));
      const r2 = await app.request('/works/disco-elysium/mark', jsonReq({ rating: 5, note: '二周目再读依然震撼。' }));
      expect(r1.status).toBe(200);
      expect(r2.status).toBe(200);

      const workHtml = await (await app.request('/works/disco-elysium')).text();
      const { doc: wdoc, close: wclose } = parseDoc(workHtml);
      try {
        const linCards = Array.from(wdoc.querySelectorAll('[data-impressions-list] article')).filter(el =>
          el.querySelector('.card-meta-row a[href="/@lin"]') !== null,
        );
        expect(linCards.length).toBe(1);
        expect(linCards[0].textContent).toContain('二周目再读依然震撼。');
        expect(linCards[0].querySelector('[data-folded-logs-count]')).toBeNull();
      } finally {
        wclose();
      }
    } finally {
      cleanup();
    }
  });

  it('P1 #6: routes Home / search directly to /works/search?from=discover without local feed filtering, updates live count on kind filter, and wraps mobile poster titles', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const html = await (await app.request('/?tab=latest')).text();
      const { doc, close } = parseDoc(html, 'http://localhost/?tab=latest');
      try {
        const searchForm = doc.querySelector('.tp-discover-rail [data-discover-search-form]') as HappyElement;
        const searchIn = doc.getElementById('np-discover-search') as HappyInput;
        const clearBtn = searchForm.querySelector('[data-discover-search-clear]') as HappyElement;
        const trending = doc.querySelector('[data-discover-trending-section]') as HappyElement;
        const latestCount = doc.querySelector('[data-discover-live-count]') as HappyElement;
        const initialCount = Number(latestCount.textContent);
        expect(searchForm.getAttribute('action')).toBe('/works/search');
        expect(searchForm.querySelector('input[name="from"]')?.getAttribute('value')).toBe('discover');
        expect(initialCount).toBeGreaterThan(0);
        expect(trending.hidden).toBe(false);
        expect(clearBtn.hidden).toBe(true);

        // Typing into Home / search box shows single clear button without hiding rail or filtering feed locally
        searchIn.value = 'zzzz-unmatched-query-9999';
        searchIn.dispatchEvent(new doc.defaultView!.Event('input', { bubbles: true }));
        expect(trending.hidden).toBe(false);
        expect(Number(latestCount.textContent)).toBe(initialCount);
        expect(clearBtn.hidden).toBe(false);

        clearBtn.click();
        expect(searchIn.value).toBe('');
        expect(clearBtn.hidden).toBe(true);
        expect(Number(latestCount.textContent)).toBe(initialCount);
      } finally {
        close();
      }
      expect(GLOBAL_STUDY_CSS).toContain('.emby-poster-wall .poster-title');
      expect(GLOBAL_STUDY_CSS).toContain('-webkit-line-clamp: 2');
    } finally {
      cleanup();
    }
  });

  it('P1 #7: supports TierMaker non-drag quick tier picker, auto-save Toast, and 1-step Undo', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const html = await (await app.request('/@lin?tab=library&view=tiermaker')).text();
      const { win, doc, close } = parseDoc(html, 'http://localhost/@lin?tab=library&view=tiermaker');
      try {
        const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
        win.fetch = fetchMock as unknown as typeof win.fetch;

        const quickBtn = doc.querySelector('[data-tm-quick-trigger="disco-elysium"]') as HappyElement | null;
        expect(quickBtn).not.toBeNull();
        const card = quickBtn!.closest('.poster-card') as HappyElement;
        const origTier = card.closest('[data-tier-dropzone]')?.getAttribute('data-tier-dropzone');
        expect(origTier).toBe('5');

        quickBtn!.click();
        const popover = doc.querySelector('[data-tm-quick-popover]') as HappyElement;
        expect(popover.hidden).toBe(false);

        const tier4Btn = popover.querySelector('[data-tm-quick-tier="4"]') as HappyElement;
        tier4Btn.click();
        await new Promise(r => setTimeout(r, 15));

        expect(popover.hidden).toBe(true);
        expect(card.closest('[data-tier-dropzone]')?.getAttribute('data-tier-dropzone')).toBe('4');
        expect(fetchMock).toHaveBeenCalledTimes(1);

        const toast = doc.querySelector('[data-tm-toast]') as HappyElement;
        const undoBtn = doc.querySelector('[data-tm-undo-btn]') as HappyElement;
        expect(toast.hidden).toBe(false);
        expect(undoBtn.hidden).toBe(false);

        undoBtn.click();
        await new Promise(r => setTimeout(r, 15));
        expect(card.closest('[data-tier-dropzone]')?.getAttribute('data-tier-dropzone')).toBe('5');
        expect(fetchMock).toHaveBeenCalledTimes(2);
      } finally {
        close();
      }
    } finally {
      cleanup();
    }
  });

  it('P1 #8: hides owner-only inbox for visitors and renders 0-overlap unseen-gems discovery CTA on Me tab', async () => {
    const { app, cleanup } = createIsolatedApp('zero_overlap');
    try {
      app.store.registerStudy({ handle: 'zero_overlap', displayName: 'Fresh Visitor', email: 'fresh@gmail.com' });
      const visitorLibHtml = await (await app.request('/@lin?tab=library')).text();
      const { doc: libDoc, close: libClose } = parseDoc(visitorLibHtml);
      try {
        expect(libDoc.querySelector('[data-library-view-btn="inbox"]')).toBeNull();
        expect(libDoc.querySelector('[data-library-view-panel="inbox"]')).toBeNull();
        expect(libDoc.querySelector('[data-mob-more-new-topic]')).toBeNull();
        expect(libDoc.querySelector('[data-mob-more-archive]')).toBeNull();
        expect(libDoc.querySelector('[data-add-work-link]')).toBeNull();
        expect(libDoc.getElementById('pn-add-work-dialog')).toBeNull();
      } finally {
        libClose();
      }

      const visitorMeHtml = await (await app.request('/@lin?tab=me')).text();
      const { doc: meDoc, close: meClose } = parseDoc(visitorMeHtml);
      try {
        const cta = meDoc.querySelector('a[data-taste-overlap]');
        expect(cta).not.toBeNull();
        expect(cta?.getAttribute('data-taste-overlap-mode')).toBe('unseen');
        expect(cta?.getAttribute('href')).toBe('/@lin?tab=library&resonance=unseen');
        expect(cta?.textContent).toContain('未看宝藏');
      } finally {
        meClose();
      }
    } finally {
      cleanup();
    }
  });

  it('P1 #9: adds bottom/sticky Save bar, explicit POST /api/auth/logout in Settings & header, and empty API key hint', async () => {
    const { app, cleanup } = createIsolatedApp('newbie');
    try {
      const settingsHtml = await (await app.request('/settings')).text();
      const { doc, close } = parseDoc(settingsHtml, 'http://localhost/settings');
      try {
        expect(doc.querySelector('[data-settings-profile-form] [data-settings-save-bottom]')).not.toBeNull();
        const settingsLogoutForm = doc.querySelector('[data-settings-logout-btn]')?.closest('form');
        expect(settingsLogoutForm?.getAttribute('action')).toBe('/api/auth/logout');
        const headerLogoutForm = doc.querySelector('[data-header-logout-btn]')?.closest('form');
        expect(headerLogoutForm?.getAttribute('action')).toBe('/api/auth/logout');
        const emptyHint = doc.querySelector('[data-api-keys-empty]');
        expect(emptyHint).not.toBeNull();
        expect(emptyHint?.textContent).toContain('tp_live_');
        expect(emptyHint?.querySelector('a[href="https://github.com/touched-page/touched-frontend"]')).not.toBeNull();
        expect(doc.querySelector('[data-settings-outbound-section] a[href="https://github.com/touched-page/touched-frontend"]')).not.toBeNull();
        expect(doc.querySelector('a[href*="blog-template"]')).toBeNull();
      } finally {
        close();
      }

      const logoutRes = await app.request('/api/auth/logout', { method: 'POST' });
      expect(logoutRes.status).toBe(303);
      expect(logoutRes.headers.get('location')).toBe('/login');
      const logoutJsonRes = await app.request('/api/auth/logout', jsonReq({}));
      expect(logoutJsonRes.status).toBe(200);
      expect(await logoutJsonRes.json()).toEqual({ ok: true });
    } finally {
      cleanup();
    }
  });

  it('supports all 5 locales for wave2 copy with zero system color emojis and zero forbidden study copy', () => {
    const locales = ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const;
    const baseKeys = Object.keys(WAVE2_MESSAGES['zh-CN']);
    const emojiRe = /\p{Extended_Pictographic}/u;
    for (const loc of locales) {
      expect(Object.keys(WAVE2_MESSAGES[loc])).toEqual(baseKeys);
      for (const value of Object.values(WAVE2_MESSAGES[loc])) {
        expect(value.trim().length).toBeGreaterThan(0);
        expect(emojiRe.test(value)).toBe(false);
        expect(value).not.toContain('书房');
      }
    }
  });
});
