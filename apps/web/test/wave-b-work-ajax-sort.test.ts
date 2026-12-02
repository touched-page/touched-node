import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave-b-sort-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/works/disco-elysium') {
  const win = new Window({ url });
  win.document.write(html);
  win.document.close();
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

async function flushMicrotasks(ms = 30) {
  await new Promise(resolve => setTimeout(resolve, ms));
}

describe('Wave B Commit 2 — /works/:id Zero-Flash AJAX Sort & Inline Loading State', () => {
  it('provides 0ms optimistic sort feedback, inline shimmer loader, preserves toolbar DOM & list layout across reviews and posts tabs', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      expect(GLOBAL_STUDY_CSS).toContain('.tp-work-inline-loader');
      expect(GLOBAL_STUDY_CSS).toContain('tpWorkInlineShimmer');
      expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-work-loader-track');

      const initialHtml = await (await app.request('/works/disco-elysium')).text();
      const { win, doc, close } = parseDoc(initialHtml, 'http://localhost/works/disco-elysium');
      try {
        const region = doc.querySelector('[data-work-reviews-region]') as HappyElement;
        const sortBar = doc.querySelector('[data-work-sort-bar]') as HappyElement;
        const reviewsPanel = doc.querySelector('[data-work-tab-panel="reviews"]') as HappyElement;
        const postsPanel = doc.querySelector('[data-work-tab-panel="posts"]') as HappyElement;
        expect(region).not.toBeNull();
        expect(reviewsPanel.querySelector('[data-work-inline-loader="reviews"]')).not.toBeNull();
        expect(postsPanel.querySelector('[data-work-inline-loader="posts"]')).not.toBeNull();
        expect(doc.querySelector('a[data-work-sort="taste"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(doc.querySelector('a[data-work-sort="latest"]')?.getAttribute('aria-pressed')).toBe('false');

        // Switch to list layout before sorting to ensure layout preference is preserved across swaps
        const listBtn = doc.querySelector('[data-work-layout-btn="list"]') as HappyElement;
        listBtn.click();
        expect(region.getAttribute('data-work-layout')).toBe('list');
        expect(win.localStorage.getItem('tp-work-layout-v1')).toBe('list');

        Object.defineProperty(win, 'scrollY', { value: 360, configurable: true });
        const scrollToSpy = vi.fn();
        (win as unknown as { scrollTo: typeof scrollToSpy }).scrollTo = scrollToSpy;

        let resolveFetch!: (res: Response) => void;
        const latestHtml = await (await app.request('/works/disco-elysium?sort=latest')).text();
        const fetchSpy = vi.fn((_input: string, _init?: RequestInit) => {
          return new Promise<Response>(resolve => {
            resolveFetch = resolve;
          });
        });
        win.fetch = fetchSpy as unknown as typeof win.fetch;

        const latestPill = doc.querySelector('a[data-work-sort="latest"]') as HappyElement;
        const tastePill = doc.querySelector('a[data-work-sort="taste"]') as HappyElement;
        latestPill.click();

        // 0ms immediate feedback BEFORE fetch resolves
        expect(latestPill.classList.contains('is-active')).toBe(true);
        expect(latestPill.getAttribute('aria-pressed')).toBe('true');
        expect(latestPill.getAttribute('aria-current')).toBe('true');
        expect(tastePill.classList.contains('is-active')).toBe(false);
        expect(tastePill.getAttribute('aria-pressed')).toBe('false');
        expect(region.classList.contains('is-loading')).toBe(true);
        expect(region.getAttribute('aria-busy')).toBe('true');
        expect(reviewsPanel.classList.contains('is-loading')).toBe(true);
        expect(reviewsPanel.getAttribute('aria-busy')).toBe('true');
        expect(postsPanel.classList.contains('is-loading')).toBe(false);

        resolveFetch(new Response(latestHtml, { status: 200, headers: { 'content-type': 'text/html' } }));
        await flushMicrotasks();

        // Toolbar node identity preserved (only panel bodies swapped -> zero toolbar flicker!)
        expect(doc.querySelector('[data-work-sort-bar]')).toBe(sortBar);
        expect(region.classList.contains('is-loading')).toBe(false);
        expect(region.hasAttribute('aria-busy')).toBe(false);
        expect(reviewsPanel.classList.contains('is-loading')).toBe(false);
        expect(reviewsPanel.hasAttribute('aria-busy')).toBe(false);
        expect(region.getAttribute('data-work-layout')).toBe('list');
        expect(win.location.search).toBe('?sort=latest');

        // Switch to posts tab and sort by top -> inline loading on posts panel, preserves tab=posts & list layout
        const postsTab = doc.querySelector('[data-work-tab="posts"]') as HappyElement;
        postsTab.click();
        expect(region.getAttribute('data-work-active-tab')).toBe('posts');

        const topPostsHtml = await (await app.request('/works/disco-elysium?tab=posts&sort=top')).text();
        let resolvePostsFetch!: (res: Response) => void;
        win.fetch = vi.fn((_input: string, _init?: RequestInit) => {
          return new Promise<Response>(resolve => {
            resolvePostsFetch = resolve;
          });
        }) as unknown as typeof win.fetch;

        const topPill = doc.querySelector('a[data-work-sort="top"]') as HappyElement;
        topPill.click();
        expect(topPill.classList.contains('is-active')).toBe(true);
        expect(topPill.getAttribute('aria-pressed')).toBe('true');
        expect(postsPanel.classList.contains('is-loading')).toBe(true);
        expect(postsPanel.getAttribute('aria-busy')).toBe('true');
        expect(reviewsPanel.classList.contains('is-loading')).toBe(false);

        resolvePostsFetch(new Response(topPostsHtml, { status: 200, headers: { 'content-type': 'text/html' } }));
        await flushMicrotasks();

        expect(postsPanel.classList.contains('is-loading')).toBe(false);
        expect(region.getAttribute('data-work-active-tab')).toBe('posts');
        expect(region.getAttribute('data-work-layout')).toBe('list');
        expect(win.location.search).toBe('?tab=posts&sort=top');
        expect(postsPanel.hidden).toBe(false);
        expect(reviewsPanel.hidden).toBe(true);
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('aborts rapid sort clicks cleanly and preserves active 5-tier filter + guest taste login redirect', async () => {
    const { app, cleanup } = createIsolatedApp(null);
    try {
      const guestHtml = await (await app.request('/works/disco-elysium?sort=top&tier=5')).text();
      const { win, doc, close } = parseDoc(guestHtml, 'http://localhost/works/disco-elysium?sort=top&tier=5');
      try {
        // Guest "同频优先" MUST redirect to /login?returnTo=..., never intercepted
        const guestTaste = doc.querySelector('a[data-work-sort="taste"]') as HappyElement;
        expect(guestTaste.hasAttribute('data-work-sort-guest')).toBe(true);
        expect(guestTaste.getAttribute('href')).toContain('/login?returnTo=');
        let prevented = false;
        const guard = (ev: Event) => {
          prevented = ev.defaultPrevented;
          ev.preventDefault();
        };
        win.addEventListener('click', guard as unknown as EventListener);
        guestTaste.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
        expect(prevented).toBe(false);
        win.removeEventListener('click', guard as unknown as EventListener);

        // Rapid sort switch with tier=5 active: latest -> top aborts latest and preserves tier=5
        const signals: AbortSignal[] = [];
        const urls: string[] = [];
        const resolvers: Array<(res: Response) => void> = [];
        win.fetch = vi.fn((input: string, init?: RequestInit) => {
          urls.push(input);
          if (init?.signal) signals.push(init.signal);
          return new Promise<Response>(resolve => {
            resolvers.push(resolve);
          });
        }) as unknown as typeof win.fetch;

        const latestPill = doc.querySelector('a[data-work-sort="latest"]') as HappyElement;
        const topPill = doc.querySelector('a[data-work-sort="top"]') as HappyElement;
        latestPill.click();
        expect(urls[0]).toBe('/works/disco-elysium?sort=latest&tier=5');

        // Rapidly click back to top while latest is still in flight
        topPill.click();
        expect(signals[0].aborted).toBe(true);
        expect(signals[1].aborted).toBe(false);
        expect(urls[1]).toBe('/works/disco-elysium?sort=top&tier=5');

        const latestHtml = await (await app.request('/works/disco-elysium?sort=latest&tier=5')).text();
        const topHtml = await (await app.request('/works/disco-elysium?sort=top&tier=5')).text();
        resolvers[0](new Response(latestHtml, { status: 200, headers: { 'content-type': 'text/html' } }));
        await flushMicrotasks(15);
        resolvers[1](new Response(topHtml, { status: 200, headers: { 'content-type': 'text/html' } }));
        await flushMicrotasks(25);

        expect(topPill.classList.contains('is-active')).toBe(true);
        expect(topPill.getAttribute('aria-pressed')).toBe('true');
        expect(doc.querySelector('[data-work-tier-pill="5"]')?.classList.contains('is-active')).toBe(true);
        expect(win.location.search).toBe('?sort=top&tier=5');
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });
});
