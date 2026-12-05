import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { isStaticRuntimeConfig } from './runtime-config.js';
import { renderStickerPickerDataHelpers } from './sticker-picker-parse.js';

/**
 * Global delegated spoiler reveal (`[data-spoiler-reveal]`) +
 * Portaled glass Sticker Picker Popover (`.tp-glass-popover.tp-sticker-popover`)
 * for `/write` and `/articles/:id` comments.
 */
export function renderStickerPickerScript(config: ClientScriptConfig): ClientScriptParts {
  const staticMode = isStaticRuntimeConfig(config);
  const stExpr = staticMode
    ? "new Proxy({}, { get: (_t, k) => TP_CFG.i18nStrings?.stickers?.[k] ?? '' })"
    : JSON.stringify(config.i18nStrings.stickers ?? {});
  return {
    setup: `    const TP_STICKER_TXT = ${stExpr};
    const TP_STICKER_PLUS_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
    let tpStickerPopoverEl = null;
    let tpStickerTriggerEl = null;
    let tpStickerSavedRange = null;
    let tpStickerActiveTab = 'emoji';
    let tpStickerManageOpen = false;
    let tpStickerManageMsg = '';
    let tpStickerManageErr = false;
${renderStickerPickerDataHelpers()}    const ensureStickerPopoverEl = () => {
      if (tpStickerPopoverEl && tpStickerPopoverEl.isConnected) return tpStickerPopoverEl;
      let el = document.getElementById('tp-sticker-popover');
      if (!el) {
        el = document.createElement('div');
        el.id = 'tp-sticker-popover';
        el.className = 'tp-glass-popover tp-sticker-popover';
        el.setAttribute('role', 'dialog');
        el.setAttribute('data-sticker-popover', '');
        el.setAttribute('aria-label', TP_STICKER_TXT.pickerAria || 'Choose emoji or sticker');
        el.hidden = true;
        document.body.appendChild(el);
      }
      tpStickerPopoverEl = el;
      return el;
    };
    const closeStickerPopover = (restoreFocus) => {
      const prev = tpStickerTriggerEl;
      if (tpStickerPopoverEl) {
        tpStickerPopoverEl.hidden = true;
        tpStickerPopoverEl.classList.remove('is-open');
      }
      if (prev) {
        prev.setAttribute('aria-expanded', 'false');
        prev.classList.remove('is-open');
        if (restoreFocus && prev.isConnected && typeof prev.focus === 'function') prev.focus();
      }
      tpStickerTriggerEl = null;
    };
    const positionStickerPopover = (trigger, pop) => {
      if (!trigger || !pop || typeof trigger.getBoundingClientRect !== 'function') return;
      const rect = trigger.getBoundingClientRect();
      const vw = window.innerWidth || document.documentElement.clientWidth || 360;
      const vh = window.innerHeight || document.documentElement.clientHeight || 700;
      const margin = 12;
      const dockReserve = vw <= 768 ? 76 : 16;
      const popW = Math.min(pop.offsetWidth || 344, vw - margin * 2);
      const popH = pop.offsetHeight || 260;
      let left = rect.left + rect.width / 2 - popW / 2;
      left = Math.max(margin, Math.min(vw - popW - margin, left));
      let top = rect.bottom + 8;
      if (top + popH > vh - dockReserve && rect.top - popH - 8 >= margin) {
        top = rect.top - popH - 8;
      } else if (top + popH > vh - dockReserve) {
        top = Math.max(margin, vh - dockReserve - popH);
      }
      pop.style.left = Math.round(left) + 'px';
      pop.style.top = Math.round(top) + 'px';
    };
    const resolveStickerPackDisplayName = (pack) => {
      if (pack.id === 'emoji' && TP_STICKER_TXT.packEmoji) return TP_STICKER_TXT.packEmoji;
      if (pack.id === 'kaomoji' && TP_STICKER_TXT.packKaomoji) return TP_STICKER_TXT.packKaomoji;
      return pack.name;
    };
    const renderStickerPopoverContents = () => {
      const pop = ensureStickerPopoverEl();
      const packs = getAllLoadedStickerPacks();
      if (!tpStickerManageOpen && packs.length && !packs.some((p) => p.id === tpStickerActiveTab)) {
        tpStickerActiveTab = packs[0].id;
      }
      const head = document.createElement('div');
      head.className = 'tp-sticker-head';
      const tabs = document.createElement('div');
      tabs.className = 'tp-sticker-tabs';
      tabs.setAttribute('role', 'tablist');
      packs.forEach((pack) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isActive = !tpStickerManageOpen && pack.id === tpStickerActiveTab;
        btn.className = 'tp-sticker-tab' + (isActive ? ' is-active' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(isActive));
        btn.setAttribute('data-sticker-tab', pack.id);
        btn.textContent = resolveStickerPackDisplayName(pack);
        tabs.appendChild(btn);
      });
      const manageBtn = document.createElement('button');
      manageBtn.type = 'button';
      manageBtn.className = 'tp-sticker-manage-btn' + (tpStickerManageOpen ? ' is-active' : '');
      manageBtn.setAttribute('data-sticker-manage-toggle', '');
      manageBtn.setAttribute('aria-pressed', String(tpStickerManageOpen));
      manageBtn.title = TP_STICKER_TXT.addPackTitle || 'Custom sticker packs';
      manageBtn.setAttribute('aria-label', TP_STICKER_TXT.addPackTitle || 'Custom sticker packs');
      manageBtn.innerHTML = TP_STICKER_PLUS_SVG;
      head.append(tabs, manageBtn);

      const body = document.createElement('div');
      body.className = 'tp-sticker-body';
      if (tpStickerManageOpen) {
        const wrap = document.createElement('div');
        wrap.className = 'tp-sticker-manage';
        const h = document.createElement('p');
        h.className = 'tp-sticker-manage-title';
        h.textContent = TP_STICKER_TXT.addPackTitle || 'Custom sticker packs';
        const form = document.createElement('form');
        form.className = 'tp-sticker-add-form';
        form.setAttribute('data-sticker-add-form', '');
        const urlInput = document.createElement('input');
        urlInput.type = 'url';
        urlInput.name = 'packUrl';
        urlInput.className = 'tp-sticker-url-input';
        urlInput.placeholder = TP_STICKER_TXT.urlPlaceholder || 'https://.../OwO.json';
        urlInput.required = true;
        const submitBtn = document.createElement('button');
        submitBtn.type = 'submit';
        submitBtn.className = 'tp-btn-solid tp-sticker-add-submit';
        submitBtn.textContent = TP_STICKER_TXT.addBtn || 'Add';
        form.append(urlInput, submitBtn);
        wrap.append(h, form);
        const msg = document.createElement('p');
        msg.className = 'tp-sticker-manage-msg' + (tpStickerManageErr ? ' is-error' : '');
        msg.textContent = tpStickerManageMsg || (TP_STICKER_TXT.emptySavedPacks || '');
        wrap.appendChild(msg);
        const savedUrls = readSavedCustomStickerUrls();
        if (savedUrls.length) {
          const list = document.createElement('div');
          list.className = 'tp-sticker-saved-list';
          savedUrls.forEach((u) => {
            const row = document.createElement('div');
            row.className = 'tp-sticker-saved-row';
            const span = document.createElement('span');
            span.className = 'tp-sticker-saved-url';
            span.textContent = u;
            span.title = u;
            const rm = document.createElement('button');
            rm.type = 'button';
            rm.className = 'tp-sticker-remove-btn';
            rm.setAttribute('data-sticker-remove-url', u);
            rm.textContent = TP_STICKER_TXT.removeBtn || 'Remove';
            row.append(span, rm);
            list.appendChild(row);
          });
          wrap.appendChild(list);
        }
        body.appendChild(wrap);
      } else if (!packs.length) {
        const status = document.createElement('p');
        status.className = 'tp-sticker-status';
        status.textContent = TP_STICKER_TXT.loading || 'Loading…';
        body.appendChild(status);
      } else {
        const activePack = packs.find((p) => p.id === tpStickerActiveTab) || packs[0];
        const grid = document.createElement('div');
        grid.className = activePack.type === 'emoji' ? 'tp-sticker-grid-emoji' : (activePack.type === 'kaomoji' ? 'tp-sticker-grid-kaomoji' : 'tp-sticker-grid-image');
        activePack.items.forEach((it) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          if (activePack.type === 'emoji') {
            btn.className = 'tp-sticker-emoji-btn';
            btn.setAttribute('data-sticker-item', it.insertText || (':' + it.code + ':'));
            btn.setAttribute('data-sticker-kind', 'emoji');
            btn.setAttribute('data-sticker-glyph', it.value || '');
            btn.title = it.label || (':' + it.code + ':');
            btn.setAttribute('aria-label', it.label || (':' + it.code + ':'));
            btn.textContent = it.value;
          } else if (activePack.type === 'kaomoji') {
            btn.className = 'tp-sticker-kaomoji-btn';
            btn.setAttribute('data-sticker-item', it.insertText || it.value);
            btn.setAttribute('data-sticker-kind', 'kaomoji');
            btn.title = it.label || it.value;
            btn.textContent = it.value;
          } else {
            const safeUrl = sanitizeClientStickerHttpsUrl(it.value);
            if (!safeUrl) return;
            btn.className = 'tp-sticker-img-btn';
            btn.setAttribute('data-sticker-item', it.insertText || ('![sticker:' + it.label + '](' + safeUrl + ')'));
            btn.setAttribute('data-sticker-kind', 'image');
            btn.setAttribute('data-sticker-src', safeUrl);
            btn.setAttribute('data-sticker-label', it.label || 'sticker');
            btn.title = it.label || 'sticker';
            btn.setAttribute('aria-label', it.label || 'sticker');
            const img = document.createElement('img');
            img.src = safeUrl;
            img.alt = it.label || 'sticker';
            img.setAttribute('referrerpolicy', 'no-referrer');
            img.setAttribute('loading', 'lazy');
            img.setAttribute('decoding', 'async');
            btn.appendChild(img);
          }
          grid.appendChild(btn);
        });
        body.appendChild(grid);
      }
      pop.replaceChildren(head, body);
      if (tpStickerTriggerEl && !pop.hidden) positionStickerPopover(tpStickerTriggerEl, pop);
    };
    const captureStickerTargetSelection = (trigger) => {
      if (!trigger) { tpStickerSavedRange = null; return; }
      const targetKind = trigger.getAttribute('data-sticker-target') || '';
      const ta = targetKind === 'writer'
        ? document.getElementById('blog-markdown-editor')
        : trigger.closest('[data-inline-reply-form]')?.querySelector('textarea[data-comment-input], textarea[name="content"], textarea[name="reply"]');
      tpStickerSavedRange = ta && typeof ta.selectionStart === 'number' ? { ta, start: ta.selectionStart, end: ta.selectionEnd } : null;
    };
    const openStickerPopover = async (trigger) => {
      if (typeof closeRegisteredPopovers === 'function') closeRegisteredPopovers('sticker-picker', false);
      captureStickerTargetSelection(trigger);
      const pop = ensureStickerPopoverEl();
      tpStickerManageOpen = false;
      tpStickerManageMsg = '';
      tpStickerManageErr = false;
      if (tpStickerTriggerEl && tpStickerTriggerEl !== trigger) {
        tpStickerTriggerEl.setAttribute('aria-expanded', 'false');
        tpStickerTriggerEl.classList.remove('is-open');
      }
      tpStickerTriggerEl = trigger;
      trigger.setAttribute('aria-expanded', 'true');
      trigger.classList.add('is-open');
      pop.hidden = false;
      pop.classList.add('is-open');
      renderStickerPopoverContents();
      positionStickerPopover(trigger, pop);
      await Promise.all([loadServerStickersOnce(), loadSavedCustomStickerPacks()]);
      if (tpStickerTriggerEl === trigger && !pop.hidden) renderStickerPopoverContents();
    };
    const insertPickedSticker = (btn) => {
      const insertText = btn.getAttribute('data-sticker-item') || '';
      const kind = btn.getAttribute('data-sticker-kind') || 'emoji';
      const glyph = btn.getAttribute('data-sticker-glyph') || (kind === 'emoji' ? (btn.textContent || '') : '');
      const src = btn.getAttribute('data-sticker-src') || '';
      const label = btn.getAttribute('data-sticker-label') || 'sticker';
      const trigger = tpStickerTriggerEl;
      if (!insertText || !trigger) return;
      const targetKind = trigger.getAttribute('data-sticker-target') || '';
      closeStickerPopover(false);
      if (targetKind === 'writer' && typeof window.__tpWriterInsertSticker === 'function') {
        window.__tpWriterInsertSticker({ kind, insertText, src, label, savedRange: tpStickerSavedRange });
        return;
      }
      if (targetKind === 'comment' && typeof window.__tpCommentInsertSticker === 'function') {
        window.__tpCommentInsertSticker({ kind, insertText, glyph, src, label, trigger, savedRange: tpStickerSavedRange });
        return;
      }
      const ta = (tpStickerSavedRange && tpStickerSavedRange.ta && tpStickerSavedRange.ta.isConnected)
        ? tpStickerSavedRange.ta
        : (targetKind === 'writer'
            ? document.getElementById('blog-markdown-editor')
            : trigger.closest('[data-inline-reply-form]')?.querySelector('textarea[data-comment-input], textarea[name="content"], textarea[name="reply"]'));
      if (!ta) return;
      const start = tpStickerSavedRange && tpStickerSavedRange.ta === ta ? tpStickerSavedRange.start : (ta.selectionStart ?? ta.value.length);
      const end = tpStickerSavedRange && tpStickerSavedRange.ta === ta ? tpStickerSavedRange.end : (ta.selectionEnd ?? ta.value.length);
      ta.setRangeText(insertText, start, end, 'end');
      ta.focus();
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    };
    if (typeof registerDismissiblePopover === 'function') {
      registerDismissiblePopover({
        id: 'sticker-picker',
        isOpen: () => Boolean(tpStickerPopoverEl && !tpStickerPopoverEl.hidden),
        contains: (target) => Boolean(
          (tpStickerPopoverEl && tpStickerPopoverEl.contains(target)) ||
          (tpStickerTriggerEl && tpStickerTriggerEl.contains(target)),
        ),
        getTrigger: () => tpStickerTriggerEl,
        close: (restoreFocus) => closeStickerPopover(restoreFocus),
      });
    }
`,
    clicks: {
      stickerPicker: `      const stickerTrigger = e.target.closest('[data-sticker-picker-trigger]');
      if (stickerTrigger) {
        e.preventDefault();
        if (tpStickerTriggerEl === stickerTrigger && tpStickerPopoverEl && !tpStickerPopoverEl.hidden) closeStickerPopover(true);
        else void openStickerPopover(stickerTrigger);
        return;
      }
      const stickerTabBtn = e.target.closest('[data-sticker-tab]');
      if (stickerTabBtn && tpStickerPopoverEl && tpStickerPopoverEl.contains(stickerTabBtn)) {
        e.preventDefault();
        tpStickerManageOpen = false;
        tpStickerActiveTab = stickerTabBtn.getAttribute('data-sticker-tab') || 'emoji';
        renderStickerPopoverContents();
        return;
      }
      const stickerManageBtn = e.target.closest('[data-sticker-manage-toggle]');
      if (stickerManageBtn && tpStickerPopoverEl && tpStickerPopoverEl.contains(stickerManageBtn)) {
        e.preventDefault();
        tpStickerManageOpen = !tpStickerManageOpen;
        tpStickerManageMsg = '';
        tpStickerManageErr = false;
        renderStickerPopoverContents();
        return;
      }
      const stickerRemoveBtn = e.target.closest('[data-sticker-remove-url]');
      if (stickerRemoveBtn && tpStickerPopoverEl && tpStickerPopoverEl.contains(stickerRemoveBtn)) {
        e.preventDefault();
        const targetUrl = stickerRemoveBtn.getAttribute('data-sticker-remove-url') || '';
        writeSavedCustomStickerUrls(readSavedCustomStickerUrls().filter((u) => u !== targetUrl));
        tpStickerCustomCache.delete(targetUrl);
        renderStickerPopoverContents();
        return;
      }
      const stickerItemBtn = e.target.closest('[data-sticker-item]');
      if (stickerItemBtn && tpStickerPopoverEl && tpStickerPopoverEl.contains(stickerItemBtn)) {
        e.preventDefault();
        insertPickedSticker(stickerItemBtn);
        return;
      }
`,
    },
    submit: `      const stickerAddForm = e.target.closest('[data-sticker-add-form]');
      if (stickerAddForm && tpStickerPopoverEl && tpStickerPopoverEl.contains(stickerAddForm)) {
        e.preventDefault();
        const urlInput = stickerAddForm.querySelector('input[name="packUrl"]');
        const submitBtn = stickerAddForm.querySelector('button[type="submit"]');
        const safeUrl = sanitizeClientStickerHttpsUrl(urlInput ? urlInput.value : '');
        if (!safeUrl) {
          tpStickerManageMsg = TP_STICKER_TXT.invalidUrl || 'Enter a valid https:// URL';
          tpStickerManageErr = true;
          renderStickerPopoverContents();
          return;
        }
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = TP_STICKER_TXT.addingBtn || 'Loading…'; }
        fetch(safeUrl, { headers: { accept: 'application/json' } })
          .then((res) => { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
          .then((json) => {
            const existing = readSavedCustomStickerUrls();
            const parsed = parseStickerPacksClient(json, 'u' + existing.length);
            if (!parsed.length) {
              tpStickerManageMsg = TP_STICKER_TXT.emptyPack || 'No valid items found';
              tpStickerManageErr = true;
              renderStickerPopoverContents();
              return;
            }
            writeSavedCustomStickerUrls(existing.includes(safeUrl) ? existing : existing.concat([safeUrl]));
            tpStickerCustomCache.set(safeUrl, parsed);
            tpStickerManageOpen = false;
            tpStickerManageMsg = '';
            tpStickerManageErr = false;
            tpStickerActiveTab = parsed[0].id;
            renderStickerPopoverContents();
            if (typeof showToast === 'function' && TP_STICKER_TXT.addedOk) showToast({ message: TP_STICKER_TXT.addedOk, tone: 'success' });
          })
          .catch((error) => {
            console.warn('[touched.page] Custom sticker pack add failed:', error);
            tpStickerManageMsg = TP_STICKER_TXT.loadFailed || 'Could not load pack';
            tpStickerManageErr = true;
            renderStickerPopoverContents();
          });
        return;
      }
`,
    after: `    document.addEventListener('click', (e) => {
      const spoilerEl = e.target && e.target.closest ? e.target.closest('[data-spoiler-reveal]') : null;
      if (!spoilerEl || spoilerEl.closest('[contenteditable="true"], .ProseMirror')) return;
      const innerLink = e.target.closest('a');
      if (spoilerEl.classList.contains('is-revealed') && innerLink && spoilerEl.contains(innerLink)) return;
      e.preventDefault();
      e.stopPropagation();
      const nextRevealed = !spoilerEl.classList.contains('is-revealed');
      spoilerEl.classList.toggle('is-revealed', nextRevealed);
      spoilerEl.setAttribute('aria-expanded', String(nextRevealed));
    }, true);
    document.addEventListener('pointerdown', (e) => {
      const trig = e.target && e.target.closest ? e.target.closest('[data-sticker-picker-trigger]') : null;
      if (trig) captureStickerTargetSelection(trig);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const spoilerEl = e.target && e.target.closest ? e.target.closest('[data-spoiler-reveal]') : null;
      if (!spoilerEl || spoilerEl.closest('[contenteditable="true"], .ProseMirror')) return;
      e.preventDefault();
      e.stopPropagation();
      const nextRevealed = !spoilerEl.classList.contains('is-revealed');
      spoilerEl.classList.toggle('is-revealed', nextRevealed);
      spoilerEl.setAttribute('aria-expanded', String(nextRevealed));
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', (ev) => {
        if (!tpStickerPopoverEl || tpStickerPopoverEl.hidden) return;
        if (ev && ev.target && tpStickerPopoverEl.contains(ev.target)) return;
        closeStickerPopover(false);
      }, { passive: true, capture: true });
      window.addEventListener('popstate', () => closeStickerPopover(false));
    }
`,
  };
}
