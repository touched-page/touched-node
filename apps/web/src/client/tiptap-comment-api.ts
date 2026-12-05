import { Editor, Mark, Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import type { Mark as ProseMirrorMark, Node as ProseMirrorNode } from '@tiptap/pm/model';

export const TouchedSpoiler = Mark.create({
  name: 'touchedSpoiler',
  inclusive: false,
  parseHTML() {
    return [{ tag: 'span.tp-spoiler' }, { tag: 'span[data-spoiler-reveal]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { class: 'tp-spoiler', 'data-spoiler-reveal': '' }), 0];
  },
});

export const TouchedInlineSticker = Node.create({
  name: 'touchedInlineSticker',
  inline: true,
  group: 'inline',
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      src: { default: '' },
      alt: { default: 'sticker' },
    };
  },
  parseHTML() {
    return [{ tag: 'img.tp-inline-sticker[src^="https://"]' }];
  },
  renderHTML({ node }) {
    const label = String(node.attrs.alt || 'sticker');
    return ['img', {
      class: 'tp-inline-sticker',
      src: String(node.attrs.src || ''),
      alt: label,
      title: label,
      referrerpolicy: 'no-referrer',
      loading: 'lazy',
      decoding: 'async',
    }];
  },
});

export interface TouchedCommentEditorOptions {
  element: HTMLElement;
  content?: string;
  placeholder?: string;
  onUpdate?: (markdown: string, editor: Editor) => void;
  onSelectionUpdate?: (editor: Editor) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onSubmit?: () => void;
  onEscape?: () => boolean | void;
}

export interface TouchedCommentCommandPayload {
  placeholder?: string;
  href?: string;
  text?: string;
}

export interface TouchedCommentEditorHandle {
  editor: Editor;
  getMarkdown(): string;
  setHtmlContent(html: string, emitUpdate?: boolean): void;
  clear(emitUpdate?: boolean): void;
  focus(position?: 'end' | 'start' | boolean): void;
  setPlaceholder(text: string): void;
  runCommand(cmd: string, payload?: TouchedCommentCommandPayload): boolean;
  insertText(text: string): boolean;
  insertSticker(opts: { src: string; label?: string }): boolean;
  getLinkState(): { isActive: boolean; href: string; selectedText: string };
  getActiveStates(): Record<string, boolean>;
  destroy(): void;
}

export function sanitizeCommentHttpUrl(raw: string): string {
  const s = String(raw ?? '').trim();
  if (!s || s.length > 2048 || /[\s\u0000-\u001f\u007f"'<>]/.test(s) || !/^https?:\/\//i.test(s)) return '';
  try {
    const parsed = new URL(s);
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || !parsed.hostname) return '';
    return parsed.href;
  } catch (error) {
    console.warn('[touched.page] Rejected comment link URL:', error);
    return '';
  }
}

export function sanitizeCommentHttpsStickerUrl(raw: string): string {
  const s = String(raw ?? '').trim();
  if (!s || s.length > 2048 || /[\s\u0000-\u001f\u007f"'<>]/.test(s) || !/^https:\/\//i.test(s)) return '';
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password) return '';
    if (/^\/api\/(?:proxy\/image|image-proxy)(?:\/|$)/i.test(parsed.pathname)) return '';
    return parsed.href;
  } catch (error) {
    console.warn('[touched.page] Rejected comment sticker URL:', error);
    return '';
  }
}

const MARK_ORDER = ['touchedSpoiler', 'bold', 'strike', 'italic', 'link', 'code'] as const;

function collectChildren(node: ProseMirrorNode): ProseMirrorNode[] {
  const list: ProseMirrorNode[] = [];
  node.forEach(child => list.push(child));
  return list;
}

function findMark(node: ProseMirrorNode, name: string): ProseMirrorMark | undefined {
  if (node.type.name === 'hardBreak') return undefined;
  return node.marks.find(mark => mark.type.name === name);
}

function wrapDelimiter(value: string, delim: string): string {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(value);
  if (!match || !match[2]) return value;
  return `${match[1]}${delim}${match[2]}${delim}${match[3]}`;
}

function serializeRawNode(node: ProseMirrorNode): string {
  if (node.type.name === 'hardBreak') return '\n';
  if (node.type.name === 'touchedInlineSticker') {
    const src = sanitizeCommentHttpsStickerUrl(String(node.attrs.src || ''));
    const alt = String(node.attrs.alt || 'sticker').replace(/[\[\]()\r\n]/g, '').trim() || 'sticker';
    return src ? `![sticker:${alt}](${src})` : '';
  }
  if (node.isText) return node.text || '';
  return serializeInlineNodes(collectChildren(node), 0);
}

function serializeInlineNodes(nodes: ProseMirrorNode[], markIdx = 0): string {
  if (markIdx >= MARK_ORDER.length) return nodes.map(serializeRawNode).join('');
  const markName = MARK_ORDER[markIdx];
  let out = '';
  let i = 0;
  while (i < nodes.length) {
    const firstMark = findMark(nodes[i], markName);
    if (!firstMark) {
      let end = i + 1;
      while (end < nodes.length && !findMark(nodes[end], markName)) end += 1;
      out += serializeInlineNodes(nodes.slice(i, end), markIdx + 1);
      i = end;
      continue;
    }
    let end = i + 1;
    while (end < nodes.length) {
      const nextMark = findMark(nodes[end], markName);
      if (!nextMark) break;
      if (markName === 'link' && String(nextMark.attrs.href || '') !== String(firstMark.attrs.href || '')) break;
      end += 1;
    }
    const run = nodes.slice(i, end);
    if (markName === 'code') {
      const raw = serializeInlineNodes(run, MARK_ORDER.length);
      if (raw) {
        const longestRun = Math.max(0, ...(raw.match(/`+/g) || []).map(r => r.length));
        const fence = '`'.repeat(longestRun + 1);
        const padded = longestRun > 0 && (/^[` ]|[` ]$/.test(raw)) ? ` ${raw} ` : raw;
        out += `${fence}${padded}${fence}`;
      }
    } else if (markName === 'link') {
      const inner = serializeInlineNodes(run, markIdx + 1);
      const safeHref = sanitizeCommentHttpUrl(String(firstMark.attrs.href || ''));
      if (!safeHref) {
        out += inner;
      } else {
        const mdHref = safeHref.replace(/[\s()\\]/g, ch => encodeURIComponent(ch));
        const hasCode = run.some(n => Boolean(findMark(n, 'code')));
        if (!hasCode && (!inner || inner === safeHref || inner === mdHref)) out += safeHref;
        else out += `[${inner}](${mdHref})`;
      }
    } else {
      const inner = serializeInlineNodes(run, markIdx + 1);
      if (inner) {
        if (markName === 'touchedSpoiler') out += inner.trim() ? `||${inner}||` : inner;
        else if (markName === 'bold') out += wrapDelimiter(inner, '**');
        else if (markName === 'strike') out += wrapDelimiter(inner, '~~');
        else if (markName === 'italic') out += wrapDelimiter(inner, '*');
      }
    }
    i = end;
  }
  return out;
}

function serializeCommentBlock(node: ProseMirrorNode): string {
  switch (node.type.name) {
    case 'paragraph':
      return serializeInlineNodes(collectChildren(node), 0);
    case 'heading': {
      const level = Number(node.attrs.level) || 4;
      const prefix = level <= 3 ? '#' : '###';
      return `${prefix} ${serializeInlineNodes(collectChildren(node), 0)}`;
    }
    case 'blockquote': {
      const body = serializeCommentBlocks(node);
      return body.split('\n').map(line => (line ? `> ${line}` : '>')).join('\n');
    }
    case 'codeBlock': {
      const text = node.textContent || '';
      const longestRun = Math.max(2, ...(text.match(/`+/g) || []).map(r => r.length));
      const fence = '`'.repeat(longestRun + 1);
      const lang = String(node.attrs.language || '').trim();
      return `${fence}${lang}\n${text}\n${fence}`;
    }
    case 'bulletList':
    case 'orderedList': {
      const items: string[] = [];
      const start = Number(node.attrs.start) || 1;
      let idx = 0;
      node.forEach(item => {
        const prefix = node.type.name === 'orderedList' ? `${start + idx}. ` : '- ';
        const lines = serializeCommentBlocks(item).split('\n');
        items.push(prefix + lines.map((line, lineIdx) => (lineIdx ? ' '.repeat(prefix.length) + line : line)).join('\n'));
        idx += 1;
      });
      return items.join('\n');
    }
    default:
      return serializeCommentBlocks(node);
  }
}

function serializeCommentBlocks(node: ProseMirrorNode): string {
  const blocks: string[] = [];
  node.forEach(child => blocks.push(serializeCommentBlock(child)));
  return blocks.join('\n\n');
}

export function serializeCommentTiptapToMarkdown(editor: Editor): string {
  const doc = editor.state.doc;
  if (doc.childCount === 0) return '';
  if (doc.childCount === 1 && doc.firstChild?.type.name === 'paragraph' && doc.firstChild.childCount === 0) return '';
  const blocks: string[] = [];
  doc.forEach(child => blocks.push(serializeCommentBlock(child)));
  while (blocks.length > 0 && blocks[blocks.length - 1] === '') blocks.pop();
  return blocks.join('\n\n');
}

export function createTouchedCommentEditor(options: TouchedCommentEditorOptions): TouchedCommentEditorHandle {
  let currentPlaceholder = options.placeholder || '';
  const initialContent = (options.content || '').trim();
  const editor = new Editor({
    element: options.element,
    extensions: [
      StarterKit.configure({
        heading: { levels: [3, 4] },
        horizontalRule: false,
        underline: false,
        link: {
          openOnClick: false,
          autolink: true,
          linkOnPaste: true,
          protocols: ['http', 'https'],
          HTMLAttributes: {
            rel: 'noopener noreferrer',
            target: '_blank',
          },
        },
      }),
      Placeholder.configure({
        placeholder: () => currentPlaceholder,
      }),
      TouchedSpoiler,
      TouchedInlineSticker,
    ],
    content: initialContent || '',
    editorProps: {
      handleKeyDown(_view, event) {
        if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
          event.preventDefault();
          options.onSubmit?.();
          return true;
        }
        if (event.key === 'Escape') {
          if (options.onEscape?.() === true) {
            event.preventDefault();
            return true;
          }
        }
        return false;
      },
    },
    onUpdate({ editor: activeEditor }) {
      options.onUpdate?.(serializeCommentTiptapToMarkdown(activeEditor), activeEditor);
    },
    onSelectionUpdate({ editor: activeEditor }) {
      options.onSelectionUpdate?.(activeEditor);
    },
    onFocus() {
      options.onFocus?.();
    },
    onBlur() {
      options.onBlur?.();
    },
  });

  return {
    editor,
    getMarkdown() {
      return editor.isDestroyed ? '' : serializeCommentTiptapToMarkdown(editor);
    },
    setHtmlContent(html: string, emitUpdate = false) {
      if (editor.isDestroyed) return;
      const trimmed = String(html || '').trim();
      if (!trimmed) {
        editor.commands.clearContent(emitUpdate);
        return;
      }
      editor.commands.setContent(trimmed, { emitUpdate });
    },
    clear(emitUpdate = false) {
      if (editor.isDestroyed) return;
      editor.commands.clearContent(emitUpdate);
    },
    focus(position: 'end' | 'start' | boolean = 'end') {
      if (editor.isDestroyed) return;
      editor.commands.focus(position);
    },
    setPlaceholder(text: string) {
      currentPlaceholder = text || '';
      if (!editor.isDestroyed) {
        editor.view.dispatch(editor.state.tr.setMeta('tpPlaceholderUpdate', true));
      }
    },
    runCommand(cmd: string, payload?: TouchedCommentCommandPayload): boolean {
      if (editor.isDestroyed) return false;
      const { from, to, $from, $to } = editor.state.selection;
      switch (cmd) {
        case 'bold': return editor.chain().focus().toggleBold().run();
        case 'italic': return editor.chain().focus().toggleItalic().run();
        case 'strike': return editor.chain().focus().toggleStrike().run();
        case 'heading': return editor.chain().focus().toggleHeading({ level: 4 }).run();
        case 'quote': return editor.chain().focus().toggleBlockquote().run();
        case 'list': return editor.chain().focus().toggleBulletList().run();
        case 'code': {
          if (editor.isActive('codeBlock')) return editor.chain().focus().toggleCodeBlock().run();
          if (editor.isActive('code')) return editor.chain().focus().toggleCode().run();
          const selectedText = from === to ? '' : editor.state.doc.textBetween(from, to, '\n');
          const spansMultiLine = $from.parent !== $to.parent || selectedText.includes('\n');
          const emptyLine = from === to && $from.parent.textContent.trim() === '';
          if (spansMultiLine || emptyLine) return editor.chain().focus().toggleCodeBlock().run();
          return editor.chain().focus().toggleCode().run();
        }
        case 'spoiler': {
          if (from !== to || editor.isActive('touchedSpoiler')) {
            return editor.chain().focus().toggleMark('touchedSpoiler').run();
          }
          const text = payload?.placeholder || '剧透';
          return editor.chain().focus().insertContent({ type: 'text', text, marks: [{ type: 'touchedSpoiler' }] }).run();
        }
        case 'link': {
          const safeHref = sanitizeCommentHttpUrl(payload?.href || '');
          if (!safeHref) return false;
          if (editor.isActive('link') && from === to) {
            return editor.chain().focus().extendMarkRange('link').setLink({ href: safeHref }).run();
          }
          if (from !== to) {
            return editor.chain().focus().setLink({ href: safeHref }).run();
          }
          const text = (payload?.text || '').trim() || safeHref;
          return editor.chain().focus().insertContent({ type: 'text', text, marks: [{ type: 'link', attrs: { href: safeHref } }] }).run();
        }
        case 'unsetLink':
          return editor.chain().focus().extendMarkRange('link').unsetLink().run();
        default:
          return false;
      }
    },
    insertText(text: string): boolean {
      if (editor.isDestroyed || !text) return false;
      return editor.chain().focus().insertContent({ type: 'text', text }).run();
    },
    insertSticker({ src, label }: { src: string; label?: string }): boolean {
      if (editor.isDestroyed) return false;
      const safeUrl = sanitizeCommentHttpsStickerUrl(src);
      if (!safeUrl) return false;
      return editor.chain().focus().insertContent({
        type: 'touchedInlineSticker',
        attrs: { src: safeUrl, alt: (label || 'sticker').trim() || 'sticker' },
      }).run();
    },
    getLinkState() {
      if (editor.isDestroyed) return { isActive: false, href: '', selectedText: '' };
      const { from, to } = editor.state.selection;
      const isActive = editor.isActive('link');
      const attrs = isActive ? editor.getAttributes('link') : {};
      const selectedText = from === to ? '' : editor.state.doc.textBetween(from, to, ' ');
      return { isActive, href: String(attrs.href || ''), selectedText };
    },
    getActiveStates(): Record<string, boolean> {
      if (editor.isDestroyed) return {};
      return {
        bold: editor.isActive('bold'),
        italic: editor.isActive('italic'),
        heading: editor.isActive('heading'),
        quote: editor.isActive('blockquote'),
        code: editor.isActive('code') || editor.isActive('codeBlock'),
        link: editor.isActive('link'),
        list: editor.isActive('bulletList') || editor.isActive('orderedList'),
        strike: editor.isActive('strike'),
        spoiler: editor.isActive('touchedSpoiler'),
      };
    },
    destroy() {
      if (!editor.isDestroyed) editor.destroy();
    },
  };
}
