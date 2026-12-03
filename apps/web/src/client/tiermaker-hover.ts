import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderTiermakerHoverScript(config: ClientScriptConfig): string {
  const savedLabel = config.i18nStrings?.savedList || '';
  const savedLabelJs = cfgJs(config, 'TP_CFG.i18nStrings?.savedList || ""', savedLabel);
  return `    let tmHoverCard = null;
    let tmHoveredPoster = null;
    const ensureTmHoverCard = () => {
      if (tmHoverCard && tmHoverCard.isConnected) return tmHoverCard;
      if (!document.body) return null;
      const el = document.createElement('div');
      el.className = 'tp-tm-hover-card';
      el.setAttribute('data-tm-hover-card', '');
      el.setAttribute('role', 'tooltip');
      el.hidden = true;
      el.innerHTML = '<div class="tp-tm-hover-head"><strong class="tp-tm-hover-title" data-tm-hover-title></strong><span class="tp-tm-hover-tier" data-tm-hover-tier></span></div><p class="tp-tm-hover-quote" data-tm-hover-quote hidden></p>';
      document.body.appendChild(el);
      tmHoverCard = el;
      return el;
    };
    const isAnyTmPickerOpen = () => {
      const quickPop = document.querySelector('[data-tm-quick-popover]');
      if (quickPop && !quickPop.hidden) return true;
      if (document.querySelector('.tp-custom-select.is-open, .tp-select-popover:not([hidden])')) return true;
      if (document.querySelector('details[data-header-dropdown][open]')) return true;
      return false;
    };
    const getTmHoverSafeTop = (tmPanel, pad) => {
      let safeTop = pad;
      const header = document.querySelector('.site-header');
      if (header) {
        const hr = header.getBoundingClientRect();
        if (hr.height > 0 && hr.bottom > 0) safeTop = Math.max(safeTop, Math.ceil(hr.bottom) + 8);
      }
      const toolbar = tmPanel?.querySelector('[data-tm-toolbar], .tm-toolbar, .section-title-row');
      if (toolbar) {
        const tr = toolbar.getBoundingClientRect();
        if (tr.height > 0 && tr.bottom > 0) safeTop = Math.max(safeTop, Math.ceil(tr.bottom) + 8);
      }
      return safeTop;
    };
    const hideTmHoverCard = () => {
      if (!tmHoveredPoster && (!tmHoverCard || tmHoverCard.hidden)) return;
      tmHoveredPoster = null;
      if (!tmHoverCard) return;
      tmHoverCard.classList.remove('is-visible');
      tmHoverCard.hidden = true;
    };
    const showTmHoverCard = (posterCard) => {
      if (!posterCard || draggedCard) return;
      if (typeof window !== 'undefined' && typeof window.happyDOM !== 'undefined') return;
      if (isAnyTmPickerOpen()) { hideTmHoverCard(); return; }
      const tmPanel = posterCard.closest('[data-library-view-panel="tiermaker"]');
      if (!tmPanel || tmPanel.style.display === 'none') return;
      const cardEl = ensureTmHoverCard();
      if (!cardEl) return;
      tmHoveredPoster = posterCard;
      const titleNode = posterCard.querySelector('.poster-title');
      let titleText = '';
      if (titleNode) {
        const clone = titleNode.cloneNode(true);
        clone.querySelectorAll('.sr-only').forEach((sr) => sr.remove());
        titleText = (clone.textContent || '').trim();
      }
      if (!titleText) titleText = posterCard.getAttribute('data-work-id') || '';
      const zone = posterCard.closest('[data-tier-dropzone]');
      const tierKey = zone?.getAttribute('data-tier-dropzone') || posterCard.getAttribute('data-global-tier') || 'ready';
      const rowName = zone?.querySelector('.tm-tier-name')?.textContent?.trim();
      const badgeText = posterCard.querySelector('.poster-badge-tr, .poster-tier-corner')?.textContent?.trim();
      const tierLabel = rowName || badgeText || ${savedLabelJs};
      const quoteText = (posterCard.querySelector('.poster-hover-quote')?.textContent || '').trim();

      const titleOut = cardEl.querySelector('[data-tm-hover-title]');
      const tierOut = cardEl.querySelector('[data-tm-hover-tier]');
      const quoteOut = cardEl.querySelector('[data-tm-hover-quote]');
      if (titleOut) titleOut.textContent = titleText;
      if (tierOut) {
        tierOut.textContent = tierLabel;
        tierOut.setAttribute('data-tier', tierKey);
      }
      if (quoteOut) {
        quoteOut.textContent = quoteText;
        quoteOut.hidden = !quoteText;
      }
      cardEl.classList.remove('is-visible');
      cardEl.style.left = '0px';
      cardEl.style.top = '0px';
      cardEl.hidden = false;
      const rect = posterCard.getBoundingClientRect();
      const cardRect = cardEl.getBoundingClientRect();
      const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
      const vh = window.innerHeight || document.documentElement.clientHeight || 720;
      const pad = 12;
      const rightPad = 18;
      const gap = 8;
      const safeTop = getTmHoverSafeTop(tmPanel, pad);
      const cardW = Math.min(260, Math.ceil(cardRect.width || 220));
      const cardH = Math.ceil(cardRect.height || 86);
      const aboveTop = rect.top - gap - cardH;
      const belowTop = rect.bottom + gap;
      const fitsAbove = aboveTop >= safeTop;
      const fitsBelow = belowTop + cardH <= vh - pad;
      let left = Math.max(pad, Math.min(rect.left + rect.width / 2 - cardW / 2, vw - cardW - rightPad));
      let top;
      let placement = 'top';
      if (fitsAbove) {
        top = aboveTop;
        placement = 'top';
      } else if (fitsBelow) {
        top = Math.max(safeTop, belowTop);
        placement = 'bottom';
      } else {
        const fitsRight = rect.right + gap + cardW <= vw - rightPad;
        const fitsLeft = rect.left - gap - cardW >= pad;
        if (fitsRight || fitsLeft) {
          left = fitsRight ? rect.right + gap : rect.left - gap - cardW;
          top = Math.max(safeTop, Math.min(rect.top, vh - cardH - pad));
          placement = 'side';
        } else {
          top = Math.max(safeTop, Math.min(belowTop, vh - cardH - pad));
          placement = 'bottom';
        }
      }
      cardEl.setAttribute('data-placement', placement);
      cardEl.style.left = Math.round(left) + 'px';
      cardEl.style.top = Math.round(top) + 'px';
      cardEl.classList.add('is-visible');
    };
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch') return;
      const card = e.target && e.target.closest ? e.target.closest('[data-library-view-panel="tiermaker"] .poster-card') : null;
      if (!card) {
        if (tmHoveredPoster && (!e.target || !tmHoveredPoster.contains(e.target))) hideTmHoverCard();
        return;
      }
      if (card === tmHoveredPoster && tmHoverCard && !tmHoverCard.hidden) return;
      showTmHoverCard(card);
    });
    document.addEventListener('pointerout', (e) => {
      if (!tmHoveredPoster) return;
      const card = e.target && e.target.closest ? e.target.closest('[data-library-view-panel="tiermaker"] .poster-card') : null;
      if (!card || card !== tmHoveredPoster) return;
      if (e.relatedTarget && card.contains(e.relatedTarget)) return;
      hideTmHoverCard();
    });
    document.addEventListener('pointerdown', (e) => {
      if (!tmHoveredPoster && (!tmHoverCard || tmHoverCard.hidden)) return;
      if (e.target && e.target.closest && e.target.closest('.tp-select-trigger, [data-tm-quick-trigger], [data-header-dropdown], [data-library-view-panel="tiermaker"] .poster-card')) {
        hideTmHoverCard();
      }
    }, { capture: true, passive: true });
    document.addEventListener('focusin', (e) => {
      const card = e.target && e.target.closest ? e.target.closest('[data-library-view-panel="tiermaker"] .poster-card') : null;
      if (card) showTmHoverCard(card);
    });
    document.addEventListener('focusout', (e) => {
      if (!tmHoveredPoster) return;
      if (e.relatedTarget && tmHoveredPoster.contains(e.relatedTarget)) return;
      hideTmHoverCard();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideTmHoverCard();
    });
    document.addEventListener('dragstart', hideTmHoverCard);
    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', hideTmHoverCard, { passive: true, capture: true });
      window.addEventListener('resize', hideTmHoverCard, { passive: true });
    }
`;
}
