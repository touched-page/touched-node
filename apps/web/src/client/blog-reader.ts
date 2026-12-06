import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import {
  renderBlogFilterPopoverAfter,
  renderBlogFilterPopoverClicks,
  renderBlogFilterPopoverSetup,
} from './blog-filter-popover.js';

export function renderBlogReader(_config: ClientScriptConfig): ClientScriptParts {
  return {
    setup: `
${renderBlogFilterPopoverSetup()}    const syncBlogWorkbench = (wb, opts = {}) => {
      if (!wb) return;
      const searchInputs = Array.from(wb.querySelectorAll('input[data-blog-search]'));
      const clearBtns = Array.from(wb.querySelectorAll('[data-blog-search-clear]'));
      const listEl = wb.querySelector('[data-blog-list]');
      if (!listEl) return;

      const isOwner = wb.getAttribute('data-blog-is-owner') === 'true';
      const prevQuery = (searchInputs.find((inp) => inp.value) || searchInputs[0])?.value || '';
      const query = opts.query !== undefined ? String(opts.query) : prevQuery;
      searchInputs.forEach((inp) => { if (inp.value !== query) inp.value = query; });
      clearBtns.forEach((btn) => { btn.hidden = !query.trim(); });

      const timeFilter = opts.time !== undefined ? String(opts.time) : (wb.getAttribute('data-blog-active-time') || 'all');
      wb.setAttribute('data-blog-active-time', timeFilter);

      const workFilter = opts.work !== undefined ? String(opts.work) : (wb.getAttribute('data-blog-active-work') || 'all');
      wb.setAttribute('data-blog-active-work', workFilter);

      const rawVis = opts.vis !== undefined ? String(opts.vis) : (wb.getAttribute('data-blog-active-vis') || 'all');
      const visFilter = isOwner && (rawVis === 'public' || rawVis === 'private') ? rawVis : 'all';
      wb.setAttribute('data-blog-active-vis', visFilter);

      const sortOrder = opts.sort !== undefined ? (opts.sort === 'asc' ? 'asc' : 'desc') : (wb.getAttribute('data-blog-sort-order') === 'asc' ? 'asc' : 'desc');
      wb.setAttribute('data-blog-sort-order', sortOrder);

      const perPage = opts.perPage !== undefined
        ? Math.min(50, Math.max(1, Number(opts.perPage) || 5))
        : Math.min(50, Math.max(1, Number(wb.getAttribute('data-blog-per-page')) || 5));
      wb.setAttribute('data-blog-per-page', String(perPage));

      const items = Array.from(listEl.querySelectorAll('[data-blog-item]'));
      items.sort((a, b) => {
        const dA = a.getAttribute('data-blog-date') || '';
        const dB = b.getAttribute('data-blog-date') || '';
        return sortOrder === 'asc' ? dA.localeCompare(dB) : dB.localeCompare(dA);
      });
      items.forEach((item) => listEl.appendChild(item));

      const qLower = query.trim().toLowerCase();
      const qCompact = qLower.replace(/\\s+/g, '');
      const records = items.map(parseBlogElRecord);
      const matchesRecord = (rec, skipDim) => {
        if (qLower && !rec.search.includes(qLower) && !(qCompact && rec.searchCompact.includes(qCompact))) return false;
        if (skipDim !== 'time' && timeFilter !== 'all') {
          if (timeFilter.length === 4 ? rec.year !== timeFilter : rec.ym !== timeFilter) return false;
        }
        if (skipDim !== 'work' && workFilter !== 'all') {
          const okW = workFilter === '__none__' ? rec.works.length === 0 : rec.works.includes(workFilter);
          if (!okW) return false;
        }
        if (skipDim !== 'vis' && visFilter !== 'all' && rec.vis !== visFilter) return false;
        return true;
      };
      const matched = records.filter((rec) => matchesRecord(rec, null)).map((rec) => rec.el);

      const totalPages = Math.max(1, Math.ceil(matched.length / perPage));
      let currentPage = opts.page !== undefined ? Number(opts.page) || 1 : (opts.resetPage ? 1 : (Number(wb.getAttribute('data-blog-current-page')) || 1));
      currentPage = Math.min(totalPages, Math.max(1, currentPage));
      wb.setAttribute('data-blog-current-page', String(currentPage));

      const startIdx = (currentPage - 1) * perPage;
      const pageSlice = matched.slice(startIdx, startIdx + perPage);
      const visibleSet = new Set(pageSlice);
      const lastVisItem = pageSlice[pageSlice.length - 1] || null;
      let lastVisibleYm = '';
      items.forEach((item) => {
        const isVis = visibleSet.has(item);
        item.style.display = isVis ? '' : 'none';
        item.classList.toggle('is-last-visible', item === lastVisItem);
        const divider = item.querySelector('[data-blog-month-header]');
        if (divider) {
          const ym = item.getAttribute('data-blog-ym') || '';
          divider.style.display = isVis && ym !== lastVisibleYm ? '' : 'none';
          if (isVis) lastVisibleYm = ym;
        }
      });

      const hasActiveFilter = Boolean(qLower) || timeFilter !== 'all' || workFilter !== 'all' || visFilter !== 'all';
      wb.querySelectorAll('[data-blog-month-group], [data-blog-work-group]').forEach((grp) => {
        const rows = Array.from(grp.querySelectorAll('[data-blog-tree-item]'));
        let visCount = 0;
        rows.forEach((r) => {
          const ok = matchesRecord(parseBlogElRecord(r), null);
          r.style.display = ok ? '' : 'none';
          if (ok) visCount++;
        });
        const cntEl = grp.querySelector(':scope > summary [data-pn-group-count]') || grp.querySelector('[data-pn-group-count]');
        if (cntEl) cntEl.textContent = '(' + visCount + ')';
        grp.style.display = visCount > 0 ? '' : 'none';
        if (hasActiveFilter && visCount > 0) grp.setAttribute('open', '');
      });
      wb.querySelectorAll('[data-blog-year-group]').forEach((yGrp) => {
        const rows = Array.from(yGrp.querySelectorAll('[data-blog-tree-item]'));
        let visCount = 0;
        rows.forEach((r) => { if (r.style.display !== 'none') visCount++; });
        const yCnt = yGrp.querySelector(':scope > summary [data-pn-year-count]') || yGrp.querySelector('[data-pn-year-count]');
        if (yCnt) yCnt.textContent = '(' + visCount + ')';
        yGrp.style.display = visCount > 0 ? '' : 'none';
        if ((hasActiveFilter && visCount > 0) || timeFilter.startsWith(yGrp.getAttribute('data-blog-year-group') || '')) yGrp.setAttribute('open', '');
      });

      wb.querySelectorAll('[data-blog-time-filter]').forEach((btn) => btn.classList.toggle('is-active', btn.getAttribute('data-blog-time-filter') === timeFilter));
      wb.querySelectorAll('[data-blog-month-group]').forEach((grp) => {
        const isMatch = grp.getAttribute('data-blog-month-group') === timeFilter;
        grp.classList.toggle('is-expanded', isMatch);
        if (isMatch) grp.setAttribute('open', '');
      });
      wb.querySelectorAll('[data-blog-sort]').forEach((btn) => btn.classList.toggle('is-active', btn.getAttribute('data-blog-sort') === sortOrder));
      wb.querySelectorAll('[data-blog-page-size]').forEach((btn) => btn.classList.toggle('is-active', Number(btn.getAttribute('data-blog-page-size')) === perPage));
      syncBlogFilterPopoversUI(wb, {
        records,
        matchesRecord,
        matchedCount: matched.length,
        timeFilter,
        workFilter,
        visFilter,
        sortOrder,
        qLower,
      });

      const totalItems = items.length;
      wb.classList.toggle('is-zero-notes', totalItems === 0);
      wb.classList.toggle('is-blog-filtered', hasActiveFilter);
      wb.classList.toggle('is-blog-multipage', totalPages > 1);
      const zeroEmptyEl = wb.querySelector('[data-blog-zero-empty]');
      if (zeroEmptyEl) zeroEmptyEl.hidden = totalItems > 0;

      const emptyEl = wb.querySelector('[data-blog-empty]');
      if (emptyEl) emptyEl.hidden = totalItems === 0 || matched.length > 0;

      const paginationEl = wb.querySelector('[data-blog-pagination]');
      if (paginationEl) paginationEl.hidden = matched.length === 0 || totalPages <= 1;

      const stageHeadEl = wb.querySelector('.tp-blog-stage-head');
      if (stageHeadEl) stageHeadEl.hidden = totalItems === 0;

      const sortSwitchEl = wb.querySelector('.tp-blog-sort-switch');
      if (sortSwitchEl) sortSwitchEl.hidden = totalItems === 0;

      const headerWriteEl = wb.querySelector('.tp-blog-stage-head [data-blog-write-btn]');
      if (headerWriteEl) headerWriteEl.hidden = totalItems === 0;

      const statusEl = wb.querySelector('[data-blog-page-status]');
      const tpl = wb.getAttribute('data-blog-page-status-tpl') || 'Page {page} / {totalPages} · {total}';
      const singleTpl = wb.getAttribute('data-blog-single-status-tpl') || '{total}';
      if (statusEl) {
        statusEl.hidden = totalItems === 0;
        statusEl.textContent = totalPages <= 1
          ? singleTpl.replace('{total}', String(matched.length))
          : tpl.replace('{page}', String(currentPage)).replace('{totalPages}', String(totalPages)).replace('{total}', String(matched.length));
      }

      const numsEl = wb.querySelector('[data-blog-page-numbers]');
      if (numsEl) {
        const pages = [];
        if (totalPages <= 7) {
          for (let i = 1; i <= totalPages; i++) pages.push(i);
        } else {
          const set = new Set([1, totalPages, currentPage, currentPage - 1, currentPage + 1]);
          if (currentPage <= 3) { set.add(2); set.add(3); set.add(4); }
          if (currentPage >= totalPages - 2) { set.add(totalPages - 1); set.add(totalPages - 2); set.add(totalPages - 3); }
          const sorted = Array.from(set).filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
          for (let i = 0; i < sorted.length; i++) {
            if (i > 0 && sorted[i] - sorted[i - 1] > 1) pages.push('...');
            pages.push(sorted[i]);
          }
        }
        numsEl.innerHTML = pages.map((p) => {
          if (p === '...') return '<span class="tp-blog-page-ellipsis" aria-hidden="true">…</span>';
          const active = p === currentPage;
          return '<button type="button" class="tp-blog-page-num' + (active ? ' is-active' : '') + '" data-blog-page="' + p + '" aria-current="' + (active ? 'page' : 'false') + '">' + p + '</button>';
        }).join('');
      }

      const prevBtn = wb.querySelector('[data-blog-page-prev]');
      const nextBtn = wb.querySelector('[data-blog-page-next]');
      if (prevBtn) prevBtn.disabled = currentPage <= 1;
      if (nextBtn) nextBtn.disabled = currentPage >= totalPages;

      const jumpInput = wb.querySelector('[data-blog-page-jump]');
      if (jumpInput) { jumpInput.max = String(totalPages); jumpInput.value = String(currentPage); }

      if (opts.syncUrl !== false && typeof history !== 'undefined' && history.replaceState) {
        try {
          const url = new URL(window.location.href);
          if (query.trim()) url.searchParams.set('q', query.trim()); else url.searchParams.delete('q');
          if (timeFilter && timeFilter !== 'all') url.searchParams.set('time', timeFilter); else url.searchParams.delete('time');
          if (sortOrder === 'asc') url.searchParams.set('sort', 'asc'); else url.searchParams.delete('sort');
          if (currentPage > 1) url.searchParams.set('page', String(currentPage)); else url.searchParams.delete('page');
          if (perPage !== 5) url.searchParams.set('perPage', String(perPage)); else url.searchParams.delete('perPage');
          history.replaceState(history.state, '', url.pathname + url.search + url.hash);
          if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
        } catch (error) { console.warn('[touched.page] Client fallback:', error); }
      }
    };
`,
    clicks: {
      blog: `
${renderBlogFilterPopoverClicks()}      const blogDelBtn = e.target.closest('[data-blog-delete-article]');
      if (blogDelBtn) {
        e.preventDefault();
        e.stopPropagation();
        const artId = blogDelBtn.getAttribute('data-blog-delete-article') || '';
        if (!artId) return;
        const wb = blogDelBtn.closest('[data-blog-workbench]');
        fetch('/articles/' + encodeURIComponent(artId) + '/delete', { method: 'POST' }).catch((error) => { console.warn('[touched.page] Request failed:', error); });
        if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
        document.querySelectorAll('[data-blog-item][data-blog-id="' + artId + '"], [data-blog-tree-item="' + artId + '"], article[data-article-id="' + artId + '"]').forEach((el) => el.remove());
        if (wb) {
          const remaining = wb.querySelectorAll('[data-blog-item]').length;
          const headH2 = wb.querySelector('.tp-blog-stage-head h2');
          if (headH2) headH2.textContent = headH2.textContent.replace(/\\(\\d+\\)/, '(' + remaining + ')');
          wb.querySelectorAll('[data-blog-sidebar-count]').forEach((el) => { el.textContent = String(remaining); });
          document.querySelectorAll('[data-profile-article-count]').forEach((el) => { el.textContent = String(remaining); });
          syncBlogWorkbench(wb);
        }
        return;
      }
      const blogSidebarToggle = e.target.closest('[data-blog-sidebar-toggle]');
      if (blogSidebarToggle) {
        const wb = blogSidebarToggle.closest('[data-blog-workbench]');
        if (wb) {
          e.preventDefault();
          const collapsed = wb.classList.toggle('is-sidebar-collapsed');
          if (collapsed) closeBlogFilterPopovers(null, false);
          wb.querySelectorAll('[data-blog-sidebar-toggle]').forEach((btn) => {
            btn.setAttribute('aria-expanded', String(!collapsed));
          });
          return;
        }
      }
      const blogGroupBtn = e.target.closest('[data-blog-group-mode]');
      if (blogGroupBtn) {
        const wb = blogGroupBtn.closest('[data-blog-workbench]');
        if (wb) {
          e.preventDefault();
          const mode = blogGroupBtn.getAttribute('data-blog-group-mode') || 'time';
          wb.querySelectorAll('[data-blog-group-mode]').forEach((b) => {
            const isActive = b.getAttribute('data-blog-group-mode') === mode;
            b.classList.toggle('is-active', isActive);
            b.setAttribute('aria-selected', String(isActive));
          });
          wb.querySelectorAll('[data-blog-groups-panel]').forEach((p) => { p.style.display = p.getAttribute('data-blog-groups-panel') === mode ? '' : 'none'; });
          return;
        }
      }
      const blogTimeBtn = e.target.closest('[data-blog-time-filter]');
      if (blogTimeBtn) {
        const wb = blogTimeBtn.closest('[data-blog-workbench]');
        if (wb) {
          e.preventDefault();
          e.stopPropagation();
          const targetTime = blogTimeBtn.getAttribute('data-blog-time-filter') || 'all';
          const curTime = wb.getAttribute('data-blog-active-time') || 'all';
          const nextTime = targetTime !== 'all' && curTime === targetTime ? 'all' : targetTime;
          syncBlogWorkbench(wb, { time: nextTime, resetPage: true });
          return;
        }
      }
      const blogSortBtn = e.target.closest('[data-blog-sort]');
      if (blogSortBtn) {
        const wb = blogSortBtn.closest('[data-blog-workbench]');
        if (wb) { e.preventDefault(); syncBlogWorkbench(wb, { sort: blogSortBtn.getAttribute('data-blog-sort') || 'desc', resetPage: true }); return; }
      }
      const blogPageBtn = e.target.closest('[data-blog-page]');
      if (blogPageBtn) {
        const wb = blogPageBtn.closest('[data-blog-workbench]');
        if (wb) { e.preventDefault(); e.stopPropagation(); syncBlogWorkbench(wb, { page: Number(blogPageBtn.getAttribute('data-blog-page')) || 1 }); return; }
      }
      const blogPrevBtn = e.target.closest('[data-blog-page-prev]');
      if (blogPrevBtn) {
        const wb = blogPrevBtn.closest('[data-blog-workbench]');
        if (wb && !blogPrevBtn.disabled) { e.preventDefault(); syncBlogWorkbench(wb, { page: Math.max(1, (Number(wb.getAttribute('data-blog-current-page')) || 1) - 1) }); return; }
      }
      const blogNextBtn = e.target.closest('[data-blog-page-next]');
      if (blogNextBtn) {
        const wb = blogNextBtn.closest('[data-blog-workbench]');
        if (wb && !blogNextBtn.disabled) { e.preventDefault(); syncBlogWorkbench(wb, { page: (Number(wb.getAttribute('data-blog-current-page')) || 1) + 1 }); return; }
      }
      const blogSizeBtn = e.target.closest('[data-blog-page-size]');
      if (blogSizeBtn) {
        const wb = blogSizeBtn.closest('[data-blog-workbench]');
        if (wb) { e.preventDefault(); syncBlogWorkbench(wb, { perPage: Number(blogSizeBtn.getAttribute('data-blog-page-size')) || 5, resetPage: true }); return; }
      }
      const blogClearBtn = e.target.closest('[data-blog-search-clear]');
      if (blogClearBtn) {
        const wb = blogClearBtn.closest('[data-blog-workbench]');
        if (wb) { e.preventDefault(); syncBlogWorkbench(wb, { query: '', resetPage: true }); return; }
      }
      const blogResetBtn = e.target.closest('[data-blog-reset]');
      if (blogResetBtn) {
        const wb = blogResetBtn.closest('[data-blog-workbench]');
        if (wb) { e.preventDefault(); syncBlogWorkbench(wb, { query: '', time: 'all', work: 'all', vis: 'all', sort: 'desc', page: 1 }); return; }
      }
      const tocLink = e.target.closest('[data-toc-link]');
      if (tocLink) {
        const targetId = tocLink.getAttribute('data-toc-link');
        const anchorEl = targetId ? document.getElementById(targetId) : null;
        if (anchorEl) {
          e.preventDefault();
          tocClickLockId = targetId || '';
          tocClickLockUntil = Date.now() + 1000;
          tocClickPersistentId = targetId || '';
          document.querySelectorAll('[data-toc-link]').forEach((el) => el.classList.toggle('is-active', el.getAttribute('data-toc-link') === targetId));
          const mobileDrawer = tocLink.closest('details[data-essay-toc-mobile]');
          if (mobileDrawer) mobileDrawer.removeAttribute('open');
          anchorEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          try { history.replaceState(history.state, '', '#' + targetId); } catch (error) { console.warn('[touched.page] Client fallback:', error); }
          return;
        }
      }
      const tocTopBtn = e.target.closest('[data-toc-scroll-top]');
      if (tocTopBtn) {
        e.preventDefault();
        tocClickLockId = '';
        tocClickPersistentId = '';
        tocClickLockUntil = 0;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
`,
    },
    after: `
    document.addEventListener('input', (e) => {
      const t = e.target;
      if (t instanceof HTMLElement && t.matches('input[data-blog-search]')) {
        const wb = t.closest('[data-blog-workbench]');
        if (wb) syncBlogWorkbench(wb, { query: t.value, resetPage: true });
      }
    });
    document.addEventListener('change', (e) => {
      const t = e.target;
      if (!(t instanceof HTMLElement)) return;
      const wb = t.closest('[data-blog-workbench]');
      if (!wb) return;
      if (t.matches('[data-blog-page-jump]')) syncBlogWorkbench(wb, { page: Number(t.value) || 1 });
    });
${renderBlogFilterPopoverAfter()}    document.addEventListener('keydown', (e) => {
      const t = e.target;
      if (e.key === 'Enter' && t instanceof HTMLElement && t.matches('[data-blog-page-jump]')) {
        e.preventDefault();
        const wb = t.closest('[data-blog-workbench]');
        if (wb) syncBlogWorkbench(wb, { page: Number(t.value) || 1 });
      }
    });
    let tocClickLockId = '';
    let tocClickPersistentId = '';
    let tocClickLockUntil = 0;
    const clearTocClickLock = () => {
      tocClickLockId = '';
      tocClickPersistentId = '';
      tocClickLockUntil = 0;
    };
    window.addEventListener('wheel', clearTocClickLock, { passive: true });
    window.addEventListener('touchmove', clearTocClickLock, { passive: true });
    const syncEssayTocScrollSpy = () => {
      const tocSidebar = document.querySelector('[data-essay-toc]');
      if (!tocSidebar) return;
      const bodyEl = document.querySelector('[data-essay-body]');
      const progressEl = tocSidebar.querySelector('[data-toc-progress]');
      const docEl = document.documentElement;
      const maxScroll = Math.max(0, (docEl ? docEl.scrollHeight : 0) - window.innerHeight);
      const atBottom = maxScroll > 4 && window.scrollY >= maxScroll - 8;
      let pct = 0;
      if (bodyEl && progressEl) {
        const rect = bodyEl.getBoundingClientRect();
        const span = Math.max(1, rect.height - window.innerHeight * 0.5);
        const passed = -rect.top + window.innerHeight * 0.25;
        pct = atBottom ? 100 : (rect.top > window.innerHeight * 0.25 ? 0 : Math.min(100, Math.max(0, Math.round((passed / span) * 100))));
        progressEl.textContent = pct + '%';
      }
      const anchors = Array.from(document.querySelectorAll('[data-toc-anchor]'));
      const commentsPillActive = Boolean(document.querySelector('.header-space-tabs [data-article-section-link="comments"].is-active'));
      const tocCommentsLink = tocSidebar.querySelector('.essay-toc-comments-link');
      if (tocCommentsLink) tocCommentsLink.classList.toggle('is-active', commentsPillActive);
      if (anchors.length > 0) {
        if (commentsPillActive) {
          document.querySelectorAll('[data-toc-link]').forEach((link) => link.classList.remove('is-active'));
          return;
        }
        if (window.scrollY <= 8 && Date.now() >= tocClickLockUntil) {
          tocClickPersistentId = '';
        }
        let activeId = '';
        if (tocClickLockId && Date.now() < tocClickLockUntil) {
          activeId = tocClickLockId;
        } else if (tocClickPersistentId && (atBottom || maxScroll <= 8)) {
          activeId = tocClickPersistentId;
        } else if (atBottom || (pct >= 100 && window.scrollY > 4)) {
          activeId = anchors[anchors.length - 1].getAttribute('data-toc-anchor') || '';
        } else {
          const threshold = window.innerHeight * 0.28;
          activeId = anchors[0].getAttribute('data-toc-anchor') || '';
          for (const a of anchors) {
            if (a.getBoundingClientRect().top <= threshold) activeId = a.getAttribute('data-toc-anchor') || activeId;
          }
        }
        document.querySelectorAll('[data-toc-link]').forEach((link) => link.classList.toggle('is-active', link.getAttribute('data-toc-link') === activeId));
      }
    };
    window.addEventListener('scroll', syncEssayTocScrollSpy, { passive: true });
    const initBlogWorkbenchMount = () => {
      document.querySelectorAll('[data-blog-workbench]').forEach((wb) => {
        const inp = wb.querySelector('input[data-blog-search]');
        const activeTime = wb.getAttribute('data-blog-active-time') || 'all';
        const sortOrder = wb.getAttribute('data-blog-sort-order') || 'desc';
        if ((inp && inp.value.trim()) || activeTime !== 'all' || sortOrder === 'asc') {
          syncBlogWorkbench(wb, { syncUrl: false });
        }
      });
    };
    if (typeof tpDeferInitToMount === 'undefined') { syncEssayTocScrollSpy(); initBlogWorkbenchMount(); }
`,
  };
}
