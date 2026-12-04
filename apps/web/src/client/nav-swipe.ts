export const NAV_SWIPE_SCRIPT = `    let tabSwipeStart = null;
    const stripOwnsSwipe = (strips, dx) => strips.some(({ el, startLeft }) =>
      el.scrollWidth > el.clientWidth + 8 && (
        Math.abs(el.scrollLeft - startLeft) > 4 ||
        (dx < 0 ? startLeft + el.clientWidth < el.scrollWidth - 2 : startLeft > 2)
      )
    );
    const isSwipeElVisible = (el) => {
      if (!el || !el.isConnected) return false;
      for (let cur = el; cur && cur !== document.documentElement; cur = cur.parentElement) {
        if (cur.hasAttribute && cur.hasAttribute('hidden')) return false;
        const st = getComputedStyle(cur);
        if (st.display === 'none' || st.visibility === 'hidden') return false;
      }
      if (typeof el.getBoundingClientRect === 'function') {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) return true;
        const bodyRect = document.body && document.body.getBoundingClientRect ? document.body.getBoundingClientRect() : null;
        const rootRect = document.documentElement && document.documentElement.getBoundingClientRect ? document.documentElement.getBoundingClientRect() : null;
        const hasLayout = Boolean((bodyRect && (bodyRect.width > 0 || bodyRect.height > 0)) || (rootRect && (rootRect.width > 0 || rootRect.height > 0)));
        if (hasLayout) return false;
      }
      return true;
    };
    const getVisibleWorkEditTabs = () => {
      const lists = Array.from(document.querySelectorAll('[data-work-edit-tablist]'));
      for (let i = 0; i < lists.length; i++) {
        if (!isSwipeElVisible(lists[i])) continue;
        const tabs = Array.from(lists[i].querySelectorAll('[role="tab"][data-work-edit-tab]')).filter(isSwipeElVisible);
        if (tabs.length >= 2) return tabs;
      }
      return [];
    };
    document.addEventListener('touchstart', (e) => {
      tabSwipeStart = null;
      if (!e.touches || e.touches.length !== 1) return;
      const target = e.target?.closest ? e.target : e.target?.parentElement;
      if (target?.closest('.tp-discover-works-grid, .pn-sidebar-scroll, .tm-ready-pool, .tm-board, .np-months-grid, .np-calendar-card, .np-calendar-drawer, .header-space-tabs, input, textarea, select, [contenteditable]')) return;
      const strips = [];
      for (let el = target; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
        const ox = getComputedStyle(el).overflowX;
        if (ox === 'auto' || ox === 'scroll') strips.push({ el, startLeft: el.scrollLeft });
      }
      const { clientX, clientY } = e.touches[0];
      tabSwipeStart = { clientX, clientY, strips };
    }, { passive: true });
    document.addEventListener('touchcancel', () => { tabSwipeStart = null; }, { passive: true });
    document.addEventListener('touchend', (e) => {
      const start = tabSwipeStart;
      tabSwipeStart = null;
      if (!start || !e.changedTouches?.length) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) <= 56 || Math.abs(dx) <= Math.abs(dy) * 1.5 || stripOwnsSwipe(start.strips, dx)) return;
      const step = dx < 0 ? 1 : -1;
      const cardTabs = getVisibleWorkEditTabs();
      if (cardTabs.length >= 2) {
        const idx = cardTabs.findIndex((b) => b.classList.contains('is-active'));
        const nextIdx = idx + step;
        if (idx >= 0 && nextIdx >= 0 && nextIdx < cardTabs.length) {
          cardTabs[nextIdx].click();
          return;
        }
      }
      const tabs = getVisiblePillTabs();
      const idx = tabs.findIndex((b) => b.classList.contains('is-active'));
      const nextIdx = idx + step;
      if (idx >= 0 && tabs[nextIdx]) activatePillTabByElement(tabs[nextIdx]);
    }, { passive: true });
`;
