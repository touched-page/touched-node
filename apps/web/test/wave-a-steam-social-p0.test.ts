import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp, GLOBAL_STUDY_CSS, makeEditorialCoverDataUri } from '../src/index.js';

function parseInteractiveDoc(html: string, url = 'http://localhost/') {
  const win = new Window({ url });
  win.document.write(html);
  return { win, doc: win.document, close: () => win.happyDOM.close() };
}

describe('De-Roughness Wave A — Steam Feed, Full-Site AJAX Social/Toast & P0 Regressions', () => {
  it('P0-A: hides delete trash icon on anonymous comments for non-author visitors and rolls back failed comment actions with error toast', async () => {
    const app = createWebApp({ defaultUserHandle: 'haruka', allowLiveFetch: false });
    const lin = app.store.studyFor('lin');
    const art = lin.articles[0];
    art.allowComments = true;
    art.comments = [
      { id: 'c-anon', authorName: '匿名旅人', content: '访客留言 #1', createdAt: '2026-11-30 10:00' },
      { id: 'c-lin', authorHandle: 'lin', authorName: '林深', content: '作者补充 #2', createdAt: '2026-11-30 10:05' },
      { id: 'c-haruka', authorHandle: 'haruka', authorName: '遥', content: '遥的回复 #3', createdAt: '2026-11-30 10:10' },
    ];

    // Non-author visitor (haruka) MUST NOT see delete button on anonymous or author comments
    const visitorHtml = await (await app.request(`/articles/${art.id}?tab=comments`)).text();
    const v = parseInteractiveDoc(visitorHtml, `http://localhost/articles/${art.id}?tab=comments`);
    try {
      expect(v.doc.querySelector('[data-delete-comment="c-anon"]')).toBeNull();
      expect(v.doc.querySelector('[data-delete-comment="c-lin"]')).toBeNull();
      expect(v.doc.querySelector('[data-delete-comment="c-haruka"]')).not.toBeNull();

      // Simulate server 500 failure on like, delete, and submit -> strict DOM rollback + error toast
      v.win.fetch = vi.fn(async () => ({
        ok: false,
        status: 500,
        json: async () => ({ errmsg: 'Server failed' }),
      })) as unknown as typeof v.win.fetch;

      const likeBtn = v.doc.querySelector('[data-like-comment="c-anon"]') as unknown as HTMLElement;
      likeBtn.click();
      await new Promise(r => setTimeout(r, 20));
      expect(likeBtn.classList.contains('is-liked')).toBe(false);
      expect(likeBtn.querySelector('[data-like-count]')?.textContent).toBe('');
      const toastAfterLike = v.doc.getElementById('tp-global-toast');
      expect(toastAfterLike?.hidden).toBe(false);
      expect(toastAfterLike?.classList.contains('is-error')).toBe(true);

      const delBtn = v.doc.querySelector('[data-delete-comment="c-haruka"]') as unknown as HTMLElement;
      delBtn.click();
      delBtn.click();
      await new Promise(r => setTimeout(r, 20));
      // Rolled back cleanly into DOM
      expect(v.doc.querySelector('[data-comment-item="c-haruka"]')).not.toBeNull();
      expect(v.doc.querySelector('[data-comment-count]')?.textContent).toBe('3');
      expect(v.doc.getElementById('tp-global-toast')?.classList.contains('is-error')).toBe(true);

      const form = v.doc.querySelector('[data-inline-reply-form]') as unknown as HTMLFormElement;
      const ta = form.querySelector('textarea[name="content"]') as unknown as HTMLTextAreaElement;
      ta.value = '会失败的新回复';
      form.dispatchEvent(new v.win.Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(r => setTimeout(r, 20));
      expect(v.doc.querySelector('[data-comment-count]')?.textContent).toBe('3');
      expect(ta.value).toBe('会失败的新回复');
      expect(v.doc.getElementById('tp-global-toast')?.classList.contains('is-error')).toBe(true);
    } finally {
      v.close();
    }

    // Article owner (lin) CAN delete anonymous comments on own post
    const ownerApp = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const oArt = ownerApp.store.studyFor('lin').articles[0];
    oArt.allowComments = true;
    oArt.comments = [{ id: 'c-anon', authorName: '匿名旅人', content: '访客留言 #1', createdAt: '2026-11-30 10:00' }];
    const ownerHtml = await (await ownerApp.request(`/articles/${oArt.id}?tab=comments`)).text();
    const o = parseInteractiveDoc(ownerHtml, `http://localhost/articles/${oArt.id}?tab=comments`);
    try {
      expect(o.doc.querySelector('[data-delete-comment="c-anon"]')).not.toBeNull();
    } finally {
      o.close();
    }
  });

  it('fixes Follow/Follower modal empty copy, plain @handle, 回关, AJAX unfollow in-place, and 关注 terminology lock', async () => {
    const app = createWebApp({ defaultUserHandle: 'haruka', allowLiveFetch: false });
    const haruka = app.store.studyFor('haruka');
    const lin = app.store.studyFor('lin');
    haruka.followingHandles = ['lin'];
    lin.followingHandles = [];

    // 1. Empty Following modal on @lin shows 还没有关注任何人 (never 暂无评价)
    const linHtml = await (await app.request('/@lin?hl=zh-CN')).text();
    const lDoc = parseInteractiveDoc(linHtml, 'http://localhost/@lin');
    try {
      const followingEmpty = lDoc.doc.querySelector('[data-follow-panel="following"] .np-follow-empty');
      expect(followingEmpty?.textContent?.trim()).toBe('还没有关注任何人');
      expect(followingEmpty?.textContent).not.toContain('暂无评价');
      // Follow dialog shows clean displayName without @handle suffix
      const followerRow = lDoc.doc.querySelector('[data-follow-panel="followers"] .np-follow-user');
      expect(followerRow?.querySelector('.np-follow-user-name strong')?.textContent).toBe('Haruka');
      expect(followerRow?.querySelector('.np-follow-user-handle')).toBeNull();
      expect(followerRow?.querySelector('.np-follow-user-name .badge-mono')).toBeNull();
    } finally {
      lDoc.close();
    }

    // 2. Own profile (@haruka): empty Followers shows 还没有人关注; follow modal omits @handle even for distinct displayName; Following modal AJAX unfollows in-place
    const harukaHtml = await (await app.request('/@haruka?hl=zh-CN')).text();
    const hDoc = parseInteractiveDoc(harukaHtml, 'http://localhost/@haruka');
    try {
      const followersEmpty = hDoc.doc.querySelector('[data-follow-panel="followers"] .np-follow-empty');
      expect(followersEmpty?.textContent?.trim()).toBe('还没有人关注');
      expect(hDoc.doc.querySelector('[data-profile-following-count]')?.textContent?.trim()).toBe('1');
      const followingRow = hDoc.doc.querySelector('[data-follow-panel="following"] .np-follow-user');
      expect(followingRow?.querySelector('.np-follow-user-name strong')?.textContent).toBe('林深');
      expect(followingRow?.querySelector('.np-follow-user-handle')).toBeNull();
      expect(followingRow?.querySelector('.np-follow-user-name .badge-mono')).toBeNull();

      hDoc.win.fetch = vi.fn(async (url: string, init?: RequestInit) =>
        app.request(url, { method: init?.method || 'POST', headers: init?.headers as Record<string, string> }),
      ) as unknown as typeof hDoc.win.fetch;

      const modalForm = hDoc.doc.querySelector('[data-follow-panel="following"] [data-follow-ajax-form][data-target-handle="lin"]') as unknown as HTMLFormElement;
      expect(modalForm).not.toBeNull();
      modalForm.dispatchEvent(new hDoc.win.Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(r => setTimeout(r, 25));

      expect(hDoc.doc.querySelector('[data-profile-following-count]')?.textContent?.trim()).toBe('0');
      const btn = modalForm.querySelector('[data-follow-toggle-btn]') as unknown as HTMLButtonElement;
      expect(btn.getAttribute('data-following')).toBe('false');
      expect(haruka.followingHandles).not.toContain('lin');
      expect(hDoc.doc.getElementById('tp-global-toast')?.hidden).toBe(false);
    } finally {
      hDoc.close();
    }

    // 3. Own Followers modal shows 回关 for unfollowed followers
    lin.followingHandles = ['haruka'];
    const harukaBackHtml = await (await app.request('/@haruka?hl=zh-CN')).text();
    const hb = parseInteractiveDoc(harukaBackHtml, 'http://localhost/@haruka');
    try {
      const followBackBtn = hb.doc.querySelector('[data-follow-panel="followers"] [data-follow-toggle-btn][data-target-handle="lin"]');
      expect(followBackBtn?.textContent?.trim()).toBe('回关');
      expect(followBackBtn?.getAttribute('data-follow-back')).toBe('true');
    } finally {
      hb.close();
    }

    // 4. /works/:id uses 关注 (never 订阅)
    const workHtml = await (await app.request('/works/disco-elysium?hl=zh-CN')).text();
    const wDoc = parseInteractiveDoc(workHtml, 'http://localhost/works/disco-elysium');
    try {
      const followBtns = Array.from(wDoc.doc.querySelectorAll('[data-inline-subscribe-btn]'));
      expect(followBtns.length).toBeGreaterThan(0);
      for (const b of followBtns) {
        expect(b.textContent?.trim()).toMatch(/^(关注|已关注)$/);
      }
    } finally {
      wDoc.close();
    }
  });

  it('renders Steam-style Home / with date dividers, compact rating-only micro-card, right rail order, and in-place collect + toast', async () => {
    const app = createWebApp({ defaultUserHandle: 'haruka', allowLiveFetch: false });
    const haruka = app.store.studyFor('haruka');
    const lin = app.store.studyFor('lin');
    haruka.followingHandles = ['lin'];

    // Ensure lin has a rating-only review AND a text review; haruka has not collected lin's first work
    const ratingOnlyState = lin.states[0];
    ratingOnlyState.summaryNote = '';
    ratingOnlyState.rating = 5;
    haruka.states = haruka.states.filter(st => st.workId !== ratingOnlyState.workId);

    const html = await (await app.request('/?tab=following&hl=zh-CN')).text();
    const { win, doc, close } = parseInteractiveDoc(html, 'http://localhost/?tab=following');
    try {
      // 1. Date group separators present
      const seps = Array.from(doc.querySelectorAll('[data-tab-panel="following"] .tp-feed-day-sep'));
      expect(seps.length).toBeGreaterThan(0);

      // 2. Rating-only review renders compact micro-card with full-height 2:3 poster & + 收藏 button
      const microCard = doc.querySelector(`[data-tab-panel="following"] article[data-review-id="${ratingOnlyState.id}"]`);
      expect(microCard?.classList.contains('tp-feed-micro-card')).toBe(true);
      expect(microCard?.querySelector('.tp-micro-poster')).not.toBeNull();
      const collectBtn = microCard?.querySelector('[data-pn-collect-work]') as unknown as HTMLButtonElement;
      expect(collectBtn).not.toBeNull();
      expect(collectBtn.textContent?.trim()).toBe('+ 收藏');

      // 3. Right rail order: search -> 我关注的人 -> 按作品找同好 -> collapsed 外部节点 (0)
      const rail = doc.querySelector('.tp-discover-rail');
      const railChildren = Array.from(rail?.children ?? []);
      const searchIdx = railChildren.findIndex(el => el.classList.contains('tp-discover-search-wrap'));
      const peopleIdx = railChildren.findIndex(el => el.hasAttribute('data-following-people-card'));
      const worksIdx = railChildren.findIndex(el => el.hasAttribute('data-discover-trending-section'));
      const extIdx = railChildren.findIndex(el => el.hasAttribute('data-external-nodes-panel'));
      expect(searchIdx).toBe(0);
      expect(peopleIdx).toBeGreaterThan(searchIdx);
      expect(worksIdx).toBeGreaterThan(peopleIdx);
      expect(extIdx).toBeGreaterThan(worksIdx);

      const extPanel = railChildren[extIdx];
      expect(extPanel.classList.contains('is-collapsed')).toBe(true);
      expect(extPanel.querySelector('[data-ext-nodes-toggle]')?.getAttribute('aria-expanded')).toBe('false');
      const extCountEl = extPanel.querySelector('[data-external-nodes-count]') as HappyElement | null;
      expect(extCountEl?.hasAttribute('hidden')).toBe(true);
      expect(extCountEl?.textContent?.trim()).toBe('');

      // Works rail cards show real work metadata (N 人评价 · 类型), never single-user progress
      const railPosterSubs = Array.from(doc.querySelectorAll('.tp-discover-works-grid .poster-sub')).map(el => el.textContent?.trim() || '');
      expect(railPosterSubs.length).toBeGreaterThan(0);
      for (const sub of railPosterSubs) {
        expect(sub).toContain('人评价');
      }

      // 4. Clicking + 收藏 collects in-place (no redirect), flips to ✓ 已在库中, and pops Toast with 去评价 →
      win.fetch = vi.fn(async (url: string, init?: RequestInit) =>
        app.request(url, {
          method: init?.method || 'POST',
          headers: init?.headers as Record<string, string>,
          body: init?.body as string,
        }),
      ) as unknown as typeof win.fetch;
      collectBtn.click();
      await new Promise(r => setTimeout(r, 25));

      expect(collectBtn.getAttribute('data-collected')).toBe('true');
      expect(collectBtn.textContent?.trim()).toBe('✓ 已在库中');
      const toast = doc.getElementById('tp-global-toast');
      expect(toast?.hidden).toBe(false);
      expect(toast?.querySelector('[data-tp-toast-action]')?.textContent?.trim()).toBe('去评价 →');
      expect(toast?.querySelector('[data-tp-toast-action]')?.getAttribute('href')).toBe(
        `/@haruka/works/${ratingOnlyState.workId}/edit`,
      );
    } finally {
      close();
    }
  });

  it('visitor library in-place collect decrements 未看宝藏 count live on desktop & mobile and pops toast', async () => {
    const app = createWebApp({ defaultUserHandle: 'haruka', allowLiveFetch: false });
    const lin = app.store.studyFor('lin');
    const haruka = app.store.studyFor('haruka');
    const targetWorkId = lin.states[0].workId;
    haruka.states = haruka.states.filter(st => st.workId !== targetWorkId);

    const html = await (await app.request(`/@lin?tab=library&work=${encodeURIComponent(targetWorkId)}`)).text();
    const { win, doc, close } = parseInteractiveDoc(html, `http://localhost/@lin?tab=library&work=${targetWorkId}`);
    try {
      const desktopUnseenEl = doc.querySelector('[data-pn-res-count="unseen"]');
      const mobUnseenEl = doc.querySelector('[data-mob-filter-resonance="unseen"] [data-mob-pill-count]');
      const beforeDesktop = Number(desktopUnseenEl?.textContent || 0);
      const beforeMob = Number(mobUnseenEl?.textContent || 0);
      expect(beforeDesktop).toBeGreaterThan(0);
      expect(beforeMob).toBe(beforeDesktop);

      win.fetch = vi.fn(async (url: string, init?: RequestInit) =>
        app.request(url, {
          method: init?.method || 'POST',
          headers: init?.headers as Record<string, string>,
          body: init?.body as string,
        }),
      ) as unknown as typeof win.fetch;

      const stageBtn = doc.getElementById('pn-stage-collect-btn') as unknown as HTMLButtonElement;
      expect(stageBtn.getAttribute('data-collected')).toBe('false');
      stageBtn.click();
      await new Promise(r => setTimeout(r, 25));

      expect(stageBtn.getAttribute('data-collected')).toBe('true');
      expect(Number(desktopUnseenEl?.textContent)).toBe(beforeDesktop - 1);
      expect(Number(mobUnseenEl?.textContent)).toBe(beforeMob - 1);
      expect(doc.getElementById('tp-global-toast')?.hidden).toBe(false);
    } finally {
      close();
    }
  });

  it('P0-D & P0-B/C: Work Editor Media tab never leaks data:image/svg+xml in input value/placeholder and CSS enforces mobile dock safe padding & TierMaker hover portal', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const work = app.store.state.works['disco-elysium'];
    const svgUri = makeEditorialCoverDataUri('测试作品', 'GAME');
    work.coverUrl = svgUri;
    const st = app.store.studyFor('lin').states.find(s => s.workId === work.id)!;
    st.customCoverUrl = svgUri;

    const html = await (await app.request(`/@lin/works/${work.id}/edit?tab=media`)).text();
    const { doc, close } = parseInteractiveDoc(html, `http://localhost/@lin/works/${work.id}/edit?tab=media`);
    try {
      const coverIn = doc.querySelector('input[name="customCoverUrl"]') as unknown as HTMLInputElement;
      expect(coverIn.value).toBe('');
      expect(coverIn.getAttribute('placeholder')).toBe('可选，输入图片网址');
      expect(coverIn.getAttribute('value')).not.toContain('data:image/svg+xml');
      expect(doc.getElementById('pn-edit-cover-preview')?.getAttribute('src')).toContain('data:image/svg+xml');
    } finally {
      close();
    }

    // Blank save preserves existing generated cover safely
    const res = await app.request(`/@lin/works/${work.id}/edit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ activeTab: 'media', customCoverUrl: '', customBackdropUrl: '' }),
    });
    expect(res.status).toBe(200);
    expect(st.customCoverUrl).toBe(svgUri);

    // CSS guards for P0-B, P0-C, Global Toast & non-stacked mobile dock clearance
    expect(GLOBAL_STUDY_CSS).toContain('.tm-workbench .poster-hover-quote');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-tm-hover-card');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-global-toast');
    expect(GLOBAL_STUDY_CSS).toContain('body:not(:has(> .tp-site-footer)) .essay-reader-shell { padding-bottom: calc(6rem + env(safe-area-inset-bottom, 0px)); }');
    expect(GLOBAL_STUDY_CSS).toContain('padding-bottom: calc(6.2rem + env(safe-area-inset-bottom, 0px));');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-site-footer {\n      display: none !important;');
  });
});
