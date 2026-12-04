import type { ClientScriptConfig } from './index.js';
import { isStaticRuntimeConfig } from './runtime-config.js';

export function renderTiermakerQuickPickerScript(config: ClientScriptConfig): {
  overlayClicks: string;
  panelClicks: string;
  after: string;
} {
  const undoneLabel = config.i18nStrings?.wave2?.undone || 'Undone';
  const tmUndoneDecl = isStaticRuntimeConfig(config)
    ? `Object.defineProperty(typeof globalThis !== 'undefined' ? globalThis : window, 'TM_UNDONE_LABEL', { configurable: true, get: () => (TP_CFG.i18nStrings?.wave2?.undone || 'Undone') });`
    : `const TM_UNDONE_LABEL = ${JSON.stringify(undoneLabel)};`;
  return {
    overlayClicks: `      const undoBtn = e.target.closest('[data-tm-undo-btn]');
      if (undoBtn) {
        e.preventDefault();
        runTmUndoMove();
        return;
      }
      const quickOpt = e.target.closest('[data-tm-quick-tier]');
      if (quickOpt) {
        e.preventDefault();
        const activeTmPanel = document.querySelector('[data-library-view-panel="tiermaker"]');
        const targetTier = quickOpt.getAttribute('data-tm-quick-tier') || '';
        const card = tmQuickTargetCard;
        closeTmQuickPopover();
        if (activeTmPanel && card && targetTier) {
          const targetZone = activeTmPanel.querySelector('[data-tier-dropzone="' + targetTier + '"]');
          if (targetZone) moveTierCard(card, targetZone, null, null);
        }
        return;
      }
      const quickOpenLink = e.target.closest('[data-tm-quick-open]');
      if (quickOpenLink) {
        closeTmQuickPopover();
        return;
      }
`,
    panelClicks: `        if (tmPanel.getAttribute('data-is-owner') !== 'false') {
          const quickBtn = e.target.closest('[data-tm-quick-trigger]');
          if (quickBtn && tmPanel.contains(quickBtn)) {
            e.preventDefault();
            e.stopPropagation();
            const card = quickBtn.closest('.poster-card');
            if (card) toggleTmQuickPopover(card);
            return;
          }
          const tappedCard = e.target.closest('.poster-card');
          if (tappedCard && tmPanel.contains(tappedCard)) {
            e.preventDefault();
            toggleTmQuickPopover(tappedCard);
            return;
          }
        }
`,
    after: `    let tmToastTimer = null;
    let tmLastUndo = null;
    let tmQuickTargetCard = null;
    function portalTmOverlayToBody(el) {
      if (el && document.body && el.parentElement !== document.body) {
        document.body.appendChild(el);
      }
      return el;
    }
    function getTmQuickPopover() {
      return document.querySelector('[data-tm-quick-popover]');
    }
    function getTmToast() {
      return document.querySelector('[data-tm-toast]');
    }
    portalTmOverlayToBody(getTmQuickPopover());
    portalTmOverlayToBody(getTmToast());
    function showTmToast(message, allowUndo) {
      const toast = portalTmOverlayToBody(getTmToast());
      if (!toast) return;
      const textEl = toast.querySelector('[data-tm-toast-text]');
      const undoEl = toast.querySelector('[data-tm-undo-btn]');
      if (textEl) textEl.textContent = message || '';
      if (undoEl) undoEl.hidden = !allowUndo;
      toast.hidden = false;
      toast.classList.add('is-visible');
      clearTimeout(tmToastTimer);
      tmToastTimer = setTimeout(() => {
        toast.classList.remove('is-visible');
        toast.hidden = true;
      }, 5500);
    }
    function closeTmQuickPopover() {
      const pop = getTmQuickPopover();
      if (!tmQuickTargetCard && (!pop || pop.hidden)) return;
      if (pop) {
        pop.hidden = true;
        pop.classList.remove('is-open');
      }
      document.querySelectorAll('[data-library-view-panel="tiermaker"] .poster-card.is-tm-selected').forEach((c) => c.classList.remove('is-tm-selected'));
      tmQuickTargetCard = null;
    }
    function toggleTmQuickPopover(card) {
      const tmPanel = document.querySelector('[data-library-view-panel="tiermaker"]');
      const pop = portalTmOverlayToBody(getTmQuickPopover());
      if (!tmPanel || !pop || !card) return;
      if (typeof hideTmHoverCard === 'function') hideTmHoverCard();
      if (!pop.hidden && tmQuickTargetCard === card) {
        closeTmQuickPopover();
        return;
      }
      tmPanel.querySelectorAll('.poster-card.is-tm-selected').forEach((c) => c.classList.remove('is-tm-selected'));
      card.classList.add('is-tm-selected');
      tmQuickTargetCard = card;
      const workId = card.getAttribute('data-work-id') || '';
      const curTier = card.closest('[data-tier-dropzone]')?.getAttribute('data-tier-dropzone') || 'ready';
      const titleEl = pop.querySelector('[data-tm-quick-title]');
      const titleNode = card.querySelector('.poster-title');
      let cardTitle = workId;
      if (titleNode) {
        const clone = titleNode.cloneNode(true);
        clone.querySelectorAll('.sr-only').forEach((sr) => sr.remove());
        cardTitle = (clone.textContent || '').trim() || workId;
      }
      if (titleEl) titleEl.textContent = cardTitle;
      const openLink = pop.querySelector('[data-tm-quick-open]');
      if (openLink) openLink.setAttribute('href', '/works/' + encodeURIComponent(workId));
      ['5', '4', '3', '2', '1'].forEach((tierKey) => {
        const rowName = tmPanel.querySelector('.tm-row[data-tier="' + tierKey + '"] .tm-tier-name')?.textContent?.trim();
        const optLbl = pop.querySelector('[data-tm-quick-label="' + tierKey + '"]');
        if (optLbl && rowName) optLbl.textContent = rowName;
      });
      pop.querySelectorAll('[data-tm-quick-tier]').forEach((btn) => {
        const isCur = btn.getAttribute('data-tm-quick-tier') === curTier;
        btn.classList.toggle('is-current', isCur);
        btn.setAttribute('aria-current', isCur ? 'true' : 'false');
      });
      const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
      const vh = window.innerHeight || document.documentElement.clientHeight || 720;
      const pad = 12;
      const gap = 8;
      const safeTop = typeof getTmHoverSafeTop === 'function' ? getTmHoverSafeTop(tmPanel, pad) : pad;
      const popW = Math.min(220, vw - pad * 2);
      pop.style.position = 'fixed';
      pop.style.width = Math.round(popW) + 'px';
      pop.hidden = false;
      pop.classList.add('is-open');
      const rect = card.getBoundingClientRect();
      const popH = Math.ceil(pop.getBoundingClientRect().height || pop.offsetHeight || 270);
      let left;
      let top;
      const fitsRight = rect.right + gap + popW <= vw - pad;
      const fitsLeft = rect.left - gap - popW >= pad;
      if (fitsRight || fitsLeft) {
        left = fitsRight ? rect.right + gap : rect.left - popW - gap;
        top = Math.max(safeTop, Math.min(rect.top, vh - popH - pad));
      } else {
        left = Math.max(pad, Math.min(rect.left + rect.width / 2 - popW / 2, vw - popW - pad));
        const fitsBelow = vh - rect.bottom - pad >= popH + gap;
        const fitsAbove = rect.top - safeTop >= popH + gap;
        top = fitsBelow ? rect.bottom + gap : (fitsAbove ? rect.top - popH - gap : Math.max(safeTop, vh - popH - pad));
      }
      pop.style.left = Math.round(left) + 'px';
      pop.style.top = Math.round(top) + 'px';
    }
    function runTmUndoMove() {
      if (!tmLastUndo) return;
      const snap = tmLastUndo;
      tmLastUndo = null;
      const tmPanel = document.querySelector('[data-library-view-panel="tiermaker"]');
      if (!tmPanel) return;
      const scopeSel = tmPanel.querySelector('[data-tm-scope-select]');
      if (scopeSel && (scopeSel.value || '') !== (snap.topicId || '')) {
        scopeSel.value = snap.topicId || '';
        if (typeof rebuildCustomSelectMenu === 'function') rebuildCustomSelectMenu(scopeSel);
        applyTmScope(snap.topicId || '');
      }
      const card = tmPanel.querySelector('.poster-card[data-work-id="' + snap.workId + '"]');
      const targetZone = tmPanel.querySelector('[data-tier-dropzone="' + snap.fromTier + '"]');
      if (card && targetZone) {
        moveTierCard(card, targetZone, null, null, { isUndo: true, insertAtIndex: snap.fromIndex });
      }
    }
    if (typeof registerDismissiblePopover === 'function') registerDismissiblePopover({
      id: 'tm-quick-picker',
      isOpen: () => { const pop = getTmQuickPopover(); return Boolean(pop && !pop.hidden); },
      contains: (target) => {
        const pop = getTmQuickPopover();
        return Boolean((pop && pop.contains(target)) || (target && target.closest && target.closest('[data-library-view-panel="tiermaker"] .poster-card')));
      },
      close: () => closeTmQuickPopover(),
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest('[data-tm-quick-popover]')) return;
        closeTmQuickPopover();
      }, { passive: true, capture: true });
    }
    ${tmUndoneDecl}
`,
  };
}
