import { Window } from 'happy-dom';
import { describe, expect, it } from 'vitest';
import { createWebApp, GLOBAL_STUDY_CSS, sortWorkArticles } from '../src/index.js';
import { renderClientCommentMarkdownHelper, renderCommentMarkdownHtml } from '../src/utils/comment-markdown.js';
import type { DemoArticle } from '../src/data/types.js';

describe('Wave A Commit 3 — Comment MD Parity, Mobile Smart-Sticky, Mobile Footer Cleanup & Work Detail Dual-Tab', () => {
  it('renders identical safe block + inline comment Markdown across SSR and client preview', () => {
    const clientCode = renderClientCommentMarkdownHelper();
    const renderClient = new Function(`${clientCode}; return renderClientCommentMd;`)() as (raw: string) => string;

    const samples = [
      '# s1\n\n## Sub\n\n### Third',
      '> quote line 1\n> quote **bold** *italic*',
      '- item one\n- item ~~strike~~ ||spoiler||',
      '1. first\n2. second `inline *code*`',
      '```\n<script>alert(1)</script>\n# not heading\n```',
      '@lin check [link](https://touched.page) and javascript:alert(1) <img src=x onerror=alert(1)>',
    ];

    for (const sample of samples) {
      const ssr = renderCommentMarkdownHtml(sample);
      const client = renderClient(sample);
      expect(client).toBe(ssr);
      expect(ssr).not.toContain('<script>');
      expect(ssr).not.toContain('<img ');
      expect(ssr).not.toContain('href="javascript:');
    }

    expect(renderCommentMarkdownHtml('# s1')).toBe('<h3 class="comment-md-h">s1</h3>');
    expect(renderCommentMarkdownHtml('- item')).toBe('<ul><li>item</li></ul>');
    expect(renderCommentMarkdownHtml('> quote')).toBe('<blockquote>quote</blockquote>');
    expect(renderCommentMarkdownHtml('1. one\n2. two')).toBe('<ol><li>one</li><li>two</li></ol>');
  });

  it('wires smart-sticky topbars across Home /, Mobile Library, Mobile Blog, hides mobile footer & adds Mobile Settings About card', async () => {
    const app = createWebApp({ allowLiveFetch: false, defaultUserHandle: 'lin' });

    const homeHtml = await (await app.request('/')).text();
    expect(homeHtml).toContain('tp-discover-sticky-head tp-mobile-smart-sticky');
    expect(homeHtml).toContain('data-discover-search-mob');

    const libHtml = await (await app.request('/@lin?tab=library')).text();
    expect(libHtml).toContain('tp-mobile-toolbar tp-mobile-smart-sticky" data-mobile-toolbar="library" data-mobile-smart-sticky');

    const blogHtml = await (await app.request('/@lin?tab=blog')).text();
    expect(blogHtml).toContain('tp-mobile-toolbar tp-mobile-smart-sticky" data-mobile-toolbar="blog" data-mobile-smart-sticky');

    const settingsHtml = await (await app.request('/settings')).text();
    expect(settingsHtml).toContain('data-settings-mob-about');
    expect(settingsHtml).toContain('data-settings-mob-docs');
    expect(settingsHtml).toContain('data-settings-mob-guidelines');

    // Mobile footer hidden, desktop flex sticky footer, overflow-x: clip preserves sticky
    expect(GLOBAL_STUDY_CSS).toContain('html, body { overflow-x: clip; }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-site-footer {\n      display: none !important;');
    expect(GLOBAL_STUDY_CSS).toContain('min-height: 100dvh;\n      display: flex;\n      flex-direction: column;');
  });

  it('supports Work Detail Dual-Tab (评价 | 随笔), shared 3-sort on posts, guest taste redirect & Card Grid <-> List toggle', async () => {
    const articles: DemoArticle[] = [
      { id: 'a1', userHandle: 'haruka', userName: 'Haruka', workId: 'w1', title: 'Old Popular', summary: '', contentMarkdown: 'x', displayMode: 'full_text', language: 'zh', visibility: 'public', allowComments: true, publishedAt: '2026-01-01', likeCount: 12, comments: [] },
      { id: 'a2', userHandle: 'seoyeon', userName: 'Seoyeon', workId: 'w1', title: 'Kindred Pick', summary: '', contentMarkdown: 'x', displayMode: 'full_text', language: 'zh', visibility: 'public', allowComments: true, publishedAt: '2026-02-01', likeCount: 2, comments: [] },
      { id: 'a3', userHandle: 'lin', userName: 'Lin', workId: 'w1', title: 'Newest Post', summary: '', contentMarkdown: 'x', displayMode: 'full_text', language: 'zh', visibility: 'public', allowComments: true, publishedAt: '2026-05-01', likeCount: 0, comments: [] },
    ];
    expect(sortWorkArticles(articles, 'latest').map(a => a.id)).toEqual(['a3', 'a2', 'a1']);
    expect(sortWorkArticles(articles, 'top').map(a => a.id)).toEqual(['a1', 'a2', 'a3']);
    expect(sortWorkArticles(articles, 'taste', { seoyeon: 105, haruka: 2, lin: 0 }).map(a => a.id)).toEqual(['a2', 'a1', 'a3']);

    // Guest SSR direct ?tab=posts has guest taste redirect preserving tab=posts
    const guestApp = createWebApp({ allowLiveFetch: false, defaultUserHandle: null });
    const guestPostsHtml = await (await guestApp.request('/works/disco-elysium?tab=posts')).text();
    const win = new Window({ url: 'http://localhost/works/disco-elysium?tab=posts' });
    try {
      win.document.write(guestPostsHtml);
      win.document.close();
      const doc = win.document;
      const region = doc.querySelector('[data-work-reviews-region]');
      expect(region?.getAttribute('data-work-active-tab')).toBe('posts');
      expect(region?.getAttribute('data-work-layout')).toBe('grid');
      expect(doc.querySelector('[data-work-tab="posts"]')?.getAttribute('aria-selected')).toBe('true');
      expect((doc.querySelector('[data-work-tab-panel="posts"]') as HTMLElement)?.hidden).toBe(false);
      expect((doc.querySelector('[data-work-tab-panel="reviews"]') as HTMLElement)?.hidden).toBe(true);
      const guestTasteHref = doc.querySelector('[data-work-reviews-region] a[data-work-sort="taste"]')?.getAttribute('href') || '';
      expect(guestTasteHref).toContain('/login?returnTo=');
      expect(decodeURIComponent(guestTasteHref)).toContain('/works/disco-elysium?tab=posts&sort=taste');

      // Zero-reload client tab switch back to reviews + Card Grid <-> List toggle persistence
      (doc.querySelector('[data-work-tab="reviews"]') as HTMLElement).click();
      expect(region?.getAttribute('data-work-active-tab')).toBe('reviews');
      expect((doc.querySelector('[data-work-tab-panel="reviews"]') as HTMLElement)?.hidden).toBe(false);
      expect((doc.querySelector('[data-work-tab-panel="posts"]') as HTMLElement)?.hidden).toBe(true);

      (doc.querySelector('[data-work-layout-btn="list"]') as HTMLElement).click();
      expect(region?.getAttribute('data-work-layout')).toBe('list');
      expect(win.localStorage.getItem('tp-work-layout-v1')).toBe('list');
      (doc.querySelector('[data-work-layout-btn="grid"]') as HTMLElement).click();
      expect(region?.getAttribute('data-work-layout')).toBe('grid');
      expect(win.localStorage.getItem('tp-work-layout-v1')).toBe('grid');
    } finally {
      await win.happyDOM.close();
    }
  });
});
