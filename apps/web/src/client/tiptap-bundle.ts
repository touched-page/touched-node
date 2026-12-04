import { Editor, Mark, Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';

declare global {
  interface Window {
    __TOUCHED_TIPTAP__?: Editor;
    __TOUCHED_TIPTAP_INSERT_CARD__?: (rawCardSnippet: string) => Promise<void>;
    __TOUCHED_TIPTAP_INSERT_STICKER__?: (opts: { src: string; label: string }) => void;
    __TOUCHED_TIPTAP_INSERT_SPOILER__?: (placeholder: string) => void;
  }
}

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

export const TouchedWorkCard = Node.create({
  name: 'touchedWorkCard',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes() {
    return {
      rawCard: { default: '', parseHTML: el => el.getAttribute('data-work-card-raw') || '', rendered: false },
      cardHtml: { default: '', parseHTML: el => el.innerHTML, rendered: false },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-embedded-work-card]' }, { tag: 'div.essay-work-card' }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, {
      class: 'essay-work-card', 'data-embedded-work-card': '',
      'data-work-card-raw': node.attrs.rawCard, contenteditable: 'false',
    })];
  },
  addNodeView() {
    return ({ node, editor, getPos }) => {
      const dom = document.createElement('div');
      dom.className = 'essay-work-card tp-tiptap-work-card';
      dom.setAttribute('data-embedded-work-card', '');
      dom.setAttribute('data-work-card-raw', node.attrs.rawCard);
      dom.contentEditable = 'false';
      // cardHtml comes only from our HTML-disabled, server-rendered preview.
      dom.innerHTML = node.attrs.cardHtml;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'tp-work-card-remove';
      remove.setAttribute('data-remove-work-card', '');
      remove.setAttribute('aria-label', 'Remove card');
      remove.textContent = '×';
      const deleteNode = () => {
        const pos = getPos();
        if (typeof pos === 'number') editor.chain().focus().deleteRange({ from: pos, to: pos + node.nodeSize }).run();
      };
      remove.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); deleteNode(); });
      dom.append(remove);
      return { dom, stopEvent: event => event.target === remove, ignoreMutation: () => true };
    };
  },
});

const escapeMarkdown = (text: string) => text.replace(/([\\`*_{}\[\]<>~#])/g, '\\$1');

function serializeInline(node: ProseMirrorNode): string {
  let output = '';
  node.forEach(child => {
    if (child.type.name === 'hardBreak') { output += '  \n'; return; }
    if (child.type.name === 'touchedInlineSticker') {
      const src = String(child.attrs.src || '');
      const alt = String(child.attrs.alt || 'sticker').replace(/[\[\]()\r\n]/g, '').trim() || 'sticker';
      if (/^https:\/\//i.test(src)) output += `![sticker:${alt}](${src})`;
      return;
    }
    if (!child.isText) { output += serializeInline(child); return; }
    const text = child.text || '';
    const code = child.marks.some(mark => mark.type.name === 'code');
    const longestRun = Math.max(0, ...(text.match(/`+/g) || []).map(run => run.length));
    const fence = '`'.repeat(longestRun + 1);
    let value = code ? `${fence}${/^[` ]|[` ]$/.test(text) ? ` ${text} ` : text}${fence}` : escapeMarkdown(text);
    for (const mark of child.marks) {
      if (mark.type.name === 'bold') value = `**${value}**`;
      if (mark.type.name === 'italic') value = `*${value}*`;
      if (mark.type.name === 'strike') value = `~~${value}~~`;
      if (mark.type.name === 'touchedSpoiler') value = `||${value}||`;
      if (mark.type.name === 'link') value = `[${value}](${String(mark.attrs.href || '').replace(/[\s()\\]/g, character => encodeURIComponent(character))})`;
    }
    output += value;
  });
  return output;
}

function serializeChildren(node: ProseMirrorNode): string {
  const blocks: string[] = [];
  node.forEach(child => blocks.push(serializeBlock(child)));
  return blocks.join('\n\n');
}

function serializeBlockquote(node: ProseMirrorNode): string {
  return serializeChildren(node).split('\n').map(line => `> ${line}`).join('\n');
}

function serializeBlock(node: ProseMirrorNode): string {
  switch (node.type.name) {
    case 'touchedWorkCard': return node.attrs.rawCard || '';
    case 'heading': return `${'#'.repeat(node.attrs.level || 2)} ${serializeInline(node)}`;
    case 'blockquote': return serializeBlockquote(node);
    case 'codeBlock': {
      const longestRun = Math.max(2, ...(node.textContent.match(/`+/g) || []).map(run => run.length));
      const fence = '`'.repeat(longestRun + 1);
      return `${fence}${node.attrs.language || ''}\n${node.textContent}\n${fence}`;
    }
    case 'bulletList':
    case 'orderedList': {
      const items: string[] = [];
      node.forEach(item => {
        const prefix = node.type.name === 'orderedList' ? '1. ' : '- ';
        const lines = serializeChildren(item).split('\n');
        items.push(prefix + lines.map((line, index) => index ? ' '.repeat(prefix.length) + line : line).join('\n'));
      });
      return items.join('\n');
    }
    case 'horizontalRule': return '---';
    case 'paragraph': return serializeInline(node);
    default: return serializeChildren(node);
  }
}

export function serializeTiptapDocToMarkdown(editor: Editor): string {
  return serializeChildren(editor.state.doc);
}

export function initTouchedTiptapEditor(): void {
  const previewEl = document.getElementById('blog-live-preview');
  const blogEditor = document.getElementById('blog-markdown-editor');
  if (!previewEl || !(blogEditor instanceof HTMLTextAreaElement) || window.__TOUCHED_TIPTAP__) return;
  previewEl.removeAttribute('contenteditable');
  const initialHtml = previewEl.innerHTML;
  previewEl.innerHTML = '';
  const editorPlaceholder = previewEl.getAttribute('data-placeholder') || previewEl.getAttribute('aria-label') || '正文';
  const editor = new Editor({
    element: previewEl,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Placeholder.configure({ placeholder: editorPlaceholder }),
      TouchedWorkCard,
      TouchedSpoiler,
      TouchedInlineSticker,
    ],
    content: initialHtml,
    onUpdate({ editor: activeEditor }) { blogEditor.value = serializeTiptapDocToMarkdown(activeEditor); },
  });
  window.__TOUCHED_TIPTAP__ = editor;
  window.__TOUCHED_TIPTAP_INSERT_STICKER__ = ({ src, label }) => {
    if (!/^https:\/\//i.test(src)) return;
    editor.chain().focus().insertContent({ type: 'touchedInlineSticker', attrs: { src, alt: label || 'sticker' } }).run();
  };
  window.__TOUCHED_TIPTAP_INSERT_SPOILER__ = (placeholder: string) => {
    const { from, to } = editor.state.selection;
    if (from !== to) {
      editor.chain().focus().toggleMark('touchedSpoiler').run();
    } else {
      const text = placeholder || '剧透';
      editor.chain().focus().insertContent({ type: 'text', text, marks: [{ type: 'touchedSpoiler' }] }).run();
    }
  };
  window.__TOUCHED_TIPTAP_INSERT_CARD__ = async rawCardSnippet => {
    const response = await fetch('/write/preview', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ contentMarkdown: rawCardSnippet }),
    });
    if (!response.ok) throw new Error('Unable to render work card');
    const data = await response.json() as { html?: string };
    const parsed = new DOMParser().parseFromString(data.html || '', 'text/html');
    const card = parsed.querySelector('[data-embedded-work-card]');
    if (!card) throw new Error('Invalid work card');
    editor.chain().focus().insertContent({ type: 'touchedWorkCard', attrs: { rawCard: rawCardSnippet, cardHtml: card.innerHTML } }).run();
  };
  document.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-live-cmd]') : null;
    if (!button || window.__TOUCHED_TIPTAP__ !== editor || editor.isDestroyed) return;
    const command = button.dataset.liveCmd;
    const chain = editor.chain().focus();
    switch (command) {
      case 'h2': case 'heading2': chain.toggleHeading({ level: 2 }); break;
      case 'h3': case 'heading3': chain.toggleHeading({ level: 3 }); break;
      case 'bold': chain.toggleBold(); break;
      case 'italic': chain.toggleItalic(); break;
      case 'quote': case 'blockquote': chain.toggleBlockquote(); break;
      case 'code': case 'codeBlock': chain.toggleCodeBlock(); break;
      case 'list': case 'bulletList': chain.toggleBulletList(); break;
      case 'hr': case 'horizontalRule': chain.setHorizontalRule(); break;
      default: return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    chain.run();
  }, true);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initTouchedTiptapEditor, { once: true });
else initTouchedTiptapEditor();
