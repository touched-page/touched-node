/**
 * Safe inline renderer for Work Reviews (`评价`):
 * - Escapes HTML strictly;
 * - Keeps backtick inline code spans `` `...` `` literal (preserving `||...||` & `:smile:` inside code);
 * - Preserves `https?://` URLs intact;
 * - Converts known `:shortcode:` tokens to Unicode emoji;
 * - Renders `||spoiler||` as touch/desktop clickable `.tp-spoiler` blackout pills.
 *
 * Plain-text surfaces (`<meta>`, RSS, JSON, `title` attributes) MUST NOT call this helper.
 */
import { EMOJI_SHORTCODES, replaceEmojiShortcodes } from '@touched/shared';
import { escapeHtml } from '@touched/widgets';
import { t } from '../i18n.js';

export interface RenderReviewInlineOptions {
  spoilerHint?: string;
  /** Set `false` inside non-interactive `<a>` overlays (e.g. poster hover quotes) to avoid nested buttons. */
  interactive?: boolean;
}

export function renderReviewInlineHtml(raw: string | null | undefined, opts?: RenderReviewInlineOptions): string {
  const input = String(raw ?? '');
  if (!input) return '';
  const stash: string[] = [];
  const hold = (html: string): string => {
    const idx = stash.length;
    stash.push(html);
    return `\u0000${idx}\u0000`;
  };
  let out = escapeHtml(input);
  // 1. Preserve inline code spans literally so `||code||` and `:smile:` stay untouched
  out = out.replace(/`([^`\n]+)`/g, (_m, code: string) => hold(`<code>${code}</code>`));
  // 2. Protect bare http(s) URLs from shortcode replacement
  out = out.replace(/https?:\/\/[^\s<)"']+/g, url => hold(url));
  // 3. Convert known :shortcode: tokens to Unicode emoji
  out = replaceEmojiShortcodes(out);
  // 4. Convert ||spoiler|| to unified .tp-spoiler
  const hint = escapeHtml(opts?.spoilerHint ?? t('spoiler.revealHint'));
  const spoilerOpen = opts?.interactive === false
    ? `<span class="tp-spoiler">`
    : `<span class="tp-spoiler" role="button" tabindex="0" data-spoiler-reveal title="${hint}">`;
  out = out.replace(/\|\|([^|\n]+)\|\|/g, `${spoilerOpen}$1</span>`);
  return out.replace(/\u0000(\d+)\u0000/g, (_m, idx: string) => stash[Number(idx)] ?? '');
}

/**
 * Shared client-side helpers for emoji shortcode replacement and inline review rendering.
 * Used by both `renderClientCommentMd` and `syncStageReviewNote` without duplicating the map.
 */
export function renderClientEmojiAndReviewHelpers(): string {
  return `    const TP_EMOJI_SHORTCODES = ${JSON.stringify(EMOJI_SHORTCODES)};
    const escapeReviewInlineHtml = (raw) => String(raw ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    const replaceEmojiShortcodesClient = (text) => {
      const input = String(text ?? '');
      if (!input.includes(':')) return input;
      const replaceSeg = (seg) => {
        if (!seg.includes(':')) return seg;
        const re = /:([a-zA-Z0-9_+-]{1,32}):/g;
        let out = '', last = 0, m;
        while ((m = re.exec(seg)) !== null) {
          const s = m.index, e = s + m[0].length;
          const prev = s > 0 ? seg[s - 1] : '', next = e < seg.length ? seg[e] : '';
          const key = m[1].toLowerCase();
          const emoji = (!prev || !/[A-Za-z0-9_]/.test(prev)) && (!next || !/[A-Za-z0-9_]/.test(next)) && Object.prototype.hasOwnProperty.call(TP_EMOJI_SHORTCODES, key)
            ? TP_EMOJI_SHORTCODES[key] : '';
          if (emoji) { out += seg.slice(last, s) + emoji; last = e; }
          else { re.lastIndex = s + 1; }
        }
        return last === 0 ? seg : out + seg.slice(last);
      };
      const urlRe = /https?:\\/\\/[^\\s<>"')\\]}]+/gi;
      let out = '', cur = 0, um;
      while ((um = urlRe.exec(input)) !== null) {
        if (um.index > cur) out += replaceSeg(input.slice(cur, um.index));
        out += um[0];
        cur = um.index + um[0].length;
      }
      return cur < input.length ? out + replaceSeg(input.slice(cur)) : out;
    };
    const renderReviewInlineClient = (raw) => {
      const input = String(raw ?? '');
      if (!input) return '';
      const stash = [];
      const hold = (html) => { const idx = stash.length; stash.push(html); return '\\u0000' + idx + '\\u0000'; };
      let out = escapeReviewInlineHtml(input);
      out = out.replace(/\\x60([^\\x60\\n]+)\\x60/g, (_m, code) => hold('<code>' + code + '</code>'));
      out = out.replace(/https?:\\/\\/[^\\s<)"']+/g, (url) => hold(url));
      out = replaceEmojiShortcodesClient(out);
      const hint = escapeReviewInlineHtml((typeof TP_CFG !== 'undefined' && TP_CFG.i18nStrings?.stickers?.spoilerRevealHint) || '点击查看剧透');
      out = out.replace(/\\|\\|([^|\\n]+)\\|\\|/g, '<span class="tp-spoiler" role="button" tabindex="0" data-spoiler-reveal title="' + hint + '">$1</span>');
      return out.replace(/\\u0000(\\d+)\\u0000/g, (_m, idx) => stash[Number(idx)] ?? '');
    };
`;
}
