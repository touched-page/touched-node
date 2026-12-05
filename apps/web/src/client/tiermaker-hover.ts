import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderTiermakerHoverScript(config: ClientScriptConfig): string {
  const savedLabel = config.i18nStrings?.savedList || '';
  const savedLabelJs = cfgJs(config, 'TP_CFG.i18nStrings?.savedList || ""', savedLabel);
  return `    let tmHoverCard = null;
    let tmHoveredPoster = null;
    let tmHoverOpenTimer = null;
    let tmHoverWarmUntil = 0;
    const TIER_HOVER_ITEM_SELECTOR = '[data-tier-hover-item], [data-library-view-panel="tiermaker"] .poster-card, [data-topic-tier-board] .tp-topic-tier-card';
    const canDesktopTierHover = (isPointerEvent) => {
      if (typeof window === 'undefined') return false;
      if (typeof window.matchMedia === 'function') {
        try {
          if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) return true;
          if (isPointerEvent && window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches) return true;
          if (
            (window.innerWidth || 1280) > 768 &&
            window.matchMedia('(pointer: none)').matches &&
            !window.matchMedia('(pointer: coarse)').matches
          ) {
            return true;
          }
          return false;
        } catch (error) {
          console.warn('[touched.page] Hover media query fallback:', error);
        }
      }
      return (window.innerWidth || 1280) > 768;
    };
    const clearTmHoverTimer = () => {
      if (tmHoverOpenTimer) {
        clearTimeout(tmHoverOpenTimer);
        tmHoverOpenTimer = null;
      }
    };
    const ensureTmHoverCard = () => {
      if (tmHoverCard && tmHoverCard.isConnected) return tmHoverCard;
      const existing = document.getElementById('tp-tier-hover-card');
      if (existing) {
        tmHoverCard = existing;
        return existing;
      }
      if (!document.body) return null;
      const el = document.createElement('div');
      el.id = 'tp-tier-hover-card';
      el.className = 'tp-tm-hover-card';
      el.setAttribute('data-tm-hover-card', '');
      el.setAttribute('data-tier-hover-card', '');
      el.setAttribute('role', 'tooltip');
      el.hidden = true;
      el.innerHTML =
        '<div class="tp-tm-hover-head"><strong class="tp-tm-hover-title" data-tm-hover-title></strong><span class="tp-tm-hover-tier" data-tm-hover-tier></span></div>' +
        '<div class="tp-tm-hover-meta-row" data-tm-hover-meta-row hidden><span class="tp-tm-hover-meta" data-tm-hover-meta hidden></span><span class="tp-tm-hover-status" data-tm-hover-status hidden></span></div>' +
        '<p class="tp-tm-hover-quote" data-tm-hover-quote hidden></p>';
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
    const hideTmHoverCard = (resetWarm) => {
      clearTmHoverTimer();
      const wasVisible = Boolean(tmHoverCard && !tmHoverCard.hidden);
      if (resetWarm) tmHoverWarmUntil = 0;
      else if (wasVisible) tmHoverWarmUntil = Date.now() + 180;
      if (!tmHoveredPoster && !wasVisible) return;
      tmHoveredPoster = null;
      if (!tmHoverCard) return;
      tmHoverCard.classList.remove('is-visible');
      tmHoverCard.hidden = true;
    };
    const resolveTierHoverPayload = (posterCard, tmPanel) => {
      const attrTitle = (posterCard.getAttribute('data-tier-hover-title') || '').trim();
      let titleText = attrTitle;
      if (!titleText) {
        const titleNode = posterCard.querySelector('.poster-title, .tp-topic-tier-title');
        if (titleNode) {
          const clone = titleNode.cloneNode(true);
          clone.querySelectorAll('.sr-only').forEach((sr) => sr.remove());
          titleText = (clone.textContent || '').trim();
        }
      }
      if (!titleText) titleText = posterCard.getAttribute('data-work-id') || '';

      let tierKey = 'ready';
      let tierLabel = '';
      if (tmPanel) {
        const zone = posterCard.closest('[data-tier-dropzone]');
        tierKey = zone?.getAttribute('data-tier-dropzone') || posterCard.getAttribute('data-global-tier') || 'ready';
        if (tierKey === 'ready') {
          tierLabel = zone?.querySelector('.badge-accent')?.textContent?.trim() || ${savedLabelJs};
        } else {
          const rowName = zone?.querySelector('.tm-tier-name')?.textContent?.trim();
          const badgeText = posterCard.querySelector('.poster-badge-tr, .poster-tier-corner')?.textContent?.trim();
          tierLabel = rowName || badgeText || ${savedLabelJs};
        }
      } else {
        const topicRow = posterCard.closest('.tp-topic-tier-row[data-tier]');
        tierKey = posterCard.getAttribute('data-tier-hover-tier') || topicRow?.getAttribute('data-tier') || 'ready';
        tierLabel = posterCard.getAttribute('data-tier-hover-tier-label') || topicRow?.querySelector('.tm-tier-name')?.textContent?.trim() || ${savedLabelJs};
      }

      const metaText = (posterCard.getAttribute('data-tier-hover-meta') || '').trim();
      const statusText = (posterCard.getAttribute('data-tier-hover-status') || '').trim();
      let quoteText = (posterCard.getAttribute('data-tier-hover-note') || posterCard.querySelector('.poster-hover-quote')?.textContent || '').trim();

      if (tmPanel) {
        const activeTopicId = tmPanel.querySelector('[data-tm-scope-select]')?.value || '';
        const workId = posterCard.getAttribute('data-work-id') || '';
        if (activeTopicId && workId) {
          try {
            const rawTopics = tmPanel.getAttribute('data-study-topics') || document.querySelector('[data-study-topics]')?.getAttribute('data-study-topics') || '[]';
            const topics = JSON.parse(rawTopics);
            const tp = Array.isArray(topics) ? topics.find((item) => item && (item.id === activeTopicId || item.title === activeTopicId)) : null;
            const entry = tp && Array.isArray(tp.items) ? tp.items.find((i) => i && i.workId === workId) : null;
            const ctxNote = (entry && typeof entry.contextNote === 'string' ? entry.contextNote : '')
              .replace(/\\r\\n?/g, '\\n')
              .split('\\n')
              .map((line) => line.trim())
              .filter(Boolean)
              .join('\\n');
            if (ctxNote) quoteText = ctxNote;
          } catch (error) {
            console.warn('[touched.page] Topic hover note lookup fallback:', error);
          }
        }
      }

      return { titleText, tierKey, tierLabel, metaText, statusText, quoteText };
    };
    const showTmHoverCard = (posterCard) => {
      if (!posterCard || draggedCard) return;
      if (isAnyTmPickerOpen()) { hideTmHoverCard(true); return; }
      const tmPanel = posterCard.closest('[data-library-view-panel="tiermaker"]');
      if (tmPanel && (tmPanel.hidden || tmPanel.style.display === 'none')) return;
      const topicPanel = posterCard.closest('[data-topic-view-panel="tier"]');
      if (topicPanel && (topicPanel.hidden || topicPanel.style.display === 'none')) return;
      if (!tmPanel && !topicPanel && !posterCard.hasAttribute('data-tier-hover-item')) return;
      const cardEl = ensureTmHoverCard();
      if (!cardEl) return;
      clearTmHoverTimer();
      tmHoveredPoster = posterCard;

      const { titleText, tierKey, tierLabel, metaText, statusText, quoteText } = resolveTierHoverPayload(posterCard, tmPanel);
      const titleOut = cardEl.querySelector('[data-tm-hover-title]');
      const tierOut = cardEl.querySelector('[data-tm-hover-tier]');
      const metaRow = cardEl.querySelector('[data-tm-hover-meta-row]');
      const metaOut = cardEl.querySelector('[data-tm-hover-meta]');
      const statusOut = cardEl.querySelector('[data-tm-hover-status]');
      const quoteOut = cardEl.querySelector('[data-tm-hover-quote]');
      if (titleOut) titleOut.textContent = titleText;
      if (tierOut) {
        tierOut.textContent = tierLabel;
        tierOut.setAttribute('data-tier', tierKey);
        tierOut.hidden = !tierLabel;
      }
      if (metaOut) {
        metaOut.textContent = metaText;
        metaOut.hidden = !metaText;
      }
      if (statusOut) {
        statusOut.textContent = statusText;
        statusOut.hidden = !statusText;
      }
      if (metaRow) metaRow.hidden = !metaText && !statusText;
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
      const rightPad = 14;
      const gap = 12;
      const safeTop = getTmHoverSafeTop(tmPanel, pad);
      const cardW = Math.min(280, Math.ceil(cardRect.width || 240));
      const cardH = Math.ceil(cardRect.height || 96);
      const rightLeft = rect.right + gap;
      const leftLeft = rect.left - gap - cardW;
      const fitsRight = rightLeft + cardW <= vw - rightPad;
      const fitsLeft = leftLeft >= pad;
      let left;
      let top;
      let placement = 'right';
      if (fitsRight || fitsLeft) {
        placement = fitsRight ? 'right' : 'left';
        left = fitsRight ? rightLeft : leftLeft;
        top = Math.max(safeTop, Math.min(rect.top, vh - cardH - pad));
      } else {
        left = Math.max(pad, Math.min(rect.left + rect.width / 2 - cardW / 2, vw - cardW - rightPad));
        const belowTop = rect.bottom + gap;
        const aboveTop = rect.top - gap - cardH;
        if (belowTop + cardH <= vh - pad) {
          top = Math.max(safeTop, belowTop);
          placement = 'bottom';
        } else if (aboveTop >= safeTop) {
          top = aboveTop;
          placement = 'top';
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
    const scheduleTmHoverCard = (posterCard, immediate) => {
      if (!posterCard || draggedCard || isAnyTmPickerOpen()) { hideTmHoverCard(true); return; }
      const isAlreadyOpen = Boolean(tmHoverCard && !tmHoverCard.hidden);
      const isWarm = Date.now() <= tmHoverWarmUntil;
      if (immediate || isAlreadyOpen || isWarm) {
        showTmHoverCard(posterCard);
        return;
      }
      clearTmHoverTimer();
      tmHoveredPoster = posterCard;
      tmHoverOpenTimer = setTimeout(() => {
        tmHoverOpenTimer = null;
        if (tmHoveredPoster === posterCard && !draggedCard && !isAnyTmPickerOpen()) {
          showTmHoverCard(posterCard);
        }
      }, 120);
    };
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') return;
      if (!canDesktopTierHover(true)) return;
      const card = e.target && e.target.closest ? e.target.closest(TIER_HOVER_ITEM_SELECTOR) : null;
      if (!card) {
        if (tmHoveredPoster && (!e.target || !tmHoveredPoster.contains(e.target))) hideTmHoverCard(false);
        return;
      }
      if (card === tmHoveredPoster && (tmHoverOpenTimer || (tmHoverCard && !tmHoverCard.hidden))) return;
      scheduleTmHoverCard(card, false);
    });
    document.addEventListener('pointerout', (e) => {
      if (!tmHoveredPoster) return;
      const card = e.target && e.target.closest ? e.target.closest(TIER_HOVER_ITEM_SELECTOR) : null;
      if (!card || card !== tmHoveredPoster) return;
      if (e.relatedTarget && card.contains(e.relatedTarget)) return;
      hideTmHoverCard(false);
    });
    document.addEventListener('pointerdown', () => {
      if (tmHoveredPoster || tmHoverOpenTimer || (tmHoverCard && !tmHoverCard.hidden)) {
        hideTmHoverCard(true);
      }
    }, { capture: true, passive: true });
    document.addEventListener('focusin', (e) => {
      if (!canDesktopTierHover(false)) return;
      const card = e.target && e.target.closest ? e.target.closest(TIER_HOVER_ITEM_SELECTOR) : null;
      if (card) scheduleTmHoverCard(card, true);
    });
    document.addEventListener('focusout', (e) => {
      if (!tmHoveredPoster) return;
      if (e.relatedTarget && tmHoveredPoster.contains(e.relatedTarget)) return;
      hideTmHoverCard(true);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideTmHoverCard(true);
    });
    document.addEventListener('dragstart', () => hideTmHoverCard(true));
    document.addEventListener('tp:soft-nav:swap', () => hideTmHoverCard(true));
    if (typeof window !== 'undefined') {
      window.addEventListener('tp:soft-nav:swap', () => hideTmHoverCard(true));
      window.addEventListener('scroll', () => hideTmHoverCard(true), { passive: true, capture: true });
      window.addEventListener('resize', () => hideTmHoverCard(true), { passive: true });
    }
`;
}
