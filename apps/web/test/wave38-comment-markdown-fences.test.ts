import { describe, expect, it } from 'vitest';
import { renderClientCommentMarkdownHelper, renderCommentMarkdownHtml } from '../src/utils/comment-markdown.js';

const client = new Function(`${renderClientCommentMarkdownHelper()}\nreturn renderClientCommentMd;`)() as (md: string) => string;

describe('comment Markdown editor/parser parity', () => {
  it.each([
    ['# ', '# '],
    ['`` a`b ``', '<code>a`b</code>'],
    ['`first` then `second`', '<code>first</code> then <code>second</code>'],
    ['````js\nconst marker = "```";\n```\n````\n\n**after**', '<pre><code>const marker = &quot;```&quot;;\n```</code></pre><p><strong>after</strong></p>'],
  ])('renders %j identically in live mode and on the server', (source, expected) => {
    expect(renderCommentMarkdownHtml(source)).toBe(expected);
    expect(client(source)).toBe(expected);
  });
});
