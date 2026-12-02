import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { classifySoftNavRoute, isSoftNavSameDocHashJump } from '../src/client/soft-nav-routes.js';
import { buildSoftNavSkeletonHtml, SOFT_NAV_SKELETON_TEMPLATES } from '../src/client/soft-nav-skeletons.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave-c-soft-nav-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

class FakeWebSocket {
  static instances: FakeWebSocket[] = [];
  url: string;
  readyState = 0;
  listeners = new Map<string, Array<(ev: unknown) => void>>();
  closedCode: number | null = null;
  closedReason = '';

  constructor(url: string) {
    this.url = url;
    FakeWebSocket.instances.push(this);
    queueMicrotask(() => {
      if (this.readyState === 0) {
        this.readyState = 1;
        this.emit('open', {});
      }
    });
  }

  addEventListener(type: string, fn: (ev: unknown) => void) {
    const list = this.listeners.get(type) ?? [];
    list.push(fn);
    this.listeners.set(type, list);
  }

  emit(type: string, ev: unknown) {
    for (const fn of this.listeners.get(type) ?? []) fn(ev);
  }

  sendMessage(payload: Record<string, unknown>) {
    this.emit('message', { data: JSON.stringify(payload) });
  }

  close(code = 1000, reason = '') {
    this.closedCode = code;
    this.closedReason = reason;
    this.readyState = 3;
    this.emit('close', { code, reason });
  }
}

async function waitMs(ms = 35) {
  await new Promise(resolve => setTimeout(resolve, ms));
}

describe('Wave C — Soft-Nav Shell (Allowlist, Prefetch, 45ms Skeletons, Lifecycle & Mobile EN Polish)', () => {
  it('enforces strict route allowlist, hard denylist, same-doc hash bypass, and CSS craft tokens', () => {
    const origin = 'https://touched.page';

    // Eligible routes (all 8 kinds)
    expect(classifySoftNavRoute('/', origin)).toBe('discover');
    expect(classifySoftNavRoute('/?tab=following', origin)).toBe('discover');
    expect(classifySoftNavRoute('/works/search?q=disco', origin)).toBe('discover');
    expect(classifySoftNavRoute('/@ukiyo-dev', origin)).toBe('space-profile');
    expect(classifySoftNavRoute('/@ukiyo-dev?tab=me', origin)).toBe('space-profile');
    expect(classifySoftNavRoute('/@ukiyo-dev?tab=blog', origin)).toBe('space-blog');
    expect(classifySoftNavRoute('/@ukiyo-dev?tab=library', origin)).toBe('space-library');
    expect(classifySoftNavRoute('/works/uhhkb7gq', origin)).toBe('work');
    expect(classifySoftNavRoute('/articles/z3kyta7c', origin)).toBe('article');
    expect(classifySoftNavRoute('/t/rpdyctsk', origin)).toBe('topic');
    expect(classifySoftNavRoute('/@ukiyo-dev/topics/rpdyctsk', origin)).toBe('topic');
    expect(classifySoftNavRoute('/settings', origin)).toBe('settings');
    expect(classifySoftNavRoute('/settings#settings-account', origin)).toBe('settings');

    // Personal Node root classifies as Personal Space
    expect(classifySoftNavRoute('/', origin, { isPersonalNode: true })).toBe('space-profile');
    expect(classifySoftNavRoute('/?tab=blog', origin, { isPersonalNode: true })).toBe('space-blog');
    expect(classifySoftNavRoute('/?tab=library', origin, { isPersonalNode: true })).toBe('space-library');

    // Hard bypass denylist
    const bypassed = [
      '/login',
      '/logout',
      '/signup',
      '/onboarding',
      '/auth/github',
      '/api/discover/feed',
      '/docs',
      '/docs/guide',
      '/write',
      '/share',
      '/@ukiyo-dev/blog/new',
      '/@ukiyo-dev/works/uhhkb7gq/edit',
      '/@ukiyo-dev/topics/rpdyctsk/edit',
      '/@ukiyo-dev/topics/new',
      '/@ukiyo-dev/poster',
      '/@ukiyo-dev/rss.xml',
      '/@ukiyo-dev/touched.json',
      '/extension.zip',
      '/?hl=en',
      '/@ukiyo-dev?tab=library&view=tiermaker',
      '/?theme=light',
      '/works/create',
      '/guidelines',
      'https://other.example/works/uhhkb7gq',
      'mailto:test@example.com',
      'javascript:void(0)',
    ];
    for (const url of bypassed) {
      expect(classifySoftNavRoute(url, origin), `expected bypass for ${url}`).toBeNull();
    }

    expect(
      isSoftNavSameDocHashJump(new URL('https://touched.page/settings#settings-keys'), new URL('https://touched.page/settings')),
    ).toBe(true);
    expect(
      isSoftNavSameDocHashJump(new URL('https://touched.page/settings#settings-keys'), new URL('https://touched.page/')),
    ).toBe(false);

    // All 8 route skeletons exist & CSS defines Dark + Light + reduced-motion + mobile EN NSFW polish
    const kinds = Object.keys(SOFT_NAV_SKELETON_TEMPLATES) as Array<keyof typeof SOFT_NAV_SKELETON_TEMPLATES>;
    expect(kinds).toHaveLength(8);
    for (const k of kinds) {
      expect(buildSoftNavSkeletonHtml(k)).toContain(`data-soft-nav-skeleton="${k}"`);
    }
    expect(GLOBAL_STUDY_CSS).toContain('--tp-skel-base: #19191F');
    expect(GLOBAL_STUDY_CSS).toContain('--tp-skel-base: #E6EAF1');
    expect(GLOBAL_STUDY_CSS).toContain('tpSoftNavEnter 130ms');
    expect(GLOBAL_STUDY_CSS).toContain('prefers-reduced-motion: reduce');
    expect(GLOBAL_STUDY_CSS).toContain('@media (max-width: 480px)');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-settings-shell .tp-nsfw-segmented:not(.is-cols-2) .tp-nsfw-seg-btn');
  });

  it('deduplicates pointerdown prefetch + click (zero double HTTP), respects saveData, and invalidates on mutations', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const homeHtml = await (await app.request('/')).text();
      const workHtml = await (await app.request('/works/disco-elysium')).text();
      const win = new Window({ url: 'http://localhost/' });
      try {
        win.document.write(homeHtml);
        win.document.close();
        await waitMs(20);

        const doc = win.document;
        const softNav = (win as unknown as {
          __tpSoftNav: { getCacheSize: () => number; clearCache: () => void };
          __tpAppShellSentinel?: string;
        });
        softNav.__tpAppShellSentinel = 'alive';

        let resolveWork!: (res: Response) => void;
        const fetchSpy = vi.fn((input: string, init?: RequestInit) => {
          expect(input).toBe('/works/disco-elysium');
          expect((init?.headers as Record<string, string>)['X-Touched-Soft-Nav']).toBe('1');
          return new Promise<Response>(resolve => {
            resolveWork = resolve;
          });
        });
        win.fetch = fetchSpy as unknown as typeof win.fetch;

        const workLink = doc.createElement('a');
        workLink.setAttribute('href', '/works/disco-elysium');
        doc.body.appendChild(workLink);

        // 1. pointerdown prefetches in background
        workLink.dispatchEvent(new win.Event('pointerdown', { bubbles: true }));
        expect(fetchSpy).toHaveBeenCalledTimes(1);
        expect(softNav.__tpSoftNav.getCacheSize()).toBe(1);

        // 2. Resolve prefetch before click -> instant swap with ZERO duplicate fetch and ZERO skeleton flash
        resolveWork(new Response(workHtml, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }));
        await waitMs(15);

        workLink.click();
        await waitMs(20);

        expect(fetchSpy).toHaveBeenCalledTimes(1);
        expect(win.location.pathname).toBe('/works/disco-elysium');
        expect(softNav.__tpAppShellSentinel).toBe('alive');
        expect(doc.querySelector('[data-work-reviews-region]')).not.toBeNull();
        expect(doc.querySelector('[data-soft-nav-skeleton]')).toBeNull();

        // 3. Mutation (POST form submit) invalidates prefetch cache
        const form = doc.createElement('form');
        form.setAttribute('method', 'POST');
        form.addEventListener('submit', ev => ev.preventDefault());
        doc.body.appendChild(form);
        form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
        expect(softNav.__tpSoftNav.getCacheSize()).toBe(0);

        // 4. saveData = true skips pointerdown prefetch
        Object.defineProperty(win.navigator, 'connection', { value: { saveData: true }, configurable: true });
        const settingsLink = doc.createElement('a');
        settingsLink.setAttribute('href', '/settings');
        doc.body.appendChild(settingsLink);
        settingsLink.dispatchEvent(new win.Event('pointerdown', { bubbles: true }));
        expect(fetchSpy).toHaveBeenCalledTimes(1);
        expect(softNav.__tpSoftNav.getCacheSize()).toBe(0);
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('renders 45ms route-matched skeleton on slow fetch, cancels superseded request via AbortController, and falls back on non-eligible redirect', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const homeHtml = await (await app.request('/')).text();
      const settingsHtml = await (await app.request('/settings')).text();
      const win = new Window({ url: 'http://localhost/' });
      try {
        win.document.write(homeHtml);
        win.document.close();
        await waitMs(20);
        const doc = win.document;

        const signals: Array<AbortSignal | undefined> = [];
        const resolvers = new Map<string, (res: Response) => void>();
        win.fetch = vi.fn((input: string, init?: RequestInit) => {
          signals.push(init?.signal ?? undefined);
          return new Promise<Response>(resolve => {
            resolvers.set(String(input), resolve);
          });
        }) as unknown as typeof win.fetch;

        const linkWork = doc.createElement('a');
        linkWork.setAttribute('href', '/works/disco-elysium');
        const linkSettings = doc.createElement('a');
        linkSettings.setAttribute('href', '/settings');
        doc.body.append(linkWork, linkSettings);

        // Click A from scrollY=515 -> wait 65ms (> 45ms) -> work skeleton shown & resets scroll to 0, yet outgoingScrollY=515 is saved!
        Object.defineProperty(win, 'scrollY', { value: 515, configurable: true });
        const replaceSpy = vi.spyOn(win.history, 'replaceState');
        linkWork.click();
        await waitMs(65);
        expect(doc.querySelector('main.page-container')?.getAttribute('aria-busy')).toBe('true');
        expect(doc.querySelector('[data-soft-nav-skeleton="work"]')).not.toBeNull();

        // Rapidly click B before A resolves -> A's AbortController is aborted!
        Object.defineProperty(win, 'scrollY', { value: 640, configurable: true });
        linkSettings.click();
        expect(signals[0]?.aborted).toBe(true);
        await waitMs(65);
        expect(doc.querySelector('[data-soft-nav-skeleton="settings"]')).not.toBeNull();

        // Resolve B -> swaps to /settings cleanly and saved outgoing scrollY=640 into history state!
        resolvers.get('/settings')?.(
          new Response(settingsHtml, { status: 200, headers: { 'content-type': 'text/html' } }),
        );
        await waitMs(25);
        expect(replaceSpy).toHaveBeenCalledWith(expect.objectContaining({ tpSoftNav: true, scrollY: 640 }), '', expect.any(String));
        expect(win.location.pathname).toBe('/settings');
        expect(doc.querySelector('main.page-container')?.hasAttribute('aria-busy')).toBe(false);
        expect(doc.querySelector('[data-settings-shell]')).not.toBeNull();

        // Unsaved dirty form guard prevents soft-nav
        const profileForm = doc.querySelector('[data-settings-profile-form]');
        profileForm?.setAttribute('data-form-dirty', 'true');
        expect((win as unknown as { __tpHasUnsavedChanges: () => boolean }).__tpHasUnsavedChanges()).toBe(true);
        profileForm?.removeAttribute('data-form-dirty');
        expect((win as unknown as { __tpHasUnsavedChanges: () => boolean }).__tpHasUnsavedChanges()).toBe(false);

        // Non-eligible redirect (/login) falls back cleanly to location.assign
        const assignSpy = vi.fn();
        Object.defineProperty(win.location, 'assign', { value: assignSpy, configurable: true });
        win.fetch = vi.fn(async () => {
          const r = new Response('<html><body>login</body></html>', {
            status: 200,
            headers: { 'content-type': 'text/html' },
          });
          Object.defineProperty(r, 'url', { value: 'http://localhost/login', configurable: true });
          return r;
        }) as unknown as typeof win.fetch;

        const homeLink = doc.createElement('a');
        homeLink.setAttribute('href', '/');
        doc.body.appendChild(homeLink);
        homeLink.click();
        await waitMs(25);
        expect(assignSpy).toHaveBeenCalledWith('http://localhost/login');
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('manages owner WS lifecycle across soft-nav, restores popstate scrollY, preserves /settings hash navigation, and leaks ZERO duplicate listeners across 10 hops', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      FakeWebSocket.instances = [];
      const pages: Record<string, string> = {
        '/': await (await app.request('/')).text(),
        '/@lin': await (await app.request('/@lin')).text(),
        '/works/disco-elysium': await (await app.request('/works/disco-elysium')).text(),
        '/settings': await (await app.request('/settings')).text(),
      };

      const win = new Window({ url: 'http://localhost/', width: 360, height: 700 });
      (win as unknown as { WebSocket: typeof FakeWebSocket }).WebSocket = FakeWebSocket;
      try {
        win.document.write(pages['/']);
        win.document.close();
        await waitMs(25);

        const doc = win.document;
        const winAny = win as unknown as {
          __tpAppShellSentinel?: string;
          __tpSoftNav: { getMountCount: () => number; clearCache: () => void };
          __tpSoftNavigate: (url: string, opts?: Record<string, unknown>) => Promise<boolean>;
          __tpSpaceLiveSync: { getState: () => { connected: boolean; readyState: number } };
        };
        winAny.__tpAppShellSentinel = 'alive';

        // On /, ZERO WebSockets opened
        expect(FakeWebSocket.instances).toHaveLength(0);

        win.fetch = vi.fn(async (input: string) => {
          const u = new URL(String(input), 'http://localhost');
          const html = pages[u.pathname] ?? pages['/'];
          return new Response(html, { status: 200, headers: { 'content-type': 'text/html' } });
        }) as unknown as typeof win.fetch;

        const scrollCalls: Array<[number, number]> = [];
        (win as unknown as { scrollTo: (x: number, y: number) => void }).scrollTo = (x: number, y: number) => {
          scrollCalls.push([x, y]);
        };
        Object.defineProperty(win, 'scrollY', { value: 420, configurable: true });

        // Hop 1: / -> /@lin (WS opens!)
        await winAny.__tpSoftNavigate('/@lin', { mode: 'push' });
        await waitMs(25);
        expect(win.location.pathname).toBe('/@lin');
        expect(FakeWebSocket.instances).toHaveLength(1);
        expect(FakeWebSocket.instances[0].readyState).toBe(1);
        expect(winAny.__tpSpaceLiveSync.getState().connected).toBe(true);

        // Hop 2: /@lin -> /works/disco-elysium (WS closes immediately!)
        await winAny.__tpSoftNavigate('/works/disco-elysium', { mode: 'push' });
        await waitMs(20);
        expect(FakeWebSocket.instances[0].readyState).toBe(3);
        expect(FakeWebSocket.instances[0].closedCode).toBe(1000);
        expect(winAny.__tpSpaceLiveSync.getState().connected).toBe(false);

        // Hop 3: /works/disco-elysium -> /settings (WS stays closed)
        await winAny.__tpSoftNavigate('/settings', { mode: 'push' });
        await waitMs(20);
        expect(FakeWebSocket.instances).toHaveLength(1);
        expect(doc.querySelector('[data-settings-shell]')?.getAttribute('data-mobile-view')).toBe('home');

        // Mobile /settings hash drill-in & Back stays inside /settings without soft-nav refetch
        const fetchCountBeforeHash = (win.fetch as ReturnType<typeof vi.fn>).mock.calls.length;
        const acctRow = doc.querySelector('[data-settings-mob-row="settings-account"]') as HappyElement;
        acctRow.click();
        expect(doc.querySelector('[data-settings-shell]')?.getAttribute('data-mobile-view')).toBe('section');
        expect(doc.querySelector('[data-settings-shell]')?.getAttribute('data-mobile-section')).toBe('settings-account');
        expect(win.location.hash).toBe('#settings-account');

        // Simulate popstate back to /settings (no hash) -> handled by settings-nav, ZERO soft-nav fetch!
        win.history.replaceState(null, '', '/settings');
        win.dispatchEvent(new win.PopStateEvent('popstate', { state: null }));
        await waitMs(20);
        expect((win.fetch as ReturnType<typeof vi.fn>).mock.calls.length).toBe(fetchCountBeforeHash);
        expect(doc.querySelector('[data-settings-shell]')?.getAttribute('data-mobile-view')).toBe('home');

        // Simulate popstate back to / with saved scrollY = 420 -> restores 420!
        win.history.replaceState({ tpSoftNav: true, scrollY: 420 }, '', '/');
        win.dispatchEvent(new win.PopStateEvent('popstate', { state: { tpSoftNav: true, scrollY: 420 } }));
        await waitMs(30);
        expect(win.location.pathname).toBe('/');
        expect(scrollCalls[scrollCalls.length - 1]).toEqual([0, 420]);

        // Run 10 consecutive hops (/ <-> /@lin <-> /settings <-> /works/disco-elysium) -> zero duplicate listeners!
        const hopSeq = ['/@lin', '/works/disco-elysium', '/settings', '/', '/@lin', '/settings', '/', '/works/disco-elysium', '/@lin', '/settings'];
        for (const path of hopSeq) {
          winAny.__tpSoftNav.clearCache();
          await winAny.__tpSoftNavigate(path, { mode: 'push' });
        }
        await waitMs(25);
        expect(winAny.__tpAppShellSentinel).toBe('alive');
        expect(winAny.__tpSoftNav.getMountCount()).toBeGreaterThanOrEqual(14);
        // On /settings at the end -> all earlier WS instances are closed!
        expect(FakeWebSocket.instances.every(s => s.readyState === 3)).toBe(true);

        // Verify ZERO duplicate listeners on mobile settings row (1 click -> 1 pushState, not 10!)
        const pushSpy = vi.spyOn(win.history, 'pushState');
        const rowAfter10 = doc.querySelector('[data-settings-mob-row="settings-keys"]') as HappyElement;
        rowAfter10.click();
        expect(pushSpy).toHaveBeenCalledTimes(1);
        expect(doc.querySelector('[data-settings-shell]')?.getAttribute('data-mobile-section')).toBe('settings-keys');
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  }, 15_000);
});
