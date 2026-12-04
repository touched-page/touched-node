import { describe, expect, it } from 'vitest';
import { createWebStore } from '../src/persistence.js';
import { Window } from 'happy-dom';
import { parseWorkCardSnippets } from '@touched/widgets';
import { createWebApp, DEMO_STUDY_LIN, DEMO_WORKS, getAppCssPath } from '../src/index.js';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { LOCALE_DICTIONARIES, translate } from '../src/locales/index.js';
import { localeContext, localizedCreator } from '../src/i18n.js';

describe('@touched/web — existing frontend coverage 1', () => {
it('serves a read-only personal space in single-tenant mode', async () => {
    const app = createWebApp({ singleTenantHandle: 'lin', defaultUserHandle: 'lin' });
    const response = await app.request('/');
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain('data-np-tab-panel="me"');
    expect(html).toContain('/@lin');
    expect(html).not.toContain('data-pn-owner="true"');
    expect(html).not.toContain('action="/@lin/checkin"');
    for (const path of ['/login', '/settings', '/write']) expect((await app.request(path)).status).toBe(404);
    for (const path of ['/write/publish', '/settings/profile', '/unknown']) {
      const blocked = await app.request(path, { method: 'POST' });
      expect(blocked.status).toBe(403);
      expect(await blocked.json()).toEqual({ error: 'Read-only single-tenant mode' });
    }
    const rss = await app.request('/rss.xml');
    expect(rss.status).toBe(200);
    expect(await rss.text()).toContain('/@lin');
  });
it('keeps locale keys aligned and work creator metadata independent of interface messages', () => {
    const keys = Object.keys(LOCALE_DICTIONARIES['zh-CN']).sort();
    expect(Object.keys(LOCALE_DICTIONARIES)).toEqual(['zh-CN', 'zh-TW', 'ja', 'ko', 'en']);
    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      expect(Object.keys(LOCALE_DICTIONARIES[locale]).sort()).toEqual(keys);
      const creator = localeContext.run(locale, () => localizedCreator(DEMO_WORKS['dune-part-two']));
      expect(creator).toBe(DEMO_WORKS['dune-part-two'].creatorsI18n?.[locale] || DEMO_WORKS['dune-part-two'].creatorText);
      expect(creator).not.toMatch(/Watanabe|渡[边邊辺]|와타나베/);
    }
    expect(localeContext.run('en', () => localizedCreator(DEMO_WORKS['dune-part-two']))).toBe('Denis Villeneuve');
    expect(translate('en', 'ratingCount', { count: 38 })).toBe('38 ratings');
    expect(translate('unknown', 'ratingCount', { count: 38 })).toBe('38 人评价');
  });
it('resolves language from the URL, saved preference, browser header, then Chinese', async () => {
    const app = createWebApp();
    const cases = [
      ['ja,en-US;q=0.9', 'ja'], ['zh-TW,zh;q=0.9', 'zh-TW'],
      ['ko-KR,ko;q=0.9,en;q=0.8', 'ko'], ['en-GB,en;q=0.8', 'en'],
      ['en;q=0.2,ja;q=0.9', 'ja'], ['ja;q=0,en;q=0.8', 'en'],
      ['ja;q=invalid,ko;q=0.8', 'ko'], ['en;q=0.8,ja;q=0.8', 'en'],
      ['ZH_HANT_HK,zh;q=0.9', 'zh-TW'], ['fr,de;q=0.9', 'zh-CN'],
    ];
    for (const [header, locale] of cases) {
      const response = await app.request('/discover', { headers: { 'accept-language': header } });
      expect(response.status).toBe(200);
      expect(await response.text()).toContain(`<html lang="${locale}"`);
      expect(response.headers.get('set-cookie')).toBeNull();
    }
    const explicit = await app.request('/discover?hl=zh-CN', { headers: { 'accept-language': 'ja', cookie: 'tp_hl=ko' } });
    expect(await explicit.text()).toContain('<html lang="zh-CN"');
    expect(explicit.headers.get('set-cookie')).toContain('tp_hl=zh-CN');
    const saved = await app.request('/discover?hl=invalid', { headers: { 'accept-language': 'ja', cookie: 'tp_hl=en' } });
    expect(await saved.text()).toContain('<html lang="en"');
    const invalid = await app.request('/discover?hl=invalid', { headers: { 'accept-language': 'ja', cookie: 'tp_hl=invalid' } });
    expect(await invalid.text()).toContain('<html lang="ja"');
    expect(await (await app.request('/discover')).text()).toContain('<html lang="zh-CN"');
  });
it('isolates archives, preserves them through reset, and hashes stored API keys safely', async () => {
    const directory = mkdtempSync('/tmp/opencode/web-archive-');
    const persistFilePath = join(directory, 'state.json');
    const isolated = createWebApp({ persistFilePath, defaultUserHandle: 'lin' });
    const post = (path: string, body: unknown) => isolated.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    try {
      expect((await isolated.request('/api/me/space')).status).toBe(404);
      expect((await post('/@lin/tier-move', { workId: 'disco-elysium', targetTier: 'archive' })).status).toBe(200);
      const window = new Window();
      const html = await (await isolated.request('/@lin?tab=library')).text();
      window.document.body.innerHTML = html;
      const inboxPanel = window.document.querySelector('[data-library-view-panel="inbox"]')!;
      expect(inboxPanel.querySelector('[data-inbox-work="disco-elysium"]')).not.toBeNull();
      expect(window.document.querySelector('[data-pn-work-select="disco-elysium"]')).toBeNull();
      expect(window.document.querySelector('[data-work-id="disco-elysium"]')).toBeNull();
      expect(window.document.querySelector('#np-share-modal')).toBeNull();
      const posterHtml = await (await isolated.request('/@lin/poster')).text();
      expect(posterHtml).not.toContain('disco-elysium');
      expect(window.document.querySelector('[data-np-tab-panel="me"]')!.innerHTML).not.toContain('disco-elysium');
      const linkedArticle = isolated.store.studyFor('lin').articles.find(article => article.workId === 'disco-elysium')!;
      expect(linkedArticle).toBeDefined();
      expect(window.document.querySelector(`[data-np-tab-panel="blog"] [data-article-id="${linkedArticle.id}"]`)).not.toBeNull();
      const blogWindow = new Window();
      blogWindow.document.body.innerHTML = await (await isolated.request('/@lin?tab=blog')).text();
      expect(blogWindow.document.querySelector(`[data-np-tab-panel="blog"] [data-article-id="${linkedArticle.id}"]`)).not.toBeNull();
      await post('/@lin/tier-reset', {});
      const keyHtml = await (await post('/settings/api-keys', { name: 'DIY Blog' })).text();
      const key = keyHtml.match(/tp_live_[a-f0-9]{32}/)![0];
      const snapshot = JSON.parse(readFileSync(persistFilePath, 'utf8'));
      expect(snapshot.apiKeys.at(-1).keyHash).toMatch(/^[a-f0-9]{64}$/);
      expect(JSON.stringify(snapshot)).not.toContain(key);
      expect((await isolated.request('/@lin/bundle.json')).status).toBe(404);
      expect((await post('/studio/add-to-pool', {})).status).toBe(404);
      expect((await post('/works/disco-elysium/sources', {})).status).toBe(404);
      await post('/@lin/tier-batch', { tiers: { archive: ['frieren'] } });
      await post('/works/disco-elysium/mark', { systemList: 'archive', topicTitle: 'Archive theme', topicScore: 4 });
      const marked = JSON.parse(readFileSync(persistFilePath, 'utf8'));
      expect(marked.study.states.find((st: any) => st.workId === 'disco-elysium')).toMatchObject({ systemList: 'archive' });
      expect(marked.study.states.find((st: any) => st.workId === 'disco-elysium').rating).toBeUndefined();
      expect(marked.study.topics.at(-1).items[0].topicScore).toBe(4);
      expect((await post('/works/disco-elysium/mark', { topicScore: 95 })).status).toBe(400);
      const store = createWebStore(persistFilePath);
      const restricted = store.generateApiKey('write only', ['write:log']);
      expect(store.resolveApiKey(restricted.rawKey)?.scopes).toEqual(['write:log']);
      store.revokeApiKey(restricted.item.id);
      expect(store.resolveApiKey(restricted.rawKey)).toBeUndefined();
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
const app = createWebApp();
it('separates owner and visitor actions across profile and library tabs', async () => {
    const directory = mkdtempSync('/tmp/opencode/web-role-separation-');
    const signedIn = createWebApp({ persistFilePath: join(directory, 'state.json'), defaultUserHandle: 'lin' });
    const documentFor = async (path: string) => {
      const response = await signedIn.request(path);
      expect(response.status).toBe(200);
      const window = new Window();
      window.document.body.innerHTML = await response.text();
      return window.document;
    };
    try {
      const ownerMe = await documentFor('/@lin?tab=me');
      expect(ownerMe.querySelector('[data-taste-overlap]')).toBeNull();
      const visitorMe = await documentFor('/@haruka?tab=me');
      expect(visitorMe.querySelector('a[data-taste-overlap]')?.getAttribute('href')).toBe('/@haruka?tab=library&resonance=shared');

      const ownerLibrary = await documentFor('/@lin?tab=library');
      expect(ownerLibrary.querySelector('[data-library-view-panel="tiermaker"] .tm-ready-pool')).not.toBeNull();
      expect(ownerLibrary.querySelectorAll('[data-pn-work-select]').length).toBeGreaterThan(0);
      const visitorLibrary = await documentFor('/@haruka?tab=library');
      expect(visitorLibrary.querySelector('[data-library-view-panel="tiermaker"] .tm-ready-pool')).toBeNull();
      expect(visitorLibrary.querySelector('.is-visitor-readonly')).not.toBeNull();
      for (const [resonance, inMyLibrary] of [['shared', 'true'], ['unseen', 'false']]) {
        expect(visitorLibrary.querySelector(`.pn-list-item[data-pn-work-select][data-pn-resonance="${resonance}"][data-pn-in-my-lib="${inMyLibrary}"]`)).not.toBeNull();
      }
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
it('creates and persists custom theme lists with ownership and title validation', async () => {
    const directory = mkdtempSync('/tmp/opencode/web-topics-');
    const persistFilePath = join(directory, 'state.json');
    const owner = createWebApp({ persistFilePath, defaultUserHandle: 'lin' });
    const post = (handle: string, body: Record<string, unknown>) => owner.request(`/@${handle}/topics`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    try {
      expect((await post('haruka', { title: 'Not mine' })).status).toBe(403);
      for (const title of ['', ' ', 'x'.repeat(81)]) expect((await post('lin', { title })).status).toBe(400);
      const response = await post('lin', { title: '深夜独处必玩', description: '适合安静夜晚的作品' });
      expect(response.status).toBe(200);
      const { topic } = await response.json();
      expect(topic).toMatchObject({ title: '深夜独处必玩', description: '适合安静夜晚的作品', items: [] });
      expect(topic.id).toMatch(/^topic-[a-z0-9]+-[a-z0-9]+$/);
      const saved = createWebStore(persistFilePath);
      expect(saved.studyFor('lin').topics.find(item => item.id === topic.id)).toEqual(topic);
      expect(saved.profileFor('lin').checkinDays).toContain(new Date().toISOString().slice(0, 10));
      const updated = await post('lin', { title: '深夜独处必玩', description: '更新后的说明' });
      expect((await updated.json()).topic).toMatchObject({ id: topic.id, description: '更新后的说明' });
      expect(createWebStore(persistFilePath).studyFor('lin').topics.filter(item => item.title === topic.title)).toHaveLength(1);
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
it('saves topic-scoped rankings without changing global ratings or system lists', async () => {
    const directory = mkdtempSync('/tmp/opencode/web-topic-rankings-');
    const persistFilePath = join(directory, 'state.json');
    const study = structuredClone(DEMO_STUDY_LIN);
    const rain = study.topics.find(topic => topic.id === 'topic-rainy')!;
    rain.id = 'topic-rain';
    const previousNotes = new Map(rain.items.map(item => [item.workId, item.contextNote]));
    const owner = createWebApp({ persistFilePath, defaultUserHandle: 'lin', studies: { lin: study } });
    const post = (body: Record<string, unknown>) => owner.request('/@lin/tier-batch', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    const tiers = { '5': ['disco-elysium'], '4': ['invisible-cities'], '3': ['frieren'], '2': [], '1': [], ready: [] as string[] };
    try {
      expect((await post({ topicId: 'missing-topic', tiers })).status).toBe(404);
      expect((await post({ topicId: rain.id, tiers: { '5': ['frieren'], ready: ['frieren'] } })).status).toBe(400);
      const response = await post({ topicId: 'topic-rain', tiers });
      expect(response.status).toBe(200);
      expect((await response.json()).topic.items.map((item: any) => item.topicScore)).toEqual([5, 4, 3]);
      const saved = createWebStore(persistFilePath).studyFor('lin');
      const ranked = saved.topics.find(topic => topic.id === rain.id)!;
      expect(ranked.items.map(item => [item.workId, item.topicScore])).toEqual([
        ['disco-elysium', 5], ['invisible-cities', 4], ['frieren', 3],
      ]);
      for (const item of ranked.items) {
        const original = study.states.find(state => state.workId === item.workId)!;
        expect(item.globalRating).toBe(original.rating ?? 5);
        expect(item.contextNote).toBe(previousNotes.get(item.workId) ?? original.summaryNote ?? '');
      }
      expect(saved.states.map(state => [state.workId, state.rating, state.systemList])).toEqual(
        study.states.map(state => [state.workId, state.rating, state.systemList]),
      );
      expect((await post({ topicId: rain.title, tiers: { '5': ['disco-elysium'], ready: ['invisible-cities', 'frieren'] } })).status).toBe(200);
      expect(createWebStore(persistFilePath).studyFor('lin').topics.find(topic => topic.id === rain.id)!.items.map(item => [item.workId, item.topicScore])).toEqual([
        ['disco-elysium', 5], ['invisible-cities', 0], ['frieren', 0],
      ]);
      const delRes = await owner.request(`/@lin/topics/${rain.id}/delete`, { method: 'POST', headers: { 'accept': 'application/json' } });
      expect(delRes.status).toBe(200);
      expect(createWebStore(persistFilePath).studyFor('lin').topics.find(topic => topic.id === rain.id)).toBeUndefined();
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
it('records a real contribution day automatically and never counts a manual activity request', async () => {
    const directory = mkdtempSync('/tmp/opencode/web-contributions-');
    const persistFilePath = join(directory, 'state.json');
    const activityApp = createWebApp({ persistFilePath, defaultUserHandle: 'lin' });
    const post = (path: string, body: Record<string, unknown> = {}) => activityApp.request(path, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    const days = () => createWebStore(persistFilePath).profileFor('lin').checkinDays;
    try {
      const before = days().length;
      expect((await post('/@lin/checkin')).status).toBe(200);
      expect(days()).toHaveLength(before);
      expect((await post('/write/publish', { title: '', contentMarkdown: '' })).status).toBe(400);
      expect(days()).toHaveLength(before);
      const mark = await post('/works/disco-elysium/mark', { note: 'A real reading footprint', rating: 5 });
      expect(mark.status).toBe(200);
      expect(days()).toHaveLength(before + 1);
      expect(days()).toContain(new Date().toISOString().slice(0, 10));
      expect((await post('/write/publish', { title: 'Today’s essay', contentMarkdown: 'A real writing day.' })).status).toBe(303);
      expect((await post('/@lin/tier-save', { tiers: { 5: ['disco-elysium'] } })).status).toBe(200);
      expect(days()).toHaveLength(before + 1);
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
it('drops themeCssUrl and preset controls from /settings and never injects tp-community-theme on profile pages', async () => {
    const directory = mkdtempSync('/tmp/opencode/web-theme-');
    const persistFilePath = join(directory, 'state.json');
    const owner = createWebApp({ persistFilePath, defaultUserHandle: 'lin' });
    const save = (themeCssUrl: string) => owner.request('/settings/profile', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ themeCssUrl }),
    });
    try {
      const settings = await (await owner.request('/settings')).text();
      expect(settings).not.toContain('name="themeCssUrl"');
      expect(settings).not.toContain('data-theme-preset');
      expect(settings).not.toContain('parchment');
      expect(settings).not.toContain('magazine');

      expect((await save('https://cdn.example.com/cyberpunk.css')).status).toBe(200);
      expect(createWebStore(persistFilePath).studyFor('lin').themeCssUrl).toBeUndefined();

      // Even if a legacy themeCssUrl exists in persisted storage, profile pages inject no custom stylesheet link.
      owner.store.studyFor('lin').themeCssUrl = 'https://cdn.example.com/legacy-theme.css';
      owner.store.save();
      const guest = createWebApp({ persistFilePath, defaultUserHandle: null });
      const guestHtml = await (await guest.request('/@lin')).text();
      expect(guestHtml).not.toContain('tp-community-theme');
      expect(guestHtml).not.toContain('legacy-theme.css');
      expect(guestHtml).not.toContain('data-official-theme-toggle');
      const ownerHtml = await (await owner.request('/@lin')).text();
      expect(ownerHtml).not.toContain('tp-community-theme');
      expect(await (await guest.request('/@haruka')).text()).not.toContain('tp-community-theme');
      expect((await owner.request('/themes/unknown.css')).status).toBe(404);
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
it('keeps status free-form through marking, persistence and poster subtitles without preset fallbacks', async () => {
    const directory = mkdtempSync('/tmp/opencode/web-status-');
    const persistFilePath = join(directory, 'state.json');
    const isolated = createWebApp({ persistFilePath, defaultUserHandle: 'lin' });
    const mark = (body: Record<string, unknown>) => isolated.request('/works/disco-elysium/mark', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rating: 5, ...body }),
    });
    const state = () => JSON.parse(readFileSync(persistFilePath, 'utf8')).study.states.find((st: any) => st.workId === 'disco-elysium');
    const subtitle = async () => {
      const window = new Window();
      window.document.body.innerHTML = await (await isolated.request('/@lin')).text();
      return window.document.querySelector('.poster-card[data-work-id="disco-elysium"] .poster-sub')?.textContent;
    };
    try {
      for (const field of ['statusText', 'partContext', 'status']) {
        await mark({ [field]: '  Chapter Eleven · 先搁置  ' });
        expect(state()).toMatchObject({ status: 'Chapter Eleven · 先搁置', statusText: 'Chapter Eleven · 先搁置' });
        expect(await subtitle()).toBe('Chapter Eleven · 先搁置');
      }
      await mark({ statusText: '用户填写的状态', partContext: '旧进度', status: 'done' });
      expect(await subtitle()).toBe('用户填写的状态');
      for (const status of ['wish', 'doing', 'done', 'on_hold', 'dropped']) {
        await mark({ status });
        expect(state()).toMatchObject({ status: '', statusText: '', partContext: '' });
        expect(await subtitle()).toBe('');
      }
      await mark({ statusText: '', partContext: '旧进度', status: 'done' });
      expect(await subtitle()).toBe('');
      const workHtml = await (await isolated.request('/works/disco-elysium')).text();
      expect(workHtml).toContain('href="/@lin/works/disco-elysium/edit?from=work"');
      expect(workHtml).not.toContain('id="work-mark-dialog"');
      const editHtml = await (await isolated.request('/@lin/works/disco-elysium/edit?from=work')).text();
      expect(editHtml).toContain('name="statusText"');
      expect(editHtml).not.toContain('name="partContext"');
      const reloaded = createWebStore(persistFilePath);
      const saved = reloaded.state.study.states.find(st => st.workId === 'disco-elysium')!;
      saved.status = 'doing';
      delete saved.statusText;
      delete saved.partContext;
      reloaded.save();
      const window = new Window();
      window.document.body.innerHTML = await (await createWebApp({ persistFilePath }).request('/@lin')).text();
      expect(window.document.querySelector('.poster-card[data-work-id="disco-elysium"] .poster-sub')?.textContent).toBe('');
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
it('supports finalized personal space, life posts, source linking and ordered library tools', async () => {
    const directory = mkdtempSync('/tmp/opencode/web-mvp-');
    const persistFilePath = join(directory,'state.json');
    const mvp = createWebApp({persistFilePath,defaultUserHandle:'lin'});
    const post = (path:string, body:Record<string,unknown> = {}) => mvp.request(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    const state = () => JSON.parse(readFileSync(persistFilePath,'utf8'));
    try {
      const html = await (await mvp.request('/@haruka')).text();
      expect(html).toContain('href="/" class="brand-logo"');
      expect(html).toContain('href="/@lin" class="header-user-chip" data-header-avatar');
      expect(html).toContain('class="header-user-capsule"');
      expect(html).toContain('data-header-dropdown'); expect(html).toContain('href="/settings"');
      for (const tab of ['me','blog','library']) expect(html).toContain(`data-np-tab-btn="${tab}"`);
      expect(html).toContain('data-np-tab-btn="me" aria-label="@haruka" title="@haruka">TA</a>');
      expect(html).toContain('data-taste-overlap'); expect(html).toContain('data-me-unforgettable');
      const visitorHeader = html.match(/<header class="np-profile-card">([\s\S]*?)<\/header>/)?.[1] || '';
      expect(visitorHeader).toContain('action="/@haruka/follow"');
      expect(visitorHeader).not.toContain('data-open-share-modal');
      const ownHtml = await (await mvp.request('/@lin?tab=me')).text();
      expect(ownHtml).toContain('data-np-tab-btn="me">我</a>');
      const mePanel = ownHtml.match(/<section data-np-tab-panel="me"[^>]*>([\s\S]*?)<div data-np-tab-panel="library"/)?.[1] || '';
      expect(mePanel).toContain('class="np-profile-card"');
      expect(mePanel).toContain('class="gh-about-heading"');
      expect(mePanel).not.toContain('ABOUT.md');
      expect(ownHtml).not.toContain('data-taste-overlap');
      expect(ownHtml).not.toContain('bundle.json');
      expect(ownHtml).toContain(`href="${getAppCssPath()}"`);
      expect(await (await mvp.request(getAppCssPath())).text()).toContain('flex-direction: column;');
      expect(ownHtml).not.toContain('2026 书房主理人');
      expect(ownHtml).not.toContain('<touched-shelf');
      const showcase = ownHtml.match(/<section data-me-unforgettable>([\s\S]*?)<\/section>/)?.[1] || '';
      expect(showcase).toContain('poster-badge-tr');
      expect(showcase).toContain('data-carousel-track');
      expect(showcase).toContain('data-carousel-prev');
      expect(showcase).toContain('data-carousel-next');
      const recent = ownHtml.split('近期足迹</h2>')[1]?.split('</section>')[0] || '';
      const recentWorkIds = [...recent.matchAll(/data-footprint-id="([^"]+)"/g)].map(match => match[1]);
      expect(recentWorkIds.length).toBeLessThanOrEqual(4);
      await post('/@lin/checkin');
      const followed = createWebStore(persistFilePath).studyFor('lin').followingHandles.includes('haruka');
      expect((await post('/@haruka/follow')).status).toBe(200);
      expect(state().study.followingHandles.includes('haruka')).toBe(!followed);
      await post('/@haruka/follow'); expect(state().study.followingHandles.includes('haruka')).toBe(followed);
      const published = await post('/write/publish',{title:'纯生活的雨夜',workId:'',contentMarkdown:'今天在窗边写字。',displayMode:'summary',visibility:'private',allowComments:false});
      expect(published.status).toBe(303);
      const article = state().study.articles[0];
      expect(article).toMatchObject({workId:'',workTitle:'生活随笔',displayMode:'summary',visibility:'private',allowComments:false});
      const reader = await (await mvp.request(published.headers.get('location')!)).text();
      expect(reader).toContain('纯生活的雨夜'); expect(reader).not.toContain('class="essay-work-header"');
      for (const displayMode of ['title_only','summary','full_text']) {
        const response = await post('/write/publish',{title:`展示模式 ${displayMode}`,workId:'',summary:'精简摘要标记',contentMarkdown:'## 正文独有标记\n\n正文段落独有标记',originalUrl:'https://example.org/essay',displayMode,visibility:'private'});
        expect(response.status).toBe(303);
        const articleHtml = await (await mvp.request(response.headers.get('location')!)).text();
        expect(articleHtml).toContain('href="https://example.org/essay"');
        if (displayMode === 'full_text') expect(articleHtml).toContain('<h2 class="essay-h2">正文独有标记</h2>');
        else expect(articleHtml).not.toContain('正文段落独有标记');
        if (displayMode === 'summary') expect(articleHtml).toContain('<p class="essay-p">精简摘要标记</p>');
        const cards = await (await mvp.request('/@lin?tab=me')).text();
        expect(cards).not.toContain('<h2 class="essay-h2">正文独有标记</h2>');
      }
      const guest = createWebApp({persistFilePath,defaultUserHandle:null});
      expect((await guest.request(published.headers.get('location')!)).status).toBe(404);
      expect((await post('/works/disco-elysium/sources',{namespace:'imdb',externalId:'tt123456'})).status).toBe(404);
      expect((await post('/works/disco-elysium/mark',{rating:5,statusText:'第三章太慢热先搁置',note:'仍想回到这里',tags:'慢热,配乐',topicTitle:'雨夜小集',topicNote:'雨声最合适',visibility:'private',allowComments:false})).status).toBe(303);
      expect(state().study.states.find((s:any) => s.workId === 'disco-elysium')).toMatchObject({statusText:'第三章太慢热先搁置',tags:['慢热','配乐'],allowComments:false,visibility:'private'});
      expect(state().study.topics.find((t:any) => t.title === '雨夜小集').items[0].contextNote).toBe('雨声最合适');
      expect((await post('/works/disco-elysium/mark',{tags:Array.from({length:51},(_,i) => `tag${i}`)})).status).toBe(400);
      expect((await post('/@lin/tier-move',{workId:'13-sentinels',targetTier:'5',targetIndex:0})).status).toBe(200);
      expect((await post('/@lin/tier-move',{workId:'disco-elysium',targetTier:'5',targetIndex:0})).status).toBe(200);
      const ordered = state().study.states.filter((s:any) => s.rating === 5).sort((a:any,b:any) => a.tierOrder-b.tierOrder);
      expect(ordered[0].workId).toBe('disco-elysium'); expect(ordered[1].workId).toBe('13-sentinels');
      expect((await post('/@lin/tier-batch',{tiers:{ready:[],5:['13-sentinels','disco-elysium'],4:[],3:[],2:[],1:[]}})).status).toBe(200);
      expect(state().study.states.find((s:any) => s.workId === '13-sentinels').tierOrder).toBe(0);
      expect((await post('/@lin/tier-reset',{category:'game',tag:'慢热'})).status).toBe(200);
      expect(state().study.states.find((s:any) => s.workId === 'disco-elysium').rating).toBeUndefined();
      const library = await (await mvp.request('/@lin?tab=library&view=tiermaker')).text();
      for (const tier of ['5','4','3','2','1']) expect(library).toContain(`data-tier="${tier}"`);
      expect(library).toContain('data-library-view-btn="workbench"');
      expect(library).toContain('class="pn-sidebar-rank-btn is-active" data-library-view-btn="tiermaker"');
      expect(library).toContain('class="tm-label tm-label-2"');
      expect(library).toContain('class="tm-label tm-label-1"');
      expect(library).toContain('href="/@lin/works/');
      expect((await mvp.request('/@haruka/works/disco-elysium/edit')).status).toBe(403);
      const editPage = await (await mvp.request('/@lin/works/disco-elysium/edit')).text();
      expect(editPage).toContain('data-work-edit-form');
      expect(editPage).toContain('data-work-edit-tab="general"');
      expect(editPage).toContain('data-work-edit-tab="curation"');
      expect(editPage).not.toContain('data-work-edit-tab="timeline"');
      expect(editPage).toContain('data-work-edit-tab="media"');
      expect(editPage).toContain('href="/@lin/topics/new?workId=disco-elysium"');
      const topicNewPage = await (await mvp.request('/@lin/topics/new?workId=disco-elysium')).text();
      expect(topicNewPage).toContain('data-topic-edit-form');
      expect(topicNewPage).toContain('name="workIds"');
      const topicEditPage = await (await mvp.request('/@lin/topics/topic-rainy/edit')).text();
      expect(topicEditPage).toContain('data-delete-topic-btn');
      expect((await post('/@lin/works/disco-elysium/edit', { rating: '5', placement: 'library', statusText: '第三章太慢热先搁置', note: '仍想回到这里', tags: '慢热,配乐', sortTitle: 'Disco Elysium 01' })).status).toBe(200);
      expect(state().study.states.find((s:any) => s.workId === 'disco-elysium').sortTitle).toBe('Disco Elysium 01');
      expect(library).not.toContain('+ 连接外部源');
      expect(library).toContain('erogamescape:13119');
      expect(library).not.toContain('拖拽海报至下方阶梯即可完成通关归档');
      expect(library).toContain('<div class="poster-sub">第三章太慢热先搁置</div>');
      expect(library).not.toContain('玩过 · 第三章太慢热先搁置');
      expect(library).toContain('TierMaker 排榜台');
      expect(library).not.toContain('data-shelf-mode-btn="');
      expect(library.match(/class="pn-history-workbench"/g)).toHaveLength(1);
      expect(library).not.toContain('class="tm-archive-drawer"');
      expect(state().study.states.every((st:any) => Array.isArray(st.tags))).toBe(true);
      expect(library).toContain('erogamescape:13119');
      expect(await (await mvp.request('/settings')).text()).not.toContain('导出个人数据包');
      expect(await (await mvp.request('/works/disco-elysium?sort=popular')).text()).toContain('data-also-liked');
      const discover = await (await mvp.request('/')).text();
      expect(discover).not.toContain('data-discover-view-btn="masonry"');
      expect(discover).not.toContain('进入我的书房');
    } finally { rmSync(directory,{recursive:true,force:true}); }
  });
it('GET / and GET /discover render the 2-column discovery stream, top Liquid-Glass pill, and drop language filter links', async () => {
    const res = await app.request('/discover');
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).toContain('在作品与文字之间相遇');
    expect(html).toContain('touched.page · 让人们在作品和文字之间相遇</title>');
    expect(html).not.toContain('class="site-footer"');
    expect(html).toContain('data-discover-tab-switch="latest"');
    expect(html).toContain('data-discover-tab-switch="following"');
    expect(html).toContain('推荐');
    expect(html).toContain('关注');
    expect(html).not.toContain('可读语言：');
    expect(html).not.toContain('全部语言');
    expect(html).not.toContain('data-work-lang-filter');

    // Diverse works across followed & peer streams (page 1 SSR <= 20 items); viewer's own reviews do not leak into following
    expect(html).toContain('极乐迪斯科 (Disco Elysium)');
    expect(html).toContain('葬送的芙莉莲 (葬送のフリーレン)');
    expect(html).toContain('十三机兵防卫圈');
    const followingPanelMatch = html.match(/data-feed-stream="following">([\s\S]*?)<\/div>/);
    expect(followingPanelMatch?.[1] ?? '').not.toContain('data-author-handle="lin"');

    // Signed-in user with follows defaults to following tab with latest panel hidden
    expect(html).toContain('data-tab-panel="following" data-np-tab-panel="following" style=""');
    expect(html).toContain('data-tab-panel="latest" data-np-tab-panel="latest" style="display:none;"');

    // Switching to ?tab=latest shows latest panel and hides following panel
    const latestHtml = await (await app.request('/discover?tab=latest')).text();
    expect(latestHtml).toContain('data-tab-panel="latest" data-np-tab-panel="latest" style=""');
    expect(latestHtml).toContain('data-tab-panel="following" data-np-tab-panel="following" style="display:none;"');

    // Backend query ?lang=ja still filters Japanese impression and excludes English-only items
    const jaRes = await app.request('/discover?tab=latest&lang=ja');
    expect(jaRes.status).toBe(200);
    const jaHtml = await jaRes.text();
    expect(jaHtml).toContain('雨のマルティネーズで内なる24の人格と対話する');
    expect(jaHtml).not.toContain('A bruised, compassionate novel');
  });
});
