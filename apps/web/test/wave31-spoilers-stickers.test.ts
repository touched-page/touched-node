import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import {
  buildStickerPacksResponse,
  EMOJI_SHORTCODES,
  parseStickerPacksPayload,
  replaceEmojiShortcodes,
  sanitizeStickerImageUrl,
  STICKER_PROTOCOL_VERSION,
} from '@touched/shared';
import {
  createWebApp,
  renderArticleMarkdownHtml,
  renderCommentInlineHtml,
  renderReviewInlineHtml,
} from '../src/index.js';

describe('Wave 31 — Spoilers, Emoji Shortcodes & Stickers', () => {
  describe('Emoji shortcodes (@touched/shared)', () => {
    it('replaces curated Discourse/GitHub shortcodes while preserving URLs, timestamps, and unknown codes', () => {
      expect(Object.keys(EMOJI_SHORTCODES).length).toBeGreaterThanOrEqual(90);
      expect(replaceEmojiShortcodes('太棒了:smile:推荐 :fire: :+1: :-1: :melting_face: :saluting_face:')).toBe(
        '太棒了😄推荐 🔥 👍 👎 🫠 🫡',
      );
      expect(replaceEmojiShortcodes(':smile::fire::100:')).toBe('😄🔥💯');
      expect(replaceEmojiShortcodes('时间 12:30:00 和 12:100:00 不应被破坏')).toBe(
        '时间 12:30:00 和 12:100:00 不应被破坏',
      );
      expect(replaceEmojiShortcodes('访问 https://example.com/:smile:/:fire: 保持原样')).toBe(
        '访问 https://example.com/:smile:/:fire: 保持原样',
      );
      expect(replaceEmojiShortcodes('未知 :not_a_real_code: 原样输出')).toBe('未知 :not_a_real_code: 原样输出');
    });
  });

  describe('Posts (renderArticleMarkdownHtml)', () => {
    it('renders ||spoilers||, :shortcodes:, and safe inline stickers while keeping code spans/fences literal', () => {
      const md = [
        '这是一段包含 ||**结局剧透** :smile:|| 和 :fire: 的随笔。',
        '',
        '行内代码 `||not-spoiler|| :smile:` 保持原样。',
        '',
        '```ts',
        'const x = "||fenced-spoiler|| :fire:";',
        '```',
        '',
        '贴纸 ![sticker:doge](https://cdn.example.com/doge.png) 以及不安全 ![sticker:bad](http://evil.example/a.png) 和 ![sticker:xss](javascript:alert(1))。',
      ].join('\n');

      const html = renderArticleMarkdownHtml(md, {});
      expect(html).toContain('<span class="tp-spoiler" role="button" tabindex="0" data-spoiler-reveal');
      expect(html).toContain('<strong>结局剧透</strong> 😄</span>');
      expect(html).toContain('和 🔥 的随笔');
      expect(html).toContain('<code>||not-spoiler|| :smile:</code>');
      expect(html).toContain('const x = &quot;||fenced-spoiler|| :fire:&quot;;');
      expect(html).toContain(
        '<img class="tp-inline-sticker" src="https://cdn.example.com/doge.png" alt="doge" title="doge" referrerpolicy="no-referrer" loading="lazy" decoding="async">',
      );
      expect(html).not.toContain('src="http://evil.example/a.png"');
      expect(html).not.toContain('javascript:alert(1)"');
      expect(html).not.toContain('/api/proxy/image');
    });

    it('escapes raw HTML inside spoilers and leaves unclosed/empty markers literal', () => {
      const html = renderArticleMarkdownHtml('||<script>alert(1)</script>|| ||unclosed |||| a | b', {});
      expect(html).not.toContain('<script>');
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(html).toContain('||unclosed');
      expect(html).toContain('||||');
      expect(html).toContain('a | b');
    });
  });

  describe('Comments (renderCommentInlineHtml)', () => {
    it('renders unified .tp-spoiler, :shortcodes:, and https-only inline stickers while keeping code & URLs untouched', () => {
      const input = [
        '剧情 ||真凶是管家 :scream:|| 太刺激了 :fire:',
        '代码 `||code|| :smile:` 链接 https://example.com/:fire: 时间 12:30:00',
        '贴纸 ![sticker:ok](https://img.example.com/ok.webp) 拦截 ![sticker:http](http://img.example.com/no.png) ![sticker:js](javascript:alert(1))',
        '```',
        '||fenced|| :smile:',
        '```',
      ].join('\n');

      const html = renderCommentInlineHtml(input);
      expect(html).toContain(
        '<span class="tp-spoiler comment-spoiler" role="button" tabindex="0" data-spoiler-reveal',
      );
      expect(html).toContain('真凶是管家 😱</span>');
      expect(html).toContain('太刺激了 🔥');
      expect(html).toContain('<code>||code|| :smile:</code>');
      expect(html).toContain('href="https://example.com/:fire:"');
      expect(html).toContain('时间 12:30:00');
      expect(html).toContain(
        '<img class="tp-inline-sticker" src="https://img.example.com/ok.webp" alt="ok" title="ok" referrerpolicy="no-referrer" loading="lazy" decoding="async">',
      );
      expect(html).not.toContain('src="http://img.example.com/no.png"');
      expect(html).not.toContain('src="javascript:');
      expect(html).toContain('<pre><code>||fenced|| :smile:</code></pre>');
    });
  });

  describe('Work Reviews (renderReviewInlineHtml & SSR surfaces)', () => {
    it('renders spoilers and shortcodes safely while keeping inline code & URLs literal', () => {
      const html = renderReviewInlineHtml(
        '神作 :fire: ||结尾大反转 :sob:|| 详见 https://example.com/:smile: 与 `||code|| :smile:`',
      );
      expect(html).toContain('神作 🔥');
      expect(html).toContain('<span class="tp-spoiler" role="button" tabindex="0" data-spoiler-reveal');
      expect(html).toContain('结尾大反转 😭</span>');
      expect(html).toContain('https://example.com/:smile:');
      expect(html).toContain('<code>||code|| :smile:</code>');
    });

    it('renders spoilers in HTML pages while keeping RSS & touched.json plain text', async () => {
      const app = createWebApp({ defaultUserHandle: 'lin' });
      const linState = app.store.state.study.states[0]!;
      linState.summaryNote = '神作 :fire: ||隐藏结局剧透||';
      linState.rating = 5;
      linState.systemList = '5';
      linState.visibility = 'public';

      const [spaceRes, workRes, rssRes, jsonRes] = await Promise.all([
        app.request('/@lin?tab=library'),
        app.request(`/works/${encodeURIComponent(linState.workId)}`),
        app.request('/@lin/rss.xml'),
        app.request('/@lin/touched.json'),
      ]);

      expect(spaceRes.status).toBe(200);
      const spaceHtml = await spaceRes.text();
      expect(spaceHtml).toContain('data-spoiler-reveal');
      expect(spaceHtml).toContain('隐藏结局剧透</span>');
      expect(spaceHtml).toContain('神作 🔥');

      expect(workRes.status).toBe(200);
      const workHtml = await workRes.text();
      expect(workHtml).toContain('data-spoiler-reveal');
      expect(workHtml).toContain('隐藏结局剧透</span>');
      expect(workHtml).not.toContain('<meta name="description" content="<span');

      expect(rssRes.status).toBe(200);
      const rssXml = await rssRes.text();
      expect(rssXml).not.toContain('data-spoiler-reveal');

      expect(jsonRes.status).toBe(200);
      const touchedJson = await jsonRes.text();
      expect(touchedJson).not.toContain('data-spoiler-reveal');
      expect(touchedJson).toContain('||隐藏结局剧透||');
    });
  });

  describe('Sticker Pack Parser & GET /api/stickers', () => {
    it('parses native touched.stickers/v1 and OwO.json while rejecting unsafe URLs and malformed payloads', () => {
      expect(sanitizeStickerImageUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
      expect(sanitizeStickerImageUrl('<img src="https://cdn.example.com/b.webp" onerror="alert(1)">')).toBe(
        'https://cdn.example.com/b.webp',
      );
      expect(sanitizeStickerImageUrl('http://cdn.example.com/a.png')).toBeNull();
      expect(sanitizeStickerImageUrl('javascript:alert(1)')).toBeNull();
      expect(sanitizeStickerImageUrl('data:image/png;base64,AAAA')).toBeNull();
      expect(sanitizeStickerImageUrl('https://touched.page/api/proxy/image?url=https://x.com/a.png')).toBeNull();

      const owoPayload = {
        阿鲁: {
          type: 'image',
          container: [
            { icon: '<img src="https://cdn.example.com/aru1.png">', text: '开心' },
            { icon: '<img src="javascript:alert(1)">', text: 'xss' },
            { icon: 'http://insecure.example/2.png', text: 'http' },
          ],
        },
        颜文字扩展: {
          type: 'emoticon',
          container: [
            { icon: '(・∀・)', text: '卖萌' },
            { icon: '<script>alert(1)</script>', text: 'bad' },
          ],
        },
      };

      const parsed = parseStickerPacksPayload(owoPayload);
      expect(parsed).toHaveLength(2);
      expect(parsed[0]!.type).toBe('image');
      expect(parsed[0]!.items).toHaveLength(1);
      expect(parsed[0]!.items[0]!.value).toBe('https://cdn.example.com/aru1.png');
      expect(parsed[0]!.items[0]!.insertText).toBe('![sticker:开心](https://cdn.example.com/aru1.png)');
      expect(parsed[1]!.type).toBe('kaomoji');
      expect(parsed[1]!.items).toHaveLength(1);
      expect(parsed[1]!.items[0]!.value).toBe('(・∀・)');

      expect(parseStickerPacksPayload('{broken json')).toEqual([]);
      expect(buildStickerPacksResponse('{broken json').packs.length).toBeGreaterThanOrEqual(2);
    });

    it('serves GET /api/stickers on standalone web app with Cache-Control and env merge', async () => {
      vi.stubEnv(
        'TOUCHED_STICKER_PACKS_JSON',
        JSON.stringify({
          社区贴纸: {
            type: 'image',
            container: [
              { icon: 'https://cdn.example.com/cat.png', text: 'cat' },
              { icon: 'javascript:alert(1)', text: 'evil' },
            ],
          },
        }),
      );
      const app = createWebApp({ defaultUserHandle: 'lin' });
      const res = await app.request('/api/stickers');
      expect(res.status).toBe(200);
      expect(res.headers.get('cache-control')).toBe('public, max-age=300');
      expect(res.headers.get('access-control-allow-origin')).toBe('*');
      const data = (await res.json()) as { version: string; packs: Array<{ id: string; name: string; type: string; items: unknown[] }> };
      expect(data.version).toBe(STICKER_PROTOCOL_VERSION);
      expect(data.packs.some(p => p.id === 'emoji' && p.type === 'emoji')).toBe(true);
      expect(data.packs.some(p => p.id === 'kaomoji' && p.type === 'kaomoji')).toBe(true);
      const custom = data.packs.find(p => p.name === '社区贴纸');
      expect(custom).toBeDefined();
      expect(custom?.items).toHaveLength(1);
    });
  });

  describe('Interactive DOM (Writer & Article Reader Toolbars, Spoiler Reveal, Sticker Picker)', () => {
    it('wires monochrome SVG buttons, spoiler reveal, and sticker insertion in /write and /articles/:id', async () => {
      const app = createWebApp({ defaultUserHandle: 'lin' });
      const articleId = app.store.state.study.articles[0]!.id;

      const writeRes = await app.request('/write');
      expect(writeRes.status).toBe(200);
      const writeHtml = await writeRes.text();
      expect(writeHtml).toContain('data-spoiler-insert="writer"');
      expect(writeHtml).toContain('data-sticker-picker-trigger data-sticker-target="writer"');

      const win = new Window({ url: 'https://touched.page/write' });
      win.fetch = (async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.endsWith('/api/stickers')) {
          return new Response(JSON.stringify(buildStickerPacksResponse()), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({ html: '<p>ok</p>' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as typeof fetch;

      win.document.write(writeHtml);
      win.document.close();

      // Toolbar buttons must contain monochrome SVG icons, never emoji text
      const spoilerBtn = win.document.querySelector('[data-spoiler-insert="writer"]') as HTMLElement;
      const stickerBtn = win.document.querySelector('[data-sticker-picker-trigger]') as HTMLElement;
      expect(spoilerBtn.querySelector('svg')).not.toBeNull();
      expect(stickerBtn.querySelector('svg')).not.toBeNull();
      expect(spoilerBtn.textContent?.trim()).toBe('');
      expect(stickerBtn.textContent?.trim()).toBe('');

      // Switch to Markdown mode and test spoiler + sticker insertion
      const mdModeBtn = win.document.querySelector('[data-writer-mode="source"]') as HTMLElement;
      mdModeBtn.click();
      const ta = win.document.getElementById('blog-markdown-editor') as HTMLTextAreaElement;
      ta.value = '';
      spoilerBtn.click();
      expect(ta.value).toContain('||剧透||');

      stickerBtn.click();
      await new Promise(resolve => setTimeout(resolve, 25));
      const pop = win.document.getElementById('tp-sticker-popover') as HTMLElement;
      expect(pop).not.toBeNull();
      expect(pop.hidden).toBe(false);
      const smileItem = pop.querySelector('[data-sticker-item=":smile:"]') as HTMLElement;
      expect(smileItem).not.toBeNull();
      smileItem.click();
      expect(ta.value).toContain(':smile:');

      // Article reader: comment toolbar + spoiler click reveal without navigation
      const artRes = await app.request(`/articles/${encodeURIComponent(articleId)}?tab=comments`);
      expect(artRes.status).toBe(200);
      const artHtml = await artRes.text();
      expect(artHtml).toContain('data-comment-md="spoiler" data-spoiler-insert');
      expect(artHtml).toContain('data-sticker-picker-trigger data-sticker-target="comment"');

      const artWin = new Window({ url: `https://touched.page/articles/${articleId}?tab=comments` });
      artWin.document.write(artHtml);
      artWin.document.close();

      // Inject a spoiler inside an anchor to confirm click reveals without navigating
      const testAnchor = artWin.document.createElement('a');
      testAnchor.href = '/articles/should-not-nav';
      let anchorClicked = false;
      testAnchor.addEventListener('click', () => { anchorClicked = true; });
      testAnchor.innerHTML = '<span class="tp-spoiler" role="button" tabindex="0" data-spoiler-reveal>秘密</span>';
      artWin.document.body.appendChild(testAnchor);

      const sp = testAnchor.querySelector('[data-spoiler-reveal]') as HTMLElement;
      expect(sp.classList.contains('is-revealed')).toBe(false);
      sp.click();
      expect(sp.classList.contains('is-revealed')).toBe(true);
      expect(sp.getAttribute('aria-expanded')).toBe('true');
      expect(anchorClicked).toBe(false);

      // Comment toolbar spoiler in Markdown mode & live dual-mode rendering parity
      const mdSwitchBtn = artWin.document.querySelector('[data-comment-mode="markdown"]') as HTMLElement;
      const liveSwitchBtn = artWin.document.querySelector('[data-comment-mode="live"]') as HTMLElement;
      expect(mdSwitchBtn).not.toBeNull();
      expect(liveSwitchBtn).not.toBeNull();
      mdSwitchBtn.click();

      const replyTa = artWin.document.querySelector('textarea[name="content"]') as HTMLTextAreaElement;
      const commentSpoilerBtn = artWin.document.querySelector('[data-comment-md="spoiler"]') as HTMLElement;
      replyTa.value = ':fire: ';
      replyTa.selectionStart = replyTa.value.length;
      replyTa.selectionEnd = replyTa.value.length;
      commentSpoilerBtn.click();
      expect(replyTa.value).toBe(':fire: ||剧透||');

      (artWin as unknown as Record<string, unknown>).__tpLoadTiptapModule = async () => ({
        createCommentEditor: ({ element, content }: { element: HTMLElement; content?: string }) => {
          element.innerHTML = `<div class="ProseMirror" contenteditable="true">${content || ''}</div>`;
          return {
            editor: { isDestroyed: false },
            getMarkdown: () => replyTa.value,
            setHtmlContent: (html: string) => { element.innerHTML = `<div class="ProseMirror" contenteditable="true">${html}</div>`; },
            clear: () => { element.innerHTML = '<div class="ProseMirror" contenteditable="true"></div>'; },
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
      liveSwitchBtn.click();
      await new Promise(resolve => setTimeout(resolve, 10));
      const liveStage = artWin.document.querySelector('[data-comment-live-stage]') as HTMLElement;
      expect(liveStage.hidden).toBe(false);
      expect(liveStage.innerHTML).toContain('🔥');
      expect(liveStage.innerHTML).toContain('data-spoiler-reveal');
      expect(liveStage.innerHTML).toContain('剧透</span>');
    });
  });
});
