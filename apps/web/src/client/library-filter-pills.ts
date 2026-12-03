import { renderLibraryMobileFilterClicks, renderLibraryMobileFilterSetup } from './library-mobile-filter.js';

export function renderLibraryFilterPillsSetup(): string {
  return `    const getStudyTopicsData = () => {
      const holder = document.querySelector('.pn-workbench[data-study-topics]') || document.querySelector('[data-study-topics]');
      if (!holder) return [];
      try {
        const parsed = JSON.parse(holder.getAttribute('data-study-topics') || '[]');
        return Array.isArray(parsed) ? parsed : [];
      } catch (error) {
        console.warn('[touched.page] Parse study topics failed:', error);
        return [];
      }
    };
    const syncActiveTopicMenuShortcut = (scope, topic) => {
      const selector = scope
        ? '[data-edit-active-topic][data-edit-topic-scope="' + scope + '"]'
        : '[data-edit-active-topic]';
      document.querySelectorAll(selector).forEach((link) => {
        const labelEl = link.querySelector('[data-edit-active-topic-label]') || link;
        if (topic && topic.id) {
          const base = link.getAttribute('data-edit-topic-base') || '';
          const tpl = link.getAttribute('data-edit-topic-tpl') || 'Edit "{title}"';
          const text = tpl.replace('{title}', String(topic.title || ''));
          link.setAttribute('href', base + '/' + encodeURIComponent(topic.id) + '/edit');
          link.setAttribute('title', text);
          labelEl.textContent = text;
          link.hidden = false;
        } else {
          link.setAttribute('href', '#');
          link.removeAttribute('title');
          labelEl.textContent = '';
          link.hidden = true;
        }
      });
    };
    const syncTagScrollFadeAll = () => {
      document.querySelectorAll('.pn-tag-pills-wrap').forEach((wrap) => {
        if (!wrap._tpScrollFadeBound) {
          wrap._tpScrollFadeBound = true;
          wrap.addEventListener('scroll', () => {
            const canScrollDown = wrap.scrollHeight - wrap.clientHeight - wrap.scrollTop > 4;
            wrap.classList.toggle('has-scroll-bottom', canScrollDown);
          }, { passive: true });
        }
        const canScrollDown = wrap.scrollHeight - wrap.clientHeight - wrap.scrollTop > 4;
        wrap.classList.toggle('has-scroll-bottom', canScrollDown);
      });
    };
${renderLibraryMobileFilterSetup()}    const getLibraryFilterPopover = (sidebar) =>
      (sidebar && sidebar._tpLibPop) || document.getElementById('pn-filter-popover') || sidebar?.querySelector('#pn-filter-popover') || null;
    const positionDesktopRightFilterPopover = (pop, sidebar, trigger) => {
      if (!pop || !trigger || !document.body) return;
      if (typeof window !== 'undefined' && typeof window.happyDOM !== 'undefined') return;
      const vw = window.innerWidth || document.documentElement.clientWidth || 1440;
      const vh = window.innerHeight || document.documentElement.clientHeight || 900;
      if (vw <= 768) return;
      const anchorEl = sidebar || trigger.closest('.pn-sidebar') || trigger;
      const anchorRect = anchorEl.getBoundingClientRect();
      const trigRect = trigger.getBoundingClientRect();
      if (anchorRect.width === 0 || trigRect.width === 0) {
        if (typeof restoreGlassPopover === 'function') restoreGlassPopover(pop);
        return;
      }
      if (!pop._tpOwnerParent && pop.parentElement && pop.parentElement !== document.body) pop._tpOwnerParent = pop.parentElement;
      pop._tpOwnerSidebar = anchorEl;
      pop._tpOwnerTrigger = trigger;
      if (pop.parentElement !== document.body) document.body.appendChild(pop);
      pop.classList.add('is-portaled', 'is-desktop-right');
      const gap = 12;
      const availRight = vw - anchorRect.right - gap - 16;
      const popW = Math.min(332, Math.max(280, availRight >= 280 ? 324 : Math.min(324, vw - 24)));
      const left = availRight >= 280 ? Math.round(anchorRect.right + gap) : Math.max(12, Math.round(vw - popW - 12));
      const top = Math.max(72, Math.min(Math.round(trigRect.top - 8), Math.max(72, vh - 260)));
      const maxH = Math.max(240, Math.min(580, vh - top - 20));
      pop.style.position = 'fixed';
      pop.style.left = left + 'px';
      pop.style.right = 'auto';
      pop.style.top = top + 'px';
      pop.style.bottom = 'auto';
      pop.style.width = Math.round(popW) + 'px';
      pop.style.maxWidth = Math.round(vw - 24) + 'px';
      pop.style.maxHeight = Math.round(maxH) + 'px';
      pop.style.zIndex = '420';
    };
    const closeDesktopLibFilterPopover = (restoreFocus) => {
      const sidebar = document.querySelector('.pn-sidebar:not(.tp-blog-time-rail)');
      const pop = getLibraryFilterPopover(sidebar);
      if (!pop || !pop.classList.contains('is-open')) return;
      if (typeof restoreGlassPopover === 'function') restoreGlassPopover(pop);
      else pop.classList.remove('is-open', 'is-portaled', 'is-desktop-right');
      applyLibraryFilters();
      if (restoreFocus) {
        const toggleBtn = sidebar?.querySelector('[data-pn-filter-toggle]') || document.querySelector('[data-pn-filter-toggle]');
        if (toggleBtn && typeof toggleBtn.focus === 'function') toggleBtn.focus();
      }
    };
    const parseLibraryItemData = (item) => {
      const workId = item.getAttribute('data-pn-work-select') || '';
      const title = ((item.getAttribute('data-pn-title') || '') + ' ' + (item.getAttribute('data-pn-full-title') || '') + ' ' + (item.getAttribute('data-pn-aliases') || '')).toLowerCase();
      const titleCompact = title.replace(/\\s+/g, '');
      const cat = item.getAttribute('data-pn-category') || '';
      const tier = item.getAttribute('data-pn-tier') || 'ready';
      const res = item.getAttribute('data-pn-resonance') || 'unseen';
      let tags = [];
      let topics = [];
      try { tags = JSON.parse(item.getAttribute('data-pn-tags') || '[]'); } catch (error) { console.warn('[touched.page] Parse item tags failed:', error); }
      try { topics = JSON.parse(item.getAttribute('data-pn-topics') || '[]'); } catch (error) { console.warn('[touched.page] Parse item topics failed:', error); }
      return { item, workId, title, titleCompact, cat, tier, res, tags, topics };
    };
    const applyLibraryFilters = () => {
      const sidebar = document.querySelector('.pn-sidebar:not(.tp-blog-time-rail)');
      if (!sidebar) return;
      const isOwner = document.querySelector('.pn-workbench')?.getAttribute('data-is-owner') === 'true';
      const searchInput = sidebar.querySelector('[data-pn-search]');
      const clearBtn = sidebar.querySelector('[data-pn-search-clear]');
      const searchVal = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const searchCompact = searchVal.replace(/\\s+/g, '');
      if (clearBtn) clearBtn.hidden = !searchVal;
      const popover = getLibraryFilterPopover(sidebar);
      const filterRoot = popover || sidebar;
      const activeResBtn = filterRoot.querySelector('[data-pn-filter-resonance][aria-pressed="true"]');
      const resVal = activeResBtn ? (activeResBtn.getAttribute('data-pn-filter-resonance') || 'all') : 'all';
      const selectedTiers = Array.from(filterRoot.querySelectorAll('[data-pn-filter-tier][aria-pressed="true"]')).map((el) => el.getAttribute('data-pn-filter-tier') || '').filter(Boolean);
      const selectedCats = Array.from(filterRoot.querySelectorAll('[data-pn-filter-cat][aria-pressed="true"]')).map((el) => el.getAttribute('data-pn-filter-cat') || '').filter(Boolean);
      const selectedTopicEl = filterRoot.querySelector('[data-pn-filter-topic][aria-pressed="true"]');
      const activeTopicId = selectedTopicEl ? (selectedTopicEl.getAttribute('data-pn-filter-topic') || '') : '';
      const selectedTopics = activeTopicId ? [activeTopicId] : [];
      const activeTopic = activeTopicId ? (getStudyTopicsData().find((tp) => tp.id === activeTopicId) || null) : null;
      const activeTopicMap = new Map();
      if (activeTopic && Array.isArray(activeTopic.items)) {
        activeTopic.items.forEach((it, idx) => {
          if (it && it.workId) {
            const sc = Number(it.topicScore || 0);
            activeTopicMap.set(it.workId, { tier: (sc >= 1 && sc <= 5) ? String(sc) : 'ready', order: idx });
          }
        });
      }
      const prevTopicId = sidebar._tpPrevTopicId || '';
      sidebar._tpPrevTopicId = activeTopicId;
      const selectedTags = Array.from(filterRoot.querySelectorAll('[data-pn-filter-tag][aria-pressed="true"]')).map((el) => el.getAttribute('data-pn-filter-tag') || '').filter(Boolean);
      const tagInputVal = (filterRoot.querySelector('[data-pn-filter-tag-input]')?.value || '').trim().toLowerCase();
      const filterCount = selectedTiers.length + selectedCats.length + selectedTopics.length + selectedTags.length + (tagInputVal ? 1 : 0) + (resVal !== 'all' ? 1 : 0);
      const hasSubFilter = Boolean(searchVal || selectedTiers.length || selectedCats.length || selectedTags.length || tagInputVal || resVal !== 'all');
      const hasActiveFilter = Boolean(hasSubFilter || activeTopicId);
      const badge = sidebar.querySelector('[data-pn-filter-count]');
      const trigger = sidebar.querySelector('[data-pn-filter-toggle]');
      const isOpen = Boolean(popover && popover.classList.contains('is-open'));
      syncTagScrollFadeAll();
      if (badge) {
        badge.textContent = String(filterCount);
        badge.hidden = filterCount === 0;
      }
      if (trigger) {
        trigger.classList.toggle('is-active', filterCount > 0 || isOpen);
        trigger.setAttribute('aria-expanded', String(isOpen));
      }
      const rankBtn = sidebar.querySelector('[data-library-view-btn="tiermaker"]');
      if (rankBtn && rankBtn.hasAttribute('data-base-rank-href')) {
        const baseHref = rankBtn.getAttribute('data-base-rank-href') || '';
        rankBtn.setAttribute('href', activeTopicId ? (baseHref + '&topic=' + encodeURIComponent(activeTopicId)) : baseHref);
      }
      filterRoot.querySelectorAll('[data-pn-filter-tier]').forEach((pill) => {
        const tierKey = pill.getAttribute('data-pn-filter-tier') || '';
        const defLbl = pill.getAttribute('data-default-label') || '';
        const nextLbl = (activeTopic && tierKey !== 'ready' && activeTopic.tierLabels && activeTopic.tierLabels[tierKey]) || defLbl;
        const lblEl = pill.querySelector('[data-pn-pill-label]');
        if (lblEl) lblEl.textContent = nextLbl;
      });
      const listPanel = sidebar.querySelector('[data-pn-groups-panel="list"]');
      if (listPanel) {
        const listItemsAll = Array.from(listPanel.querySelectorAll('.pn-list-item'));
        listItemsAll.forEach((it, idx) => {
          if (!it.hasAttribute('data-pn-orig-idx')) it.setAttribute('data-pn-orig-idx', String(idx));
        });
        const parkedBin = listPanel.querySelector('[data-pn-topic-parked]');
        listPanel.querySelectorAll('[data-pn-tier-group]').forEach((wrap) => {
          const tierKey = wrap.getAttribute('data-pn-tier-group') || '';
          const defLbl = wrap.getAttribute('data-default-label') || '';
          const nextLbl = (activeTopic && tierKey !== 'ready' && activeTopic.tierLabels && activeTopic.tierLabels[tierKey]) || defLbl;
          const nameEl = wrap.querySelector('.pn-group-name');
          if (nameEl) nameEl.textContent = nextLbl;
        });
        if (activeTopic) {
          const members = [];
          const nonMembers = [];
          listItemsAll.forEach((it) => {
            const wId = it.getAttribute('data-pn-work-select') || '';
            if (activeTopicMap.has(wId)) members.push(it);
            else nonMembers.push(it);
          });
          members.sort((a, b) => {
            const eA = activeTopicMap.get(a.getAttribute('data-pn-work-select') || '');
            const eB = activeTopicMap.get(b.getAttribute('data-pn-work-select') || '');
            if (eA && eB && eA.order !== eB.order) return eA.order - eB.order;
            return Number(a.getAttribute('data-pn-orig-idx') || 0) - Number(b.getAttribute('data-pn-orig-idx') || 0);
          });
          members.forEach((it) => {
            const entry = activeTopicMap.get(it.getAttribute('data-pn-work-select') || '');
            const targetTier = entry ? entry.tier : 'ready';
            const targetItems = listPanel.querySelector('[data-pn-tier-group="' + targetTier + '"] .pn-group-items');
            if (targetItems) targetItems.appendChild(it);
          });
          if (parkedBin) nonMembers.forEach((it) => parkedBin.appendChild(it));
        } else {
          const restored = [...listItemsAll].sort((a, b) => Number(a.getAttribute('data-pn-orig-idx') || 0) - Number(b.getAttribute('data-pn-orig-idx') || 0));
          restored.forEach((it) => {
            const gTier = it.getAttribute('data-pn-tier') || 'ready';
            const targetItems = listPanel.querySelector('[data-pn-tier-group="' + gTier + '"] .pn-group-items');
            if (targetItems) targetItems.appendChild(it);
          });
        }
      }
      const effectiveTierOf = (d) => {
        if (!activeTopic) return d.tier;
        const entry = activeTopicMap.get(d.workId);
        return entry ? entry.tier : '';
      };
      const matchesItem = (d, skipDim) => {
        if (skipDim !== 'res' && resVal !== 'all' && d.res !== resVal) return false;
        if (skipDim !== 'topic' && activeTopicId && !d.topics.includes(activeTopicId)) return false;
        if (skipDim !== 'tier' && skipDim !== 'topic' && selectedTiers.length && !selectedTiers.includes(effectiveTierOf(d))) return false;
        if (skipDim !== 'cat' && selectedCats.length && !selectedCats.includes(d.cat)) return false;
        if (skipDim !== 'tag' && selectedTags.length && !selectedTags.some((tg) => d.tags.includes(tg))) return false;
        if (skipDim !== 'tag' && tagInputVal && !d.tags.some((tg) => String(tg).toLowerCase().includes(tagInputVal))) return false;
        if (searchVal && !d.title.includes(searchVal) && !(searchCompact && d.titleCompact.includes(searchCompact)) && !d.tags.some((tg) => String(tg).toLowerCase().includes(searchVal))) return false;
        return true;
      };
      const uniqueItems = Array.from((listPanel || sidebar).querySelectorAll('.pn-list-item')).map(parseLibraryItemData);
      const matchedByWorkId = new Map();
      const visibleItems = [];
      uniqueItems.forEach((d) => {
        const ok = matchesItem(d, null);
        d.item.style.display = ok ? '' : 'none';
        if (d.workId) matchedByWorkId.set(d.workId, ok);
        if (ok) visibleItems.push(d.item);
      });
      if (listPanel) {
        sidebar.querySelectorAll('[data-pn-groups-panel="topic"] .pn-list-item, [data-pn-groups-panel="time"] .pn-list-item').forEach((item) => {
          const wId = item.getAttribute('data-pn-work-select') || '';
          const ok = matchedByWorkId.has(wId) ? matchedByWorkId.get(wId) : matchesItem(parseLibraryItemData(item), null);
          item.style.display = ok ? '' : 'none';
        });
      }
      const updateDimensionPills = (selector, attr, skipDim, matcher, filterByTagInput) => {
        const base = uniqueItems.filter((d) => matchesItem(d, skipDim));
        filterRoot.querySelectorAll(selector).forEach((pill) => {
          const val = pill.getAttribute(attr) || '';
          const cnt = base.filter((d) => matcher(d, val)).length;
          const isSel = pill.getAttribute('aria-pressed') === 'true';
          const cntEl = pill.querySelector('[data-pn-pill-count]');
          if (cntEl) cntEl.textContent = String(cnt);
          pill.classList.toggle('is-selected', isSel);
          pill.classList.toggle('is-zero', cnt === 0 && !isSel);
          if (filterByTagInput) {
            pill.hidden = Boolean(tagInputVal && !isSel && !val.toLowerCase().includes(tagInputVal));
          }
        });
      };
      updateDimensionPills('[data-pn-filter-resonance]', 'data-pn-filter-resonance', 'res', (d, val) => (val === 'all' ? true : d.res === val), false);
      updateDimensionPills('[data-pn-filter-tier]', 'data-pn-filter-tier', 'tier', (d, val) => effectiveTierOf(d) === val, false);
      updateDimensionPills('[data-pn-filter-cat]', 'data-pn-filter-cat', 'cat', (d, val) => d.cat === val, false);
      updateDimensionPills('[data-pn-filter-topic]', 'data-pn-filter-topic', 'topic', (d, val) => d.topics.includes(val), false);
      updateDimensionPills('[data-pn-filter-tag]', 'data-pn-filter-tag', 'tag', (d, val) => d.tags.includes(val), true);
      const activeTagSet = new Set(selectedTags);
      document.querySelectorAll('#pn-stage-tags [data-stage-filter-tag]').forEach((el) => {
        const tg = el.getAttribute('data-stage-filter-tag') || '';
        el.classList.toggle('is-active', activeTagSet.has(tg));
      });
      const summaryEl = filterRoot.querySelector('[data-pn-filter-summary]');
      if (summaryEl) {
        const totalVal = summaryEl.getAttribute('data-total') || String(uniqueItems.length);
        const tplAll = summaryEl.getAttribute('data-tpl-all') || 'All {total}';
        const tplActive = summaryEl.getAttribute('data-tpl-active') || '{selected} active · {matched}';
        summaryEl.textContent = filterCount > 0
          ? tplActive.replace('{selected}', String(filterCount)).replace('{matched}', String(visibleItems.length))
          : tplAll.replace('{total}', String(totalVal));
        summaryEl.classList.toggle('is-active', filterCount > 0);
      }
      const resetBtn = filterRoot.querySelector('[data-pn-filter-reset]');
      if (resetBtn) {
        const canReset = filterCount > 0 || Boolean(searchVal) || resVal !== 'all';
        resetBtn.disabled = !canReset;
        resetBtn.classList.toggle('is-active', canReset);
      }
      if (listPanel) {
        listPanel.querySelectorAll('[data-pn-tier-group]').forEach((groupWrap) => {
          const group = groupWrap.querySelector('details.pn-tree-group');
          if (!group) return;
          const items = Array.from(group.querySelectorAll('.pn-list-item'));
          const total = items.length;
          const visibleCount = items.filter((i) => i.style.display !== 'none').length;
          const countEl = group.querySelector('[data-pn-group-count]');
          if (countEl) {
            countEl.textContent = hasSubFilter ? '(' + visibleCount + '/' + total + ')' : '(' + total + ')';
          }
          group.style.display = '';
          if (activeTopic || hasSubFilter) {
            groupWrap.style.display = visibleCount === 0 ? 'none' : '';
            if (visibleCount > 0) group.open = true;
          } else {
            groupWrap.style.display = (!isOwner && total === 0) ? 'none' : '';
            if (prevTopicId && !activeTopicId) {
              group.open = groupWrap.getAttribute('data-default-open') === 'true' && total > 0;
            }
          }
        });
      }
      sidebar.querySelectorAll('[data-pn-groups-panel="topic"] details.pn-tree-group, [data-pn-groups-panel="time"] details.pn-tree-group').forEach((group) => {
        const items = Array.from(group.querySelectorAll('.pn-list-item'));
        const total = items.length;
        const visibleCount = items.filter((i) => i.style.display !== 'none').length;
        const countEl = group.querySelector('[data-pn-group-count]');
        if (countEl) {
          countEl.textContent = hasActiveFilter ? '(' + visibleCount + '/' + total + ')' : '(' + total + ')';
        }
        group.style.display = hasActiveFilter && visibleCount === 0 ? 'none' : '';
      });
      const stageContent = document.querySelector('[data-pn-stage-content]');
      const stageEmpty = document.querySelector('[data-pn-stage-filter-empty]');
      const isSharedEmpty = resVal === 'shared' && visibleItems.length === 0;
      const sidebarSharedEmpty = sidebar.querySelector('[data-pn-sidebar-shared-empty]');
      if (sidebarSharedEmpty) sidebarSharedEmpty.hidden = !isSharedEmpty;
      if (stageContent && stageEmpty) {
        const noMatch = visibleItems.length === 0;
        stageContent.hidden = noMatch;
        stageEmpty.hidden = !noMatch;
        if (noMatch) {
          const msgEl = stageEmpty.querySelector('[data-filter-empty-msg]');
          if (msgEl) {
            msgEl.textContent = isSharedEmpty
              ? (msgEl.getAttribute('data-shared-msg') || msgEl.textContent)
              : (msgEl.getAttribute('data-default-msg') || msgEl.textContent);
          }
          const switchBtn = stageEmpty.querySelector('[data-pn-switch-unseen]');
          if (switchBtn) switchBtn.hidden = !isSharedEmpty;
        } else {
          const curId = document.querySelector('.pn-stage')?.getAttribute('data-current-work-id') || '';
          const curStillVisible = curId && visibleItems.some((i) => i.getAttribute('data-pn-work-select') === curId);
          if (!curStillVisible && typeof selectWorkOnStage === 'function') selectWorkOnStage(visibleItems[0], true);
        }
      }
    };
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const openPop = document.querySelector('#pn-filter-popover.is-open');
      if (!openPop) return;
      e.preventDefault();
      closeDesktopLibFilterPopover(true);
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', () => closeDesktopLibFilterPopover(false), { passive: true });
      window.addEventListener('scroll', (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest('.pn-filter-popover')) return;
        const openPop = document.querySelector('#pn-filter-popover.is-open');
        if (openPop && openPop._tpOwnerTrigger) {
          positionDesktopRightFilterPopover(openPop, openPop._tpOwnerSidebar, openPop._tpOwnerTrigger);
        }
      }, { passive: true, capture: true });
    }
`;
}

export function renderLibraryFilterPillsClicks(): string {
  return `      const popover = document.querySelector('#pn-filter-popover.is-open');
      if (popover && !popover.contains(e.target) && !e.target.closest('[data-pn-filter-toggle]')) {
        closeDesktopLibFilterPopover(false);
      }
      const filterToggle = e.target.closest('[data-pn-filter-toggle]');
      if (filterToggle) {
        e.preventDefault();
        const sidebar = document.querySelector('.pn-sidebar:not(.tp-blog-time-rail)');
        const pop = getLibraryFilterPopover(sidebar);
        if (pop) {
          const willOpen = !pop.classList.contains('is-open');
          if (willOpen) {
            if (sidebar) sidebar._tpLibPop = pop;
            pop.classList.add('is-open');
            positionDesktopRightFilterPopover(pop, sidebar, filterToggle);
            applyLibraryFilters();
          } else {
            closeDesktopLibFilterPopover(false);
          }
        }
        return;
      }
${renderLibraryMobileFilterClicks()}      const resPill = e.target.closest('.pn-filter-pill[data-pn-filter-resonance]');
      if (resPill) {
        e.preventDefault();
        const sidebar = document.querySelector('.pn-sidebar:not(.tp-blog-time-rail)');
        const filterRoot = getLibraryFilterPopover(sidebar) || sidebar;
        const targetRes = resPill.getAttribute('data-pn-filter-resonance') || 'all';
        const wasPressed = resPill.getAttribute('aria-pressed') === 'true';
        const nextRes = targetRes !== 'all' && wasPressed ? 'all' : targetRes;
        if (filterRoot) {
          filterRoot.querySelectorAll('.pn-filter-pill[data-pn-filter-resonance]').forEach((p) => {
            const match = (p.getAttribute('data-pn-filter-resonance') || 'all') === nextRes;
            p.setAttribute('aria-pressed', String(match));
            p.classList.toggle('is-selected', match);
          });
          applyLibraryFilters();
          const firstVis = document.querySelector('[data-pn-groups-panel="list"] .pn-list-item:not([style*="display: none"]):not([style*="display:none"])') || document.querySelector('.pn-sidebar .pn-list-item:not([style*="display: none"]):not([style*="display:none"])');
          if (firstVis) selectWorkOnStage(firstVis);
        }
        return;
      }
      const topicPill = e.target.closest('.pn-filter-pill[data-pn-filter-topic]');
      if (topicPill) {
        e.preventDefault();
        const sidebar = document.querySelector('.pn-sidebar:not(.tp-blog-time-rail)');
        const filterRoot = getLibraryFilterPopover(sidebar) || sidebar;
        const wasPressed = topicPill.getAttribute('aria-pressed') === 'true';
        if (filterRoot) {
          filterRoot.querySelectorAll('.pn-filter-pill[data-pn-filter-topic][aria-pressed="true"], .pn-filter-pill[data-pn-filter-tier][aria-pressed="true"]').forEach((pill) => {
            pill.setAttribute('aria-pressed', 'false');
            pill.classList.remove('is-selected');
          });
        }
        if (!wasPressed) {
          topicPill.setAttribute('aria-pressed', 'true');
          topicPill.classList.add('is-selected');
        }
        applyLibraryFilters();
        return;
      }
      const filterPill = e.target.closest('.pn-filter-pill[data-pn-filter-tier], .pn-filter-pill[data-pn-filter-cat], .pn-filter-pill[data-pn-filter-tag]');
      if (filterPill) {
        e.preventDefault();
        const nextPressed = filterPill.getAttribute('aria-pressed') !== 'true';
        filterPill.setAttribute('aria-pressed', String(nextPressed));
        filterPill.classList.toggle('is-selected', nextPressed);
        applyLibraryFilters();
        return;
      }
      const switchUnseenBtn = e.target.closest('[data-pn-switch-unseen]');
      if (switchUnseenBtn) {
        e.preventDefault();
        const sidebar = document.querySelector('.pn-sidebar:not(.tp-blog-time-rail)');
        const filterRoot = getLibraryFilterPopover(sidebar) || sidebar;
        if (filterRoot) {
          filterRoot.querySelectorAll('.pn-filter-pill[aria-pressed="true"]').forEach((pill) => {
            pill.setAttribute('aria-pressed', 'false');
            pill.classList.remove('is-selected');
          });
          const tagIn = filterRoot.querySelector('[data-pn-filter-tag-input]');
          if (tagIn) tagIn.value = '';
          const searchIn = sidebar?.querySelector('[data-pn-search]');
          if (searchIn) searchIn.value = '';
          filterRoot.querySelectorAll('[data-pn-filter-resonance]').forEach((b) => {
            const match = b.getAttribute('data-pn-filter-resonance') === 'unseen';
            b.setAttribute('aria-pressed', String(match));
            b.classList.toggle('is-selected', match);
          });
          applyLibraryFilters();
        }
        return;
      }
      const filterReset = e.target.closest('[data-pn-filter-reset]');
      if (filterReset) {
        const sidebar = document.querySelector('.pn-sidebar:not(.tp-blog-time-rail)');
        const filterRoot = getLibraryFilterPopover(sidebar) || sidebar;
        if (filterRoot) {
          filterRoot.querySelectorAll('.pn-filter-pill[aria-pressed="true"]').forEach((pill) => {
            pill.setAttribute('aria-pressed', 'false');
            pill.classList.remove('is-selected');
          });
          const tagIn = filterRoot.querySelector('[data-pn-filter-tag-input]');
          if (tagIn) tagIn.value = '';
          const searchIn = sidebar?.querySelector('[data-pn-search]');
          if (searchIn) searchIn.value = '';
          filterRoot.querySelectorAll('[data-pn-filter-resonance]').forEach((b) => {
            const match = b.getAttribute('data-pn-filter-resonance') === 'all';
            b.setAttribute('aria-pressed', String(match));
            b.classList.toggle('is-selected', match);
          });
          applyLibraryFilters();
        }
        return;
      }
`;
}
