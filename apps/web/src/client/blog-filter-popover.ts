export function renderBlogFilterPopoverSetup(): string {
  return `    const getBlogPopovers = (wb) => ({
      pcPop: (wb && wb._tpPcBlogPop) || document.getElementById('pn-blog-pc-filter-popover') || wb?.querySelector('[data-blog-pc-filter-popover]') || null,
      mobPop: (wb && wb._tpMobBlogPop) || document.getElementById('pn-blog-mob-filter-popover') || wb?.querySelector('[data-blog-mob-filter-popover]') || null,
    });
    const positionPcBlogPopover = (wb, pop, trigger) => {
      if (!wb || !pop || !trigger || !document.body) return;
      pop._tpOwnerWb = wb;
      wb._tpPcBlogPop = pop;
      if (typeof positionDesktopRightFilterPopover === 'function') {
        positionDesktopRightFilterPopover(pop, wb.querySelector('.tp-blog-time-rail'), trigger);
      }
    };
    const closeBlogFilterPopovers = (exceptPop, restoreFocus) => {
      const pops = [
        document.getElementById('pn-blog-pc-filter-popover'),
        document.getElementById('pn-blog-mob-filter-popover'),
      ].filter(Boolean);
      pops.forEach((pop) => {
        if (pop === exceptPop || !pop.classList.contains('is-open')) return;
        const wb = pop._tpOwnerWb || pop.closest('[data-blog-workbench]') || document.querySelector('[data-blog-workbench]');
        const trig = pop._tpOwnerTrigger || (pop.id === 'pn-blog-pc-filter-popover' ? wb?.querySelector('[data-blog-pc-filter-toggle]') : wb?.querySelector('[data-blog-mob-filter-toggle]'));
        if (typeof restoreGlassPopover === 'function') {
          restoreGlassPopover(pop);
        } else {
          pop.classList.remove('is-open', 'is-portaled');
          pop.style.cssText = '';
          if (pop._tpOwnerParent && pop.parentElement !== pop._tpOwnerParent) pop._tpOwnerParent.appendChild(pop);
        }
        if (wb && typeof syncBlogWorkbench === 'function') syncBlogWorkbench(wb, { syncUrl: false });
        if (restoreFocus && trig && typeof trig.focus === 'function') trig.focus();
      });
    };
    const parseBlogElRecord = (el) => {
      const search = (el.getAttribute('data-blog-search') || '').toLowerCase();
      const year = el.getAttribute('data-blog-year') || '';
      const ym = el.getAttribute('data-blog-ym') || '';
      const vis = el.getAttribute('data-blog-vis') || 'public';
      let works = [];
      try { works = JSON.parse(el.getAttribute('data-blog-works') || '[]'); } catch (error) { console.warn('[touched.page] Parse blog works failed:', error); }
      return { el, search, searchCompact: search.replace(/\\s+/g, ''), year, ym, vis, works };
    };
    const syncBlogFilterPopoversUI = (wb, state) => {
      const { pcPop, mobPop } = getBlogPopovers(wb);
      const { records, matchesRecord, matchedCount, timeFilter, workFilter, visFilter, sortOrder, qLower } = state;
      const baseCount = (timeFilter !== 'all' ? 1 : 0) + (workFilter !== 'all' ? 1 : 0) + (visFilter !== 'all' ? 1 : 0);
      const pcCount = baseCount;
      const mobCount = baseCount + (sortOrder === 'asc' ? 1 : 0);

      const syncOnePopover = (pop, triggerSel, badgeSel, summarySel, activeCount, isMobile) => {
        const trigger = wb.querySelector(triggerSel);
        const badge = wb.querySelector(badgeSel);
        const isOpen = Boolean(pop && pop.classList.contains('is-open'));
        if (typeof syncFilterPopoverChrome === 'function') syncFilterPopoverChrome({
          root: pop, trigger, badge,
          summaryEl: pop && pop.querySelector(summarySel),
          resetBtn: pop && pop.querySelector('[data-blog-filter-reset]'),
          activeCount, matchedCount, totalCount: records.length, isOpen,
          canReset: activeCount > 0 || Boolean(qLower), setTotalAttr: true,
        });
        if (!pop) return;
        if (isMobile) {
          pop.querySelectorAll('[data-blog-filter-sort]').forEach((pill) => {
            const isSel = (pill.getAttribute('data-blog-filter-sort') || 'desc') === sortOrder;
            pill.setAttribute('aria-pressed', String(isSel));
            pill.classList.toggle('is-selected', isSel);
          });
        }
        const updateDim = (selector, attr, skipDim, activeVal, matcher) => {
          const base = records.filter((rec) => matchesRecord(rec, skipDim));
          pop.querySelectorAll(selector).forEach((pill) => {
            const val = pill.getAttribute(attr) || '';
            const cnt = base.filter((rec) => matcher(rec, val)).length;
            const isSel = activeVal === val;
            const cntEl = pill.querySelector('[data-blog-pill-count]');
            if (cntEl) cntEl.textContent = String(cnt);
            pill.setAttribute('aria-pressed', String(isSel));
            pill.classList.toggle('is-selected', isSel);
            pill.classList.toggle('is-zero', cnt === 0 && !isSel);
          });
        };
        updateDim('[data-blog-filter-time]', 'data-blog-filter-time', 'time', timeFilter, (rec, val) => rec.ym === val);
        updateDim('[data-blog-filter-work]', 'data-blog-filter-work', 'work', workFilter, (rec, val) => val === '__none__' ? rec.works.length === 0 : rec.works.includes(val));
        updateDim('[data-blog-filter-vis]', 'data-blog-filter-vis', 'vis', visFilter, (rec, val) => rec.vis === val);
      };

      syncOnePopover(pcPop, '[data-blog-pc-filter-toggle]', '[data-blog-pc-filter-count]', '[data-blog-pc-filter-summary]', pcCount, false);
      syncOnePopover(mobPop, '[data-blog-mob-filter-toggle]', '[data-blog-mob-filter-count]', '[data-blog-mob-filter-summary]', mobCount, true);
    };
    if (typeof registerDismissiblePopover === 'function') registerDismissiblePopover({
      id: 'blog-filters',
      isOpen: () => Boolean(document.querySelector('[data-blog-pc-filter-popover].is-open, [data-blog-mob-filter-popover].is-open')),
      contains: (target) => {
        const pop = document.querySelector('[data-blog-pc-filter-popover].is-open, [data-blog-mob-filter-popover].is-open');
        return Boolean((pop && pop.contains(target)) || (target && target.closest && target.closest('[data-blog-pc-filter-toggle], [data-blog-mob-filter-toggle]')));
      },
      backdropSelector: '[data-mob-filter-backdrop]',
      restoreFocusOnBackdrop: false,
      close: (restoreFocus) => closeBlogFilterPopovers(null, restoreFocus),
    });
`;
}

export function renderBlogFilterPopoverClicks(): string {
  return `      const blogFilterToggle = e.target.closest('[data-blog-pc-filter-toggle], [data-blog-mob-filter-toggle]');
      if (blogFilterToggle) {
        e.preventDefault();
        const isMob = blogFilterToggle.hasAttribute('data-blog-mob-filter-toggle');
        const wb = blogFilterToggle.closest('[data-blog-workbench]');
        const pop = wb ? (isMob ? getBlogPopovers(wb).mobPop : getBlogPopovers(wb).pcPop) : null;
        if (wb && pop) {
          if (isMob) { pop._tpOwnerWb = wb; wb._tpMobBlogPop = pop; }
          const willOpen = !pop.classList.contains('is-open');
          if (willOpen && typeof closeRegisteredPopovers === 'function') closeRegisteredPopovers('blog-filters', false);
          closeBlogFilterPopovers(willOpen ? pop : null, false);
          if (willOpen) {
            pop.classList.add('is-open');
            if (isMob) { if (typeof positionMobileGlassPopover === 'function') positionMobileGlassPopover(pop, blogFilterToggle); }
            else positionPcBlogPopover(wb, pop, blogFilterToggle);
          } else if (typeof restoreGlassPopover === 'function') restoreGlassPopover(pop);
          else pop.classList.remove('is-open');
          syncBlogWorkbench(wb, { syncUrl: false });
        }
        return;
      }
      const resolveBlogWbFromEl = (el) => {
        if (!el) return null;
        const direct = el.closest('[data-blog-workbench]');
        if (direct) return direct;
        const pop = el.closest('[data-blog-pc-filter-popover], [data-blog-mob-filter-popover]');
        return (pop && pop._tpOwnerWb) || document.querySelector('[data-blog-workbench]');
      };
      const blogPopSortPill = e.target.closest('.pn-filter-pill[data-blog-filter-sort]');
      if (blogPopSortPill) {
        e.preventDefault();
        const wb = resolveBlogWbFromEl(blogPopSortPill);
        if (wb) syncBlogWorkbench(wb, { sort: blogPopSortPill.getAttribute('data-blog-filter-sort') === 'asc' ? 'asc' : 'desc', resetPage: true });
        return;
      }
      const blogPopTimePill = e.target.closest('.pn-filter-pill[data-blog-filter-time]');
      if (blogPopTimePill) {
        e.preventDefault();
        const wb = resolveBlogWbFromEl(blogPopTimePill);
        if (wb) {
          const val = blogPopTimePill.getAttribute('data-blog-filter-time') || 'all';
          const cur = wb.getAttribute('data-blog-active-time') || 'all';
          syncBlogWorkbench(wb, { time: cur === val ? 'all' : val, resetPage: true });
        }
        return;
      }
      const blogPopWorkPill = e.target.closest('.pn-filter-pill[data-blog-filter-work]');
      if (blogPopWorkPill) {
        e.preventDefault();
        const wb = resolveBlogWbFromEl(blogPopWorkPill);
        if (wb) {
          const val = blogPopWorkPill.getAttribute('data-blog-filter-work') || 'all';
          const cur = wb.getAttribute('data-blog-active-work') || 'all';
          syncBlogWorkbench(wb, { work: cur === val ? 'all' : val, resetPage: true });
        }
        return;
      }
      const blogPopVisPill = e.target.closest('.pn-filter-pill[data-blog-filter-vis]');
      if (blogPopVisPill) {
        e.preventDefault();
        const wb = resolveBlogWbFromEl(blogPopVisPill);
        if (wb) {
          const val = blogPopVisPill.getAttribute('data-blog-filter-vis') || 'all';
          const cur = wb.getAttribute('data-blog-active-vis') || 'all';
          syncBlogWorkbench(wb, { vis: cur === val ? 'all' : val, resetPage: true });
        }
        return;
      }
      const blogPopResetBtn = e.target.closest('[data-blog-filter-reset]');
      if (blogPopResetBtn) {
        e.preventDefault();
        const wb = resolveBlogWbFromEl(blogPopResetBtn);
        if (wb) syncBlogWorkbench(wb, { query: '', time: 'all', work: 'all', vis: 'all', sort: 'desc', page: 1 });
        return;
      }
`;
}

export function renderBlogFilterPopoverAfter(): string {
  return `    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest('.pn-filter-popover')) return;
        const pcPop = document.querySelector('[data-blog-pc-filter-popover].is-open');
        if (pcPop && pcPop._tpOwnerWb && pcPop._tpOwnerTrigger) {
          positionPcBlogPopover(pcPop._tpOwnerWb, pcPop, pcPop._tpOwnerTrigger);
        }
      }, { passive: true, capture: true });
    }
`;
}
