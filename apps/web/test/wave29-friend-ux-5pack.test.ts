import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { getPublishUnlockThresholds } from '@touched/shared';
import { createWebApp } from '../src/index.js';
import { GLOBAL_STUDY_CSS } from '../src/layout.js';
import { evaluateOAuthAccountHighWeight, evaluatePublicPublishEligibility } from '../src/auth-utils.js';
import { renderBatchRatingsCard } from '../src/views/discover-infinite-cards.js';
import { withDisplayContext } from '../src/i18n.js';

type HappyEl = {
  click(): void;
  getAttribute(name: string): string | null;
  hasAttribute(name: string): boolean;
  classList: { contains(c: string): boolean };
};

describe('Wave 29 — First-Time Real Friend Feedback 5-Pack & Tier A Unlock Thresholds', () => {
  it('Part 1: renders clickable /@handle user avatars across Discover, Work Detail, Article Reader, Comments, and Follow dialog while keeping deleted users non-link', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const art = app.store.studyFor('lin').articles[0];
    art.allowComments = true;
    art.comments = [
      { id: 'c-real', authorHandle: 'haruka', authorName: '遥', content: '写得真好！', createdAt: '2026-12-01 10:00' },
      { id: 'c-del', authorHandle: 'deleted', authorName: '', isDeletedAuthor: true, content: '已注销用户留言', createdAt: '2026-12-01 10:05' },
    ];

    const homeHtml = await (await app.request('/?tab=latest&hl=zh-CN')).text();
    const homeWin = new Window({ url: 'https://touched.page/' });
    try {
      homeWin.document.write(homeHtml);
      const reviewAvatar = homeWin.document.querySelector('article[data-feed-kind="review"] a.author-avatar.tp-avatar-link');
      expect(reviewAvatar?.getAttribute('href')).toMatch(/^\/@[a-z0-9_-]+$/i);
      expect(reviewAvatar?.getAttribute('aria-label')).toBeTruthy();
      expect(reviewAvatar?.getAttribute('style')).toBeNull();

      const postAvatar = homeWin.document.querySelector('article[data-feed-kind="article"] a.author-avatar.tp-avatar-link');
      expect(postAvatar?.getAttribute('href')).toMatch(/^\/@[a-z0-9_-]+$/i);
      expect(postAvatar?.getAttribute('style')).toBeNull();

      // Following rail row is already an <a>, so inner avatar must NOT nest an <a>
      const railRows = Array.from(homeWin.document.querySelectorAll('a.tp-rail-person-row'));
      for (const row of railRows) {
        expect(row.querySelector('a')).toBeNull();
        expect(row.querySelector('span.author-avatar')).not.toBeNull();
      }
    } finally {
      await homeWin.happyDOM.close();
    }

    const work = Object.values(app.store.state.works)[0];
    const batchHtml = withDisplayContext({ locale: 'zh-CN', avatars: {} }, () =>
      renderBatchRatingsCard(
        {
          kind: 'batch_ratings',
          id: 'batch-1',
          userHandle: 'lin',
          userName: '林深',
          dateKey: '2026-12-01',
          dayKey: '2026-12-01',
          timestamp: '2026-12-01T10:00:00Z',
          items: [
            { workId: work.id, workTitle: work.primaryTitle, rating: 5, category: work.category },
            { workId: work.id, workTitle: work.primaryTitle, rating: 4, category: work.category },
          ],
        },
        app.store.state.works,
        { viewerHandle: 'haruka' },
      ),
    );
    expect(batchHtml).toContain('<a href="/@lin" class="author-avatar tp-avatar-link"');

    const workHtml = await (await app.request(`/works/${work.id}?hl=zh-CN`)).text();
    const workWin = new Window();
    try {
      workWin.document.write(workHtml);
      const revAvatars = workWin.document.querySelectorAll('[data-impressions-list] a.author-avatar.tp-avatar-link');
      expect(revAvatars.length).toBeGreaterThan(0);
      expect(revAvatars[0].getAttribute('href')).toMatch(/^\/@/);
    } finally {
      await workWin.happyDOM.close();
    }

    const artHtml = await (await app.request(`/articles/${art.id}?tab=comments&hl=zh-CN`)).text();
    const artWin = new Window();
    try {
      artWin.document.write(artHtml);
      expect(artWin.document.querySelector('.essay-byline a.author-avatar.tp-avatar-link')?.getAttribute('href')).toBe('/@lin');
      expect(artWin.document.querySelector('.essay-author-card a.author-avatar.tp-avatar-link')?.getAttribute('href')).toBe('/@lin');
      expect(artWin.document.querySelector('.tp-comments-ctx-author a.author-avatar.tp-avatar-link')?.getAttribute('href')).toBe('/@lin');

      const realCommentAvatar = artWin.document.querySelector('[data-comment-item="c-real"] .tp-comment-row > a.tp-comment-avatar.tp-avatar-link');
      expect(realCommentAvatar?.getAttribute('href')).toBe('/@haruka');

      const delCommentItem = artWin.document.querySelector('[data-comment-item="c-del"]')!;
      expect(delCommentItem.querySelector('a.tp-comment-avatar')).toBeNull();
      expect(delCommentItem.querySelector('span.tp-comment-avatar.is-deleted-user')).not.toBeNull();
      expect(delCommentItem.querySelector('a.comment-author-link')).toBeNull();
    } finally {
      await artWin.happyDOM.close();
    }
  });

  it('Part 2: wraps Post (随笔) excerpt text in a clean block link to /articles/:id across Discover, Space Blog, and Work Posts without conflicting with pills or actions', async () => {
    const app = createWebApp({ defaultUserHandle: null, allowLiveFetch: false });
    const art = app.store.studyFor('lin').articles[0];
    art.title = '关于雨夜读书的随笔';
    art.summary = '在雨声里重新翻开旧书，会发现字句背后藏着完全不同的回声。';
    art.displayMode = 'full_text';
    art.publishedAt = '2026-12-04T12:00:00Z';

    const checkExcerptOnPage = async (url: string) => {
      const html = await (await app.request(url)).text();
      const win = new Window();
      try {
        win.document.write(html);
        const card = win.document.querySelector(`article[data-article-id="${art.id}"]`)!;
        expect(card, `missing article card on ${url}`).not.toBeNull();
        const excerptLink = card.querySelector('a.tp-post-excerpt-link')!;
        expect(excerptLink).not.toBeNull();
        expect(excerptLink.getAttribute('href')).toBe(`/articles/${art.id}`);
        expect(excerptLink.textContent).toContain('在雨声里重新翻开旧书');
        expect(excerptLink.querySelector('a, button')).toBeNull();
        expect(card.querySelector('[data-post-card-footer] .tp-post-footer-read')?.getAttribute('href')).toBe(`/articles/${art.id}`);
      } finally {
        await win.happyDOM.close();
      }
    };

    await checkExcerptOnPage('/?tab=latest&hl=zh-CN');
    await checkExcerptOnPage('/@lin?tab=blog&hl=zh-CN');
    if (art.workId) {
      await checkExcerptOnPage(`/works/${art.workId}?tab=posts&hl=zh-CN`);
    }
    expect(GLOBAL_STUDY_CSS).toContain('.tp-post-excerpt-link { display: block; color: inherit; text-decoration: none;');
  });

  it('Part 3: expands first 3 replies directly with zero toggle when <= 3, collapses overflow behind localized toggle when > 3, and auto-expands on #comment-:id hash', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const art = app.store.studyFor('lin').articles[0];
    art.allowComments = true;

    // Case A: 3 replies -> all 3 rendered directly, ZERO toggle drawer
    art.comments = [
      { id: 'r1', authorHandle: 'lin', authorName: '林深', content: '根评论', createdAt: '2026-12-01 10:00' },
      { id: 'c1', authorHandle: 'haruka', authorName: '遥', content: '回复 1', pid: 'r1', rid: 'r1', createdAt: '2026-12-01 10:01' },
      { id: 'c2', authorHandle: 'lin', authorName: '林深', content: '回复 2', pid: 'r1', rid: 'r1', createdAt: '2026-12-01 10:02' },
      { id: 'c3', authorHandle: 'haruka', authorName: '遥', content: '回复 3', pid: 'c2', rid: 'r1', createdAt: '2026-12-01 10:03' },
    ];
    const html3 = await (await app.request(`/articles/${art.id}?tab=comments&hl=zh-CN`)).text();
    const win3 = new Window();
    try {
      win3.document.write(html3);
      const childBox = win3.document.querySelector('[data-comment-children="r1"]')!;
      const direct3 = Array.from(childBox.children).filter(el => el.classList.contains('is-child-comment'));
      expect(direct3).toHaveLength(3);
      expect(childBox.querySelector('details.tp-child-more-drawer')).toBeNull();
    } finally {
      await win3.happyDOM.close();
    }

    // Case B: 5 replies -> first 3 visible directly, remaining 2 behind closed toggle across 5 locales
    art.comments.push(
      { id: 'c4', authorHandle: 'lin', authorName: '林深', content: '回复 4', pid: 'r1', rid: 'r1', createdAt: '2026-12-01 10:04' },
      { id: 'c5', authorHandle: 'haruka', authorName: '遥', content: '回复 5', pid: 'c4', rid: 'r1', createdAt: '2026-12-01 10:05' },
    );
    const localeChecks: Array<[string, string]> = [
      ['zh-CN', '展开其余 2 条回复'],
      ['zh-TW', '展開其餘 2 條回覆'],
      ['en', 'Show 2 more replies'],
      ['ja', '他 2 件の返信を表示'],
      ['ko', '답글 2개 더 보기'],
    ];
    for (const [hl, expectedToggle] of localeChecks) {
      const html5 = await (await app.request(`/articles/${art.id}?tab=comments&hl=${hl}`)).text();
      const win5 = new Window({ url: `https://touched.page/articles/${art.id}?tab=comments&hl=${hl}` });
      try {
        win5.document.write(html5);
        const childBox = win5.document.querySelector('[data-comment-children="r1"]')!;
        const directVisible = Array.from(childBox.children).filter(el => el.classList.contains('is-child-comment'));
        expect(directVisible).toHaveLength(3);
        const drawer = childBox.querySelector('details.tp-child-more-drawer')!;
        expect(drawer).not.toBeNull();
        expect(drawer.hasAttribute('open')).toBe(false);
        expect(drawer.querySelector('.tp-replies-expand-label')?.textContent).toBe(expectedToggle);
        expect(drawer.querySelectorAll('.comment-more-items .is-child-comment')).toHaveLength(2);
        expect(childBox.querySelectorAll('.is-child-comment')).toHaveLength(5);

        // Clicking summary reveals all 5; #comment-c5 auto-expands closed drawer
        if (hl === 'zh-CN') {
          (drawer.querySelector('summary') as unknown as HappyEl).click();
          expect(drawer.hasAttribute('open')).toBe(true);
          drawer.removeAttribute('open');
          expect(drawer.hasAttribute('open')).toBe(false);
          const fn = (win5 as unknown as { __tpFocusCommentHash?: (h: string) => boolean }).__tpFocusCommentHash;
          expect(typeof fn).toBe('function');
          expect(fn!('#comment-c5')).toBe(true);
          expect(drawer.hasAttribute('open')).toBe(true);
        }
      } finally {
        await win5.happyDOM.close();
      }
    }
  });

  it('Part 4: enables Work Cover Lightbox on real covers only and enforces NSFW Option A (1st tap unblurs, 2nd tap opens direct non-proxied Lightbox)', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const works = Object.values(app.store.state.works);
    const safeWork = works[0];
    safeWork.coverUrl = 'https://cdn.example.com/safe-cover.jpg';
    safeWork.isNsfw = false;

    const nsfwWork = works[1];
    nsfwWork.coverUrl = 'https://cdn.example.com/adult-cover.jpg';
    nsfwWork.isNsfw = true;

    const noArtWork = works[2];
    noArtWork.coverUrl = '';
    noArtWork.isNsfw = false;

    const safeHtml = await (await app.request(`/works/${safeWork.id}?hl=zh-CN`)).text();
    const nsfwHtml = await (await app.request(`/works/${nsfwWork.id}?hl=zh-CN`)).text();
    const noArtHtml = await (await app.request(`/works/${noArtWork.id}?hl=zh-CN`)).text();
    const libHtml = await (await app.request(`/@lin?tab=library&work=${safeWork.id}&hl=zh-CN`)).text();

    expect(safeHtml).toContain('data-cover-lightbox="1"');
    expect(safeHtml).toContain('tp-cover-zoomable');
    expect(safeHtml).toContain('aria-label="查看大图"');
    expect(libHtml).toContain('id="pn-stage-boxart-wrap"');
    expect(libHtml).toContain('data-cover-lightbox="1"');

    // Placeholder SVG monogram cover MUST NOT have lightbox trigger
    const noArtWin = new Window();
    try {
      noArtWin.document.write(noArtHtml);
      const heroCover = noArtWin.document.querySelector('[data-work-cover]')!;
      expect(heroCover.hasAttribute('data-cover-lightbox')).toBe(false);
      expect(heroCover.classList.contains('tp-cover-zoomable')).toBe(false);
    } finally {
      await noArtWin.happyDOM.close();
    }

    // Interactive end-to-end test via the real compiled app.js (booted automatically by vitest.setup.ts)
    const win = new Window({ url: 'https://touched.page/works/test' });
    try {
      win.document.write(nsfwHtml);
      win.document.body.insertAdjacentHTML(
        'beforeend',
        `<div id="safe-test-cover" class="emby-poster-frame tp-cover-zoomable" data-cover-lightbox="1" data-cover-lightbox-src="https://cdn.example.com/safe-cover.jpg" data-cover-lightbox-alt="Safe Cover" data-cover-lightbox-nsfw="0" data-cover-lightbox-label="查看大图" role="button" tabindex="0"><img referrerpolicy="no-referrer" src="https://cdn.example.com/safe-cover.jpg" alt="Safe Cover" /></div>`,
      );

      // Safe cover opens Lightbox on 1st click
      const safeCover = win.document.getElementById('safe-test-cover') as unknown as HappyEl;
      safeCover.click();
      const dlg = win.document.getElementById('tp-cover-lightbox') as unknown as { open: boolean; hasAttribute(n: string): boolean; querySelector(s: string): HappyEl | null };
      expect(dlg).not.toBeNull();
      expect(dlg.open || dlg.hasAttribute('open')).toBe(true);
      const lbImg = dlg.querySelector('[data-cover-lightbox-img]')!;
      expect(lbImg.getAttribute('src')).toBe('https://cdn.example.com/safe-cover.jpg');
      expect(lbImg.getAttribute('referrerpolicy')).toBe('no-referrer');

      // Close via X button
      (dlg.querySelector('[data-cover-lightbox-close]') as HappyEl).click();
      expect(dlg.open || dlg.hasAttribute('open')).toBe(false);

      // NSFW cover: initially blurred -> 1st click unblurs WITHOUT opening Lightbox
      const nsfwCover = win.document.querySelector('[data-work-cover]') as unknown as HappyEl;
      expect(nsfwCover.classList.contains('is-nsfw-blurred')).toBe(true);
      nsfwCover.click();
      expect(nsfwCover.classList.contains('is-nsfw-blurred')).toBe(false);
      expect(dlg.open || dlg.hasAttribute('open')).toBe(false);

      // 2nd click while unblurred -> opens Lightbox with direct non-proxied URL
      nsfwCover.click();
      expect(dlg.open || dlg.hasAttribute('open')).toBe(true);
      expect(lbImg.getAttribute('src')).toBe('https://cdn.example.com/adult-cover.jpg');
      expect(lbImg.getAttribute('src')).not.toContain('/api/proxy/image');
      expect(lbImg.getAttribute('data-no-proxy')).toBe('1');
      expect(lbImg.getAttribute('referrerpolicy')).toBe('no-referrer');
    } finally {
      await win.happyDOM.close();
    }
  });

  it('Part 5: renders ultra-short 5-locale inline notice under Visibility on Work Editor & Blog Editor ONLY when !canPublishPublicly, linking to Settings and /guidelines#publish-unlock', async () => {
    const app = createWebApp({ defaultUserHandle: 'newbie', allowLiveFetch: false });
    const newbieProfile = app.store.profileFor('newbie')!;
    newbieProfile.canPublishPublicly = false;
    newbieProfile.invitedUnlock = false;
    newbieProfile.hasHighWeightOAuth = false;
    newbieProfile.checkinDays = [];

    const workId = Object.keys(app.store.state.works)[0];
    const expectedByLocale: Array<[string, string, string, string]> = [
      ['zh-CN', '当前账号暂未解锁公开发布，保存后仅自己可见。前往设置解锁 · 详情见 FAQ', '前往设置解锁', '详情见 FAQ'],
      ['zh-TW', '目前帳號尚未解鎖公開發佈，儲存後僅自己可見。前往設定解鎖 · 詳情見 FAQ', '前往設定解鎖', '詳情見 FAQ'],
      ['en', 'Public publishing is not unlocked yet; saved items stay private. Unlock in Settings · See FAQ', 'Unlock in Settings', 'See FAQ'],
      ['ja', '公開投稿はまだ有効になっていません（保存後は自分のみ表示）。設定で解除 · FAQ を見る', '設定で解除', 'FAQ を見る'],
      ['ko', '공개 게시가 아직 잠금 해제되지 않아 본인에게만 표시됩니다. 설정에서 해제 · FAQ 보기', '설정에서 해제', 'FAQ 보기'],
    ];

    for (const [hl, fullText, settingsLabel, faqLabel] of expectedByLocale) {
      for (const path of [
        `/@newbie/works/${workId}/edit?hl=${hl}`,
        `/works/search?mode=create&hl=${hl}`,
        `/write?hl=${hl}`,
      ]) {
        const html = await (await app.request(path, { headers: { accept: 'text/html' } })).text();
        const win = new Window();
        try {
          win.document.write(html);
          const notice = win.document.querySelector('[data-unpublished-inline-notice]')!;
          expect(notice, `${path} missing notice`).not.toBeNull();
          expect(notice.textContent?.trim()).toBe(fullText);
          const settingsLink = notice.querySelector('a[href="/settings#settings-account"]');
          const faqLink = notice.querySelector('a[href="/guidelines#publish-unlock"]');
          expect(settingsLink?.textContent).toBe(settingsLabel);
          expect(faqLink?.textContent).toBe(faqLabel);
        } finally {
          await win.happyDOM.close();
        }
      }
    }

    // Guidelines FAQ section & /community redirect reflect Tier A defaults (TL1 / 180d / 3d)
    const glHtml = await (await app.request('/guidelines?hl=zh-CN')).text();
    expect(glHtml).toContain('id="publish-unlock"');
    expect(glHtml).toContain('TL1');
    expect(glHtml).toContain('180');
    expect(glHtml).toContain('3 天');
    expect(glHtml).not.toContain('30 天');
    const communityRes = await app.request('/community', { redirect: 'manual' });
    expect(communityRes.status).toBe(302);
    expect(communityRes.headers.get('location')).toBe('/guidelines');

    // Unlocked account: notice MUST be completely absent on Work Editor & Blog Editor
    newbieProfile.canPublishPublicly = true;
    for (const path of [`/@newbie/works/${workId}/edit?hl=zh-CN`, '/works/search?mode=create&hl=zh-CN', '/write?hl=zh-CN']) {
      const html = await (await app.request(path, { headers: { accept: 'text/html' } })).text();
      expect(html).not.toContain('data-unpublished-inline-notice');
    }
  });

  it('Tier A Policy Thresholds: verifies TL1 / 180d GitHub / 3 active days defaults and dynamic env overrides', async () => {
    const now = Date.UTC(2026, 11, 4, 12, 0, 0);
    expect(getPublishUnlockThresholds()).toEqual({
      linuxdoMinTrustLevel: 1,
      githubMinAgeDays: 180,
      activeDaysRequired: 3,
    });

    // Linux.DO: TL1 unlocks, TL0 does not
    expect(evaluateOAuthAccountHighWeight({ provider: 'linuxdo', trustLevel: 0, active: true, silenced: false }, now).highWeight).toBe(false);
    expect(evaluateOAuthAccountHighWeight({ provider: 'linuxdo', trustLevel: 1, active: true, silenced: false }, now).highWeight).toBe(true);
    expect(evaluateOAuthAccountHighWeight({ provider: 'linuxdo', trustLevel: 1, active: true, silenced: true }, now).highWeight).toBe(false);

    // GitHub: 180 days unlocks, 179 days does not
    const daysAgo179 = new Date(now - 179 * 86400000);
    const daysAgo180 = new Date(now - 180 * 86400000);
    expect(evaluateOAuthAccountHighWeight({ provider: 'github', providerCreatedAt: daysAgo179 }, now).highWeight).toBe(false);
    expect(evaluateOAuthAccountHighWeight({ provider: 'github', providerCreatedAt: daysAgo180 }, now).highWeight).toBe(true);

    // Active days: 3 unlocks, 2 does not
    expect(evaluatePublicPublishEligibility({ checkinDaysCount: 2 })).toBe(false);
    expect(evaluatePublicPublishEligibility({ checkinDaysCount: 3 })).toBe(true);

    // Env overrides dynamically update thresholds & eligibility checks
    vi.stubEnv('TOUCHED_UNLOCK_LINUXDO_TL', '2');
    vi.stubEnv('TOUCHED_UNLOCK_GITHUB_DAYS', '365');
    vi.stubEnv('TOUCHED_UNLOCK_ACTIVE_DAYS', '14');
    expect(getPublishUnlockThresholds()).toEqual({
      linuxdoMinTrustLevel: 2,
      githubMinAgeDays: 365,
      activeDaysRequired: 14,
    });
    expect(evaluateOAuthAccountHighWeight({ provider: 'linuxdo', trustLevel: 1, active: true, silenced: false }, now).highWeight).toBe(false);
    expect(evaluateOAuthAccountHighWeight({ provider: 'linuxdo', trustLevel: 2, active: true, silenced: false }, now).highWeight).toBe(true);
    expect(evaluateOAuthAccountHighWeight({ provider: 'github', providerCreatedAt: daysAgo180 }, now).highWeight).toBe(false);
    expect(evaluateOAuthAccountHighWeight({ provider: 'github', providerCreatedAt: new Date(now - 365 * 86400000) }, now).highWeight).toBe(true);
    expect(evaluatePublicPublishEligibility({ checkinDaysCount: 13 })).toBe(false);
    expect(evaluatePublicPublishEligibility({ checkinDaysCount: 14 })).toBe(true);

    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const glCustom = await (await app.request('/guidelines?hl=zh-CN')).text();
    expect(glCustom).toContain('TL2');
    expect(glCustom).toContain('365');
    expect(glCustom).toContain('14 天');
  });
});
