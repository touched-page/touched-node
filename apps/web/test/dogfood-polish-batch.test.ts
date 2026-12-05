import { describe, expect, it } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/dogfood-polish-');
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

describe('Dogfood Polish Batch — Lowercase Brand Naming & 4 UI Refinements', () => {
  it('Part A: enforces lowercase brand naming across PWA manifest, meta tags, and Android strings.xml', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const manifest = (await (await app.request('/manifest.webmanifest')).json()) as {
        name: string;
        short_name: string;
      };
      expect(manifest.name).toBe('touched');
      expect(manifest.short_name).toBe('touched');

      const html = await (await app.request('/')).text();
      const { doc, close } = parseDoc(html);
      try {
        expect(doc.querySelector('meta[name="apple-mobile-web-app-title"]')?.getAttribute('content')).toBe('touched');
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }

    const androidStringFiles = [
      'values/strings.xml',
      'values-en/strings.xml',
      'values-ja/strings.xml',
      'values-ko/strings.xml',
      'values-zh-rTW/strings.xml',
    ];
    for (const rel of androidStringFiles) {
      const abs = join(process.cwd(), 'apps/android/app/src/main/res', rel);
      try {
        const xml = readFileSync(abs, 'utf8');
        expect(xml, rel).toContain('<string name="app_name">touched</string>');
      } catch (err) {
        // touched-node open-core repo omits apps/android; skip cleanly when absent
        if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
      }
    }
  });

  it('Part B.1: unifies Post and Review Discover card header/body/poster geometry (locked 80x120 across all viewports) & full-width footer', async () => {
    const { app, cleanup } = createIsolatedApp('haruka');
    try {
      await app.repo.setPersonalizationEnabled('haruka', false);
      const linRated = app.store.studyFor('lin').states.find(st => st.rating && st.rating >= 1 && st.systemList !== 'archive');
      if (linRated) {
        linRated.summaryNote = '首行核心感受应当清晰有力。\n第二行补充叙事结构与角色弧光。\n第三行记录配乐节奏与美术克制。\n第四行收尾确保触发完整卡片排版。';
      }
      const html = await (await app.request('/?tab=latest')).text();
      const { doc, close } = parseDoc(html, 'http://localhost/?tab=latest');
      try {
        const reviewCard = doc.querySelector('article.tp-steam-review-card[data-feed-kind="review"]');
        const postCard = Array.from(doc.querySelectorAll('article[data-feed-kind="article"]')).find(el =>
          el.querySelector('.essay-feed-layout'),
        );
        expect(reviewCard).not.toBeNull();
        expect(postCard).not.toBeNull();

        // Both cards place .card-meta-row as a direct child ABOVE .feed-media-layout
        const reviewChildren = Array.from(reviewCard!.children);
        const postChildren = Array.from(postCard!.children);
        const reviewHeader = reviewChildren.find(el => el.classList.contains('card-meta-row')) ?? null;
        const postHeader = postChildren.find(el => el.classList.contains('card-meta-row')) ?? null;
        expect(reviewHeader).not.toBeNull();
        expect(postHeader).not.toBeNull();
        expect(reviewHeader?.querySelector('[data-card-mute-trigger]')).not.toBeNull();
        expect(postHeader?.querySelector('[data-card-mute-trigger]')).not.toBeNull();

        // Neither card nests .card-meta-row inside .feed-media-layout, and footer spans full card width beneath body+poster row
        const postBody = postChildren.find(
          el => el.classList.contains('feed-media-layout') && el.classList.contains('essay-feed-layout'),
        );
        expect(postBody).not.toBeNull();
        expect(postBody?.querySelector('.card-meta-row')).toBeNull();
        const postBodyChildren = Array.from(postBody!.children);
        const postMain = postBodyChildren.find(el => el.classList.contains('feed-media-main'));
        const postPoster = postBodyChildren.find(
          el => el.classList.contains('feed-mini-poster') && el.classList.contains('essay-feed-cover'),
        );
        expect(postMain).not.toBeNull();
        expect(postChildren.find(el => el.hasAttribute('data-post-card-footer'))).not.toBeNull();
        expect(postPoster).not.toBeNull();
      } finally {
        await close();
      }

      expect(GLOBAL_STUDY_CSS).toContain('.feed-media-layout { display: grid; grid-template-columns: minmax(0, 1fr) 80px;');
      expect(GLOBAL_STUDY_CSS).toContain('.essay-feed-layout { display: grid; grid-template-columns: minmax(0, 1fr) 80px;');
      expect(GLOBAL_STUDY_CSS).toContain('width: 80px; height: 120px; border-radius: 8px;');
      expect(GLOBAL_STUDY_CSS).not.toContain('width: 60px; height: 90px;');
    } finally {
      cleanup();
    }
  });

  it('Part B.2: renders symmetric visitor space tab label across all 5 locales while preserving @handle aria/title', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const cases = [
        ['zh-CN', 'TA', '我'],
        ['zh-TW', 'TA', '我'],
        ['en', 'Them', 'Me'],
        ['ja', '相手', '私'],
        ['ko', '상대', '나'],
      ] as const;

      for (const [hl, visitorLabel, ownerLabel] of cases) {
        const visitHtml = await (await app.request(`/@haruka?hl=${hl}`)).text();
        const visit = parseDoc(visitHtml, `http://localhost/@haruka?hl=${hl}`);
        try {
          const tab = visit.doc.querySelector('.header-space-tabs [data-np-tab-btn="me"]');
          expect(tab?.textContent?.trim(), `visitor ${hl}`).toBe(visitorLabel);
          expect(tab?.getAttribute('aria-label')).toBe('@haruka');
          expect(tab?.getAttribute('title')).toBe('@haruka');
        } finally {
          await visit.close();
        }

        const ownHtml = await (await app.request(`/@lin?hl=${hl}`)).text();
        const own = parseDoc(ownHtml, `http://localhost/@lin?hl=${hl}`);
        try {
          const tab = own.doc.querySelector('.header-space-tabs [data-np-tab-btn="me"]');
          expect(tab?.textContent?.trim(), `owner ${hl}`).toBe(ownerLabel);
        } finally {
          await own.close();
        }
      }
    } finally {
      cleanup();
    }
  });

  it('Part B.3: renders clean 3-tier editorial profile card with top-right follow CTA, inline stats, ghost links, and soft-tinted resonance bar', async () => {
    const { app, cleanup } = createIsolatedApp('haruka');
    try {
      const lin = app.store.studyFor('lin');
      lin.blogUrl = 'https://lin.example.com';
      lin.blogUrlPublic = true;
      app.store.profileFor('lin')!.oauthAccounts = [
        { provider: 'linuxdo', providerAccountId: 'ld-1', username: 'lin_ld', isPublic: true, highWeight: true },
        { provider: 'github', providerAccountId: 'gh-1', username: 'lin-gh', isPublic: true, highWeight: true },
      ];

      const html = await (await app.request('/@lin?tab=me')).text();
      const { doc, close } = parseDoc(html, 'http://localhost/@lin?tab=me');
      try {
        const card = doc.querySelector('header.np-profile-card');
        expect(card).not.toBeNull();
        // Tier 1: identity + primary Follow button on ONE head row + ghost links underneath
        const head = card?.querySelector('.np-profile-tier1 > .np-profile-head');
        expect(head).not.toBeNull();
        expect(head?.querySelector('.np-profile-identity .np-avatar-ring')).not.toBeNull();
        expect(head?.querySelector('.np-profile-primary-action [data-follow-toggle-btn]')).not.toBeNull();
        const links = card?.querySelector('.np-profile-tier1 > .np-public-links');
        expect(links?.querySelectorAll('.np-binding-pill').length).toBe(3);

        // Tier 2: quiet inline stats strip — zero .pill grey boxes
        const stats = card?.querySelector('[data-profile-stats]');
        expect(stats).not.toBeNull();
        expect(stats?.querySelector('.pill')).toBeNull();
        expect(stats?.querySelector('[data-open-follow-dialog="following"]')).not.toBeNull();
        expect(stats?.querySelector('[data-open-follow-dialog="followers"]')).not.toBeNull();
        expect(stats?.querySelector('[data-checkin-badge] svg.np-stat-chevron')).not.toBeNull();

        // Tier 3: soft-tinted resonance strip (no badge-mono outer pill)
        const resonance = card?.querySelector('a.np-resonance-strip[data-taste-overlap]');
        expect(resonance).not.toBeNull();
        expect(resonance?.classList.contains('badge-mono')).toBe(false);
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });

  it('Part B.4: houses desktop Visitor Library resonance inside #pn-filter-popover and lights active count badge on deep-link & click', async () => {
    const { app, cleanup } = createIsolatedApp('haruka');
    try {
      const html = await (await app.request('/@lin?tab=library&resonance=shared')).text();
      const { doc, close } = parseDoc(html, 'http://localhost/@lin?tab=library&resonance=shared');
      try {
        // No standalone 3rd-row bar in sidebar header
        expect(doc.querySelector('.pn-visitor-resonance-bar')).toBeNull();

        // First section inside desktop #pn-filter-popover is 品味交集
        const firstSec = doc.querySelector('#pn-filter-popover .pn-filter-body > .pn-filter-section');
        expect(firstSec?.hasAttribute('data-pn-filter-resonance-sec')).toBe(true);
        expect(firstSec?.querySelector('.pn-filter-sec-label')?.textContent?.trim()).toBe('品味交集');

        // Deep-link pre-activates 共同品味 + lights Filter button + badge shows 1
        const trigger = doc.querySelector('[data-pn-filter-toggle]') as unknown as HappyElement;
        const badge = doc.querySelector('[data-pn-filter-count]') as unknown as HappyElement;
        const sharedPill = doc.querySelector('#pn-filter-popover [data-pn-filter-resonance="shared"]') as unknown as HappyElement;
        const allPill = doc.querySelector('#pn-filter-popover [data-pn-filter-resonance="all"]') as unknown as HappyElement;
        const resetBtn = doc.querySelector('#pn-filter-popover [data-pn-filter-reset]') as unknown as HTMLButtonElement;

        expect(sharedPill.getAttribute('aria-pressed')).toBe('true');
        expect(sharedPill.classList.contains('is-selected')).toBe(true);
        expect(trigger.classList.contains('is-active')).toBe(true);
        expect(badge.hidden).toBe(false);
        expect(badge.textContent?.trim()).toBe('1');
        expect(resetBtn.disabled).toBe(false);

        // 1-click reset restores 全部 and clears active count badge
        resetBtn.click();
        expect(allPill.getAttribute('aria-pressed')).toBe('true');
        expect(sharedPill.getAttribute('aria-pressed')).toBe('false');
        expect(badge.hidden).toBe(true);
        expect(badge.textContent?.trim()).toBe('0');

        // Clicking 未看宝藏 inside popover lights badge back to 1
        const unseenPill = doc.querySelector('#pn-filter-popover [data-pn-filter-resonance="unseen"]') as unknown as HappyElement;
        unseenPill.click();
        expect(unseenPill.getAttribute('aria-pressed')).toBe('true');
        expect(badge.hidden).toBe(false);
        expect(badge.textContent?.trim()).toBe('1');
      } finally {
        await close();
      }
    } finally {
      cleanup();
    }
  });
});
