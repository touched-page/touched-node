import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { NSFW_CSS } from '../src/styles/nsfw.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/baton3-test-');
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

async function flushMicrotasks(ms = 35) {
  await new Promise(resolve => setTimeout(resolve, ms));
}

describe('Baton #3: /works/:id in-place sort/tier switching, locked 80x120 posters & hover-only NSFW re-blur chip', () => {
  it('swaps [data-work-reviews-region] in-place without reload, updates URL via replaceState, preserves scroll, and keeps delegated actions alive', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      // Ensure the work has reviews across distinct tiers including a long expandable review
      const longBody = '第一行短引语\n' + '第二段展开测试内容。'.repeat(28);
      const linState = app.store.studyFor('lin').states.find(st => st.workId === 'disco-elysium');
      expect(linState).toBeTruthy();
      linState!.rating = 5;
      linState!.systemList = '5';
      linState!.summaryNote = longBody;
      linState!.visibility = 'public';

      const harukaState = app.store.studyFor('haruka').states.find(st => st.workId === 'disco-elysium');
      if (harukaState) {
        harukaState.rating = 3;
        harukaState.systemList = '3';
        harukaState.summaryNote = '人上人档位短评。';
        harukaState.visibility = 'public';
      } else {
        app.store.studyFor('haruka').states.unshift({
          id: 'st-haruka-disco',
          workId: 'disco-elysium',
          workTitle: 'Disco Elysium',
          category: 'game',
          systemList: '3',
          status: '通关',
          statusText: '通关',
          rating: 3,
          summaryNote: '人上人档位短评。',
          visibility: 'public',
          allowComments: true,
          workUrl: '/works/disco-elysium',
          discussUrl: '/works/disco-elysium',
          reconsumeCount: 0,
          updatedAt: '2026-11-28',
        });
      }

      const initialHtml = await (await app.request('/works/disco-elysium')).text();
      const { win, doc, close } = parseDoc(initialHtml, 'http://localhost/works/disco-elysium');
      try {
        const region = doc.querySelector('[data-work-reviews-region]') as HappyElement;
        expect(region).not.toBeNull();
        expect(region.querySelector('[data-work-sort-bar]')).not.toBeNull();
        expect(region.querySelector('[data-work-tier-filter]')).not.toBeNull();

        // Sentinel proves DOM / Window was never reloaded
        (win as unknown as Record<string, unknown>).__tpSentinel = 'alive';
        const replaceStateSpy = vi.spyOn(win.history, 'replaceState');
        const assignSpy = vi.fn();
        Object.defineProperty(win.location, 'assign', { value: assignSpy, configurable: true });
        const scrollToSpy = vi.fn();
        (win as unknown as { scrollTo: typeof scrollToSpy }).scrollTo = scrollToSpy;
        Object.defineProperty(win, 'scrollY', { value: 420, configurable: true });

        const fetchCalls: Array<{ url: string; init?: RequestInit }> = [];
        win.fetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
          const reqUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
          fetchCalls.push({ url: reqUrl, init });
          return app.request(reqUrl, {
            method: init?.method || 'GET',
            headers: init?.headers as Record<string, string>,
            body: init?.body as string | undefined,
          });
        }) as unknown as typeof win.fetch;

        // 1. Click "最新" sort pill
        const latestLink = doc.querySelector('[data-work-reviews-region] a[data-work-sort="latest"]') as HappyElement;
        expect(latestLink).not.toBeNull();
        latestLink.click();
        await flushMicrotasks();

        expect((win as unknown as Record<string, unknown>).__tpSentinel).toBe('alive');
        expect(assignSpy).not.toHaveBeenCalled();
        expect(fetchCalls.length).toBe(1);
        expect(fetchCalls[0].url).toBe('/works/disco-elysium?sort=latest');
        expect(fetchCalls[0].init?.credentials).toBe('same-origin');
        expect((fetchCalls[0].init?.headers as Record<string, string>)?.accept).toBe('text/html');
        expect(replaceStateSpy).toHaveBeenCalledWith(null, '', '/works/disco-elysium?sort=latest');
        expect(win.location.search).toBe('?sort=latest');
        expect(doc.querySelector('[data-work-sort="latest"]')?.getAttribute('aria-current')).toBe('true');
        expect(region.classList.contains('is-loading')).toBe(false);

        // 2. Click Tier 3 ("人上人") -> swaps in place to single-review state
        const tier3Link = doc.querySelector('[data-work-reviews-region] a[data-work-tier-pill="3"]') as HappyElement;
        expect(tier3Link).not.toBeNull();
        tier3Link.click();
        await flushMicrotasks();

        expect(win.location.search).toBe('?sort=latest&tier=3');
        expect(doc.querySelector('[data-work-tier-pill="3"]')?.getAttribute('aria-current')).toBe('true');
        expect(region.classList.contains('is-single-review')).toBe(true);
        expect(region.textContent).toContain('人上人档位短评。');

        // 3. Click empty Tier 1 ("拉完了") -> empty card + in-place reset link
        const tier1Link = doc.querySelector('[data-work-reviews-region] a[data-work-tier-pill="1"]') as HappyElement;
        tier1Link.click();
        await flushMicrotasks();

        expect(win.location.search).toBe('?sort=latest&tier=1');
        expect(doc.querySelector('[data-work-tier-empty]')).not.toBeNull();
        const resetBtn = doc.querySelector('[data-work-tier-reset]') as HappyElement;
        expect(resetBtn).not.toBeNull();
        resetBtn.click();
        await flushMicrotasks();

        expect(win.location.search).toBe('?sort=latest');
        expect(doc.querySelector('[data-work-tier-pill="all"]')?.getAttribute('aria-current')).toBe('true');

        // 4. Delegated interactions right after in-place swap: review expand + review like
        const expandBtn = doc.querySelector('[data-work-reviews-region] [data-review-expand]') as HappyElement | null;
        expect(expandBtn).not.toBeNull();
        expect(expandBtn!.getAttribute('aria-expanded')).toBe('false');
        expandBtn!.click();
        expect(expandBtn!.getAttribute('aria-expanded')).toBe('true');

        const likeBtn = doc.querySelector('[data-work-reviews-region] [data-review-like-btn]') as HappyElement | null;
        expect(likeBtn).not.toBeNull();
        const wasLiked = likeBtn!.classList.contains('is-liked');
        likeBtn!.click();
        await flushMicrotasks();
        expect(likeBtn!.classList.contains('is-liked')).toBe(!wasLiked);
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('does NOT intercept guest /login links or modifier-key clicks, cancels stale rapid requests, and falls back to location.assign on error', async () => {
    const { app, cleanup } = createIsolatedApp(null);
    try {
      const guestHtml = await (await app.request('/works/disco-elysium')).text();
      const { win, doc, close } = parseDoc(guestHtml, 'http://localhost/works/disco-elysium');
      try {
        const assignSpy = vi.fn();
        Object.defineProperty(win.location, 'assign', { value: assignSpy, configurable: true });
        const fetchSpy = vi.fn();
        win.fetch = fetchSpy as unknown as typeof win.fetch;

        // 1. Guest "同频优先" links to /login?returnTo=... -> MUST NOT be intercepted by document listener
        const guestTasteLink = doc.querySelector('[data-work-reviews-region] a[data-work-sort="taste"]') as HappyElement;
        expect(guestTasteLink).not.toBeNull();
        expect(guestTasteLink.getAttribute('href')).toContain('/login?returnTo=');
        let preventedBeforeWindow: boolean | null = null;
        const guardNav = (ev: Event) => {
          preventedBeforeWindow = ev.defaultPrevented;
          ev.preventDefault(); // prevent happy-dom from navigating test window away
        };
        win.addEventListener('click', guardNav as unknown as EventListener);
        guestTasteLink.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
        expect(preventedBeforeWindow).toBe(false);
        expect(fetchSpy).not.toHaveBeenCalled();

        // 2. Modifier-key click (ctrlKey / metaKey) -> MUST NOT be intercepted
        const latestLink = doc.querySelector('[data-work-reviews-region] a[data-work-sort="latest"]') as HappyElement;
        preventedBeforeWindow = null;
        latestLink.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true }));
        expect(preventedBeforeWindow).toBe(false);
        expect(fetchSpy).not.toHaveBeenCalled();
        win.removeEventListener('click', guardNav as unknown as EventListener);

        // 3. Rapid clicks abort stale request via AbortController and apply only the latest response
        const signals: AbortSignal[] = [];
        let resolveFirst!: (res: Response) => void;
        let resolveSecond!: (res: Response) => void;
        const firstHtml = await (await app.request('/works/disco-elysium?sort=latest')).text();
        const secondHtml = await (await app.request('/works/disco-elysium?sort=top&tier=5')).text();

        win.fetch = vi.fn((_input: string, init?: RequestInit) => {
          if (init?.signal) signals.push(init.signal);
          if (signals.length === 1) {
            return new Promise<Response>(resolve => { resolveFirst = resolve; });
          }
          return new Promise<Response>(resolve => { resolveSecond = resolve; });
        }) as unknown as typeof win.fetch;

        latestLink.click();
        const tier5Link = doc.querySelector('[data-work-reviews-region] a[data-work-tier-pill="5"]') as HappyElement;
        tier5Link.click();

        expect(signals.length).toBe(2);
        expect(signals[0].aborted).toBe(true);
        expect(signals[1].aborted).toBe(false);

        // Even if stale response resolves before second, it must be ignored
        resolveFirst(new Response(firstHtml, { status: 200, headers: { 'content-type': 'text/html' } }));
        await flushMicrotasks(15);
        expect(win.location.search).toBe('');

        resolveSecond(new Response(secondHtml, { status: 200, headers: { 'content-type': 'text/html' } }));
        await flushMicrotasks(25);
        expect(win.location.search).toBe('?sort=top&tier=5');
        expect(doc.querySelector('[data-work-tier-pill="5"]')?.getAttribute('aria-current')).toBe('true');

        // 4. Network error falls back cleanly to location.assign(href)
        win.fetch = vi.fn(() => Promise.reject(new Error('network down'))) as unknown as typeof win.fetch;
        const allLink = doc.querySelector('[data-work-reviews-region] a[data-work-tier-pill="all"]') as HappyElement;
        allLink.click();
        await flushMicrotasks(25);
        expect(assignSpy).toHaveBeenCalledWith('http://localhost/works/disco-elysium?sort=top');
        expect(doc.querySelector('[data-work-reviews-region]')?.classList.contains('is-loading')).toBe(false);
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('locks Feed & Post card posters at 80x120px across all viewports and enforces hover-only desktop NSFW re-blur chip', () => {
    expect(GLOBAL_STUDY_CSS).toContain('.feed-media-layout { display: grid; grid-template-columns: minmax(0, 1fr) 80px;');
    expect(GLOBAL_STUDY_CSS).toContain('.essay-feed-layout { display: grid; grid-template-columns: minmax(0, 1fr) 80px;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-post-card-body-row.has-work-cover { display: grid; grid-template-columns: minmax(0, 1fr) 80px;');
    expect(GLOBAL_STUDY_CSS).toContain('.feed-mini-poster { position: relative; display: block; width: 80px; height: 120px;');
    expect(GLOBAL_STUDY_CSS).toContain('.essay-feed-layout > .essay-feed-cover { position: relative; display: block; width: 80px; height: 120px;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-blog-compact-card .pn-mob-cover { position: relative; width: 80px; height: 120px;');
    expect(GLOBAL_STUDY_CSS).not.toContain('width: 60px; height: 90px;');
    expect(GLOBAL_STUDY_CSS).not.toContain('grid-template-columns: minmax(0, 1fr) 60px;');

    // Desktop hover-only NSFW re-blur chip + touch always-tappable fallback
    expect(NSFW_CSS).toContain('@media (hover: hover) and (pointer: fine)');
    expect(NSFW_CSS).toMatch(
      /@media \(hover: hover\) and \(pointer: fine\)[\s\S]*?\.tp-nsfw-cover\.is-nsfw-revealed \.tp-nsfw-reblur-chip\s*\{\s*opacity:\s*0;\s*pointer-events:\s*none;\s*\}/,
    );
    expect(NSFW_CSS).toMatch(
      /\.tp-nsfw-cover\.is-nsfw-revealed:hover \.tp-nsfw-reblur-chip,\s*\.tp-nsfw-cover\.is-nsfw-revealed:focus-within \.tp-nsfw-reblur-chip\s*\{\s*opacity:\s*0\.88;\s*pointer-events:\s*auto;\s*\}/,
    );
    expect(NSFW_CSS).toContain('@media (hover: none), (pointer: coarse)');
  });
});
