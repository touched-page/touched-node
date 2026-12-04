export function renderBlogLiveSerializerScript(): string {
  return `    function inlineToMd(node) {
      if (!node) return '';
      if (node.nodeType === 3) return node.nodeValue || '';
      if (node.nodeType !== 1) return '';
      if (node.classList && node.classList.contains('sr-only')) return '';
      const tag = node.tagName.toUpperCase();
      if (tag === 'BR') return '\\n';
      if (tag === 'IMG' && node.classList && node.classList.contains('tp-inline-sticker')) {
        const src = node.getAttribute('src') || '';
        const alt = (node.getAttribute('alt') || 'sticker').replace(/[\\[\\]()\\r\\n]/g, '').trim() || 'sticker';
        return /^https:\\/\\//i.test(src) ? ('![sticker:' + alt + '](' + src + ')') : '';
      }
      const inner = Array.from(node.childNodes).map(inlineToMd).join('');
      if (tag === 'SPAN' && node.classList && node.classList.contains('tp-spoiler')) return '||' + inner + '||';
      if (tag === 'STRONG' || tag === 'B') return '**' + inner + '**';
      if (tag === 'EM' || tag === 'I') return '*' + inner + '*';
      if (tag === 'CODE') return '\`' + (node.textContent || '') + '\`';
      if (tag === 'A') return '[' + inner + '](' + (node.getAttribute('href') || '') + ')';
      if (tag === 'P') return inner + '\\n';
      return inner;
    }
    function serializeLiveCanvasToMarkdown(canvasEl) {
      if (!canvasEl) return '';
      const rootEl = (canvasEl.querySelector && canvasEl.querySelector(':scope > .ProseMirror')) || canvasEl;
      const blocks = [];
      Array.from(rootEl.childNodes).forEach((node) => {
        if (node.nodeType === 3) {
          const t = (node.nodeValue || '').trim();
          if (t) blocks.push(t);
          return;
        }
        if (node.nodeType !== 1) return;
        const el = node;
        const cardEl = (el.matches && el.matches('[data-embedded-work-card], .essay-work-card')) ? el : (el.querySelector ? el.querySelector('[data-embedded-work-card], .essay-work-card') : null);
        if (cardEl) {
          const raw = cardEl.getAttribute('data-work-card-raw');
          if (raw) { blocks.push(raw.trim()); return; }
          const embed = cardEl.querySelector('.tp-work-card-embed, .work-card') || cardEl;
          const url = embed.getAttribute('data-work-url') || cardEl.querySelector('a')?.getAttribute('href') || '';
          const title = embed.getAttribute('data-work-title') || cardEl.querySelector('.work-card-title')?.textContent?.trim() || '';
          const cat = embed.getAttribute('data-category') || 'game';
          const rating = embed.getAttribute('data-rating') || '5';
          const status = embed.getAttribute('data-status') || 'done';
          const note = embed.getAttribute('data-note') || cardEl.querySelector('.work-card-note')?.textContent?.trim() || '';
          blocks.push('<touched-work-card work-url="' + url + '" work-title="' + title + '" category="' + cat + '" rating="' + rating + '" status="' + status + '" note="' + note + '"></touched-work-card>');
          return;
        }
        const tag = el.tagName.toUpperCase();
        if (tag === 'H1' || tag === 'H2') { blocks.push('## ' + inlineToMd(el).trim()); }
        else if (tag === 'H3') { blocks.push('### ' + inlineToMd(el).trim()); }
        else if (tag === 'BLOCKQUOTE') {
          const q = inlineToMd(el).trim();
          if (q) blocks.push(q.split('\\n').filter(Boolean).map((l) => '> ' + l.trim()).join('\\n'));
        }
        else if (tag === 'PRE') { blocks.push('\`\`\`\\n' + (el.textContent || '').replace(/\\n$/, '') + '\\n\`\`\`'); }
        else if (tag === 'UL') {
          const items = Array.from(el.querySelectorAll(':scope > li')).map((li) => '- ' + inlineToMd(li).trim());
          if (items.length) blocks.push(items.join('\\n'));
        }
        else if (tag === 'OL') {
          const items = Array.from(el.querySelectorAll(':scope > li')).map((li, idx) => (idx + 1) + '. ' + inlineToMd(li).trim());
          if (items.length) blocks.push(items.join('\\n'));
        }
        else if (tag === 'HR') { blocks.push('---'); }
        else {
          const txt = inlineToMd(el).trim();
          if (txt) blocks.push(txt);
        }
      });
      return blocks.filter(Boolean).join('\\n\\n');
    }
    window.serializeLiveCanvasToMarkdown = serializeLiveCanvasToMarkdown;
`;
}
