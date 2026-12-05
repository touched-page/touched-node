import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { createMemoryWebRepository, createWebApp, type WebRepository } from '../src/index.js';
import { createWebStore } from '../src/persistence.js';
import { makeFreshDataset } from './fixtures/fresh-dataset.js';

const WEB_SRC_DIR = resolve(fileURLToPath(import.meta.url), '../../src');
const VIEWS_DIR = join(WEB_SRC_DIR, 'views');
const ROUTES_DIR = join(WEB_SRC_DIR, 'routes');

const EXPECTED_VIEWS = [
  'blog-index.view.ts',
  'cards.view.ts',
  'discover.view.ts',
  'docs-workdb.view.ts',
  'guidelines.view.ts',
  'library-sidebar.view.ts',
  'login.view.ts',
  'notifications.view.ts',
  'onboarding.view.ts',
  'poster.view.ts',
  'privacy.view.ts',
  'pwa-offline.view.ts',
  'pwa-share.view.ts',
  'settings.view.ts',
  'space-library.view.ts',
  'space-panels.view.ts',
  'space.view.ts',
  'topic-edit.view.ts',
  'topic-page.view.ts',
  'work-edit.view.ts',
  'work.view.ts',
  'works-search.view.ts',
  'writer.view.ts',
];

describe('Stage 4 · Package 2 — Pure ViewModels, Zero Ghost Fallbacks & Async WebRepository', () => {
  it('enforces codebase invariants across views, routes, and request-scoped ALS context', () => {
    const viewFiles = readdirSync(VIEWS_DIR).filter(f => f.endsWith('.view.ts')).sort();
    expect(viewFiles).toEqual(EXPECTED_VIEWS);

    const forbiddenInViews = [
      'DEMO_WORKS',
      'store.state',
      'ctx.studies',
      'ctx.works',
      'ctx.store',
      'currentStudy(',
      'currentProfile(',
      'WebAppContext',
      'disco-elysium',
      '../context.js',
    ];
    for (const file of viewFiles) {
      const content = readFileSync(join(VIEWS_DIR, file), 'utf8');
      for (const token of forbiddenInViews) {
        expect(content, `${file} must not contain ${token}`).not.toContain(token);
      }
      expect(content.split('\n').length, `${file} must be < 500 lines`).toBeLessThan(500);
    }

    const routeFiles = readdirSync(ROUTES_DIR).filter(f => f.endsWith('.ts')).sort();
    const forbiddenInRoutes = [
      'DEMO_WORKS',
      'store.state',
      'ctx.studies',
      'ctx.works',
      'currentStudy(',
      'currentProfile(',
      'disco-elysium',
    ];
    for (const file of routeFiles) {
      const content = readFileSync(join(ROUTES_DIR, file), 'utf8');
      for (const token of forbiddenInRoutes) {
        expect(content, `routes/${file} must not contain ${token}`).not.toContain(token);
      }
      expect(content.split('\n').length, `routes/${file} must be < 500 lines`).toBeLessThan(500);
    }

    const contextSrc = readFileSync(join(WEB_SRC_DIR, 'context.ts'), 'utf8');
    expect(contextSrc).not.toContain('studies[h]');
    expect(contextSrc).not.toContain('tierLabelsContext.run');
    expect(contextSrc).not.toContain('userAvatarsContext.run');
    expect(contextSrc).not.toContain('currentStudy');
    expect(contextSrc).not.toContain('currentProfile');
  });

  it('prevents @lin leakage on unauthenticated GETs and rejects all unauthenticated write routes without mutating @lin', async () => {
    const app = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    const linBefore = structuredClone({
      study: app.store.studyFor('lin'),
      profile: app.store.profileFor('lin'),
      discoImpressions: app.store.state.works['disco-elysium'].impressions,
      discoverImpressions: app.store.state.discoverImpressions,
    });

    for (const path of ['/', '/discover', '/works/disco-elysium', `/pov/${encodeURIComponent('适合雨天的作品')}`]) {
      const res = await app.request(path);
      expect(res.status, `GET ${path}`).toBe(200);
      const html = await res.text();
      const win = new Window();
      win.document.body.innerHTML = html;
      const chip = win.document.querySelector('[data-header-avatar]');
      expect(chip?.getAttribute('href'), `${path} header chip href`).toBe('/login');
      expect(chip?.textContent, `${path} header chip text`).not.toContain('林深');
      expect(html, `${path} must not leak /@lin?tab=me nav tab`).not.toContain('href="/@lin?tab=me"');
      expect(win.document.querySelector('[data-tab-panel="following"]'), `${path} must hide following stream`).toBeNull();
    }

    const harukaRes = await app.request('/@haruka?tab=library');
    expect(harukaRes.status).toBe(200);
    const harukaHtml = await harukaRes.text();
    expect(harukaHtml).not.toContain('data-is-owner="true"');
    expect(harukaHtml).not.toContain('href="/@haruka/topics/new"');
    expect(harukaHtml).not.toContain('href="/@lin" class="header-user-chip"');

    const articleRes = await app.request('/articles/art-disco-1');
    expect(articleRes.status).toBe(200);
    const articleWin = new Window();
    articleWin.document.body.innerHTML = await articleRes.text();
    expect(articleWin.document.querySelector('[data-edit-article]')).toBeNull();
    expect(articleWin.document.querySelector('[data-delete-article]')).toBeNull();
    expect(articleWin.document.querySelector('[data-delete-comment]')).toBeNull();

    for (const path of [
      '/settings',
      '/write',
      '/poster',
      '/works/disco-elysium/edit',
      '/@lin/works/disco-elysium/edit',
      '/@lin/topics/new',
      '/@lin/topics/global/edit',
    ]) {
      const res = await app.request(path);
      expect(res.status, `GET ${path} should redirect to /login`).toBe(302);
      expect(res.headers.get('location')).toBe('/login');
    }
    expect((await app.request('/rss.xml')).status).toBe(404);

    const writeEndpoints: Array<{ path: string; body: Record<string, unknown>; apiOnly?: boolean }> = [
      { path: '/works/disco-elysium/mark', body: { rating: 1, note: 'unauth hijack' } },
      { path: '/works/disco-elysium/quick-action', body: { action: 'reconsume' } },
      { path: '/@lin/works/disco-elysium/edit', body: { rating: '1', note: 'unauth edit' } },
      { path: '/@lin/works/disco-elysium/delete', body: {} },
      { path: '/@lin/tier-move', body: { workId: 'disco-elysium', targetTier: '1' } },
      { path: '/@lin/tier-batch', body: { tiers: { ready: ['disco-elysium'] } } },
      { path: '/@lin/tier-save', body: { tiers: { ready: ['disco-elysium'] } } },
      { path: '/@lin/tier-reset', body: {} },
      { path: '/@lin/topics', body: { title: 'Injected Topic' } },
      { path: '/@lin/topics/topic-rainy/edit', body: { title: 'Hijacked' } },
      { path: '/@lin/topics/topic-rainy/delete', body: {} },
      { path: '/@lin/follow', body: {} },
      { path: '/@lin/checkin', body: {} },
      { path: '/write/publish', body: { title: 'Rogue Post', contentMarkdown: 'Body', workId: '' } },
      { path: '/articles/art-disco-1/delete', body: {} },
      { path: '/settings/profile', body: { displayName: 'Hacked Lin' } },
      { path: '/settings/verify-domain', body: { blogUrl: 'https://evil.example' } },
      { path: '/settings/rss-sync', body: { rssUrl: 'https://evil.example/rss.xml' } },
      { path: '/settings/api-keys', body: { name: 'Stolen Key' } },
      { path: '/settings/api-keys/revoke', body: { id: 'key-1' } },
    ];

    for (const ep of writeEndpoints) {
      const jsonRes = await app.request(ep.path, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(ep.body),
      });
      expect(jsonRes.status, `JSON POST ${ep.path}`).toBe(401);

      const formBody = new URLSearchParams(
        Object.entries(ep.body).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]),
      ).toString();
      const formRes = await app.request(ep.path, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'text/html' },
        body: formBody,
      });
      expect(formRes.status, `Form POST ${ep.path}`).toBe(302);
      expect(formRes.headers.get('location')).toBe('/login');
    }

    // Duplicate /api/* handlers are retired from standalone createWebApp() (mounted by the host runtime).
    expect((await app.request('/api/me/space')).status).toBe(404);
    expect((await app.request('/api/works/by-url?url=https://example.com')).status).toBe(404);
    expect((await app.request('/api/comment?path=/articles/art-disco-1')).status).toBe(404);
    for (const retiredPost of ['/api/marks', '/api/works/resolve', '/api/comment', '/api/comments', '/api/comments/delete']) {
      const res = await app.request(retiredPost, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      expect(res.status, `Retired POST ${retiredPost} must 404 on standalone webApp`).toBe(404);
    }

    expect(app.store.studyFor('lin')).toEqual(linBefore.study);
    expect(app.store.profileFor('lin')).toEqual(linBefore.profile);
    expect(app.store.state.works['disco-elysium'].impressions).toEqual(linBefore.discoImpressions);
    expect(app.store.state.discoverImpressions).toEqual(linBefore.discoverImpressions);
  });

  it('renders pure non-work essays and all site pages cleanly on a fresh dataset with ZERO lin and ZERO disco-elysium records', async () => {
    const { studies, works } = makeFreshDataset();
    const app = createWebApp({ seedDemo: false, defaultUserHandle: null, allowLiveFetch: false, studies, works });

    expect(app.store.state.studiesByHandle.lin).toBeUndefined();
    expect(app.store.state.works['disco-elysium']).toBeUndefined();

    const lifeRes = await app.request('/articles/art-alice-life');
    expect(lifeRes.status).toBe(200);
    const lifeHtml = await lifeRes.text();
    expect(lifeHtml).toContain('十一月散步记');
    expect(lifeHtml).toContain('清晨的银杏');
    expect(lifeHtml).not.toContain('disco-elysium');
    expect(lifeHtml).not.toContain('class="essay-work-card"');
    expect(lifeHtml).toContain('data-author-follow-guest');
    expect(lifeHtml).not.toContain('/write?work=');
    const aliceToken = await app.repo.createSession('alice');
    const ownLifeHtml = await (
      await app.request('/articles/art-alice-life', { headers: { cookie: `tp_session_user=${aliceToken}` } })
    ).text();
    expect(ownLifeHtml).toContain('href="/write"');
    expect(ownLifeHtml).not.toContain('/write?work=');

    const discoverRes = await app.request('/');
    expect(discoverRes.status).toBe(200);
    const discoverHtml = await discoverRes.text();
    expect(discoverHtml).toContain('索拉里斯星');
    expect(discoverHtml).toContain('雨中电影');
    expect(discoverHtml).toContain('data:image/svg+xml');
    expect(discoverHtml).toContain('十一月散步记');
    expect(discoverHtml).not.toContain('私密唱片');
    expect(discoverHtml).not.toContain('已归档游戏');
    expect(discoverHtml).not.toContain('disco-elysium');
    expect(discoverHtml).not.toContain('/@lin');
    expect(discoverHtml).not.toContain('data-tab-panel="following"');

    const bobToken = await app.repo.createSession('bob');
    const bobDiscover = await (
      await app.request('/discover?tab=following', { headers: { cookie: `tp_session_user=${bobToken}` } })
    ).text();
    expect(bobDiscover).toContain('data-tab-panel="following"');
    expect(bobDiscover).toContain('人类只是在宇宙里寻找一面镜子');
    expect(bobDiscover).toContain('十一月散步记');

    const povRes = await app.request(`/pov/${encodeURIComponent('宇宙与记忆')}`);
    expect(povRes.status).toBe(200);
    const povHtml = await povRes.text();
    expect(povHtml).toContain('#宇宙与记忆');
    expect(povHtml).toContain('索拉里斯星');
    expect(povHtml).toContain('海洋折射出最隐秘的回忆');
    expect(povHtml).not.toContain('私密唱片');
    expect(povHtml).not.toContain('disco-elysium');

    for (const path of [
      `/pov/${encodeURIComponent('尚未出现的视角')}`,
      '/@alice',
      '/@alice?tab=library',
      '/@alice?tab=blog',
      '/@alice/poster',
      '/works/solaris-book',
      '/studio',
      '/login',
    ]) {
      const res = await app.request(path);
      expect(res.status, `GET ${path}`).toBe(200);
      expect(await res.text(), `${path} must not leak disco-elysium`).not.toContain('disco-elysium');
    }

    const emptyApp = createWebApp({ seedDemo: false, defaultUserHandle: null, allowLiveFetch: false });
    for (const path of ['/', '/discover', '/studio', '/pov/empty', '/login']) {
      expect((await emptyApp.request(path)).status, `Empty store GET ${path}`).toBe(200);
    }
  });

  it('routes all SSR and mutation flows through the async WebRepository boundary', async () => {
    const store = createWebStore();
    const baseRepo = createMemoryWebRepository(store, { allowLiveFetch: false });
    const calledMethods = new Set<string>();
    const spyRepo = new Proxy(baseRepo, {
      get(target, prop, receiver) {
        const value = Reflect.get(target, prop, receiver);
        if (typeof value === 'function') {
          return (...args: unknown[]) => {
            calledMethods.add(String(prop));
            return (value as (...a: unknown[]) => unknown).apply(target, args);
          };
        }
        return value;
      },
    }) as WebRepository;

    const app = createWebApp({ repository: spyRepo, defaultUserHandle: 'lin', allowLiveFetch: false });
    const jsonPost = (path: string, body: unknown) =>
      app.request(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
      });

    expect((await app.request('/discover')).status).toBe(200);
    expect((await app.request('/@lin?tab=library')).status).toBe(200);
    expect((await app.request('/works/disco-elysium')).status).toBe(200);
    expect((await app.request(`/pov/${encodeURIComponent('适合雨天的作品')}`)).status).toBe(200);
    expect((await jsonPost('/@lin/tier-move', { workId: '13-sentinels', targetTier: '5' })).status).toBe(200);
    expect((await jsonPost('/@lin/tier-batch', { tiers: { '5': ['disco-elysium', '13-sentinels'] } })).status).toBe(200);
    expect((await jsonPost('/@lin/topics', { title: '异步仓储测试清单' })).status).toBe(200);
    expect((await app.request('/write')).status).toBe(200);
    const pub = await app.request('/write/publish', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: '仓储随笔', workId: '', contentMarkdown: '纯生活随笔内容。' }),
    });
    expect(pub.status).toBe(303);
    const articlePath = pub.headers.get('location')!;
    expect((await app.request(articlePath)).status).toBe(200);
    expect((await jsonPost(`${articlePath}/delete`, {})).status).toBe(200);
    expect((await app.request('/settings')).status).toBe(200);
    expect((await jsonPost('/settings/profile', { bio: 'Updated via WebRepository' })).status).toBe(200);

    for (const method of [
      'getDiscoverPageData',
      'getViewerSummary',
      'getSpacePageData',
      'getWorkPageData',
      'getPovPageData',
      'moveTierItem',
      'saveTierBatch',
      'saveTopic',
      'getWriterPageData',
      'saveOrPublishArticle',
      'getArticleReaderData',
      'deleteArticle',
      'getSettingsPageData',
      'updateProfileSettings',
      'flush',
    ]) {
      expect(calledMethods.has(method), `Expected WebRepository.${method} to be invoked`).toBe(true);
    }
  });
});
