import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { renderTiermakerShare } from './tiermaker-share.js';
import { renderTiermakerQuickPickerScript } from './tiermaker-quick-picker.js';
import { renderTiermakerHoverScript } from './tiermaker-hover.js';

export function renderTiermakerBoard(config: ClientScriptConfig): ClientScriptParts {
  const i18n = config.i18nStrings || ({} as ClientScriptConfig['i18nStrings']);
  const [rowExpandLabel, rowCollapseLabel, expandAllLabel, collapseAllLabel, globalPoolLabel, candidatePoolLabel] = [
    i18n.rowExpandLabel || '', i18n.rowCollapseLabel || '', i18n.expandAllLabel || '',
    i18n.collapseAllLabel || '', i18n.globalPoolLabel || '', i18n.candidatePoolLabel || '',
  ];
  const share = renderTiermakerShare(config);
  const quickPicker = renderTiermakerQuickPickerScript(config);
  return {
    setup: '',
    clicks: {
      share: `${share.clicks.share}${quickPicker.overlayClicks}      const tmPanel = e.target.closest('[data-library-view-panel="tiermaker"]');
      if (tmPanel) {
        const zoomBtn = e.target.closest('[data-tm-zoom]');
        if (zoomBtn && tmPanel.contains(zoomBtn)) {
          e.preventDefault();
          const dir = zoomBtn.getAttribute('data-tm-zoom');
          const isMobile = window.innerWidth <= 768;
          const steps = isMobile ? [64, 74, 82, 96, 112] : [72, 88, 104, 120, 138, 156];
          const cur = getTmPosterHeight();
          let idx = steps.indexOf(cur);
          if (idx === -1) idx = isMobile ? 2 : 2;
          const nextIdx = Math.max(0, Math.min(steps.length - 1, idx + (dir === 'in' ? 1 : -1)));
          try { localStorage.setItem(isMobile ? 'tp-tm-h-mobile' : 'tp-tm-h-desktop', String(steps[nextIdx])); } catch (error) { console.warn('[touched.page] Client fallback:', error); }
          syncTierExpandButtons();
          return;
        }
        const rowToggle = e.target.closest('[data-tm-row-toggle]');
        if (rowToggle && tmPanel.contains(rowToggle)) {
          e.preventDefault();
          const row = rowToggle.closest('.tm-row');
          if (row) {
            row.classList.toggle('is-expanded');
            syncTierExpandButtons();
          }
          return;
        }
        const expandAllBtn = e.target.closest('[data-tm-expand-all]');
        if (expandAllBtn && tmPanel.contains(expandAllBtn)) {
          e.preventDefault();
          let rows = Array.from(tmPanel.querySelectorAll('.tm-row')).filter((r) => r.style.display !== 'none');
          if (rows.length > 0 && rows.every((r) => !r.hasAttribute('data-tm-has-overflow'))) {
            syncTierExpandButtons();
            rows = Array.from(tmPanel.querySelectorAll('.tm-row')).filter((r) => r.style.display !== 'none');
          }
          const applicableRows = rows.filter((r) => r.getAttribute('data-tm-has-overflow') === 'true' || r.classList.contains('is-expanded'));
          const nextExpanded = !(applicableRows.length > 0 && applicableRows.every((r) => r.classList.contains('is-expanded')));
          rows.forEach((r) => {
            const shouldExpand = nextExpanded && r.getAttribute('data-tm-has-overflow') === 'true';
            r.classList.toggle('is-expanded', shouldExpand);
          });
          syncTierExpandButtons();
          return;
        }
${quickPicker.panelClicks}      }
`,
    },
    submit: `      const resetForm = e.target.closest('[data-tier-sandbox-reset]');
      if (resetForm) {
        e.preventDefault();
        const readyTrack = document.querySelector('[data-tier-dropzone="ready"] .tm-track');
        const boardCards = Array.from(document.querySelectorAll('.tm-board .tm-row .poster-card')).filter((c) => c.style.display !== 'none');
        if (readyTrack && boardCards.length) {
          boardCards.forEach((card) => {
            card.classList.remove('is-tm-selected');
            readyTrack.appendChild(card);
            const badge = card.querySelector('.poster-badge-tr, .poster-tier-corner');
            if (badge) { badge.setAttribute('data-tier', 'ready'); badge.textContent = ${JSON.stringify(config.i18nStrings.savedList)}; }
          });
          Array.from(readyTrack.querySelectorAll('.poster-card')).filter((c) => c.style.display !== 'none').forEach((c, idx) => c.style.setProperty('--stagger-index', String(idx)));
          document.querySelectorAll('[data-tier-dropzone]').forEach((z) => {
            const countEl = z.querySelector('[data-tier-count]');
            const visCount = Array.from(z.querySelectorAll('.poster-card')).filter((c) => c.style.display !== 'none').length;
            if (countEl) countEl.textContent = visCount + ${JSON.stringify(' ' + config.countSuffix)};
          });
          const status = document.querySelector('[data-tier-save-status]');
          if (status) status.textContent = ${JSON.stringify(config.i18nStrings.returnedToPool)};
          document.querySelector('[data-library-view-panel="tiermaker"]')?.setAttribute('data-tm-dirty', 'true');
          syncTierExpandButtons();
        }
        return;
      }
`,
    after: `    const tmMoveState = new Map();
    let tmScopeAbort = null;
    function applyTmScope(topicId) {
      const tmPanel = document.querySelector('[data-library-view-panel="tiermaker"]');
      if (!tmPanel) return;
      if (typeof closeTmQuickPopover === 'function') closeTmQuickPopover();
      const url = new URL(location.href);
      if (topicId) url.searchParams.set('topic', topicId);
      else url.searchParams.delete('topic');
      history.replaceState(history.state, '', url.href);
      if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
      const allCards = Array.from(tmPanel.querySelectorAll('.poster-card'));
      const poolBadge = tmPanel.querySelector('.tm-ready-pool .badge-accent');
      const manageLink = document.getElementById('tm-manage-topic-link');
      const shareTopicBtn = document.getElementById('tm-share-topic-btn');
      const resetTopicInput = tmPanel.querySelector('[data-tier-sandbox-reset] input[name="topic"]');
      if (resetTopicInput) resetTopicInput.value = topicId || '';
      const tierNames = ${JSON.stringify(config.tierNames)};
      const setTierNameLabel = (el, txt) => {
        el.textContent = txt;
        const s = String(txt || '').trim();
        const n = Array.from(s).length;
        el.setAttribute('data-tier-len', /^[A-Za-z0-9]$/.test(s) ? 'letter' : n <= 1 ? '1' : n === 2 ? '2' : n <= 3 ? '3' : 'long');
      };
      if (!topicId) {
        if (manageLink) {
          manageLink.hidden = false;
          manageLink.setAttribute('href', (manageLink.getAttribute('data-base-href') || '') + '/global/edit');
        }
        if (shareTopicBtn) {
          shareTopicBtn.hidden = true;
          shareTopicBtn.setAttribute('data-copy-topic-url', '');
        }
        if (poolBadge) poolBadge.textContent = ${JSON.stringify(globalPoolLabel)};
        tmPanel.querySelectorAll('.tm-row[data-tier]').forEach((row) => {
          const nameEl = row.querySelector('.tm-tier-name');
          if (nameEl) setTierNameLabel(nameEl, nameEl.getAttribute('data-default-label') || '');
        });
        allCards.forEach((card) => {
          const gTier = card.getAttribute('data-global-tier') || 'ready';
          const track = tmPanel.querySelector('[data-tier-dropzone="' + gTier + '"] .tm-track');
          if (track) {
            card.style.display = '';
            track.appendChild(card);
          } else {
            card.style.display = 'none';
          }
          const badge = card.querySelector('.poster-badge-tr, .poster-tier-corner');
          if (badge && tierNames[gTier]) {
            badge.setAttribute('data-tier', gTier);
            badge.textContent = tierNames[gTier];
          }
        });
      } else {
        if (poolBadge) poolBadge.textContent = ${JSON.stringify(candidatePoolLabel)};
        let topics = [];
        try { topics = JSON.parse(tmPanel.getAttribute('data-study-topics') || document.querySelector('[data-study-topics]')?.getAttribute('data-study-topics') || '[]'); } catch (error) { console.warn('[touched.page] Client fallback:', error); }
        const tp = topics.find((t) => t.id === topicId || t.title === topicId);
        if (manageLink && tp) {
          manageLink.hidden = false;
          manageLink.setAttribute('href', (manageLink.getAttribute('data-base-href') || '') + '/' + encodeURIComponent(tp.id) + '/edit');
        }
        if (shareTopicBtn && tp) {
          shareTopicBtn.hidden = false;
          shareTopicBtn.setAttribute('data-copy-topic-url', '/t/' + encodeURIComponent(tp.id));
        }
        tmPanel.querySelectorAll('.tm-row[data-tier]').forEach((row) => {
          const tierKey = row.getAttribute('data-tier') || '';
          const nameEl = row.querySelector('.tm-tier-name');
          if (nameEl) {
            const defLbl = nameEl.getAttribute('data-default-label') || '';
            setTierNameLabel(nameEl, (tp?.tierLabels && tp.tierLabels[tierKey]) || defLbl);
          }
        });
        const itemMap = new Map((tp?.items || []).map((i) => [i.workId, Number(i.topicScore ?? 0)]));
        allCards.forEach((card) => {
          const wId = card.getAttribute('data-work-id') || '';
          if (!itemMap.has(wId)) {
            card.style.display = 'none';
          } else {
            const score = itemMap.get(wId);
            const targetZoneKey = (score >= 1 && score <= 5) ? String(score) : 'ready';
            const track = tmPanel.querySelector('[data-tier-dropzone="' + targetZoneKey + '"] .tm-track');
            if (track) {
              card.style.display = '';
              track.appendChild(card);
            } else {
              card.style.display = 'none';
            }
            const badge = card.querySelector('.poster-badge-tr, .poster-tier-corner');
            if (badge) {
              badge.setAttribute('data-tier', targetZoneKey);
              badge.textContent = (tp?.tierLabels && tp.tierLabels[targetZoneKey]) || tierNames[targetZoneKey] || '';
            }
          }
        });
      }
      tmPanel.querySelectorAll('[data-tier-dropzone]').forEach((z) => {
        const countEl = z.querySelector('[data-tier-count]');
        const visibleCards = Array.from(z.querySelectorAll('.poster-card')).filter((c) => c.style.display !== 'none');
        if (countEl) countEl.textContent = visibleCards.length + ${JSON.stringify(' ' + config.countSuffix)};
        if (tmPanel.getAttribute('data-is-owner') === 'false' && z.classList.contains('tm-row')) {
          z.style.display = visibleCards.length === 0 ? 'none' : '';
        }
      });
      syncTierExpandButtons();
    }
    function initTiermakerDom(signal) {
      if (tmScopeAbort) { try { tmScopeAbort.abort(); } catch (error) { console.warn('[touched.page] Scope abort fallback:', error); } tmScopeAbort = null; }
      const ctrl = !signal && typeof AbortController === 'function' ? new AbortController() : null;
      if (ctrl) tmScopeAbort = ctrl;
      const effSignal = signal || ctrl?.signal;
      document.querySelectorAll('[data-library-view-panel="tiermaker"] [data-tier-dropzone] .poster-card').forEach((card) => {
        const z = card.closest('[data-tier-dropzone]');
        if (z && !card.hasAttribute('data-global-tier')) card.setAttribute('data-global-tier', z.getAttribute('data-tier-dropzone') || 'ready');
      });
      const scopeSel = document.querySelector('[data-tm-scope-select]');
      if (scopeSel) {
        scopeSel.addEventListener('change', (e) => {
          if (e.target.value === '__new__') {
            const base = document.getElementById('tm-manage-topic-link')?.getAttribute('data-base-href') || (${JSON.stringify(config.currentUserHandle || '')} ? '/@' + encodeURIComponent(${JSON.stringify(config.currentUserHandle || '')}) + '/topics' : '');
            if (base) location.href = base + '/new';
            return;
          }
          applyTmScope(e.target.value || '');
        }, effSignal ? { signal: effSignal } : undefined);
        try {
          const urlTopic = new URLSearchParams(location.search).get('topic') || '';
          if (urlTopic) {
            const matchOpt = Array.from(scopeSel.options).find((o) => o.value === urlTopic || o.textContent.includes(urlTopic));
            if (matchOpt) scopeSel.value = matchOpt.value;
          }
          if (scopeSel.value) applyTmScope(scopeSel.value);
        } catch (error) { console.warn('[touched.page] Client fallback:', error); }
      }
      syncTierExpandButtons();
    }
    if (typeof tpDeferInitToMount === 'undefined') initTiermakerDom();
    function getTmPosterHeight() {
      const isMobile = window.innerWidth <= 768;
      const key = isMobile ? 'tp-tm-h-mobile' : 'tp-tm-h-desktop';
      const steps = isMobile ? [64, 74, 82, 96, 112] : [72, 88, 104, 120, 138, 156];
      const fallback = isMobile ? 82 : 104;
      try {
        const raw = Number(localStorage.getItem(key));
        if (steps.includes(raw)) return raw;
      } catch (error) { console.warn('[touched.page] Client fallback:', error); }
      return fallback;
    }
    function updateTmExpandAllBtn(tmPanel, hasApplicable, allExpanded) {
      const expandAllBtn = tmPanel?.querySelector('[data-tm-expand-all]');
      if (!expandAllBtn) return;
      const nextPressed = Boolean(hasApplicable && allExpanded);
      const nextLabel = nextPressed ? ${JSON.stringify(collapseAllLabel)} : ${JSON.stringify(expandAllLabel)};
      expandAllBtn.hidden = !hasApplicable;
      expandAllBtn.setAttribute('aria-pressed', String(nextPressed));
      expandAllBtn.classList.toggle('is-active', nextPressed);
      expandAllBtn.setAttribute('title', nextLabel);
      expandAllBtn.setAttribute('aria-label', nextLabel);
      const labelEl = expandAllBtn.querySelector('[data-tm-expand-all-label]');
      if (labelEl) labelEl.textContent = nextLabel;
      else if (!expandAllBtn.querySelector('svg')) expandAllBtn.textContent = nextLabel;
    }
    function syncTierExpandButtons() {
      const isMobile = window.innerWidth <= 768;
      const currentHeight = getTmPosterHeight();
      const baseHeight = isMobile ? 82 : 104;
      const tmPanel = document.querySelector('[data-library-view-panel="tiermaker"]');
      const board = tmPanel?.querySelector('.tm-board');
      if (board) board.style.setProperty('--tm-poster-h', currentHeight + 'px');
      const zoomLabel = document.querySelector('[data-tm-zoom-label]');
      if (zoomLabel) zoomLabel.textContent = Math.round((currentHeight / baseHeight) * 100) + '%';
      const cardW = Math.round((currentHeight * 2) / 3);
      const gap = isMobile ? 4 : 6;
      const applicableRows = [];
      (tmPanel ? tmPanel.querySelectorAll('.tm-row') : []).forEach((row) => {
        if (row.style.display === 'none') { row.removeAttribute('data-tm-has-overflow'); return; }
        const track = row.querySelector('.tm-track');
        const trackW = Math.max(200, (track && track.clientWidth ? track.clientWidth : (isMobile ? 280 : 760)) - 12);
        const maxSingleRow = Math.max(3, Math.floor((trackW + gap) / (cardW + gap)));
        const cards = Array.from(row.querySelectorAll('.poster-card')).filter((c) => c.style.display !== 'none');
        const hasOverflow = cards.length > maxSingleRow;
        if (hasOverflow) row.setAttribute('data-tm-has-overflow', 'true');
        else { row.removeAttribute('data-tm-has-overflow'); row.classList.remove('is-expanded'); }
        const rowExpanded = row.classList.contains('is-expanded');
        cards.forEach((c, idx) => c.classList.toggle('is-tm-overflow-hidden', idx >= maxSingleRow && !rowExpanded));
        const btn = row.querySelector('[data-tm-row-toggle]');
        if (btn) {
          btn.hidden = !hasOverflow && !rowExpanded;
          btn.setAttribute('aria-expanded', String(rowExpanded));
          const labelEl = btn.querySelector('[data-tm-row-toggle-label]') || btn;
          labelEl.textContent = rowExpanded ? ${JSON.stringify(rowCollapseLabel)} : ${JSON.stringify(rowExpandLabel)};
        }
        if (hasOverflow || rowExpanded) applicableRows.push(row);
      });
      const allApplicableExpanded = applicableRows.length > 0 && applicableRows.every((r) => r.classList.contains('is-expanded'));
      if (board) board.classList.toggle('is-all-expanded', allApplicableExpanded);
      updateTmExpandAllBtn(tmPanel, applicableRows.length > 0, allApplicableExpanded);
    }
    window.addEventListener('resize', syncTierExpandButtons);
    function moveTierCard(card, zone, before, clientX, moveOpts) {
      const tmWorkbench = document.querySelector('[data-library-view-panel="tiermaker"]');
      if (tmWorkbench?.getAttribute('data-is-owner') === 'false') return;
      if (!card || !zone) return;
      const targetTier = zone.getAttribute('data-tier-dropzone');
      if (!targetTier) return;
      let track = zone.querySelector('.tm-track');
      if (!track && zone.tagName === 'DETAILS') {
        track = document.createElement('div');
        track.className = 'tm-track poster-grid';
        zone.appendChild(track);
      }
      if (!track) track = zone;
      if (zone.tagName === 'DETAILS') zone.open = true;
      const sourceZone = card.closest('[data-tier-dropzone]');
      const badge = card.querySelector('.poster-badge-tr, .poster-tier-corner');
      const tmPanel = tmWorkbench;
      const workId = card.getAttribute('data-work-id');
      const activeTopicId = document.querySelector('[data-tm-scope-select]')?.value || '';
      const scopeKey = (activeTopicId || '__global__') + ':' + workId;
      const fromTierNow = sourceZone?.getAttribute('data-tier-dropzone') || 'ready';
      const fromIndexNow = Math.max(0, Array.from(sourceZone?.querySelectorAll('.poster-card') || []).filter((c) => c.style.display !== 'none').indexOf(card));
      if (!tmMoveState.has(scopeKey)) {
        tmMoveState.set(scopeKey, { seq: 0, committedSeq: 0, committedTier: fromTierNow, committedIndex: fromIndexNow, inFlight: new Set() });
      }
      const st = tmMoveState.get(scopeKey);
      st.seq += 1;
      const mySeq = st.seq;
      if (before && before !== card && before.parentElement === track && typeof clientX === 'number') {
        const bounds = before.getBoundingClientRect();
        track.insertBefore(card, clientX < bounds.left + bounds.width / 2 ? before : before.nextSibling);
      } else if (moveOpts && typeof moveOpts.insertAtIndex === 'number') {
        const siblings = Array.from(track.querySelectorAll('.poster-card')).filter((c) => c !== card && c.style.display !== 'none');
        track.insertBefore(card, siblings[moveOpts.insertAtIndex] || null);
      } else {
        track.appendChild(card);
      }
      card.classList.remove('is-tm-selected');
      const isUndo = Boolean(moveOpts && moveOpts.isUndo);
      const targetIndex = Array.from(track.querySelectorAll('.poster-card')).indexOf(card);
      const tierNames = ${JSON.stringify(config.tierNames)};
      let activeTopicObj = null;
      if (activeTopicId && tmPanel) {
        try {
          const topics = JSON.parse(tmPanel.getAttribute('data-study-topics') || document.querySelector('[data-study-topics]')?.getAttribute('data-study-topics') || '[]');
          activeTopicObj = topics.find((t) => t.id === activeTopicId || t.title === activeTopicId) || null;
        } catch (error) { console.warn('[touched.page] Client fallback:', error); }
      }
      const nextBadgeLabel = (activeTopicObj?.tierLabels && activeTopicObj.tierLabels[targetTier]) || tierNames[targetTier];
      if (badge && nextBadgeLabel) {
        badge.setAttribute('data-tier', targetTier);
        badge.textContent = nextBadgeLabel;
      }
      [sourceZone, zone].forEach((z) => {
        if (!z) return;
        const countEl = z.querySelector('[data-tier-count]');
        const items = Array.from(z.querySelectorAll('.poster-card')).filter((c) => c.style.display !== 'none');
        if (countEl) countEl.textContent = items.length + ${JSON.stringify(' ' + config.countSuffix)};
      });
      syncTierExpandButtons();
      if (workId && targetTier) {
        const statusEl = tmPanel?.querySelector('[data-tier-save-status]');
        if (statusEl) { statusEl.hidden = true; statusEl.textContent = ''; }
        const updateTopicItem = (tier, index) => {
          if (!tmPanel) return;
          const topics = JSON.parse(tmPanel.getAttribute('data-study-topics') || document.querySelector('[data-study-topics]')?.getAttribute('data-study-topics') || '[]');
          const tp = topics.find((t) => t.id === activeTopicId);
          if (!tp) return;
          const item = (tp.items || []).find((i) => i.workId === workId) || { workId };
          tp.items = (tp.items || []).filter((i) => i.workId !== workId);
          tp.items.splice(index, 0, { ...item, topicScore: tier === 'ready' ? 0 : Number(tier) });
          (document.querySelector('.pn-workbench[data-study-topics]') || tmPanel).setAttribute('data-study-topics', JSON.stringify(topics));
        };
        const syncCommittedToModelAndDom = (st) => {
          if (!activeTopicId) card.setAttribute('data-global-tier', st.committedTier);
          else updateTopicItem(st.committedTier, st.committedIndex);
          const curScope = document.querySelector('[data-tm-scope-select]')?.value || '';
          if (curScope === activeTopicId) {
            const committedTrack = tmPanel?.querySelector('[data-tier-dropzone="' + st.committedTier + '"] .tm-track');
            if (committedTrack) {
              const siblings = Array.from(committedTrack.querySelectorAll('.poster-card')).filter((c) => c !== card && c.style.display !== 'none');
              committedTrack.insertBefore(card, siblings[st.committedIndex] || null);
            }
            if (badge) {
              badge.setAttribute('data-tier', st.committedTier);
              badge.textContent = activeTopicObj?.tierLabels?.[st.committedTier] || tierNames[st.committedTier] || '';
            }
            tmPanel?.querySelectorAll('[data-tier-dropzone]').forEach((z) => {
              const countEl = z.querySelector('[data-tier-count]');
              const items = Array.from(z.querySelectorAll('.poster-card')).filter((c) => c.style.display !== 'none');
              if (countEl) countEl.textContent = items.length + ${JSON.stringify(' ' + config.countSuffix)};
            });
            syncTierExpandButtons();
          }
        };
        const onResponse = (response) => {
          st.inFlight.delete(mySeq);
          const hasNewerInFlight = Array.from(st.inFlight).some((s) => s > mySeq);
          if (st.inFlight.size === 0 && typeof window !== 'undefined') window.dispatchEvent(new Event('tp:space-idle'));
          if (response.ok) {
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            if (mySeq > st.committedSeq) {
              st.committedSeq = mySeq;
              st.committedTier = targetTier;
              st.committedIndex = Math.max(0, targetIndex);
            }
            if (mySeq === st.seq) {
              if (statusEl) { statusEl.hidden = true; statusEl.textContent = ''; }
              if (typeof showTmToast === 'function') {
                if (isUndo) {
                  showTmToast(typeof TM_UNDONE_LABEL === 'string' ? TM_UNDONE_LABEL : 'Undone', false);
                } else {
                  tmLastUndo = { workId, fromTier: fromTierNow, fromIndex: fromIndexNow, toTier: targetTier, topicId: activeTopicId };
                  showTmToast(${JSON.stringify(config.i18nStrings?.saved || 'Saved')}, true);
                }
              }
            }
            if (mySeq < st.seq && !hasNewerInFlight && st.committedSeq === mySeq) syncCommittedToModelAndDom(st);
          } else {
            if (mySeq < st.committedSeq || hasNewerInFlight) return;
            syncCommittedToModelAndDom(st);
            if (statusEl) {
              statusEl.textContent = ${JSON.stringify(config.i18nStrings.saveFailed)};
              statusEl.hidden = false;
            }
          }
        };
        st.inFlight.add(mySeq);
        const tierHandle = ${JSON.stringify(config.currentUserHandle || '')};
        if (!tierHandle) {
          onResponse({ ok: false });
          return;
        }
        const tierMoveUrl = '/@' + encodeURIComponent(tierHandle) + '/tier-move';
        if (!activeTopicId) {
          card.setAttribute('data-global-tier', targetTier);
          fetch(tierMoveUrl, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ workId, targetTier, targetIndex }),
          }).then(onResponse).catch(() => onResponse({ ok: false }));
        } else {
          updateTopicItem(targetTier, Math.max(0, targetIndex));
          fetch(tierMoveUrl, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ workId, targetTier, targetIndex, topicId: activeTopicId }),
          }).then(onResponse).catch(() => onResponse({ ok: false }));
        }
      }
    }
    let draggedCard = null;
    document.addEventListener('dragstart', (e) => {
      const tmWorkbench = document.querySelector('[data-library-view-panel="tiermaker"]');
      if (tmWorkbench?.getAttribute('data-is-owner') === 'false') return;
      const card = e.target.closest('.poster-card[draggable="true"]');
      if (!card) return;
      draggedCard = card;
      card.classList.add('is-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', card.getAttribute('data-work-id') || '');
      }
    });
    document.addEventListener('dragend', () => {
      if (draggedCard) draggedCard.classList.remove('is-dragging');
      document.querySelectorAll('[data-tier-dropzone]').forEach((z) => z.classList.remove('is-dragover', 'is-drag-over'));
      draggedCard = null;
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('tp:space-idle'));
    });
    if (typeof window !== 'undefined') {
      window.__tpIsTiermakerBusy = () => Boolean(draggedCard || document.querySelector('[data-library-view-panel="tiermaker"][data-tm-dirty="true"]') || Array.from(tmMoveState.values()).some((st) => st.inFlight && st.inFlight.size > 0));
    }
    document.addEventListener('dragover', (e) => {
      const tmWorkbench = document.querySelector('[data-library-view-panel="tiermaker"]');
      if (tmWorkbench?.getAttribute('data-is-owner') === 'false') return;
      const zone = e.target.closest('[data-tier-dropzone]');
      if (!zone) return;
      e.preventDefault();
      zone.classList.add('is-dragover', 'is-drag-over');
    });
    document.addEventListener('dragleave', (e) => {
      const zone = e.target.closest('[data-tier-dropzone]');
      if (zone && !zone.contains(e.relatedTarget)) {
        zone.classList.remove('is-dragover', 'is-drag-over');
      }
    });
    document.addEventListener('drop', (e) => {
      const tmWorkbench = document.querySelector('[data-library-view-panel="tiermaker"]');
      if (tmWorkbench?.getAttribute('data-is-owner') === 'false') return;
      let zone = e.target.closest('[data-tier-dropzone]');
      if (!zone || !draggedCard) return;
      e.preventDefault();
      zone.classList.remove('is-dragover', 'is-drag-over');
      draggedCard.classList.remove('is-dragging');
      const before = e.target.closest('.poster-card');
      moveTierCard(draggedCard, zone, before, e.clientX);
      draggedCard = null;
    });

${renderTiermakerHoverScript(config)}
${quickPicker.after}
${share.after}`,
  };
}
