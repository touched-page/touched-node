/**
 * Safe shared Markdown block + inline renderer for comments (`html: false`, `https?://` links only).
 * Shared verbatim between SSR (`renderCommentMarkdownHtml`) and client preview / optimistic submit
 * (`renderClientCommentMarkdownHelper`) so preview and submitted comments always match 1:1.
 */
import { replaceEmojiShortcodes, sanitizeStickerImageUrl } from '@touched/shared';
import { t } from '../i18n.js';

function escapeHtmlStr(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderCommentInlineTokens(raw: string): string {
  const stash: string[] = [];
  const hold = (html: string): string => {
    const idx = stash.length;
    stash.push(html);
    return `\u0000${idx}\u0000`;
  };
  let out = escapeHtmlStr(raw);
  // 1. Inline code spans first so inner markdown / @mentions / spoilers / :shortcodes: stay literal
  out = out.replace(/(^|[^`])(`+)([^`\n](?:[^\n]*?[^`\n])?|[ \t][^\n]*?[ \t])\2(?!`)/g,
    (_m, lead: string, fence: string, code: string) => {
      const text = fence.length > 1 && /^ [\s\S]+ $/.test(code) && /\S/.test(code) ? code.slice(1, -1) : code;
      return `${lead}${hold(`<code>${text}</code>`)}`;
    });
  // 2. Safe inline image stickers ![sticker:label](https://...) — strict https:// only, zero proxying
  out = out.replace(/!\[sticker:([^\]\n]{1,40})\]\(([^\s"'<>)]+)\)/gi, (full, rawLabel: string, rawUrl: string) => {
    const decodedUrl = rawUrl.replace(/&amp;/g, '&');
    const safeUrl = sanitizeStickerImageUrl(decodedUrl);
    if (!safeUrl) return hold(full);
    const label = rawLabel.trim() || 'sticker';
    return hold(
      `<img class="tp-inline-sticker" src="${escapeHtmlStr(safeUrl)}" alt="${label}" title="${label}" referrerpolicy="no-referrer" loading="lazy" decoding="async">`,
    );
  });
  // 3. Explicit safe Markdown links [label](https://...) (skipping image syntax `![...](...)`)
  out = out.replace(/(^|[^!])\[([^\]]+)\]\((https?:\/\/[^\s"'<>)]+)\)/g, (_m, lead: string, label: string, url: string) =>
    `${lead}${hold(`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`)}`,
  );
  // 4. Auto-link bare http(s) URLs
  out = out.replace(/(^|[\s(>])(https?:\/\/[^\s<)"']+)/g, (_m, lead: string, url: string) =>
    `${lead}${hold(`<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`)}`,
  );
  // 5. Emoji shortcodes (:smile:, :fire:, ...) after code & links are stashed
  out = replaceEmojiShortcodes(out);
  // 6. Bold, strike, italic, spoiler
  out = out.replace(/\*\*([^\n*](?:[\s\S]*?[^\n*])?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/~~([^\n~](?:[\s\S]*?[^\n~])?)~~/g, '<del>$1</del>');
  out = out.replace(/(^|[^*])\*([^\s*](?:[^*\n]*?[^\s*])?)\*(?!\*)/g, '$1<em>$2</em>');
  const spoilerHint = escapeHtmlStr(t('spoiler.revealHint'));
  out = out.replace(
    /\|\|([^|\n]+)\|\|/g,
    `<span class="tp-spoiler comment-spoiler" role="button" tabindex="0" data-spoiler-reveal title="${spoilerHint}">$1</span>`,
  );
  // 7. @mentions (preserving multi-word capitalized Latin or CJK handles at start or after whitespace)
  out = out.replace(
    /(^|[\s(>])@([A-Za-z0-9_.-]+(?:\s+[A-Z][A-Za-z0-9_.-]+)*|[^\s<,，。！？!?：:;；)]+)/g,
    '$1<span class="comment-mention">@$2</span>',
  );
  return out.replace(/\u0000(\d+)\u0000/g, (_m, idx: string) => stash[Number(idx)] ?? '');
}

export function renderCommentMarkdownHtml(raw: string): string {
  const normalized = String(raw ?? '').replace(/\r\n?/g, '\n').replace(/^@@+/, '@');
  if (!normalized.trim()) return '';
  const lines = normalized.split('\n');
  const blocks: Array<{ kind: 'block' | 'para'; html: string }> = [];
  let i = 0;
  const isBlockStart = (line: string): boolean =>
    /^\s*```/.test(line) ||
    /^#{1,3}\s+/.test(line) ||
    /^>\s?/.test(line) ||
    /^(?:-|\*)\s+/.test(line) ||
    /^\d+\.\s+/.test(line);

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }
    const fence = /^\s*(`{3,})/.exec(line);
    if (fence) {
      i += 1;
      const codeLines: string[] = [];
      const closing = new RegExp('^\\s*`{' + fence[1].length + ',}\\s*$');
      while (i < lines.length && !closing.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ kind: 'block', html: `<pre><code>${escapeHtmlStr(codeLines.join('\n'))}</code></pre>` });
      continue;
    }
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      const tag = heading[1].length === 1 ? 'h3' : 'h4';
      blocks.push({ kind: 'block', html: `<${tag} class="comment-md-h">${renderCommentInlineTokens(heading[2].trim())}</${tag}>` });
      i += 1;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const qLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        qLines.push(renderCommentInlineTokens(lines[i].replace(/^>\s?/, '')));
        i += 1;
      }
      blocks.push({ kind: 'block', html: `<blockquote>${qLines.join('<br>')}</blockquote>` });
      continue;
    }
    if (/^(?:-|\*)\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^(?:-|\*)\s+/.test(lines[i])) {
        items.push(`<li>${renderCommentInlineTokens(lines[i].replace(/^(?:-|\*)\s+/, ''))}</li>`);
        i += 1;
      }
      blocks.push({ kind: 'block', html: `<ul>${items.join('')}</ul>` });
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${renderCommentInlineTokens(lines[i].replace(/^\d+\.\s+/, ''))}</li>`);
        i += 1;
      }
      blocks.push({ kind: 'block', html: `<ol>${items.join('')}</ol>` });
      continue;
    }
    // An incomplete block prefix (for example "# ") is ordinary text.
    const para = [renderCommentInlineTokens(line)];
    i += 1;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
      para.push(renderCommentInlineTokens(lines[i]));
      i += 1;
    }
    if (para.length > 0) blocks.push({ kind: 'para', html: para.join('<br>') });
  }
  if (blocks.length === 1 && blocks[0].kind === 'para') return blocks[0].html;
  return blocks.map(b => (b.kind === 'para' ? `<p>${b.html}</p>` : b.html)).join('');
}

/**
 * Emits the exact client-side `renderClientCommentMd` JS implementation mirroring `renderCommentMarkdownHtml`.
 */
export function renderClientCommentMarkdownHelper(): string {
  return `    const escapeCommentHtml = (raw) => String(raw ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    const sanitizeCommentStickerUrl = (raw) => {
      const s = String(raw ?? '').replace(/&amp;/g, '&').trim();
      if (!s || s.length > 2048 || /[\\s\\u0000-\\u001f\\u007f"'<>]/.test(s) || !/^https:\\/\\//i.test(s)) return '';
      try {
        const u = new URL(s);
        if (u.protocol !== 'https:' || !u.hostname || u.username || u.password) return '';
        if (/^\\/api\\/(?:proxy\\/image|image-proxy)(?:\\/|$)/i.test(u.pathname)) return '';
        return u.href;
      } catch (error) {
        console.warn('[touched.page] Rejected comment sticker URL:', error);
        return '';
      }
    };
    const renderCommentInlineClient = (raw) => {
      const stash = [];
      const hold = (html) => { const idx = stash.length; stash.push(html); return '\\u0000' + idx + '\\u0000'; };
      let out = escapeCommentHtml(raw);
      out = out.replace(/(^|[^\\x60])(\\x60+)([^\\x60\\n](?:[^\\n]*?[^\\x60\\n])?|[ \\t][^\\n]*?[ \\t])\\2(?!\\x60)/g, (_m, lead, fence, code) => {
        const text = fence.length > 1 && /^ [\\s\\S]+ $/.test(code) && /\\S/.test(code) ? code.slice(1, -1) : code;
        return lead + hold('<code>' + text + '</code>');
      });
      out = out.replace(/!\\[sticker:([^\\]\\n]{1,40})\\]\\(([^\\s"'<>)]+)\\)/gi, (full, rawLabel, rawUrl) => {
        const safeUrl = sanitizeCommentStickerUrl(rawUrl);
        if (!safeUrl) return hold(full);
        const label = String(rawLabel || '').trim() || 'sticker';
        return hold('<img class="tp-inline-sticker" src="' + escapeCommentHtml(safeUrl) + '" alt="' + label + '" title="' + label + '" referrerpolicy="no-referrer" loading="lazy" decoding="async">');
      });
      out = out.replace(/(^|[^!])\\[([^\\]]+)\\]\\((https?:\\/\\/[^\\s"'<>)]+)\\)/g, (_m, lead, label, url) => lead + hold('<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + '</a>'));
      out = out.replace(/(^|[\\s(>])(https?:\\/\\/[^\\s<)"']+)/g, (_m, lead, url) => lead + hold('<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + url + '</a>'));
      if (typeof replaceEmojiShortcodesClient === 'function') out = replaceEmojiShortcodesClient(out);
      out = out.replace(/\\*\\*([^\\n*](?:[\\s\\S]*?[^\\n*])?)\\*\\*/g, '<strong>$1</strong>');
      out = out.replace(/~~([^\\n~](?:[\\s\\S]*?[^\\n~])?)~~/g, '<del>$1</del>');
      out = out.replace(/(^|[^*])\\*([^\\s*](?:[^*\\n]*?[^\\s*])?)\\*(?!\\*)/g, '$1<em>$2</em>');
      const spoilerHint = escapeCommentHtml((typeof TP_CFG !== 'undefined' && TP_CFG.i18nStrings?.stickers?.spoilerRevealHint) || '点击查看剧透');
      out = out.replace(/\\|\\|([^|\\n]+)\\|\\|/g, '<span class="tp-spoiler comment-spoiler" role="button" tabindex="0" data-spoiler-reveal title="' + spoilerHint + '">$1</span>');
      out = out.replace(/(^|[\\s(>])@([A-Za-z0-9_.-]+(?:\\s+[A-Z][A-Za-z0-9_.-]+)*|[^\\s<,，。！？!?：:;；)]+)/g, '$1<span class="comment-mention">@$2</span>');
      return out.replace(/\\u0000(\\d+)\\u0000/g, (_m, idx) => stash[Number(idx)] ?? '');
    };
    const renderClientCommentMd = (raw) => {
      const normalized = String(raw ?? '').replace(/\\r\\n?/g, '\\n').replace(/^@@+/, '@');
      if (!normalized.trim()) return '';
      const lines = normalized.split('\\n');
      const blocks = [];
      let i = 0;
      const isBlockStart = (line) => /^\\s*\\x60{3}/.test(line) || /^#{1,3}\\s+/.test(line) || /^>\\s?/.test(line) || /^(?:-|\\*)\\s+/.test(line) || /^\\d+\\.\\s+/.test(line);
      while (i < lines.length) {
        const line = lines[i];
        if (!line.trim()) { i += 1; continue; }
        const fence = /^\\s*(\\x60{3,})/.exec(line);
        if (fence) {
          i += 1;
          const codeLines = [];
          const closing = new RegExp('^\\\\s*\\x60{' + fence[1].length + ',}\\\\s*$');
          while (i < lines.length && !closing.test(lines[i])) { codeLines.push(lines[i]); i += 1; }
          if (i < lines.length) i += 1;
          blocks.push({ kind: 'block', html: '<pre><code>' + escapeCommentHtml(codeLines.join('\\n')) + '</code></pre>' });
          continue;
        }
        const heading = /^(#{1,3})\\s+(.+)$/.exec(line);
        if (heading) {
          const tag = heading[1].length === 1 ? 'h3' : 'h4';
          blocks.push({ kind: 'block', html: '<' + tag + ' class="comment-md-h">' + renderCommentInlineClient(heading[2].trim()) + '</' + tag + '>' });
          i += 1;
          continue;
        }
        if (/^>\\s?/.test(line)) {
          const qLines = [];
          while (i < lines.length && /^>\\s?/.test(lines[i])) { qLines.push(renderCommentInlineClient(lines[i].replace(/^>\\s?/, ''))); i += 1; }
          blocks.push({ kind: 'block', html: '<blockquote>' + qLines.join('<br>') + '</blockquote>' });
          continue;
        }
        if (/^(?:-|\\*)\\s+/.test(line)) {
          const items = [];
          while (i < lines.length && /^(?:-|\\*)\\s+/.test(lines[i])) { items.push('<li>' + renderCommentInlineClient(lines[i].replace(/^(?:-|\\*)\\s+/, '')) + '</li>'); i += 1; }
          blocks.push({ kind: 'block', html: '<ul>' + items.join('') + '</ul>' });
          continue;
        }
        if (/^\\d+\\.\\s+/.test(line)) {
          const items = [];
          while (i < lines.length && /^\\d+\\.\\s+/.test(lines[i])) { items.push('<li>' + renderCommentInlineClient(lines[i].replace(/^\\d+\\.\\s+/, '')) + '</li>'); i += 1; }
          blocks.push({ kind: 'block', html: '<ol>' + items.join('') + '</ol>' });
          continue;
        }
        const para = [renderCommentInlineClient(line)];
        i += 1;
        while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) { para.push(renderCommentInlineClient(lines[i])); i += 1; }
        if (para.length > 0) blocks.push({ kind: 'para', html: para.join('<br>') });
      }
      if (blocks.length === 1 && blocks[0].kind === 'para') return blocks[0].html;
      return blocks.map((b) => (b.kind === 'para' ? '<p>' + b.html + '</p>' : b.html)).join('');
    };`;
}
