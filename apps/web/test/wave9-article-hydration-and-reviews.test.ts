import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { generateWorkCardHtml } from '@touched/widgets';
import { createWebApp, GLOBAL_STUDY_CSS, type DemoArticle, type DemoWork } from '../src/index.js';
import { renderInSiteWorkCardMarkup } from '../src/i18n.js';
import { renderArticleMarkdownHtml } from '../src/utils/article-markdown.js';
import { renderArticleReaderPage } from '../src/views/article-reader.js';
import { renderSteamReviewCard } from '../src/views/discover-feed.js';
import { renderFootprintCard, renderHomeTimelineItem } from '../src/views/cards.view.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave9-web-');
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

describe('Wave 9 (Web) — Live Inline <touched-work-card> Hydration, Unrated Review Exclusion & Feed Card Geometry', () => {
  it('widgets & renderInSiteWorkCardMarkup emit hide-unrated-badge and omit rating/tier badges when unrated', () => {
    const snippet = generateWorkCardHtml({
      workTitle: '测试作品',
      workUrl: 'https://touched.page/works/test1234',
      rating: undefined,
      systemList: undefined,
      hideUnratedBadge: true,
    });
    expect(snippet).not.toMatch(/\brating="/);
    expect(snippet).toContain('hide-unrated-badge="true"');
    expect(snippet).not.toContain('夯');
    expect(snippet).not.toContain('未评价');
    expect(snippet).not.toContain('收藏');

    const markup = renderInSiteWorkCardMarkup({
      workTitle: '测试作品',
      workUrl: 'https://touched.page/works/test1234',
      rating: undefined,
      systemList: undefined,
      hideUnratedBadge: true,
    });
    expect(markup).not.toContain('data-rating=');
    expect(markup).not.toContain('class="rating-score"');
    expect(markup).not.toContain('class="system-list"');
    expect(markup).not.toContain('夯');
    expect(markup).not.toContain('未评价');
  });

  it('hydrates inline <touched-work-card> dynamically from live author state and strips private/archive/unrated leakage', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const workId = 'disco-elysium';
      const lin = app.store.studyFor('lin');
      const st = lin.states.find(s => s.workId === workId)!;
      const pubRes = await app.repo.saveOrPublishArticle('lin', {
        title: '动态卡片测试随笔',
        workId: '',
        contentMarkdown: `前文段落。\n\n<touched-work-card work-id="${workId}" rating="5" status="done" note="STALE_FROZEN_NOTE"></touched-work-card>\n\n后文段落。`,
        originalUrl: '',
        visibility: 'public',
        allowComments: true,
      });
      expect(pubRes.kind).toBe('ok');
      if (pubRes.kind !== 'ok') throw new Error('Expected ok');
      const artId = pubRes.article.id;

      // 1. Live state updated to ready (unrated) -> zero stale rating/note/raw-card leak
      st.systemList = 'ready';
      st.rating = undefined;
      st.statusText = '重玩准备中';
      st.partContext = '重玩准备中';
      st.summaryNote = '';
      app.store.save();

      const readyHtml = await (await app.request(`/articles/${artId}`)).text();
      const { doc: readyDoc, close: closeReady } = parseDoc(readyHtml);
      try {
        const card = readyDoc.querySelector('[data-embedded-work-card]')!;
        expect(card).not.toBeNull();
        expect(card.hasAttribute('data-work-card-raw')).toBe(false);
        expect(card.innerHTML).not.toContain('data-rating=');
        expect(card.querySelector('.rating-score')).toBeNull();
        expect(card.querySelector('.system-list')).toBeNull();
        expect(card.textContent).not.toContain('STALE_FROZEN_NOTE');
        expect(card.textContent).not.toContain('夯');
        expect(card.textContent).toContain('重玩准备中');
      } finally {
        await closeReady();
      }

      // 2. Live state updated to rating=3 -> renders 人上人 & updated status/note
      st.systemList = '3';
      st.rating = 3;
      st.statusText = '二周目第五天';
      st.partContext = '二周目第五天';
      st.summaryNote = '实时更新的评价金句。';
      app.store.save();

      const ratedHtml = await (await app.request(`/articles/${artId}`)).text();
      const { doc: ratedDoc, close: closeRated } = parseDoc(ratedHtml);
      try {
        const card = ratedDoc.querySelector('[data-embedded-work-card]');
        expect(card).not.toBeNull();
        expect(card?.hasAttribute('data-work-card-raw')).toBe(false);
        expect(card?.querySelector('.rating-score')?.textContent?.trim()).toBe('人上人');
        expect(card?.querySelector('.rating-score')?.getAttribute('data-tier')).toBe('3');
        expect(card?.querySelector('.status-badge')?.textContent?.trim()).toBe('二周目第五天');
        expect(card?.querySelector('.work-note')?.textContent?.trim()).toBe('实时更新的评价金句。');
        expect(ratedHtml).not.toContain('STALE_FROZEN_NOTE');
      } finally {
        await closeRated();
      }

      // 3. Private or Archive state viewed by non-owner visitor (or guest) -> stripped cleanly, public work info kept
      const harukaCookie = `tp_session_user=${await app.repo.createSession('haruka')}`;
      for (const mode of ['private', 'archive'] as const) {
        if (mode === 'private') {
          st.visibility = 'private';
          st.systemList = '3';
          st.rating = 3;
        } else {
          st.visibility = 'public';
          st.systemList = 'archive';
          st.rating = undefined;
        }
        st.statusText = 'SECRET_AUTHOR_STATUS';
        st.partContext = 'SECRET_AUTHOR_STATUS';
        st.summaryNote = 'SECRET_AUTHOR_PERSONAL_NOTE';
        st.customTitle = 'SECRET_CUSTOM_TITLE';
        app.store.save();

        const visitorHtml = await (await app.request(`/articles/${artId}`, { headers: { cookie: harukaCookie } })).text();
        expect(visitorHtml).not.toContain('SECRET_AUTHOR_STATUS');
        expect(visitorHtml).not.toContain('SECRET_AUTHOR_PERSONAL_NOTE');
        expect(visitorHtml).not.toContain('SECRET_CUSTOM_TITLE');
        expect(visitorHtml).not.toContain('STALE_FROZEN_NOTE');
        expect(visitorHtml).not.toContain('data-work-card-raw');
        expect(visitorHtml).not.toContain('data-rating=');
        expect(visitorHtml).not.toContain('class="rating-score"');
        expect(visitorHtml).toContain('极乐迪斯科');
        expect(visitorHtml).toContain(`/works/${workId}`);
      }
    } finally {
      cleanup();
    }
  });

  it('resolves inline <touched-work-card> by work-url /works/:id, discuss-url, and source URL without stale leakage', () => {
    const work: DemoWork = {
      id: 'k7m4p9x2',
      primaryTitle: '测试作品',
      titlesI18n: { en: ['Test Work'] },
      category: 'game',
      subtype: 'rpg',
      releaseYear: 2024,
      creatorText: 'Dev',
      ratingAverage: '4.0',
      ratingCount: 1,
      sourceRefs: [
        {
          id: 'sr-1',
          workId: 'k7m4p9x2',
          namespace: 'steam',
          label: 'Steam',
          externalId: '99999',
          canonicalUrl: 'https://store.steampowered.com/app/99999',
          extractedTitle: 'Test Work',
        },
      ],
      topicTags: [],
      impressions: [],
      articles: [],
    };
    const article: DemoArticle = {
      id: 'art-inline-match',
      workId: '',
      workIds: [],
      workTitle: '生活随笔',
      userHandle: 'lin',
      userName: '林深',
      title: '多卡匹配测试',
      summary: '摘要',
      contentMarkdown: [
        '<touched-work-card work-url="https://touched.page/works/k7m4p9x2" rating="5" note="STALE_1"></touched-work-card>',
        '<touched-work-card discuss-url="/works/k7m4p9x2" rating="5" note="STALE_2"></touched-work-card>',
        '<touched-work-card work-url="https://store.steampowered.com/app/99999/" rating="5" note="STALE_3"></touched-work-card>',
      ].join('\n\n'),
      displayMode: 'full_text',
      language: 'zh',
      linkSource: 'work_card_embed',
      visibility: 'public',
      allowComments: true,
      publishedAt: '2026-12-01',
      comments: [],
    };

    const html = renderArticleReaderPage({
      display: { locale: 'zh-CN', viewer: null, avatars: {}, tierLabels: { '3': '自定义B' } },
      article,
      work: null,
      author: { handle: 'lin', displayName: '林深' },
      authorWorkStates: {
        k7m4p9x2: { rating: 3, systemList: '3', statusText: '实时进度', summaryNote: '实时评语' },
      },
      worksMap: { k7m4p9x2: work },
      siteOrigin: 'https://touched.page',
      activeTab: 'article',
    });
    expect(html).not.toContain('STALE_1');
    expect(html).not.toContain('STALE_2');
    expect(html).not.toContain('STALE_3');
    expect(html).not.toContain('data-rating="5"');
    expect(html.match(/data-rating="3"/g)).toHaveLength(3);
    expect(html.match(/自定义B/g)?.length).toBeGreaterThanOrEqual(3);

    // Standalone markdown without authorWorkStates (writer preview mode) preserves data-work-card-raw
    const previewHtml = renderArticleMarkdownHtml(
      '<touched-work-card work-id="k7m4p9x2" rating="5" note="预览文本"></touched-work-card>',
      { k7m4p9x2: work },
    );
    expect(previewHtml).toContain('data-work-card-raw=');
    expect(previewHtml).toContain('预览文本');
  });

  it('excludes unrated (ready) works with summaryNote from ALL public review feeds while preserving Library & Work Editor', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const lin = app.store.studyFor('lin');
      const haruka = app.store.studyFor('haruka');
      haruka.followingHandles = ['lin'];
      await app.repo.setPersonalizationEnabled('lin', false);
      await app.repo.setPersonalizationEnabled('haruka', false);

      const targetWorkId = 'celeste';
      const draftNote = 'UNRATED_DRAFT_NOTE_ONLY_IN_LIBRARY';
      const markRes = await app.request(`/works/${targetWorkId}/mark`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
        body: JSON.stringify({
          systemList: 'ready',
          status: '第七章卡关',
          note: draftNote,
          visibility: 'public',
        }),
      });
      expect(markRes.status).toBe(200);
      const markJson = (await markRes.json()) as { footprint: unknown; state: { summaryNote: string; systemList: string } };
      expect(markJson.footprint).toBeNull();
      expect(markJson.state.systemList).toBe('ready');
      expect(markJson.state.summaryNote).toBe(draftNote);

      const harukaCookie = `tp_session_user=${await app.repo.createSession('haruka')}`;
      // 1. Excluded from Home / SSR (recommended & following), /api/discover/feed, /works/:id, /@lin Me tab, /@lin/rss.xml, /@lin/touched.json
      const checks = [
        await (await app.request('/?tab=latest')).text(),
        await (await app.request('/?tab=following', { headers: { cookie: harukaCookie } })).text(),
        await (await app.request('/api/discover/feed?tab=recommended&kind=reviews')).text(),
        await (await app.request('/api/discover/feed?tab=following&kind=reviews', { headers: { cookie: harukaCookie } })).text(),
        await (await app.request(`/works/${targetWorkId}`)).text(),
        await (await app.request('/@lin/rss.xml?scope=reviews')).text(),
        await (await app.request('/@lin/rss.xml?scope=all')).text(),
        await (await app.request('/@lin/touched.json')).text(),
      ];
      for (const body of checks) {
        expect(body).not.toContain(draftNote);
      }
      const meHtmlBefore = await (await app.request('/@lin?tab=me')).text();
      const { doc: meDocBefore, close: closeMeBefore } = parseDoc(meHtmlBefore);
      try {
        expect(meDocBefore.querySelector('[data-np-tab-panel="me"]')?.innerHTML).not.toContain(draftNote);
      } finally {
        await closeMeBefore();
      }
      expect(lin.states.find(s => s.workId === targetWorkId)?.summaryNote).toBe(draftNote);

      // 2. Preserved intact in Owner Library & Work Editor
      const libHtml = await (await app.request(`/@lin?tab=library&work=${targetWorkId}`)).text();
      expect(libHtml).toContain(draftNote);
      const editHtml = await (await app.request(`/@lin/works/${targetWorkId}/edit`)).text();
      expect(editHtml).toContain(draftNote);

      // 3. Assign rating=4 -> immediately appears in ALL public review feeds
      const rateRes = await app.request(`/works/${targetWorkId}/mark`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
        body: JSON.stringify({
          rating: 4,
          status: '主线通关',
          note: draftNote,
          visibility: 'public',
        }),
      });
      expect(rateRes.status).toBe(200);

      const afterChecks = [
        await (await app.request('/?tab=latest')).text(),
        await (await app.request('/?tab=following', { headers: { cookie: harukaCookie } })).text(),
        await (await app.request('/api/discover/feed?tab=recommended&kind=reviews')).text(),
        await (await app.request('/api/discover/feed?tab=following&kind=reviews', { headers: { cookie: harukaCookie } })).text(),
        await (await app.request(`/works/${targetWorkId}`)).text(),
        await (await app.request('/@lin/rss.xml?scope=reviews')).text(),
        await (await app.request('/@lin/rss.xml?scope=all')).text(),
        await (await app.request('/@lin/touched.json')).text(),
      ];
      for (const body of afterChecks) {
        expect(body).toContain(draftNote);
      }
      const meHtmlAfter = await (await app.request('/@lin?tab=me')).text();
      const { doc: meDocAfter, close: closeMeAfter } = parseDoc(meHtmlAfter);
      try {
        expect(meDocAfter.querySelector('[data-np-tab-panel="me"]')?.innerHTML).toContain(draftNote);
      } finally {
        await closeMeAfter();
      }
    } finally {
      cleanup();
    }
  });

  it('never renders [未评价] badge on review cards and aligns Home / review card spacing with Post card', () => {
    const sampleWork: DemoWork = {
      id: 'w1',
      primaryTitle: '示例作品',
      titlesI18n: {},
      category: 'game',
      subtype: 'rpg',
      releaseYear: 2025,
      creatorText: 'Dev',
      ratingAverage: '4.0',
      ratingCount: 1,
      sourceRefs: [],
      topicTags: [],
      impressions: [],
      articles: [],
    };
    const fp = {
      id: 'fp-1',
      workId: 'w1',
      workTitle: '示例作品',
      category: 'game' as const,
      userHandle: 'lin',
      userName: '林深',
      sourceRef: { id: 'sr-1', workId: 'w1', namespace: 'web' as const, label: 'Web', externalId: 'w1', canonicalUrl: 'https://touched.page/works/w1', extractedTitle: '示例作品' },
      statusAtLog: 'done',
      ratingAtLog: undefined,
      content: '一条边界兜底测试文本',
      partProgressText: '',
      language: 'zh' as const,
      visibility: 'public' as const,
      allowComments: true,
      createdAt: '2026-12-01',
      comments: [],
    };
    for (const html of [
      renderSteamReviewCard(fp, { w1: sampleWork }, { viewerHandle: null, returnTo: '/' }),
      renderFootprintCard(fp, { w1: sampleWork }),
      renderHomeTimelineItem(fp, { w1: sampleWork }),
    ]) {
      expect(html).not.toContain('未评价');
      expect(html).not.toContain('Unrated');
    }

    // CSS geometry alignment rules on .tp-steam-review-card
    expect(GLOBAL_STUDY_CSS).toContain('.tp-steam-review-card .tp-review-card-content');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-steam-review-card .feed-media-copy > :first-child');
    expect(GLOBAL_STUDY_CSS).toContain('margin-top: 0.15rem;\n    font-size: 0.74rem;\n    line-height: 1.25;');
    expect(GLOBAL_STUDY_CSS).toContain('line-height: 1.32;');
    expect(GLOBAL_STUDY_CSS).toMatch(/\.tp-card-expand-wrap > \.tp-review-card-footer\s*\{\s*margin-top:\s*0\.5rem;/);
  });
});
