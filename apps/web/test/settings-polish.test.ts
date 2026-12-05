import { expect, it, vi } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { Window, type HTMLInputElement as HappyInput, type HTMLFormElement as HappyForm, type HTMLButtonElement as HappyButton } from 'happy-dom';
import { createWebApp } from '../src/index.js';
import { createWebStore } from '../src/persistence.js';
import { renderLibraryWorkbenchEvents } from '../src/client/library-workbench-events.js';
import { renderLibraryWorkbenchClicks } from '../src/client/library-workbench-clicks.js';
import { renderLibraryWorkbenchSetup } from '../src/client/library-workbench-setup.js';
import { renderNavGlider } from '../src/client/nav-glider.js';
import { NAV_CSS } from '../src/styles/nav.js';
import { GLOBAL_STUDY_CSS } from '../src/styles/index.js';
import { renderCommentsWriter } from '../src/client/comments-writer.js';

const config = { i18nStrings: { saved: 'Saved', saveFailed: 'Failed' } } as Parameters<typeof renderLibraryWorkbenchEvents>[0];
const errorLog = (message: string) => ({ id: 'log-' + message.length, syncedAt: '2026-11-07', feedUrl: 'https://example.com/feed', status: 'error' as const, articlesSynced: 0, cardsSynced: 0, message });

it.each(['getaddrinfo ENOTFOUND example.com', 'ECONNRESET', 'ETIMEDOUT', 'fetch failed'])(
  'shows a friendly RSS failure instead of %s', async message => {
    const store = createWebStore();
    vi.spyOn(store, 'fetchPublic').mockRejectedValue(new Error(message));
    expect((await store.syncRssFeed('newbie', 'https://example.com/feed')).message).toBe('订阅源暂不可达');
  });

it('cleans legacy RSS errors on disk load and after hydration, and shows only the latest summary', async () => {
  const directory = mkdtempSync('/tmp/opencode/settings-logs-');
  const path = join(directory, 'state.json');
  try {
    const original = createWebStore(path);
    original.profileFor('lin').rssSyncLogs = [errorLog('getaddrinfo ENOTFOUND example.com'), errorLog('older failure')];
    original.save();
    const store = createWebStore(path);
    expect(store.profileFor('lin').rssSyncLogs[0].message).toBe('订阅源暂不可达');
    expect(readFileSync(path, 'utf8')).not.toContain('getaddrinfo');
    store.profileFor('newbie').rssSyncLogs = [errorLog('fetch failed')];
    store.save();
    createWebStore(path);
    expect(readFileSync(path, 'utf8')).not.toContain('fetch failed');
    const app = createWebApp({ persistFilePath: path, defaultUserHandle: 'lin', allowLiveFetch: false });
    const window = new Window();
    try {
      const settingsHtml = await (await app.request('/settings')).text();
      window.document.body.innerHTML = settingsHtml;
      expect(window.document.querySelectorAll('.tp-sync-item')).toHaveLength(0);
      expect(settingsHtml).not.toContain('rss-sync');
    } finally { await window.happyDOM.close(); }
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

it('confirms key revocation, guards unsaved profile navigation, and supports keyboard saving', async () => {
  const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
  const window = new Window({ url: 'https://example.com/settings' });
  try {
    const doc = window.document;
    doc.body.innerHTML = await (await app.request('/settings')).text();
    new Function('window', 'document', renderLibraryWorkbenchEvents(config))(window, doc);
    const location = { href: '/settings' };
    const fetcher = vi.fn().mockResolvedValue(new Response('Saved'));
    const click = new Function('document', 'openStageDialog', 'closeStageDialog', 'location', 'fetch', 'FormData',
      'return (e) => {' + renderLibraryWorkbenchClicks().work + '};')(
      doc, (dialog: any) => dialog.setAttribute('open', ''), (dialog: any) => dialog.removeAttribute('open'), location, fetcher, window.FormData);
    doc.addEventListener('click', click);
    const dialog = doc.getElementById('pn-edit-confirm-dialog')!;
    const confirm = doc.querySelector('[data-confirm-primary]') as HappyButton;
    const revoke = doc.querySelector('[data-revoke-key-btn]') as HappyButton;
    const revokeSubmit = vi.fn((event: any) => event.preventDefault());
    revoke.closest('form')!.addEventListener('submit', revokeSubmit);
    revoke.click();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(revokeSubmit).not.toHaveBeenCalled();
    expect(dialog.querySelector('[data-confirm-desc]')?.textContent).toContain('密钥');
    confirm.click();
    expect(revokeSubmit).toHaveBeenCalledTimes(1);
    const form = doc.querySelector('[data-settings-profile-form]') as HappyForm;
    const input = form.querySelector('input[name="displayName"]') as HappyInput;
    input.value = 'Edited profile';
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
    expect(form.getAttribute('data-form-dirty')).toBe('true');
    const requestSubmit = vi.spyOn(form, 'requestSubmit').mockImplementation(() => {});
    for (const modifier of ['ctrlKey', 'metaKey']) {
      const event = new window.KeyboardEvent('keydown', { key: 's', [modifier]: true, bubbles: true, cancelable: true });
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
    expect(requestSubmit).toHaveBeenCalledTimes(2);
    (doc.querySelector('.header-space-tabs [data-pill-return-link="settings"]') as HappyButton).click();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(location.href).toBe('/settings');
    confirm.click();
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    expect(fetcher).toHaveBeenCalledWith(form.action, expect.objectContaining({ method: 'POST', body: expect.any(window.FormData) }));
    await vi.waitFor(() => expect(location.href).toBe('/@lin'));
    expect(form.hasAttribute('data-form-dirty')).toBe(false);
    input.dispatchEvent(new window.Event('change', { bubbles: true }));
    (doc.querySelector('.header-space-tabs [data-pill-return-link="settings"]') as HappyButton).click();
    (doc.querySelector('[data-confirm-discard]') as HappyButton).click();
    expect(form.hasAttribute('data-form-dirty')).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(1);
  } finally { await window.happyDOM.close(); }
});

it('progressively enhances the header theme and language selectors as compact pills', async () => {
  expect(NAV_CSS).toContain('height: 24px; min-height: 24px; width: auto;');
  expect(NAV_CSS).toContain('padding: 0.36rem 0.65rem; font-size: 0.78rem;');
  const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
  const window = new Window();
  try {
    const doc = window.document;
    doc.body.innerHTML = await (await app.request('/settings')).text();
    const themeSelect = doc.querySelector('.header-dropdown-menu select[name="theme"][data-theme-select][data-tp-select]') as any;
    const select = doc.querySelector('.header-dropdown-menu select[name="lang"][data-tp-select]')!;
    expect(themeSelect).not.toBeNull();
    expect(Array.from(themeSelect.options).map((o: any) => o.value)).toEqual(['system', 'dark', 'light']);
    expect(Array.from(themeSelect.options).map((o: any) => o.textContent)).toEqual(['跟随系统', '深色', '浅色']);
    expect(select).not.toBeNull();
    doc.documentElement.setAttribute('data-theme-mode', 'system');
    const navGlider = renderNavGlider(config);
    const script = navGlider.setup + renderLibraryWorkbenchSetup(config).replace("if (typeof window !== 'undefined' && typeof window.happyDOM !== 'undefined') return;", '') + navGlider.after;
    new Function('window', 'document', 'localStorage', 'sessionStorage', 'requestAnimationFrame', script)(
      window, doc, window.localStorage, window.sessionStorage, (cb: () => void) => cb());
    expect(themeSelect.value).toBe('system');
    expect(themeSelect.parentElement?.querySelector('.tp-custom-select .tp-select-label')?.textContent).toBe('跟随系统');
    themeSelect.value = 'light';
    themeSelect.dispatchEvent(new window.Event('change', { bubbles: true }));
    expect(doc.documentElement.getAttribute('data-theme-mode')).toBe('light');
    expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
    expect(window.localStorage.getItem('tp-theme')).toBe('light');
    expect(select.parentElement?.querySelector('.tp-custom-select .tp-select-trigger')).not.toBeNull();
    expect(select.classList.contains('sr-only')).toBe(true);
    const style = doc.createElement('style');
    style.textContent = GLOBAL_STUDY_CSS;
    doc.head.appendChild(style);
    const wrapper = doc.querySelector('.header-dropdown-menu .tp-custom-select.tp-custom-select-form')!;
    const wrapperComputed = window.getComputedStyle(wrapper);
    expect(wrapperComputed.flexGrow).toBe('0');
    expect(wrapperComputed.width).toBe('auto');
    expect(wrapperComputed.marginLeft).toBe('auto');
    const trigger = doc.querySelector('.header-dropdown-menu .tp-select-trigger')!;
    const computed = window.getComputedStyle(trigger);
    expect(computed.height).toBe('24px');
    expect(computed.borderRadius).toBe('999px');
  } finally { await window.happyDOM.close(); }
});

it.each(['validation', 'network'])('preserves unsaved settings when saving before leaving fails: %s', async failure => {
  const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
  const window = new Window({ url: 'https://example.com/settings' });
  try {
    const doc = window.document;
    doc.body.innerHTML = await (await app.request('/settings')).text();
    new Function('window', 'document', renderLibraryWorkbenchEvents(config))(window, doc);
    const location = { href: '/settings' };
    const fetcher = vi.fn(async (_url: string, init: { body: { entries(): IterableIterator<[string, unknown]> } }) => {
      if (failure === 'network') throw new Error('offline');
      const response = await app.request('/settings/profile', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.fromEntries(init.body.entries())),
      });
      expect(response.status).toBe(400);
      return response;
    });
    const click = new Function('document', 'openStageDialog', 'closeStageDialog', 'location', 'fetch', 'FormData',
      'return (e) => {' + renderLibraryWorkbenchClicks().work + '};')(
      doc, (dialog: any) => dialog.setAttribute('open', ''), (dialog: any) => dialog.removeAttribute('open'), location, fetcher, window.FormData);
    doc.addEventListener('click', click);
    const form = doc.querySelector('[data-settings-profile-form]') as HappyForm;
    const nickname = form.querySelector('[name="displayName"]') as HappyInput;
    const bio = form.querySelector('[name="bio"]') as HappyInput;
    const overlongBio = '简'.repeat(245);
    nickname.value = 'Unsaved nickname';
    bio.value = overlongBio;
    bio.dispatchEvent(new window.Event('input', { bubbles: true }));
    (doc.querySelector('.header-space-tabs [data-pill-return-link="settings"]') as HappyButton).click();
    (doc.querySelector('[data-confirm-primary]') as HappyButton).click();
    await vi.waitFor(() => expect(doc.querySelector('.tp-settings-shell .tp-settings-toast')?.textContent)
      .toContain(failure === 'validation' ? '240' : '保存失败'));
    expect(location.href).toBe('/settings');
    expect(form.getAttribute('data-form-dirty')).toBe('true');
    expect(nickname.value).toBe('Unsaved nickname');
    expect(bio.value).toBe(overlongBio);
    expect(app.store.studyFor('lin').displayName).not.toBe('Unsaved nickname');
  } finally { await window.happyDOM.close(); }
});

it('normalizes RSS pubDate strings, localizes owner-only blog edit links, and collapses >3 inline replies on Posts', async () => {
  const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
  const art = app.store.studyFor('lin').articles[0];
  art.publishedAt = 'Tue, 18 Nov 2025 23:00:00 GMT';
  art.comments = [
    { id: 'c-root', authorHandle: 'lin', authorName: '林深', content: '@@lin 测试回应', createdAt: '2026-11-08 09:00' },
    ...Array.from({ length: 5 }, (_, i) => ({
      id: `c-child-${i}`,
      authorHandle: 'lin',
      authorName: '林深',
      content: `子回应 ${i}`,
      pid: 'c-root',
      rid: 'c-root',
      createdAt: `2026-11-08 09:0${i + 1}`,
    })),
  ];
  const jaLinHtml = await (await app.request('/@lin?tab=blog&hl=ja')).text();
  expect(jaLinHtml).toContain('2025-11-18 ·');
  expect(jaLinHtml).not.toContain('Tue, 18 Nov 2025');
  expect(jaLinHtml).toMatch(new RegExp(`data-edit-article-link="${art.id}"[^>]*>[\\s\\S]*?編集[\\s\\S]*?</a>`));
  expect(jaLinHtml).toContain('data-article-comment-count="6"');
  expect(jaLinHtml).toContain('6 件の返信');
  // The shared client script references this selector even when no form is rendered.
  expect(jaLinHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')).not.toContain('data-inline-reply-form');
  const articleHtml = await (await app.request(`/articles/${art.id}?hl=ja`)).text();
  expect(articleHtml).toContain('id="comments"');
  for (const tab of ['article', 'comments']) expect(articleHtml).toContain(`data-np-tab-btn="${tab}"`);
  expect(articleHtml).not.toContain('data-np-tab-btn="context"');
  expect(articleHtml).toContain('<span class="comment-mention">@lin</span> 测试回应');
  expect(articleHtml).not.toContain('@@lin');
  expect(articleHtml).toContain('他 2 件の返信を表示');
  const workHtml = await (await app.request('/works/disco-elysium?hl=ja')).text();
  expect(workHtml).not.toContain('class="comment-list"');
  const jaHarukaHtml = await (await app.request('/@haruka?tab=blog&hl=ja')).text();
  expect(jaHarukaHtml).not.toContain('data-edit-article-link=');
});

it('sends reply pid/rid, nests optimistic replies, toggles likes, and confirms cascade deletion', async () => {
  const window = new Window({ url: 'https://touched.page/articles/test' });
  try {
    window.document.body.innerHTML = `<section class="comment-list tp-article-comments-section"><span data-comment-count>1</span><div data-article-comments-items>
      <div class="comment-item tp-article-comment-item" data-comment-id="root"><div class="tp-comment-body"><button data-reply-to="Lin" data-comment-id="root">Reply</button>
      <button data-like-comment="root"><span data-like-count>0</span></button><button data-delete-comment="root"><svg viewBox="0 0 24 24"><path d="M3 6h18"/></svg><span class="sr-only">×</span></button>
      <div class="comment-prose">Root</div><div data-comment-children="root"></div></div></div></div>
      <span data-reply-form-home></span><form class="tp-article-reply-form" data-inline-reply-form data-comment-composer data-comment-mode-state="markdown" data-target-type="article" data-target-id="test">
      <div data-replying-bar hidden><span data-replying-label></span><button type="button" data-replying-cancel>Cancel</button></div>
      <button type="button" data-comment-md="bold">Bold</button><div class="tp-comment-mode-switch"><button type="button" data-comment-mode="live">Rich text</button><button type="button" data-comment-mode="markdown" class="is-active">Markdown</button></div>
      <span data-comment-char-count>0/1000</span><div data-comment-live-stage hidden></div><textarea name="reply" placeholder="Reply here"></textarea></form></section>`;
    const fetchMock = vi.fn(async (_url: string, _options: RequestInit) => ({ ok: true, json: async () => ({ comment: { id: 'child', rid: 'root' } }) }));
    window.fetch = fetchMock as unknown as typeof window.fetch;
    (window as unknown as Record<string, unknown>).__tpLoadTiptapModule = async () => ({
      createCommentEditor: ({ element, content }: { element: HTMLElement; content?: string }) => {
        element.innerHTML = `<div class="ProseMirror" contenteditable="true">${content || ''}</div>`;
        let currentMd = '';
        return {
          editor: { isDestroyed: false },
          getMarkdown: () => currentMd || (form.querySelector('textarea') as HTMLTextAreaElement)?.value || '',
          setHtmlContent: (html: string) => { element.innerHTML = `<div class="ProseMirror" contenteditable="true">${html}</div>`; },
          clear: () => { currentMd = ''; element.innerHTML = '<div class="ProseMirror" contenteditable="true"></div>'; },
          focus: () => {},
          setPlaceholder: () => {},
          runCommand: () => true,
          insertText: () => true,
          insertSticker: () => true,
          getLinkState: () => ({ isActive: false, href: '', selectedText: '' }),
          getActiveStates: () => ({}),
          destroy: () => {},
        };
      },
    });
    const parts = renderCommentsWriter({ currentUserHandle: 'lin', currentUserAvatarUrl: 'https://example.com/avatar.png', i18nStrings: {
      replyMarkup: '<strong>Lin</strong><span>Just now</span>', justNow: 'Just now', replyLabel: 'Reply', deleteCommentLabel: 'Delete',
    } } as Parameters<typeof renderCommentsWriter>[0]);
    window.eval(`${parts.after}\ndocument.addEventListener('click', e => { ${parts.clicks.discover} });
      document.addEventListener('submit', e => { ${parts.submit} });`);
    const form = window.document.querySelector('form')!;
    (form.querySelector('[data-comment-mode="markdown"]') as unknown as HappyButton).click();
    const previousSibling = () => {
      const siblings = Array.from(form.parentElement!.children);
      return siblings[siblings.indexOf(form) - 1];
    };
    (window.document.querySelector('[data-reply-to]') as unknown as HappyButton).click();
    expect(form.classList.contains('is-inline-mounted')).toBe(true);
    expect(previousSibling()?.classList.contains('comment-prose')).toBe(true);
    form.querySelector('textarea')!.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(previousSibling()?.hasAttribute('data-reply-form-home')).toBe(true);
    (window.document.querySelector('[data-reply-to]') as unknown as HappyButton).click();
    expect(form.getAttribute('data-reply-pid')).toBe('root');
    expect(form.getAttribute('data-reply-rid')).toBe('root');
    expect(form.querySelector('textarea')?.placeholder).toBe('@Lin...');
    (window.document.querySelector('[data-reply-to]') as unknown as HappyButton).click();
    expect(form.classList.contains('is-inline-mounted')).toBe(false);
    expect(form.querySelector('textarea')?.placeholder).toBe('Reply here');
    (window.document.querySelector('[data-reply-to]') as unknown as HappyButton).click();
    const composer = form.querySelector('textarea')!;
    composer.value = 'abc'; composer.setSelectionRange(0, 3);
    (form.querySelector('[data-comment-md="bold"]') as unknown as HappyButton).click();
    expect(composer.value).toBe('**abc**');
    expect(form.querySelector('[data-comment-char-count]')?.textContent).toBe('7 / 2000');
    const liveBtn = form.querySelector('[data-comment-mode="live"]') as unknown as HappyButton;
    const mdBtn = form.querySelector('[data-comment-mode="markdown"]') as unknown as HappyButton;
    liveBtn.click();
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(form.querySelector('[data-comment-live-stage]')?.innerHTML).toContain('<strong>abc</strong>');
    expect(composer.hidden).toBe(true);
    mdBtn.click();
    expect(composer.hidden).toBe(false);
    composer.value = '<script>x</script>';
    liveBtn.click();
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(form.querySelector('[data-comment-live-stage] script')).toBeNull();
    mdBtn.click(); expect(composer.hidden).toBe(false);
    (form.querySelector('[name="reply"]') as unknown as HappyInput).value = 'Nested reply';
    form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toMatchObject({ pid: 'root', rid: 'root', replyTo: 'Lin' });
    expect(window.document.querySelector('[data-comment-children="root"] .is-child-comment')).not.toBeNull();
    expect(window.document.querySelector('.is-child-comment .tp-avatar-img')?.getAttribute('src')).toBe('https://example.com/avatar.png');
    expect(window.document.querySelector('.is-child-comment .comment-mention')).toBeNull();
    expect(window.document.querySelector('[data-comment-children="root"] > .is-child-comment')).not.toBeNull();
    expect(window.document.querySelector('details.tp-child-more-drawer')).toBeNull();
    expect(form.querySelector('[data-comment-char-count]')?.textContent).toBe('0 / 2000');
    expect(previousSibling()?.hasAttribute('data-reply-form-home')).toBe(true);
    expect(form.hasAttribute('data-reply-rid')).toBe(false);
    const like = window.document.querySelector('[data-like-comment]') as unknown as HappyButton;
    like.click();
    expect(like.classList.contains('is-liked')).toBe(true);
    expect(like.querySelector('[data-like-count]')?.textContent).toBe('1');
    like.click();
    expect(like.querySelector('[data-like-count]')?.textContent).toBe('');
    expect(window.document.querySelector('.is-child-comment .tp-comment-avatar')?.hasAttribute('data-avatar-hue')).toBe(false);
    expect(window.document.querySelector('.is-child-comment .tp-comment-avatar')?.classList.contains('has-avatar-img')).toBe(true);
    const del = window.document.querySelector('[data-delete-comment="root"]') as unknown as HappyButton;
    const prevHtml = del.innerHTML;
    const timerSpy = vi.spyOn(window, 'setTimeout');
    del.click();
    expect(del.getAttribute('data-confirming')).toBe('true');
    expect(window.document.querySelector('[data-comment-count]')?.textContent).toBe('2');
    const timeout = timerSpy.mock.calls.find(([, delay]) => delay === 3000)?.[0];
    expect(typeof timeout).toBe('function');
    (timeout as () => void)();
    expect(del.innerHTML).toBe(prevHtml);
    expect(del.querySelector('svg')).not.toBeNull();
    expect(del.hasAttribute('data-prev-html')).toBe(false);
    del.click();
    del.click();
    expect(window.document.querySelector('[data-comment-count]')?.textContent).toBe('0');
    expect(window.document.querySelectorAll('.comment-item')).toHaveLength(0);
  } finally { await window.happyDOM.close(); }
});

it('persists a validated custom avatar and shares it with the header and profile pages', async () => {
  const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
  const avatarUrl = 'https://example.com/my-avatar.png';
  const post = (url: string) => app.request('/settings/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ avatarUrl: url }) });
  const response = await post(' ' + avatarUrl + ' ');
  expect(response.status).toBe(200); expect(app.store.studyFor('lin').avatarUrl).toBe(avatarUrl);
  expect(await response.text()).toContain(`class="header-user-dot"><img class="tp-avatar-img" referrerpolicy="no-referrer" src="${avatarUrl}"`);
  for (const invalid of ['javascript:alert(1)', 'data:image/svg+xml,invalid', '/not-an-avatar']) expect((await post(invalid)).status).toBe(400);
  expect(app.store.studyFor('lin').avatarUrl).toBe(avatarUrl);
  const cleared = await post('');
  expect(cleared.status).toBe(200);
  expect(app.store.studyFor('lin').avatarUrl).toBeUndefined();
  expect(await cleared.text()).not.toContain(avatarUrl);
  expect(await (await app.request('/@lin')).text()).toContain('class="np-avatar-fallback"');
});

it.each(['http', 'network'])('rolls back optimistic comments on %s failure without losing draft text', async failure => {
  const window = new Window({ url: 'https://touched.page/articles/test' });
  try {
    window.document.body.innerHTML = `<section class="comment-list"><span data-comment-count>1</span>
      <div class="tp-comment-sort-bar"><button data-comment-sort="insertedAt_asc" class="${failure === 'network' ? 'is-active' : ''}"></button></div>
      <div data-article-comments-items><div class="comment-item tp-article-comment-item" data-comment-item="existing"></div></div>
      <form data-inline-reply-form data-target-type="article" data-target-id="test"><textarea name="reply"></textarea></form></section>`;
    let reject!: (reason: Error) => void;
    let resolve!: (response: { ok: boolean }) => void;
    window.fetch = vi.fn(() => new Promise((res, rej) => { resolve = res; reject = rej; })) as unknown as typeof window.fetch;
    const parts = renderCommentsWriter({ currentUserHandle: 'lin', i18nStrings: {
      replyMarkup: '<strong>Lin</strong><span>Now</span>', justNow: 'Now', replyLabel: 'Reply', deleteCommentLabel: 'Delete',
    } } as Parameters<typeof renderCommentsWriter>[0]);
    window.eval(`${parts.after}\ndocument.addEventListener('submit', e => { ${parts.submit} });`);
    const input = window.document.querySelector('textarea')!;
    input.value = 'Keep my reply';
    window.document.querySelector('form')!.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
    expect(window.document.querySelectorAll('.comment-item')).toHaveLength(2);
    const box = window.document.querySelector('[data-article-comments-items]')!;
    const optimistic = box.children[failure === 'network' ? 1 : 0];
    expect(optimistic.querySelector('[data-like-comment="pending"] svg')).not.toBeNull();
    expect(optimistic.querySelector('[data-reply-to] svg')).not.toBeNull();
    expect(optimistic.querySelector('[data-delete-comment="pending"] svg')).not.toBeNull();
    expect(optimistic.querySelector('.tp-comment-author-meta .tp-comment-time')).not.toBeNull();
    expect(optimistic.querySelector('.tp-comment-row > .tp-comment-avatar')).not.toBeNull();
    expect(optimistic.querySelector('.tp-comment-avatar')?.getAttribute('data-avatar-hue')).toMatch(/^[0-4]$/);
    expect(optimistic.querySelector('.tp-comment-actions-row .comment-reply-trigger span')?.textContent).toBe('Reply');
    expect(optimistic.getAttribute('data-likes')).toBe('0');
    if (failure === 'http') resolve({ ok: false }); else reject(new Error('offline'));
    await new Promise(res => setTimeout(res, 0));
    expect(window.document.querySelectorAll('.comment-item')).toHaveLength(1);
    expect(window.document.querySelector('[data-comment-count]')?.textContent).toBe('1');
    expect(input.value).toBe('Keep my reply');
    window.fetch = vi.fn(async () => ({ ok: true, json: async () => ({ comment: { id: 'saved', createdAt: '2026-11-09T01:00:00Z' } }) })) as unknown as typeof window.fetch;
    window.document.querySelector('form')!.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
    await new Promise(res => setTimeout(res, 0));
    const saved = box.querySelector('[data-comment-item="saved"]')!;
    expect(saved.getAttribute('data-root-id')).toBe('saved');
    expect(saved.getAttribute('data-created-at')).toBe('2026-11-09T01:00:00Z');
    expect(saved.querySelector('[data-comment-children="saved"]')).not.toBeNull();
    expect(saved.querySelector('[data-like-comment="saved"]')).not.toBeNull();
    expect(saved.querySelector('[data-delete-comment="saved"]')).not.toBeNull();
    expect(saved.querySelector('[data-reply-rid="saved"][data-comment-id="saved"]')).not.toBeNull();
  } finally { await window.happyDOM.close(); }
});

it('omits root reply mentions, retains child reply mentions, and collapses article child overflow', async () => {
  const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
  const article = app.store.studyFor('lin').articles[0];
  article.allowComments = true;
  article.comments = [
    { id: 'root', authorName: 'RootAuthor', content: 'Root', createdAt: '2026-11-09' },
    ...Array.from({ length: 5 }, (_, i) => ({ id: `child-${i}`, authorName: i === 0 ? 'ChildAuthor' : 'OtherAuthor',
      content: `Child ${i}`, pid: i === 1 ? 'child-0' : 'root', rid: 'root', createdAt: '2026-11-09' })),
  ];
  const window = new Window();
  try {
    window.document.write(await (await app.request(`/articles/${article.id}?hl=ja`)).text());
    const directProse = window.document.querySelector('[data-comment-item="child-0"] > .tp-comment-row > .tp-comment-body > .comment-prose');
    expect(directProse).not.toBeNull();
    expect(directProse?.querySelector('.comment-mention')).toBeNull();
    const nestedProse = window.document.querySelector('[data-comment-item="child-1"] > .tp-comment-row > .tp-comment-body > .comment-prose');
    expect(nestedProse?.querySelector('.comment-mention')).toBeNull();
    const replyToBadge = window.document.querySelector('[data-comment-item="child-1"] .tp-comment-author-meta .tp-comment-reply-to');
    expect(replyToBadge?.textContent).toBe('返信 #2');
    expect(replyToBadge?.getAttribute('data-reply-target-floor')).toBe('#2');
    expect(replyToBadge?.classList.contains('comment-mention')).toBe(false);
    const childrenBox = window.document.querySelector('[data-comment-children="root"]')!;
    const directChildren = Array.from(childrenBox.children).filter(el => el.classList.contains('is-child-comment'));
    expect(directChildren).toHaveLength(3);
    const more = childrenBox.querySelector('details.tp-child-more-drawer');
    expect(more?.hasAttribute('open')).toBe(false);
    expect(more?.querySelector('summary')?.textContent).toContain('返信');
    expect(more?.querySelectorAll('.is-child-comment')).toHaveLength(2);
    expect(childrenBox.querySelectorAll('.is-child-comment')).toHaveLength(5);
  } finally { await window.happyDOM.close(); }
});
