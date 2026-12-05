import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import {
  createBlogTemplateApp,
  createWebApp,
  type NotificationItem,
  type SpacePayload,
} from '../src/index.js';
import {
  cleanPersonName,
  localizedPersonName,
  shouldShowProfileHandle,
  withDisplayContext,
} from '../src/i18n.js';
import { ProfileSection } from '../src/single-tenant/components/ProfileSection.js';
import { renderExternalNodesCardBuilders } from '../src/client/external-nodes-cards.js';
import { renderNotificationsClientScript } from '../src/client/notifications.js';
import { renderNotificationRowHtml } from '../src/views/notifications.view.js';
import { renderBatchRatingsCard, renderCardMuteMenuHtml } from '../src/views/discover-infinite-cards.js';
import { renderCommentAuthorInfo } from '../src/views/comment-author.js';
import { renderFollowingPeopleDialog, renderFollowingPeopleRailCard } from '../src/views/discover-feed.js';
import { renderWriterPage } from '../src/views/writer.view.js';

async function withDom(html: string, url: string, fn: (doc: Window['document'], win: Window) => void | Promise<void>) {
  const win = new Window({ url });
  win.document.write(html);
  try {
    await fn(win.document, win);
  } finally {
    await win.happyDOM.close();
  }
}

describe('Wave 38 Outcome 2 — Profile-Only @handle Display (De-Noise Non-Profile Surfaces)', () => {
  it('1. i18n helpers normalize empty/stray-@ names and deduplicate case-insensitive handle matches', () => {
    withDisplayContext({ locale: 'zh-CN', viewer: null, avatars: {} }, () => {
      expect(localizedPersonName('', 'alice')).toBe('alice');
      expect(localizedPersonName('   ', '@alice')).toBe('alice');
      expect(localizedPersonName('林深', 'lin')).toBe('林深');
      expect(cleanPersonName('@alice')).toBe('alice');
      expect(cleanPersonName('@@alice (Alice)')).toBe('alice');
      expect(cleanPersonName('林深 (Lin)')).toBe('林深');
      expect(shouldShowProfileHandle('林深', 'lin')).toBe(true);
      expect(shouldShowProfileHandle('遥 (Haruka)', 'haruka')).toBe(true);
      expect(shouldShowProfileHandle('Alice', 'alice')).toBe(false);
      expect(shouldShowProfileHandle('alice', 'alice')).toBe(false);
      expect(shouldShowProfileHandle('', 'alice')).toBe(false);
      expect(shouldShowProfileHandle('   ', '@alice')).toBe(false);
      expect(shouldShowProfileHandle('@alice', 'alice')).toBe(false);
      expect(shouldShowProfileHandle('Alice', '')).toBe(false);
    });
    withDisplayContext({ locale: 'en', viewer: null, avatars: {} }, () => {
      expect(localizedPersonName('林深 (Lin)', 'lin')).toBe('Lin');
      expect(shouldShowProfileHandle('林深 (Lin)', 'lin')).toBe(false);
      expect(shouldShowProfileHandle('遥 (Haruka)', 'haruka')).toBe(false);
    });
  });

  it('2. /@handle profile header & follow modal show @handle for distinct names and hide duplicate/empty handles', async () => {
    const app = createWebApp({ defaultUserHandle: 'haruka', allowLiveFetch: false });
    const lin = app.store.studyFor('lin');
    const haruka = app.store.studyFor('haruka');
    app.store.registerStudy({ handle: 'alice', displayName: 'Alice', email: 'alice@outlook.com', authUserId: 'auth-alice' });
    const bob = app.store.registerStudy({ handle: 'bob', displayName: '', email: 'bob@outlook.com', authUserId: 'auth-bob' });
    bob.displayName = '';
    lin.displayName = '林深';
    lin.followingHandles = ['alice', 'bob', 'haruka'];
    haruka.displayName = '遥';
    haruka.followingHandles = ['lin', 'alice'];

    await withDom(await (await app.request('/@lin?hl=zh-CN')).text(), 'https://touched.page/@lin', doc => {
      expect(doc.title).toMatch(/^林深 — touched\.page/);
      expect(doc.title).not.toContain('(@lin)');
      expect(doc.querySelector('.np-profile-name .np-desktop-name')?.textContent).toBe('林深');
      expect(doc.querySelector('.np-profile-name .np-profile-handle')?.textContent).toBe('@lin');
      // Explicit product-contract aria/title on visitor pill & report identifier remain unchanged
      const visitorPill = doc.querySelector('.header-space-tabs [data-np-tab-btn="me"]');
      expect(visitorPill?.getAttribute('aria-label')).toBe('@lin');
      expect(visitorPill?.getAttribute('title')).toBe('@lin');
      expect(doc.querySelector('.np-profile-report-btn')?.getAttribute('data-report-label')).toBe('@lin');
      // Follow dialog omits @handle even when displayName is distinct
      expect(doc.querySelector('[data-follow-row="haruka"] .np-follow-user-name strong')?.textContent).toBe('遥');
      expect(doc.querySelector('[data-follow-row="haruka"] .np-follow-user-handle')).toBeNull();
      expect(doc.querySelector('[data-follow-row="alice"] .np-follow-user-name strong')?.textContent).toBe('Alice');
      expect(doc.querySelector('[data-follow-row="alice"] .np-follow-user-handle')).toBeNull();
      expect(doc.querySelector('[data-follow-row="bob"] .np-follow-user-name strong')?.textContent).toBe('bob');
      expect(doc.querySelector('[data-follow-row="bob"] .np-follow-user-handle')).toBeNull();
    });

    await withDom(await (await app.request('/@alice?hl=zh-CN')).text(), 'https://touched.page/@alice', doc => {
      expect(doc.title).toMatch(/^Alice — touched\.page/);
      expect(doc.title).not.toContain('(@alice)');
      expect(doc.querySelector('.np-profile-name .np-desktop-name')?.textContent).toBe('Alice');
      expect(doc.querySelector('.np-profile-name .np-profile-handle')).toBeNull();
    });

    lin.displayName = 'lin';
    await withDom(await (await app.request('/@lin?hl=zh-CN')).text(), 'https://touched.page/@lin', doc => {
      expect(doc.title).toMatch(/^lin — touched\.page/);
      expect(doc.title).not.toContain('(@lin)');
      expect(doc.querySelector('.np-profile-name .np-desktop-name')?.textContent).toBe('lin');
      expect(doc.querySelector('.np-profile-name .np-profile-handle')).toBeNull();
    });

    await withDom(await (await app.request('/@bob?hl=zh-CN')).text(), 'https://touched.page/@bob', doc => {
      expect(doc.title).toMatch(/^bob — touched\.page/);
      expect(doc.title).not.toContain('(@bob)');
      expect(doc.querySelector('.np-profile-name .np-desktop-name')?.textContent).toBe('bob');
      expect(doc.querySelector('.np-profile-name .np-profile-handle')).toBeNull();
    });
  });

  it('3. Single-tenant ProfileSection shows @handle for distinct names and deduplicates case-insensitive/empty matches', async () => {
    const makeSpace = (handle: string, displayName: string): SpacePayload => ({
      user: { handle, displayName, bio: '简介' }, works: [], articles: [], topics: [], footprints: [],
    });

    await withDom(ProfileSection(makeSpace('lin', '林深')), 'https://touched.page/', doc => {
      expect(doc.querySelector('#profile-title')?.textContent).toBe('林深');
      expect(doc.querySelector('.identity-name-line .handle')?.textContent).toBe('@lin');
    });

    for (const [handle, displayName, expectedName] of [
      ['alice', 'Alice', 'Alice'],
      ['alice', 'alice', 'alice'],
      ['alice', '', 'alice'],
    ] as const) {
      const html = await (await createBlogTemplateApp({ space: makeSpace(handle, displayName) }).request('/')).text();
      await withDom(html, 'https://touched.page/', doc => {
        expect(doc.querySelector('#profile-title')?.textContent).toBe(expectedName);
        expect(doc.querySelector('.identity-name-line .handle')).toBeNull();
      });
    }
  });

  it('4. De-noises Home / SSR, /api/discover/feed, batch_ratings, right rail, /works/:id, /articles/:id, /write, /t/:id, /@handle, and /notifications', async () => {
    const app = createWebApp({ defaultUserHandle: 'haruka', allowLiveFetch: false });
    const lin = app.store.studyFor('lin');
    const haruka = app.store.studyFor('haruka');
    const anonUser = app.store.registerStudy({ handle: 'noname', displayName: '', email: 'noname@outlook.com', authUserId: 'auth-noname' });
    anonUser.displayName = '';
    lin.displayName = '林深';
    haruka.displayName = '遥';
    haruka.followingHandles = ['lin', 'noname'];

    const works = Object.values(app.store.state.works);
    const mainWork = works.find(w => w.sourceRefs.length > 0)!;
    const secondWork = works.find(w => w.id !== mainWork.id && w.sourceRefs.length > 0)!;

    Object.assign(lin.states[0], {
      workId: mainWork.id, workTitle: mainWork.primaryTitle, rating: 5, systemList: '5',
      summaryNote: '很扎实的一部作品。', visibility: 'public', updatedAt: '2026-12-04T10:00:00Z',
    });
    anonUser.states.push(
      {
        id: 'st-noname-1', workId: mainWork.id, workTitle: mainWork.primaryTitle, category: mainWork.category,
        systemList: '5', rating: 5, summaryNote: '无昵称用户的公开评价', status: 'done', statusText: '',
        partContext: '', reconsumeCount: 0, workUrl: '', discussUrl: '', visibility: 'public', updatedAt: '2026-12-04T09:00:00Z',
      },
      {
        id: 'st-noname-2', workId: secondWork.id, workTitle: secondWork.primaryTitle, category: secondWork.category,
        systemList: '4', rating: 4, summaryNote: '', status: 'done', statusText: '',
        partContext: '', reconsumeCount: 0, workUrl: '', discussUrl: '', visibility: 'public', updatedAt: '2026-12-04T09:30:00Z',
      },
    );

    const titledArt = lin.articles[0];
    Object.assign(titledArt, {
      title: '长夜随笔标题', userName: '林深', workId: mainWork.id, workIds: [mainWork.id],
      allowComments: true, visibility: 'public', publishedAt: '2026-12-04T11:00:00Z',
      comments: [
        { id: 'c1', authorHandle: 'lin', authorName: '林深', content: '顶楼观点', createdAt: '2026-12-04 11:05' },
        { id: 'c2', authorHandle: 'noname', authorName: '', content: '空昵称评论', pid: 'c1', rid: 'c1', createdAt: '2026-12-04 11:06' },
        { id: 'c3', authorHandle: 'haruka', authorName: '遥', content: '回复 @lin 非常认同', pid: 'c2', rid: 'c1', createdAt: '2026-12-04 11:07' },
      ],
    });
    const quickNote = {
      ...titledArt, id: 'note-noname-1', title: '', userHandle: 'noname', userName: '',
      contentMarkdown: '一条无标题短随笔', summary: '一条无标题短随笔', comments: [],
    };
    anonUser.articles.push(quickNote);
    lin.topics.push({
      id: 'topic-w38', title: '年度精选', description: '跨媒介清单', visibility: 'public',
      items: [{ workId: mainWork.id, workTitle: mainWork.primaryTitle, category: mainWork.category, globalRating: 5, topicScore: 5, contextNote: '开场推荐' }],
    });
    app.store.state.notificationsByHandle = {
      haruka: [
        {
          id: '11111111-1111-4111-8111-111111111111', eventType: 'comment_reply', read: false, readAt: null,
          createdAt: '2026-12-04T11:10:00Z', actor: { handle: 'lin', displayName: '林深' },
          article: { id: titledArt.id, title: titledArt.title }, excerpt: '回复内容', href: `/articles/${titledArt.id}#comment-c1`,
        },
        {
          id: '22222222-2222-4222-8222-222222222222', eventType: 'user_followed', read: true, readAt: '2026-12-04T11:12:00Z',
          createdAt: '2026-12-04T11:11:00Z', actor: { handle: 'noname', displayName: '' }, href: '/@noname',
        },
      ] as NotificationItem[],
    };

    // Home / SSR + right rail + following dialog
    await withDom(await (await app.request('/?tab=following&hl=zh-CN')).text(), 'https://touched.page/?tab=following', doc => {
      const authorLinks = Array.from(doc.querySelectorAll('.tp-feed-author-link'));
      expect(authorLinks.length).toBeGreaterThan(0);
      for (const link of authorLinks) expect(link.textContent).not.toContain('@');
      const railRows = Array.from(doc.querySelectorAll('.tp-rail-person-row'));
      expect(railRows.length).toBeGreaterThan(0);
      for (const row of railRows) {
        expect(row.querySelector('.tp-rail-person-handle')).toBeNull();
        expect(row.querySelector('.tp-rail-person-name')?.textContent?.trim()).toBeTruthy();
        expect(row.querySelector('.tp-rail-person-name')?.textContent).not.toContain('@');
      }
      expect(doc.querySelector('[data-following-person="noname"] .tp-rail-person-name')?.textContent?.trim()).toBe('noname');
      expect(doc.querySelector('[data-discover-following-dialog] [data-follow-row="lin"] .np-follow-user-name strong')?.textContent).toBe('林深');
      expect(doc.querySelector('[data-discover-following-dialog] [data-follow-row="lin"] .np-follow-user-handle')).toBeNull();
      expect(doc.querySelector('[data-discover-following-dialog] [data-follow-row="noname"] .np-follow-user-name strong')?.textContent).toBe('noname');
      expect(doc.querySelector('[data-discover-following-dialog] [data-follow-row="noname"] .np-follow-user-handle')).toBeNull();
    });

    // /api/discover/feed & batch_ratings
    for (const feedTab of ['recommended', 'following']) {
      const apiRes = await app.request(`/api/discover/feed?tab=${feedTab}&hl=zh-CN`);
      expect(apiRes.status).toBe(200);
      const apiData = await apiRes.json() as { html: string };
      await withDom(apiData.html, 'https://touched.page/', doc => {
        for (const link of Array.from(doc.querySelectorAll('.tp-feed-author-link'))) expect(link.textContent).not.toContain('@');
      });
    }
    const batchHtml = withDisplayContext({ locale: 'zh-CN', avatars: {} }, () =>
      renderBatchRatingsCard(
        {
          kind: 'batch_ratings', id: 'batch-w38', userHandle: 'noname', userName: '',
          dateKey: '2026-12-04', dayKey: '2026-12-04', timestamp: '2026-12-04T10:00:00Z',
          items: [
            { workId: mainWork.id, workTitle: mainWork.primaryTitle, rating: 5, category: mainWork.category },
            { workId: secondWork.id, workTitle: secondWork.primaryTitle, rating: 4, category: secondWork.category },
          ],
        },
        app.store.state.works,
        { viewerHandle: 'haruka' },
      ),
    );
    await withDom(batchHtml, 'https://touched.page/', doc => {
      const batchAuthor = doc.querySelector('.tp-batch-head .tp-feed-author-link');
      expect(batchAuthor?.textContent).not.toContain('@');
      expect(batchAuthor?.textContent?.trim()).toContain('noname');
    });

    // Mute menu fallback, rail/dialog helpers, comment-author fallback
    withDisplayContext({ locale: 'zh-CN', avatars: {} }, () => {
      const muteHtml = renderCardMuteMenuHtml({
        viewerHandle: 'haruka', workId: mainWork.id, workTitle: mainWork.primaryTitle, authorHandle: 'noname', authorName: '',
      });
      expect(muteHtml).toContain('data-mute-label="noname"');
      expect(muteHtml).not.toContain('data-mute-label="@noname"');

      const railHtml = renderFollowingPeopleRailCard({
        people: [{ handle: 'noname', displayName: '' }], followingCount: 1, viewerHandle: 'haruka', works: app.store.state.works, visible: true,
      });
      expect(railHtml).not.toContain('tp-rail-person-handle');
      expect(railHtml).not.toContain('>@noname<');

      const dlgHtml = renderFollowingPeopleDialog({
        people: [{ handle: 'lin', displayName: '林深' }, { handle: 'alice', displayName: 'Alice' }, { handle: 'noname', displayName: '' }],
        followingCount: 3, viewerHandle: 'haruka',
      });
      expect(dlgHtml).toContain('>林深<');
      expect(dlgHtml).not.toContain('np-follow-user-handle');
      expect(dlgHtml).not.toContain('@lin<');
      expect(dlgHtml).not.toContain('@alice<');
      expect(dlgHtml).not.toContain('@noname<');

      const info = renderCommentAuthorInfo({ id: 'c-unit', authorHandle: '@alice', authorName: '', content: 'hi', createdAt: '2026-12-04 12:00' });
      expect(info.cleanAuthor).toBe('alice');
      expect(info.replyTarget).toBe('alice');
      expect(info.authorHtml).toContain('>alice</a>');
      expect(info.authorHtml).not.toContain('@alice<');
    });

    // /works/:id reviews & related posts
    await withDom(await (await app.request(`/works/${mainWork.id}?hl=zh-CN`)).text(), `https://touched.page/works/${mainWork.id}`, doc => {
      const revAuthors = Array.from(doc.querySelectorAll('[data-impressions-list] .tp-feed-author-link'));
      expect(revAuthors.length).toBeGreaterThan(0);
      for (const el of revAuthors) expect(el.textContent).not.toContain('@');
      const postAuthors = Array.from(doc.querySelectorAll('[data-articles-list] .tp-feed-author-link'));
      expect(postAuthors.length).toBeGreaterThan(0);
      for (const el of postAuthors) expect(el.textContent).not.toContain('@');
    });

    // /articles/:id titled header, context card, comments (#N & @mention preserved), and titleless note header
    await withDom(await (await app.request(`/articles/${titledArt.id}?tab=comments&hl=zh-CN`)).text(), `https://touched.page/articles/${titledArt.id}?tab=comments`, doc => {
      expect(doc.querySelector('.essay-byline strong a')?.textContent?.trim()).toBe('林深');
      expect(doc.querySelector('.essay-byline strong a')?.textContent).not.toContain('@lin');
      expect(doc.querySelector('.tp-comments-ctx-name')?.textContent?.trim()).toBe('林深');
      expect(doc.querySelector('.tp-comments-ctx-name .np-profile-handle')).toBeNull();
      expect(doc.querySelector('[data-comment-item="c2"] .comment-author-link')?.textContent?.trim()).toBe('noname');
      expect(doc.querySelector('[data-comment-item="c1"] .tp-comment-floor')?.textContent).toBe('#1');
      expect(doc.querySelector('[data-comment-item="c2"] .tp-comment-floor')?.textContent).toBe('#2');
      expect(doc.querySelector('[data-comment-item="c3"] .tp-comment-floor')?.textContent).toBe('#3');
      expect(doc.querySelector('[data-comment-item="c3"] .tp-comment-reply-to')?.textContent).toBe('回复 #2');
      expect(doc.querySelector('[data-comment-item="c3"] .comment-prose')?.textContent).toContain('@lin');
    });

    await withDom(await (await app.request(`/articles/${quickNote.id}?hl=zh-CN`)).text(), `https://touched.page/articles/${quickNote.id}`, doc => {
      expect(doc.querySelector('.tp-note-reader-handle')).toBeNull();
      expect(doc.querySelector('.tp-note-reader-author-col strong a')?.textContent?.trim()).toBe('noname');
    });

    // Writer byline (/write), /t/:id curator header, /@handle blog feed, and /notifications
    const writerHtml = renderWriterPage({
      display: { locale: 'zh-CN', viewer: { handle: 'noname', displayName: '' }, avatars: {} },
      authorStudy: anonUser, works: app.store.state.works, workId: mainWork.id, siteOrigin: 'https://touched.page',
    });
    await withDom(writerHtml, 'https://touched.page/write', doc => {
      expect(doc.querySelector('.tp-writer-byline strong')?.textContent?.trim()).toBe('noname');
    });

    await withDom(await (await app.request('/t/topic-w38?hl=zh-CN')).text(), 'https://touched.page/t/topic-w38', doc => {
      expect(doc.querySelector('.tp-topic-author-handle')).toBeNull();
      expect(doc.querySelector('.tp-topic-author-name')?.textContent?.trim()).toBe('林深');
    });

    await withDom(await (await app.request('/@lin?tab=blog&hl=zh-CN')).text(), 'https://touched.page/@lin?tab=blog', doc => {
      const blogCard = doc.querySelector(`article[data-article-id="${titledArt.id}"]`)!;
      expect(blogCard).not.toBeNull();
      for (const link of Array.from(blogCard.querySelectorAll('.tp-feed-author-link'))) expect(link.textContent).not.toContain('@');
    });

    await withDom(await (await app.request('/notifications?hl=zh-CN')).text(), 'https://touched.page/notifications', doc => {
      const actors = Array.from(doc.querySelectorAll('.tp-notif-actor')).map(el => el.textContent?.trim());
      expect(actors).toEqual(['noname', '林深']);
    });
  });

  it('5. External nodes client card builders fall back cleanly to handle without @ when displayName is empty', async () => {
    await withDom('', 'https://touched.page/', (doc, win) => {
      const scriptBody = renderExternalNodesCardBuilders({
        locale: 'zh-CN', darkLabel: '深色', lightLabel: '浅色', countSuffix: '部', loginPath: '/login',
        currentUserHandle: 'haruka', currentUserDisplayName: '遥', currentUserAvatarUrl: '',
        tierNames: { '5': '夯', '4': '顶级', '3': '人上人', '2': 'NPC', '1': '拉完了' },
        i18nStrings: {
          externalNodes: { badgePrefix: '外部节点', directBadgePrefix: '直连节点', ratedWork: '将{work}评为', readMore: '阅读全文', expandFull: '展开全文', collapse: '收起' },
          nsfw: { veilRevealAria: '显示 NSFW 封面', veilHideAria: '隐藏 NSFW 封面' },
        },
      } as Parameters<typeof renderExternalNodesCardBuilders>[0]);

      const builders = new win.Function('document', 'tpExternalNodes', 'estimateDiscoverReviewDensityClient', scriptBody + '\nreturn { buildReviewCard, buildPostCard };')(
        doc,
        { sanitizeHttpUrl: (u: string) => u },
        (note: string) => (note ? { density: 'full', estimatedLines: 4, hasBody: true } : { density: 'rating', estimatedLines: 0, hasBody: false }),
      ) as {
        buildReviewCard: (payload: unknown, review: unknown, opts: unknown) => HTMLElement;
        buildPostCard: (payload: unknown, post: unknown, opts: unknown) => HTMLElement;
      };

      const payload = {
        fetchedFromUrl: 'https://node.example/@alice/touched.json',
        profile: { handle: '@alice', displayName: '', avatarUrl: '', spaceUrl: 'https://node.example/@alice', host: 'node.example' },
      };
      const compactCard = builders.buildReviewCard(payload, { id: 'r1', rating: 5, note: '', updatedAt: '2026-12-04T10:00:00Z', work: { title: 'Disco Elysium', workUrl: 'https://node.example/works/1', coverUrl: '' } }, {});
      expect(compactCard.querySelector('.tp-feed-author-link')?.textContent).toBe('alice');

      const fullCard = builders.buildReviewCard(payload, { id: 'r2', rating: 5, note: 'Great narrative RPG.', updatedAt: '2026-12-04T10:00:00Z', work: { title: 'Disco Elysium', workUrl: 'https://node.example/works/1', coverUrl: '' } }, {});
      expect(fullCard.querySelector('.tp-feed-author-link')?.textContent).toBe('alice');

      const postCard = builders.buildPostCard(payload, { id: 'p1', title: 'External Post', summary: 'Summary text', url: 'https://node.example/articles/1', publishedAt: '2026-12-04T10:00:00Z' }, {});
      expect(postCard.querySelector('.card-meta-row strong a')?.textContent).toBe('alice');
    });
  });

  it('6. Keeps @handle visible in /settings and header avatar dropdown', async () => {
    const app = createWebApp({ defaultUserHandle: 'alice', allowLiveFetch: false });
    app.store.registerStudy({ handle: 'alice', displayName: 'Alice', email: 'alice@outlook.com', authUserId: 'auth-alice' });

    await withDom(await (await app.request('/settings?hl=zh-CN')).text(), 'https://touched.page/settings', doc => {
      expect(doc.querySelector('.dropdown-user-handle')?.textContent?.trim()).toBe('@alice');
      expect(doc.querySelector('[data-settings-mob-account] .np-profile-handle')?.textContent?.trim()).toBe('@alice');
      expect(doc.querySelector('[data-settings-account-status-row] .np-profile-handle')?.textContent?.trim()).toBe('@alice');
      expect(doc.querySelector('[data-current-handle="alice"]')?.textContent?.trim()).toBe('@alice');
    });
  });

  it('7. Notification SSR & client popover normalize legacy @handle fallbacks and locale names identically without @', async () => {
    const sampleItems: NotificationItem[] = [
      { id: '11111111-1111-4111-8111-111111111111', eventType: 'user_followed', read: false, readAt: null, createdAt: '2026-12-04T11:10:00Z', actor: { handle: 'alice', displayName: '@alice' }, href: '/@alice' },
      { id: '22222222-2222-4222-8222-222222222222', eventType: 'user_followed', read: false, readAt: null, createdAt: '2026-12-04T11:09:00Z', actor: { handle: '@bob', displayName: '   ' }, href: '/@bob' },
      { id: '33333333-3333-4333-8333-333333333333', eventType: 'user_followed', read: true, readAt: null, createdAt: '2026-12-04T11:08:00Z', actor: { handle: 'lin', displayName: '林深 (Lin)' }, href: '/@lin' },
    ];
    for (const locale of ['zh-CN', 'en'] as const) {
      const ssrActors = withDisplayContext({ locale, avatars: {} }, () =>
        sampleItems.map(item => {
          const m = /class="tp-notif-actor">([^<]+)</.exec(renderNotificationRowHtml(item));
          return m?.[1] ?? '';
        }),
      );
      expect(ssrActors).toEqual(locale === 'en' ? ['alice', 'bob', 'Lin'] : ['alice', 'bob', '林深']);

      await withDom(`<html lang="${locale}" data-hl="${locale}"><body></body></html>`, 'https://touched.page/', (doc, win) => {
        const part = renderNotificationsClientScript({
          locale, darkLabel: '', lightLabel: '', countSuffix: '', loginPath: '/login',
          currentUserHandle: 'haruka', currentUserAvatarUrl: '', tierNames: {},
          i18nStrings: { justNow: 'now', untitledPost: 'post', notifications: { title: 'Notifications', bellAria: 'Notifications', bellUnreadAria: 'Notifications', markAllRead: 'Read', markedAllReadToast: 'Done', markReadFailed: 'Err', empty: 'Empty', emptyDesc: '', loadFailed: 'Err', retry: 'Retry', loadMore: 'More', actionComment: 'c', actionReply: 'r', actionFollow: 'f', unreadLabel: 'u', relMinutes: '{n}m', relHours: '{n}h', relDays: '{n}d' } },
        } as Parameters<typeof renderNotificationsClientScript>[0]);
        const renderClient = new win.Function('document', part.setup + '\nreturn renderNotifClientRow;')(doc) as (it: NotificationItem) => string;
        doc.body.innerHTML = sampleItems.map(renderClient).join('');
        const clientActors = Array.from(doc.querySelectorAll('.tp-notif-actor')).map(el => el.textContent?.trim());
        expect(clientActors).toEqual(ssrActors);
        const monograms = Array.from(doc.querySelectorAll('.tp-notif-avatar')).map(el => el.textContent?.trim());
        expect(monograms).toEqual(locale === 'en' ? ['A', 'B', 'L'] : ['A', 'B', '林']);
      });
    }
  });
});
