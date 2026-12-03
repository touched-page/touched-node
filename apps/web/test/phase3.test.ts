import { describe, expect, it, vi } from 'vitest';
import { createWebApp } from '../src/index.js';
import { createWebStore } from '../src/persistence.js';
import type { ExtractedWorkCandidate } from '../src/site-rules/index.js';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { Window } from 'happy-dom';

vi.mock('node:dns/promises', () => {
  const lookup = async () => [{ address: '93.184.216.34', family: 4 }];
  return { default: { lookup }, lookup };
});
const candidate = (namespace: string, externalId: string, extra: Partial<ExtractedWorkCandidate> = {}): ExtractedWorkCandidate => ({
  namespace, externalId, rawUrl: `https://example.com/${namespace}/${externalId}`, canonicalUrl: `https://example.com/${namespace}/${externalId}`,
  extractedTitle: '回声群岛 (Echo Isles)', extractedCategory: 'screen', releaseYear: 2020,
  extractionMethod: 'site_rule', rawMetadata: {}, ...extra,
});
const post = (body: unknown) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

describe('Phase 3 automated library and blog integration', () => {
  it('merges cross-site identities and prefers covers without hotlink restrictions', () => {
    const store = createWebStore();
    const douban = 'https://img1.doubanio.com/view/subject/l/public/test.jpg';
    const bangumi = 'https://lain.bgm.tv/pic/cover/l/test.jpg';
    const first = store.resolveOrCreateWork(candidate('douban', 'phase3-1', { extractedCoverUrl: douban }));
    first.work.titlesI18n.en = ['Echo Isles'];
    expect(first.created).toBe(true);
    const merged = store.resolveOrCreateWork(candidate('bangumi', 'phase3-2', { extractedTitle: '回声・群岛（別名）', extractedCoverUrl: bangumi, releaseYear: 2021 }));
    expect(merged.created).toBe(false);
    expect(merged.work.id).toBe(first.work.id);
    expect(merged.sourceRef).toMatchObject({ namespace: 'bangumi', externalId: 'phase3-2', workId: first.work.id });
    expect(merged.work.sourceRefs).toHaveLength(2);
    expect(merged.work.coverUrl).toBe(bangumi);
    const alias = store.resolveOrCreateWork(candidate('douban', 'phase3-3', { extractedTitle: 'Echo Isles', extractedCoverUrl: douban }));
    expect(alias.work.id).toBe(first.work.id);
    expect(alias.work.coverUrl).toBe(bangumi);
    const same = store.resolveOrCreateWork(candidate('douban', 'phase3-3', { extractedCoverUrl: douban }));
    expect(same.work.sourceRefs).toHaveLength(3);
    expect(same.work.coverUrl).toBe(bangumi);
    const replacement = 'https://shared.akamai.steamstatic.com/phase3.jpg';
    store.resolveOrCreateWork(candidate('bangumi', 'phase3-2', { extractedCoverUrl: replacement }));
    expect(first.work.coverUrl).toBe(replacement);
  });

  it('does not merge different categories, incompatible years or empty normalized titles', () => {
    const store = createWebStore();
    const original = store.resolveOrCreateWork(candidate('douban', 'phase3-original'));
    for (const [id, extra] of [
      ['category', { extractedCategory: 'game' }], ['year', { releaseYear: 2028 }], ['empty', { extractedTitle: '(English)' }],
    ] as const) {
      const result = store.resolveOrCreateWork(candidate('bangumi', id, extra));
      expect(result.created).toBe(true);
      expect(result.work.id).not.toBe(original.work.id);
    }
  });

  it('returns 410 disabled for authenticated callers and 401 for guests on retired /settings/verify-domain and /settings/rss-sync HTTP endpoints', async () => {
    const app = createWebApp({ defaultUserHandle: 'newbie', allowLiveFetch: false });
    const verifyRes = await app.request('/settings/verify-domain', post({ blogUrl: 'https://my-blog.example.com/' }));
    expect(verifyRes.status).toBe(410);
    expect(await verifyRes.json()).toEqual({ error: 'domain_verification_disabled' });

    const rssRes = await app.request('/settings/rss-sync', post({ rssUrl: 'https://blog.example.com/feed.xml' }));
    expect(rssRes.status).toBe(410);
    expect(await rssRes.json()).toEqual({ error: 'inbound_rss_sync_disabled' });

    const guest = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    expect((await guest.request('/settings/verify-domain', post({ blogUrl: 'https://my-blog.example.com/' }))).status).toBe(401);
    expect((await guest.request('/settings/rss-sync', post({ rssUrl: 'https://blog.example.com/feed.xml' }))).status).toBe(401);
  });

  it('persists configured RSS settings across reloads and includes the user in helper-level scheduled sync', async () => {
    const directory = mkdtempSync('/tmp/opencode/phase3-rss-');
    const persistFilePath = join(directory, 'state.json');
    try {
      const app = createWebApp({ defaultUserHandle: 'newbie', allowLiveFetch: false, persistFilePath });
      for (const profile of Object.values(app.store.state.profilesByHandle)) profile.rssUrl = '';
      const xml = '<rss><channel><item><title>New thoughts</title><link>https://blog.example.com/entry</link><description>Life</description></item></channel></rss>';
      const endpointRes = await app.request('/settings/rss-sync', post({ rssUrl: 'https://blog.example.com/feed.xml' }));
      expect(endpointRes.status).toBe(410);
      app.store.updateProfileSettings('newbie', { rssUrl: 'https://blog.example.com/feed.xml' });
      const reloaded = createWebStore(persistFilePath);
      expect(reloaded.profileFor('newbie').rssUrl).toBe('https://blog.example.com/feed.xml');
      expect(reloaded.studyFor('newbie').feedUrl).toBe('https://blog.example.com/feed.xml');
      const scheduled = vi.spyOn(reloaded, 'fetchPublic').mockImplementation(async () => new Response(xml));
      const logs = await reloaded.syncAllRssFeeds();
      expect(logs).toHaveLength(1);
      expect(logs[0]).toMatchObject({ feedUrl: 'https://blog.example.com/feed.xml', status: 'ok', articlesSynced: 1 });
      const secondLogs = await reloaded.syncAllRssFeeds();
      expect(secondLogs[0]).toMatchObject({ feedUrl: 'https://blog.example.com/feed.xml', status: 'ok', articlesSynced: 0 });
      expect(scheduled).toHaveBeenCalledWith('https://blog.example.com/feed.xml');
      scheduled.mockRestore();
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });

  it('syncs only card posts via helper syncRssFeed from RSS descriptions, encoded content and article pages', async () => {
    const app = createWebApp({ defaultUserHandle: 'newbie', allowLiveFetch: false });
    const card = '<touched-work-card work-id="disco-elysium">Unwanted fallback text</touched-work-card>';
    const item = (slug: string, description: string, content = '') => `<item><title>${slug}</title><link>https://blog.example.com/${slug}</link><description><![CDATA[${description}]]></description>${content}</item>`;
    const xml = `<rss><channel>${item('inline', `<p>Inline thoughts</p>${card}`)}${item('encoded', card, `<content:encoded><![CDATA[<p>Encoded thoughts</p>${card}]]></content:encoded>`)}${item('content', '', `<content><![CDATA[<p>Content thoughts</p>${card}]]></content>`)}${item('page', 'Page summary')}${item('plain', 'Plain summary')}${item('offline', 'Offline summary')}${item('failed', 'Failed summary')}</channel></rss>`;
    const fetcher = vi.spyOn(app.store, 'fetchPublic').mockImplementation(async url => {
      if (url.endsWith('/feed.xml')) return new Response(xml);
      if (url.endsWith('/offline')) throw new Error('Unavailable');
      if (url.endsWith('/failed')) return new Response('Offline', { status: 503 });
      return new Response(url.endsWith('/page') ? `<article>${card}</article>` : '<article>No cards</article>');
    });
    try {
      const log = await app.store.syncRssFeed('newbie', 'https://blog.example.com/feed.xml', 'cards_only');
      expect(log).toMatchObject({ status: 'ok', articlesSynced: 4 });
      expect(app.store.profileFor('newbie').rssSyncMode).toBe('cards_only');
      expect(app.store.profileFor('newbie').rssSyncLogs[0]).toMatchObject({ status: 'ok', articlesSynced: 4 });
      const articles = app.store.studyFor('newbie').articles.filter(article => article.originalUrl?.startsWith('https://blog.example.com/'));
      expect(articles.map(article => article.title).sort()).toEqual(['content', 'encoded', 'inline', 'page']);
      expect(articles.find(article => article.title === 'inline')?.summary).toBe('Inline thoughts');
      expect(articles.find(article => article.title === 'encoded')).toMatchObject({ summary: 'Encoded thoughts', contentMarkdown: `<p>Encoded thoughts</p>${card}` });
      expect(articles.find(article => article.title === 'page')?.summary).toBe('Page summary');
      expect(fetcher).toHaveBeenCalledWith('https://blog.example.com/page');
      expect(fetcher).not.toHaveBeenCalledWith('https://blog.example.com/encoded');
      await app.store.syncRssFeed('newbie');
      expect(app.store.profileFor('newbie').rssSyncLogs[0].articlesSynced).toBe(0);
      expect((await app.store.syncRssFeed('newbie', undefined, 'all')).articlesSynced).toBe(3);
      expect(app.store.profileFor('newbie').rssSyncMode).toBe('all');
    } finally { fetcher.mockRestore(); }
  });

  it('omits card fallback text from published article summaries', () => {
    const store = createWebStore();
    const article = store.publishArticle('newbie', { title: 'Thoughts', contentMarkdown: '<p>My thoughts</p><touched-work-card work-id="disco-elysium">Fallback noise</touched-work-card>', workId: '', allowComments: true });
    expect(article.summary).toBe('My thoughts');
  });

  it('serves cross-origin widgets that execute without a styles ReferenceError', async () => {
    const app = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    const response = await app.request('/widgets.js');
    expect(response.status).toBe(200);
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
    expect(response.headers.get('cross-origin-resource-policy')).toBe('cross-origin');
    expect(response.headers.get('content-type')).toBe('application/javascript; charset=utf-8');
    const script = await response.text();
    const window: { __TOUCHED_WIDGET_STYLES__?: string; TouchedWidgets?: { registerTouchedWidgets: unknown } } = {};
    expect(() => runInNewContext(script, { window })).not.toThrow();
    expect(window.TouchedWidgets?.registerTouchedWidgets).toEqual(expect.any(Function));
    expect(window.__TOUCHED_WIDGET_STYLES__).toEqual(expect.any(String));
    expect(window.__TOUCHED_WIDGET_STYLES__!.length).toBeGreaterThan(0);
  });

  it.each(['', 'not-a-url', 'file:///private/feed.xml'])('rejects invalid RSS addresses without fetching: %s', async feedUrl => {
    const store = createWebStore();
    const fetcher = vi.spyOn(store, 'fetchPublic');
    const log = await store.syncRssFeed('newbie', feedUrl);
    expect(log.status).toBe('error');
    expect(fetcher).not.toHaveBeenCalled();
    fetcher.mockRestore();
  });

  it('syncs every configured RSS feed in order, logs failures and skips blank feeds', async () => {
    const store = createWebStore();
    for (const profile of Object.values(store.state.profilesByHandle)) profile.rssUrl = '';
    store.profileFor('lin').rssUrl = 'https://feeds.example.com/lin.xml';
    store.profileFor('haruka').rssUrl = 'https://feeds.example.com/broken.xml';
    store.profileFor('newbie').rssUrl = 'https://feeds.example.com/newbie.xml';
    const fetcher = vi.fn(async (input: URL | string) => {
      const url = String(input);
      return url.includes('broken') ? new Response('offline', { status: 503 })
        : new Response(`<rss><channel><item><title>Life</title><link>${url}/post</link><description>Daily thoughts</description></item></channel></rss>`);
    });
    vi.stubGlobal('fetch', fetcher);
    try {
      const logs = await store.syncAllRssFeeds();
      expect(logs.map(log => log.feedUrl)).toEqual(['https://feeds.example.com/lin.xml', 'https://feeds.example.com/broken.xml', 'https://feeds.example.com/newbie.xml']);
      expect(logs.map(log => log.status)).toEqual(['ok', 'error', 'ok']);
      expect(logs.map(log => log.articlesSynced)).toEqual([1, 0, 1]);
      expect(store.studyFor('newbie').articles[0]).toMatchObject({ workId: '', visibility: 'private' });
      expect(store.profileFor('haruka').rssSyncLogs[0].status).toBe('error');
      const again = await store.syncAllRssFeeds();
      expect(again.map(log => log.articlesSynced)).toEqual([0, 0, 0]);
    } finally { vi.unstubAllGlobals(); }
  });

  it('renders blog time index, search, page index pagination, and article side TOC with live click interactivity', async () => {
    const app = createWebApp({ allowLiveFetch: false });
    const blogRes = await app.request('/@lin?tab=blog&perPage=1&page=2');
    expect(blogRes.status).toBe(200);
    const blogHtml = await blogRes.text();
    expect(blogHtml).toContain('data-blog-workbench');
    expect(blogHtml).toContain('data-blog-time-rail');
    expect(blogHtml).toContain('data-blog-search');
    expect(blogHtml).toContain('data-blog-pagination');
    expect(blogHtml).toContain('data-blog-page-jump');
    expect(blogHtml).toContain('第 2 / 2 页 · 共 2 篇');

    const blogWin = new Window({ url: 'http://localhost:4200/@lin?tab=blog&perPage=1&page=2' });
    try {
      blogWin.document.write(blogHtml);
      const page1Btn = blogWin.document.querySelector('[data-blog-page="1"]') as unknown as HTMLElement;
      expect(page1Btn).not.toBeNull();
      page1Btn.click();
      expect(blogWin.document.querySelector('[data-blog-page-status]')?.textContent).toContain('第 1 / 2 页 · 共 2 篇');
      expect(blogWin.document.querySelector('[data-blog-page-group]')).toBeNull();
      expect(blogWin.document.querySelector('[data-blog-group-mode="page"]')).toBeNull();

      const searchInp = blogWin.document.querySelector('[data-blog-search]') as unknown as HTMLInputElement;
      searchInp.value = '极乐迪斯科';
      searchInp.dispatchEvent(new blogWin.Event('input', { bubbles: true }));
      expect(blogWin.document.querySelector('[data-blog-page-status]')?.textContent).toBe('1 篇');
      const resetBtn = blogWin.document.querySelector('[data-blog-reset]') as unknown as HTMLElement;
      resetBtn.click();
      expect(blogWin.document.querySelector('[data-blog-page-status]')?.textContent).toContain('第 1 / 2 页 · 共 2 篇');

      const sortAscBtn = blogWin.document.querySelector('[data-blog-sort="asc"]') as unknown as HTMLElement;
      expect(sortAscBtn).not.toBeNull();
      sortAscBtn.click();
      expect(sortAscBtn.classList.contains('is-active')).toBe(true);

      const monthBtn = blogWin.document.querySelector('.tp-blog-time-month[data-blog-time-filter]') as unknown as HTMLElement;
      expect(monthBtn).not.toBeNull();
      const ym = monthBtn.getAttribute('data-blog-time-filter')!;
      monthBtn.click();
      expect(monthBtn.classList.contains('is-active')).toBe(true);
      expect(blogWin.document.querySelector(`[data-blog-month-group="${ym}"]`)?.classList.contains('is-expanded')).toBe(true);
    } finally {
      await blogWin.happyDOM.close();
    }

    const editRes = await app.request('/write?edit=art-disco-1');
    expect(editRes.status).toBe(200);
    const editHtml = await editRes.text();
    expect(editHtml).toContain('data-delete-article-btn="art-disco-1"');
    expect(editHtml).toContain('formaction="/articles/art-disco-1/delete"');

    const articleRes = await app.request('/articles/art-disco-1');
    expect(articleRes.status).toBe(200);
    const articleHtml = await articleRes.text();
    expect(articleHtml).toContain('data-essay-toc');
    expect(articleHtml).toContain('data-toc-anchor="section-1"');
    expect(articleHtml).toContain('data-toc-link="section-1"');
    expect(articleHtml).toContain('data-toc-link="section-2"');
    expect(articleHtml).toContain('data-essay-toc-mobile');

    const artWin = new Window({ url: 'http://localhost:4200/articles/art-disco-1' });
    try {
      artWin.document.write(articleHtml);
      const mobileToc = artWin.document.querySelector('details[data-essay-toc-mobile]') as unknown as HTMLElement;
      mobileToc.setAttribute('open', '');
      const mobileLink2 = mobileToc.querySelector('[data-toc-link="section-2"]') as unknown as HTMLElement;
      expect(mobileLink2).not.toBeNull();
      mobileLink2.click();
      expect(mobileToc.hasAttribute('open')).toBe(false);
      expect(artWin.document.querySelector('.essay-toc-sidebar [data-toc-link="section-2"]')?.classList.contains('is-active')).toBe(true);
    } finally {
      await artWin.happyDOM.close();
    }
  });
});
