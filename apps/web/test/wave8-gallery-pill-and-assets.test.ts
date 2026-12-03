import { describe, expect, it } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  createWebApp,
  getAppAssetsMeta,
  getAppCss,
  getAppJs,
  GLOBAL_STUDY_CSS,
  IMMUTABLE_ASSET_CACHE_CONTROL,
  renderPageLayout,
} from '../src/index.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/wave8-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

describe('Wave 8 — Site-Wide Gallery Pill Tier Walls, 2-Line Review Header & Content-Hashed Immutable Assets', () => {
  it('1. Retires heavy left solid color slabs everywhere in CSS and renders Gallery Pill Tier Walls on /t/:id, Owner TierMaker, and Visitor Tier Wall', async () => {
    // Zero legacy heavy left vertical color slab columns or solid .tm-label-N slab backgrounds
    expect(GLOBAL_STUDY_CSS).not.toContain('grid-template-columns: 92px minmax(0, 1fr)');
    expect(GLOBAL_STUDY_CSS).not.toContain('grid-template-columns: 96px minmax(0, 1fr)');
    expect(GLOBAL_STUDY_CSS).not.toContain('.tp-topic-tier-row { grid-template-columns: 64px');
    expect(GLOBAL_STUDY_CSS).not.toContain('grid-template-columns: 58px minmax(0, 1fr)');
    expect(GLOBAL_STUDY_CSS).not.toContain('.tm-label-5 { background: var(--tp-tier-5-bg); }');
    expect(GLOBAL_STUDY_CSS).toContain('.tm-label-5 .tm-tier-name { background: var(--tp-tier-5-badge-bg);');
    expect(GLOBAL_STUDY_CSS).toContain('.tm-studio-split.is-visitor-readonly .tm-board .tm-row .tm-track.poster-grid');
    expect(GLOBAL_STUDY_CSS).toContain('.tm-workbench[data-is-owner="true"] { display: none !important; }');

    // Owner TierMaker
    const ownerEnv = createIsolatedApp('lin');
    try {
      const ownerRes = await ownerEnv.app.request('/@lin?tab=library&view=tiermaker');
      expect(ownerRes.status).toBe(200);
      const ownerHtml = await ownerRes.text();
      const win = new Window({ url: 'http://localhost/@lin?tab=library&view=tiermaker' });
      try {
        win.document.write(ownerHtml);
        const tmPanel = win.document.querySelector('[data-library-view-panel="tiermaker"]') as unknown as HappyElement;
        expect(tmPanel).not.toBeNull();
        expect(tmPanel.getAttribute('data-is-owner')).toBe('true');
        expect(tmPanel.querySelector('.tm-row[data-tier="5"] .tm-label.tm-label-5 .tm-tier-name')).not.toBeNull();
        expect(tmPanel.querySelector('.tm-row[data-tier="5"] .tm-label .tm-label-meta [data-tier-count]')).not.toBeNull();
        expect(tmPanel.querySelector('.tm-ready-pool')).not.toBeNull();
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      ownerEnv.cleanup();
    }

    // Visitor Read-Only Tier Wall & Topic Share Page
    const visitorEnv = createIsolatedApp(null);
    try {
      const study = visitorEnv.app.store.studyFor('lin');
      const topicId = study.topics[0]?.id;
      expect(topicId).toBeTruthy();

      const visRes = await visitorEnv.app.request('/@lin?tab=library&view=tiermaker');
      expect(visRes.status).toBe(200);
      const visHtml = await visRes.text();
      const visWin = new Window({ url: 'http://localhost/@lin?tab=library&view=tiermaker' });
      try {
        visWin.document.write(visHtml);
        const tmPanel = visWin.document.querySelector('[data-library-view-panel="tiermaker"]') as unknown as HappyElement;
        expect(tmPanel.getAttribute('data-is-owner')).toBe('false');
        expect(tmPanel.querySelector('.tm-ready-pool')).toBeNull();
        const firstVisible = tmPanel.querySelector('.tm-row.is-tm-first-visible');
        expect(firstVisible).not.toBeNull();
        const expandAll = tmPanel.querySelector('[data-tm-expand-all]') as unknown as HappyElement;
        expect(expandAll?.hidden).toBe(true);
      } finally {
        await visWin.happyDOM.close();
      }

      const topicRes = await visitorEnv.app.request(`/t/${topicId}?view=tier`);
      expect(topicRes.status).toBe(200);
      const topicHtml = await topicRes.text();
      const tWin = new Window({ url: `http://localhost/t/${topicId}?view=tier` });
      try {
        tWin.document.write(topicHtml);
        const board = tWin.document.querySelector('[data-topic-tier-board]');
        expect(board).not.toBeNull();
        const firstRow = board!.querySelector('.tp-topic-tier-row');
        expect(firstRow).not.toBeNull();
        expect(firstRow!.querySelector('.tm-label .tm-tier-name')).not.toBeNull();
        expect(firstRow!.querySelector('.tm-label .tm-label-sub')?.textContent?.trim()).toMatch(/^\d+$/);
      } finally {
        await tWin.happyDOM.close();
      }
    } finally {
      visitorEnv.cleanup();
    }
  });

  it('2. Tightens Home / review card header into 2 tidy lines ([tier] + date inline in .tp-feed-review-subline)', async () => {
    const env = createIsolatedApp('haruka');
    try {
      await env.app.repo.setPersonalizationEnabled('haruka', false);
      const res = await env.app.request('/?tab=latest');
      expect(res.status).toBe(200);
      const html = await res.text();
      const win = new Window({ url: 'http://localhost/?tab=latest' });
      try {
        win.document.write(html);
        const reviewCard = win.document.querySelector('article.tp-steam-review-card[data-feed-kind="review"][data-tier]');
        expect(reviewCard).not.toBeNull();

        const headline = reviewCard!.querySelector('.tp-feed-action-headline');
        const subline = reviewCard!.querySelector('.tp-feed-review-subline');
        expect(headline).not.toBeNull();
        expect(subline).not.toBeNull();

        // Line 1 holds author + verb + work title ONLY (tier pill moved to Line 2!)
        expect(headline!.querySelector('.tp-feed-author-link')).not.toBeNull();
        expect(headline!.querySelector('.tp-feed-work-link')).not.toBeNull();
        expect(headline!.querySelector('.rating')).toBeNull();

        // Line 2 holds [tier] pill AND date together inline
        expect(subline!.querySelector('.rating .rating-score[data-tier]')).not.toBeNull();
        expect(subline!.querySelector('time.tp-feed-time')).not.toBeNull();
      } finally {
        await win.happyDOM.close();
      }

      expect(GLOBAL_STUDY_CSS).toContain('.tp-feed-review-subline');
      expect(GLOBAL_STUDY_CSS).toContain('height: var(--tp-badge-h, 22px);');
    } finally {
      env.cleanup();
    }
  });

  it('3. Serves content-hashed immutable /assets/app.<hash>.{css,js} with ETag/304/404, slashes HTML size >90%, updates SW, and escapes JSON config safely', async () => {
    const meta = getAppAssetsMeta();
    expect(meta.cssPath).toMatch(/^\/assets\/app\.[0-9a-f]{12}\.css$/);
    expect(meta.jsPath).toMatch(/^\/assets\/app\.[0-9a-f]{12}\.js$/);
    expect(getAppCss()).toBe(GLOBAL_STUDY_CSS);
    expect(() => new Function(getAppJs())).not.toThrow();

    const env = createIsolatedApp('lin');
    try {
      // HTML response links external hashed assets instead of inlining ~1.5 MB CSS+JS
      const homeRes = await env.app.request('/');
      expect(homeRes.status).toBe(200);
      const homeHtml = await homeRes.text();
      expect(homeHtml).toContain(`<link rel="stylesheet" href="${meta.cssPath}" />`);
      expect(homeHtml).toContain('<script type="application/json" id="tp-client-config">');
      expect(homeHtml).toContain(`<script defer src="${meta.jsPath}"></script>`);
      expect(homeHtml).not.toContain('<style>');
      // Shell HTML drops from ~1.52 MB (inline CSS+JS) to ~18 KB; full 46-card demo home stays well under 350 KB
      const minimalHtml = renderPageLayout({ title: 'Minimal', bodyHtml: '<p>Hi</p>' });
      expect(Buffer.byteLength(minimalHtml, 'utf8')).toBeLessThan(25_000);
      expect(Buffer.byteLength(homeHtml, 'utf8')).toBeLessThan(350_000);

      // CSS asset: 200 immutable + ETag + 304 Not Modified + 404 on wrong hash
      const cssRes = await env.app.request(meta.cssPath);
      expect(cssRes.status).toBe(200);
      expect(cssRes.headers.get('content-type')).toBe('text/css; charset=utf-8');
      expect(cssRes.headers.get('cache-control')).toBe(IMMUTABLE_ASSET_CACHE_CONTROL);
      expect(cssRes.headers.get('etag')).toBe(meta.cssEtag);
      expect(cssRes.headers.get('x-content-type-options')).toBe('nosniff');
      expect(await cssRes.text()).toBe(GLOBAL_STUDY_CSS);

      const css304 = await env.app.request(meta.cssPath, { headers: { 'if-none-match': meta.cssEtag } });
      expect(css304.status).toBe(304);
      expect(css304.headers.get('etag')).toBe(meta.cssEtag);

      const cssWrong = await env.app.request('/assets/app.000000000000.css');
      expect(cssWrong.status).toBe(404);
      expect(cssWrong.headers.get('cache-control')).toBe('no-store');

      // JS asset: 200 immutable + ETag + 304 Not Modified + 404 on wrong hash
      const jsRes = await env.app.request(meta.jsPath);
      expect(jsRes.status).toBe(200);
      expect(jsRes.headers.get('content-type')).toBe('application/javascript; charset=utf-8');
      expect(jsRes.headers.get('cache-control')).toBe(IMMUTABLE_ASSET_CACHE_CONTROL);
      expect(jsRes.headers.get('etag')).toBe(meta.jsEtag);
      expect(jsRes.headers.get('x-content-type-options')).toBe('nosniff');
      expect(await jsRes.text()).toBe(getAppJs());

      const js304 = await env.app.request(meta.jsPath, { headers: { 'if-none-match': meta.jsEtag } });
      expect(js304.status).toBe(304);

      const jsWrong = await env.app.request('/assets/app.000000000000.js');
      expect(jsWrong.status).toBe(404);

      // Service worker caches immutable hashed CSS & JS cache-first
      const swRes = await env.app.request('/sw.js');
      expect(swRes.status).toBe(200);
      const swCode = await swRes.text();
      expect(swCode).toContain('IMMUTABLE_ASSET_RE');
      expect(swCode).toContain('text\\/css');
      expect(() => new Function(swCode)).not.toThrow();

      // XSS safety in #tp-client-config JSON script tag
      const xssHtml = renderPageLayout({
        title: 'XSS Check',
        bodyHtml: '<p>Safe</p>',
        currentUser: { handle: 'safe', displayName: '</script><img src=x onerror=alert(1)>' },
      });
      expect(xssHtml).not.toContain('</script><img src=x onerror=alert(1)>');
      const xWin = new Window({ url: 'http://localhost/' });
      try {
        xWin.document.write(xssHtml);
        const parsed = JSON.parse(xWin.document.getElementById('tp-client-config')?.textContent || '{}');
        expect(parsed.currentUserHandle).toBe('safe');
        expect(xWin.document.querySelector('img[onerror]')).toBeNull();
      } finally {
        await xWin.happyDOM.close();
      }
    } finally {
      env.cleanup();
    }
  });
});
