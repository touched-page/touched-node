/** Accessible keyboard navigation & focus management for `.tp-custom-select` popovers. */
export function renderCustomSelectA11yEvents(): string {
  return `    const getCustomSelectOptions = (pop) =>
      pop ? Array.from(pop.querySelectorAll('.tp-select-option:not([disabled]):not([hidden])')) : [];
    const clearCustomSelectFocus = (pop) => {
      if (!pop) return;
      pop.querySelectorAll('.tp-select-option.is-focused').forEach((el) => el.classList.remove('is-focused'));
    };
    const setCustomSelectFocusedOption = (pop, opt) => {
      if (!pop) return;
      const opts = getCustomSelectOptions(pop);
      opts.forEach((el) => {
        const active = el === opt;
        el.classList.toggle('is-focused', active);
        el.tabIndex = active ? 0 : -1;
      });
      if (!opt) return;
      if (typeof opt.focus === 'function') {
        try {
          opt.focus({ preventScroll: true });
        } catch (error) {
          console.warn('[touched.page] Custom select focus fallback:', error);
          opt.focus();
        }
      }
      if (pop.scrollHeight > pop.clientHeight && typeof opt.offsetTop === 'number') {
        const optTop = opt.offsetTop;
        const optBottom = optTop + (opt.offsetHeight || 0);
        if (optTop < pop.scrollTop) pop.scrollTop = optTop;
        else if (optBottom > pop.scrollTop + pop.clientHeight) pop.scrollTop = optBottom - pop.clientHeight;
      }
    };
    const resolveCustomSelectInitialOption = (pop, mode) => {
      const opts = getCustomSelectOptions(pop);
      if (!opts.length) return null;
      if (mode === 'first') return opts[0];
      if (mode === 'last') return opts[opts.length - 1];
      const selected = pop.querySelector('.tp-select-option.is-selected:not([disabled]):not([hidden])');
      if (selected) return selected;
      return mode === 'selected-or-last' ? opts[opts.length - 1] : opts[0];
    };
    const openCustomSelect = (wrap, focusMode) => {
      const pop = getCustomSelectPopover(wrap);
      const trig = wrap ? wrap.querySelector('.tp-select-trigger') : null;
      if (!wrap || !pop || !trig) return;
      closeAllCustomSelects(wrap);
      pop._tpOwnerWrap = wrap;
      if (!pop._tpOwnerSelect) {
        const ownerSel = wrap._tpOwnerSelect || (wrap.previousElementSibling && wrap.previousElementSibling.tagName === 'SELECT' ? wrap.previousElementSibling : null);
        if (ownerSel) pop._tpOwnerSelect = ownerSel;
      }
      pop.hidden = false;
      wrap.classList.add('is-open');
      trig.setAttribute('aria-expanded', 'true');
      positionCustomSelectPopover(wrap, pop);
      if (focusMode) {
        const target = resolveCustomSelectInitialOption(pop, focusMode);
        if (target) setCustomSelectFocusedOption(pop, target);
      }
    };
    const closeCustomSelect = (wrap, restoreFocus) => {
      if (!wrap) return;
      const trig = wrap.querySelector('.tp-select-trigger');
      const pop = getCustomSelectPopover(wrap);
      clearCustomSelectFocus(pop);
      wrap.classList.remove('is-open');
      if (trig) trig.setAttribute('aria-expanded', 'false');
      restoreCustomSelectPopover(wrap);
      if (restoreFocus && trig && typeof trig.focus === 'function') trig.focus();
    };
    const commitCustomSelectOption = (opt, restoreFocus) => {
      if (!opt) return;
      const pop = opt.closest('.tp-select-popover');
      const wrap = pop?._tpOwnerWrap || opt.closest('.tp-custom-select');
      const select = pop?._tpOwnerSelect || wrap?._tpOwnerSelect || wrap?.previousElementSibling;
      if (select && select.tagName === 'SELECT') {
        select.value = opt.getAttribute('data-val') || '';
        rebuildCustomSelectMenu(select);
        closeCustomSelect(wrap, restoreFocus);
        closeAllCustomSelects();
        select.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (wrap) {
        closeCustomSelect(wrap, restoreFocus);
      }
    };
    document.addEventListener('keydown', (e) => {
      const target = e.target;
      if (!target || !target.closest) return;
      const trig = target.closest('.tp-select-trigger');
      if (trig) {
        const wrap = trig.closest('.tp-custom-select');
        const pop = getCustomSelectPopover(wrap);
        if (!wrap || !pop) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const mode = e.key === 'ArrowUp' ? 'selected-or-last' : 'selected';
          if (pop.hidden) {
            openCustomSelect(wrap, mode);
          } else {
            const nextOpt = resolveCustomSelectInitialOption(pop, mode);
            if (nextOpt) setCustomSelectFocusedOption(pop, nextOpt);
          }
          return;
        }
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          if (pop.hidden) openCustomSelect(wrap, 'selected');
          else closeCustomSelect(wrap, true);
          return;
        }
        if (e.key === 'Escape' && !pop.hidden) {
          e.preventDefault();
          closeCustomSelect(wrap, true);
          return;
        }
        if (e.key === 'Tab' && !pop.hidden) {
          closeCustomSelect(wrap, false);
        }
        return;
      }
      const pop = target.closest('.tp-select-popover[role="listbox"]');
      if (pop && !pop.hidden) {
        const wrap = pop._tpOwnerWrap || pop.closest('.tp-custom-select');
        const opts = getCustomSelectOptions(pop);
        const curOpt =
          target.closest('.tp-select-option') ||
          pop.querySelector('.tp-select-option.is-focused') ||
          pop.querySelector('.tp-select-option.is-selected');
        const curIdx = curOpt ? opts.indexOf(curOpt) : -1;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (opts.length) setCustomSelectFocusedOption(pop, opts[curIdx >= 0 ? (curIdx + 1) % opts.length : 0]);
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (opts.length) setCustomSelectFocusedOption(pop, opts[curIdx >= 0 ? (curIdx - 1 + opts.length) % opts.length : opts.length - 1]);
          return;
        }
        if (e.key === 'Home') {
          e.preventDefault();
          if (opts.length) setCustomSelectFocusedOption(pop, opts[0]);
          return;
        }
        if (e.key === 'End') {
          e.preventDefault();
          if (opts.length) setCustomSelectFocusedOption(pop, opts[opts.length - 1]);
          return;
        }
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          if (curOpt) commitCustomSelectOption(curOpt, true);
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          closeCustomSelect(wrap, true);
          return;
        }
        if (e.key === 'Tab') {
          const wasPortaled = pop.classList.contains('is-portaled');
          closeCustomSelect(wrap, wasPortaled);
        }
        return;
      }
      if (e.key === 'Escape') {
        const openWrap = document.querySelector('.tp-custom-select.is-open');
        if (openWrap) {
          e.preventDefault();
          closeCustomSelect(openWrap, true);
        }
      }
    });
`;
}

export function renderCustomSelectClickHandlers(): string {
  return `      const customSelectTrigger = e.target.closest('.tp-select-trigger');
      if (customSelectTrigger) {
        e.preventDefault();
        const wrap = customSelectTrigger.closest('.tp-custom-select');
        const pop = getCustomSelectPopover(wrap);
        if (wrap && pop) {
          if (pop.hidden) openCustomSelect(wrap, null);
          else closeCustomSelect(wrap, false);
        }
        return;
      }
      const customSelectOpt = e.target.closest('.tp-select-option');
      if (customSelectOpt) {
        e.preventDefault();
        commitCustomSelectOption(customSelectOpt, false);
        return;
      }
      if (!e.target.closest('.tp-custom-select') && !e.target.closest('.tp-select-popover')) {
        closeAllCustomSelects();
      }
`;
}
