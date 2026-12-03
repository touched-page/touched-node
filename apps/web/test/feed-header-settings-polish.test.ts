import { describe, expect, it, vi } from 'vitest';
import { Window, type HTMLElement as HappyElement } from 'happy-dom';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { NAV_CSS } from '../src/styles/nav.js';
import { SETTINGS_NAV_CSS } from '../src/styles/settings-nav.js';
import { SETTINGS_MOBILE_CSS } from '../src/styles/settings-mobile.js';
import { SETTINGS_NAV_MESSAGES } from '../src/locales/settings-nav.js';

function createIsolatedApp(defaultUserHandle: string | null = 'lin') {
  const dir = mkdtempSync('/tmp/opencode/feed-header-settings-');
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

describe('Feed Card Footer, Desktop Header Grid Centering & /settings Plan A Nav', () => {
  it('places review footer (展开全文 + ♡) inside left .feed-media-main on Discover and shares one 28px footer row on /works/:id', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const lin = app.store.studyFor('lin');
      await app.repo.setPersonalizationEnabled('lin', false);
      const ratingOnly = lin.states[0];
      const longState = lin.states[1];
      ratingOnly.summaryNote = '';
      ratingOnly.rating = 5;
      ratingOnly.updatedAt = '2026-11-30T12:00:00.000Z';
      longState.updatedAt = '2026-11-30T11:00:00.000Z';
      longState.summaryNote = [
        '这是一句清晰简短的首行金句。',
        '第一段长评详细讨论了叙事结构与角色弧光，在反复重温的过程中越来越能感受到作者埋藏的伏笔。',
        '第二段继续展开配乐与节奏控制，哪怕放到多年之后再看依然不过时，每一处停顿都很克制。',
        '第三段补充了整体收束给人的余韵，非常适合在一个安静的雨夜一口气读完并慢慢回味。',
        '第四段再补足一段观察，确保卡片处于默认折叠状态并显示展开全文按钮。',
      ].join('\n\n');

      // 1. Discover /
      const discHtml = await (await app.request('/?tab=latest')).text();
      const disc = parseDoc(discHtml, 'http://localhost/?tab=latest');
      try {
        const ratingCard = disc.doc.querySelector(`article[data-review-id="${ratingOnly.id}"]`) as unknown as HappyElement;
        expect(ratingCard).not.toBeNull();
        expect(ratingCard.classList.contains('tp-feed-micro-card')).toBe(true);
        const ratingMicroMain = ratingCard.querySelector('.tp-micro-main');
        expect(ratingMicroMain).not.toBeNull();
        const ratingFooter = ratingMicroMain?.querySelector('.tp-review-card-footer');
        expect(ratingFooter).not.toBeNull();
        expect(ratingFooter?.querySelector('[data-review-like-btn]')).not.toBeNull();
        expect(ratingFooter?.querySelector('[data-review-expand]')).toBeNull();
        // Zero direct-child footer outside .tp-micro-main
        expect(Array.from(ratingCard.children).some(c => c.classList.contains('tp-review-card-footer'))).toBe(false);

        const longCard = disc.doc.querySelector(`article[data-review-id="${longState.id}"]`) as unknown as HappyElement;
        expect(longCard).not.toBeNull();
        const longExpandWrap = longCard.querySelector('.tp-card-expand-wrap[data-review-expand-root]') as unknown as HappyElement;
        expect(longExpandWrap).not.toBeNull();
        const longFooter = longExpandWrap.querySelector('.tp-review-card-footer.has-expand');
        expect(longFooter).not.toBeNull();
        expect(longFooter?.parentElement).toBe(longExpandWrap);
        const expandBtn = longFooter?.querySelector('[data-review-expand]') as unknown as HappyElement;
        const likeBtn = longFooter?.querySelector('[data-review-like-btn]') as unknown as HappyElement;
        expect(expandBtn).not.toBeNull();
        expect(likeBtn).not.toBeNull();
        // Expand & collapse toggle works when button lives inside full-width .tp-review-card-footer
        const bodyEl = longExpandWrap.querySelector('[data-review-body]') as unknown as HappyElement;
        expect(bodyEl.classList.contains('is-clamped')).toBe(true);
        expandBtn.click();
        expect(expandBtn.getAttribute('aria-expanded')).toBe('true');
        expect(bodyEl.classList.contains('is-clamped')).toBe(false);
        expandBtn.click();
        expect(expandBtn.getAttribute('aria-expanded')).toBe('false');
        expect(bodyEl.classList.contains('is-clamped')).toBe(true);
      } finally {
        await disc.close();
      }

      // 2. Work Detail /works/:id
      const workHtml = await (await app.request(`/works/${encodeURIComponent(longState.workId)}?sort=latest`)).text();
      const workDoc = parseDoc(workHtml, `http://localhost/works/${encodeURIComponent(longState.workId)}`);
      try {
        const workCard = workDoc.doc.querySelector(`article[data-review-id="${longState.id}"]`);
        const stack = workCard?.querySelector('.tp-review-card-stack[data-review-expand-root]');
        const footer = stack?.querySelector('.tp-review-card-footer.has-expand');
        expect(footer?.parentElement).toBe(stack);
        expect(footer?.querySelector('[data-review-expand]')).not.toBeNull();
        expect(footer?.querySelector('[data-review-like-btn]')).not.toBeNull();
      } finally {
        await workDoc.close();
      }
    } finally {
      cleanup();
    }
  });

  it('orders post card footer with 阅读全文/回应/♡ on left and owner ✎ edit icon inside .tp-post-footer-right', async () => {
    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const art = app.store.studyFor('lin').articles[0];
      await app.repo.setPersonalizationEnabled('lin', false);
      art.publishedAt = '2026-11-30T12:00:00.000Z';
      art.originalUrl = undefined;
      art.comments = [{ id: 'c1', authorHandle: 'haruka', authorName: 'Haruka', content: '好文', createdAt: '2026-11-28' }];

      // Owner sees reading/interaction controls on left and ✎ on right
      const ownerDoc = parseDoc(await (await app.request('/?tab=latest')).text());
      try {
        const card = ownerDoc.doc.querySelector(`article[data-article-id="${art.id}"]`);
        const left = card?.querySelector('[data-post-card-footer] .tp-post-card-footer-left');
        const right = card?.querySelector('[data-post-card-footer] .tp-post-footer-right');
        expect(left?.querySelector('.tp-post-footer-read')).not.toBeNull();
        expect(left?.querySelector('.comment-count-link')).not.toBeNull();
        expect(left?.querySelector('[data-article-like-btn]')).not.toBeNull();
        expect(left?.querySelector(`[data-edit-article-link="${art.id}"]`)).toBeNull();
        expect(right?.querySelector(`[data-edit-article-link="${art.id}"] svg`)).not.toBeNull();
      } finally {
        await ownerDoc.close();
      }

      // Visitor sees exact same left reading flow and no right edit icon
      const harukaCookie = `tp_session_user=${await app.repo.createSession('haruka')}`;
      const visitorDoc = parseDoc(await (await app.request('/?tab=latest', { headers: { cookie: harukaCookie } })).text());
      try {
        const card = visitorDoc.doc.querySelector(`article[data-article-id="${art.id}"]`);
        const left = card?.querySelector('[data-post-card-footer] .tp-post-card-footer-left');
        expect(left?.querySelector('.tp-post-footer-read')).not.toBeNull();
        expect(left?.querySelector('.comment-count-link')).not.toBeNull();
        expect(left?.querySelector('[data-article-like-btn]')).not.toBeNull();
        expect(card?.querySelector(`[data-edit-article-link="${art.id}"]`)).toBeNull();
        expect(card?.querySelector('.tp-post-footer-right')).toBeNull();
      } finally {
        await visitorDoc.close();
      }
    } finally {
      cleanup();
    }
  });

  it('uses desktop 3-column grid (1fr auto 1fr) in .site-header-inner with centered pill and pinned right actions', () => {
    expect(NAV_CSS).toContain('grid-template-columns: 1fr auto 1fr');
    expect(NAV_CSS).toMatch(/\.brand-identity\s*\{[^}]*justify-self:\s*start/);
    expect(NAV_CSS).toMatch(/\.site-nav\.header-space-tabs\s*\{[^}]*grid-column:\s*2;\s*justify-self:\s*center/);
    expect(NAV_CSS).toMatch(/\.header-actions\s*\{[^}]*grid-column:\s*3;\s*justify-self:\s*end/);
  });

  it('renders /settings Plan A 4-section anchor nav with pure-text header pill across all 5 locales, handles smooth hash sync & #pwa-install mapping', async () => {
    expect(GLOBAL_STUDY_CSS).toContain('max-width: 1020px');
    expect(GLOBAL_STUDY_CSS).toContain('grid-template-columns: 192px minmax(0, 1fr)');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-settings-nav');

    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const expectedLocales = {
        'zh-CN': { sections: ['资料与评价', '扩展与密钥', '数据与协议', '应用与账号'], pill: ['空间', '设置'] },
        'zh-TW': { sections: ['資料與評價', '擴充與金鑰', '資料與協議', '應用與帳號'], pill: ['空間', '設定'] },
        en: { sections: ['Profile & Tiers', 'Extension & Keys', 'Data & Protocol', 'App & Account'], pill: ['Space', 'Settings'] },
        ja: { sections: ['プロフィール・評価', '拡張機能・APIキー', 'データ・プロトコル', 'アプリ・アカウント'], pill: ['スペース', '設定'] },
        ko: { sections: ['프로필 및 평가', '확장 및 API 키', '데이터 및 프로토콜', '앱 및 계정'], pill: ['공간', '설정'] },
      } as const;

      for (const [hl, expected] of Object.entries(expectedLocales)) {
        const res = await app.request(`/settings?hl=${hl}`);
        expect(res.status).toBe(200);
        const html = await res.text();
        const parsed = parseDoc(html, `http://localhost/settings?hl=${hl}`);
        try {
          // Pure-text Liquid-Glass Pill ([ 空间  设置 ]) and zero redundant desktop banner row
          const pillItems = Array.from(parsed.doc.querySelectorAll('.header-space-tabs .np-tab-trigger'));
          expect(pillItems.map(a => a.textContent?.trim())).toEqual([...expected.pill]);
          expect(pillItems[0].getAttribute('href')).toBe('/@lin');
          expect(pillItems[1].classList.contains('is-active')).toBe(true);
          expect(parsed.doc.querySelector('.tp-settings-header')).toBeNull();
          // 4 semantic anchor sections
          for (const id of ['settings-profile', 'settings-keys', 'settings-protocol', 'settings-account']) {
            expect(parsed.doc.getElementById(id), `Missing #${id} for ${hl}`).not.toBeNull();
          }
          // #pwa-install nested under #settings-account
          expect(parsed.doc.querySelector('#settings-account #pwa-install')).not.toBeNull();

          const nav = parsed.doc.querySelector('[data-settings-nav]');
          expect(nav?.getAttribute('aria-label')).toBe(SETTINGS_NAV_MESSAGES[hl as keyof typeof SETTINGS_NAV_MESSAGES]['settingsNav.ariaLabel']);
          const links = Array.from(parsed.doc.querySelectorAll('[data-settings-nav-link]'));
          expect(links.map(a => a.getAttribute('href'))).toEqual([
            '#settings-profile',
            '#settings-keys',
            '#settings-protocol',
            '#settings-account',
          ]);
          expect(links.map(a => a.textContent?.trim())).toEqual([...expected.sections]);
          for (const link of links) {
            expect(link.querySelector('svg')).not.toBeNull();
            expect(link.textContent || '').not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
          }
        } finally {
          await parsed.close();
        }
      }

      // Click nav updates hash via replaceState & preserves dirty profile input; initial #pwa-install highlights #settings-account
      const html = await (await app.request('/settings')).text();
      const deep = parseDoc(html, 'http://localhost/settings#pwa-install');
      try {
        const acctLink = deep.doc.querySelector('[data-settings-target="settings-account"]') as unknown as HappyElement;
        expect(acctLink.classList.contains('is-active')).toBe(true);
        expect(acctLink.getAttribute('aria-current')).toBe('location');

        const nameInput = deep.doc.querySelector('input[name="displayName"]') as unknown as HTMLInputElement;
        nameInput.value = '未保存昵称';
        const replaceSpy = vi.spyOn(deep.win.history, 'replaceState');
        const protoLink = deep.doc.querySelector('[data-settings-target="settings-protocol"]') as unknown as HappyElement;
        protoLink.click();
        expect(protoLink.classList.contains('is-active')).toBe(true);
        expect(acctLink.classList.contains('is-active')).toBe(false);
        expect(replaceSpy).toHaveBeenCalledWith(null, '', '#settings-protocol');
        expect(nameInput.value).toBe('未保存昵称');
      } finally {
        await deep.close();
      }
    } finally {
      cleanup();
    }
  });

  it('renders mobile /settings Scheme A (iOS Drill-Down Overview + Grouped Inset Cards) while preserving Desktop 2-col sticky nav', async () => {
    expect(SETTINGS_NAV_CSS).toContain('grid-template-columns: 192px minmax(0, 1fr);');
    expect(SETTINGS_MOBILE_CSS).toContain('.tp-settings-mob-home,');
    expect(SETTINGS_MOBILE_CSS).toContain('.tp-settings-mob-subbar {');
    expect(SETTINGS_MOBILE_CSS).toContain('display: none;');
    expect(SETTINGS_MOBILE_CSS).toContain('@media (max-width: 860px)');
    expect(SETTINGS_MOBILE_CSS).toContain('.tp-settings-shell[data-mobile-view="section"][data-mobile-section="settings-keys"] #settings-keys');
    expect(SETTINGS_MOBILE_CSS).toContain('.tp-settings-shell .tp-settings-nav {\n      display: none !important;');

    const { app, cleanup } = createIsolatedApp('lin');
    try {
      const html = await (await app.request('/settings')).text();
      const win = new Window({ url: 'http://localhost/settings', width: 360, height: 700 });
      try {
        win.document.write(html);
        const shell = win.document.querySelector('[data-settings-shell]') as unknown as HTMLElement;
        expect(shell).not.toBeNull();
        expect(shell.getAttribute('data-mobile-view')).toBe('home');
        expect(win.document.querySelector('[data-settings-mob-account]')).not.toBeNull();
        const mobRows = Array.from(win.document.querySelectorAll('[data-settings-mob-row]')) as unknown as HappyElement[];
        expect(mobRows.map(r => r.getAttribute('data-settings-mob-row'))).toEqual([
          'settings-profile',
          'settings-keys',
          'settings-protocol',
          'settings-account',
        ]);

        // Tap '扩展与密钥' -> pushes #settings-keys, enters section view, hides mobile Save button
        const pushSpy = vi.spyOn(win.history, 'pushState');
        mobRows[1].click();
        expect(shell.getAttribute('data-mobile-view')).toBe('section');
        expect(shell.getAttribute('data-mobile-section')).toBe('settings-keys');
        expect(win.document.querySelector('[data-settings-mob-title]')?.textContent?.trim()).toBe('扩展与密钥');
        expect((win.document.querySelector('[data-settings-mob-save]') as unknown as HTMLButtonElement).hidden).toBe(true);
        expect(pushSpy).toHaveBeenCalledWith(
          { settingsMobileSection: 'settings-keys', fromOverview: true },
          '',
          '/settings#settings-keys',
        );

        // Tap Back -> returns to Overview
        const backBtn = win.document.querySelector('[data-settings-mob-back]') as unknown as HappyElement;
        const backSpy = vi.spyOn(win.history, 'back').mockImplementation(() => {
          win.history.replaceState(null, '', '/settings');
          win.dispatchEvent(new win.Event('popstate'));
        });
        backBtn.click();
        expect(backSpy).toHaveBeenCalledOnce();
        expect(shell.getAttribute('data-mobile-view')).toBe('home');
        expect(shell.hasAttribute('data-mobile-section')).toBe(false);

        // Tap '资料与评价' -> enters profile sub-page and shows single top-right Save CTA bound to profile form
        mobRows[0].click();
        expect(shell.getAttribute('data-mobile-view')).toBe('section');
        expect(shell.getAttribute('data-mobile-section')).toBe('settings-profile');
        const mobSave = win.document.querySelector('[data-settings-mob-save]') as unknown as HTMLButtonElement;
        expect(mobSave.hidden).toBe(false);
        expect(mobSave.getAttribute('form')).toBe('tp-settings-profile-form');
        expect(win.document.getElementById('tp-settings-profile-form')).not.toBeNull();
      } finally {
        await win.happyDOM.close();
      }
    } finally {
      cleanup();
    }
  });
});
