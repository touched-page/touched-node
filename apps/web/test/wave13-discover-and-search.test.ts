import { describe, expect, it } from 'vitest';
import { Window, type HTMLButtonElement as HappyButton, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, normalizeKnownHdCoverUrl, resolvePersonalCoverUrl, sanitizeGlobalCoverUrl, workImageUrl, type CreateWebAppOptions } from '../src/index.js';
import { mergeAndInterleaveCatalogCandidates } from '../src/client/catalog-merge.js';

function createIsolatedApp(opts: Partial<CreateWebAppOptions> = {}) {
  const dir = mkdtempSync('/tmp/opencode/wave13-disc-search-');
  const app = createWebApp({
    persistFilePath: join(dir, 'state.json'),
    defaultUserHandle: null,
    enableDemoAuth: true,
    allowLiveFetch: false,
    ...opts,
  });
  return { app, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function parseDoc(html: string, url = 'http://localhost/') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('Wave 13 — Home Following Empty State & /works/search Exact-Match Boost', () => {
  it('distinguishes followingCount===0 vs followingCount>0 across all 5 locales & 全部/评价/随笔 filter pills', async () => {
    const { app, cleanup } = createIsolatedApp({ defaultUserHandle: null });
    try {
      app.store.registerStudy({ handle: 'quiet_author', displayName: '安静作者', email: 'quiet@gmail.com', authUserId: 'u-quiet' });
      app.store.registerStudy({ handle: 'follower_zero', displayName: '零关注', email: 'zero@gmail.com', authUserId: 'u-zero' });
      app.store.registerStudy({ handle: 'follower_one', displayName: '有一关注', email: 'one@gmail.com', authUserId: 'u-one' });
      app.store.studyFor('follower_one').followingHandles = ['quiet_author'];
      app.store.save();

      const zeroCookie = `tp_session_user=${await app.repo.createSession('follower_zero')}`;
      const oneCookie = `tp_session_user=${await app.repo.createSession('follower_one')}`;

      const expectedByLocale: Record<string, { zero: string; all: string; reviews: string; posts: string }> = {
        'zh-CN': {
          zero: '还没有关注',
          all: '关注的人暂无公开动态',
          reviews: '关注的人暂无公开评价',
          posts: '关注的人暂无公开随笔',
        },
        'zh-TW': {
          zero: '還沒有關注',
          all: '關注的人暫無公開動態',
          reviews: '關注的人暫無公開評價',
          posts: '關注的人暫無公開隨筆',
        },
        en: {
          zero: 'Not following anyone yet',
          all: 'No public activity from people you follow yet',
          reviews: 'No public reviews from people you follow yet',
          posts: 'No public posts from people you follow yet',
        },
        ja: {
          zero: 'まだフォローしていません',
          all: 'フォロー中の人の公開アクティビティはまだありません',
          reviews: 'フォロー中の人の公開レビューはまだありません',
          posts: 'フォロー中の人の公開投稿はまだありません',
        },
        ko: {
          zero: '아직 팔로우한 사람이 없습니다',
          all: '팔로우한 사람의 공개 활동이 아직 없습니다',
          reviews: '팔로우한 사람의 공개 평가가 아직 없습니다',
          posts: '팔로우한 사람의 공개 포스트가 아직 없습니다',
        },
      };

      for (const [hl, exp] of Object.entries(expectedByLocale)) {
        const zeroHtml = await (await app.request(`/?tab=following&hl=${hl}`, { headers: { cookie: zeroCookie } })).text();
        const zeroDoc = parseDoc(zeroHtml, `http://localhost/?tab=following&hl=${hl}`);
        try {
          const title = zeroDoc.doc.querySelector('[data-discover-subs-empty] .tp-subs-empty-title')?.textContent?.trim();
          expect(title).toBe(exp.zero);
        } finally {
          await zeroDoc.close();
        }

        const oneHtml = await (await app.request(`/?tab=following&hl=${hl}`, { headers: { cookie: oneCookie } })).text();
        const oneDoc = parseDoc(oneHtml, `http://localhost/?tab=following&hl=${hl}`);
        try {
          const emptyCard = oneDoc.doc.querySelector('[data-discover-subs-empty]') as HappyElement;
          expect(emptyCard).not.toBeNull();
          expect(emptyCard.getAttribute('data-following-count')).toBe('1');
          const titleEl = emptyCard.querySelector('.tp-subs-empty-title')!;
          expect(titleEl.textContent?.trim()).toBe(exp.all);
          expect(titleEl.textContent?.trim()).not.toBe(exp.zero);

          (oneDoc.doc.querySelector('[data-feed-filter="review"]') as HappyButton).click();
          expect(titleEl.textContent?.trim()).toBe(exp.reviews);

          (oneDoc.doc.querySelector('[data-feed-filter="article"]') as HappyButton).click();
          expect(titleEl.textContent?.trim()).toBe(exp.posts);

          (oneDoc.doc.querySelector('[data-feed-filter="all"]') as HappyButton).click();
          expect(titleEl.textContent?.trim()).toBe(exp.all);
        } finally {
          await oneDoc.close();
        }
      }

      // Mobile (360px): clicking [data-discover-focus-search] reveals sticky bar and focuses [data-discover-search-mob]
      const mobHtml = await (await app.request('/?tab=following&hl=en', { headers: { cookie: oneCookie } })).text();
      const mobWin = new Window({ url: 'http://localhost/?tab=following&hl=en', width: 360, height: 700 });
      try {
        mobWin.document.write(mobHtml);
        const stickyHead = mobWin.document.querySelector('[data-mobile-smart-sticky]') as unknown as HappyElement;
        stickyHead.classList.add('is-sticky-hidden');
        const mobInput = mobWin.document.querySelector('[data-discover-search-mob]') as unknown as HappyElement;
        const focusBtn = mobWin.document.querySelector('[data-discover-focus-search]') as unknown as HappyButton;
        focusBtn.click();
        expect(stickyHead.classList.contains('is-sticky-hidden')).toBe(false);
        expect(mobWin.document.activeElement).toBe(mobInput);
      } finally {
        await mobWin.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });

  it('boosts exact Korean, Chinese & punctuation-normalized title/alias matches to position #1 on /works/search', () => {
    const koMerged = mergeAndInterleaveCatalogCandidates(
      [
        [
          { namespace: 'bangumi', externalId: '101', title: '로판 관련 애니메이션' },
          { namespace: 'bangumi', externalId: '102', title: '다른 작품' },
        ],
        [{ namespace: 'googlebooks', externalId: 'gb-1', title: '로판 가이드북' }],
        [
          { namespace: 'novelpia', externalId: 'np-2', title: '로판 속 주인공이 나만 좋아함 외전' },
          { namespace: 'novelpia', externalId: 'np-1', title: '로판 속 주인공이 나만 좋아함' },
        ],
      ],
      { query: '로판 속 주인공이 나만 좋아함' },
    );
    expect(koMerged[0]).toMatchObject({ namespace: 'novelpia', externalId: 'np-1', title: '로판 속 주인공이 나만 좋아함' });
    expect(koMerged).toHaveLength(5);

    const zhMerged = mergeAndInterleaveCatalogCandidates(
      [
        [{ namespace: 'openlibrary', externalId: 'ol-1', title: '诡秘之主 设定集' }],
        [
          { namespace: 'bangumi', externalId: 'bgm-1', title: 'Lord of the Mysteries', altTitles: { 'zh-CN': ['诡秘之主'] } },
          { namespace: 'bangumi', externalId: 'bgm-2', title: '诡秘之主 动画版' },
        ],
        [{ namespace: 'qidian', externalId: 'qd-1', title: '诡秘之主' }],
      ],
      { query: '诡秘之主' },
    );
    expect(zhMerged.slice(0, 2).map(x => `${x.namespace}:${x.externalId}`)).toEqual(['bangumi:bgm-1', 'qidian:qd-1']);
    expect(zhMerged[2].namespace).toBe('openlibrary');

    const punctMerged = mergeAndInterleaveCatalogCandidates(
      [
        [{ namespace: 'steam', externalId: '1', title: 'Steins;Gate 0' }],
        [{ namespace: 'vndb', externalId: 'v2002', title: 'Steins;Gate' }],
      ],
      { query: 'steins gate' },
    );
    expect(punctMerged[0]).toMatchObject({ namespace: 'vndb', externalId: 'v2002' });
  });

  it('automatically upgrades verified Novelpia .wimg and Qidian /180 covers across rendering, NSFW direct, personal overlays, and ingest', () => {
    const npLow = 'https://images.novelpia.com/imagebox/cover/4ab6a725833370d1f5d3df97a7a7ef95_250972_ori.wimg';
    const npHd = 'https://images.novelpia.com/imagebox/cover/4ab6a725833370d1f5d3df97a7a7ef95_250972_ori.file';
    const qdLow = 'https://bookcover.yuewen.com/qdbimg/349573/1010868264/180';
    const qdLowSlash = 'https://bookcover.yuewen.com/qdbimg/349573/1010868264/180/';
    const qdHd = 'https://bookcover.yuewen.com/qdbimg/349573/1010868264/600';

    expect(normalizeKnownHdCoverUrl(npLow)).toBe(npHd);
    expect(normalizeKnownHdCoverUrl(qdLow)).toBe(qdHd);
    expect(normalizeKnownHdCoverUrl(qdLowSlash)).toBe(qdHd);
    expect(normalizeKnownHdCoverUrl('https://images.novelpia.com/thumb/111.wimg')).toBe('https://images.novelpia.com/thumb/111.wimg');
    expect(normalizeKnownHdCoverUrl('https://evil.example/imagebox/cover/a_ori.wimg')).toBe('https://evil.example/imagebox/cover/a_ori.wimg');
    expect(normalizeKnownHdCoverUrl('/og-default.png')).toBe('/og-default.png');

    expect(sanitizeGlobalCoverUrl(npLow)).toBe(npHd);
    expect(sanitizeGlobalCoverUrl(qdLow)).toBe(qdHd);
    expect(workImageUrl(npLow, false)).toBe(npHd);
    expect(workImageUrl(npLow, true)).toBe(npHd);
    expect(workImageUrl(qdLow, false)).toBe(qdHd);
    expect(resolvePersonalCoverUrl({ customCoverUrl: npLow, globalCoverUrl: qdLow, isOwner: true })).toBe(npHd);
    expect(resolvePersonalCoverUrl({ customCoverUrl: null, globalCoverUrl: qdLow, isOwner: false })).toBe(qdHd);
  });
});
