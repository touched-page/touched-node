import { afterEach, describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';
import { renderCommentMarkdownHtml } from '../src/utils/comment-markdown.js';
import { createTouchedCommentEditor, serializeCommentTiptapToMarkdown } from '../src/client/tiptap-comment-api.js';
import { renderCommentsWriter } from '../src/client/comments-writer.js';
import { renderStickerPickerScript } from '../src/client/sticker-picker.js';
import { renderReviewDisplayScript } from '../src/client/review-display.js';
import { renderMobileSmartStickyScript } from '../src/client/mobile-smart-sticky.js';
import { buildStickerPacksResponse } from '@touched/shared';

async function withHappyDomGlobals<T>(win: Window, fn: () => Promise<T> | T): Promise<T> {
  const g = globalThis as unknown as Record<string, unknown>;
  const keys = ['window', 'document', 'Node', 'HTMLElement', 'Element', 'DOMParser', 'Range', 'getSelection', 'requestAnimationFrame', 'cancelAnimationFrame'] as const;
  const prev = Object.fromEntries(keys.map(k => [k, g[k]]));
  Object.assign(g, {
    window: win, document: win.document, Node: win.Node, HTMLElement: win.HTMLElement, Element: win.Element,
    DOMParser: win.DOMParser, Range: win.Range, getSelection: win.getSelection.bind(win),
    requestAnimationFrame: (cb: FrameRequestCallback) => { cb(0); return 1; }, cancelAnimationFrame: () => {},
  });
  // Per W3C Selection API, browsers queue a task for `selectionchange`; happy-dom fires it
  // synchronously inside Selection.collapse(), causing prosemirror-view >= 1.44 to re-entrantly collapse ranges.
  const origDocDispatch = win.document.dispatchEvent.bind(win.document);
  let selTimer: ReturnType<typeof setTimeout> | null = null;
  let active = true;
  win.document.dispatchEvent = ((event: Event) => {
    if (event?.type !== 'selectionchange') return origDocDispatch(event);
    if (!selTimer) {
      selTimer = setTimeout(() => { selTimer = null; if (active) origDocDispatch(event); }, 0);
    }
    return true;
  }) as typeof win.document.dispatchEvent;
  try {
    return await fn();
  } finally {
    active = false;
    if (selTimer) clearTimeout(selTimer);
    win.document.dispatchEvent = origDocDispatch;
    Object.assign(g, prev);
  }
}

describe('Wave 38 — Comment Composer Lazy-Loaded Tiptap Dual Mode', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('never injects /tiptap-editor.js in /articles/:id SSR and renders 5-locale dual-mode composer controls', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const art = app.store.studyFor('lin').articles[0]!;
    art.allowComments = true;

    const locales: Array<[string, string, string, string]> = [
      ['zh-CN', '富文本', 'https:// 链接地址', '粗体'],
      ['zh-TW', '富文本', 'https:// 連結網址', '粗體'],
      ['en', 'Rich text', 'https:// link URL', 'Bold'],
      ['ja', 'リッチ編集', 'https:// リンクURL', '太字'],
      ['ko', '리치 텍스트', 'https:// 링크 주소', '굵게'],
    ];

    for (const [hl, liveLabel, linkPlaceholder, boldLabel] of locales) {
      const html = await (await app.request(`/articles/${art.id}?tab=comments&hl=${hl}`)).text();
      expect(html).not.toContain('src="/tiptap-editor.js"');
      expect(html).not.toContain('data-comment-preview-toggle');
      expect(html).not.toContain('data-comment-preview-stage');
      const win = new Window({ url: `https://touched.page/articles/${art.id}?tab=comments&hl=${hl}` });
      try {
        win.document.write(html);
        const form = win.document.querySelector('form[data-comment-composer]')!;
        expect(form).not.toBeNull();
        expect(form.querySelector('textarea[name="content"][data-comment-input]')).not.toBeNull();
        expect(form.querySelector('.tp-comment-composer-tools .tp-comment-mode-switch')).toBeNull();
        expect(form.querySelector('.tp-article-reply-bar .tp-comment-mode-switch')).not.toBeNull();
        expect(form.querySelector('[data-comment-md="bold"]')?.getAttribute('aria-label')).toBe(boldLabel);
        expect(form.querySelector('[data-comment-mode="live"]')?.textContent?.trim()).toBe(liveLabel);
        expect(form.querySelector('[data-comment-mode="markdown"]')?.textContent?.trim()).toBe('Markdown');
        expect(form.querySelector('[data-comment-link-input]')?.getAttribute('placeholder')).toBe(linkPlaceholder);
        expect(form.querySelector('[data-comment-live-stage]')?.hasAttribute('hidden')).toBe(true);
        expect(form.querySelector('[data-comment-link-bar]')?.hasAttribute('hidden')).toBe(true);
        expect(form.getAttribute('data-too-long-msg')?.length).toBeGreaterThan(4);
      } finally {
        await win.happyDOM.close();
      }
    }
  });

  it('serializes Tiptap comment documents losslessly without backslash-corrupting mentions, shortcodes, URLs, or spoilers', async () => {
    const win = new Window({ url: 'https://touched.page/articles/1' });
    try {
      await withHappyDomGlobals(win, () => {
        const host = win.document.createElement('div');
        win.document.body.appendChild(host);
        let latestMd = '';
        let submitted = 0;
        let escaped = 0;

        const handle = createTouchedCommentEditor({
          element: host as unknown as HTMLElement,
          placeholder: '写下回复…',
          onUpdate(md) { latestMd = md; },
          onSubmit() { submitted += 1; },
          onEscape() { escaped += 1; return true; },
        });

        try {
          // Empty doc -> ''
          expect(handle.getMarkdown()).toBe('');

          // Dynamic placeholder update
          handle.setPlaceholder('@haruka...');
          const firstP = host.querySelector('.ProseMirror p');
          expect(firstP?.getAttribute('data-placeholder')).toBe('@haruka...');

          // Lossless round-trip of @mentions, :shortcodes:, bare URLs, spoilers, bold/italic/strike, inline code, stickers, headings, quotes, lists, code blocks
          const sampleMd = [
            '### 小标题',
            '',
            '@user_name :smile: **粗体** *斜体* ~~删除~~ `a_b` ||**剧透** 内容||',
            '',
            '> 引用第一行\n> 引用第二行',
            '',
            '- 列表一\n- 列表二',
            '',
            '1. 编号一\n2. 编号二',
            '',
            '```\nconst a_b = 1;\n```',
            '',
            '链接 [官网](https://touched.page/works/a_b) 和 https://example.com/x_y ![sticker:ok](https://cdn.example.com/ok.png)',
          ].join('\n');

          const renderedHtml = renderCommentMarkdownHtml(sampleMd);
          handle.setHtmlContent(renderedHtml, false);
          const out = serializeCommentTiptapToMarkdown(handle.editor);

          expect(out).not.toContain('\\_');
          expect(out).not.toContain('\\@');
          expect(out).not.toContain('\\:');
          expect(out).not.toContain('\\|');
          expect(out).toContain('### 小标题');
          expect(out).toContain('@user_name');
          expect(out).toContain('**粗体**');
          expect(out).toContain('*斜体*');
          expect(out).toContain('~~删除~~');
          expect(out).toContain('`a_b`');
          expect(out).toContain('||**剧透** 内容||');
          expect(out).toContain('> 引用第一行\n> 引用第二行');
          expect(out).toContain('- 列表一\n- 列表二');
          expect(out).toContain('1. 编号一\n2. 编号二');
          expect(out).toContain('```\nconst a_b = 1;\n```');
          expect(out).toContain('[官网](https://touched.page/works/a_b)');
          expect(out).toContain('https://example.com/x_y');
          expect(out).toContain('![sticker:ok](https://cdn.example.com/ok.png)');

          // Commands: inline code on selection vs codeBlock on empty line, link reject javascript:, spoiler insert, sticker insert, kaomoji literal text
          handle.clear(false);
          handle.insertText('alpha');
          expect(latestMd).toBe('alpha');
          handle.editor.commands.setTextSelection({ from: 1, to: 6 });
          handle.runCommand('code');
          expect(handle.getMarkdown()).toBe('`alpha`');
          expect(handle.getActiveStates().code).toBe(true);
          handle.runCommand('code');
          expect(handle.getMarkdown()).toBe('alpha');

          handle.editor.commands.setTextSelection({ from: 1, to: 6 });
          expect(handle.runCommand('link', { href: 'javascript:alert(1)' })).toBe(false);
          expect(handle.runCommand('link', { href: 'https://touched.page/' })).toBe(true);
          expect(handle.getMarkdown()).toBe('[alpha](https://touched.page/)');
          expect(handle.getLinkState()).toMatchObject({ isActive: true, href: 'https://touched.page/' });
          handle.runCommand('unsetLink');
          expect(handle.getMarkdown()).toBe('alpha');

          handle.clear(false);
          handle.runCommand('code');
          expect(handle.editor.isActive('codeBlock')).toBe(true);
          handle.runCommand('code');
          expect(handle.editor.isActive('codeBlock')).toBe(false);

          handle.runCommand('heading');
          handle.insertText('标题');
          expect(handle.getMarkdown()).toBe('### 标题');
          handle.runCommand('heading');

          handle.clear(false);
          handle.runCommand('spoiler', { placeholder: '剧透' });
          expect(handle.getMarkdown()).toBe('||剧透||');

          handle.insertText(' (<_>) ');
          expect(handle.getMarkdown()).toContain('(<_>)');

          expect(handle.insertSticker({ src: 'http://bad.example/a.png', label: 'bad' })).toBe(false);
          expect(handle.insertSticker({ src: 'https://cdn.example.com/cat.webp', label: 'cat' })).toBe(true);
          expect(handle.getMarkdown()).toContain('![sticker:cat](https://cdn.example.com/cat.webp)');

          // Mod+Enter submits and Escape invokes onEscape
          const pm = host.querySelector('.ProseMirror')!;
          pm.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true }));
          expect(submitted).toBe(1);
          pm.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
          expect(escaped).toBe(1);
        } finally {
          handle.destroy();
        }
      });
    } finally {
      await win.happyDOM.close();
    }
  });

  it('lazy-loads strictly on user intent, recovers cleanly from load failure, syncs modes/link-bar/stickers/submit/rollback/teardown', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const art = app.store.studyFor('lin').articles[0]!;
    art.allowComments = true;
    const html = await (await app.request(`/articles/${art.id}?tab=comments&hl=zh-CN`)).text();
    const win = new Window({ url: `https://touched.page/articles/${art.id}?tab=comments&hl=zh-CN` });

    try {
      await withHappyDomGlobals(win, async () => {
      const loadSpy = vi.fn();
      let shouldFailLoad = true;
      (win as unknown as Record<string, unknown>).__tpLoadTiptapModule = async () => {
        loadSpy();
        if (shouldFailLoad) throw new Error('network_offline');
        return {
          createTouchedCommentEditor,
          serializeCommentTiptapToMarkdown,
        };
      };

      const toasts: Array<{ message: string; tone?: string }> = [];
      let nextFetchFail = false;
      const submittedPayloads: Array<Record<string, unknown>> = [];
      win.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.endsWith('/api/stickers')) {
          return new Response(JSON.stringify(buildStickerPacksResponse()), { status: 200, headers: { 'content-type': 'application/json' } });
        }
        if (url.endsWith('/api/comments')) {
          submittedPayloads.push(JSON.parse(String(init?.body || '{}')));
          if (nextFetchFail) return new Response(JSON.stringify({ errmsg: 'Server busy' }), { status: 500, headers: { 'content-type': 'application/json' } });
          return new Response(JSON.stringify({ comment: { id: 'c-new', rid: 'c-new', createdAt: '2026-12-05T00:00:00Z' } }), { status: 200, headers: { 'content-type': 'application/json' } });
        }
        return new Response('{}', { status: 200 });
      }) as typeof fetch;

      // Mount HTML without executing the page's full static bundle so we can wire controlled globals cleanly
      const strippedHtml = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
      win.document.write(strippedHtml);
      win.document.close();

      const comments = renderCommentsWriter({
        locale: 'zh-CN',
        currentUserHandle: 'lin_fallback',
        currentUserAvatarUrl: '',
        i18nStrings: {
          replyMarkup: '<strong></strong><span>刚刚</span>',
          justNow: '刚刚',
          replyLabel: '回复',
          deleteCommentLabel: '删除',
          stickers: { spoilerPlaceholder: '剧透', spoilerRevealHint: '点击查看剧透' },
          social: { commentSubmitFailed: '发送失败', commentDeleteFailed: '删除失败', commentLikeFailed: '点赞失败' },
        },
      } as Parameters<typeof renderCommentsWriter>[0]);
      const stickers = renderStickerPickerScript({
        locale: 'zh-CN',
        i18nStrings: { stickers: { packEmoji: '表情', packKaomoji: '颜文字' } },
      } as Parameters<typeof renderStickerPickerScript>[0]);
      const reviewDisplay = renderReviewDisplayScript();

      (win as unknown as Record<string, unknown>).showToast = (payload: { message: string; tone?: string }) => toasts.push(payload);
      win.eval(`
        ${reviewDisplay.setup}
        ${stickers.setup}
        ${comments.after}
        document.addEventListener('click', (e) => { ${stickers.clicks.stickerPicker}${comments.clicks.discover} });
        document.addEventListener('submit', (e) => { ${stickers.submit}${comments.submit} });
        ${stickers.after}
      `);

      const form = win.document.querySelector('form[data-comment-composer]') as HTMLFormElement;
      const ta = form.querySelector('textarea[name="content"]') as HTMLTextAreaElement;
      const stage = form.querySelector('[data-comment-live-stage]') as HTMLElement;
      const liveBtn = form.querySelector('[data-comment-mode="live"]') as HTMLButtonElement;
      const mdBtn = form.querySelector('[data-comment-mode="markdown"]') as HTMLButtonElement;

      // 1. Zero initial page load
      expect(loadSpy).toHaveBeenCalledTimes(0);
      expect(stage.hidden).toBe(true);
      expect(ta.hidden).toBe(false);

      // 2. First focus fails to load -> logs warn, preserves typed text, falls back to Markdown without losing draft
      const warnSpy = vi.spyOn(win.console, 'warn').mockImplementation(() => {});
      ta.value = '离线草稿';
      ta.dispatchEvent(new win.FocusEvent('focusin', { bubbles: true }));
      await new Promise(r => setTimeout(r, 15));
      expect(loadSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy).toHaveBeenCalled();
      expect(ta.hidden).toBe(false);
      expect(ta.value).toBe('离线草稿');
      expect(form.classList.contains('is-live-editor')).toBe(false);

      // 3. Retry succeeds when clicking 富文本 -> mounts Tiptap and preserves draft
      shouldFailLoad = false;
      liveBtn.click();
      await new Promise(r => setTimeout(r, 15));
      expect(loadSpy).toHaveBeenCalledTimes(2);
      expect(form.classList.contains('is-live-editor')).toBe(true);
      expect(ta.hidden).toBe(true);
      expect(stage.hidden).toBe(false);
      expect(stage.textContent).toContain('离线草稿');
      expect(win.localStorage.getItem('tp-comment-mode')).toBe('live');

      // 4. Inline link bar applies https:// link without window.prompt()
      const promptSpy = vi.fn();
      (win as unknown as Record<string, unknown>).prompt = promptSpy;
      (form.querySelector('[data-comment-md="link"]') as HTMLButtonElement).click();
      const linkBar = form.querySelector('[data-comment-link-bar]') as HTMLElement;
      const linkInput = form.querySelector('[data-comment-link-input]') as HTMLInputElement;
      expect(linkBar.hidden).toBe(false);
      expect(promptSpy).not.toHaveBeenCalled();
      linkInput.value = 'https://touched.page/';
      (form.querySelector('[data-comment-link-apply]') as HTMLButtonElement).click();
      expect(linkBar.hidden).toBe(true);
      expect(ta.value).toContain('https://touched.page/');

      // 5. Emoji insertion inserts visual glyph in 富文本 mode and :shortcode: in Markdown mode
      const stickerTrigger = form.querySelector('[data-sticker-picker-trigger]') as HTMLButtonElement;
      stickerTrigger.click();
      await new Promise(r => setTimeout(r, 20));
      const pop = win.document.getElementById('tp-sticker-popover') as HTMLElement;
      (pop.querySelector('[data-sticker-item=":smile:"]') as HTMLElement).click();
      expect(stage.textContent).toContain('😄');

      // Switch to Markdown mode -> persists preference, syncs markdown, inserts :fire: shortcode
      mdBtn.click();
      expect(win.localStorage.getItem('tp-comment-mode')).toBe('markdown');
      expect(ta.hidden).toBe(false);
      expect(stage.hidden).toBe(true);
      expect(ta.value).toContain('离线草稿');
      expect(ta.value).toContain('😄');
      stickerTrigger.click();
      await new Promise(r => setTimeout(r, 20));
      (pop.querySelector('[data-sticker-item=":fire:"]') as HTMLElement).click();
      expect(ta.value).toContain(':fire:');

      // Switch back to live mode -> cached singleton (still 2 calls total, no refetch!)
      liveBtn.click();
      await new Promise(r => setTimeout(r, 15));
      expect(loadSpy).toHaveBeenCalledTimes(2);
      expect(stage.textContent).toContain('🔥');

      // 6. Over-2000-char submission blocked with toast in both Markdown and Live Tiptap modes
      mdBtn.click();
      ta.value = 'a'.repeat(2005);
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      expect(submittedPayloads).toHaveLength(0);
      expect(toasts.some(t => t.tone === 'error' && t.message.includes('2000'))).toBe(true);
      toasts.length = 0;
      liveBtn.click();
      await new Promise(r => setTimeout(r, 15));
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      expect(submittedPayloads).toHaveLength(0);
      expect(toasts.some(t => t.tone === 'error' && t.message.includes('2000'))).toBe(true);

      // 7. Error rollback restores content to BOTH textarea & live Tiptap
      mdBtn.click();
      ta.value = '保留草稿内容';
      liveBtn.click();
      await new Promise(r => setTimeout(r, 15));
      nextFetchFail = true;
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(r => setTimeout(r, 15));
      expect(ta.value).toBe('保留草稿内容');
      expect(stage.textContent).toContain('保留草稿内容');

      // 8. Successful submit clears BOTH textarea & Tiptap and falls back authorName to handleAttr ('lin_fallback')
      nextFetchFail = false;
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(r => setTimeout(r, 15));
      expect(ta.value).toBe('');
      expect(stage.textContent?.trim()).toBe('');
      const created = win.document.querySelector('[data-comment-item="c-new"]')!;
      expect(created).not.toBeNull();
      expect(created.querySelector('.tp-comment-author-name')?.textContent?.trim()).toBe('lin_fallback');

      // 8b. No-edit Markdown -> rich -> Markdown and Markdown -> rich -> Submit preserve raw Markdown verbatim
      const rawNonCanonical = '## 标题\n\n看 https://example.com 和 :smile:   \n\n* 列表项';
      mdBtn.click();
      ta.value = rawNonCanonical;
      liveBtn.click();
      await new Promise(r => setTimeout(r, 15));
      mdBtn.click();
      expect(ta.value).toBe(rawNonCanonical);
      liveBtn.click();
      await new Promise(r => setTimeout(r, 15));
      submittedPayloads.length = 0;
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(r => setTimeout(r, 15));
      expect(submittedPayloads[0]?.content).toBe(rawNonCanonical);

      // 8c. Threaded article reply preserves authored @lin_dev mention when replying to lin (no prefix stripping)
      const rootBtn = win.document.querySelector('[data-comment-item="c-new"] [data-reply-to]') as HTMLButtonElement;
      rootBtn.setAttribute('data-reply-to', 'lin');
      rootBtn.click();
      mdBtn.click();
      ta.value = '@lin_dev 看看这个';
      form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(r => setTimeout(r, 15));
      const childProse = win.document.querySelector('[data-comment-children="c-new"] .is-child-comment .comment-prose');
      expect(childProse?.textContent).toContain('@lin_dev 看看这个');

      // 9. Soft-Nav teardown destroys mounted editor cleanly & remount syncs preference without reloading module
      (win as unknown as { __tpTeardownCommentComposers: () => void }).__tpTeardownCommentComposers();
      win.localStorage.setItem('tp-comment-mode', 'markdown');
      form.classList.remove('is-live-editor');
      (win as unknown as { __tpMountCommentComposers: () => void }).__tpMountCommentComposers();
      expect(form.getAttribute('data-comment-mode-state')).toBe('markdown');
      expect(loadSpy).toHaveBeenCalledTimes(2);
      });
    } finally {
      await win.happyDOM.close();
    }
  });

  it('toggles mobile tp-kbd-open when focusing .ProseMirror or editable descendants while excluding [contenteditable="false"] islands', async () => {
    expect(GLOBAL_STUDY_CSS).toContain('.tp-comment-live-stage .ProseMirror');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-article-comment-item .tp-comment-composer-box .tp-comment-live-stage.comment-prose');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .ProseMirror .tp-spoiler');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-comment-mode-switch');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-comment-link-bar');

    // SSR threaded article reply preserves authored @lin_dev mention without stripping @lin prefix
    const ssrApp = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const ssrArt = ssrApp.store.studyFor('lin').articles[0]!;
    ssrArt.allowComments = true;
    ssrArt.comments = [
      { id: 'r1', authorHandle: 'lin', authorName: 'lin', content: '主楼', createdAt: '2026-12-05 10:00' },
      { id: 'r2', authorHandle: 'haruka', authorName: '遥', content: '@lin_dev 补充', pid: 'r1', rid: 'r1', replyTo: 'lin', createdAt: '2026-12-05 10:05' },
    ];
    const ssrHtml = await (await ssrApp.request(`/articles/${ssrArt.id}?tab=comments&hl=zh-CN`)).text();
    expect(ssrHtml).toContain('@lin_dev</span> 补充');

    const win = new Window({ url: 'https://touched.page/articles/1', width: 360, height: 700 });
    try {
      const doc = win.document;
      doc.body.innerHTML = `
        <div class="tp-comment-composer-box">
          <div class="tp-comment-live-stage">
            <div id="pm" class="ProseMirror" contenteditable="true" tabindex="0">
              <p id="pm-p" tabindex="0">Typing inside rich text</p>
              <div id="island" contenteditable="false" tabindex="0"><button id="island-btn" type="button">Card</button></div>
            </div>
          </div>
        </div>
      `;
      const script = renderMobileSmartStickyScript();
      new Function('window', 'document', 'requestAnimationFrame', script)(win, doc, (fn: FrameRequestCallback) => fn(0));

      const pm = doc.getElementById('pm') as HTMLElement;
      const pmP = doc.getElementById('pm-p') as HTMLElement;
      const islandBtn = doc.getElementById('island-btn') as HTMLElement;

      // Focusing .ProseMirror sets tp-kbd-open on both html and body
      pm.focus();
      pm.dispatchEvent(new win.FocusEvent('focusin', { bubbles: true }));
      expect(doc.documentElement.classList.contains('tp-kbd-open')).toBe(true);
      expect(doc.body.classList.contains('tp-kbd-open')).toBe(true);

      // Focusing editable descendant inside .ProseMirror keeps tp-kbd-open active
      pmP.focus();
      pmP.dispatchEvent(new win.FocusEvent('focusin', { bubbles: true }));
      expect(doc.documentElement.classList.contains('tp-kbd-open')).toBe(true);

      // Focusing a button inside [contenteditable="false"] island clears tp-kbd-open cleanly
      pmP.dispatchEvent(new win.FocusEvent('focusout', { bubbles: true }));
      islandBtn.focus();
      islandBtn.dispatchEvent(new win.FocusEvent('focusin', { bubbles: true }));
      await new Promise(res => setTimeout(res, 90));
      expect(doc.documentElement.classList.contains('tp-kbd-open')).toBe(false);
      expect(doc.body.classList.contains('tp-kbd-open')).toBe(false);
    } finally {
      await win.happyDOM.close();
    }
  });
});
