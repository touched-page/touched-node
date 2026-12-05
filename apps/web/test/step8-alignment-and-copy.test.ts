import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { GLOBAL_STUDY_CSS } from '../src/styles/index.js';
import { NAV_CSS } from '../src/styles/nav.js';
import { SETTINGS_NAV_CSS } from '../src/styles/settings-nav.js';
import { SETTINGS_MOBILE_CSS } from '../src/styles/settings-mobile.js';
import { TOPIC_PAGE_CSS } from '../src/styles/topic-page.js';
import { createWebApp } from '../src/index.js';
import { renderSteamReviewCard } from '../src/views/discover-feed.js';
import { renderFeedReasonLineHtml } from '../src/views/discover-infinite-cards.js';

function createIsolatedApp(viewerHandle: string | null = null) {
  const dir = mkdtempSync('/tmp/opencode/step8-align-test-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: viewerHandle,
    enableDemoAuth: true,
    allowLiveFetch: false,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

describe('Step 8B Bundle A — Pixel-Alignment & Optical Fixes (A01–A17)', () => {
  it('enforces root CSS tokens and optical alignment across A01–A17', () => {
    // A01: header user chip and dropdown trigger match 32px height; chevron centered inside 28px trigger
    expect(NAV_CSS).toContain('height: var(--tp-ctrl-sm, 32px); padding: 0 0.42rem 0 0.22rem;');
    expect(NAV_CSS).toContain('width: 28px; height: var(--tp-ctrl-sm, 32px); padding: 0;');

    // A02: mobile dock compass & avatar symmetric 44x44 targets with 0 asymmetric padding
    expect(NAV_CSS).toContain('width: 88px; height: 44px;');
    expect(NAV_CSS).toContain('width: 44px; height: 44px; padding: 0; gap: 0;');

    // A03: Home / filter bar segmented capsule, personalization toggle & live count share 32px height
    expect(GLOBAL_STUDY_CSS).toContain('.np-feed-filter-group { box-sizing: border-box; display: inline-flex; flex-wrap: nowrap; align-items: center; height: var(--tp-ctrl-sm, 32px);');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-discover-live-count {\n    box-sizing: border-box;\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    height: var(--tp-ctrl-sm, 32px);');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-pref-toggle-pill {\n    box-sizing: border-box;\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    gap: 0.38rem;\n    height: var(--tp-ctrl-sm, 32px);');

    // A04: Wave 33 unified compact right-end review card (left avatar rail + right-end 2:3 poster)
    expect(GLOBAL_STUDY_CSS).toContain('.tp-micro-headline-main { display: flex; align-items: center; flex-wrap: nowrap;');
    expect(GLOBAL_STUDY_CSS).toContain('.compact-end { display: flex; align-items: stretch; gap: 14px;');
    expect(GLOBAL_STUDY_CSS).toContain('width: 52px; height: 78px; aspect-ratio: 2 / 3;');
    expect(GLOBAL_STUDY_CSS).toContain('width: 62px; height: 93px;');
    expect(GLOBAL_STUDY_CSS).toContain('width: 72px; height: 108px;');
    expect(GLOBAL_STUDY_CSS).toContain('.compact-end-main { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 6px;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-feed-micro-card > .tp-feed-reason-line {');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-micro-poster {');
    expect(GLOBAL_STUDY_CSS).toContain('width: 46px; height: 69px; border-radius: 7px;');
    expect(GLOBAL_STUDY_CSS).toContain('width: 58px; height: 87px;');

    // A05: unified --tp-badge-h (22px) across badge-mono, private lock badge, mobile tier badge
    expect(GLOBAL_STUDY_CSS).toContain('--tp-badge-h: 22px;');
    expect(GLOBAL_STUDY_CSS).toContain('height: var(--tp-badge-h, 22px); padding: 0 0.52rem; line-height: 1;');
    expect(GLOBAL_STUDY_CSS).toContain('width: var(--tp-badge-h, 22px); height: var(--tp-badge-h, 22px);');

    // A06 & A09: first-line optical center alignment on mobile library cards & /t/:id tracklist
    expect(GLOBAL_STUDY_CSS).toContain('margin-left: auto; margin-top: -2px; flex-shrink: 0; width: 26px; height: 26px;');
    expect(TOPIC_PAGE_CSS).toContain('.tp-track-title { font-size: 1rem; font-weight: 700; line-height: 22px;');
    expect(TOPIC_PAGE_CSS).toContain('.tp-track-action { flex-shrink: 0; display: inline-flex; align-items: center; margin-top: -3px; }');

    // A08: topic hero author link matches 28px follow button height
    expect(TOPIC_PAGE_CSS).toContain('height: var(--tp-ctrl-xs, 28px); line-height: 1;');

    // A11 & A15: reader & post editor top bar back link 32px hit target
    expect(GLOBAL_STUDY_CSS).toContain('.tp-writer-header-left > a.tp-link-muted {\n    box-sizing: border-box; display: inline-flex; align-items: center; height: var(--tp-ctrl-sm, 32px);');

    // A12 & A13: work editor sidebar add-source 30x30 and Tab 2 row controls unified 32px
    expect(GLOBAL_STUDY_CSS).toContain('.pn-sidebar-source-add-btn {\n    box-sizing: border-box; width: 30px; height: 30px;');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-edit-shell .pn-topic-edit-row > .tp-custom-select .tp-select-trigger,');
    expect(GLOBAL_STUDY_CSS).toContain('.pn-topic-edit-row .pn-topic-remove-btn {\n    box-sizing: border-box; width: var(--tp-ctrl-sm, 32px); height: var(--tp-ctrl-sm, 32px);');

    // A14: topic editor search & category filter pills unified 32px
    expect(GLOBAL_STUDY_CSS).toContain('.pn-edit-input.pn-topic-search-input,\n  .pn-topic-search-input {\n    box-sizing: border-box; flex: 1 1 210px; max-width: 280px; height: var(--tp-ctrl-sm, 32px);');

    // A16: poster studio tier pills & preset pills unified 32px
    expect(GLOBAL_STUDY_CSS).toContain('.tp-poster-preset-btn {\n    box-sizing: border-box;\n    display: inline-flex; align-items: center; justify-content: center;\n    height: var(--tp-ctrl-sm, 32px);');

    // A17: /settings preserves Desktop 2-col sticky rail and uses Mobile Scheme A iOS drill-down + grouped inset cards
    expect(SETTINGS_NAV_CSS).toContain('grid-template-columns: 192px minmax(0, 1fr);');
    expect(SETTINGS_MOBILE_CSS).toContain('.tp-settings-mob-menu {');
    expect(SETTINGS_MOBILE_CSS).toContain('.tp-settings-mob-subbar {');
  });

  it('A07 & A10: puts Taste Overlap at the top of Mobile Visitor Library Filter Popover and iconifies /t/:id copy button with full a11y', async () => {
    const { app, cleanup } = createIsolatedApp('haruka');
    try {
      // A07: visitor library mobile popover puts resonance section first
      const libHtml = await (await app.request('/@lin?tab=library')).text();
      const win1 = new Window({ url: 'http://localhost/@lin?tab=library' });
      try {
        win1.document.write(libHtml);
        const mobSections = Array.from(
          win1.document.querySelectorAll('#pn-mob-lib-filter-popover .pn-filter-body > .pn-filter-section'),
        );
        expect(mobSections.length).toBeGreaterThan(0);
        expect(mobSections[0].hasAttribute('data-mob-filter-resonance-sec')).toBe(true);
      } finally {
        await win1.happyDOM.close();
      }

      // A10: /t/:id copy link button is an accessible 32x32 icon button alongside list/tier switch & library link
      const study = app.store.studyFor('lin');
      const topicId = study.topics[0]?.id;
      expect(topicId).toBeTruthy();
      const topicHtml = await (await app.request(`/t/${encodeURIComponent(topicId!)}`)).text();
      const win2 = new Window({ url: `http://localhost/t/${topicId}` });
      try {
        win2.document.write(topicHtml);
        const copyBtn = win2.document.querySelector('.tp-topic-copy-btn');
        expect(copyBtn).not.toBeNull();
        expect(copyBtn?.classList.contains('tp-icon-btn')).toBe(true);
        expect(copyBtn?.getAttribute('aria-label')).toBe('复制主题链接');
        expect(copyBtn?.getAttribute('title')).toBe('复制主题链接');
        expect(copyBtn?.querySelector('.sr-only')?.textContent?.trim()).toBe('复制主题链接');
        expect(win2.document.querySelector('.tp-topic-lib-link')?.textContent?.trim()).toBe('查看作品库');
      } finally {
        await win2.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('B01–B35: enforces copy minimalism, accessible icon controls, and removes stale blog-domain verification across all 5 locales', async () => {
    const { app, cleanup } = createIsolatedApp('newbie');
    try {
      app.store.registerStudy({ handle: 'solo_step8', displayName: '独行测试', email: 'solo8@gmail.com' });
      const soloToken = await app.repo.createSession('solo_step8');
      const soloCookie = `tp_session_user=${soloToken}`;
      // B01, B02, B04: Discover following empty state & hidden (0) on external nodes
      const folHtml = await (await app.request('/?tab=following', { headers: { cookie: soloCookie } })).text();
      const wFol = new Window({ url: 'http://localhost/?tab=following' });
      try {
        wFol.document.write(folHtml);
        const empty = wFol.document.querySelector('[data-discover-subs-empty]');
        expect(empty?.querySelector('.tp-subs-empty-title')?.textContent?.trim()).toBe('还没有关注');
        expect(empty?.querySelector('.tp-subs-empty-desc')).toBeNull();
        expect(empty?.querySelector('[data-subs-switch-latest]')?.textContent?.trim()).toBe('看推荐');
        expect(empty?.querySelector('[data-discover-focus-search]')?.textContent?.trim()).toBe('搜索作品');
        expect(wFol.document.querySelector('[data-external-nodes-count]')?.hasAttribute('hidden')).toBe(true);
      } finally {
        await wFol.happyDOM.close();
      }

      // B05, B29–B35: Settings concise labels, iconified MCP copy buttons, collapsible eligibility, zero blog-domain verification
      for (const hl of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko']) {
        const sHtml = await (await app.request(`/settings?hl=${hl}`)).text();
        expect(sHtml).not.toContain('验证博客域名');
        expect(sHtml).not.toContain('驗證部落格網域');
        expect(sHtml).not.toContain('verify your blog domain');
        expect(sHtml).not.toContain('ブログドメイン認証');
        expect(sHtml).not.toContain('블로그 도메인 인증');
        const ws = new Window({ url: `http://localhost/settings?hl=${hl}` });
        try {
          ws.document.write(sHtml);
          const urlCopy = ws.document.querySelector('[data-mcp-copy-url]');
          const cfgCopy = ws.document.querySelector('[data-mcp-copy-config]');
          expect(urlCopy?.classList.contains('tp-icon-btn')).toBe(true);
          expect(cfgCopy?.classList.contains('tp-icon-btn')).toBe(true);
          expect(urlCopy?.getAttribute('aria-label')).toBeTruthy();
          expect(cfgCopy?.getAttribute('aria-label')).toBeTruthy();
          expect(urlCopy?.getAttribute('aria-label')).not.toBe(cfgCopy?.getAttribute('aria-label'));
          expect(ws.document.querySelector('[data-eligibility-details]')).not.toBeNull();
        } finally {
          await ws.happyDOM.close();
        }
      }

      // B25, B26: Post Editor empty wordcount shows "0 字", single NSFW label, concise RSS line
      const writeHtml = await (await app.request('/@newbie/blog/new')).text();
      const ww = new Window({ url: 'http://localhost/@newbie/blog/new' });
      try {
        ww.document.write(writeHtml);
        expect(ww.document.getElementById('blog-live-wordcount')?.textContent?.trim()).toBe('0 字');
        expect(ww.document.querySelector('[data-writer-mode="live"]')?.textContent).toContain('富文本');
        expect(ww.document.querySelector('[data-insert-work-card]')?.textContent?.trim()).toBe('作品卡');
        expect(writeHtml.match(/成人内容（NSFW）/g)?.length).toBe(1);
        expect(writeHtml).toContain('公开随笔同步至');
      } finally {
        await ww.happyDOM.close();
      }

      // B27, B28: Poster Studio single primary CTA, concise presets & exclude label
      const posterHtml = await (await app.request('/@newbie/poster')).text();
      const wp = new Window({ url: 'http://localhost/@newbie/poster' });
      try {
        wp.document.write(posterHtml);
        expect(wp.document.querySelectorAll('[data-download-share-png]')).toHaveLength(1);
        expect(wp.document.querySelector('[data-poster-tier-preset="top2"]')?.textContent?.trim()).toBe('前两档');
        expect(wp.document.querySelector('[data-poster-nsfw-mode="exclude"]')?.textContent?.trim()).toBe('排除');
      } finally {
        await wp.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('places micro-card recommendation reason as full-width grid child above .tp-micro-poster and .tp-micro-main while keeping NSFW veil intact', async () => {
    const { app, cleanup } = createIsolatedApp('haruka');
    try {
      const work = { ...app.store.state.works['disco-elysium'], isNsfw: true };
      const reasonHtml = renderFeedReasonLineHtml({ code: 'because_liked_work', workTitle: work.primaryTitle });
      const html = renderSteamReviewCard(
        {
          id: 'fp-micro-nsfw',
          userHandle: 'lin',
          userName: '林深',
          workId: work.id,
          workTitle: work.primaryTitle,
          category: work.category,
          ratingAtLog: 5,
          content: '',
          createdAt: '2026-12-01T10:00:00.000Z',
          language: 'zh-CN',
        },
        { [work.id]: work },
        {
          viewerHandle: 'haruka',
          returnTo: '/',
          reasonHtml,
        },
      );
      const win = new Window({ url: 'http://localhost/' });
      try {
        win.document.write(html);
        const card = win.document.querySelector('article.tp-feed-micro-card');
        expect(card).not.toBeNull();
        const children = Array.from(card?.children ?? []);
        expect(children.map(el => el.classList[0])).toEqual(['tp-feed-reason-line', 'compact-end']);
        const rowChildren = Array.from(card?.querySelector('.compact-end')?.children ?? []);
        expect(rowChildren.map(el => el.classList[0])).toEqual(['tp-micro-main', 'tp-micro-poster']);
        expect(card?.querySelector('.tp-micro-main .tp-feed-reason-line')).toBeNull();
        const poster = card?.querySelector('.tp-micro-poster');
        expect(poster?.classList.contains('tp-nsfw-cover')).toBe(true);
        expect(poster?.querySelector('img')?.getAttribute('data-no-proxy')).toBe('1');
        expect(poster?.querySelector('.tp-nsfw-veil')).not.toBeNull();
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });
});
