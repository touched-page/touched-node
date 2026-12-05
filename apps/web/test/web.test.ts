import { unquoteCorruptedText } from '../src/persistence-net.js';
import { describe, expect, it, vi } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Window, type HTMLInputElement as HappyInput, type HTMLButtonElement as HappyButton } from 'happy-dom';
import { createWebApp } from '../src/index.js';
import { createWebStore, fetchWorkHtml } from '../src/persistence.js';
import { renderLibraryWorkbenchEvents } from '../src/client/library-workbench-events.js';
import { renderLibraryWorkbenchClicks } from '../src/client/library-workbench-clicks.js';
import { renderLibraryWorkbenchSetup } from '../src/client/library-workbench-setup.js';

const url = 'https://store.steampowered.com/app/1234567890/Cyberpunk_2077/';
const html = '<h1 class="apphub_AppName">赛博朋克 2077</h1>';
const jsonPost = (body: unknown, token?: string) => ({
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  },
  body: JSON.stringify(body),
});

describe('@touched/web — SSR work editor, RSS sync, image proxy, and disk snapshot utilities', () => {
  it('returns 404 for missing works and retired duplicate /api/* endpoints on standalone webApp', async () => {
    const app = createWebApp({ allowLiveFetch: false });
    expect((await app.request('/works/non-existent-work-id')).status).toBe(404);
    expect((await app.request('/api/works/by-url?url=javascript:alert(1)')).status).toBe(404);
    expect((await app.request('/api/works/resolve', jsonPost({ url: 'file:///etc/passwd' }))).status).toBe(404);
  });

  it('resolves extension fallback links before the dynamic work route', async () => {
    const app = createWebApp({ allowLiveFetch: false });
    const response = await app.request(`/works/by-url?${new URLSearchParams({ url })}`);
    expect(response.status).toBe(302);
    expect(response.headers.get('Location')).toBe('/works/steam-1234567890');
    expect(app.store.state.works['steam-1234567890'].sourceRefs[0].externalId).toBe('1234567890');
    expect((await app.request(response.headers.get('Location')!)).status).toBe(200);
    expect((await app.request('/works/by-url?url=file:///etc/passwd')).status).toBe(400);
    expect((await app.request('/works/by-url')).status).toBe(400);
  });

  it('prefers live HTML even for known synthetic URLs outside tests, falling back only on failure', async () => {
    const knownUrl = 'https://store.steampowered.com/app/632470/';
    const fetcher = vi.fn().mockResolvedValueOnce(new Response('live title', { headers: { 'Content-Type': 'text/html' } }))
      .mockRejectedValueOnce(new Error('offline'));
    vi.stubGlobal('fetch', fetcher);
    vi.stubEnv('VITEST', 'false');
    try {
      expect(await fetchWorkHtml(knownUrl)).toEqual({ html: 'live title', liveFetched: true });
      expect((await fetchWorkHtml(knownUrl)).liveFetched).toBe(false);
      expect((await fetchWorkHtml(knownUrl, false)).liveFetched).toBe(false);
      vi.stubEnv('VITEST', 'true');
      expect((await fetchWorkHtml(knownUrl)).liveFetched).toBe(false);
      expect(fetcher).toHaveBeenCalledTimes(2);
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  });

  it('uses inbox placement in the work editor and its save route', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const path = '/@lin/works/disco-elysium/edit';
    const window = new Window();
    window.document.body.innerHTML = await (await app.request(path)).text();
    expect(window.document.querySelector('[data-placement="inbox"] input[value="inbox"]')).not.toBeNull();
    expect(window.document.querySelector('[data-placement="inbox"]')?.textContent).toContain('归档');
    const response = await app.request(path, jsonPost({ placement: 'inbox', rating: 4, visibility: 'public' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ state: { systemList: 'archive', rating: 4 } });
  });

  it('leaves customBackdropUrl empty when unset (preserving ambient mode) and persists explicit overrides cleanly', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const work = app.store.state.works['disco-elysium'];
    work.backdropUrl = undefined;
    work.coverUrl = 'https://example.com/official-B.jpg';
    const coverA = 'https://example.com/custom-A.jpg';
    const wideStill = 'https://example.com/custom-wide.jpg';
    const state = app.store.studyFor('lin').states.find(st => st.workId === work.id)!;
    state.customCoverUrl = coverA;
    state.customBackdropUrl = undefined;
    const path = `/@lin/works/${work.id}/edit?tab=media`;
    const window = new Window();
    const loadBackdrop = async () => {
      window.document.body.innerHTML = await (await app.request(path)).text();
      return window.document.querySelector('input[name="customBackdropUrl"]') as HappyInput;
    };
    const save = async (customCoverUrl: string, customBackdropUrl: string) => {
      const response = await app.request(path, jsonPost({ activeTab: 'media', customCoverUrl, customBackdropUrl }));
      expect(response.status).toBe(200);
    };
    let backdrop = await loadBackdrop();
    expect(backdrop.value).toBe('');
    expect(backdrop.getAttribute('data-default-value')).toBe('');
    expect(backdrop.getAttribute('data-official-backdrop')).toBe('');
    await save(coverA, backdrop.value);
    expect(state.customBackdropUrl).toBeUndefined();
    await save(coverA, wideStill);
    expect(state.customBackdropUrl).toBe(wideStill);
    backdrop = await loadBackdrop();
    expect(backdrop.value).toBe(wideStill);
    await save(coverA, '');
    expect(state.customBackdropUrl).toBeUndefined();
    const coverC = 'https://example.com/custom-C.jpg';
    await save(coverC, '');
    expect(state.customCoverUrl).toBe(coverC);
    expect(state.customBackdropUrl).toBeUndefined();
    expect((await loadBackdrop()).value).toBe('');
    await window.happyDOM.close();
  });

  it('restores cover preview without mutating customBackdropUrl when discarding or resetting media changes', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const work = app.store.state.works['disco-elysium'];
    work.backdropUrl = undefined;
    const coverA = 'https://example.com/A.jpg';
    const coverB = 'https://example.com/B.jpg';
    const coverC = 'https://example.com/C.jpg';
    const state = app.store.studyFor('lin').states.find(st => st.workId === work.id)!;
    state.customCoverUrl = coverA;
    state.customBackdropUrl = undefined;
    const window = new Window();
    try {
      window.document.body.innerHTML = await (await app.request(`/@lin/works/${work.id}/edit?tab=media`)).text();
      const script = renderLibraryWorkbenchEvents({ i18nStrings: { saved: 'Saved', saveFailed: 'Failed' } } as Parameters<typeof renderLibraryWorkbenchEvents>[0]);
      const reset = new Function('document', 'rebuildCustomSelectMenu', script + '\nreturn resetWorkEditPanelInputs;')(window.document, () => {});
      const panel = window.document.querySelector('[data-work-edit-panel="media"]')!;
      const cover = panel.querySelector('[data-edit-cover-input]') as HappyInput;
      const backdrop = panel.querySelector('input[name="customBackdropUrl"]') as HappyInput;
      const preview = window.document.getElementById('pn-edit-cover-preview')!;
      const changeCover = (value: string) => {
        cover.value = value;
        cover.dispatchEvent(new window.Event('input', { bubbles: true }));
      };
      changeCover(coverB);
      expect(backdrop.value).toBe('');
      expect(preview.getAttribute('src')).toBe(coverB);
      reset(panel);
      expect(cover.value).toBe(coverA);
      expect(backdrop.value).toBe('');
      expect(preview.getAttribute('src')).toBe(coverA);
      changeCover(coverC);
      expect(backdrop.value).toBe('');
      expect(preview.getAttribute('src')).toBe(coverC);
      const coverD = 'https://example.com/D.jpg';
      backdrop.value = coverB;
      backdrop.dispatchEvent(new window.Event('input', { bubbles: true }));
      changeCover(coverD);
      expect(backdrop.value).toBe(coverB);
      const handleClick = new Function('Event', 'return (e) => {' + renderLibraryWorkbenchClicks().work + '};')(window.Event);
      window.document.addEventListener('click', handleClick);
      (backdrop.closest('.pn-edit-input-with-reset')!.querySelector('[data-reset-field-btn]') as HappyButton).click();
      expect(backdrop.value).toBe('');
    } finally {
      await window.happyDOM.close();
    }
  });

  it('previews and persists personal titles and confirms a dirty active tab', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const path = '/@lin/works/disco-elysium/edit?tab=media', title = '星际牛仔 (重看版)', window = new Window();
    try {
      const doc = window.document;
      doc.body.innerHTML = await (await app.request(path)).text();
      const config = { i18nStrings: { saved: 'Saved', saveFailed: 'Failed', sourceNames: {} } } as Parameters<typeof renderLibraryWorkbenchEvents>[0];
      const reset = new Function('document', 'rebuildCustomSelectMenu', renderLibraryWorkbenchEvents(config) + '\nreturn resetWorkEditPanelInputs;')(doc, () => {});
      const input = doc.querySelector('input[name="customTitle"]') as HappyInput;
      input.value = title;
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
      expect(doc.querySelector('[data-edit-title-text]')?.textContent).toBe(title);
      const tab = doc.querySelector('[role="tab"][data-work-edit-tab="media"]') as HappyButton;
      expect(tab.classList.contains('is-dirty')).toBe(true);
      const open = vi.fn((dialog: any) => dialog.setAttribute('open', ''));
      const editClick = new Function('document', 'openStageDialog', 'return (e) => {' + renderLibraryWorkbenchClicks().work + '};')(doc, open);
      doc.addEventListener('click', editClick);
      tab.click();
      expect(open).toHaveBeenCalledWith(doc.getElementById('pn-edit-confirm-dialog'));
      expect((doc.getElementById('pn-edit-confirm-dialog') as any)._pendingSwitchTab).toBe('media');
      reset(doc.querySelector('[data-work-edit-panel="media"]'));
      expect(doc.querySelector('[data-edit-title-text]')?.textContent).toBe(input.getAttribute('data-fallback-title'));
      expect(tab.classList.contains('is-dirty')).toBe(false);
      expect((await app.request(path, jsonPost({ activeTab: 'media', customTitle: title }))).status).toBe(200);
      doc.body.innerHTML = await (await app.request(path)).text();
      expect(doc.querySelector('[data-edit-title-text]')?.textContent).toBe(title);
      doc.removeEventListener('click', editClick);
      doc.body.innerHTML = await (await app.request('/@lin?tab=library&work=disco-elysium')).text();
      expect(doc.querySelector('[data-pn-work-select="disco-elysium"]')?.getAttribute('data-pn-title')).toBe(title);
      expect(doc.querySelector('#pn-stage-title')?.textContent).toContain(title);
      const selectWork = new Function('document', renderLibraryWorkbenchSetup(config) + '\nreturn selectWorkOnStage;')(doc);
      const sidebarItem = doc.querySelector('[data-pn-work-select="disco-elysium"]')!;
      doc.querySelector('#pn-stage-title')!.textContent = 'Other work';
      const click = new Function('selectWorkOnStage', 'return (e) => {' + renderLibraryWorkbenchClicks().work + '};')((item: unknown) => selectWork(item, true));
      doc.addEventListener('click', click);
      sidebarItem.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
      expect(doc.querySelector('#pn-stage-title')?.firstChild?.textContent).toBe(title);
      doc.removeEventListener('click', click);
    } finally {
      await window.happyDOM.close();
    }
  });

  it('syncs life posts without false associations and creates brand-new RSS card works', async () => {
    const store = createWebStore();
    delete store.state.works['cyberpunk-2077'];
    const originalCount = store.state.works['invisible-cities'].articles.length;
    vi.stubGlobal('fetch', vi.fn(async (input: URL | string) => new Response(String(input).includes('/feed')
      ? `<rss><channel><item><title>生活记事</title><link>https://example.com/life</link><description>今天下雨了。</description></item>
        <item><title>夜之城</title><link>https://example.com/cyberpunk</link><description><![CDATA[<touched-work-card work-url="${url}" work-title="赛博朋克 2077" category="game" cover-url="https://example.com/cover.jpg"></touched-work-card>]]></description></item></channel></rss>`
      : html, { headers: { 'Content-Type': 'text/html' } })));
    try {
      const log = await store.syncRssFeed('lin', 'https://example.com/feed');
      expect(log).toMatchObject({ status: 'ok', articlesSynced: 2, cardsSynced: 1 });
      expect(store.state.study.articles.find(article => article.title === '生活记事')).toMatchObject({ workId: '', workTitle: '生活随笔' });
      const cardArticle = store.state.study.articles.find(article => article.title === '夜之城')!;
      expect(cardArticle.workId).toBe('steam-1234567890');
      expect(store.state.works[cardArticle.workId].coverUrl).toBe('https://example.com/cover.jpg');
      expect(store.state.works['invisible-cities'].articles).toHaveLength(originalCount);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('proxies image bytes with cache/CORS headers and rejects non-images, unverified hosts, and private addresses', async () => {
    const cacheDir = mkdtempSync('/tmp/opencode/web-img-cache-');
    try {
      const app = createWebApp({ imageCache: { dir: cacheDir } });
      const proxy = vi.spyOn(app.store, 'fetchPublic').mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/png' } }))
        .mockResolvedValueOnce(new Response('html', { headers: { 'Content-Type': 'text/html' } }));
      const image = await app.request('/api/proxy/image?url=https://lain.bgm.tv/pic/cover/l/cover.png');
      expect(image.status).toBe(200);
      expect([...new Uint8Array(await image.arrayBuffer())]).toEqual([1, 2, 3]);
      expect(image.headers.get('Access-Control-Allow-Origin')).toBe('*');
      expect(image.headers.get('Cache-Control')).toBe('public, max-age=604800, immutable');
      expect(image.headers.get('ETag')).toBeTruthy();
      expect((await app.request('/api/proxy/image?url=https://lain.bgm.tv/pic/cover/l/page')).status).toBe(400);
      proxy.mockRestore();
      expect((await app.request('/api/proxy/image?url=https://example.com/unverified.png')).status).toBe(403);
      expect((await app.request('/api/proxy/image?url=http://127.0.0.1/private')).status).toBe(403);
      expect((await app.request('/api/proxy/image?url=file:///etc/passwd')).status).toBe(400);
    } finally {
      rmSync(cacheDir, { recursive: true, force: true });
    }
  });

  it('repairs repeatedly quoted text when loading a disk snapshot', () => {
    const directory = mkdtempSync('/tmp/opencode/web-text-repair-');
    const path = join(directory, 'state.json');
    try {
      const original = createWebStore();
      const work = original.state.works.interstellar;
      const title = work.primaryTitle;
      const creator = work.creatorText;
      const encoded = (value: string) => JSON.stringify(JSON.stringify(JSON.stringify(value)));
      const st = original.state.study.states.find(st => st.workId === work.id)!;
      work.primaryTitle = encoded(title);
      work.creatorText = encoded(creator);
      st.workTitle = encoded(title);
      writeFileSync(path, JSON.stringify(original.state));
      const restored = createWebStore(path);
      expect(restored.state.works.interstellar.primaryTitle).toBe('星际穿越 (Interstellar)');
      expect(restored.state.works.interstellar.creatorText).toBe(creator);
      expect(restored.state.study.states.find(st => st.workId === work.id)?.workTitle).toBe(title);
      restored.save();
      const saved = JSON.parse(readFileSync(path, 'utf8'));
      expect(saved.works.interstellar.primaryTitle).toBe(title);
      expect(saved.works.interstellar.creatorText).toBe(creator);
      expect(unquoteCorruptedText('"invalid JSON\\q"')).toBe('"invalid JSON\\q"');
      expect(unquoteCorruptedText('A "quoted" title')).toBe('A "quoted" title');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
