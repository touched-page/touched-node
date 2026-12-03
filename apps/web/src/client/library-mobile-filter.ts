export function renderLibraryMobileFilterSetup(): string {
  return `    const ensureMobFilterBackdrop = () => {
      if (typeof window !== 'undefined' && typeof window.happyDOM !== 'undefined') return null;
      if (!document.body) return null;
      let bd = document.querySelector('[data-mob-filter-backdrop]');
      if (!bd) {
        bd = document.createElement('div');
        bd.className = 'tp-mob-filter-backdrop';
        bd.setAttribute('data-mob-filter-backdrop', '');
        bd.hidden = true;
        document.body.appendChild(bd);
      }
      return bd;
    };
    const syncMobFilterBackdrop = () => {
      const bd = document.querySelector('[data-mob-filter-backdrop]');
      if (!bd) return;
      const anyOpen = Boolean(document.querySelector('.tp-mob-filter-popover.is-open'));
      bd.hidden = !anyOpen;
    };
    const syncMobFilterBodyScrollFade = (pop) => {
      if (!pop) return;
      const body = pop.querySelector(':scope > .pn-filter-body') || pop.querySelector('.pn-filter-body');
      if (!body) return;
      if (!body._tpMobScrollFadeBound) {
        body._tpMobScrollFadeBound = true;
        body.addEventListener('scroll', () => {
          const canScrollDown = body.scrollHeight - body.clientHeight - body.scrollTop > 4;
          body.classList.toggle('has-scroll-bottom', canScrollDown);
        }, { passive: true });
      }
      const canScrollDown = body.scrollHeight - body.clientHeight - body.scrollTop > 4;
      body.classList.toggle('has-scroll-bottom', canScrollDown);
    };
    const positionMobileGlassPopover = (pop, trigger, keepScroll) => {
      if (!pop || !trigger || !document.body) return;
      if (typeof window !== 'undefined' && typeof window.happyDOM !== 'undefined') return;
      if (!pop._tpOwnerParent && pop.parentElement && pop.parentElement !== document.body) {
        pop._tpOwnerParent = pop.parentElement;
      }
      pop._tpOwnerTrigger = trigger;
      if (pop.parentElement !== document.body) document.body.appendChild(pop);
      pop.classList.add('is-portaled');
      const rect = trigger.getBoundingClientRect();
      const layoutVh = window.innerHeight || document.documentElement.clientHeight || 700;
      const vv = window.visualViewport;
      const vvHeight = vv && vv.height ? vv.height : layoutVh;
      const vvTop = vv && vv.offsetTop ? vv.offsetTop : 0;
      const keyboardOpen = Boolean(vv && layoutVh - vv.height > 120);
      const bottomReserve = keyboardOpen ? 12 : 82;
      const top = Math.min(
        Math.max(12 + vvTop, Math.round(rect.bottom + 8)),
        Math.max(12 + vvTop, Math.round(vvTop + vvHeight - 200)),
      );
      const maxH = Math.max(160, vvTop + vvHeight - top - bottomReserve);
      pop.style.position = 'fixed';
      pop.style.left = '12px';
      pop.style.right = '12px';
      pop.style.width = 'auto';
      pop.style.maxWidth = 'none';
      pop.style.top = top + 'px';
      pop.style.bottom = 'auto';
      pop.style.maxHeight = Math.round(maxH) + 'px';
      pop.style.zIndex = '420';
      if (!keepScroll) {
        const body = pop.querySelector(':scope > .pn-filter-body') || pop.querySelector('.pn-filter-body');
        if (body) body.scrollTop = 0;
      }
      const bd = ensureMobFilterBackdrop();
      if (bd) bd.hidden = false;
      syncMobFilterBodyScrollFade(pop);
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => syncMobFilterBodyScrollFade(pop));
      }
    };
    const restoreGlassPopover = (pop) => {
      if (!pop) return;
      pop.classList.remove('is-open', 'is-portaled', 'is-desktop-right');
      pop.style.cssText = '';
      const body = pop.querySelector(':scope > .pn-filter-body') || pop.querySelector('.pn-filter-body');
      if (body) body.classList.remove('has-scroll-bottom');
      if (pop._tpOwnerParent && pop.parentElement !== pop._tpOwnerParent) {
        pop._tpOwnerParent.appendChild(pop);
      }
      syncMobFilterBackdrop();
    };
    const closeMobLibFilterPopover = (restoreFocus) => {
      const pop = document.getElementById('pn-mob-lib-filter-popover') || document.querySelector('[data-mob-lib-filter-popover]');
      if (!pop || !pop.classList.contains('is-open')) return;
      restoreGlassPopover(pop);
      applyMobileStreamFilters();
      if (restoreFocus) {
        const trig = document.querySelector('[data-mob-lib-filter-toggle]');
        if (trig && typeof trig.focus === 'function') trig.focus();
      }
    };
    const parseMobileCardData = (card, i) => {
      if (!card.hasAttribute('data-mob-orig-idx')) card.setAttribute('data-mob-orig-idx', String(i));
      const workId = card.getAttribute('data-mob-card-work') || '';
      const cat = card.getAttribute('data-mob-card-cat') || '';
      const globalTier = card.getAttribute('data-mob-global-tier') || card.getAttribute('data-mob-card-tier') || 'ready';
      const res = card.getAttribute('data-mob-card-resonance') || 'unseen';
      let topics = [];
      let tags = [];
      try { topics = JSON.parse(card.getAttribute('data-mob-card-topics') || '[]'); } catch (error) { console.warn('[touched.page] Parse mobile card topics failed:', error); }
      const rawTagsJson = card.getAttribute('data-mob-card-tags-json');
      if (rawTagsJson) {
        try { tags = JSON.parse(rawTagsJson); } catch (error) { console.warn('[touched.page] Parse mobile card tags failed:', error); }
      } else {
        tags = (card.getAttribute('data-mob-card-tags') || '').split(/\\s+/).filter(Boolean);
      }
      const hay = ((card.textContent || '') + ' ' + (card.getAttribute('data-mob-search') || '') + ' ' + (card.getAttribute('data-mob-card-tags') || '') + ' ' + (card.getAttribute('data-mob-card-status') || '')).toLowerCase();
      return { card, workId, cat, globalTier, res, topics, tags, hay, hayCompact: hay.replace(/\\s+/g, '') };
    };
    const applyMobileStreamFilters = () => {
      const pop = document.getElementById('pn-mob-lib-filter-popover') || document.querySelector('[data-mob-lib-filter-popover]');
      const trigger = document.querySelector('[data-mob-lib-filter-toggle]');
      const badge = document.querySelector('[data-mob-lib-filter-count]');
      const searchIn = document.querySelector('[data-mob-lib-search]');
      const clearBtn = document.querySelector('[data-mob-lib-search-clear]');
      const q = (searchIn?.value || '').trim().toLowerCase();
      const qCompact = q.replace(/\\s+/g, '');
      if (clearBtn) clearBtn.hidden = !q;

      const selectedTopicEl = pop?.querySelector('[data-mob-filter-topic][aria-pressed="true"]');
      const activeMobTopicId = selectedTopicEl ? (selectedTopicEl.getAttribute('data-mob-filter-topic') || '') : '';
      const selectedTiers = pop ? Array.from(pop.querySelectorAll('[data-mob-filter-tier][aria-pressed="true"]')).map((el) => el.getAttribute('data-mob-filter-tier') || '').filter(Boolean) : [];
      const selectedCats = pop ? Array.from(pop.querySelectorAll('[data-mob-filter-cat][aria-pressed="true"]')).map((el) => el.getAttribute('data-mob-filter-cat') || '').filter(Boolean) : [];
      const selectedResEl = pop?.querySelector('[data-mob-filter-resonance][aria-pressed="true"]');
      const activeRes = selectedResEl ? (selectedResEl.getAttribute('data-mob-filter-resonance') || '') : '';
      const selectedTags = pop ? Array.from(pop.querySelectorAll('[data-mob-filter-tag][aria-pressed="true"]')).map((el) => el.getAttribute('data-mob-filter-tag') || '').filter(Boolean) : [];
      const tagInputVal = (pop?.querySelector('[data-mob-filter-tag-input]')?.value || '').trim().toLowerCase();

      const mobTopic = activeMobTopicId ? (getStudyTopicsData().find((tp) => tp.id === activeMobTopicId) || null) : null;
      if (typeof syncActiveTopicMenuShortcut === 'function') syncActiveTopicMenuShortcut('mobile', mobTopic);
      const topicItemMap = new Map();
      if (mobTopic && Array.isArray(mobTopic.items)) {
        mobTopic.items.forEach((it, idx) => {
          if (it && it.workId) {
            const sc = Number(it.topicScore || 0);
            topicItemMap.set(it.workId, { item: it, idx, tier: (sc >= 1 && sc <= 5) ? String(sc) : 'ready' });
          }
        });
      }

      const cardsWrap = document.querySelector('.pn-mobile-cards');
      const cards = Array.from(document.querySelectorAll('.pn-mobile-card'));
      let defTierLabels = {};
      if (cardsWrap) {
        try { defTierLabels = JSON.parse(cardsWrap.getAttribute('data-default-tier-labels') || '{}'); } catch (error) { console.warn('[touched.page] Parse mobile tier labels failed:', error); }
      }

      cards.forEach((card, i) => {
        if (!card.hasAttribute('data-mob-orig-idx')) card.setAttribute('data-mob-orig-idx', String(i));
        const badgeEl = card.querySelector('[data-mob-card-tier-label]');
        const noteEl = card.querySelector('[data-mob-card-note]');
        const globalTier = card.getAttribute('data-mob-global-tier') || card.getAttribute('data-mob-card-tier') || 'ready';
        const globalLabel = card.getAttribute('data-mob-global-tier-label') || (badgeEl ? badgeEl.textContent || '' : '');
        const globalNote = card.getAttribute('data-mob-global-note') ?? (noteEl ? noteEl.textContent || '' : '');
        const workId = card.getAttribute('data-mob-card-work') || '';
        if (mobTopic && topicItemMap.has(workId)) {
          const entry = topicItemMap.get(workId);
          const nextTier = entry.tier;
          const nextLabel = nextTier === 'ready'
            ? (defTierLabels.ready || globalLabel)
            : ((mobTopic.tierLabels && mobTopic.tierLabels[nextTier]) || defTierLabels[nextTier] || nextTier);
          if (badgeEl) {
            badgeEl.setAttribute('data-tier', nextTier);
            badgeEl.textContent = nextLabel;
            badgeEl.classList.toggle('is-topic-unrated', nextTier === 'ready');
          }
          if (noteEl) {
            const rawCtx = String(entry.item.contextNote || '').trim();
            const nextNote = rawCtx
              ? (typeof splitReviewQuoteAndBodyClient === 'function' ? splitReviewQuoteAndBodyClient(rawCtx).quote : rawCtx)
              : globalNote;
            noteEl.textContent = nextNote;
          }
        } else {
          if (badgeEl) {
            badgeEl.setAttribute('data-tier', globalTier);
            badgeEl.textContent = globalLabel;
            badgeEl.classList.remove('is-topic-unrated');
          }
          if (noteEl) noteEl.textContent = globalNote;
        }
      });

      if (cardsWrap && cards.length > 1) {
        const mobEmpty = cardsWrap.querySelector('[data-mob-filter-empty]');
        const sorted = [...cards].sort((a, b) => {
          const idxA = Number(a.getAttribute('data-mob-orig-idx') || 0);
          const idxB = Number(b.getAttribute('data-mob-orig-idx') || 0);
          if (!mobTopic) return idxA - idxB;
          const eA = topicItemMap.get(a.getAttribute('data-mob-card-work') || '');
          const eB = topicItemMap.get(b.getAttribute('data-mob-card-work') || '');
          const scA = eA ? (Number(eA.item.topicScore || 0) >= 1 && Number(eA.item.topicScore || 0) <= 5 ? Number(eA.item.topicScore) : 0) : -1;
          const scB = eB ? (Number(eB.item.topicScore || 0) >= 1 && Number(eB.item.topicScore || 0) <= 5 ? Number(eB.item.topicScore) : 0) : -1;
          if (scB !== scA) return scB - scA;
          if (eA && eB && eA.idx !== eB.idx) return eA.idx - eB.idx;
          return idxA - idxB;
        });
        sorted.forEach((c) => {
          if (mobEmpty) cardsWrap.insertBefore(c, mobEmpty);
          else cardsWrap.appendChild(c);
        });
      }

      const parsedCards = cards.map(parseMobileCardData);
      const effectiveTierOf = (d) => {
        if (!mobTopic) return d.globalTier;
        const entry = topicItemMap.get(d.workId);
        return entry ? entry.tier : '';
      };
      const matchesCard = (d, skipDim) => {
        if (skipDim !== 'res' && activeRes && d.res !== activeRes) return false;
        if (skipDim !== 'topic' && activeMobTopicId && !d.topics.includes(activeMobTopicId)) return false;
        if (skipDim !== 'tier' && skipDim !== 'topic' && selectedTiers.length && !selectedTiers.includes(effectiveTierOf(d))) return false;
        if (skipDim !== 'cat' && selectedCats.length && !selectedCats.includes(d.cat)) return false;
        if (skipDim !== 'tag' && selectedTags.length && !selectedTags.some((tg) => d.tags.includes(tg))) return false;
        if (skipDim !== 'tag' && tagInputVal && !d.tags.some((tg) => String(tg).toLowerCase().includes(tagInputVal))) return false;
        if (q && !d.hay.includes(q) && !(qCompact && d.hayCompact.includes(qCompact))) return false;
        return true;
      };

      let visibleCount = 0;
      parsedCards.forEach((d) => {
        const visible = matchesCard(d, null);
        d.card.style.display = visible ? '' : 'none';
        if (visible) visibleCount++;
      });
      const mobEmpty = document.querySelector('[data-mob-filter-empty]');
      if (mobEmpty) {
        mobEmpty.hidden = visibleCount > 0;
        if (visibleCount === 0) {
          const isSharedEmpty = activeRes === 'shared';
          const msgEl = mobEmpty.querySelector('[data-filter-empty-msg]');
          if (msgEl) {
            msgEl.textContent = isSharedEmpty
              ? (msgEl.getAttribute('data-shared-msg') || msgEl.textContent)
              : (msgEl.getAttribute('data-default-msg') || msgEl.textContent);
          }
          const switchBtn = mobEmpty.querySelector('[data-mob-switch-unseen]');
          if (switchBtn) switchBtn.hidden = !isSharedEmpty;
        }
      }

      const filterCount = selectedTiers.length + selectedCats.length + (activeMobTopicId ? 1 : 0) + (activeRes ? 1 : 0) + selectedTags.length + (tagInputVal ? 1 : 0);
      const isOpen = Boolean(pop && pop.classList.contains('is-open'));
      if (badge) {
        badge.textContent = String(filterCount);
        badge.hidden = filterCount === 0;
      }
      if (trigger) {
        trigger.classList.toggle('is-active', filterCount > 0 || isOpen);
        trigger.setAttribute('aria-expanded', String(isOpen));
      }
      if (pop) {
        pop.querySelectorAll('[data-mob-filter-tier]').forEach((pill) => {
          const tierKey = pill.getAttribute('data-mob-filter-tier') || '';
          const defLbl = pill.getAttribute('data-default-label') || '';
          const nextLbl = (mobTopic && tierKey !== 'ready' && mobTopic.tierLabels && mobTopic.tierLabels[tierKey]) || defLbl;
          const lblEl = pill.querySelector('[data-mob-pill-label]');
          if (lblEl) lblEl.textContent = nextLbl;
        });
        const updateMobDimPills = (selector, attr, skipDim, matcher, filterByTagInput) => {
          const base = parsedCards.filter((d) => matchesCard(d, skipDim));
          pop.querySelectorAll(selector).forEach((pill) => {
            const val = pill.getAttribute(attr) || '';
            const cnt = base.filter((d) => matcher(d, val)).length;
            const isSel = pill.getAttribute('aria-pressed') === 'true';
            const cntEl = pill.querySelector('[data-mob-pill-count]');
            if (cntEl) cntEl.textContent = String(cnt);
            pill.classList.toggle('is-selected', isSel);
            pill.classList.toggle('is-zero', cnt === 0 && !isSel);
            if (filterByTagInput) {
              pill.hidden = Boolean(tagInputVal && !isSel && !val.toLowerCase().includes(tagInputVal));
            }
          });
        };
        updateMobDimPills('[data-mob-filter-topic]', 'data-mob-filter-topic', 'topic', (d, val) => d.topics.includes(val), false);
        updateMobDimPills('[data-mob-filter-tier]', 'data-mob-filter-tier', 'tier', (d, val) => effectiveTierOf(d) === val, false);
        updateMobDimPills('[data-mob-filter-cat]', 'data-mob-filter-cat', 'cat', (d, val) => d.cat === val, false);
        updateMobDimPills('[data-mob-filter-resonance]', 'data-mob-filter-resonance', 'res', (d, val) => d.res === val, false);
        updateMobDimPills('[data-mob-filter-tag]', 'data-mob-filter-tag', 'tag', (d, val) => d.tags.includes(val), true);

        const summaryEl = pop.querySelector('[data-mob-lib-filter-summary]');
        if (summaryEl) {
          const totalVal = summaryEl.getAttribute('data-total') || String(parsedCards.length);
          const tplAll = summaryEl.getAttribute('data-tpl-all') || 'All {total}';
          const tplActive = summaryEl.getAttribute('data-tpl-active') || '{selected} active · {matched}';
          summaryEl.textContent = filterCount > 0
            ? tplActive.replace('{selected}', String(filterCount)).replace('{matched}', String(visibleCount))
            : tplAll.replace('{total}', String(totalVal));
          summaryEl.classList.toggle('is-active', filterCount > 0);
        }
        const resetBtn = pop.querySelector('[data-mob-filter-reset]');
        if (resetBtn) {
          const canReset = filterCount > 0 || Boolean(q);
          resetBtn.disabled = !canReset;
          resetBtn.classList.toggle('is-active', canReset);
        }
        if (typeof syncTagScrollFadeAll === 'function') syncTagScrollFadeAll();
        syncMobFilterBodyScrollFade(pop);
      }
    };
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const openMobPop = document.querySelector('[data-mob-lib-filter-popover].is-open');
      if (!openMobPop) return;
      e.preventDefault();
      closeMobLibFilterPopover(true);
    });
    if (typeof window !== 'undefined') {
      let lastMobFilterViewportW = window.innerWidth || 0;
      const syncOpenMobFilterOnViewportChange = () => {
        const curW = window.innerWidth || 0;
        const openMobPop = document.querySelector('[data-mob-lib-filter-popover].is-open');
        if (!openMobPop) {
          lastMobFilterViewportW = curW;
          return;
        }
        if (curW !== lastMobFilterViewportW) {
          lastMobFilterViewportW = curW;
          closeMobLibFilterPopover(false);
          return;
        }
        if (openMobPop._tpOwnerTrigger) {
          positionMobileGlassPopover(openMobPop, openMobPop._tpOwnerTrigger, true);
        }
      };
      window.addEventListener('resize', syncOpenMobFilterOnViewportChange, { passive: true });
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', () => {
          const openMobPop = document.querySelector('[data-mob-lib-filter-popover].is-open');
          if (openMobPop && openMobPop._tpOwnerTrigger) {
            positionMobileGlassPopover(openMobPop, openMobPop._tpOwnerTrigger, true);
          }
        }, { passive: true });
      }
    }
`;
}

export function renderLibraryMobileFilterClicks(): string {
  return `      const openMobLibPop = document.querySelector('[data-mob-lib-filter-popover].is-open');
      if (openMobLibPop && !openMobLibPop.contains(e.target) && !e.target.closest('[data-mob-lib-filter-toggle]')) {
        const hitBackdrop = Boolean(e.target.matches && e.target.matches('[data-mob-filter-backdrop]'));
        closeMobLibFilterPopover(hitBackdrop);
        if (hitBackdrop) return;
      }
      const mobLibToggle = e.target.closest('[data-mob-lib-filter-toggle]');
      if (mobLibToggle) {
        e.preventDefault();
        const pop = document.getElementById('pn-mob-lib-filter-popover') || document.querySelector('[data-mob-lib-filter-popover]');
        if (pop) {
          const willOpen = !pop.classList.contains('is-open');
          if (willOpen) {
            pop.classList.add('is-open');
            positionMobileGlassPopover(pop, mobLibToggle, false);
          } else {
            restoreGlassPopover(pop);
          }
          applyMobileStreamFilters();
          if (willOpen && !pop.contains(document.activeElement) && typeof pop.focus === 'function') {
            pop.focus({ preventScroll: true });
          }
        }
        return;
      }
      const mobTopicPill = e.target.closest('.pn-filter-pill[data-mob-filter-topic]');
      if (mobTopicPill) {
        e.preventDefault();
        const pop = document.getElementById('pn-mob-lib-filter-popover') || document.querySelector('[data-mob-lib-filter-popover]');
        const wasPressed = mobTopicPill.getAttribute('aria-pressed') === 'true';
        if (pop) {
          pop.querySelectorAll('.pn-filter-pill[data-mob-filter-topic][aria-pressed="true"]').forEach((p) => {
            p.setAttribute('aria-pressed', 'false');
            p.classList.remove('is-selected');
          });
          pop.querySelectorAll('.pn-filter-pill[data-mob-filter-tier][aria-pressed="true"]').forEach((p) => {
            p.setAttribute('aria-pressed', 'false');
            p.classList.remove('is-selected');
          });
        }
        if (!wasPressed) {
          mobTopicPill.setAttribute('aria-pressed', 'true');
          mobTopicPill.classList.add('is-selected');
        }
        applyMobileStreamFilters();
        return;
      }
      const mobResPill = e.target.closest('.pn-filter-pill[data-mob-filter-resonance]');
      if (mobResPill) {
        e.preventDefault();
        const pop = document.getElementById('pn-mob-lib-filter-popover') || document.querySelector('[data-mob-lib-filter-popover]');
        const wasPressed = mobResPill.getAttribute('aria-pressed') === 'true';
        if (pop) {
          pop.querySelectorAll('.pn-filter-pill[data-mob-filter-resonance][aria-pressed="true"]').forEach((p) => {
            p.setAttribute('aria-pressed', 'false');
            p.classList.remove('is-selected');
          });
        }
        if (!wasPressed) {
          mobResPill.setAttribute('aria-pressed', 'true');
          mobResPill.classList.add('is-selected');
        }
        applyMobileStreamFilters();
        return;
      }
      const mobMultiPill = e.target.closest('.pn-filter-pill[data-mob-filter-tier], .pn-filter-pill[data-mob-filter-cat], .pn-filter-pill[data-mob-filter-tag]');
      if (mobMultiPill) {
        e.preventDefault();
        const nextPressed = mobMultiPill.getAttribute('aria-pressed') !== 'true';
        mobMultiPill.setAttribute('aria-pressed', String(nextPressed));
        mobMultiPill.classList.toggle('is-selected', nextPressed);
        applyMobileStreamFilters();
        return;
      }
      const mobSwitchUnseen = e.target.closest('[data-mob-switch-unseen]');
      if (mobSwitchUnseen) {
        e.preventDefault();
        const pop = document.getElementById('pn-mob-lib-filter-popover') || document.querySelector('[data-mob-lib-filter-popover]');
        if (pop) {
          pop.querySelectorAll('.pn-filter-pill[aria-pressed="true"]').forEach((p) => {
            p.setAttribute('aria-pressed', 'false');
            p.classList.remove('is-selected');
          });
          const tagIn = pop.querySelector('[data-mob-filter-tag-input]');
          if (tagIn) tagIn.value = '';
          const unseenPill = pop.querySelector('.pn-filter-pill[data-mob-filter-resonance="unseen"]');
          if (unseenPill) {
            unseenPill.setAttribute('aria-pressed', 'true');
            unseenPill.classList.add('is-selected');
          }
        }
        const mobSearch = document.querySelector('[data-mob-lib-search]');
        const mobClear = document.querySelector('[data-mob-lib-search-clear]');
        if (mobSearch) mobSearch.value = '';
        if (mobClear) mobClear.hidden = true;
        applyMobileStreamFilters();
        return;
      }
      const mobFilterReset = e.target.closest('[data-mob-filter-reset]');
      if (mobFilterReset) {
        e.preventDefault();
        const pop = document.getElementById('pn-mob-lib-filter-popover') || document.querySelector('[data-mob-lib-filter-popover]');
        if (pop) {
          pop.querySelectorAll('.pn-filter-pill[aria-pressed="true"]').forEach((p) => {
            p.setAttribute('aria-pressed', 'false');
            p.classList.remove('is-selected');
          });
          const tagIn = pop.querySelector('[data-mob-filter-tag-input]');
          if (tagIn) tagIn.value = '';
        }
        const mobSearch = document.querySelector('[data-mob-lib-search]');
        const mobClear = document.querySelector('[data-mob-lib-search-clear]');
        if (mobSearch) mobSearch.value = '';
        if (mobClear) mobClear.hidden = true;
        applyMobileStreamFilters();
        return;
      }
`;
}
