import { describe, expect, it } from 'vitest';
import { createBlogTemplateApp } from '../src/index.js';
import { createWebStore } from '../src/persistence.js';
import { Window } from 'happy-dom';
import { generateWorkCardHtml, parseWorkCardSnippets } from '@touched/widgets';
import { renderArticleMarkdownHtml } from '../src/views/cards.view.js';
import { createWebApp, DEMO_STUDY_LIN, DEMO_WORKS } from '../src/index.js';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { LOCALE_DICTIONARIES, translate } from '../src/locales/index.js';
import { localeContext, localizedCreator } from '../src/i18n.js';

describe('@touched/web — existing frontend coverage 2', () => {
const app = createWebApp();
it('GET /@lin renders personal study, 4+1 category tabs, timeline footprints, and Topic/POV lists', async () => {
    const res = await app.request('/@lin');
    expect(res.status).toBe(200);
    const html = await res.text();
    // Study header & verified blog & snapshot cache
    expect(html).toContain('林深 (Lin)');
    expect(html).toContain('https://lin-notes.me');
    expect(html).toContain('Snapshot Cache · 免查库静态直出');
    expect(html).not.toContain('bundle.json');
    // Media Library / Emby & TierMaker Golden 3-Tier Board
    expect(html).toContain('#09090B');
    expect(html).toContain('tm-board');
    expect(html).toContain('data-tier="5"');
    expect(html).toContain('data-tier="4"');
    expect(html).toContain('data-tier="3"');
    expect(html).toContain('tm-archive-drawer');
    expect(html).toContain('poster-grid');
    expect(html).toContain('poster-card');
    expect(html).toContain('backdrop-hero');
    expect(html).toContain('星际拓荒 (Outer Wilds)');
    expect(html).toContain('星际牛仔 (Cowboy Bebop)');
    // Warm human headings & 4+1 category tabs
    expect(html).toContain('TierMaker 排榜台');
    expect(html).toContain('读·书籍');
    expect(html).toContain('看·影视');
    expect(html).toContain('玩·游戏');
    expect(html).toContain('听·声音');
    // Unified Reviews column on Me tab (from user_work_states)
    expect(html).toContain('近期评价');
    expect(html).toContain('在废墟与宿醉中拼凑灵魂的侦探诗篇');
    expect(html).not.toContain('data-np-tab-panel="footprints"');
    // Topic / POV lists
    expect(html).toContain('主题清单');
    expect(html).toContain('适合雨天的作品');
    expect(html).toContain('叙事诡计与多重视角');
    expect(html).not.toContain('/100');
    expect(html).toContain('title="夯"');
    expect(html).not.toContain('<touched-shelf');
    expect((await app.request('/@lin/bundle.json')).status).toBe(404);
  });
it('GET /works/disco-elysium renders 2-column work header, source links, multi-language filtering, quick-mark form, and inline comments', async () => {
    const res = await app.request('/works/disco-elysium?lang=all');
    expect(res.status).toBe(200);
    const html = await res.text();
    // 2-column work header with cover and rating box
    expect(html).toContain('data-work-cover');
    expect(html).toContain('38 人评价');
    // Cross-source SourceRef links
    expect(html).toContain('data-source-namespace="steam"');
    expect(html).toContain('data-source-namespace="douban"');
    expect(html).toContain('data-source-namespace="bangumi"');
    expect(html).toContain('data-source-namespace="vndb"');
    expect(html).toContain('Steam · 632470');
    expect(html).toContain('豆瓣 · 34861910');
    expect(html).toContain('Bangumi · 292970');
    expect(html).toContain('VNDB · v26931');
    // Topic/POV tags & partContext
    expect(html).toContain('#适合雨天的作品');
    expect(html).toContain('#配乐封神');
    expect(html).toContain('二周目通关');
    // All three languages present when lang=all
    expect(html).toContain('在废墟与宿醉中拼凑灵魂的侦探诗篇');
    expect(html).toContain('雨のマルティネーズで内なる24の人格と対話する');
    expect(html).toContain('A bruised, compassionate novel disguised as an isometric RPG');

    // External blog posts intact; review cards are non-commentable with feather-light heart button
    expect(html).toContain('https://lin-notes.me/posts/revachol-rain-and-memory');
    expect(html).toContain('作者已关闭回应');
    const win = new Window();
    try {
      win.document.body.innerHTML = html;
      const reviewsList = win.document.querySelector('[data-impressions-list]')!;
      expect(reviewsList.querySelector('.comment-list')).toBeNull();
      expect(reviewsList.querySelector('.reply-drawer')).toBeNull();
      expect(reviewsList.textContent).not.toContain('伊苏林迪竹节虫那一幕配合 Sea Power 的小号声');
      expect(reviewsList.querySelector('[data-review-like-btn]')).not.toBeNull();
      expect(reviewsList.querySelector('[data-review-like-count]')).not.toBeNull();
    } finally {
      win.happyDOM.close();
    }

    // Filter by ?lang=zh
    const zhHtml = await (await app.request('/works/disco-elysium?lang=zh')).text();
    expect(zhHtml).toContain('在废墟与宿醉中拼凑灵魂的侦探诗篇');
    expect(zhHtml).not.toContain('A bruised, compassionate novel');

    // Filter by ?lang=en
    const enHtml = await (await app.request('/works/disco-elysium?lang=en')).text();
    expect(enHtml).toContain('A bruised, compassionate novel');
    expect(enHtml).not.toContain('在废墟与宿醉中拼凑灵魂的侦探诗篇');

    // Interactive Quick-Mark form POST /works/disco-elysium/mark appends impression immediately
    const markRes = await app.request('/works/disco-elysium/mark', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'done', rating: 5, partContext: '三周目重温', note: '每一次回到马丁内斯海湾，都能听见海鸥与旧风衣的声音。' }),
    });
    expect(markRes.status).toBe(200);
    const markHtml = await markRes.text();
    expect(markHtml).toContain('每一次回到马丁内斯海湾，都能听见海鸥与旧风衣的声音。');
    expect(markHtml).toContain('三周目重温');
  });
it('GET /studio uses existing library works and outputs a valid <touched-work-card> snippet with copy button', async () => {
    const targetUrl = 'https://book.douban.com/subject/1046265/?utm_source=feed';
    const res = await app.request(`/studio?workId=invisible-cities&status=done&rating=5&statusText=${encodeURIComponent('重读到第 11 座城市')}&note=${encodeURIComponent('五十五座梦境般的城市')}`);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('namespace: douban');
    expect(html).toContain('externalId: 1046265');
    expect(html).toContain('method: library');
    expect(html).not.toContain('name="url"');
    expect(html).toContain('&lt;touched-work-card');
    expect(html).toContain('一键复制 HTML 片段');
    const window = new Window();
    window.document.body.innerHTML = html;
    expect(window.document.querySelector('#studio-card-snippet')?.textContent).toContain('</touched-work-card>\n<script async src="https://touched.page/widgets.js"></script>');
    expect(window.document.querySelector('#studio-widget-script')).toBeNull();
    const form = window.document.querySelector('form[action="/studio"]')!;
    expect(form.querySelectorAll('input[name="statusText"]')).toHaveLength(1);
    expect(form.querySelector('input[name="statusText"]')?.getAttribute('value')).toBe('重读到第 11 座城市');
    expect(form.textContent).toContain('状态（自由填写）');
    expect(form.querySelector('[name="partContext"]')).toBeNull();
    expect(form.querySelector('select[name="status"]')).toBeNull();
    expect(html).toContain('status-text=&quot;重读到第 11 座城市&quot;');
    const liveWindow = new Window();
    liveWindow.document.body.innerHTML = await (await app.request('/studio', { headers: { Host: 'touched.page' } })).text();
    for (const path of ['works/', 'widgets.js']) expect(liveWindow.document.querySelector('#studio-card-snippet')?.textContent).toContain(`https://touched.page/${path}`);
    for (const [locale, title, note] of [['ja', 'ディスコ・エリジウム', '会話と世界観がしっかり作り込まれた探偵RPG。'], ['zh-CN', DEMO_WORKS['disco-elysium'].titlesI18n.zh[0], '一部对话和世界观都很扎实的侦探 RPG。']]) {
      liveWindow.document.body.innerHTML = await (await app.request(`/studio?hl=${locale}${locale === 'zh-CN' ? `&note=${encodeURIComponent('会話と世界観がしっかり作り込まれた探偵RPG。')}` : ''}`)).text();
      expect(parseWorkCardSnippets(liveWindow.document.querySelector('#studio-card-snippet')!.textContent!)[0]).toMatchObject({ workTitle: title, note });
    }

    // Verify JSON preview endpoint returns a parseable <touched-work-card> snippet
    const previewRes = await app.request('/studio/preview', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        url: 'https://store.steampowered.com/app/632470/Disco_Elysium/',
        status: 'done', rating: 5, note: '在废墟与宿醉中拼凑灵魂的侦探诗篇。', statusText: '二周目 · 内陆帝国拉满',
      }),
    });
    expect(previewRes.status).toBe(200);
    const previewData = await previewRes.json();
    expect(previewData.extracted.namespace).toBe('steam');
    expect(previewData.extracted.externalId).toBe('632470');

    const parsedCards = parseWorkCardSnippets(previewData.snippetHtml);
    expect(previewData.snippetHtml).toContain('<script async src="https://touched.page/widgets.js"></script>');
    expect(parsedCards).toHaveLength(1);
    expect(parsedCards[0].workTitle).toBe(DEMO_WORKS['disco-elysium'].titlesI18n.zh[0]);
    expect(parsedCards[0].category).toBe('game');
    expect(parsedCards[0].rating).toBe(5);
    expect(parsedCards[0].status).toBe('done');
    expect(parsedCards[0].statusText).toBe('二周目 · 内陆帝国拉满');
    const emptyPreview = await (await app.request('/studio/preview', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status: 'done' }),
    })).json();
    expect(emptyPreview.cardProps.statusText).toBe('');
    expect(emptyPreview.liveCardHtml).not.toContain('<span class="status-badge">');

    const widgetsRes = await app.request('/widgets.js');
    expect(widgetsRes.status).toBe(200);
    expect(widgetsRes.headers.get('content-type')).toContain('application/javascript');
  });
it('consumes widget loaders with embedded cards but still escapes unsafe prose scripts', () => {
    const snippet = generateWorkCardHtml({ workTitle: '作品' }, { includeScript: true });
    const html = renderArticleMarkdownHtml(`前文\n\n${snippet}\n\n后文`, {});
    const window = new Window();
    window.document.body.innerHTML = html;
    expect(window.document.querySelectorAll('[data-embedded-work-card]')).toHaveLength(1);
    expect(window.document.body.textContent).toContain('前文');
    expect(window.document.body.textContent).toContain('后文');
    expect(window.document.body.textContent).not.toContain('<script');
    expect(window.document.querySelector('script')).toBeNull();
    const unsafeHtml = renderArticleMarkdownHtml(`${snippet}\n\n<script>alert(1)</script>`, {});
    expect(unsafeHtml).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    window.document.body.innerHTML = unsafeHtml;
    expect(window.document.querySelector('script')).toBeNull();
  });
it('supports Ready to Play Pool -> Tier graduation, POV Resonance page (/pov/:tag), and In-App Essay Reader (/articles/:id)', async () => {
    const studyHtml = await (await app.request('/@lin')).text();
    expect(studyHtml).toContain('tm-ready-pool');
    expect(studyHtml).toContain('data-tier-dropzone="ready"');
    expect(studyHtml).toContain('十三机兵防卫圈');
    expect(studyHtml).toContain('魔法使之夜');

    const moveRes = await app.request('/@lin/tier-move', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ workId: '13-sentinels', targetTier: '5' }),
    });
    expect(moveRes.status).toBe(200);

    const povRes = await app.request(`/pov/${encodeURIComponent('适合雨天的作品')}`);
    expect(povRes.status).toBe(200);
    const povHtml = await povRes.text();
    expect(povHtml).toContain('#适合雨天的作品');
    expect(povHtml).toContain('夯');
    expect(povHtml).not.toContain(' PTS');

    const artRes = await app.request('/articles/art-disco-1');
    expect(artRes.status).toBe(200);
    const artHtml = await artRes.text();
    expect(artHtml).toContain('瑞瓦肖的雨声与二十四种内心独白');
    expect(artHtml).toContain('https://lin-notes.me/posts/revachol-rain-and-memory');
  });
it('persists quick actions, daily check-ins, settings, RSS sync and extension downloads', async () => {
    const directory = mkdtempSync('/tmp/opencode/web-upgrade-');
    const persistFilePath = join(directory, 'state.json');
    const liveApp = createWebApp({ persistFilePath });
    const post = (path: string, body: Record<string, unknown> = {}) => liveApp.request(path, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    const readState = () => JSON.parse(readFileSync(persistFilePath, 'utf8'));
    try {
      const quick = await post('/works/disco-elysium/quick-action', { action: 'reconsume' });
      expect(quick.status).toBe(200);
      expect(await quick.text()).toContain('二刷重温 (2次)');
      let state = readState();
      expect(state.study.states.find((st: any) => st.workId === 'disco-elysium').reconsumeCount).toBe(2);
      const checkin = await post('/@lin/checkin');
      expect(checkin.status).toBe(200);
      expect(await checkin.text()).toContain('活跃 97 天');
      expect(readState().checkinDays).toHaveLength(97);
      await post('/@lin/checkin');
      expect(readState().checkinDays).toHaveLength(97);
      const settings = await liveApp.request('/settings');
      expect(settings.status).toBe(200);
      expect(await settings.text()).toContain('账号设置与连接');
      const rejected = await post('/settings/profile', { email: 'lin@private-domain.org', displayName: '不应保存' });
      expect(rejected.status).toBe(400);
      expect(await rejected.text()).toContain('public-provider email');
      expect(readState().study.displayName).not.toBe('不应保存');
      const accepted = await post('/settings/profile', { email: 'lin.shen@gmail.com', displayName: '林深 (Lin)' });
      expect(accepted.status).toBe(200);
      expect(await accepted.text()).toContain('资料已保存');
      expect(readState().userEmail).toBe('linshen@gmail.com');
      const keyResponse = await post('/settings/api-keys', { name: '测试扩展' });
      expect(keyResponse.status).toBe(200);
      expect(await keyResponse.text()).toMatch(/tp_live_[a-f0-9]{32}/);
      expect(readState().apiKeys).toHaveLength(2);
      await post('/settings/api-keys/revoke', { id: readState().apiKeys[1].id });
      expect(readState().apiKeys).toHaveLength(1);
      const rss = await post('/settings/rss-sync', { rssUrl: 'https://lin-notes.me/feed.xml' });
      expect(rss.status).toBe(410);
      expect(await rss.json()).toEqual({ error: 'inbound_rss_sync_disabled' });
      const archive = await liveApp.request('/extension.zip');
      expect(archive.status).toBe(200);
      expect(archive.headers.get('content-type')).toBe('application/zip');
      const bytes = new Uint8Array(await archive.arrayBuffer());
      expect(bytes.length).toBeGreaterThan(2048);
      expect(Array.from(bytes.slice(0, 2))).toEqual([80, 75]);
      const pool = await post('/studio/add-to-pool', { url: 'https://store.steampowered.com/app/1234567/' });
      expect(pool.status).toBe(404);
      expect(readState().works['steam-1234567']).toBeUndefined();
      const restarted = createWebApp({ persistFilePath });
      expect(await (await restarted.request('/settings')).text()).toContain('累计签到 97 天');
      const isolated = createWebApp();
      expect(await (await isolated.request('/settings')).text()).toContain('累计签到 96 天');
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
it('renders complete literary essays with inline work cards and a first-class blog column', async () => {
    // Reader bodies follow the author's display mode; request full-text fixtures here.
    const authorStudy = structuredClone(DEMO_STUDY_LIN), works = structuredClone(DEMO_WORKS);
    for (const article of [...authorStudy.articles, ...Object.values(works).flatMap(work => work.articles)]) article.displayMode = 'full_text';
    const blogApp = createWebApp({ studies: {lin: authorStudy}, works });
    const response = await blogApp.request('/articles/art-disco-1');
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain('essay-reader-shell');
    expect(html).toContain('<h2 class="essay-h2">一、在灰域吞噬记忆之前</h2>');
    expect(html).toContain('<h2 class="essay-h2">二、失败检定才是真正的人性入口</h2>');
    expect(html).toContain('essay-quote');
    expect(html).toContain('伊苏林迪竹节虫出现在芦苇间时');
    expect(html).toContain('data-embedded-work-card');
    expect(html).toContain('二周目 · 内陆帝国拉满');
    expect(html.indexOf('data-embedded-work-card')).toBeGreaterThan(html.indexOf('金·曷城的笔记本'));
    expect(html.indexOf('data-embedded-work-card')).toBeLessThan(html.indexOf('二、失败检定才是真正的人性入口'));
    expect(html).toContain('href="/@lin/rss.xml"');
    const japanese = await (await blogApp.request('/articles/art-disco-ja')).text();
    expect(japanese).toContain('雨の港町で拾い集める言葉');
    const cities = await (await blogApp.request('/articles/art-cities-1')).text();
    expect(cities).toContain('五十五座以女性命名的梦境');
    expect(cities).toContain('在自己的灯下留一处角落');
    expect((await blogApp.request('/articles/art-calvino-1')).status).toBe(200);
    expect((await blogApp.request('/articles/missing-essay')).status).toBe(404);
    const study = await (await blogApp.request('/@lin?tab=blog')).text();
    expect(study).toContain('data-np-tab-btn="blog"');
    expect(study).toContain('data-np-tab-panel="blog" style="margin-bottom:1.5rem;"');
    expect(study).toContain('随笔 (2)');
  });
it('publishes native Markdown essays, previews safely, persists them and exports author RSS', async () => {
    const directory = mkdtempSync('/tmp/opencode/web-blog-');
    const persistFilePath = join(directory, 'state.json');
    const blogApp = createWebApp({ persistFilePath });
    try {
      const writer = await blogApp.request('/write?work=invisible-cities');
      expect(writer.status).toBe(200);
      const writerHtml = await writer.text();
      expect(writerHtml).toContain('id="blog-markdown-editor"');
      expect(writerHtml).toContain('data-insert-work-card');
      expect(writerHtml).toContain('一、初遇时的印象');
      expect(writerHtml).toContain('value="invisible-cities"');
      expect(writerHtml).toContain('>发布</button>');
      const contentMarkdown = '## 雨后的城\n\n一篇来自原生编辑器的随笔。\n\n<touched-work-card work-url="https://book.douban.com/subject/1046265/" work-title="看不见的城市" category="book" rating="5" status="done" note="雨夜的共鸣"></touched-work-card>\n\n> 留一盏灯。\n\n## 与旧友重逢\n\n<script>alert(1)</script>\n\n]]>';
      const preview = await blogApp.request('/write/preview', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contentMarkdown }) });
      expect(preview.status).toBe(200);
      const previewData = await preview.json();
      expect(previewData.html).toContain('data-embedded-work-card');
      expect(previewData.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(previewData.html).not.toContain('<script>');
      const published = await blogApp.request('/write/publish', {
        method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ title: '雨夜与旧友 & 城市', workId: 'invisible-cities', contentMarkdown, allowComments: 'false' }).toString(),
      });
      expect(published.status).toBe(303);
      const location = published.headers.get('location')!;
      expect(location).toMatch(/^\/articles\/[23456789abcdefghjkmnpqrstuvwxyz]{8}$/);
      const articleHtml = await (await blogApp.request(location)).text();
      expect(articleHtml).toContain('雨夜与旧友 &amp; 城市');
      expect(articleHtml).toContain('与旧友重逢');
      expect(articleHtml).toContain('data-embedded-work-card');
      expect(articleHtml).toContain('作者已关闭回应');
      const persisted = JSON.parse(readFileSync(persistFilePath, 'utf8'));
      expect(persisted.study.articles[0]).toMatchObject({ displayMode: 'hosted', contentMarkdown, allowComments: false, originalUrl: '' });
      expect(persisted.works['invisible-cities'].articles[0].id).toBe(persisted.study.articles[0].id);
      expect(persisted.study.articles[0].readingMinutes).toBeGreaterThanOrEqual(1);
      const restarted = createWebApp({ persistFilePath });
      expect(await (await restarted.request(location)).text()).toContain('与旧友重逢');
      const rss = await restarted.request('/@lin/rss.xml');
      expect(rss.status).toBe(200);
      expect(rss.headers.get('content-type')).toContain('application/rss+xml');
      const xml = await rss.text();
      expect(xml).toContain('<rss version="2.0">');
      expect(xml).toContain('林深 (Lin) 的个人空间 — touched.page');
      expect(xml).toContain('雨夜与旧友 &amp; 城市');
      expect(xml).toContain('<touched-work-card');
      expect(xml).toContain(']]]]><![CDATA[>');
      expect((await restarted.request('/rss.xml')).status).toBe(200);
      expect((await restarted.request('/@haruka/rss.xml')).status).toBe(200);
      const invalid = await blogApp.request('/write/publish', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: '', workId: 'invisible-cities', contentMarkdown: '   ' }) });
      expect(invalid.status).toBe(400);
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
it('links inline work cards to every referenced work and reconciles links when edited', async () => {
    const directory = mkdtempSync('/tmp/opencode/web-blog-inline-'), persistFilePath = join(directory, 'state.json');
    const blogApp = createWebApp({ persistFilePath });
    const post = (body: Record<string, unknown>) => blogApp.request('/write/publish', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const readState = () => JSON.parse(readFileSync(persistFilePath, 'utf8'));
    try {
      const citiesCard = '<touched-work-card work-url="https://book.douban.com/subject/1046265/?from=essay#card"></touched-work-card>';
      const discoCard = '<touched-work-card work-id="disco-elysium"></touched-work-card>';
      const published = await post({ title: '城市与对话', workId: '', contentMarkdown: `两部作品的回声。\n\n${citiesCard}\n\n${discoCard}`, allowComments: true });
      expect(published.status).toBe(303);
      const location = published.headers.get('location')!, articleId = location.split('/').pop()!;
      let persisted = readState();
      const article = persisted.study.articles.find((a: any) => a.id === articleId);
      expect(article).toMatchObject({ workId: 'invisible-cities', workTitle: persisted.works['invisible-cities'].primaryTitle });
      for (const workId of ['invisible-cities', 'disco-elysium']) {
        expect(persisted.works[workId].articles.filter((a: any) => a.id === articleId)).toEqual([article]);
        expect(await (await blogApp.request(`/works/${workId}`)).text()).toContain('城市与对话');
      }
      const titleCard = `<touched-work-card work-title="${persisted.works['disco-elysium'].primaryTitle}"></touched-work-card>`;
      const updated = await post({ articleId, title: '只谈对话', workId: '', contentMarkdown: `修订。\n\n${titleCard}\n\n${titleCard}` });
      expect(updated.status).toBe(303); expect(updated.headers.get('location')).toBe(location);
      persisted = readState();
      expect(persisted.study.articles.find((a: any) => a.id === articleId).workId).toBe('disco-elysium');
      expect(persisted.works['invisible-cities'].articles.some((a: any) => a.id === articleId)).toBe(false);
      expect(persisted.works['disco-elysium'].articles.filter((a: any) => a.id === articleId)).toHaveLength(1);
      expect((await post({ articleId, title: '日常', workId: '', contentMarkdown: '不再关联作品。' })).status).toBe(303);
      persisted = readState();
      expect(persisted.study.articles.find((a: any) => a.id === articleId)).toMatchObject({ workId: '', workTitle: '生活随笔' });
      for (const workId of ['invisible-cities', 'disco-elysium']) expect(persisted.works[workId].articles.some((a: any) => a.id === articleId)).toBe(false);
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
it('edits existing blog articles in place, persists changes and deletes them', async () => {
    const directory = mkdtempSync('/tmp/opencode/web-blog-edit-'), persistFilePath = join(directory, 'state.json');
    const blogApp = createWebApp({ persistFilePath });
    const post = (path: string, body: Record<string, unknown>) => blogApp.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    try {
      const contentMarkdown = '## 初稿\n\n记录午后读书的想法。';
      const published = await post('/write/publish', { title: '午后读书手记', workId: 'invisible-cities', contentMarkdown, allowComments: true });
      expect(published.status).toBe(303);
      const location = published.headers.get('location')!, articleId = location.split('/').pop()!;
      const before = JSON.parse(readFileSync(persistFilePath, 'utf8')).study.articles.find((a: any) => a.id === articleId);
      const editor = await blogApp.request(`/write?edit=${articleId}`);
      expect(editor.status).toBe(200);
      const editorHtml = await editor.text();
      expect(editorHtml).toContain('午后读书手记'); expect(editorHtml).toContain(contentMarkdown);
      const updatedMarkdown = '## 夜读修订\n\n补上今晚的新感受。';
      const updated = await post('/write/publish', {
        articleId, title: '夜读手记修订', workId: 'disco-elysium', contentMarkdown: updatedMarkdown, visibility: 'private', allowComments: false,
      });
      expect(updated.status).toBe(303); expect(updated.headers.get('location')).toBe(location);
      const persisted = JSON.parse(readFileSync(persistFilePath, 'utf8'));
      const matches = persisted.study.articles.filter((a: any) => a.id === articleId);
      expect(matches).toHaveLength(1);
      expect(matches[0]).toMatchObject({
        id: articleId, title: '夜读手记修订', contentMarkdown: updatedMarkdown, visibility: 'private',
        allowComments: false, workId: 'disco-elysium', publishedAt: before.publishedAt, comments: before.comments,
      });
      expect(persisted.works['invisible-cities'].articles.some((a: any) => a.id === articleId)).toBe(false);
      expect(persisted.works['disco-elysium'].articles.find((a: any) => a.id === articleId)).toMatchObject(matches[0]);
      const restarted = createWebApp({ persistFilePath });
      expect(await (await restarted.request(location)).text()).toContain('夜读手记修订');
      const deleted = await restarted.request(`${location}/delete`, { method: 'POST' });
      expect(deleted.status).toBe(303); expect(deleted.headers.get('location')).toBe('/@lin?tab=blog');
      expect((await restarted.request(location)).status).toBe(404);
      const afterDelete = JSON.parse(readFileSync(persistFilePath, 'utf8'));
      expect(afterDelete.study.articles.some((a: any) => a.id === articleId)).toBe(false);
      expect(afterDelete.works['disco-elysium'].articles.some((a: any) => a.id === articleId)).toBe(false);
      expect((await createWebApp({ persistFilePath }).request(location)).status).toBe(404);
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
it('isolates multi-user sessions and keeps gated marks and essays private', async () => {
    const multiApp = createWebApp({ defaultUserHandle: null, enableDemoAuth: true });
    const post = (path: string, body: Record<string, unknown>, cookie = '') => multiApp.request(path, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) });
    const switchTo = async (handle: string) => {
      const response = await post('/auth/switch', { handle });
      expect(response.status).toBe(303);
      return response.headers.getSetCookie().find(value => value.startsWith('tp_session_user='))!.split(';')[0];
    };
    expect(await (await multiApp.request('/discover')).text()).toContain('登录 / 注册');
    expect((await post('/works/disco-elysium/mark', { note: '访客不能写入' })).status).toBe(401);
    expect((await post('/works/disco-elysium/mark', { note: '伪造身份' }, 'tp_session_user=lin')).status).toBe(401);
    for (const handle of ['haruka', 'newbie', 'chen', 'claire']) expect((await multiApp.request(`/@${handle}`)).status).toBe(200);
    const newbie = await switchTo('newbie');
    const secret = '只有初来者知道的私人雨夜';
    const mark = await post('/works/disco-elysium/mark', { status: 'doing', note: secret }, newbie);
    expect(mark.status).toBe(303);
    const own = await (await multiApp.request('/@newbie', { headers: { cookie: newbie } })).text();
    expect(own).not.toContain('已累计活跃');
    expect(own).not.toContain('已累计 4/30 个创作与记录活跃日');
    expect(own).not.toContain('<p class="study-card" role="status">');
    expect(own).toContain(secret);
    expect(own).toContain('初来者 (Newbie)');
    const newbieSettings = await (await multiApp.request('/settings', { headers: { cookie: newbie } })).text();
    expect(newbieSettings).toContain('尚未解锁公开发布');
    expect(newbieSettings).toContain('(4/30)');
    expect(await (await multiApp.request('/@newbie')).text()).not.toContain(secret);
    expect(await (await multiApp.request('/@newbie/bundle.json')).text()).not.toContain(secret);
    expect(await (await multiApp.request('/works/disco-elysium')).text()).not.toContain(secret);
    expect(await (await multiApp.request('/discover')).text()).not.toContain(secret);
    expect((await post('/@lin/checkin', {}, newbie)).status).toBe(403);
    const writerHtml = await (await multiApp.request('/@newbie/blog/new', { headers: { cookie: newbie } })).text();
    expect(writerHtml).not.toContain('已累计活跃');
    expect(writerHtml).not.toContain('<p class="study-card" role="status">');
    const article = await post('/write/publish', { title: '初来者的私人长文', workId: 'disco-elysium', contentMarkdown: '## 私人的灯\n\n还不公开的文字。', allowComments: true }, newbie);
    expect(article.status).toBe(303);
    const location = article.headers.get('location')!;
    expect((await multiApp.request(location)).status).toBe(404);
    const ownArticleHtml = await (await multiApp.request(location, { headers: { cookie: newbie } })).text();
    expect(ownArticleHtml).toContain('私人的灯');
    expect(ownArticleHtml).not.toContain('已累计活跃');
    expect(ownArticleHtml).not.toContain('<p class="study-card" role="status">');
    expect(await (await multiApp.request('/@newbie/rss.xml', { headers: { cookie: newbie } })).text()).not.toContain('初来者的私人长文');
    const haruka = await switchTo('haruka');
    const settings = await (await multiApp.request('/settings', { headers: { cookie: haruka } })).text();
    expect(settings).toContain('GitHub 高权重认证');
    expect(settings).toContain('已解锁公开发布');
    await post('/works/disco-elysium/mark', { status: 'done', note: '遥的公开读书手记' }, haruka);
    expect(await (await multiApp.request('/discover')).text()).toContain('遥的公开读书手记');
    const guest = await switchTo('guest');
    expect(await (await multiApp.request('/discover', { headers: { cookie: guest } })).text()).toContain('登录 / 注册');
    expect((await post('/works/disco-elysium/mark', {}, guest)).status).toBe(401);
  });
it('bridges public-email signup to BetterAuth and creates a locked personal study', async () => {
    let requests = 0;
    const authFetch: typeof fetch = async (input, init) => {
      requests++;
      expect(String(input)).toContain('/api/auth/sign-up/email');
      const body = JSON.parse(String(init?.body));
      expect(body.email).toBe('reader@gmail.com');
      expect(body.password).toBe('long-password-123');
      return Response.json({ user: { id: 'verified-auth-reader', name: body.name, email: body.email } }, { headers: { 'set-cookie': 'better-auth.session_token=server-session; Path=/; HttpOnly; SameSite=Lax' } });
    };
    const accountApp = createWebApp({ defaultUserHandle: null, authFetch });
    const post = (email: string) => accountApp.request('/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, handle: 'myreader', displayName: '新读者', password: 'long-password-123' }) });
    const invalid = await post('me@custom.org');
    expect(invalid.status).toBe(400);
    expect(requests).toBe(0);
    const registered = await post('Reader+notes@gmail.com');
    expect(registered.status).toBe(303);
    expect(registered.headers.get('location')).toBe('/@myreader');
    expect(requests).toBe(1);
    const cookie = registered.headers.getSetCookie().find(value => value.startsWith('tp_session_user='))!.split(';')[0];
    const study = await (await accountApp.request('/@myreader', { headers: { cookie } })).text();
    expect(study).toContain('新读者');
    expect(study).not.toContain('已累计活跃');
    expect(study).not.toContain('已累计 0/30 个创作与记录活跃日');
    const settings = await (await accountApp.request('/settings', { headers: { cookie } })).text();
    expect(settings).toContain('尚未解锁公开发布');
    expect(settings).toContain('(0/30)');
    expect(settings).toContain('reader@gmail.com');
    expect(await (await accountApp.request('/articles/art-disco-1')).text()).toContain('library_600x900.jpg');
  });
});
