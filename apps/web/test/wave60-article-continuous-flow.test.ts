import { afterEach, describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { getAppJsPath } from '../src/assets.js';

const HTML_HEADERS = { accept: 'text/html' };

interface TestWindowApi {
  __tpScrollToArticleSection?: (section: 'article' | 'comments', opts?: Record<string, unknown>) => boolean;
  __tpSyncArticleScrollSpy?: () => void;
  __tpTeardownArticleScrollSpy?: () => void;
  __tpSoftNavigate?: (url: string, opts?: Record<string, unknown>) => Promise<boolean>;
  __tpLoadTiptapModule?: () => Promise<unknown>;
}

async function waitMs(ms: number) {
  await new Promise(resolve => setTimeout(resolve, ms));
}

function inlineAppScript(html: string, appJs: string): string {
  return html.replace(`<script src="${getAppJsPath()}" defer></script>`, `<script>${appJs}</script>`);
}

function createMockScrollEnv(
  win: Window,
  opts: {
    width?: number;
    height?: number;
    scrollHeight?: number;
    commentsDocTop?: number;
    headerHeight?: number;
    reducedMotion?: boolean;
  } = {},
) {
  const width = opts.width ?? 360;
  const height = opts.height ?? 700;
  const scrollHeight = opts.scrollHeight ?? 2400;
  const commentsDocTop = opts.commentsDocTop ?? 1400;
  const headerHeight = opts.headerHeight ?? (width > 768 ? 62 : 0);
  let currentScrollY = 0;
  const scrollCalls: Array<{ top: number; behavior?: string }> = [];
  const ioInstances: Array<{ observed: Element[]; disconnected: boolean; trigger: () => void }> = [];

  Object.defineProperty(win, 'innerWidth', { value: width, configurable: true });
  Object.defineProperty(win, 'innerHeight', { value: height, configurable: true });
  Object.defineProperty(win, 'scrollY', {
    get: () => currentScrollY,
    configurable: true,
  });
  Object.defineProperty(win.document.documentElement, 'scrollHeight', {
    get: () => scrollHeight,
    configurable: true,
  });
  Object.defineProperty(win.document.documentElement, 'clientHeight', {
    get: () => height,
    configurable: true,
  });

  if (opts.reducedMotion !== undefined) {
    win.matchMedia = ((q: string) => ({
      matches: q.includes('prefers-reduced-motion') ? Boolean(opts.reducedMotion) : false,
      media: q,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof win.matchMedia;
  }

  win.scrollTo = ((arg1: unknown, arg2?: unknown) => {
    if (typeof arg1 === 'object' && arg1 !== null) {
      const o = arg1 as { top?: number; behavior?: string };
      const nextTop = Math.max(0, Number(o.top ?? 0) || 0);
      scrollCalls.push({ top: nextTop, behavior: o.behavior });
      currentScrollY = nextTop;
    } else {
      const nextTop = Math.max(0, Number(arg2 ?? 0) || 0);
      scrollCalls.push({ top: nextTop, behavior: 'auto' });
      currentScrollY = nextTop;
    }
  }) as typeof win.scrollTo;

  class MockIntersectionObserver {
    private cb: IntersectionObserverCallback;
    private record: { observed: Element[]; disconnected: boolean; trigger: () => void };
    constructor(cb: IntersectionObserverCallback) {
      this.cb = cb;
      this.record = {
        observed: [],
        disconnected: false,
        trigger: () => this.cb([], this as unknown as IntersectionObserver),
      };
      ioInstances.push(this.record);
    }
    observe(el: Element) {
      this.record.observed.push(el);
    }
    unobserve() {}
    disconnect() {
      this.record.disconnected = true;
    }
    takeRecords() {
      return [];
    }
  }
  (win as unknown as Record<string, unknown>).IntersectionObserver = MockIntersectionObserver;

  const patchRects = () => {
    const commentsEl = win.document.getElementById('comments');
    if (commentsEl) {
      commentsEl.getBoundingClientRect = () =>
        ({
          top: commentsDocTop - currentScrollY,
          bottom: commentsDocTop - currentScrollY + 700,
          left: 0,
          right: width,
          width,
          height: 700,
          x: 0,
          y: commentsDocTop - currentScrollY,
          toJSON: () => ({}),
        }) as DOMRect;
    }
    const header = win.document.querySelector('.site-header');
    if (header) {
      header.getBoundingClientRect = () =>
        ({
          top: 0,
          bottom: headerHeight,
          left: 0,
          right: width,
          width,
          height: headerHeight,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect;
    }
  };

  return {
    getScrollY: () => currentScrollY,
    setScrollY: (y: number) => {
      currentScrollY = Math.max(0, y);
    },
    scrollCalls,
    ioInstances,
    patchRects,
  };
}

describe('Wave 60 — Continuous Post Reading Flow + Scroll-Spy 正文 | 回复 Liquid-Glass Pill', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders continuous single-page reading flow (body + reaction + author card + #comments visible simultaneously) with clean CSS contracts', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const art = app.store.studyFor('lin').articles[0]!;
    art.allowComments = true;
    art.comments = [
      { id: 'c-flow-1', authorHandle: 'haruka', authorName: '遥', content: '顺着正文滑下来直接看到评论区很舒服。', createdAt: '2026-12-06 09:00' },
    ];

    const html = await (await app.request(`/articles/${art.id}?hl=zh-CN`, { headers: HTML_HEADERS })).text();
    expect(html).not.toContain('src="/tiptap-editor.js"');
    const win = new Window({ url: `http://localhost/articles/${art.id}` });
    try {
      win.document.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ''));
      const doc = win.document;

      expect(doc.querySelector('[data-article-reader-flow="with-comments"]')).not.toBeNull();
      expect(doc.querySelector('[data-np-tab-panel="article"]')).toBeNull();
      expect(doc.querySelector('[data-np-tab-panel="comments"]')).toBeNull();
      expect(doc.querySelector('[data-comments-context-card]')).toBeNull();

      // Exact continuous reading order inside .essay-reader-main
      const main = doc.querySelector('.essay-reader-main')!;
      const bodyEl = main.querySelector('[data-essay-body]')!;
      const reactionEl = main.querySelector('[data-article-reader-reaction]')!;
      const authorCard = main.querySelector('.essay-author-card')!;
      const commentsEl = main.querySelector('#comments.tp-article-comments-section')!;
      expect(bodyEl).not.toBeNull();
      expect(reactionEl).not.toBeNull();
      expect(authorCard).not.toBeNull();
      expect(commentsEl).not.toBeNull();
      expect(Boolean(bodyEl.compareDocumentPosition(reactionEl) & 4)).toBe(true);
      expect(Boolean(reactionEl.compareDocumentPosition(authorCard) & 4)).toBe(true);
      expect(Boolean(authorCard.compareDocumentPosition(commentsEl) & 4)).toBe(true);

      // Liquid-Glass Pill uses in-page anchor links with aria-current="location"
      const postPill = doc.querySelector('.header-space-tabs [data-article-section-link="article"]')!;
      const replyPill = doc.querySelector('.header-space-tabs [data-article-section-link="comments"]')!;
      expect(postPill.getAttribute('href')).toBe('#essay-top');
      expect(replyPill.getAttribute('href')).toBe('#comments');
      expect(postPill.classList.contains('is-active')).toBe(true);
      expect(postPill.getAttribute('aria-current')).toBe('location');
      expect(replyPill.classList.contains('is-active')).toBe(false);
      expect(replyPill.hasAttribute('aria-current')).toBe(false);
      expect(replyPill.querySelector('.np-tab-count')?.textContent?.trim()).toBe('1');

      // Inline reply jump button next to heart like button
      const inlineReplyJump = doc.querySelector('[data-article-reader-reaction] [data-article-reply-jump]')!;
      expect(inlineReplyJump).not.toBeNull();
      expect(inlineReplyJump.getAttribute('href')).toBe('#comments');
      expect(inlineReplyJump.getAttribute('data-article-section-link')).toBe('comments');
    } finally {
      await win.happyDOM.close();
    }

    // CSS contracts: mobile order: 5, flush author-card divider, scroll-margin-top for sticky header & mobile safe-top
    expect(GLOBAL_STUDY_CSS).toContain('.essay-reader-main > .tp-article-comments-section');
    expect(GLOBAL_STUDY_CSS).toContain('order: 5');
    expect(GLOBAL_STUDY_CSS).toContain('.essay-author-card + .tp-article-comments-section');
    expect(GLOBAL_STUDY_CSS).toContain('scroll-margin-top: calc(62px + 20px)');
    expect(GLOBAL_STUDY_CSS).toContain('scroll-margin-top: calc(var(--tp-safe-top, env(safe-area-inset-top, 0px)) + 16px)');
    expect(GLOBAL_STUDY_CSS).not.toContain('.tp-comments-context-card');

    // allowComments: false omits header pill, #comments, and inline reply jump cleanly
    art.allowComments = false;
    const disabledHtml = await (await app.request(`/articles/${art.id}?hl=zh-CN`, { headers: HTML_HEADERS })).text();
    const disWin = new Window({ url: `http://localhost/articles/${art.id}` });
    try {
      disWin.document.write(disabledHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ''));
      expect(disWin.document.querySelector('[data-article-reader-flow="comments-off"]')).not.toBeNull();
      expect(disWin.document.querySelector('.header-space-tabs')).toBeNull();
      expect(disWin.document.getElementById('comments')).toBeNull();
      expect(disWin.document.querySelector('[data-article-reply-jump]')).toBeNull();
      expect(disWin.document.querySelector('[data-comment-policy]')).not.toBeNull();
    } finally {
      await disWin.happyDOM.close();
    }
  });

  it('auto-highlights 正文 <-> 回复 via Scroll-Spy, supports smooth pill jump + click-lock + replaceState, and keeps /tiptap-editor.js lazy', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const art = app.store.studyFor('lin').articles[0]!;
    art.allowComments = true;
    art.comments = [
      { id: 'c-spy-1', authorHandle: 'haruka', authorName: '遥', content: '评论内容。', createdAt: '2026-12-06 09:00' },
    ];
    const appJs = await (await app.request(getAppJsPath())).text();
    const rawHtml = await (await app.request(`/articles/${art.id}?hl=zh-CN`, { headers: HTML_HEADERS })).text();

    const win = new Window({ url: `http://localhost/articles/${art.id}`, width: 1440, height: 900 });
    try {
      const env = createMockScrollEnv(win, { width: 1440, height: 900, scrollHeight: 2600, commentsDocTop: 1500, headerHeight: 62 });
      const tiptapLoadSpy = vi.fn(async () => ({}));
      (win as unknown as TestWindowApi).__tpLoadTiptapModule = tiptapLoadSpy;
      const pushStateSpy = vi.spyOn(win.history, 'pushState');
      const replaceStateSpy = vi.spyOn(win.history, 'replaceState');

      win.document.write(inlineAppScript(rawHtml, appJs));
      win.document.close();
      env.patchRects();
      await waitMs(35);

      const doc = win.document;
      const postBtn = doc.querySelector('.header-space-tabs [data-article-section-link="article"]') as HTMLElement;
      const replyBtn = doc.querySelector('.header-space-tabs [data-article-section-link="comments"]') as HTMLElement;
      const winApi = win as unknown as TestWindowApi;

      // At y = 0: 正文 active, 0 Tiptap loads
      expect(postBtn.classList.contains('is-active')).toBe(true);
      expect(postBtn.getAttribute('aria-current')).toBe('location');
      expect(replyBtn.classList.contains('is-active')).toBe(false);
      expect(tiptapLoadSpy).toHaveBeenCalledTimes(0);

      // Naturally scroll down past author card into #comments (commentsRect.top = 1500 - 1250 = 250 <= 900*0.42 = 378)
      env.setScrollY(1250);
      win.dispatchEvent(new win.Event('scroll'));
      await waitMs(30);
      expect(replyBtn.classList.contains('is-active')).toBe(true);
      expect(replyBtn.getAttribute('aria-current')).toBe('location');
      expect(postBtn.classList.contains('is-active')).toBe(false);
      expect(postBtn.hasAttribute('aria-current')).toBe(false);
      // Passive scrolling does NOT trigger lazy Tiptap load
      expect(tiptapLoadSpy).toHaveBeenCalledTimes(0);

      // Scroll back up into post body (commentsRect.top = 1500 - 400 = 1100 > 900*0.48)
      env.setScrollY(400);
      win.dispatchEvent(new win.Event('scroll'));
      await waitMs(30);
      expect(postBtn.classList.contains('is-active')).toBe(true);
      expect(replyBtn.classList.contains('is-active')).toBe(false);

      // Click 回复 pill -> smooth scroll to commentsDocTop - (62 + 20) = 1418, replaceState #comments (no pushState)
      pushStateSpy.mockClear();
      replaceStateSpy.mockClear();
      replyBtn.click();
      expect(replyBtn.classList.contains('is-active')).toBe(true);
      expect(env.scrollCalls[env.scrollCalls.length - 1]).toEqual({ top: 1418, behavior: 'smooth' });
      expect(win.location.hash).toBe('#comments');
      expect(pushStateSpy).not.toHaveBeenCalled();
      expect(replaceStateSpy).toHaveBeenCalled();

      // Click-lock prevents mid-scroll flicker back to 正文 while smooth scroll passes intermediate y = 300
      env.setScrollY(300);
      winApi.__tpSyncArticleScrollSpy?.();
      expect(replyBtn.classList.contains('is-active')).toBe(true);

      // Manual wheel input immediately cancels click-lock so real user scroll wins
      win.dispatchEvent(new win.Event('wheel'));
      winApi.__tpSyncArticleScrollSpy?.();
      expect(postBtn.classList.contains('is-active')).toBe(true);

      // Click 正文 pill -> smooth scroll to top (0) & clean URL hash
      replyBtn.click();
      expect(replyBtn.classList.contains('is-active')).toBe(true);
      postBtn.click();
      expect(postBtn.classList.contains('is-active')).toBe(true);
      expect(env.scrollCalls[env.scrollCalls.length - 1]).toEqual({ top: 0, behavior: 'smooth' });
      expect(win.location.hash).toBe('');

      // Inline 回复 button next to heart like button smoothly scrolls to #comments AND focuses composer (triggering Tiptap intent)
      const inlineJump = doc.querySelector('[data-article-reply-jump]') as HTMLElement;
      inlineJump.click();
      expect(replyBtn.classList.contains('is-active')).toBe(true);
      await waitMs(400);
      expect(tiptapLoadSpy.mock.calls.length).toBeGreaterThanOrEqual(1);
    } finally {
      await win.happyDOM.close();
    }
  });

  it('lands at #comments on ?tab=comments / #comments deep links, highlights #comment-<id>, and tears down cleanly on Soft-Nav', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const art = app.store.studyFor('lin').articles[0]!;
    art.allowComments = true;
    art.comments = [
      { id: 'c-deep-42', authorHandle: 'haruka', authorName: '遥', content: '通知直达这条评论。', createdAt: '2026-12-06 10:00' },
    ];
    const appJs = await (await app.request(getAppJsPath())).text();

    // 1. Direct visit to ?tab=comments lands scrolled to #comments with 回复 pill active
    const tabHtml = await (await app.request(`/articles/${art.id}?tab=comments&hl=zh-CN`, { headers: HTML_HEADERS })).text();
    const tabWin = new Window({ url: `http://localhost/articles/${art.id}?tab=comments`, width: 360, height: 700 });
    try {
      const env = createMockScrollEnv(tabWin, { width: 360, height: 700, scrollHeight: 2200, commentsDocTop: 1200, headerHeight: 0 });
      tabWin.document.write(inlineAppScript(tabHtml, appJs));
      tabWin.document.close();
      env.patchRects();
      await waitMs(40);

      expect(tabWin.document.querySelector('.header-space-tabs [data-article-section-link="comments"]')?.classList.contains('is-active')).toBe(true);
      expect(env.getScrollY()).toBeGreaterThan(1000);
      expect(env.ioInstances.length).toBeGreaterThanOrEqual(1);
      expect(env.ioInstances[env.ioInstances.length - 1]!.disconnected).toBe(false);

      // Soft-Nav away to /@lin?tab=blog -> disconnects IntersectionObserver cleanly
      const blogHtml = await (await app.request('/@lin?tab=blog', { headers: HTML_HEADERS })).text();
      tabWin.fetch = vi.fn(async () => new Response(blogHtml, { status: 200, headers: { 'content-type': 'text/html' } })) as unknown as typeof tabWin.fetch;
      const navigated = await (tabWin as unknown as TestWindowApi).__tpSoftNavigate?.('/@lin?tab=blog', { mode: 'push' });
      expect(navigated).toBe(true);
      expect(env.ioInstances.every(io => io.disconnected)).toBe(true);
    } finally {
      await tabWin.happyDOM.close();
    }

    // 2. Direct visit to #comment-c-deep-42 keeps body visible, activates 回复 pill, and highlights target comment
    const hashHtml = await (await app.request(`/articles/${art.id}?hl=zh-CN`, { headers: HTML_HEADERS })).text();
    const hashWin = new Window({ url: `http://localhost/articles/${art.id}#comment-c-deep-42`, width: 360, height: 700 });
    try {
      const env = createMockScrollEnv(hashWin, { width: 360, height: 700, scrollHeight: 2200, commentsDocTop: 1200, headerHeight: 0 });
      hashWin.document.write(inlineAppScript(hashHtml, appJs));
      hashWin.document.close();
      env.patchRects();
      await waitMs(50);

      expect(hashWin.document.querySelector('[data-essay-body]')).not.toBeNull();
      expect(hashWin.document.querySelector('.header-space-tabs [data-article-section-link="comments"]')?.classList.contains('is-active')).toBe(true);
      expect(hashWin.document.getElementById('comment-c-deep-42')?.classList.contains('is-comment-highlighted')).toBe(true);
    } finally {
      await hashWin.happyDOM.close();
    }
  });

  it('Outcome 3: renders unified single-card Apple-Music/Linear audio preview (inline 曲目 N, 3px scrub rail, 36px solid play btn, thin scrollbar, 3-bar equalizer, conditional footer)', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const appJs = await (await app.request(getAppJsPath())).text();

    // 1. CSS craft invariants
    expect(GLOBAL_STUDY_CSS).toContain('.tp-audio-preview.is-card-open .tp-ap-card');
    expect(GLOBAL_STUDY_CSS).toContain('width: 36px; height: 36px;');
    expect(GLOBAL_STUDY_CSS).toContain('height: 3px;');
    expect(GLOBAL_STUDY_CSS).toContain('height: 4.5px;');
    expect(GLOBAL_STUDY_CSS).toContain('max-height: 340px;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-ap-tracklist::-webkit-scrollbar-button { display: none; width: 0; height: 0; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-audio-preview.is-playing .tp-ap-track-row.is-active .tp-ap-eq');
    expect(GLOBAL_STUDY_CSS).toContain('rgba(37, 99, 235, 0.065)');
    expect(GLOBAL_STUDY_CSS).toContain('rgba(96, 165, 250, 0.10)');

    // 2. Create 8-track EP audio work with Apple Music + Spotify + NetEase
    const epWork = {
      id: 'one-last-kiss-ep',
      primaryTitle: 'One Last Kiss',
      titlesI18n: { en: ['One Last Kiss'], ja: ['One Last Kiss'], 'zh-CN': ['One Last Kiss'] },
      category: 'audio' as const,
      subtype: 'ep',
      releaseYear: 2021,
      creatorText: '宇多田ヒカル',
      ratingAverage: '5.0',
      ratingCount: 1,
      sourceRefs: [
        { namespace: 'applemusic', externalId: '1554844612', canonicalUrl: 'https://music.apple.com/album/one-last-kiss/1554844612', label: 'Apple Music' },
        { namespace: 'spotify', externalId: 'album/4s4d8a1b2c3d4e5f6g7h8i', canonicalUrl: 'https://open.spotify.com/album/4s4d8a1b2c3d4e5f6g7h8i', label: 'Spotify' },
        { namespace: 'netease', externalId: 'album/12345678', canonicalUrl: 'https://music.163.com/#/album?id=12345678', label: 'NetEase' },
      ],
      topicTags: [],
      impressions: [],
      articles: [],
    };
    app.store.state.works[epWork.id] = epWork;

    // Work without external embed providers must NOT render .tp-ap-footer
    const noEmbedWork = {
      ...epWork,
      id: 'apple-only-ep',
      sourceRefs: [
        { namespace: 'applemusic', externalId: '1554844612', canonicalUrl: 'https://music.apple.com/album/one-last-kiss/1554844612', label: 'Apple Music' },
      ],
    };
    app.store.state.works[noEmbedWork.id] = noEmbedWork;

    const noEmbedHtml = await (await app.request(`/works/${noEmbedWork.id}?hl=zh-CN`, { headers: HTML_HEADERS })).text();
    expect(noEmbedHtml).not.toContain('data-ap-footer');

    const epHtml = await (await app.request(`/works/${epWork.id}?hl=zh-CN`, { headers: HTML_HEADERS })).text();
    const win = new Window({ url: `http://localhost/works/${epWork.id}`, width: 1440, height: 1200 });
    try {
      class MockAudio {
        src = '';
        preload = '';
        paused = true;
        currentTime = 0;
        duration = 30;
        private listeners = new Map<string, Array<() => void>>();
        addEventListener(ev: string, fn: () => void) {
          const arr = this.listeners.get(ev) ?? [];
          arr.push(fn);
          this.listeners.set(ev, arr);
        }
        emit(ev: string) {
          for (const fn of this.listeners.get(ev) ?? []) fn();
        }
        removeAttribute(n: string) {
          if (n === 'src') this.src = '';
        }
        load() {}
        play() {
          this.paused = false;
          this.emit('play');
          this.emit('loadedmetadata');
          return Promise.resolve();
        }
        pause() {
          this.paused = true;
          this.emit('pause');
        }
      }
      Object.defineProperty(win, 'Audio', { value: MockAudio, configurable: true });
      win.fetch = vi.fn(async () =>
        Response.json({
          resultCount: 8,
          results: Array.from({ length: 8 }, (_, idx) => ({
            wrapperType: 'track',
            trackNumber: idx + 1,
            trackName: idx === 0 ? 'One Last Kiss' : `Track ${idx + 1}`,
            artistName: '宇多田ヒカル',
            trackTimeMillis: 240000 + idx * 12000,
            previewUrl: `https://audio-ssl.itunes.apple.com/ep-track-${idx + 1}.m4a`,
          })),
        }),
      ) as unknown as typeof win.fetch;

      win.document.write(inlineAppScript(epHtml, appJs));
      win.document.close();
      await waitMs(30);

      const doc = win.document;
      const root = doc.querySelector('[data-audio-preview]') as HTMLElement;
      const card = root.querySelector('[data-ap-card]') as HTMLElement;
      expect(card).not.toBeNull();
      expect(root.classList.contains('is-card-open')).toBe(false);
      // Inline 曲目 N button sits INSIDE [data-ap-bar] inside [data-ap-card], NOT disconnected in [data-ap-actions]
      expect(card.querySelector('[data-ap-bar] [data-ap-tracks-toggle]')).not.toBeNull();
      expect(root.querySelector('[data-ap-actions] [data-ap-tracks-toggle]')).toBeNull();
      expect(card.querySelector('[data-ap-footer] [data-ap-embed-toggle="spotify"]')).not.toBeNull();
      expect(card.querySelector('[data-ap-footer] [data-ap-embed-toggle="netease"]')).not.toBeNull();

      // Click start -> opens unified card, marks is-playing, shows inline 曲目 8
      (root.querySelector('[data-ap-start]') as HTMLElement).click();
      await waitMs(40);
      expect(root.classList.contains('is-card-open')).toBe(true);
      expect(root.classList.contains('is-playing')).toBe(true);
      const tracksBtn = card.querySelector('[data-ap-bar] [data-ap-tracks-toggle]') as HTMLElement;
      expect(tracksBtn.hidden).toBe(false);
      expect(tracksBtn.textContent?.trim()).toBe('曲目 8');

      // Expand tracklist -> 8 rows inside same card, row 0 active with 3-bar equalizer markup
      tracksBtn.click();
      const rows = card.querySelectorAll('[data-ap-tracklist] [data-ap-track-idx]');
      expect(rows.length).toBe(8);
      expect(rows[0]?.classList.contains('is-active')).toBe(true);
      expect(rows[0]?.querySelectorAll('.tp-ap-eq i').length).toBe(3);

      // Keyboard ArrowRight on scrub rail seeks +5s cleanly
      const scrub = card.querySelector('[data-ap-scrub]') as HTMLElement;
      scrub.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
      expect(scrub.getAttribute('aria-valuenow')).toBe('5');
      expect(card.querySelector('[data-ap-time]')?.textContent).toBe('0:05 / 0:30');
    } finally {
      await win.happyDOM.close();
    }
  });
});
