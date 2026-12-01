import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp } from '../src/index.js';
import { DISCOVERY_MESSAGES } from '../src/locales/discovery.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/realign-b-web-');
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

const jsonReq = (body: Record<string, unknown>, extraHeaders: Record<string, string> = {}) => ({
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    accept: 'application/json',
    'x-requested-with': 'fetch',
    ...extraHeaders,
  },
  body: JSON.stringify(body),
});

describe('Realignment Batch B — Work-First Discovery, Work Hub & Evaluation-Stream RSS', () => {
  it('defaults Home / smartly by follows in .header-space-tabs (0 follows -> latest, >=1 follow -> following, guest -> no pill)', async () => {
    const { app, cleanup } = createIsolatedApp(null);
    try {
      // 1. Signed-out guest defaults to Global Latest and never sees top switcher pill or Following panel
      const guestHtml = await (await app.request('/')).text();
      const guestParsed = parseDoc(guestHtml, 'http://localhost/');
      try {
        expect(guestParsed.doc.querySelector('.header-space-tabs')).toBeNull();
        expect(guestParsed.doc.querySelector('[data-discover-tab-switch]')).toBeNull();
        expect(guestParsed.doc.querySelector('[data-tab-panel="following"]')).toBeNull();
        expect((guestParsed.doc.querySelector('[data-tab-panel="latest"]') as HappyElement)?.style.display).toBe('');
      } finally {
        guestParsed.close();
      }

      // 2. Signed-in user with 0 subscriptions defaults to Recommended (推荐) active in top pill
      app.store.registerStudy({ handle: 'solo_reader', displayName: '独行读者', email: 'solo@gmail.com' });
      const soloToken = await app.repo.createSession('solo_reader');
      const soloCookie = `tp_session_user=${soloToken}`;

      const soloHtml = await (await app.request('/', { headers: { cookie: soloCookie } })).text();
      const soloParsed = parseDoc(soloHtml, 'http://localhost/');
      try {
        const tabs = Array.from(soloParsed.doc.querySelectorAll('.header-space-tabs [data-discover-tab-switch]'));
        expect(tabs).toHaveLength(2);
        expect(tabs[0].getAttribute('data-discover-tab-switch')).toBe('latest');
        expect(tabs[0].textContent).toContain('推荐');
        expect(tabs[0].getAttribute('aria-selected')).toBe('true');
        expect(tabs[1].getAttribute('data-discover-tab-switch')).toBe('following');
        expect(tabs[1].textContent).toContain('关注');
        expect(tabs[1].getAttribute('aria-selected')).toBe('false');

        const followingPanel = soloParsed.doc.querySelector('[data-tab-panel="following"]') as HappyElement;
        const latestPanel = soloParsed.doc.querySelector('[data-tab-panel="latest"]') as HappyElement;
        expect(latestPanel.style.display).toBe('');
        expect(followingPanel.style.display).toBe('none');
      } finally {
        soloParsed.close();
      }

      // Explicit /?tab=following with 0 follows shows aligned empty guidance card & 1-click switch to latest
      const soloFollowingHtml = await (await app.request('/?tab=following', { headers: { cookie: soloCookie } })).text();
      const soloFollowParsed = parseDoc(soloFollowingHtml, 'http://localhost/?tab=following');
      try {
        const tabs = Array.from(soloFollowParsed.doc.querySelectorAll('.header-space-tabs [data-discover-tab-switch]'));
        expect(tabs[1].getAttribute('aria-selected')).toBe('true');
        const followingPanel = soloFollowParsed.doc.querySelector('[data-tab-panel="following"]') as HappyElement;
        const latestPanel = soloFollowParsed.doc.querySelector('[data-tab-panel="latest"]') as HappyElement;
        expect(followingPanel.style.display).toBe('');
        expect(latestPanel.style.display).toBe('none');

        const guidance = followingPanel.querySelector('[data-discover-subs-empty]');
        expect(guidance).not.toBeNull();
        expect(guidance?.textContent).toContain('挑一部打动过你的作品');

        const switchBtn = guidance?.querySelector('[data-subs-switch-latest]') as HappyElement;
        expect(switchBtn).not.toBeNull();
        switchBtn.click();
        expect(latestPanel.style.display).toBe('');
        expect(followingPanel.style.display).toBe('none');
        expect(tabs[0].getAttribute('aria-selected')).toBe('true');
      } finally {
        soloFollowParsed.close();
      }

      // 3. Signed-in user WITH subscriptions (lin) defaults to populated Following stream
      const linToken = await app.repo.createSession('lin');
      const linCookie = `tp_session_user=${linToken}`;
      const linHtml = await (await app.request('/', { headers: { cookie: linCookie } })).text();
      const linParsed = parseDoc(linHtml, 'http://localhost/');
      try {
        const tabs = Array.from(linParsed.doc.querySelectorAll('.header-space-tabs [data-discover-tab-switch]'));
        expect(tabs).toHaveLength(2);
        expect(tabs[1].getAttribute('aria-selected')).toBe('true');
        const followingPanel = linParsed.doc.querySelector('[data-tab-panel="following"]') as HappyElement;
        expect(followingPanel.style.display).toBe('');
        expect(followingPanel.querySelector('[data-discover-subs-empty]')).toBeNull();
        expect(followingPanel.querySelectorAll('.tp-discover-stream > article').length).toBeGreaterThan(0);
      } finally {
        linParsed.close();
      }
    } finally {
      cleanup();
    }
  });

  it('adds 5-tier monochrome filters, empty-filter reset, taste-overlap clues, and synced inline Subscribe toggle on /works/:id', async () => {
    const { app, cleanup } = createIsolatedApp(null);
    try {
      // Guest sees 5-tier pills with counts + subtle /login?returnTo=... subscribe links
      const guestWorkHtml = await (await app.request('/works/disco-elysium')).text();
      const guestDoc = parseDoc(guestWorkHtml, 'http://localhost/works/disco-elysium');
      try {
        const tierBar = guestDoc.doc.querySelector('[data-work-tier-filter]');
        expect(tierBar).not.toBeNull();
        expect(tierBar?.querySelectorAll('[data-work-tier-pill]')).toHaveLength(6);
        const totalCount = Number(tierBar?.querySelector('[data-tier-count="all"]')?.textContent);
        const tier5Count = Number(tierBar?.querySelector('[data-tier-count="5"]')?.textContent);
        expect(totalCount).toBeGreaterThan(0);
        expect(tier5Count).toBeGreaterThan(0);

        const guestSubLinks = Array.from(guestDoc.doc.querySelectorAll('[data-guest-subscribe-link]'));
        expect(guestSubLinks.length).toBeGreaterThan(0);
        expect(guestSubLinks[0].getAttribute('href')).toContain('/login?returnTo=');
        expect(guestSubLinks[0].getAttribute('href')).toContain(encodeURIComponent('/works/disco-elysium'));
      } finally {
        guestDoc.close();
      }

      // Empty tier filter (?tier=1) renders empty-filter card with 1-click 查看全部 reset
      const emptyTierHtml = await (await app.request('/works/disco-elysium?tier=1&lang=all&sort=popular')).text();
      const emptyDoc = parseDoc(emptyTierHtml, 'http://localhost/works/disco-elysium?tier=1&lang=all&sort=popular');
      try {
        const emptyCard = emptyDoc.doc.querySelector('[data-work-tier-empty]');
        expect(emptyCard).not.toBeNull();
        const resetLink = emptyCard?.querySelector('[data-work-tier-reset]');
        expect(resetLink?.textContent).toContain('查看全部');
        expect(resetLink?.getAttribute('href')).toBe('/works/disco-elysium?sort=top');
      } finally {
        emptyDoc.close();
      }

      // Signed-in viewer (haruka) sees taste-overlap clue + inline subscribe button on lin's footprint AND article cards
      const harukaToken = await app.repo.createSession('haruka');
      const harukaCookie = `tp_session_user=${harukaToken}`;
      // Ensure haruka is NOT following lin initially so we can test subscribe -> subscribed toggle
      if (app.store.state.studiesByHandle.haruka.followingHandles.includes('lin')) {
        await app.repo.toggleFollow('haruka', 'lin');
      }
      // Make sure lin has a private rated work that haruka also rated — must NOT inflate overlap
      app.store.state.studiesByHandle.lin.states.push({
        id: 'st-lin-priv-test',
        workId: 'frieren',
        workTitle: '葬送的芙莉莲',
        category: 'screen',
        systemList: '5',
        status: '',
        rating: 5,
        summaryNote: 'private',
        workUrl: '/works/frieren',
        discussUrl: '/works/frieren',
        reconsumeCount: 0,
        visibility: 'private',
        updatedAt: '2026-11-29',
      });

      const workHtml = await (await app.request('/works/disco-elysium', { headers: { cookie: harukaCookie } })).text();
      const { win, doc, close } = parseDoc(workHtml, 'http://localhost/works/disco-elysium');
      try {
        // haruka should NOT see subscribe button on her own card
        expect(doc.querySelector('[data-inline-subscribe-btn][data-target-handle="haruka"]')).toBeNull();
        // haruka sees lin's taste-overlap clue linking to resonance=shared
        const linOverlap = doc.querySelector('[data-reviewer-overlap="lin"]');
        expect(linOverlap).not.toBeNull();
        expect(linOverlap?.getAttribute('href')).toBe('/@lin?tab=library&resonance=shared');
        expect(Number(linOverlap?.getAttribute('data-shared-count'))).toBeGreaterThanOrEqual(1);
        expect(linOverlap?.textContent).toContain('同评');

        // lin appears on BOTH short review card and long article card on disco-elysium
        const linSubBtns = Array.from(doc.querySelectorAll('[data-inline-subscribe-btn][data-target-handle="lin"]'));
        expect(linSubBtns.length).toBeGreaterThanOrEqual(2);
        for (const btn of linSubBtns) {
          expect(btn.getAttribute('data-following')).toBe('false');
          expect(btn.textContent?.trim()).toBe('关注');
        }

        // Mock fetch wired to real app endpoint and trigger form submit -> ALL lin cards update in sync
        win.fetch = vi.fn(async (url: string, init?: RequestInit) =>
          app.request(url, {
            method: init?.method || 'POST',
            headers: { ...(init?.headers as Record<string, string>), cookie: harukaCookie },
          }),
        ) as unknown as typeof win.fetch;

        const firstForm = doc.querySelector('[data-inline-subscribe-form][data-target-handle="lin"]') as HappyElement;
        firstForm.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(resolve => setTimeout(resolve, 25));

        for (const btn of linSubBtns) {
          expect(btn.getAttribute('data-following')).toBe('true');
          expect(btn.getAttribute('aria-pressed')).toBe('true');
          expect(btn.classList.contains('is-subscribed')).toBe(true);
          expect(btn.textContent?.trim()).toBe('已关注');
        }
        expect(app.store.state.studiesByHandle.haruka.followingHandles).toContain('lin');
      } finally {
        close();
      }

      // Non-JS HTML form POST fallback with returnTo redirects 303 back to work page
      const fallbackRes = await app.request('/@lin/follow', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: harukaCookie },
        body: 'returnTo=%2Fworks%2Fdisco-elysium%3Ftier%3D5',
      });
      expect(fallbackRes.status).toBe(303);
      expect(fallbackRes.headers.get('location')).toBe('/works/disco-elysium?tier=5');
    } finally {
      cleanup();
    }
  });

  it('serves Evaluation-Stream RSS on /@handle/rss.xml supporting scope=all|essays|marks while enforcing Batch A privacy & archive exclusions', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      // Configure an unconsented private blogUrl and private OAuth binding — MUST NOT leak in RSS
      await app.repo.updateProfileSettings('lin', {
        blogUrl: 'https://secret-personal-blog.example.com',
        blogUrlPublic: false,
      });
      const linProfile = app.store.profileFor('lin');
      linProfile?.oauthAccounts?.push({
        provider: 'github',
        providerAccountId: 'gh-secret',
        username: 'secret_gh_user',
        displayName: 'Secret GH',
        highWeight: true,
        isPublic: false,
      });

      // Add a private essay, a silent blank-text unrated collect on a new work, an archived work with a note, and a public rated mark
      await app.repo.saveOrPublishArticle('lin', {
        title: '私密日记不可进RSS',
        workId: '',
        contentMarkdown: '这段私密随笔绝不能出现在 RSS 里。',
        originalUrl: '',
        visibility: 'private',
        allowComments: false,
      });
      const silentCreateRes = await app.request(
        '/works/create',
        jsonReq({ title: '静默收藏的书', mediaType: 'book', rating: 'ready', note: '' }),
      );
      expect(silentCreateRes.status).toBe(200);
      const silentWorkId = ((await silentCreateRes.json()) as { work: { id: string } }).work.id;
      await app.request(
        '/works/frieren/mark',
        jsonReq({ systemList: 'archive', note: '归档作品不应出现在RSS' }),
      );
      await app.request(
        '/works/13-sentinels/mark',
        jsonReq({ rating: 5, statusText: '全员通关', note: '十三机兵的群像叙事结构令人拍案叫绝。' }),
      );

      // Default scope=all contains BOTH public essays AND public evaluations in reverse-chronological order
      const allRes = await app.request('/@lin/rss.xml');
      expect(allRes.status).toBe(200);
      expect(allRes.headers.get('content-type')).toContain('application/rss+xml');
      const allXml = await allRes.text();
      expect(allXml).toContain('<rss version="2.0">');
      expect(allXml).toContain('/articles/');
      expect(allXml).toContain('/works/13-sentinels');
      expect(allXml).toContain('[夯] 《十三机兵防卫圈》');
      expect(allXml).toContain('十三机兵的群像叙事结构令人拍案叫绝。');
      expect(allXml).toContain('touched:mark:state:lin:13-sentinels');
      // Fresh evaluation sorts before older seeded essay
      expect(allXml.indexOf('[夯] 《十三机兵防卫圈》')).toBeLessThan(allXml.indexOf('art-disco-1'));
      // Strict exclusions
      expect(allXml).not.toContain('私密日记不可进RSS');
      expect(allXml).not.toContain('归档作品不应出现在RSS');
      expect(allXml).not.toContain('/works/frieren');
      expect(allXml).not.toContain('静默收藏的书');
      expect(allXml).not.toContain(`/works/${silentWorkId}`);
      expect(allXml).not.toContain('secret-personal-blog.example.com');
      expect(allXml).not.toContain('secret_gh_user');

      // scope=posts (and backwards-compatible alias scope=essays) emits ONLY posts
      for (const scope of ['posts', 'essays']) {
        const postsXml = await (await app.request(`/@lin/rss.xml?scope=${scope}`)).text();
        expect(postsXml).toContain('/articles/');
        expect(postsXml).not.toContain('[夯] 《十三机兵防卫圈》');
        expect(postsXml).not.toContain('touched:mark:');
      }

      // scope=reviews (and backwards-compatible alias scope=marks) emits ONLY public reviews
      for (const scope of ['reviews', 'marks']) {
        const reviewsXml = await (await app.request(`/@lin/rss.xml?scope=${scope}`)).text();
        expect(reviewsXml).toContain('[夯] 《十三机兵防卫圈》');
        expect(reviewsXml).not.toContain('<link>http://localhost/articles/');
        expect(reviewsXml).not.toContain('/works/frieren');
        expect(reviewsXml).not.toContain(`/works/${silentWorkId}`);
      }
    } finally {
      cleanup();
    }
  });

  it('keeps all 5 locales aligned in DISCOVERY_MESSAGES with zero color emojis or forbidden terminology', () => {
    const baseKeys = Object.keys(DISCOVERY_MESSAGES['zh-CN']).sort();
    const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      const dict = DISCOVERY_MESSAGES[locale];
      expect(Object.keys(dict).sort()).toEqual(baseKeys);
      for (const value of Object.values(dict)) {
        expect(emojiRe.test(value)).toBe(false);
        expect(value).not.toContain('书房');
        expect(value).not.toContain('書房');
      }
    }
  });
});
