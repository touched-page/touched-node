export const NAV_SWIPE_SCRIPT = `    let tabSwipeStart = null;
    const stripOwnsSwipe = (strips) => strips.some(({ el, startLeft }) =>
      el.scrollWidth > el.clientWidth + 8 && Math.abs(el.scrollLeft - startLeft) > 4
    );
    const stripCanScrollDir = (strips, dx) => strips.some(({ el }) => {
      if (el.scrollWidth <= el.clientWidth + 8) return false;
      if (dx < 0) return el.scrollLeft < el.scrollWidth - el.clientWidth - 2;
      if (dx > 0) return el.scrollLeft > 2;
      return false;
    });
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
    const triggerTabSwipe = (step) => {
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
    };
    document.addEventListener('touchstart', (e) => {
      tabSwipeStart = null;
      if (!e.touches || e.touches.length !== 1) return;
      const { clientX, clientY } = e.touches[0];
      const vw = (typeof window !== 'undefined' && window.innerWidth)
        || (document.defaultView && document.defaultView.innerWidth)
        || (document.documentElement && document.documentElement.clientWidth)
        || 0;
      if (clientX < 24 || (vw > 48 && clientX > vw - 24)) return;
      const target = e.target?.closest ? e.target : e.target?.parentElement;
      if (target?.closest('.tp-discover-works-grid, .pn-sidebar-scroll, .tm-ready-pool, .tm-board, .np-months-grid, .np-calendar-card, .np-calendar-drawer, .header-space-tabs, input, textarea, select, [contenteditable]')) return;
      const strips = [];
      for (let el = target; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
        const ox = getComputedStyle(el).overflowX;
        if (ox === 'auto' || ox === 'scroll') strips.push({ el, startLeft: el.scrollLeft });
      }
      tabSwipeStart = { clientX, clientY, lastX: clientX, lastY: clientY, startTime: Date.now(), lockedAxis: null, strips };
    }, { passive: true });
    document.addEventListener('touchmove', (e) => {
      if (!tabSwipeStart) return;
      if (!e.touches || e.touches.length !== 1) {
        tabSwipeStart = null;
        return;
      }
      const { clientX, clientY } = e.touches[0];
      tabSwipeStart.lastX = clientX;
      tabSwipeStart.lastY = clientY;
      if (stripOwnsSwipe(tabSwipeStart.strips)) {
        tabSwipeStart = null;
        return;
      }
      const dx = clientX - tabSwipeStart.clientX;
      const dy = clientY - tabSwipeStart.clientY;
      if (!tabSwipeStart.lockedAxis) {
        if (Math.abs(dx) >= 10 && Math.abs(dx) > Math.abs(dy)) {
          if (!stripCanScrollDir(tabSwipeStart.strips, dx)) {
            tabSwipeStart.lockedAxis = 'x';
            if (e.cancelable) e.preventDefault();
          }
        } else if (Math.abs(dy) >= 12 && Math.abs(dy) > Math.abs(dx) * 1.15) {
          tabSwipeStart.lockedAxis = 'y';
        }
      } else if (tabSwipeStart.lockedAxis === 'x' && e.cancelable) {
        e.preventDefault();
      }
    }, { passive: false });
    document.addEventListener('touchcancel', () => {
      const start = tabSwipeStart;
      tabSwipeStart = null;
      if (!start || start.lockedAxis !== 'x' || stripOwnsSwipe(start.strips)) return;
      const dx = start.lastX - start.clientX;
      const dy = start.lastY - start.clientY;
      if (Math.abs(dx) >= 28 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        triggerTabSwipe(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
    document.addEventListener('touchend', (e) => {
      const start = tabSwipeStart;
      tabSwipeStart = null;
      if (!start || start.lockedAxis === 'y' || !e.changedTouches?.length || stripOwnsSwipe(start.strips)) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      const dt = Math.max(0, Date.now() - start.startTime);
      const isQuickFlick = Math.abs(dx) >= 24 && dt <= 260 && Math.abs(dx) > Math.abs(dy);
      const isNormalDrag = Math.abs(dx) >= 38 && Math.abs(dx) > Math.abs(dy) * 1.1;
      if (!isQuickFlick && !isNormalDrag) return;
      triggerTabSwipe(dx < 0 ? 1 : -1);
    }, { passive: true });
`;
