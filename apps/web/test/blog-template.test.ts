// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { createBlogTemplateApp, fetchPersonalSpace, type SpacePayload } from '../src/index.js';

const space: SpacePayload = {
  user: { handle: 'lin', displayName: '林', bio: '读书与游戏', about: '我的 ABOUT.md', checkIn: '今天也在读书' },
  works: [
    { id: 'favorite', workTitle: '难忘的作品', systemList: '5', statusText: '二周目', tags: ['叙事'] },
    { id: 'ready', workTitle: '下一部作品', systemList: 'ready', tags: ['想读'] },
    { id: 'secret', workTitle: '收件箱作品', systemList: 'archive', tags: ['隐藏标签'] },
  ],
  articles: [
    { id: 'essay', title: '作品感想', body: '读完之后，念念不忘。', workIds: ['favorite', 'secret'], publishedAt: '2026-11-05', displayMode: 'full_text' },
    { id: 'life', title: '雨天散步', body: '没有作品关联的生活随笔。', publishedAt: '2026-11-04', displayMode: 'full_text' },
    { id: 'private', title: '私密文字', body: '不可公开', publishedAt: '2026-11-03', visibility: 'private' },
    { id: 'short', title: '摘要文章', body: '完整正文', summary: '短摘要', publishedAt: '2026-11-02', displayMode: 'summary' },
    { id: 'title', title: '只显示标题', body: '不在列表显示的正文', publishedAt: '2026-11-01', displayMode: 'title_only' },
  ],
  topics: [{ id: 'rain', title: '雨天作品', items: [
    { workId: 'favorite', contextNote: '适合慢慢品味', topicScore: 5 },
    { workId: 'ready', topicScore: 4 },
    { workId: 'secret', contextNote: '收件箱主题备注', topicScore: 1 },
  ] }],
  footprints: [
    { id: 'visit', workId: 'favorite', text: '又看了一遍', createdAt: '2026-11-05' },
    { id: 'hidden', workId: 'secret', text: '收件箱足迹', createdAt: '2026-11-04' },
  ],
};

describe('@touched/touched-frontend', () => {
  it('fetches /api/me/space with a scoped bearer key', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify(space)));
    expect(await fetchPersonalSpace({ apiUrl: 'https://touched.page/', apiKey: 'tp_live_test', fetchImpl })).toEqual(space);
    expect(fetchImpl).toHaveBeenCalledWith('https://touched.page/api/me/space', expect.objectContaining({ headers: { Authorization: 'Bearer tp_live_test' }, redirect: 'error' }));
  });

  it('rejects invalid keys before fetching', async () => {
    const fetchImpl = vi.fn();
    await expect(fetchPersonalSpace({ apiKey: 'invalid', fetchImpl })).rejects.toThrow('scoped');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('hides archive works and their footprints in 我', async () => {
    const html = await (await createBlogTemplateApp({ space }).request('/?tab=me')).text();
    expect(html).toContain('难忘的作品');
    expect(html).toContain('我的 ABOUT.md');
    expect(html).not.toContain('收件箱作品');
    expect(html).not.toContain('收件箱足迹');
  });

  it('renders archive works ONLY in the final collapsed archive group in 库', async () => {
    const html = await (await createBlogTemplateApp({ space }).request('/?tab=library')).text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const archive = doc.querySelector('[data-inbox-group]')!;
    expect(archive.tagName).toBe('DETAILS');
    expect(archive.hasAttribute('open')).toBe(false);
    expect(archive.textContent).toContain('收件箱作品');
    expect(archive.nextElementSibling).toBeNull();
    expect(doc.querySelector('[data-active-lists]')?.textContent).not.toContain('收件箱作品');
    archive.remove();
    expect(doc.body.textContent).not.toContain('收件箱作品');
    expect(doc.body.textContent).not.toContain('隐藏标签');
    expect(doc.body.textContent).not.toContain('收件箱主题备注');
  });

  it('renders work-linked and pure life essays, respecting display modes', async () => {
    const html = await (await createBlogTemplateApp({ space }).request('/?tab=blog')).text();
    expect(html).toContain('作品感想');
    expect(html).toContain('<touched-work-card');
    expect(html).toContain('没有作品关联的生活随笔。');
    expect(html).toContain('短摘要');
    expect(html).not.toContain('完整正文');
    expect(html).not.toContain('不在列表显示的正文');
    expect(html).not.toContain('收件箱作品');
    expect(html).not.toContain('私密文字');
  });

  it('renders theme notes and 1–5 semantic topic scores, not 100-point scores', async () => {
    const html = await (await createBlogTemplateApp({ space }).request('/?tab=library')).text();
    expect(html).toContain('适合慢慢品味');
    expect(html).toContain('data-topic-score="5">夯');
    expect(html).toContain('data-topic-score="4">顶级');
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelector('[data-theme-lists]')?.textContent).not.toContain('100');
    expect(html).not.toContain('★');
  });

  it('serves full public posts and RSS, not private posts', async () => {
    const app = createBlogTemplateApp({ space });
    expect(await (await app.request('/posts/short')).text()).toContain('完整正文');
    expect((await app.request('/posts/private')).status).toBe(404);
    const rss = await app.request('/rss.xml');
    expect(rss.headers.get('content-type')).toContain('application/rss+xml');
    const text = await rss.text();
    expect(text).toContain('雨天散步');
    expect(text).not.toContain('私密文字');
  });

  it('renders safe Markdown and shared touched.page comments on full posts', async () => {
    const commentedSpace = structuredClone(space);
    commentedSpace.articles[0].body = '## 阅读之后\n\n- 一些想法\n\n> 一句摘录\n\n<script>alert(1)</script>';
    commentedSpace.articles[0].comments = [
      { id: 'reply-1', authorHandle: 'haruka', authorName: '遥', content: '@林 **加粗** 与 `代码` <script>alert(2)</script>', createdAt: '2026-11-06' },
      { id: 'reply-2', authorName: '读者', content: '谢谢分享。', createdAt: '2026-11-07' },
    ];
    const app = createBlogTemplateApp({ space: commentedSpace });
    const html = await (await app.request('/posts/essay')).text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const comments = doc.querySelector('.post-comments')!;
    expect(comments.getAttribute('data-inline-comments')).toBe('enabled');
    expect(comments.querySelector('h3')?.textContent).toContain('(2)');
    expect(comments.querySelectorAll('.comment-item')).toHaveLength(2);
    expect(comments.querySelector('.comment-meta a')?.getAttribute('href')).toBe('https://touched.page/@haruka');
    expect(comments.querySelector('.comment-mention')?.textContent).toBe('@林');
    expect(comments.querySelector('.comment-prose strong')?.textContent).toBe('加粗');
    expect(comments.querySelector('.comment-prose code')?.textContent).toBe('代码');
    expect(comments.querySelector('time')?.textContent).toBe('2026-11-06');
    expect(comments.querySelector('script')).toBeNull();
    const form = comments.querySelector('form')!;
    expect(form.getAttribute('method')).toBe('POST');
    expect(form.getAttribute('action')).toBe('https://touched.page/api/comments');
    expect(form.querySelector('input[name="targetType"]')?.getAttribute('value')).toBe('article');
    expect(form.querySelector('input[name="targetId"]')?.getAttribute('value')).toBe('essay');
    expect(form.querySelector('textarea[name="content"]')?.hasAttribute('required')).toBe(true);
    expect(doc.querySelector('article h2:not(:first-child)')?.textContent).toBe('阅读之后');
    expect(doc.querySelector('article li')?.textContent).toBe('一些想法');
    expect(doc.querySelector('article blockquote')?.textContent).toContain('一句摘录');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;script&gt;alert(2)&lt;/script&gt;');
    const stream = await (await app.request('/?tab=blog')).text();
    expect(new DOMParser().parseFromString(stream, 'text/html').querySelector('.post-comments')).toBeNull();
  });

  it('hides the shared reply form when article comments are disabled', async () => {
    const quietSpace = structuredClone(space);
    quietSpace.articles[0].allowComments = false;
    const html = await (await createBlogTemplateApp({ space: quietSpace }).request('/posts/essay')).text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const comments = doc.querySelector('.post-comments')!;
    expect(comments.getAttribute('data-inline-comments')).toBe('disabled');
    expect(comments.textContent).toContain('已关闭回应');
    expect(comments.querySelector('.comment-reply-form')).toBeNull();
  });

  it('does not leak API keys or upstream errors in rendered responses', async () => {
    const apiKey = 'tp_live_secret_test';
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify(space)));
    const app = createBlogTemplateApp({ apiKey, fetchImpl });
    expect(await (await app.request('/')).text()).not.toContain(apiKey);
    fetchImpl.mockRejectedValue(new Error(apiKey));
    const error = await app.request('/');
    expect(error.status).toBe(502);
    expect(await error.text()).not.toContain(apiKey);
  });

  it('supports time index filtering, search, pagination, and post side TOC in single-tenant mode', async () => {
    const app = createBlogTemplateApp({ space });
    const filteredHtml = await (await app.request('/?tab=blog&q=雨天&perPage=1&page=1')).text();
    expect(filteredHtml).toContain('data-blog-time-rail');
    expect(filteredHtml).toContain('data-blog-search');
    expect(filteredHtml).toContain('data-blog-pagination');
    expect(filteredHtml).toContain('雨天散步');
    expect(filteredHtml).not.toContain('作品感想');

    const withHeading = structuredClone(space);
    withHeading.articles[0].body = '## 第一节\n\n正文\n\n### 子章节\n\n细节';
    const postHtml = await (await createBlogTemplateApp({ space: withHeading }).request('/posts/essay')).text();
    expect(postHtml).toContain('data-post-toc');
    expect(postHtml).toContain('data-toc-link="section-1"');
    expect(postHtml).toContain('第一节');
    expect(postHtml).toContain('子章节');
  });

  it('supports SWR caching, stale fallback on transient 5xx, and immediate eviction on 401 revocation', async () => {
    let clock = 1_000_000;
    const apiKey = 'tp_live_swr_cache_secret_key';
    const fetchImpl = vi.fn().mockImplementation(async () => new Response(JSON.stringify(space)));
    const app = createBlogTemplateApp({
      apiUrl: 'https://touched.page',
      apiKey,
      fetchImpl,
      cacheTtlMs: 30_000,
      staleWhileRevalidateMs: 120_000,
      now: () => clock,
    });

    // Cold miss populates cache
    const res1 = await app.request('/');
    expect(res1.status).toBe(200);
    expect(res1.headers.get('x-space-cache')).toBe('MISS');
    expect(res1.headers.get('cache-control')).toContain('s-maxage=30');
    expect(res1.headers.get('cache-control')).toContain('stale-while-revalidate=120');
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    // Fresh hit within TTL does not refetch
    clock += 10_000;
    const res2 = await app.request('/?tab=library');
    expect(res2.status).toBe(200);
    expect(res2.headers.get('x-space-cache')).toBe('HIT');
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    // Stale window serves cached snapshot while refreshing in background
    clock += 30_000;
    const res3 = await app.request('/?tab=blog');
    expect(res3.status).toBe(200);
    expect(res3.headers.get('x-space-cache')).toBe('STALE');
    await Promise.resolve();
    await Promise.resolve();
    expect(fetchImpl).toHaveBeenCalledTimes(2);

    // Expired cache + transient upstream 503 falls back gracefully to last good snapshot
    clock += 200_000;
    fetchImpl.mockResolvedValueOnce(new Response('Upstream down', { status: 503 }));
    const res4 = await app.request('/');
    expect(res4.status).toBe(200);
    expect(res4.headers.get('x-space-cache')).toBe('STALE_FALLBACK');
    expect(await res4.text()).not.toContain(apiKey);

    // Revoked key (401) evicts cache immediately and returns 502 without leaking key
    fetchImpl.mockResolvedValueOnce(new Response('Unauthorized', { status: 401 }));
    const res5 = await app.request('/');
    expect(res5.status).toBe(502);
    expect(res5.headers.get('cache-control')).toBe('private, no-store');
    const errHtml = await res5.text();
    expect(errHtml).toContain('失效或被撤销');
    expect(errHtml).not.toContain(apiKey);
  });

  it('renders graceful status pages for missing key (503) and forbidden key (502) and keeps dates/icons clean', async () => {
    const prevKey = process.env.TOUCHED_API_KEY;
    delete process.env.TOUCHED_API_KEY;
    try {
      const missingRes = await createBlogTemplateApp({ apiKey: '' }).request('/');
      expect(missingRes.status).toBe(503);
      expect(missingRes.headers.get('cache-control')).toBe('private, no-store');
      expect(await missingRes.text()).toContain('TOUCHED_API_KEY');
    } finally {
      if (prevKey !== undefined) process.env.TOUCHED_API_KEY = prevKey;
    }

    const forbiddenKey = 'tp_live_forbidden_scope_key';
    const forbiddenApp = createBlogTemplateApp({
      apiKey: forbiddenKey,
      fetchImpl: vi.fn().mockResolvedValue(new Response('Forbidden', { status: 403 })),
    });
    const forbiddenRes = await forbiddenApp.request('/');
    expect(forbiddenRes.status).toBe(502);
    const forbiddenHtml = await forbiddenRes.text();
    expect(forbiddenHtml).toContain('read:self');
    expect(forbiddenHtml).not.toContain(forbiddenKey);

    const isoSpace: SpacePayload = {
      ...space,
      works: [
        {
          id: 'favorite',
          workTitle: '极乐迪斯科 (Disco Elysium)',
          systemList: '5',
          category: 'game',
          statusText: 'done',
          note: '雨夜重玩依然动人',
          updatedAt: '2026-11-05T14:27:28.530Z',
        },
      ],
      articles: [
        {
          id: 'iso-art',
          title: '嵌入式作品卡片测试',
          body: '前言\n\n<touched-work-card work-title="极乐迪斯科" category="game" rating="5" note="内嵌短评"></touched-work-card>\n\n<script>alert("xss")</script>',
          publishedAt: '2026-11-05T14:27:28.530Z',
          displayMode: 'full_text',
          comments: [
            { id: 'c1', authorName: '遥', content: '同感', createdAt: '2026-11-06T09:12:00.000Z' },
          ],
        },
      ],
      footprints: [
        { id: 'fp1', workId: 'favorite', text: '重回海岸', statusAtLog: 'doing', createdAt: '2026-11-05T14:27:28.530Z' },
      ],
    };
    const app = createBlogTemplateApp({ space: isoSpace });
    const [meHtml, libHtml, postHtml] = await Promise.all([
      app.request('/?tab=me').then(r => r.text()),
      app.request('/?tab=library').then(r => r.text()),
      app.request('/posts/iso-art').then(r => r.text()),
    ]);
    for (const html of [meHtml, libHtml, postHtml]) {
      expect(html).not.toMatch(/2026-11-0[56]T\d{2}:\d{2}/);
      expect(html).not.toMatch(/\p{Extended_Pictographic}/u);
    }
    expect(libHtml).not.toContain('>done<');
    expect(postHtml).toContain('data-embedded-work-card');
    expect(postHtml).toContain('内嵌短评');
    expect(postHtml).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
  });
});
