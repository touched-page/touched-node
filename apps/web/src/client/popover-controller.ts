/**
 * Shared dismissible popover registry & glass filter popover chrome helper.
 * Owns outside-click, Escape, resize, aria-expanded, and mutual-close in one place.
 */
export function renderPopoverControllerScript(): string {
  return `    const tpPopoverRegistry = [];
    const setPopoverExpanded = (trigger, expanded) => {
      if (trigger && typeof trigger.setAttribute === 'function') trigger.setAttribute('aria-expanded', String(Boolean(expanded)));
    };
    const syncFilterPopoverChrome = ({ root, trigger, badge, summaryEl, resetBtn, activeCount, matchedCount, totalCount, isOpen, canReset, setTotalAttr }) => {
      if (badge) { badge.textContent = String(activeCount); badge.hidden = activeCount === 0; }
      if (trigger) { trigger.classList.toggle('is-active', activeCount > 0 || Boolean(isOpen)); setPopoverExpanded(trigger, isOpen); }
      const sum = summaryEl || (root && root.querySelector('.pn-filter-summary-badge'));
      if (sum) {
        if (setTotalAttr && totalCount !== undefined) sum.setAttribute('data-total', String(totalCount));
        const tot = sum.getAttribute('data-total') || String(totalCount ?? 0);
        const tplAll = sum.getAttribute('data-tpl-all') || 'All {total}';
        const tplActive = sum.getAttribute('data-tpl-active') || '{selected} active · {matched}';
        sum.textContent = activeCount > 0
          ? tplActive.replace('{selected}', String(activeCount)).replace('{matched}', String(matchedCount))
          : tplAll.replace('{total}', String(tot));
        sum.classList.toggle('is-active', activeCount > 0);
      }
      const rst = resetBtn || (root && root.querySelector('.pn-filter-reset-btn'));
      if (rst) { const en = Boolean(canReset); rst.disabled = !en; rst.classList.toggle('is-active', en); }
    };
    const registerDismissiblePopover = (spec) => {
      if (!spec || !spec.id) return spec;
      const idx = tpPopoverRegistry.findIndex((item) => item.id === spec.id);
      if (idx >= 0) tpPopoverRegistry[idx] = spec;
      else tpPopoverRegistry.push(spec);
      return spec;
    };
    const closeRegisteredPopovers = (exceptId, restoreFocus) => {
      tpPopoverRegistry.forEach((item) => {
        if (exceptId && item.id === exceptId) return;
        if (typeof item.isOpen === 'function' ? item.isOpen() : true) {
          if (typeof item.close === 'function') item.close(Boolean(restoreFocus));
          if (typeof item.getTrigger === 'function') setPopoverExpanded(item.getTrigger(), false);
        }
      });
    };
    const handlePopoverOutsideClick = (target) => {
      let consumedBackdrop = false;
      tpPopoverRegistry.forEach((item) => {
        if (typeof item.isOpen === 'function' && !item.isOpen()) return;
        if (typeof item.contains === 'function' && item.contains(target)) return;
        const hitBackdrop = Boolean(item.backdropSelector && target && target.matches && target.matches(item.backdropSelector));
        if (typeof item.close === 'function') item.close(hitBackdrop && Boolean(item.restoreFocusOnBackdrop));
        if (typeof item.getTrigger === 'function') setPopoverExpanded(item.getTrigger(), false);
        if (hitBackdrop) consumedBackdrop = true;
      });
      return consumedBackdrop;
    };
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      for (let i = tpPopoverRegistry.length - 1; i >= 0; i--) {
        const item = tpPopoverRegistry[i];
        if (item.escape === false) continue;
        if (typeof item.isOpen === 'function' && item.isOpen()) {
          e.preventDefault();
          if (typeof item.close === 'function') item.close(item.restoreFocusOnEscape !== false);
          if (typeof item.getTrigger === 'function') setPopoverExpanded(item.getTrigger(), false);
          return;
        }
      }
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', () => {
        tpPopoverRegistry.forEach((item) => {
          if (item.closeOnResize === false) return;
          if (typeof item.onResize === 'function') item.onResize();
          else if (typeof item.isOpen === 'function' ? item.isOpen() : true) {
            if (typeof item.close === 'function') item.close(false);
            if (typeof item.getTrigger === 'function') setPopoverExpanded(item.getTrigger(), false);
          }
        });
      }, { passive: true });
      window.__tpPopovers = { register: registerDismissiblePopover, closeAll: closeRegisteredPopovers, handleOutsideClick: handlePopoverOutsideClick, setExpanded: setPopoverExpanded, syncFilterChrome: syncFilterPopoverChrome };
    }
`;
}
