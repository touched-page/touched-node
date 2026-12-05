import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import type { DemoFootprint, DemoWork } from '../src/data.js';
import { localeContext } from '../src/i18n.js';
import { renderSteamReviewCard } from '../src/views/discover-feed.js';
import { CONTENT_READING_CSS } from '../src/styles/content-reading.js';
import { DISCOVER_STEAM_CSS } from '../src/styles/discover-steam.js';
import { CONTENT_COMMENTS_CSS } from '../src/styles/content-comments.js';
import { NAV_CSS } from '../src/styles/nav.js';
import { NOTIFICATIONS_CSS } from '../src/styles/notifications.js';

const SAMPLE_WORK: DemoWork = {
  id: 'w-wa2',
  category: 'game',
  subtype: 'visual_novel',
  primaryTitle: '白色相簿2',
  creatorText: 'Leaf',
  releaseYear: 2010,
  coverUrl: 'https://cdn.example.com/wa2.jpg',
  sourceRefs: [],
};

const SAMPLE_REVIEW: DemoFootprint = {
  id: 'fp-wa2-1',
  userHandle: 'sakurarein',
  userName: 'sakurarein',
  workId: 'w-wa2',
  workTitle: '白色相簿2',
  category: 'game',
  language: 'zh-CN',
  statusAtLog: 'done',
  partProgressText: '二周目通关',
  ratingAtLog: 5,
  content: '冬马和纱线的结尾余韵太长了。\n第一段正文记录通关后的情绪与配乐细节。\n第二段补充角色弧光与演出节奏。\n第三段收束对冬日氛围的整体印象。',
  createdAt: '2026-12-04T10:00:00.000Z',
  allowComments: false,
  comments: [],
};

function parseFragment(html: string) {
  const win = new Window({ url: 'http://localhost/' });
  win.document.body.innerHTML = html;
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('Wave 17 Lane B — Discover Review Card, Comment Floor Alignment & Desktop Bell Parity', () => {
  it('1a. Places tier badge right after work title on Line 1 and keeps Line 2 to date (+ optional statusText)', async () => {
    const html = localeContext.run('zh-CN', () =>
      renderSteamReviewCard(SAMPLE_REVIEW, { [SAMPLE_WORK.id]: SAMPLE_WORK }, {
        viewerHandle: null,
        returnTo: '/',
      }),
    );

    const { doc, close } = parseFragment(html);
    try {
      const card = doc.querySelector('article.tp-steam-review-card[data-feed-kind="review"]');
      expect(card).not.toBeNull();

      const headline = card!.querySelector('.tp-feed-action-headline');
      const subline = card!.querySelector('.tp-feed-review-subline');
      expect(headline).not.toBeNull();
      expect(subline).not.toBeNull();

      const workLink = headline!.querySelector('.tp-feed-work-link');
      const ratingInHeadline = headline!.querySelector('.rating .rating-score[data-tier="5"]');
      expect(workLink).not.toBeNull();
      expect(ratingInHeadline).not.toBeNull();

      // Verify rating badge appears after workLink (and optional suffix verb such as 评为) in Line 1 DOM order
      const children = Array.from(headline!.children);
      const workIdx = children.findIndex((el) => el.classList.contains('tp-feed-work-link'));
      const ratingIdx = children.findIndex((el) => el.classList.contains('rating'));
      expect(workIdx).toBeGreaterThan(-1);
      expect(ratingIdx).toBeGreaterThan(workIdx);
      expect(children[workIdx + 1]?.textContent?.trim()).toBe('评为');

      // Line 2 holds date + optional status badge ONLY (no tier badge)
      expect(subline!.querySelector('.rating')).toBeNull();
      expect(subline!.querySelector('.tp-feed-review-rating-date')).toBeNull();
      const timeEl = subline!.querySelector('time.tp-feed-time');
      expect(timeEl?.textContent?.trim()).toBe('2026-12-04');
      const statusBadge = subline!.querySelector('.badge-mono.badge-accent');
      expect(statusBadge?.textContent?.trim()).toBe('二周目通关');
    } finally {
      await close();
    }
  });

  it('1b. Renders 1-line short reviews & rating-only reviews as unified compact right-end cards', async () => {
    const shortHtml = localeContext.run('zh-CN', () =>
      renderSteamReviewCard(
        { ...SAMPLE_REVIEW, id: 'fp-short', partProgressText: undefined, content: '测试评价' },
        { [SAMPLE_WORK.id]: SAMPLE_WORK },
        { viewerHandle: null, returnTo: '/' },
      ),
    );
    const microHtml = localeContext.run('zh-CN', () =>
      renderSteamReviewCard(
        { ...SAMPLE_REVIEW, id: 'fp-micro', content: '' },
        { [SAMPLE_WORK.id]: SAMPLE_WORK },
        { viewerHandle: null, returnTo: '/' },
      ),
    );

    const shortFrag = parseFragment(shortHtml);
    const microFrag = parseFragment(microHtml);
    try {
      const shortCard = shortFrag.doc.querySelector('article.tp-feed-micro-card[data-feed-density="compact"]');
      expect(shortCard).not.toBeNull();
      expect(shortCard?.querySelector('.tp-micro-footer time.tp-feed-time')?.textContent?.trim()).toBe('2026-12-04');
      expect(shortCard?.querySelector('.tp-micro-copy .badge-mono')).toBeNull();
      const firstCopyEl = shortCard?.querySelector('.compact-end-review > :first-child');
      expect(firstCopyEl?.classList.contains('tp-review-lead')).toBe(true);
      expect(firstCopyEl?.textContent?.trim()).toBe('测试评价');

      const microCard = microFrag.doc.querySelector('article.tp-feed-micro-card[data-feed-compact="true"]');
      expect(microCard).not.toBeNull();
      expect(microCard!.querySelector('.tp-micro-copy .rating .rating-score[data-tier="5"]')).not.toBeNull();
    } finally {
      await shortFrag.close();
      await microFrag.close();
    }
  });

  it('1c. Enforces 3-line review body clamp, compact Line-1 flex headline, and flush short-review alignment CSS', () => {
    expect(CONTENT_READING_CSS).toContain('.tp-review-card-body.is-clamped { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }');
    expect(CONTENT_READING_CSS).toContain('.tp-review-card-body .tp-review-p { margin: 0 0 0.35em; }');
    expect(CONTENT_READING_CSS).toContain('.tp-review-card-body > .tp-review-p:first-child { margin-top: 0; }');
    expect(CONTENT_READING_CSS).toContain('.tp-review-card-body .tp-review-p:last-child { margin-bottom: 0; }');

    expect(DISCOVER_STEAM_CSS).toMatch(/\.tp-feed-action-headline\s*\{[^}]*display:\s*block;[^}]*line-height:\s*1\.32;/);
    expect(DISCOVER_STEAM_CSS).toMatch(/\.tp-feed-action-headline \.rating\s*\{[^}]*display:\s*inline-flex;[^}]*vertical-align:\s*middle;/);
    expect(DISCOVER_STEAM_CSS).toContain('.tp-feed-action-headline .rating-score');
    expect(DISCOVER_STEAM_CSS).toMatch(/\.tp-feed-review-subline\s*\{[^}]*margin-top:\s*0\.15rem;[^}]*font-size:\s*0\.74rem;[^}]*line-height:\s*1\.25;/);
    expect(DISCOVER_STEAM_CSS).toContain('.tp-steam-review-card .feed-media-copy > :first-child');
    expect(DISCOVER_STEAM_CSS).not.toContain('.tp-feed-review-rating-date');
  });

  it('2. Right-aligns comment trailing icon SVGs flush with #1 floor label and adds deleted-user styles', () => {
    expect(CONTENT_COMMENTS_CSS).toMatch(
      /\.tp-comment-actions-row\s*\{[^}]*margin:\s*0 0 0 -0\.45rem;[^}]*padding:\s*0;[^}]*width:\s*calc\(100% \+ 0\.45rem\);/,
    );
    expect(CONTENT_COMMENTS_CSS).toMatch(
      /\.tp-comment-actions-row \.comment-report-btn,\s*\.tp-comment-actions-row \.comment-delete-btn\s*\{[^}]*margin-left:\s*auto;[^}]*width:\s*var\(--tp-ctrl-xs\);[^}]*min-width:\s*var\(--tp-ctrl-xs\);[^}]*justify-content:\s*center;/,
    );
    expect(CONTENT_COMMENTS_CSS).toContain('.tp-comment-actions-row .comment-report-btn:last-child,\n  .tp-comment-actions-row .comment-delete-btn:last-child:not([data-confirming="true"]) { margin-right: calc((13px - var(--tp-ctrl-xs, 28px)) / 2); }');
    expect(CONTENT_COMMENTS_CSS).toContain('.tp-comment-actions-row .comment-delete-btn svg { display: block; flex-shrink: 0; }');
    expect(CONTENT_COMMENTS_CSS).toMatch(
      /\.tp-comment-actions-row \.comment-delete-btn\[data-confirming="true"\]\s*\{[^}]*width:\s*auto;[^}]*justify-content:\s*flex-end;[^}]*margin-right:\s*0;/,
    );
    expect(CONTENT_COMMENTS_CSS).toContain('.tp-comment-avatar.is-deleted-user');
    expect(CONTENT_COMMENTS_CSS).toContain('.tp-comment-author-deleted');
  });

  it('3. Integrates desktop .tp-notif-btn inside .header-user-capsule (38px) & keeps Dark/Light surfaces and mobile dock intact', () => {
    // Desktop capsule parity
    expect(NAV_CSS).toMatch(/\.header-user-capsule\s*\{[^}]*height:\s*calc\(var\(--tp-ctrl-sm, 32px\) \+ 6px\);[^}]*background:\s*var\(--tp-bg-elevated\);[^}]*border:\s*1px solid var\(--tp-border-strong\);/);
    expect(NAV_CSS).toMatch(/html\[data-theme="light"\] \.header-user-capsule\s*\{[^}]*background:\s*#FFFFFF;[^}]*border-color:\s*rgba\(15, 23, 42, 0\.14\);/);

    // Mobile Light override keeps bottom dock capsule transparent & borderless
    expect(NAV_CSS).toMatch(/@media \(max-width: 768px\)[\s\S]*html\[data-theme="light"\] \.header-user-capsule[\s\S]*height:\s*44px;[\s\S]*background:\s*transparent;[\s\S]*border:\s*none;/);

    // Wave 18/19: Desktop notification bell lives borderless inside .header-user-capsule (28x28 circular hit target)
    // with hairline divider placed between [bell] and [chevron] via ::after
    expect(NOTIFICATIONS_CSS).toMatch(/\.header-user-capsule > \.tp-notif-wrap\s*\{[^}]*position:\s*static;/);
    expect(NOTIFICATIONS_CSS).toMatch(/\.header-user-capsule > \.tp-notif-wrap::after\s*\{[^}]*width:\s*1px;/);
    expect(NOTIFICATIONS_CSS).not.toContain('.header-user-capsule > .tp-notif-wrap::before');
    expect(NOTIFICATIONS_CSS).toMatch(/\.tp-notif-btn\s*\{[^}]*width:\s*var\(--tp-ctrl-xs, 28px\);[^}]*height:\s*var\(--tp-ctrl-xs, 28px\);[^}]*border:\s*none;[^}]*background:\s*transparent;[^}]*box-shadow:\s*none;/);
    expect(NOTIFICATIONS_CSS).toMatch(/html\[data-theme="light"\] \.tp-notif-btn\s*\{[^}]*background:\s*transparent;[^}]*border:\s*none;[^}]*box-shadow:\s*none;/);
    expect(NOTIFICATIONS_CSS).toContain('box-shadow: 0 0 0 2px var(--tp-bg-elevated);');
    expect(NOTIFICATIONS_CSS).toContain('box-shadow: 0 0 0 2px #FFFFFF;');
    expect(NOTIFICATIONS_CSS).toMatch(/@media \(max-width: 768px\)[\s\S]*\.tp-notif-wrap\s*\{[^}]*display:\s*none !important;/);
  });
});
