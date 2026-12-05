import { Window } from 'happy-dom';
import { describe, expect, it } from 'vitest';
import {
  SHORT_ID_RE,
  createBlogTemplateApp,
  createWebApp,
  type SpacePayload,
} from '../src/index.js';

const jsonInit = (method: string, body: unknown, headers: Record<string, string> = {}) => ({
  method,
  headers: { 'content-type': 'application/json', accept: 'application/json', ...headers },
  body: JSON.stringify(body),
});

const formInit = (fields: Record<string, string | string[]>, headers: Record<string, string> = {}) => {
  const params = new URLSearchParams();
  for (const [key, val] of Object.entries(fields)) {
    if (Array.isArray(val)) val.forEach(item => params.append(key, item));
    else params.set(key, val);
  }
  return {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'text/html', ...headers },
    body: params.toString(),
  };
};

async function withHtmlDoc<T>(html: string, fn: (doc: Document) => T | Promise<T>): Promise<T> {
  const win = new Window();
  try {
    const doc = new win.DOMParser().parseFromString(html, 'text/html') as unknown as Document;
    return await fn(doc);
  } finally {
    await win.happyDOM.close();
  }
}

function createTestWebApp() {
  return createWebApp({
    defaultUserHandle: null,
    allowLiveFetch: false,
    enableDemoAuth: true,
    authFetch: async () =>
      new Response(
        JSON.stringify({ user: { id: 'auth-quiet-reader', name: 'Quiet Reader', email: 'quiet@gmail.com' } }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
  });
}

function extractCookie(res: Response): string {
  const raw = typeof res.headers.getSetCookie === 'function'
    ? res.headers.getSetCookie().join(';')
    : (res.headers.get('set-cookie') ?? '');
  const match = raw.match(/tp_session_user=([^;]+)/);
  expect(match?.[1]).toBeTruthy();
  return `tp_session_user=${match![1]}`;
}

function findRssItemByPath(rssXml: string, pathSegment: string): string {
  const items = rssXml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  const match = items.find(item => item.includes(pathSegment));
  expect(match, `Missing RSS item for ${pathSegment}`).toBeTruthy();
  return match!;
}

describe('Pre-Launch Upgrade #2 — Unified Notes & Essays (Web)', () => {
  it('renders the 3-tab space nav across all 5 locales, honors ?tab=blog and ?tab=notes, and preserves /settings blogUrl', async () => {
    const app = createTestWebApp();
    const linCookie = `tp_session_user=${await app.repo.createSession('lin')}`;

    const expectedByLocale: Array<[string, string]> = [
      ['zh-CN', '随笔'],
      ['zh-TW', '隨筆'],
      ['ja', '投稿'],
      ['ko', '포스트'],
      ['en', 'Posts'],
    ];
    for (const [hl, label] of expectedByLocale) {
      const res = await app.request(`/@lin?hl=${hl}`, { headers: { cookie: linCookie } });
      expect(res.status).toBe(200);
      await withHtmlDoc(await res.text(), doc => {
        const blogTab = doc.querySelector('[data-np-tab-btn="blog"]');
        expect(blogTab?.textContent?.trim()).toBe(label);
        expect(blogTab?.getAttribute('href')).toBe('/@lin?tab=blog');
      });
    }

    for (const tabQuery of ['blog', 'notes']) {
      const res = await app.request(`/@lin?tab=${tabQuery}`, { headers: { cookie: linCookie } });
      expect(res.status).toBe(200);
      await withHtmlDoc(await res.text(), doc => {
        const tabBtn = doc.querySelector('[data-np-tab-btn="blog"]');
        expect(tabBtn?.classList.contains('is-active')).toBe(true);
        const blogPanel = doc.querySelector('[data-np-tab-panel="blog"]');
        expect(blogPanel).not.toBeNull();
        expect(blogPanel?.getAttribute('style') || '').not.toContain('display:none');
        expect(doc.querySelector('[data-np-tab-panel="me"]')?.getAttribute('style') || '').toContain('display:none');
        expect(doc.querySelector('[data-np-tab-panel="library"]')?.getAttribute('style') || '').toContain('display:none');
      });
    }

    const settingsRes = await app.request('/settings', { headers: { cookie: linCookie } });
    expect(settingsRes.status).toBe(200);
    await withHtmlDoc(await settingsRes.text(), doc => {
      const blogUrlInput = doc.querySelector('input[name="blogUrl"]');
      expect(blogUrlInput).not.toBeNull();
      expect(blogUrlInput?.getAttribute('value')).toBe('https://lin-notes.me');
    });
  });

  it('removes inline quick-composer on /@handle?tab=blog, links + 写随笔 to dedicated writing studio, and requires title on create & edit', async () => {
    const app = createTestWebApp();
    const linCookie = `tp_session_user=${await app.repo.createSession('lin')}`;
    const harukaCookie = `tp_session_user=${await app.repo.createSession('haruka')}`;

    for (const writerPath of ['/write', '/@lin/blog/new']) {
      await withHtmlDoc(await (await app.request(writerPath, { headers: { cookie: linCookie } })).text(), doc => {
        const titleInput = doc.querySelector('#blog-title-editor');
        expect(titleInput).not.toBeNull();
        expect(titleInput?.hasAttribute('required')).toBe(true);
        expect(titleInput?.getAttribute('placeholder')).toBe('标题');
      });
    }

    await withHtmlDoc(await (await app.request('/@lin?tab=blog', { headers: { cookie: linCookie } })).text(), doc => {
      expect(doc.querySelector('[data-quick-note-composer]')).toBeNull();
      const writeBtn = doc.querySelector('.tp-blog-stage-head [data-blog-write-btn]');
      expect(writeBtn).not.toBeNull();
      expect(writeBtn?.getAttribute('href')).toBe('/@lin/blog/new');
      expect(writeBtn?.textContent?.trim()).toBe('+ 写随笔');
      const mobWriteBtn = doc.querySelector('.tp-blog-mobile-bar [data-blog-write-btn]');
      expect(mobWriteBtn?.getAttribute('href')).toBe('/@lin/blog/new');
    });

    await withHtmlDoc(await (await app.request('/@haruka?tab=blog', { headers: { cookie: linCookie } })).text(), doc => {
      expect(doc.querySelector('[data-quick-note-composer]')).toBeNull();
      expect(doc.querySelector('[data-blog-write-btn]')).toBeNull();
    });
    await withHtmlDoc(await (await app.request('/@lin?tab=blog')).text(), doc => {
      expect(doc.querySelector('[data-quick-note-composer]')).toBeNull();
      expect(doc.querySelector('[data-blog-write-btn]')).toBeNull();
    });

    const emptyTitleAjax = await app.request(
      '/write/publish',
      jsonInit('POST', { title: '   ', contentMarkdown: 'Body without title', visibility: 'public' }, { cookie: linCookie, 'x-requested-with': 'fetch' }),
    );
    expect(emptyTitleAjax.status).toBe(400);
    expect(await emptyTitleAjax.json()).toMatchObject({ ok: false, error: '请填写随笔标题' });

    const emptyTitleForm = await app.request(
      '/@lin/blog',
      formInit({ title: '', contentMarkdown: 'Body without title' }, { cookie: linCookie }),
    );
    expect(emptyTitleForm.status).toBe(400);
    const emptyTitleFormHtml = await emptyTitleForm.text();
    expect(emptyTitleFormHtml).toContain('请填写随笔标题');
    expect(emptyTitleFormHtml).toContain('Body without title');

    const emptyBodyAjax = await app.request(
      '/write/publish',
      jsonInit('POST', { title: 'Valid Title', contentMarkdown: '   ', visibility: 'public' }, { cookie: linCookie, 'x-requested-with': 'fetch' }),
    );
    expect(emptyBodyAjax.status).toBe(400);
    expect(await emptyBodyAjax.json()).toMatchObject({ ok: false });

    const daysBefore = app.store.profileFor('lin')!.checkinDays.length;
    const today = new Date().toISOString().slice(0, 10);
    const ajaxRes = await app.request(
      '/write/publish',
      jsonInit(
        'POST',
        {
          title: '雨夜爵士与瑞瓦肖',
          contentMarkdown: 'Rainy night **jazz** and Revachol reflections.',
          workIds: ['disco-elysium', 'invisible-cities'],
          visibility: 'public',
        },
        { cookie: linCookie, 'x-requested-with': 'fetch' },
      ),
    );
    expect(ajaxRes.status).toBe(201);
    const ajaxJson = (await ajaxRes.json()) as {
      ok: boolean;
      article: { id: string; title: string; workIds: string[]; contentMarkdown: string };
      streamItemHtml: string;
      sidebarRowHtml: string;
      activeDays: number;
    };
    expect(ajaxJson.ok).toBe(true);
    expect(ajaxJson.article.id).toMatch(SHORT_ID_RE);
    expect(ajaxJson.article.title).toBe('雨夜爵士与瑞瓦肖');
    expect(ajaxJson.article.workIds).toEqual(['disco-elysium', 'invisible-cities']);
    expect(ajaxJson.streamItemHtml).toContain(`data-article-id="${ajaxJson.article.id}"`);
    expect(ajaxJson.sidebarRowHtml).toContain(`data-blog-tree-item="${ajaxJson.article.id}"`);
    expect(app.store.profileFor('lin')!.checkinDays).toContain(today);
    expect(app.store.profileFor('lin')!.checkinDays.length).toBe(daysBefore + 1);
    expect(ajaxJson.activeDays).toBeGreaterThanOrEqual(daysBefore + 1);
    await withHtmlDoc(await (await app.request('/@lin?tab=me', { headers: { cookie: linCookie } })).text(), doc => {
      expect(doc.querySelector('[data-checkin-badge]')?.getAttribute('data-heatmap-active-days')).toBe(String(ajaxJson.activeDays));
    });

    const formRes = await app.request(
      '/@lin/blog',
      formInit(
        {
          title: '雨天表单随笔',
          contentMarkdown: 'Submitted from dedicated writing page with title.',
          workId: 'disco-elysium',
          visibility: 'public',
          returnTo: '/@lin?tab=blog',
        },
        { cookie: linCookie },
      ),
    );
    expect(formRes.status).toBe(303);
    expect(formRes.headers.get('location')).toBe('/@lin?tab=blog');

    const badEditRes = await app.request(
      `/articles/${ajaxJson.article.id}/edit`,
      jsonInit(
        'POST',
        {
          title: '',
          contentMarkdown: 'Cannot blank title on edit.',
          workIds: ['disco-elysium'],
          visibility: 'public',
        },
        { cookie: linCookie, 'x-requested-with': 'fetch' },
      ),
    );
    expect(badEditRes.status).toBe(400);

    const editRes = await app.request(
      `/articles/${ajaxJson.article.id}/edit`,
      jsonInit(
        'POST',
        {
          title: '雨夜爵士与瑞瓦肖（修订）',
          contentMarkdown: 'Updated rainy night **jazz** post.',
          workIds: ['disco-elysium', 'invisible-cities'],
          visibility: 'public',
        },
        { cookie: linCookie, 'x-requested-with': 'fetch' },
      ),
    );
    expect(editRes.status).toBe(201);
    const editJson = (await editRes.json()) as { ok: boolean; article: { id: string; title: string; contentMarkdown: string } };
    expect(editJson.ok).toBe(true);
    expect(editJson.article.id).toBe(ajaxJson.article.id);
    expect(editJson.article.title).toBe('雨夜爵士与瑞瓦肖（修订）');
    expect(editJson.article.contentMarkdown).toBe('Updated rainy night **jazz** post.');

    await withHtmlDoc(await (await app.request(`/write?edit=${ajaxJson.article.id}`, { headers: { cookie: linCookie } })).text(), doc => {
      expect(doc.querySelector('#blog-article-id')?.getAttribute('value')).toBe(ajaxJson.article.id);
      const titleInput = doc.querySelector('#blog-title-editor');
      expect(titleInput?.getAttribute('value')).toBe('雨夜爵士与瑞瓦肖（修订）');
      expect(titleInput?.hasAttribute('required')).toBe(true);
    });
    expect(harukaCookie).toContain('tp_session_user=');
  });

  it('keeps legacy titleless notes already in DB safely readable across stream, profile, discover, work, reader, and RSS', async () => {
    const app = createTestWebApp();
    const linCookie = `tp_session_user=${await app.repo.createSession('lin')}`;
    const harukaCookie = `tp_session_user=${await app.repo.createSession('haruka')}`;

    const pubId = 'legpub23';
    const privId = 'legprv45';
    const mkLegacy = (id: string, visibility: 'public' | 'private', contentMarkdown: string, workIds: string[]) => ({
      id, workId: workIds[0], workIds, workTitle: '极乐迪斯科', userHandle: 'lin', userName: '林深',
      title: '', summary: contentMarkdown, contentMarkdown, publishedAt: '2026-11-29',
      language: 'zh', displayMode: 'full_text' as const, visibility, allowComments: true, comments: [],
    });
    const legacyPub = mkLegacy(pubId, 'public', 'Public quick thought connecting **Disco** and **Calvino**.', ['disco-elysium', 'invisible-cities']);
    const legacyPriv = mkLegacy(privId, 'private', 'Secret private quick thought for owner eyes only.', ['disco-elysium']);
    app.store.studyFor('lin').articles.unshift(legacyPriv, legacyPub);
    app.store.state.works['disco-elysium'].articles.unshift(legacyPriv, legacyPub);
    app.store.state.works['invisible-cities'].articles.unshift(legacyPub);

    const ownerBlogHtml = await (await app.request('/@lin?tab=blog', { headers: { cookie: linCookie } })).text();
    await withHtmlDoc(ownerBlogHtml, doc => {
      const mainText = doc.querySelector('main')?.textContent || '';
      expect(mainText).not.toContain('无标题');
      expect(mainText).not.toContain('Untitled');
      const pubCard = doc.querySelector(`[data-article-id="${pubId}"]`);
      expect(pubCard?.getAttribute('data-note-kind')).toBe('quick');
      expect(pubCard?.querySelector('h3')).toBeNull();
      expect(pubCard?.textContent).toContain('Public quick thought connecting');
      expect(pubCard?.querySelector(`a[href="/articles/${pubId}"]`)).not.toBeNull();
      const badgesText = Array.from(pubCard?.querySelectorAll('.tp-note-work-pill') ?? []).map(el => el.textContent).join(' ');
      expect(badgesText).toContain('极乐迪斯科');
      expect(badgesText).toContain('看不见的城市');

      const privCard = doc.querySelector(`[data-article-id="${privId}"]`);
      expect(privCard).not.toBeNull();
      const privBadge = privCard?.querySelector('[data-note-visibility="private"]');
      expect(privBadge?.getAttribute('aria-label')).toBe('私密');
      expect(privBadge?.querySelector('.sr-only')?.textContent).toBe('私密');
      expect(privBadge?.querySelector('svg')).not.toBeNull();
      // Pure lock icon pill: no visible non-sr-only text inside badge
      const visibleSpans = Array.from(privBadge?.querySelectorAll('span:not(.sr-only)') ?? []);
      expect(visibleSpans).toHaveLength(0);
    });

    for (const headers of [{} as Record<string, string>, { cookie: harukaCookie }]) {
      const visitorBlogHtml = await (await app.request('/@lin?tab=blog', { headers })).text();
      await withHtmlDoc(visitorBlogHtml, doc => {
        expect(doc.querySelector(`[data-article-id="${pubId}"]`)).not.toBeNull();
        expect(doc.querySelector(`[data-article-id="${privId}"]`)).toBeNull();
        expect(doc.body.textContent).not.toContain('Secret private quick thought');
      });
    }

    for (const path of ['/@lin?tab=me', '/', '/works/disco-elysium']) {
      const pageHtml = await (await app.request(path)).text();
      await withHtmlDoc(pageHtml, doc => {
        const mainText = doc.querySelector('main')?.textContent || '';
        expect(mainText, path).not.toContain('无标题');
        expect(mainText, path).not.toContain('Untitled');
        const card = doc.querySelector(`[data-article-id="${pubId}"]`);
        expect(card, `${path} should include ${pubId}`).not.toBeNull();
        expect(card?.getAttribute('data-note-kind')).toBe('quick');
        expect(card?.querySelector('h3')).toBeNull();
        expect(card?.textContent).toContain('Public quick thought connecting');
        expect(doc.querySelector(`[data-article-id="${privId}"]`)).toBeNull();
      });
    }

    const readerHtml = await (await app.request(`/articles/${pubId}`, { headers: { cookie: linCookie } })).text();
    await withHtmlDoc(readerHtml, doc => {
      expect(doc.querySelector('h1')).toBeNull();
      expect(doc.querySelector('[data-essay-toc]')).toBeNull();
      expect(doc.querySelector('[data-essay-toc-mobile]')).toBeNull();
      expect(doc.querySelector('.is-note-reader')).not.toBeNull();
      expect(doc.querySelector('.tp-note-reader-card')).not.toBeNull();
      expect(doc.querySelectorAll('.tp-note-reader-work-cards .essay-work-card [data-work-item]')).toHaveLength(2);
      expect(doc.querySelector('.tp-note-reader-work-cards')?.textContent).toContain('极乐迪斯科');
      expect(doc.querySelector('.tp-note-reader-work-cards')?.textContent).toContain('看不见的城市');
      const comments = doc.querySelector('.tp-note-reader-comments [data-inline-comments="enabled"]');
      expect(comments).not.toBeNull();
      expect(comments?.closest('[data-np-tab-panel="article"]')?.getAttribute('style') || '').not.toContain('display:none');
      expect(doc.querySelector('main')?.textContent).not.toContain('无标题');
      expect(doc.querySelector('main')?.textContent).not.toContain('Untitled');
    });

    const rssRes = await app.request('/@lin/rss.xml');
    expect(rssRes.status).toBe(200);
    expect(rssRes.headers.get('content-type')).toContain('application/rss+xml');
    const rssXml = await rssRes.text();
    const pubItem = findRssItemByPath(rssXml, `/articles/${pubId}`);
    const titleMatch = pubItem.match(/<title>([^<]+)<\/title>/);
    expect(titleMatch?.[1]?.trim()).toBe('Public quick thought connecting Disco and Calvin…');
    expect(rssXml).not.toContain('<title></title>');
    expect(rssXml).not.toContain('Secret private quick thought');
  });

  it('preserves titled long-form essay H1, TOC, and full_text / summary / title_only display modes', async () => {
    const app = createTestWebApp();
    const linCookie = `tp_session_user=${await app.repo.createSession('lin')}`;

    const publish = async (payload: Record<string, unknown>) => {
      const res = await app.request('/write/publish', jsonInit('POST', payload, { cookie: linCookie, 'x-requested-with': 'fetch' }));
      expect(res.status).toBe(201);
      return ((await res.json()) as { article: { id: string } }).article.id;
    };

    const fullId = await publish({
      title: 'Long Form Essay',
      contentMarkdown: '## Section 1\n\nOpening thought.\n\n### Subsection A\n\nDeep detail.',
      workId: 'disco-elysium',
      displayMode: 'full_text',
      visibility: 'public',
    });
    const summaryId = await publish({
      title: 'Summary Mode Essay',
      summary: 'Concise custom summary excerpt',
      contentMarkdown: 'Secret full body hidden under summary mode.',
      originalUrl: 'https://lin-notes.me/summary-mode',
      displayMode: 'summary',
      visibility: 'public',
    });
    const titleOnlyId = await publish({
      title: 'Title Only Essay',
      contentMarkdown: 'Hidden body under title only mode.',
      originalUrl: 'https://lin-notes.me/title-only',
      displayMode: 'title_only',
      visibility: 'public',
    });

    await withHtmlDoc(await (await app.request(`/articles/${fullId}`)).text(), doc => {
      expect(doc.querySelector('h1.serif-heading.essay-title')?.textContent?.trim()).toBe('Long Form Essay');
      const desktopToc = doc.querySelector('[data-essay-toc]');
      const mobileToc = doc.querySelector('[data-essay-toc-mobile]');
      expect(desktopToc?.textContent).toContain('Section 1');
      expect(desktopToc?.textContent).toContain('Subsection A');
      expect(mobileToc?.textContent).toContain('Section 1');
    });

    const summaryHtml = await (await app.request(`/articles/${summaryId}`)).text();
    expect(summaryHtml).toContain('Concise custom summary excerpt');
    expect(summaryHtml).not.toContain('Secret full body hidden under summary mode.');

    const titleOnlyHtml = await (await app.request(`/articles/${titleOnlyId}`)).text();
    expect(titleOnlyHtml).toContain('https://lin-notes.me/title-only');
    expect(titleOnlyHtml).not.toContain('Hidden body under title only mode.');

    await withHtmlDoc(await (await app.request('/@lin?tab=blog')).text(), doc => {
      const summaryCard = doc.querySelector(`[data-article-id="${summaryId}"]`);
      expect(summaryCard?.querySelector('.pn-mob-note')?.textContent).toContain('Concise custom summary excerpt');
      const titleOnlyCard = doc.querySelector(`[data-article-id="${titleOnlyId}"]`);
      expect(titleOnlyCard?.querySelector('.pn-mob-note')).toBeNull();
      expect(titleOnlyCard?.querySelector('h3 a')?.getAttribute('href')).toBe('https://lin-notes.me/title-only');
    });
  });

  it('renders calm zero-essay empty states and supports titleless notes in single-tenant createBlogTemplateApp', async () => {
    const app = createTestWebApp();
    const signupRes = await app.request(
      '/auth/signup',
      formInit({ handle: 'quiet', displayName: 'Quiet Reader', email: 'quiet@gmail.com', password: 'a-long-enough-password' }),
    );
    expect(signupRes.status).toBe(303);
    const quietCookie = extractCookie(signupRes);
    app.store.profileFor('quiet')!.hasHighWeightOAuth = true;

    const markRes = await app.request(
      '/works/disco-elysium/mark',
      jsonInit('POST', { systemList: '5', rating: 5, status: 'Done', note: 'One quiet library footprint', visibility: 'public' }, { cookie: quietCookie }),
    );
    expect(markRes.status).toBe(200);

    await withHtmlDoc(await (await app.request('/@quiet?tab=me')).text(), doc => {
      expect(doc.querySelector('.gh-home-split')?.classList.contains('is-single-col')).toBe(true);
      expect(doc.querySelector('.gh-footprints-col')?.textContent).toContain('One quiet library footprint');
      expect(doc.querySelector('.gh-thoughts-col')).toBeNull();
    });
    await withHtmlDoc(await (await app.request('/@quiet?tab=me', { headers: { cookie: quietCookie } })).text(), doc => {
      expect(doc.querySelector('.gh-home-split')?.classList.contains('is-single-col')).toBe(false);
      expect(doc.querySelector('.gh-footprints-col')?.textContent).toContain('One quiet library footprint');
      expect(doc.querySelector('.tp-quiet-empty-inline')?.textContent).toContain('暂时还没有公开随笔');
    });

    await withHtmlDoc(await (await app.request('/@quiet?tab=blog')).text(), doc => {
      expect(doc.querySelector('[data-quick-note-composer]')).toBeNull();
      expect(doc.querySelector('[data-blog-zero-empty]')?.textContent).toContain('暂时还没有公开随笔');
      expect(doc.querySelector('[data-blog-reset]')).toBeNull();
      expect(doc.querySelector('[data-blog-pagination]')).toBeNull();
    });

    await withHtmlDoc(await (await app.request('/@quiet?tab=blog', { headers: { cookie: quietCookie } })).text(), doc => {
      expect(doc.querySelector('[data-quick-note-composer]')).toBeNull();
      const zeroEmpty = doc.querySelector('[data-blog-zero-empty]');
      expect(zeroEmpty?.hasAttribute('hidden')).toBe(false);
      expect(zeroEmpty?.textContent).toContain('还没有随笔，去写下第一篇吧');
      expect(zeroEmpty?.querySelector('[data-blog-write-btn]')?.getAttribute('href')).toBe('/@quiet/blog/new');
      expect(doc.querySelector('[data-blog-pagination]')?.hasAttribute('hidden')).toBe(true);
    });

    const singleSpace: SpacePayload = {
      user: { handle: 'lin', displayName: '林深', bio: 'Quiet reading space' },
      works: [{ id: 'fav', workTitle: '极乐迪斯科', systemList: '5', category: 'game' }],
      articles: [
        { id: 'note-1', title: '', body: 'Single tenant quick thought without title.', workIds: ['fav'], publishedAt: '2026-11-29', displayMode: 'full_text' },
        { id: 'essay-1', title: 'Long Essay', body: '## Heading One\n\nEssay body text.', publishedAt: '2026-11-28', displayMode: 'full_text' },
      ],
      topics: [],
      footprints: [],
    };
    const templateApp = createBlogTemplateApp({ space: singleSpace });

    for (const tab of ['blog', 'notes']) {
      await withHtmlDoc(await (await templateApp.request(`/?tab=${tab}`)).text(), doc => {
        const activeTab = doc.querySelector('nav.space-tabs a[aria-current="page"]');
        expect(activeTab?.textContent?.trim()).toBe('随笔');
        expect(activeTab?.getAttribute('href')).toBe('/?tab=blog');
        const noteCard = doc.querySelector('[data-article-id="note-1"]');
        expect(noteCard?.querySelector('h2')).toBeNull();
        expect(noteCard?.textContent).toContain('Single tenant quick thought without title.');
        expect(doc.body.textContent).not.toContain('无标题');
        expect(doc.body.textContent).not.toContain('Untitled');
      });
    }

    await withHtmlDoc(await (await templateApp.request('/posts/note-1')).text(), doc => {
      expect(doc.querySelector('h1')).toBeNull();
      expect(doc.querySelector('[data-post-toc]')).toBeNull();
      expect(doc.querySelector('.post-prose')?.textContent).toContain('Single tenant quick thought without title.');
    });

    await withHtmlDoc(await (await templateApp.request('/posts/essay-1')).text(), doc => {
      expect(doc.querySelector('h1.post-title')?.textContent?.trim()).toBe('Long Essay');
      expect(doc.querySelector('[data-post-toc]')?.textContent).toContain('Heading One');
    });

    const templateRss = await (await templateApp.request('/rss.xml')).text();
    const singleItem = findRssItemByPath(templateRss, '/posts/note-1');
    expect(singleItem).toContain('<title>Single tenant quick thought without title.</title>');
    expect(templateRss).not.toContain('<title></title>');
  });
});
