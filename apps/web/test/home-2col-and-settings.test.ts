import { describe, expect, it } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS, type DemoUserState, type DemoWork } from '../src/index.js';

function createIsolatedApp(opts: { defaultUserHandle?: string | null; seedDemo?: boolean } = {}) {
  const dir = mkdtempSync('/tmp/opencode/home2col-settings-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: opts.defaultUserHandle !== undefined ? opts.defaultUserHandle : 'lin',
    seedDemo: opts.seedDemo,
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

function makeWork(id: string, title: string, category: DemoWork['category'] = 'game'): DemoWork {
  return {
    id,
    primaryTitle: title,
    titlesI18n: {},
    category,
    subtype: category === 'game' ? 'rpg' : 'novel',
    releaseYear: 2024,
    creatorText: 'Author',
    ratingAverage: '5.0',
    ratingCount: 1,
    sourceRefs: [
      {
        id: `sr-${id}`,
        workId: id,
        namespace: 'steam',
        label: 'Steam',
        externalId: id,
        canonicalUrl: `https://store.steampowered.com/app/${id}/`,
        extractedTitle: title,
      },
    ],
    topicTags: [],
    impressions: [],
    articles: [],
  };
}

function addState(
  app: ReturnType<typeof createWebApp>,
  handle: string,
  work: DemoWork,
  overrides: Partial<DemoUserState> = {},
) {
  const st: DemoUserState = {
    id: `st-${handle}-${work.id}`,
    workId: work.id,
    workTitle: work.primaryTitle,
    category: work.category,
    subtype: work.subtype,
    systemList: overrides.rating ? (String(overrides.rating) as DemoUserState['systemList']) : '5',
    rating: overrides.rating ?? 5,
    status: 'done',
    statusText: '',
    summaryNote: `Review by ${handle} on ${work.primaryTitle}`,
    workUrl: `https://touched.page/works/${work.id}`,
    discussUrl: `/works/${work.id}`,
    reconsumeCount: 0,
    visibility: 'public',
    updatedAt: '2026-11-28',
    ...overrides,
  };
  app.store.studyFor(handle).states.push(st);
  return st;
}

describe('Cohesive Discovery, Review Interaction & Settings Declutter Wave', () => {
  it('renders Home / 1080px 2-col layout, top pill smart default across 5 locales, live filter bar & sparse/grid right rail', async () => {
    expect(GLOBAL_STUDY_CSS).toContain('.tp-discover-layout');
    expect(GLOBAL_STUDY_CSS).toContain('max-width: 1080px');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-discover-rail');

    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: null });
    try {
      // 1. Guest: defaults to latest, NO .header-space-tabs pill, no duplicate .np-folder-tabs
      const guestDoc = parseDoc(await (await app.request('/')).text(), 'http://localhost/');
      try {
        expect(guestDoc.doc.querySelector('.header-space-tabs')).toBeNull();
        expect(guestDoc.doc.querySelector('.np-folder-tabs')).toBeNull();
        expect((guestDoc.doc.querySelector('[data-tab-panel="latest"]') as HappyElement).style.display).toBe('');
        expect(guestDoc.doc.querySelector('[data-tab-panel="following"]')).toBeNull();
        const filters = Array.from(guestDoc.doc.querySelectorAll('.tp-discover-filter-bar [data-feed-filter]'));
        expect(filters.map(el => el.getAttribute('data-feed-filter'))).toEqual(['all', 'review', 'article']);
        expect(filters.map(el => el.textContent?.trim())).toEqual(['全部', '评价', '随笔']);

        const liveCountEl = guestDoc.doc.querySelector('[data-discover-live-count]')!;
        const initialAll = Number(liveCountEl.textContent);
        const totalReviews = guestDoc.doc.querySelectorAll('[data-tab-panel="latest"] .tp-discover-stream > article[data-feed-kind="review"]').length;
        expect(initialAll).toBeGreaterThan(totalReviews);
        (filters[1] as HappyElement).click();
        expect(Number(liveCountEl.textContent)).toBe(totalReviews);
        (filters[0] as HappyElement).click();
        expect(Number(liveCountEl.textContent)).toBe(initialAll);
      } finally {
        guestDoc.close();
      }

      // 2. Signed-in with 0 follows: defaults to latest (首页) active, explicit /?tab=following shows .tp-subs-empty-card
      app.store.registerStudy({ handle: 'zero_follow', displayName: '零关注', email: 'zero@gmail.com' });
      const zeroCookie = `tp_session_user=${await app.repo.createSession('zero_follow')}`;
      const zeroHome = parseDoc(await (await app.request('/', { headers: { cookie: zeroCookie } })).text());
      try {
        const latestBtn = zeroHome.doc.querySelector('.header-space-tabs [data-discover-tab-switch="latest"]');
        const followBtn = zeroHome.doc.querySelector('.header-space-tabs [data-discover-tab-switch="following"]');
        expect(latestBtn?.classList.contains('is-active')).toBe(true);
        expect(latestBtn?.getAttribute('aria-selected')).toBe('true');
        expect(followBtn?.getAttribute('aria-selected')).toBe('false');
      } finally {
        zeroHome.close();
      }
      const zeroSubs = parseDoc(await (await app.request('/?tab=following', { headers: { cookie: zeroCookie } })).text());
      try {
        expect(zeroSubs.doc.querySelector('[data-tab-panel="following"] .tp-subs-empty-card')).not.toBeNull();
      } finally {
        zeroSubs.close();
      }

      // 3. Signed-in with >= 1 follow (lin): defaults to following across all 5 locales
      const linCookie = `tp_session_user=${await app.repo.createSession('lin')}`;
      const localeLabels: Record<string, [string, string]> = {
        'zh-CN': ['推荐', '关注'],
        'zh-TW': ['推薦', '關注'],
        en: ['For You', 'Following'],
        ja: ['おすすめ', 'フォロー'],
        ko: ['추천', '팔로잉'],
      };
      for (const [hl, [homeLabel, followingLabel]] of Object.entries(localeLabels)) {
        const parsed = parseDoc(await (await app.request(`/?hl=${hl}`, { headers: { cookie: linCookie } })).text());
        try {
          const homeTab = parsed.doc.querySelector('.header-space-tabs [data-discover-tab-switch="latest"]');
          const followTab = parsed.doc.querySelector('.header-space-tabs [data-discover-tab-switch="following"]');
          expect(homeTab?.textContent?.trim()).toBe(homeLabel);
          expect(followTab?.textContent?.trim()).toBe(followingLabel);
          expect(followTab?.classList.contains('is-active')).toBe(true);
          expect(followTab?.getAttribute('aria-selected')).toBe('true');
          expect(parsed.doc.querySelector('.np-folder-tabs')).toBeNull();
        } finally {
          parsed.close();
        }
      }
    } finally {
      cleanup();
    }

    // 4. Right sticky rail: sparse 1-work vs multi-work (>= 2) grid
    const sparseApp = createIsolatedApp({ defaultUserHandle: 'solo', seedDemo: false });
    try {
      sparseApp.app.store.registerStudy({ handle: 'solo', displayName: 'Solo', email: 'solo@gmail.com' });
      const w1 = makeWork('work-one', '星海孤舟');
      sparseApp.app.store.state.works[w1.id] = w1;
      addState(sparseApp.app, 'solo', w1, { rating: 5 });

      const sparseDoc = parseDoc(await (await sparseApp.app.request('/')).text());
      try {
        const rail = sparseDoc.doc.querySelector('.tp-discover-rail');
        expect(rail).not.toBeNull();
        const sparseEl = rail?.querySelector('.tp-discover-work-sparse[data-discover-works-mode="sparse"]');
        expect(sparseEl).not.toBeNull();
        expect(sparseEl?.textContent).toContain('查看同好评价');
        expect(rail?.querySelector('.tp-discover-works-grid')).toBeNull();
      } finally {
        sparseDoc.close();
      }

      const w2 = makeWork('work-two', '第二座塔', 'book');
      sparseApp.app.store.state.works[w2.id] = w2;
      addState(sparseApp.app, 'solo', w2, { rating: 4 });

      const gridDoc = parseDoc(await (await sparseApp.app.request('/')).text());
      try {
        const rail = gridDoc.doc.querySelector('.tp-discover-rail');
        const gridEl = rail?.querySelector('.tp-discover-works-grid[data-discover-works-mode="grid"]');
        expect(gridEl).not.toBeNull();
        expect(gridEl?.querySelectorAll('.poster-card').length).toBe(2);
        expect(rail?.querySelector('.tp-discover-work-sparse')).toBeNull();
      } finally {
        gridDoc.close();
      }
    } finally {
      sparseApp.cleanup();
    }
  });

  it('keeps reviews non-commentable with feather-light heart likes while preserving Post comments', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: null });
    try {
      // Guest view on / & /works/disco-elysium: zero comments on review cards, empty count when 0
      for (const path of ['/?tab=latest', '/works/disco-elysium']) {
        const parsed = parseDoc(await (await app.request(path)).text(), `http://localhost${path}`);
        try {
          const reviewCards = Array.from(parsed.doc.querySelectorAll('[data-feed-kind="review"]'));
          expect(reviewCards.length).toBeGreaterThan(0);
          for (const card of reviewCards) {
            expect(card.querySelector('.comment-list')).toBeNull();
            expect(card.querySelector('.reply-drawer')).toBeNull();
            expect(card.textContent).not.toContain('写下回应');
            const likeCountEl = card.querySelector('[data-review-like-count]');
            expect(likeCountEl).not.toBeNull();
            expect(likeCountEl?.textContent).toBe('');
          }
        } finally {
          parsed.close();
        }
      }

      // Guest POST /api/reviews/:stateId/like -> 401
      const guestLikeRes = await app.request('/api/reviews/st-1/like', { method: 'POST' });
      expect(guestLikeRes.status).toBe(401);

      // Signed-in haruka toggles like on lin's st-1
      const harukaCookie = `tp_session_user=${await app.repo.createSession('haruka')}`;
      const like1 = await app.request('/api/reviews/st-1/like', {
        method: 'POST',
        headers: { cookie: harukaCookie },
      });
      expect(like1.status).toBe(200);
      expect(await like1.json()).toEqual({ ok: true, liked: true, likeCount: 1 });

      const likedWorkDoc = parseDoc(
        await (await app.request('/works/disco-elysium', { headers: { cookie: harukaCookie } })).text(),
      );
      try {
        const btn = likedWorkDoc.doc.querySelector('[data-review-like-btn][data-state-id="st-1"]');
        expect(btn?.classList.contains('is-liked')).toBe(true);
        expect(btn?.getAttribute('aria-pressed')).toBe('true');
        expect(btn?.querySelector('[data-review-like-count]')?.textContent).toBe('1');
      } finally {
        likedWorkDoc.close();
      }

      const like2 = await app.request('/api/reviews/st-1/like', {
        method: 'POST',
        headers: { cookie: harukaCookie },
      });
      expect(like2.status).toBe(200);
      expect(await like2.json()).toEqual({ ok: true, liked: false, likeCount: 0 });

      // Private, archived, silent unrated ready, and missing states -> 404
      const privSt = addState(app, 'haruka', app.store.state.works['invisible-cities'], {
        id: 'st-priv-like',
        visibility: 'private',
      });
      const archSt = addState(app, 'haruka', app.store.state.works['dune-part-two'], {
        id: 'st-arch-like',
        systemList: 'archive',
        rating: undefined,
      });
      const silentReady = addState(app, 'haruka', app.store.state.works['disco-ost'], {
        id: 'st-silent-ready',
        systemList: 'ready',
        rating: undefined,
        summaryNote: '',
      });
      for (const badId of [privSt.id, archSt.id, silentReady.id, 'does-not-exist']) {
        const res = await app.request(`/api/reviews/${badId}/like`, {
          method: 'POST',
          headers: { cookie: harukaCookie },
        });
        expect(res.status).toBe(404);
      }

      // Post (随笔 /articles/:id) comments remain 100% intact
      const postDoc = parseDoc(await (await app.request('/articles/art-disco-1?tab=comments', { headers: { cookie: harukaCookie } })).text());
      try {
        expect(postDoc.doc.querySelector('[data-inline-comments="enabled"]')).not.toBeNull();
        expect(postDoc.doc.querySelector('[data-inline-reply-form][data-target-type="article"]')).not.toBeNull();
        expect(postDoc.doc.querySelectorAll('.tp-article-comment-item').length).toBeGreaterThan(0);
      } finally {
        postDoc.close();
      }
    } finally {
      cleanup();
    }
  });

  it('orders /works/:id by taste affinity (subscribed > high-overlap > 0-overlap > opposite) for users and top likes for guests', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: null, seedDemo: false });
    try {
      for (const h of ['viewer', 'sub_author', 'high_author', 'zero_author', 'opp_author', 'voter1', 'voter2', 'voter3']) {
        app.store.registerStudy({ handle: h, displayName: h, email: `${h}@gmail.com` });
      }
      const target = makeWork('target-work', '目标作品');
      const sharedWorks = [makeWork('sw-1', '共评一'), makeWork('sw-2', '共评二'), makeWork('sw-3', '共评三')];
      app.store.state.works[target.id] = target;
      for (const sw of sharedWorks) app.store.state.works[sw.id] = sw;

      // Viewer rates shared works 5 and subscribes to sub_author
      app.store.studyFor('viewer').followingHandles.push('sub_author');
      for (const sw of sharedWorks) addState(app, 'viewer', sw, { rating: 5 });

      // high_author matches viewer's 5s; opp_author rates opposite 1s; sub_author & zero_author have 0 shared works
      for (const sw of sharedWorks) {
        addState(app, 'high_author', sw, { rating: 5 });
        addState(app, 'opp_author', sw, { rating: 1 });
      }
      const subSt = addState(app, 'sub_author', target, { rating: 4, updatedAt: '2026-11-20' });
      const highSt = addState(app, 'high_author', target, { rating: 5, updatedAt: '2026-11-21' });
      const zeroSt = addState(app, 'zero_author', target, { rating: 3, updatedAt: '2026-11-22' });
      const oppSt = addState(app, 'opp_author', target, { rating: 2, updatedAt: '2026-11-23' });

      // Give opp_author most likes (3), high_author (2), zero_author (1), sub_author (0)
      for (const voter of ['voter1', 'voter2', 'voter3']) await app.repo.toggleReviewLike(voter, oppSt.id);
      for (const voter of ['voter1', 'voter2']) await app.repo.toggleReviewLike(voter, highSt.id);
      await app.repo.toggleReviewLike('voter1', zeroSt.id);
      expect(subSt.id).toBeTruthy();

      // Signed-in viewer defaults to 'taste'
      const viewerCookie = `tp_session_user=${await app.repo.createSession('viewer')}`;
      const viewerDoc = parseDoc(await (await app.request('/works/target-work', { headers: { cookie: viewerCookie } })).text());
      try {
        expect(viewerDoc.doc.querySelector('[data-work-lang-filter]')).toBeNull();
        expect(viewerDoc.doc.querySelectorAll('[data-work-tier-filter] [data-work-tier-pill]')).toHaveLength(6);
        const activeSort = viewerDoc.doc.querySelector('[data-work-sort-bar] [aria-current="true"]');
        expect(activeSort?.getAttribute('data-work-sort')).toBe('taste');
        const order = Array.from(viewerDoc.doc.querySelectorAll('[data-impressions-list] article')).map(el =>
          el.getAttribute('data-author-handle'),
        );
        expect(order).toEqual(['sub_author', 'high_author', 'zero_author', 'opp_author']);
      } finally {
        viewerDoc.close();
      }

      // Guest defaults to 'top' ordered by likeCount desc, and taste link redirects via /login?returnTo=...
      const guestDoc = parseDoc(await (await app.request('/works/target-work')).text());
      try {
        expect(guestDoc.doc.querySelector('[data-work-lang-filter]')).toBeNull();
        const activeSort = guestDoc.doc.querySelector('[data-work-sort-bar] [aria-current="true"]');
        expect(activeSort?.getAttribute('data-work-sort')).toBe('top');
        const guestTaste = guestDoc.doc.querySelector('[data-work-sort="taste"][data-work-sort-guest]');
        expect(guestTaste?.getAttribute('href')).toBe('/login?returnTo=%2Fworks%2Ftarget-work%3Fsort%3Dtaste');
        const order = Array.from(guestDoc.doc.querySelectorAll('[data-impressions-list] article')).map(el =>
          el.getAttribute('data-author-handle'),
        );
        expect(order).toEqual(['opp_author', 'high_author', 'zero_author', 'sub_author']);
      } finally {
        guestDoc.close();
      }
    } finally {
      cleanup();
    }
  });

  it('surfaces visibility toggle on Work Editor Tab 1 (general) and persists private visibility', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      const editDoc = parseDoc(await (await app.request('/@lin/works/disco-elysium/edit')).text());
      try {
        const generalPanel = editDoc.doc.querySelector('[data-work-edit-panel="general"]')!;
        const mediaPanel = editDoc.doc.querySelector('[data-work-edit-panel="media"]')!;
        expect(generalPanel.querySelector('[data-work-edit-visibility] input[name="visibility"][value="private"]')).not.toBeNull();
        expect(mediaPanel.querySelector('[data-work-edit-visibility]')).toBeNull();
        expect(mediaPanel.querySelector('[name="visibility"]')).toBeNull();
      } finally {
        editDoc.close();
      }

      const saveRes = await app.request('/@lin/works/disco-elysium/edit', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          activeTab: 'general',
          rating: '5',
          placement: 'library',
          statusText: '二周目',
          note: '仅自己可见的私密评价',
          visibility: 'private',
        }).toString(),
      });
      expect(saveRes.status).toBe(303);
      const linDisco = app.store.studyFor('lin').states.find(st => st.workId === 'disco-elysium')!;
      expect(linDisco.visibility).toBe('private');

      const reloadedDoc = parseDoc(await (await app.request('/@lin/works/disco-elysium/edit')).text());
      try {
        const privRadio = reloadedDoc.doc.querySelector(
          '[data-work-edit-panel="general"] input[name="visibility"][value="private"]',
        ) as HTMLInputElement | null;
        expect(privRadio?.hasAttribute('checked')).toBe(true);
      } finally {
        reloadedDoc.close();
      }
    } finally {
      cleanup();
    }
  });

  it('declutters /settings while preserving outbound RSS, blogUrl opt-in, OAuth consent, 5-tier labels & API keys', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: 'lin' });
    try {
      app.store.profileFor('lin')!.oauthAccounts = [
        { provider: 'github', providerAccountId: 'gh-1', username: 'LinOcto', isPublic: false, highWeight: true },
      ];
      app.store.studyFor('lin').themeCssUrl = 'https://cdn.example.com/legacy.css';
      app.store.save();

      const settingsHtml = await (await app.request('/settings')).text();
      for (const banned of ['rss-sync', 'verify-domain', 'themeCssUrl', 'defaultGlass', 'parchment', 'magazine']) {
        expect(settingsHtml).not.toContain(banned);
      }

      const settingsDoc = parseDoc(settingsHtml, 'http://localhost/settings');
      try {
        expect(settingsDoc.doc.querySelector('a[href="/@lin/rss.xml"]')).not.toBeNull();
        expect(settingsDoc.doc.querySelector('input[name="blogUrl"]')).not.toBeNull();
        expect(settingsDoc.doc.querySelector('[data-blog-public-toggle] input[name="blogUrlPublic"]')).not.toBeNull();
        expect(settingsDoc.doc.querySelector('[data-oauth-visibility-toggle][data-provider="github"]')).not.toBeNull();
        expect(settingsDoc.doc.querySelector('a[href="/@lin/topics/global/edit"]')).not.toBeNull();
        expect(settingsDoc.doc.querySelectorAll('.badge-tier[data-tier]')).toHaveLength(5);
        expect(settingsDoc.doc.querySelector('form[action="/settings/api-keys"]')).not.toBeNull();
      } finally {
        settingsDoc.close();
      }

      const profileHtml = await (await app.request('/@lin')).text();
      expect(profileHtml).not.toContain('tp-community-theme');
      expect(profileHtml).not.toContain('legacy.css');

      const rssSyncRes = await app.request('/settings/rss-sync', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      expect(rssSyncRes.status).toBe(410);
      expect(await rssSyncRes.json()).toEqual({ error: 'inbound_rss_sync_disabled' });

      const verifyRes = await app.request('/settings/verify-domain', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      expect(verifyRes.status).toBe(410);
      expect(await verifyRes.json()).toEqual({ error: 'domain_verification_disabled' });
    } finally {
      cleanup();
    }
  });
});
