import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildWorkOpenGraph,
  createWebApp,
  parseExternalTouchedPayload,
  workImageUrl,
  type DemoWork,
} from '../src/index.js';
import { NSFW_MESSAGES } from '../src/locales/nsfw.js';
import { NSFW_CSS } from '../src/styles/nsfw.js';

function createIsolatedWebApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/nsfw-ui-web-');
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

function seedNsfwWorkInStore(app: ReturnType<typeof createWebApp>) {
  const coverUrl = 'https://img1.doubanio.com/view/subject/l/public/rance_ui_test.jpg';
  const work: DemoWork = {
    id: 'rance-x',
    primaryTitle: 'Rance X -決戦-',
    titlesI18n: { ja: ['ランス10'], 'zh-CN': ['兰斯10'] },
    category: 'game',
    subtype: 'visual_novel',
    releaseYear: 2018,
    creatorText: 'AliceSoft',
    coverUrl,
    backdropUrl: 'https://i.pximg.net/img-original/rance_bg.jpg',
    isNsfw: true,
    ratingAverage: '5.0',
    ratingCount: 1,
    sourceRefs: [
      {
        id: 'sr-rance-x',
        workId: 'rance-x',
        namespace: 'erogamescape',
        label: 'erogamescape',
        externalId: '13119',
        canonicalUrl: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=13119',
        extractedTitle: 'Rance X -決戦-',
      },
    ],
    topicTags: ['战略RPG'],
    impressions: [],
    articles: [],
  };
  app.store.state.works['rance-x'] = work;
  const lin = app.store.state.studiesByHandle.lin;
  lin.states.unshift({
    id: 'st-rance-x',
    workId: 'rance-x',
    workTitle: work.primaryTitle,
    category: 'game',
    subtype: 'visual_novel',
    systemList: '5',
    status: '二周目',
    statusText: '二周目',
    rating: 5,
    summaryNote: '战略系统与群像剧本都非常扎实。',
    visibility: 'public',
    allowComments: true,
    workUrl: work.sourceRefs[0].canonicalUrl,
    discussUrl: '/works/rance-x',
    reconsumeCount: 0,
    updatedAt: '2026-11-30',
  });
  return { work, coverUrl };
}

describe('NSFW UI, Text/Media Separation, Click-to-Reveal, Settings & Cross-Node NIP-36', () => {
  it('keeps all 5 locales aligned in NSFW_MESSAGES with zero color emojis or forbidden terminology', () => {
    const baseKeys = Object.keys(NSFW_MESSAGES['zh-CN']).sort();
    const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    for (const locale of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const) {
      const dict = NSFW_MESSAGES[locale];
      expect(Object.keys(dict).sort()).toEqual(baseKeys);
      for (const value of Object.values(dict)) {
        expect(emojiRe.test(value)).toBe(false);
        expect(value).not.toContain('书房');
        expect(value).not.toContain('書房');
      }
    }
  });

  it('never routes NSFW covers through /api/proxy/image and keeps og:image safe', () => {
    const raw = 'https://img1.doubanio.com/view/subject/l/public/adult.jpg';
    expect(workImageUrl(raw, false)).toBe(`/api/proxy/image?url=${encodeURIComponent(raw)}`);
    expect(workImageUrl(raw, true)).toBe(raw);
    expect(workImageUrl(`/api/proxy/image?url=${encodeURIComponent(raw)}`, true)).toBe(raw);

    const og = buildWorkOpenGraph({
      origin: 'https://touched.page',
      work: {
        id: 'rance-x',
        primaryTitle: 'Rance X',
        titlesI18n: {},
        category: 'game',
        subtype: 'visual_novel',
        releaseYear: 2018,
        creatorText: 'AliceSoft',
        coverUrl: raw,
        isNsfw: true,
        ratingAverage: '5.0',
        ratingCount: 1,
        sourceRefs: [],
        topicTags: [],
        impressions: [],
        articles: [],
      },
      impressions: [],
    });
    expect(og.image).toBe('https://touched.page/og-default.png');
    expect(og.twitterCard).toBe('summary');
  });

  it('toggles blurred NSFW cover reveal/re-blur on click, persists /settings 3-mode selector, and handles Poster Studio NSFW mode', async () => {
    const { app, cleanup } = createIsolatedWebApp('lin');
    try {
      const { coverUrl } = seedNsfwWorkInStore(app);

      // Work Detail page: blurred by default, clicking toggles reveal/re-blur without navigating
      const workHtml = await (await app.request('/works/rance-x')).text();
      expect(workHtml).not.toContain(`/api/proxy/image?url=${encodeURIComponent(coverUrl)}`);
      const { doc, close } = parseDoc(workHtml, 'http://localhost/works/rance-x');
      try {
        const frame = doc.querySelector('.emby-poster-frame[data-nsfw-cover="1"]') as HappyElement;
        const ambientBg = doc.querySelector('.emby-ambient-bg') as HappyElement;
        expect(frame).not.toBeNull();
        expect(frame.classList.contains('is-nsfw-blurred')).toBe(true);
        // Hard NSFW invariant: ambient backdrop uses neutral gradient and NEVER emits background-image:url(...)
        expect(ambientBg.classList.contains('is-nsfw-neutral')).toBe(true);
        expect(ambientBg.getAttribute('style')).toBeNull();

        frame.click();
        expect(frame.classList.contains('is-nsfw-blurred')).toBe(false);
        expect(frame.classList.contains('is-nsfw-revealed')).toBe(true);
        expect(ambientBg.classList.contains('is-nsfw-neutral')).toBe(true);
        expect(doc.getElementById('tp-cover-lightbox')).toBeNull();

        frame.click();
        const lbDlg = doc.getElementById('tp-cover-lightbox');
        expect(lbDlg?.hasAttribute('open')).toBe(true);
        expect(lbDlg?.querySelector('[data-cover-lightbox-img]')?.getAttribute('src')).not.toContain('/api/proxy/image');
        (lbDlg?.querySelector('[data-cover-lightbox-close]') as HappyElement | null)?.click();

        const reblurChip = frame.querySelector('[data-nsfw-reblur-chip]') as HappyElement;
        reblurChip.click();
        expect(frame.classList.contains('is-nsfw-blurred')).toBe(true);
        expect(frame.classList.contains('is-nsfw-revealed')).toBe(false);
        expect(ambientBg.classList.contains('is-nsfw-neutral')).toBe(true);
      } finally {
        close();
      }

      // Settings 3-mode selector calls PATCH /api/me/preferences
      const settingsHtml = await (await app.request('/settings')).text();
      const s = parseDoc(settingsHtml, 'http://localhost/settings');
      try {
        s.win.fetch = vi.fn(async (url: string, init?: RequestInit) =>
          app.request(url, {
            method: init?.method || 'GET',
            headers: init?.headers as Record<string, string>,
            body: init?.body as string | undefined,
          }),
        ) as unknown as typeof s.win.fetch;

        const hideBtn = s.doc.querySelector('[data-settings-nsfw-mode="hide"]') as HappyElement;
        const blurBtn = s.doc.querySelector('[data-settings-nsfw-mode="blur"]') as HappyElement;
        const showBtn = s.doc.querySelector('[data-settings-nsfw-mode="show"]') as HappyElement;
        expect(blurBtn.getAttribute('aria-checked')).toBe('true');

        hideBtn.click();
        await new Promise(resolve => setTimeout(resolve, 35));
        expect(hideBtn.getAttribute('aria-checked')).toBe('true');
        expect(app.store.state.nsfwModeByHandle?.lin).toBe('hide');

        showBtn.click();
        await new Promise(resolve => setTimeout(resolve, 35));
        expect(showBtn.getAttribute('aria-checked')).toBe('true');
        expect(app.store.state.nsfwModeByHandle?.lin).toBe('show');
      } finally {
        s.close();
      }

      // Poster Studio defaults to blur and excludes NSFW when switched to exclude (single-canvas WYSIWYG)
      const posterHtml = await (await app.request('/@lin/poster')).text();
      expect(posterHtml).not.toContain(`/api/proxy/image?url=${encodeURIComponent(coverUrl)}`);
      const p = parseDoc(posterHtml, 'http://localhost/@lin/poster');
      try {
        expect(p.doc.querySelector('.np-share-item')).toBeNull();
        expect(p.doc.querySelector('[data-poster-canvas]')).not.toBeNull();
        expect(p.doc.querySelector('[data-poster-nsfw-mode="blur"]')?.classList.contains('is-active')).toBe(true);
        expect(p.doc.querySelector('[data-poster-canvas]')?.getAttribute('data-poster-rendered-nsfw-blurred')).toBe('1');
        const excludeBtn = p.doc.querySelector('[data-poster-nsfw-mode="exclude"]') as HappyElement;
        excludeBtn.click();
        expect(p.doc.querySelector('[data-poster-canvas]')?.getAttribute('data-poster-rendered-nsfw-count')).toBe('0');
        expect(p.doc.querySelector('[data-poster-canvas]')?.getAttribute('data-poster-rendered-nsfw-blurred')).toBe('0');
      } finally {
        p.close();
      }
    } finally {
      cleanup();
    }
  });

  it('parses NIP-36 contentWarning and adult namespaces in external touched.json payloads', () => {
    const parsed = parseExternalTouchedPayload(
      {
        protocol: 'touched.page/v1',
        generatedAt: '2026-12-01T00:00:00.000Z',
        profile: {
          handle: 'remote_peer',
          displayName: 'Remote Peer',
          bio: '',
          avatarUrl: null,
          spaceUrl: 'https://peer.example.com/@remote_peer',
          rssUrl: 'https://peer.example.com/@remote_peer/rss.xml',
          touchedJsonUrl: 'https://peer.example.com/@remote_peer/touched.json',
          tierLabels: { '5': 'S', '4': 'A', '3': 'B', '2': 'C', '1': 'D' },
        },
        reviews: [
          {
            id: 'r-nsfw',
            rating: 5,
            tierLabel: 'S',
            statusText: '',
            note: 'Marked with NIP-36 contentWarning.',
            updatedAt: '2026-12-01T00:00:00.000Z',
            contentWarning: 'nsfw',
            work: {
              publicId: 'w-nsfw',
              title: 'Adult Visual Novel',
              titlesI18n: {},
              category: 'game',
              coverUrl: 'https://peer.example.com/nsfw.jpg',
              workUrl: 'https://peer.example.com/works/w-nsfw',
              sources: [],
            },
          },
          {
            id: 'r-adult-ns',
            rating: 4,
            tierLabel: 'A',
            statusText: '',
            note: 'Inferred from erogamescape source.',
            updatedAt: '2026-12-01T00:00:00.000Z',
            work: {
              publicId: 'w-ero',
              title: 'Rance X',
              titlesI18n: {},
              category: 'game',
              coverUrl: 'https://peer.example.com/ero.jpg',
              workUrl: 'https://peer.example.com/works/w-ero',
              sources: [
                {
                  namespace: 'erogamescape',
                  externalId: '13119',
                  canonicalUrl: 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=13119',
                  label: 'erogamescape',
                },
              ],
            },
          },
          {
            id: 'r-safe',
            rating: 5,
            tierLabel: 'S',
            statusText: '',
            note: 'Safe classic.',
            updatedAt: '2026-12-01T00:00:00.000Z',
            work: {
              publicId: 'w-safe',
              title: 'Disco Elysium',
              titlesI18n: {},
              category: 'game',
              coverUrl: 'https://peer.example.com/safe.jpg',
              workUrl: 'https://peer.example.com/works/w-safe',
              sources: [],
            },
          },
        ],
        posts: [
          {
            id: 'p-nsfw',
            title: 'NSFW Post',
            summary: 'Adult essay.',
            url: 'https://peer.example.com/articles/p-nsfw',
            publishedAt: '2026-12-01T00:00:00.000Z',
            contentWarning: 'nsfw',
          },
          {
            id: 'p-safe',
            title: 'Safe Post',
            summary: 'Normal essay.',
            url: 'https://peer.example.com/articles/p-safe',
            publishedAt: '2026-12-01T00:00:00.000Z',
          },
        ],
      },
      'https://peer.example.com/@remote_peer/touched.json',
    );
    expect(parsed).not.toBeNull();
    expect(parsed!.reviews.find(r => r.id === 'r-nsfw')?.isNsfw).toBe(true);
    expect(parsed!.reviews.find(r => r.id === 'r-nsfw')?.contentWarning).toBe('nsfw');
    expect(parsed!.reviews.find(r => r.id === 'r-adult-ns')?.isNsfw).toBe(true);
    expect(parsed!.reviews.find(r => r.id === 'r-safe')?.isNsfw).toBeUndefined();
    expect(parsed!.posts.find(p => p.id === 'p-nsfw')?.isNsfw).toBe(true);
    expect(parsed!.posts.find(p => p.id === 'p-safe')?.isNsfw).toBeUndefined();
  });

  it('never applies raw unclipped filter:blur to bare micro/mini thumbnail <img> elements', async () => {
    // CSS invariant: zero bare unclipped thumbnail blur selectors
    expect(NSFW_CSS).not.toContain('.pn-list-thumb.is-nsfw-thumb-blur');
    expect(NSFW_CSS).not.toContain('.tp-add-work-thumb.is-nsfw-thumb-blur');
    expect(NSFW_CSS).not.toContain('.tp-work-picker-thumb.is-nsfw-thumb-blur');
    expect(NSFW_CSS).toContain('.tp-nsfw-mini-thumb');
    expect(NSFW_CSS).toContain('html[data-theme="light"] .tp-nsfw-mini-thumb');
    expect(NSFW_CSS).toContain('.tp-add-work-thumb-wrap.is-nsfw-thumb-blurred > img');
    expect(NSFW_CSS).toContain('.tp-work-picker-thumb-wrap.is-nsfw-thumb-blurred > img');

    const { app, cleanup } = createIsolatedWebApp('lin');
    try {
      seedNsfwWorkInStore(app);
      app.store.state.studiesByHandle.lin.articles.unshift({
        id: 'art-rance-x',
        workId: 'rance-x',
        workIds: ['rance-x'],
        userHandle: 'lin',
        userName: '林晚',
        title: '兰斯10 终章记录',
        summary: '群像剧本收束非常完整。',
        contentMarkdown: '群像剧本收束非常完整。',
        displayMode: 'full_text',
        visibility: 'public',
        allowComments: true,
        isNsfw: true,
        publishedAt: '2026-11-30',
        language: 'zh-CN',
        comments: [],
      });

      // PC Library sidebar in default blur mode: 20x20 NSFW row uses crisp frosted tile + monochrome eye-off SVG
      // and emits ZERO noisy [NSFW] pills on sidebar tree, right-stage hero, 相关随笔, or mobile cards
      const libHtml = await (await app.request('/@lin?tab=library')).text();
      const lib = parseDoc(libHtml, 'http://localhost/@lin?tab=library');
      try {
        const nsfwRow = lib.doc.querySelector('button[data-pn-work-select="rance-x"]') as HappyElement;
        expect(nsfwRow).not.toBeNull();
        const miniTile = nsfwRow.querySelector('.pn-list-thumb.tp-nsfw-mini-thumb[data-nsfw-mini-thumb="1"]');
        expect(miniTile).not.toBeNull();
        expect(miniTile?.querySelector('svg.tp-nsfw-mini-eye')).not.toBeNull();
        expect(nsfwRow.querySelector('img.pn-list-thumb')).toBeNull();
        expect(nsfwRow.querySelector('[data-nsfw-badge]')).toBeNull();
        expect(lib.doc.querySelector('img.pn-list-thumb.is-nsfw-thumb-blur')).toBeNull();
        expect(lib.doc.querySelector('#pn-stage-nsfw')).toBeNull();
        expect(lib.doc.querySelector('.pn-hero-meta-ribbon [data-nsfw-badge]')).toBeNull();
        expect(lib.doc.querySelector('#pn-stage-articles [data-nsfw-badge]')).toBeNull();
        expect(lib.doc.querySelector('.pn-mobile-card [data-nsfw-badge]')).toBeNull();
      } finally {
        lib.close();
      }

      // /works/:id hero keeps tier badge cleanly first (no boxy badge ahead of tier) and appends quiet muted NSFW text at end in blur mode
      const workBlurHtml = await (await app.request('/works/rance-x')).text();
      const wb = parseDoc(workBlurHtml, 'http://localhost/works/rance-x');
      try {
        const ribbon = wb.doc.querySelector('.emby-meta-ribbon') as HappyElement;
        expect(ribbon).not.toBeNull();
        expect(ribbon.querySelector('[data-nsfw-badge]')).toBeNull();
        expect(ribbon.firstElementChild?.classList.contains('np-ruby-badge')).toBe(true);
        const parts = Array.from(ribbon.querySelectorAll('.emby-meta-part')).map(el => el.textContent?.trim());
        expect(parts[parts.length - 1]).toBe('NSFW');
      } finally {
        wb.close();
      }

      // PC Blog sidebar in default blur mode: linked NSFW post row uses crisp frosted tile with zero boxy badge;
      // standalone coverless text-only NSFW post retains quiet muted marker in blur mode, omitted in show mode
      app.store.state.studiesByHandle.lin.articles.unshift({
        id: 'art-nsfw-text-only',
        workId: '',
        workIds: [],
        userHandle: 'lin',
        userName: '林晚',
        title: '纯文本成年向随笔',
        summary: '没有关联作品封面的纯文本随笔。',
        contentMarkdown: '没有关联作品封面的纯文本随笔。',
        displayMode: 'full_text',
        visibility: 'public',
        allowComments: true,
        isNsfw: true,
        publishedAt: '2026-11-30',
        language: 'zh-CN',
        comments: [],
      });
      const blogHtml = await (await app.request('/@lin?tab=blog')).text();
      const blog = parseDoc(blogHtml, 'http://localhost/@lin?tab=blog');
      try {
        const postRow = blog.doc.querySelector('a[data-blog-tree-item="art-rance-x"]') as HappyElement;
        expect(postRow).not.toBeNull();
        expect(postRow.querySelector('.pn-list-thumb.tp-nsfw-mini-thumb[data-nsfw-mini-thumb="1"] svg.tp-nsfw-mini-eye')).not.toBeNull();
        expect(postRow.querySelector('[data-nsfw-badge]')).toBeNull();
        expect(blog.doc.querySelector('img.pn-list-thumb.is-nsfw-thumb-blur')).toBeNull();
        // Cover-bearing NSFW post card does NOT duplicate [NSFW] badge next to title
        expect(blog.doc.querySelector('article[data-article-id="art-rance-x"] [data-nsfw-badge]')).toBeNull();
        // Coverless text-only NSFW post card keeps quiet muted marker in blur mode
        expect(blog.doc.querySelector('article[data-article-id="art-nsfw-text-only"] [data-nsfw-badge]')).not.toBeNull();
      } finally {
        blog.close();
      }

      // Writer work picker wraps blurred NSFW thumbnails inside clipped overflow:hidden frame
      // AND linking an NSFW work does NOT silently pre-check articles.is_nsfw
      const writerHtml = await (await app.request('/write?work=rance-x')).text();
      const wr = parseDoc(writerHtml, 'http://localhost/write?work=rance-x');
      try {
        const pickerBtn = wr.doc.querySelector('button[data-pick-work-id="rance-x"]') as HappyElement;
        expect(pickerBtn).not.toBeNull();
        const wrap = pickerBtn.querySelector('.tp-work-picker-thumb-wrap.is-nsfw-thumb-blurred');
        expect(wrap).not.toBeNull();
        expect(wrap?.querySelector('img.tp-work-picker-thumb[data-no-proxy="1"]')).not.toBeNull();
        expect(wr.doc.querySelector('img.tp-work-picker-thumb.is-nsfw-thumb-blur')).toBeNull();
        const nsfwCheckbox = wr.doc.querySelector('[data-writer-nsfw-toggle]') as HTMLInputElement;
        expect(nsfwCheckbox.checked).toBe(false);
        const suggestEl = wr.doc.querySelector('[data-writer-nsfw-suggest]') as HappyElement;
        expect(suggestEl.hasAttribute('hidden')).toBe(false);
      } finally {
        wr.close();
      }

      // Safe post linked to an NSFW work stays visible on Guest Home / with NSFW cover omitted
      const guestWebHome = createIsolatedWebApp(null);
      try {
        const { coverUrl: nsfwCov } = seedNsfwWorkInStore(guestWebHome.app);
        guestWebHome.app.store.state.studiesByHandle.lin.articles.unshift({
          id: 'art-safe-linked-rance', workId: 'rance-x', workIds: ['rance-x'], userHandle: 'lin', userName: '林晚',
          title: '战棋系统拆解（安全随笔）', summary: '只聊数值与机制。', contentMarkdown: '只聊数值与机制。',
          displayMode: 'full_text', visibility: 'public', allowComments: true, isNsfw: false,
          publishedAt: '2026-11-30', language: 'zh', comments: [],
        });
        const gHtml = await (await guestWebHome.app.request('/')).text();
        expect(gHtml).toContain('战棋系统拆解（安全随笔）');
        expect(gHtml).not.toContain(nsfwCov);
      } finally {
        guestWebHome.cleanup();
      }

      // When viewer chooses 'show', PC Library sidebar restores direct unblurred <img> and coverless/work views omit NSFW tags
      app.store.state.nsfwModeByHandle = { ...(app.store.state.nsfwModeByHandle || {}), lin: 'show' };
      const showLibHtml = await (await app.request('/@lin?tab=library')).text();
      const showLib = parseDoc(showLibHtml, 'http://localhost/@lin?tab=library');
      try {
        const nsfwRow = showLib.doc.querySelector('button[data-pn-work-select="rance-x"]') as HappyElement;
        expect(nsfwRow.querySelector('.tp-nsfw-mini-thumb')).toBeNull();
        expect(nsfwRow.querySelector('img.pn-list-thumb[data-no-proxy="1"]')).not.toBeNull();
        expect(showLib.doc.querySelector('[data-nsfw-badge]')).toBeNull();
      } finally {
        showLib.close();
      }
      const showBlogHtml = await (await app.request('/@lin?tab=blog')).text();
      const sb = parseDoc(showBlogHtml, 'http://localhost/@lin?tab=blog');
      try {
        expect(sb.doc.querySelector('[data-nsfw-badge]')).toBeNull();
      } finally {
        sb.close();
      }
      const showWorkHtml = await (await app.request('/works/rance-x')).text();
      const sw = parseDoc(showWorkHtml, 'http://localhost/works/rance-x');
      try {
        const parts = Array.from(sw.doc.querySelectorAll('.emby-meta-ribbon .emby-meta-part')).map(el => el.textContent?.trim());
        expect(parts).not.toContain('NSFW');
      } finally {
        sw.close();
      }
    } finally {
      cleanup();
    }
  });
});
