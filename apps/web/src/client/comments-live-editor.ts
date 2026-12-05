/**
 * Lazy-loaded Tiptap dual-mode (`富文本` / `Markdown`) controller for article comment composers.
 * Zero `/tiptap-editor.js` network load until first user intent (focus/click/reply/toolbar/mode-switch).
 * Exposes `window.__tpMountCommentComposers` and `window.__tpTeardownCommentComposers` for Soft-Nav.
 */
export function renderCommentsLiveEditorScript(): string {
  return `    const TP_COMMENT_MODE_KEY = 'tp-comment-mode';
    const tpCommentEditorEntries = new Set();
    let tpCommentTiptapMod = null;
    let tpCommentTiptapPromise = null;

    const setElHidden = (el, hide) => {
      if (!el) return;
      el.hidden = Boolean(hide);
      if (hide) el.setAttribute('hidden', ''); else el.removeAttribute('hidden');
    };
    const readPreferredCommentMode = () => {
      try { if (typeof localStorage !== 'undefined' && localStorage.getItem(TP_COMMENT_MODE_KEY) === 'markdown') return 'markdown'; }
      catch (error) { console.warn('[touched.page] Comment mode storage read skipped:', error); }
      return 'live';
    };
    const writePreferredCommentMode = (mode) => {
      try { if (typeof localStorage !== 'undefined') localStorage.setItem(TP_COMMENT_MODE_KEY, mode === 'markdown' ? 'markdown' : 'live'); }
      catch (error) { console.warn('[touched.page] Comment mode storage write skipped:', error); }
    };
    const findCommentEditorEntry = (form) => (form && form.__tpCommentEditorEntry) || null;
    const getCommentEditorEntry = (form) => {
      if (!form) return null;
      let entry = form.__tpCommentEditorEntry;
      if (!entry) {
        entry = { form, handle: null, mountSeq: 0, mountingPromise: null, sourceRaw: null, sourceCanonical: null, liveDirty: false };
        form.__tpCommentEditorEntry = entry;
        tpCommentEditorEntries.add(entry);
      }
      return entry;
    };
    const snapshotRawSource = (entry, rawMd) => {
      if (!entry?.handle || entry.handle.editor.isDestroyed) return;
      entry.sourceRaw = String(rawMd ?? '');
      entry.sourceCanonical = entry.handle.getMarkdown();
      entry.liveDirty = false;
    };
    const clearRawSource = (entry) => {
      if (!entry) return;
      entry.sourceRaw = null; entry.sourceCanonical = null; entry.liveDirty = false;
    };
    const resolveCommentEditorMarkdown = (entry) => {
      if (!entry?.handle || entry.handle.editor.isDestroyed) return '';
      const current = entry.handle.getMarkdown();
      return (!entry.liveDirty && entry.sourceRaw !== null && current === entry.sourceCanonical) ? entry.sourceRaw : current;
    };
    const getLiveHandle = (form, requireLiveClass = true) => {
      const entry = findCommentEditorEntry(form);
      if (!entry?.handle || entry.handle.editor.isDestroyed) return null;
      return (!requireLiveClass || form.classList.contains('is-live-editor')) ? entry.handle : null;
    };
    const hasLiveCommentStage = (form) => Boolean(form?.querySelector('[data-comment-live-stage]'));
    const getEffectiveCommentMode = (form) => {
      if (!hasLiveCommentStage(form)) return 'markdown';
      const attr = form.getAttribute('data-comment-mode-state');
      return (attr === 'markdown' || attr === 'live') ? attr : readPreferredCommentMode();
    };

    const updateCommentComposerCount = (form, rawText) => {
      if (!form) return 0;
      const len = Array.from(String(rawText || '')).length;
      const count = form.querySelector('[data-comment-char-count]');
      if (count) count.textContent = len + ' / 2000';
      const box = form.querySelector('.tp-comment-composer-box');
      if (box) {
        box.classList.toggle('has-content', len > 0);
        box.classList.toggle('is-near-limit', len >= 1800 && len <= 2000);
        box.classList.toggle('is-over-limit', len > 2000);
      }
      return len;
    };
    const syncCommentModeButtons = (form, mode) => {
      if (!form) return;
      const resolved = mode === 'markdown' ? 'markdown' : 'live';
      form.setAttribute('data-comment-mode-state', resolved);
      form.querySelectorAll('[data-comment-mode]').forEach((btn) => {
        const active = btn.getAttribute('data-comment-mode') === resolved;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    };
    const syncCommentToolbarActive = (form) => {
      if (!form) return;
      const handle = getLiveHandle(form, true);
      const states = handle && typeof handle.getActiveStates === 'function' ? handle.getActiveStates() : {};
      form.querySelectorAll('[data-comment-md]').forEach((btn) => {
        const active = Boolean(handle && states[btn.getAttribute('data-comment-md') || '']);
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    };
    const focusCommentComposer = (form) => {
      if (!form) return;
      const handle = getLiveHandle(form, true);
      if (handle) { handle.focus(); return; }
      getCommentInputEl(form)?.focus?.();
    };

    const closeCommentLinkBar = (form, refocusEditor) => {
      if (!form) return;
      setElHidden(form.querySelector('[data-comment-link-bar]'), true);
      form.querySelector('[data-comment-link-input]')?.classList.remove('is-invalid');
      form.querySelector('[data-comment-md="link"]')?.classList.remove('is-open');
      if (refocusEditor) focusCommentComposer(form);
    };
    const openCommentLinkBar = (form) => {
      const handle = getLiveHandle(form, true);
      const bar = form?.querySelector('[data-comment-link-bar]'), input = form?.querySelector('[data-comment-link-input]');
      if (!handle || !bar || !input) return;
      const linkState = typeof handle.getLinkState === 'function' ? handle.getLinkState() : { isActive: false, href: '' };
      input.value = linkState.href || '';
      input.classList.remove('is-invalid');
      setElHidden(form.querySelector('[data-comment-link-remove]'), !linkState.isActive);
      setElHidden(bar, false);
      form.querySelector('[data-comment-md="link"]')?.classList.add('is-open');
      input.focus();
      input.select?.();
    };
    const applyCommentLinkBar = (form) => {
      const handle = getLiveHandle(form, true), input = form?.querySelector('[data-comment-link-input]');
      if (!handle || !input) return;
      const raw = String(input.value || '').trim();
      if (!raw) {
        if (handle.getLinkState().isActive) handle.runCommand('unsetLink');
        closeCommentLinkBar(form, true); syncCommentToolbarActive(form); return;
      }
      if (!handle.runCommand('link', { href: raw })) { input.classList.add('is-invalid'); input.focus(); return; }
      closeCommentLinkBar(form, true); syncCommentToolbarActive(form);
    };

    const applyMarkdownTextareaCmd = (form, cmd) => {
      const input = getCommentTextareaEl(form);
      if (!input) return;
      const start = input.selectionStart ?? input.value.length, end = input.selectionEnd ?? input.value.length;
      const selected = input.value.slice(start, end);
      const syntax = { bold: ['**', '**'], italic: ['*', '*'], heading: ['### ', ''], quote: ['> ', ''], code: [String.fromCharCode(96), String.fromCharCode(96)], link: ['[', '](https://)'], list: ['- ', ''], strike: ['~~', '~~'], spoiler: ['||', '||'] }[cmd];
      if (!syntax) return;
      const fallback = cmd === 'link' ? 'text' : (cmd === 'spoiler' ? ((typeof TP_CFG !== 'undefined' && TP_CFG.i18nStrings?.stickers?.spoilerPlaceholder) || '剧透') : '');
      input.setRangeText(syntax[0] + (selected || fallback) + syntax[1], start, end, 'end');
      input.focus();
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const insertMarkdownTextareaText = (form, text, savedRange) => {
      const ta = (savedRange?.ta?.isConnected) ? savedRange.ta : getCommentTextareaEl(form);
      if (!ta || !text) return;
      const start = savedRange && savedRange.ta === ta ? savedRange.start : (ta.selectionStart ?? ta.value.length);
      const end = savedRange && savedRange.ta === ta ? savedRange.end : (ta.selectionEnd ?? ta.value.length);
      ta.setRangeText(text, start, end, 'end');
      ta.focus();
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    };

    const loadCommentTiptapModule = () => {
      if (tpCommentTiptapMod) return Promise.resolve(tpCommentTiptapMod);
      if (typeof window !== 'undefined' && window.__TOUCHED_COMMENT_TIPTAP__?.createCommentEditor) {
        tpCommentTiptapMod = window.__TOUCHED_COMMENT_TIPTAP__;
        return Promise.resolve(tpCommentTiptapMod);
      }
      if (tpCommentTiptapPromise) return tpCommentTiptapPromise;
      const loader = typeof window !== 'undefined' && typeof window.__tpLoadTiptapModule === 'function'
        ? () => window.__tpLoadTiptapModule() : () => import('/tiptap-editor.js');
      tpCommentTiptapPromise = Promise.resolve().then(loader).then((mod) => {
        const api = mod?.createTouchedCommentEditor
          ? { createCommentEditor: mod.createTouchedCommentEditor, serializeCommentTiptapToMarkdown: mod.serializeCommentTiptapToMarkdown }
          : (mod?.createCommentEditor ? mod : (typeof window !== 'undefined' ? window.__TOUCHED_COMMENT_TIPTAP__ : null));
        if (!api || typeof api.createCommentEditor !== 'function') throw new Error('Comment Tiptap API unavailable');
        tpCommentTiptapMod = api;
        return api;
      }).catch((error) => {
        console.warn('[touched.page] Failed to lazy-load comment Tiptap editor:', error);
        tpCommentTiptapPromise = null;
        return null;
      });
      return tpCommentTiptapPromise;
    };
    const submitCommentFormFromLive = (form) => {
      if (!form) return;
      if (typeof form.requestSubmit === 'function') form.requestSubmit();
      else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    };

    const ensureCommentTiptapMounted = (form, opts) => {
      const options = opts || {};
      if (!form || !hasLiveCommentStage(form)) return Promise.resolve(null);
      const stage = form.querySelector('[data-comment-live-stage]'), ta = getCommentTextareaEl(form);
      if (!stage || !ta) return Promise.resolve(null);
      const entry = getCommentEditorEntry(form);

      if (entry.handle && !entry.handle.editor.isDestroyed) {
        if (!form.classList.contains('is-live-editor')) {
          const rawInitial = ta.value || '';
          entry.handle.setHtmlContent(typeof renderClientCommentMd === 'function' ? renderClientCommentMd(rawInitial) : '', false);
          snapshotRawSource(entry, rawInitial);
          entry.handle.setPlaceholder(ta.placeholder || ta.getAttribute('data-default-placeholder') || '');
          setElHidden(ta, true); setElHidden(stage, false);
          form.classList.add('is-live-editor');
          updateCommentComposerCount(form, rawInitial);
        }
        syncCommentModeButtons(form, 'live'); syncCommentToolbarActive(form);
        if (options.focus) entry.handle.focus();
        if (typeof options.afterMount === 'function') options.afterMount(entry.handle);
        return Promise.resolve(entry.handle);
      }
      if (entry.mountingPromise) {
        return entry.mountingPromise.then((h) => {
          if (h) { if (options.focus) h.focus(); if (typeof options.afterMount === 'function') options.afterMount(h); }
          return h;
        });
      }

      const seq = ++entry.mountSeq;
      const p = loadCommentTiptapModule().then((api) => {
        if (entry.mountingPromise === p) entry.mountingPromise = null;
        if (!form.isConnected || entry.mountSeq !== seq || form.getAttribute('data-comment-mode-state') === 'markdown') return null;
        if (!api) {
          setElHidden(ta, false); setElHidden(stage, true); form.classList.remove('is-live-editor');
          syncCommentModeButtons(form, 'markdown'); syncCommentToolbarActive(form);
          return null;
        }
        const wasFocused = document.activeElement === ta, rawInitial = ta.value || '';
        stage.innerHTML = '';
        const handle = api.createCommentEditor({
          element: stage,
          content: typeof renderClientCommentMd === 'function' ? renderClientCommentMd(rawInitial) : '',
          placeholder: ta.placeholder || ta.getAttribute('data-default-placeholder') || stage.getAttribute('data-placeholder') || '',
          onUpdate(md) {
            if (!entry.liveDirty && entry.sourceRaw !== null && md === entry.sourceCanonical) {
              ta.value = entry.sourceRaw; updateCommentComposerCount(form, entry.sourceRaw);
            } else {
              entry.liveDirty = true; entry.sourceRaw = null; entry.sourceCanonical = null;
              ta.value = md; updateCommentComposerCount(form, md);
            }
            syncCommentToolbarActive(form);
          },
          onSelectionUpdate() { syncCommentToolbarActive(form); },
          onSubmit() { submitCommentFormFromLive(form); },
          onEscape() {
            const lb = form.querySelector('[data-comment-link-bar]');
            if (lb && !lb.hidden) { closeCommentLinkBar(form, true); return true; }
            if (form.classList.contains('is-inline-mounted') && typeof resetCommentReplyTarget === 'function') { resetCommentReplyTarget(form); return true; }
            return false;
          },
        });
        entry.handle = handle;
        snapshotRawSource(entry, rawInitial);
        setElHidden(ta, true); setElHidden(stage, false);
        form.classList.add('is-live-editor');
        syncCommentModeButtons(form, 'live');
        updateCommentComposerCount(form, rawInitial);
        syncCommentToolbarActive(form);
        if (options.focus || wasFocused) handle.focus('end');
        if (typeof options.afterMount === 'function') options.afterMount(handle);
        return handle;
      });
      entry.mountingPromise = p;
      return p;
    };

    const setCommentComposerMode = (form, nextMode, opts) => {
      if (!form || !hasLiveCommentStage(form)) return Promise.resolve(null);
      const options = opts || {}, resolved = nextMode === 'markdown' ? 'markdown' : 'live';
      if (options.persist !== false) writePreferredCommentMode(resolved);
      closeCommentLinkBar(form, false);
      const ta = getCommentTextareaEl(form), stage = form.querySelector('[data-comment-live-stage]');
      const entry = getCommentEditorEntry(form);
      if (resolved === 'markdown') {
        entry.mountSeq += 1;
        if (entry.handle && !entry.handle.editor.isDestroyed && ta) ta.value = resolveCommentEditorMarkdown(entry);
        clearRawSource(entry);
        setElHidden(stage, true); setElHidden(ta, false);
        form.classList.remove('is-live-editor');
        syncCommentModeButtons(form, 'markdown'); syncCommentToolbarActive(form);
        if (ta) {
          updateCommentComposerCount(form, ta.value);
          if (typeof autoGrowReplyTextarea === 'function') autoGrowReplyTextarea(ta);
          if (options.focus) ta.focus();
        }
        return Promise.resolve(null);
      }
      syncCommentModeButtons(form, 'live');
      return ensureCommentTiptapMounted(form, { focus: options.focus !== false });
    };

    const syncCommentFormToTextarea = (form) => {
      const entry = findCommentEditorEntry(form), ta = getCommentTextareaEl(form);
      if (entry?.handle && form.classList.contains('is-live-editor') && !entry.handle.editor.isDestroyed && ta) {
        ta.value = resolveCommentEditorMarkdown(entry);
      }
    };
    const clearCommentComposerContent = (form) => {
      if (!form) return;
      closeCommentLinkBar(form, false);
      const ta = getCommentInputEl(form);
      if (ta) { ta.value = ''; if (ta.matches?.('.tp-article-reply-textarea')) ta.style.height = ''; }
      clearRawSource(findCommentEditorEntry(form));
      getLiveHandle(form, false)?.clear(false);
      updateCommentComposerCount(form, ''); syncCommentToolbarActive(form);
    };
    const restoreCommentComposerContent = (form, val) => {
      if (!form) return;
      const ta = getCommentInputEl(form);
      if (ta && !ta.value) {
        ta.value = val; updateCommentComposerCount(form, val);
        if (typeof autoGrowReplyTextarea === 'function') autoGrowReplyTextarea(ta);
      }
      const entry = findCommentEditorEntry(form), handle = getLiveHandle(form, true);
      if (handle && !handle.getMarkdown()) {
        handle.setHtmlContent(typeof renderClientCommentMd === 'function' ? renderClientCommentMd(val || '') : '', false);
        snapshotRawSource(entry, val || '');
        updateCommentComposerCount(form, val);
      }
    };
    const syncCommentComposerPlaceholder = (form, text) => {
      if (!form) return;
      const ta = getCommentInputEl(form), stage = form.querySelector('[data-comment-live-stage]');
      if (ta) ta.placeholder = text;
      if (stage) stage.setAttribute('data-placeholder', text);
      getLiveHandle(form, false)?.setPlaceholder(text);
    };

    const runCommentMdCommand = (form, cmd) => {
      if (!form || !cmd) return;
      if (!hasLiveCommentStage(form) || getEffectiveCommentMode(form) === 'markdown') { applyMarkdownTextareaCmd(form, cmd); return; }
      const spoilerPlaceholder = (typeof TP_CFG !== 'undefined' && TP_CFG.i18nStrings?.stickers?.spoilerPlaceholder) || '剧透';
      const execute = (handle) => {
        if (cmd === 'link') {
          const bar = form.querySelector('[data-comment-link-bar]');
          if (bar && !bar.hidden) closeCommentLinkBar(form, true); else openCommentLinkBar(form);
          return;
        }
        handle.runCommand(cmd, { placeholder: spoilerPlaceholder });
        syncCommentToolbarActive(form);
      };
      const liveHandle = getLiveHandle(form, true);
      if (liveHandle) { execute(liveHandle); return; }
      void ensureCommentTiptapMounted(form, { focus: cmd !== 'link' }).then((h) => {
        if (h) execute(h); else applyMarkdownTextareaCmd(form, cmd);
      });
    };

    const handleCommentComposerClick = (e) => {
      const mdBtn = e.target.closest('[data-comment-md]');
      if (mdBtn) { e.preventDefault(); const f = mdBtn.closest('[data-inline-reply-form]'); if (f) runCommentMdCommand(f, mdBtn.getAttribute('data-comment-md') || ''); return true; }
      const modeBtn = e.target.closest('[data-comment-mode]');
      if (modeBtn) { e.preventDefault(); const f = modeBtn.closest('[data-inline-reply-form]'); if (f) void setCommentComposerMode(f, modeBtn.getAttribute('data-comment-mode') === 'markdown' ? 'markdown' : 'live', { focus: true, persist: true }); return true; }
      const linkBtn = e.target.closest('[data-comment-link-apply], [data-comment-link-remove], [data-comment-link-cancel]');
      if (linkBtn) {
        e.preventDefault();
        const form = linkBtn.closest('[data-inline-reply-form]');
        if (form) {
          if (linkBtn.hasAttribute('data-comment-link-apply')) applyCommentLinkBar(form);
          else if (linkBtn.hasAttribute('data-comment-link-remove')) { getLiveHandle(form, false)?.runCommand('unsetLink'); closeCommentLinkBar(form, true); syncCommentToolbarActive(form); }
          else closeCommentLinkBar(form, true);
        }
        return true;
      }
      const liveStageEl = e.target.closest('[data-comment-live-stage]');
      if (liveStageEl) {
        const form = liveStageEl.closest('[data-inline-reply-form]');
        if (form && getEffectiveCommentMode(form) === 'live' && !form.classList.contains('is-live-editor')) void ensureCommentTiptapMounted(form, { focus: true });
        return true;
      }
      return false;
    };

    const destroyEntry = (entry) => {
      entry.mountSeq += 1; entry.mountingPromise = null; clearRawSource(entry);
      closeCommentLinkBar(entry.form, false);
      if (entry.handle) {
        try { entry.handle.destroy(); } catch (error) { console.warn('[touched.page] Comment Tiptap destroy skipped:', error); }
        entry.handle = null;
      }
      if (entry.form && entry.form.__tpCommentEditorEntry === entry) delete entry.form.__tpCommentEditorEntry;
    };
    const teardownCommentComposers = () => { tpCommentEditorEntries.forEach(destroyEntry); tpCommentEditorEntries.clear(); };
    const mountCommentComposers = () => {
      tpCommentEditorEntries.forEach((entry) => { if (!entry.form?.isConnected) { destroyEntry(entry); tpCommentEditorEntries.delete(entry); } });
      const pref = readPreferredCommentMode();
      document.querySelectorAll('form[data-comment-composer]').forEach((form) => { if (!form.classList.contains('is-live-editor')) syncCommentModeButtons(form, pref); });
    };

    if (typeof window !== 'undefined') {
      window.__tpMountCommentComposers = mountCommentComposers;
      window.__tpTeardownCommentComposers = teardownCommentComposers;
      window.__tpCommentInsertSticker = (payload) => {
        if (!payload?.insertText) return;
        const form = payload.trigger?.closest?.('[data-inline-reply-form]') || payload.savedRange?.ta?.closest?.('[data-inline-reply-form]');
        if (!form) return;
        const applySticker = (handle) => {
          if (payload.kind === 'image' && payload.src) handle.insertSticker({ src: payload.src, label: payload.label || 'sticker' });
          else if (payload.kind === 'emoji') handle.insertText(payload.glyph || payload.insertText);
          else handle.insertText(payload.insertText);
          syncCommentToolbarActive(form);
        };
        if (hasLiveCommentStage(form) && getEffectiveCommentMode(form) === 'live') {
          const liveHandle = getLiveHandle(form, true);
          if (liveHandle) { applySticker(liveHandle); return; }
          void ensureCommentTiptapMounted(form, { focus: true }).then((h) => {
            if (h) applySticker(h); else insertMarkdownTextareaText(form, payload.insertText, payload.savedRange);
          });
          return;
        }
        insertMarkdownTextareaText(form, payload.insertText, payload.savedRange);
      };
    }

    document.addEventListener('mousedown', (e) => {
      const mdBtn = e.target?.closest?.('.tp-comment-md-toolbar button[data-comment-md]');
      if (mdBtn && mdBtn.closest('[data-inline-reply-form]')?.classList.contains('is-live-editor')) e.preventDefault();
    });
    document.addEventListener('focusin', (e) => {
      const target = e.target;
      if (!target?.matches?.('.tp-article-reply-textarea') || !target.matches(TP_COMMENT_TEXTAREA_SEL)) return;
      const form = target.closest('[data-inline-reply-form]');
      if (form && hasLiveCommentStage(form) && getEffectiveCommentMode(form) === 'live' && !form.classList.contains('is-live-editor')) {
        void ensureCommentTiptapMounted(form, { focus: true });
      }
    });
    document.addEventListener('keydown', (e) => {
      const linkInput = e.target?.matches?.('[data-comment-link-input]') ? e.target : null;
      if (!linkInput) return;
      const form = linkInput.closest('[data-inline-reply-form]');
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); applyCommentLinkBar(form); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeCommentLinkBar(form, true); }
    });

    if (typeof tpDeferInitToMount === 'undefined') mountCommentComposers();
`;
}
