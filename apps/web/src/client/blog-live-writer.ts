import type { ClientScriptConfig } from './index.js';
import { renderBlogLiveSerializerScript } from './blog-live-serializer.js';
import { cfgJs } from './runtime-config.js';

export function renderBlogLiveWriterScript(config: ClientScriptConfig): string {
  return `${renderBlogLiveSerializerScript()}    const blogEditor = document.getElementById('blog-markdown-editor');
    if (blogEditor) {
      const writerShell = document.querySelector('.tp-live-writer-shell');
      const publishForm = document.getElementById('blog-publish-form');
      const workSelector = document.getElementById('blog-work-selector');
      const preview = document.getElementById('blog-live-preview');
      const slashMenu = document.getElementById('blog-slash-menu');
      const bubbleMenu = document.getElementById('blog-bubble-menu');
      const wordCountBadge = document.getElementById('blog-live-wordcount');
      const titleEditor = document.getElementById('blog-title-editor');
      const previewTitle = document.getElementById('blog-preview-title');
      const previewStatus = document.getElementById('blog-preview-status');
      const articleIdInput = document.getElementById('blog-article-id');
      const draftRestoreBar = document.getElementById('blog-draft-restore-bar');
      let previewTimer, draftTimer, previewController, previewSequence = 0, slashTargetBlock = null;
      const getActiveTiptap = () => (window.__TOUCHED_TIPTAP__ && !window.__TOUCHED_TIPTAP__.isDestroyed ? window.__TOUCHED_TIPTAP__ : null);
      const getDraftKey = () => 'tp-blog-draft:' + ((articleIdInput && articleIdInput.value) || (workSelector && workSelector.value) || 'life');
      const saveDraftNow = () => {
        try {
          if (typeof localStorage === 'undefined') return;
          localStorage.setItem(getDraftKey(), JSON.stringify({
            title: titleEditor ? titleEditor.value : '',
            workId: workSelector ? workSelector.value : '',
            contentMarkdown: blogEditor.value || '',
            savedAt: Date.now(),
          }));
          if (previewStatus) previewStatus.textContent = '草稿已自动保存';
        } catch (error) { console.warn('[touched.page] Draft save skipped:', error); }
      };
      const scheduleDraftSave = () => {
        clearTimeout(draftTimer);
        draftTimer = setTimeout(saveDraftNow, 350);
      };
      try {
        if (typeof localStorage !== 'undefined' && draftRestoreBar) {
          const rawSaved = localStorage.getItem(getDraftKey());
          if (rawSaved) {
            const parsed = JSON.parse(rawSaved);
            if (parsed && ((parsed.title && parsed.title !== (titleEditor ? titleEditor.value : '')) || (parsed.contentMarkdown && parsed.contentMarkdown !== blogEditor.value))) {
              draftRestoreBar.hidden = false;
              draftRestoreBar.removeAttribute('hidden');
            }
          }
        }
      } catch (error) { console.warn('[touched.page] Draft restore check skipped:', error); }
      const updateWriterMetrics = () => {
        if (!wordCountBadge) return;
        const raw = blogEditor.value || '';
        const count = raw.replace(/<touched-work-card\\b[\\s\\S]*?<\\/touched-work-card\\s*>/gi, '').replace(/[#>*\`~\\-\\s]+/g, '').length;
        const charsUnit = wordCountBadge.getAttribute('data-chars-unit') || '字';
        const minReadUnit = wordCountBadge.getAttribute('data-min-read-unit') || '分钟阅读';
        if (count === 0) {
          wordCountBadge.textContent = '0 ' + charsUnit;
          return;
        }
        const mins = Math.max(1, Math.ceil(count / 400));
        wordCountBadge.textContent = count + ' ' + charsUnit + ' · ' + mins + ' ' + minReadUnit;
      };
      const syncToolbarActiveState = () => {
        const tiptap = getActiveTiptap();
        const sel = window.getSelection ? window.getSelection() : null;
        const anchorEl = sel && sel.anchorNode ? (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement) : null;
        document.querySelectorAll('[data-live-cmd]').forEach((btn) => {
          const cmd = btn.getAttribute('data-live-cmd');
          let active = false;
          if (tiptap && typeof tiptap.isActive === 'function') {
            if (cmd === 'h2') active = tiptap.isActive('heading', { level: 2 });
            else if (cmd === 'h3') active = tiptap.isActive('heading', { level: 3 });
            else if (cmd === 'bold') active = tiptap.isActive('bold');
            else if (cmd === 'italic') active = tiptap.isActive('italic');
            else if (cmd === 'quote') active = tiptap.isActive('blockquote');
            else if (cmd === 'code') active = tiptap.isActive('code') || tiptap.isActive('codeBlock');
            else if (cmd === 'ul') active = tiptap.isActive('bulletList');
          } else if (anchorEl && preview && preview.contains(anchorEl)) {
            if (cmd === 'h2') active = Boolean(anchorEl.closest('h2'));
            else if (cmd === 'h3') active = Boolean(anchorEl.closest('h3'));
            else if (cmd === 'bold') active = Boolean(anchorEl.closest('strong, b'));
            else if (cmd === 'italic') active = Boolean(anchorEl.closest('em, i'));
            else if (cmd === 'quote') active = Boolean(anchorEl.closest('blockquote'));
            else if (cmd === 'code') active = Boolean(anchorEl.closest('code, pre'));
            else if (cmd === 'ul') active = Boolean(anchorEl.closest('ul'));
          }
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        if (bubbleMenu && preview) {
          if (sel && !sel.isCollapsed && sel.rangeCount > 0 && preview.contains(sel.anchorNode) && (sel.toString() || '').trim().length > 0) {
            const rect = sel.getRangeAt(0).getBoundingClientRect();
            const stageRect = (preview.closest('.tp-writer-canvas-stage') || preview).getBoundingClientRect();
            if (rect.width > 0) {
              bubbleMenu.style.top = Math.max(4, rect.top - stageRect.top - 44) + 'px';
              bubbleMenu.style.left = Math.max(8, Math.min(stageRect.width - 210, rect.left - stageRect.left + rect.width / 2 - 95)) + 'px';
            }
            bubbleMenu.hidden = false; bubbleMenu.removeAttribute('hidden'); bubbleMenu.classList.add('is-open');
          } else {
            bubbleMenu.hidden = true; bubbleMenu.setAttribute('hidden', ''); bubbleMenu.classList.remove('is-open');
          }
        }
      };
      document.addEventListener('selectionchange', syncToolbarActiveState);
      const runPreviewFetch = async (markdownText) => {
        previewController?.abort();
        const sequence = ++previewSequence;
        previewController = new AbortController();
        try {
          const response = await fetch('/write/preview', { method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ contentMarkdown: markdownText }), signal: previewController.signal });
          if (!response.ok) throw new Error('Preview failed');
          const data = await response.json();
          if (sequence === previewSequence && preview) {
            const tiptap = getActiveTiptap();
            if (tiptap) tiptap.commands.setContent(data.html);
            else preview.innerHTML = data.html;
            if (previewStatus) previewStatus.textContent = '';
          }
        } catch (error) {
          if (error.name !== 'AbortError' && sequence === previewSequence && previewStatus) previewStatus.textContent = ${cfgJs(config, "TP_CFG.i18nStrings?.previewUnavailable || ''", config.i18nStrings.previewUnavailable)};
        }
      };
      const applyBlockTransform = (targetBlock, cmd, restText) => {
        if (!preview) return;
        const text = restText !== undefined ? restText : (targetBlock ? targetBlock.textContent || '' : '');
        let replacement;
        if (cmd === 'h2') { replacement = document.createElement('h2'); replacement.className = 'essay-h2'; replacement.textContent = text; }
        else if (cmd === 'h3') { replacement = document.createElement('h3'); replacement.className = 'essay-h3'; replacement.textContent = text; }
        else if (cmd === 'quote') { replacement = document.createElement('blockquote'); replacement.className = 'essay-quote'; replacement.textContent = text; }
        else if (cmd === 'code') { replacement = document.createElement('pre'); const code = document.createElement('code'); code.textContent = text; replacement.appendChild(code); }
        else if (cmd === 'ul') { replacement = document.createElement('ul'); const li = document.createElement('li'); li.textContent = text; replacement.appendChild(li); }
        else if (cmd === 'hr') { replacement = document.createElement('hr'); }
        else if (cmd === 'bold') {
          const strong = document.createElement('strong'); strong.textContent = text || 'Bold';
          if (targetBlock && targetBlock !== preview) { targetBlock.textContent = ''; targetBlock.appendChild(strong); }
          else { const p = document.createElement('p'); p.className = 'essay-p'; p.appendChild(strong); preview.appendChild(p); }
          blogEditor.value = serializeLiveCanvasToMarkdown(preview); return;
        }
        else if (cmd === 'italic') {
          const em = document.createElement('em'); em.textContent = text || 'Italic';
          if (targetBlock && targetBlock !== preview) { targetBlock.textContent = ''; targetBlock.appendChild(em); }
          else { const p = document.createElement('p'); p.className = 'essay-p'; p.appendChild(em); preview.appendChild(p); }
          blogEditor.value = serializeLiveCanvasToMarkdown(preview); return;
        }
        if (replacement) {
          if (targetBlock && targetBlock.parentNode === preview) preview.replaceChild(replacement, targetBlock);
          else preview.appendChild(replacement);
          blogEditor.value = serializeLiveCanvasToMarkdown(preview);
        }
      };
      const syncSlashMenuDisplay = (foundSlash) => {
        slashTargetBlock = foundSlash;
        if (!slashMenu) return;
        if (foundSlash && preview) {
          const slashRect = foundSlash.getBoundingClientRect ? foundSlash.getBoundingClientRect() : { height: 0, bottom: 0, left: 0 };
          const stageEl = preview.closest('.tp-writer-canvas-stage') || preview;
          const stageRect = stageEl.getBoundingClientRect ? stageEl.getBoundingClientRect() : { top: 0, left: 0 };
          if (slashRect.height > 0) {
            slashMenu.style.top = Math.max(8, slashRect.bottom - stageRect.top + 6) + 'px';
            slashMenu.style.left = Math.max(0, slashRect.left - stageRect.left) + 'px';
          }
          slashMenu.hidden = false; slashMenu.removeAttribute('hidden'); slashMenu.classList.add('is-open');
        } else {
          slashMenu.hidden = true; slashMenu.setAttribute('hidden', ''); slashMenu.classList.remove('is-open');
        }
      };
      preview?.addEventListener('input', () => {
        const tiptap = getActiveTiptap();
        let foundSlash = null;
        if (tiptap) {
          const pm = preview.querySelector('.ProseMirror') || preview;
          Array.from(pm.children).forEach((child) => {
            if ((child.textContent || '').trim() === '/') foundSlash = child;
          });
          syncSlashMenuDisplay(foundSlash);
          updateWriterMetrics();
          syncToolbarActiveState();
          scheduleDraftSave();
          return;
        }
        Array.from(preview.children).forEach((child) => {
          if (child.hasAttribute('data-embedded-work-card') || child.classList.contains('essay-work-card')) return;
          const raw = child.textContent || '';
          if (raw.trim() === '/') { foundSlash = child; return; }
          if (/^###\\s+(.*)$/.test(raw)) applyBlockTransform(child, 'h3', RegExp.$1);
          else if (/^##\\s+(.*)$/.test(raw)) applyBlockTransform(child, 'h2', RegExp.$1);
          else if (/^>\\s+(.*)$/.test(raw)) applyBlockTransform(child, 'quote', RegExp.$1);
          else if (/^-\\s+(.*)$/.test(raw)) applyBlockTransform(child, 'ul', RegExp.$1);
          else if (raw.trim() === '---') applyBlockTransform(child, 'hr', '');
        });
        syncSlashMenuDisplay(foundSlash);
        blogEditor.value = serializeLiveCanvasToMarkdown(preview);
        updateWriterMetrics();
        syncToolbarActiveState();
        scheduleDraftSave();
      });
      document.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') {
          syncSlashMenuDisplay(null);
          if (bubbleMenu) { bubbleMenu.hidden = true; bubbleMenu.setAttribute('hidden', ''); bubbleMenu.classList.remove('is-open'); }
        }
      });
      document.addEventListener('click', (ev) => {
        if (slashMenu && !slashMenu.hidden && !ev.target.closest('#blog-slash-menu')) {
          syncSlashMenuDisplay(null);
        }
      });
      document.querySelectorAll('[data-spoiler-insert="writer"]').forEach((btn) => {
        btn.addEventListener('click', (ev) => {
          ev.preventDefault();
          const placeholder = (typeof TP_CFG !== 'undefined' && TP_CFG.i18nStrings?.stickers?.spoilerPlaceholder) || '剧透';
          const isSourceMode = Boolean(writerShell?.classList.contains('is-source-mode'));
          const tiptap = !isSourceMode ? getActiveTiptap() : null;
          if (tiptap && typeof window.__TOUCHED_TIPTAP_INSERT_SPOILER__ === 'function') {
            window.__TOUCHED_TIPTAP_INSERT_SPOILER__(placeholder);
            updateWriterMetrics(); syncToolbarActiveState(); scheduleDraftSave();
            return;
          }
          const start = blogEditor.selectionStart ?? blogEditor.value.length;
          const end = blogEditor.selectionEnd ?? blogEditor.value.length;
          const selected = blogEditor.value.slice(start, end);
          blogEditor.setRangeText('||' + (selected || placeholder) + '||', start, end, 'end');
          blogEditor.focus();
          blogEditor.dispatchEvent(new Event('input', { bubbles: true }));
        });
      });
      window.__tpWriterInsertSticker = (payload) => {
        if (!payload || !payload.insertText) return;
        const isSourceMode = Boolean(writerShell?.classList.contains('is-source-mode'));
        const tiptap = !isSourceMode ? getActiveTiptap() : null;
        if (tiptap) {
          if (payload.kind === 'image' && payload.src && typeof window.__TOUCHED_TIPTAP_INSERT_STICKER__ === 'function') {
            window.__TOUCHED_TIPTAP_INSERT_STICKER__({ src: payload.src, label: payload.label || 'sticker' });
          } else {
            tiptap.chain().focus().insertContent(payload.insertText).run();
          }
          updateWriterMetrics(); syncToolbarActiveState(); scheduleDraftSave();
          return;
        }
        const saved = payload.savedRange && payload.savedRange.ta === blogEditor ? payload.savedRange : null;
        const start = saved ? saved.start : (blogEditor.selectionStart ?? blogEditor.value.length);
        const end = saved ? saved.end : (blogEditor.selectionEnd ?? blogEditor.value.length);
        blogEditor.setRangeText(payload.insertText, start, end, 'end');
        blogEditor.focus();
        blogEditor.dispatchEvent(new Event('input', { bubbles: true }));
      };
      document.querySelectorAll('[data-live-cmd]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cmd = btn.getAttribute('data-live-cmd');
          const tiptap = getActiveTiptap();
          if (tiptap) {
            const chain = tiptap.chain().focus();
            if (cmd === 'h2') chain.toggleHeading({ level: 2 }).run();
            else if (cmd === 'h3') chain.toggleHeading({ level: 3 }).run();
            else if (cmd === 'bold') chain.toggleBold().run();
            else if (cmd === 'italic') chain.toggleItalic().run();
            else if (cmd === 'quote') chain.toggleBlockquote().run();
            else if (cmd === 'code') chain.toggleCodeBlock().run();
            else if (cmd === 'ul' || cmd === 'list') chain.toggleBulletList().run();
            else if (cmd === 'hr') chain.setHorizontalRule().run();
            updateWriterMetrics(); syncToolbarActiveState(); scheduleDraftSave();
            return;
          }
          const sel = window.getSelection ? window.getSelection() : null;
          let block = sel && sel.anchorNode ? (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement) : null;
          while (block && block.parentElement && block.parentElement !== preview) block = block.parentElement;
          if (!block || block.parentElement !== preview) block = preview?.lastElementChild;
          if (block && (block.hasAttribute('data-embedded-work-card') || block.classList.contains('essay-work-card'))) block = null;
          applyBlockTransform(block, cmd);
          updateWriterMetrics(); syncToolbarActiveState(); scheduleDraftSave();
        });
      });
      slashMenu?.addEventListener('click', (ev) => {
        const item = ev.target.closest('[data-slash-cmd]');
        if (!item) return;
        const cmd = item.getAttribute('data-slash-cmd');
        const target = slashTargetBlock;
        syncSlashMenuDisplay(null);
        const tiptap = getActiveTiptap();
        if (tiptap) {
          const { state } = tiptap;
          const { $from } = state.selection;
          if ($from.parent.isTextblock && $from.parent.textContent.trim() === '/') {
            tiptap.commands.deleteRange({ from: $from.before($from.depth) + 1, to: $from.after($from.depth) - 1 });
          }
          if (cmd === 'work-card') {
            if (workPickerDialog && ev.isTrusted) openWorkPickerModal('insert');
            else document.querySelector('[data-insert-work-card]')?.click();
            return;
          }
          const chain = tiptap.chain().focus();
          if (cmd === 'h2') chain.toggleHeading({ level: 2 }).run();
          else if (cmd === 'h3') chain.toggleHeading({ level: 3 }).run();
          else if (cmd === 'quote') chain.toggleBlockquote().run();
          else if (cmd === 'ul') chain.toggleBulletList().run();
          else if (cmd === 'code') chain.toggleCodeBlock().run();
          else if (cmd === 'hr') chain.setHorizontalRule().run();
          updateWriterMetrics(); syncToolbarActiveState(); scheduleDraftSave();
          return;
        }
        if (target && (target.textContent || '').trim() === '/') target.textContent = '';
        if (cmd === 'work-card') {
          if (target && !target.textContent) target.remove();
          if (workPickerDialog && ev.isTrusted) openWorkPickerModal('insert');
          else document.querySelector('[data-insert-work-card]')?.click();
          return;
        }
        applyBlockTransform(target, cmd, '');
        updateWriterMetrics(); syncToolbarActiveState(); scheduleDraftSave();
      });
      document.querySelectorAll('[data-writer-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.getAttribute('data-writer-mode') || 'live';
          document.querySelectorAll('[data-writer-mode]').forEach((b) => {
            const active = b === btn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
          });
          if (mode === 'source') {
            if (preview && !getActiveTiptap()) blogEditor.value = serializeLiveCanvasToMarkdown(preview);
            writerShell?.classList.add('is-source-mode');
            writerShell?.classList.remove('is-live-mode');
          } else {
            writerShell?.classList.remove('is-source-mode');
            writerShell?.classList.add('is-live-mode');
            runPreviewFetch(blogEditor.value);
          }
        });
      });
      const workPickerDialog = document.getElementById('blog-work-picker-dialog');
      const pickerSearchInput = workPickerDialog?.querySelector('[data-work-picker-search]');
      let activePickerCat = 'all';
      const filterWorkPickerItems = () => {
        if (!workPickerDialog) return;
        const q = (pickerSearchInput?.value || '').trim().toLowerCase();
        workPickerDialog.querySelectorAll('.tp-work-picker-item').forEach((item) => {
          const cat = item.getAttribute('data-work-category') || '';
          const text = item.getAttribute('data-work-search') || '';
          const matchCat = activePickerCat === 'all' || cat === activePickerCat;
          const matchQ = !q || text.includes(q);
          item.style.display = matchCat && matchQ ? '' : 'none';
        });
      };
      const openWorkPickerModal = () => {
        if (!workPickerDialog) return;
        const currentId = document.getElementById('blog-card-picker')?.value || workSelector?.value || '';
        workPickerDialog.querySelectorAll('.tp-work-picker-item').forEach((item) => {
          item.classList.toggle('is-selected', item.getAttribute('data-pick-work-id') === currentId);
        });
        if (pickerSearchInput) pickerSearchInput.value = '';
        activePickerCat = 'all';
        workPickerDialog.querySelectorAll('[data-work-picker-cat]').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-work-picker-cat') === 'all'));
        filterWorkPickerItems();
        if (!workPickerDialog.hasAttribute('open')) {
          if (typeof workPickerDialog.showModal === 'function') {
            try { workPickerDialog.showModal(); } catch (error) { console.warn('[touched.page] Work picker showModal fallback:', error); workPickerDialog.setAttribute('open', ''); }
          } else {
            workPickerDialog.setAttribute('open', '');
          }
        }
        pickerSearchInput?.focus();
      };
      const closeWorkPickerModal = () => {
        if (!workPickerDialog) return;
        if (typeof workPickerDialog.close === 'function') {
          try { workPickerDialog.close(); } catch (error) { console.warn('[touched.page] Work picker close fallback:', error); workPickerDialog.removeAttribute('open'); }
        } else {
          workPickerDialog.removeAttribute('open');
        }
      };
      const insertCardByWorkId = async (targetWorkId) => {
        const cardPicker = document.getElementById('blog-card-picker') || workSelector;
        if (cardPicker && targetWorkId) cardPicker.value = targetWorkId;
        if (workSelector && targetWorkId && !workSelector.value) workSelector.value = targetWorkId;
        const opt = (targetWorkId && cardPicker?.querySelector('option[value="' + targetWorkId + '"]')) || cardPicker?.selectedOptions?.[0];
        const snippet = opt?.getAttribute('data-work-card');
        if (!snippet) return;
        if (!writerShell?.classList.contains('is-source-mode') && typeof window.__TOUCHED_TIPTAP_INSERT_CARD__ === 'function') {
          try {
            await window.__TOUCHED_TIPTAP_INSERT_CARD__(snippet);
            updateWriterMetrics(); scheduleDraftSave();
            return;
          } catch (error) {
            console.warn('[touched.page] Request failed:', error);
          }
        }
        if (preview && !writerShell?.classList.contains('is-source-mode') && !getActiveTiptap()) {
          const cardWrap = document.createElement('div');
          cardWrap.className = 'essay-work-card';
          cardWrap.setAttribute('data-embedded-work-card', '');
          cardWrap.setAttribute('data-work-card-raw', snippet);
          cardWrap.setAttribute('contenteditable', 'false');
          cardWrap.textContent = opt?.textContent || '';
          preview.appendChild(cardWrap);
        }
        blogEditor.setRangeText('\\n\\n' + snippet + '\\n\\n', blogEditor.selectionStart, blogEditor.selectionEnd, 'end');
        blogEditor.focus(); blogEditor.dispatchEvent(new Event('input', { bubbles: true }));
      };
      pickerSearchInput?.addEventListener('input', filterWorkPickerItems);
      workPickerDialog?.addEventListener('click', (ev) => {
        if (ev.target === workPickerDialog || ev.target.closest('[data-close-work-picker]')) {
          closeWorkPickerModal();
          return;
        }
        const catBtn = ev.target.closest('[data-work-picker-cat]');
        if (catBtn) {
          activePickerCat = catBtn.getAttribute('data-work-picker-cat') || 'all';
          workPickerDialog.querySelectorAll('[data-work-picker-cat]').forEach((b) => b.classList.toggle('is-active', b === catBtn));
          filterWorkPickerItems();
          return;
        }
        const pickBtn = ev.target.closest('[data-pick-work-id]');
        if (pickBtn) {
          const pickedId = pickBtn.getAttribute('data-pick-work-id') || '';
          closeWorkPickerModal();
          if (pickedId) insertCardByWorkId(pickedId);
        }
      });
      document.querySelector('[data-insert-work-card]')?.addEventListener('click', async (ev) => {
        if (ev && ev.isTrusted && workPickerDialog) {
          openWorkPickerModal();
          return;
        }
        const cardPicker = document.getElementById('blog-card-picker') || workSelector;
        await insertCardByWorkId(cardPicker?.value || '');
      });
      workSelector?.addEventListener('change', () => {
        const cardPicker = document.getElementById('blog-card-picker');
        if (cardPicker && workSelector.value) cardPicker.value = workSelector.value;
        scheduleDraftSave();
      });
      document.querySelector('[data-restore-draft]')?.addEventListener('click', () => {
        try {
          const rawSaved = localStorage.getItem(getDraftKey());
          if (!rawSaved) return;
          const parsed = JSON.parse(rawSaved);
          if (parsed.title !== undefined && titleEditor) {
            titleEditor.value = parsed.title;
            if (previewTitle) previewTitle.textContent = parsed.title || ${cfgJs(config, "TP_CFG.i18nStrings?.untitledPost || ''", config.i18nStrings.untitledPost)};
          }
          if (parsed.contentMarkdown !== undefined) {
            blogEditor.value = parsed.contentMarkdown;
            updateWriterMetrics();
            runPreviewFetch(blogEditor.value);
          }
          if (draftRestoreBar) { draftRestoreBar.hidden = true; draftRestoreBar.setAttribute('hidden', ''); }
          if (previewStatus) previewStatus.textContent = '已恢复本地草稿';
        } catch (error) { console.warn('[touched.page] Draft restore failed:', error); }
      });
      document.querySelector('[data-discard-draft]')?.addEventListener('click', () => {
        try { localStorage.removeItem(getDraftKey()); } catch (error) { console.warn('[touched.page] Draft discard skipped:', error); }
        if (draftRestoreBar) { draftRestoreBar.hidden = true; draftRestoreBar.setAttribute('hidden', ''); }
      });
      publishForm?.addEventListener('submit', () => {
        if (preview && !writerShell?.classList.contains('is-source-mode') && !getActiveTiptap()) {
          blogEditor.value = serializeLiveCanvasToMarkdown(preview.querySelector('.ProseMirror') || preview);
        }
        try { localStorage.removeItem(getDraftKey()); } catch (error) { console.warn('[touched.page] Draft cleanup skipped:', error); }
      });
      titleEditor?.addEventListener('input', () => {
        previewTitle.textContent = titleEditor.value || ${cfgJs(config, "TP_CFG.i18nStrings?.untitledPost || ''", config.i18nStrings.untitledPost)};
        scheduleDraftSave();
      });
      blogEditor.addEventListener('input', () => {
        updateWriterMetrics();
        scheduleDraftSave();
        clearTimeout(previewTimer); previewController?.abort();
        previewTimer = setTimeout(() => runPreviewFetch(blogEditor.value), 180);
      });
    }
`;
}
