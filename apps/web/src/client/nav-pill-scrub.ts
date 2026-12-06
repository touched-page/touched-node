/**
 * Unified native-feel drag-to-scrub controller for the centered Liquid-Glass Pill
 * and Mobile bottom floating dock (`.header-space-tabs`).
 *
 * Included inside `initNavGliderMount(signal)` in `nav-glider.ts`.
 * Supports finger-slide scrubbing across BOTH in-page tab switches and `<a>` route /
 * return links (e.g. `库`, `空间`, `发现`), with:
 * - > 6px horizontal engagement threshold (preserving native vertical scroll & quick taps)
 * - 0ms-lag finger tracking + live scrub target illumination + subtle glass tactile polish
 * - HTML5 link-drag (`dragstart`) suppression + `window`-level pointer tracking so thumb
 *   overshoot past the left/right edges of `库` / `媒体` never drops `pointerup`
 * - Vertical drag-off cancellation (> 72px outside the pill) with graceful snap-back
 * - Proactive Soft-Nav prefetch while hovering route links (`window.__tpSoftPrefetch`)
 * - Unsaved-changes guard recovery (snaps glider back if dirty dialog blocks leaving)
 */
export const NAV_PILL_SCRUB_SCRIPT = `        const evOpt = signal ? { signal } : undefined;
        const capOpt = signal ? { capture: true, signal } : true;
        const touchMoveOpt = signal ? { passive: false, signal } : { passive: false };
        const SCRUB_THRESHOLD_PX = 6;
        const SCRUB_VERTICAL_CANCEL_PX = 72;
        let dragPointerId = null;
        let dragStartX = 0;
        let dragStartY = 0;
        let isPillDragging = false;
        let isVerticallyCancelled = false;
        let hasPointerCapture = false;
        let dragHoveredBtn = null;
        let lastPrefetchedBtn = null;
        let dragGliderX = 0;
        let suppressNextPillClick = false;
        let suppressClickTimer = 0;

        const clearScrubVisuals = () => {
          gliderScrubbing = false;
          observedGliderNav.classList.remove('is-scrubbing', 'has-scrub-other');
          const glider = observedGliderNav.querySelector('[data-liquid-glider]');
          if (glider) glider.classList.remove('is-scrubbing');
          observedGliderNav.querySelectorAll('.np-tab-trigger.is-scrub-target').forEach((el) => {
            el.classList.remove('is-scrub-target');
          });
        };

        const setScrubTargetHighlight = (hovered) => {
          const activeBtn = observedGliderNav.querySelector('.np-tab-trigger.is-active');
          observedGliderNav.querySelectorAll('.np-tab-trigger').forEach((el) => {
            el.classList.toggle('is-scrub-target', Boolean(hovered && el === hovered));
          });
          observedGliderNav.classList.toggle('has-scrub-other', Boolean(hovered && activeBtn && hovered !== activeBtn));
        };

        const findTabAtClientX = (clientX, tabs) => {
          if (!tabs.length) return null;
          let closest = tabs[0];
          let bestDist = Infinity;
          for (let i = 0; i < tabs.length; i++) {
            const r = tabs[i].getBoundingClientRect();
            if (clientX >= r.left && clientX <= r.right) return tabs[i];
            const center = (r.left + r.right) * 0.5;
            const dist = Math.abs(clientX - center);
            if (dist < bestDist) { bestDist = dist; closest = tabs[i]; }
          }
          return closest;
        };

        const isOutsideVerticalZone = (clientY, navRect) => {
          if (!navRect || navRect.height <= 0 || typeof clientY !== 'number') return false;
          if (Math.abs(clientY - dragStartY) <= SCRUB_VERTICAL_CANCEL_PX) return false;
          return clientY < navRect.top - SCRUB_VERTICAL_CANCEL_PX || clientY > navRect.bottom + SCRUB_VERTICAL_CANCEL_PX;
        };

        const snapGliderToElement = (targetBtn, animate) => {
          const glider = observedGliderNav.querySelector('[data-liquid-glider]');
          if (!glider || !targetBtn) return null;
          const metrics = measureGliderTarget(observedGliderNav, targetBtn);
          glider.classList.remove('is-stretching', 'is-scrubbing');
          if (animate && !prefersReducedNavMotion()) glider.classList.add('is-animating');
          else glider.classList.remove('is-animating');
          glider.style.opacity = '1';
          glider.style.width = metrics.width + 'px';
          glider.style.transform = 'translate3d(' + metrics.x + 'px, 0, 0)';
          return metrics;
        };

        const isSameUrlLink = (anchor) => {
          const href = anchor && anchor.getAttribute ? anchor.getAttribute('href') : '';
          if (!href) return false;
          try {
            const u = new URL(href, location.href);
            return u.origin === location.origin && u.pathname === location.pathname && u.search === location.search && !u.hash;
          } catch (error) {
            console.warn('[touched.page] Pill scrub URL check skipped:', error);
            return false;
          }
        };

        const activatePillScrubTarget = (targetBtn, lastX) => {
          const reduced = prefersReducedNavMotion();
          if (!targetBtn || targetBtn.classList.contains('is-active') || targetBtn.getAttribute('aria-current') === 'page') {
            syncLiquidGlider(reduced ? null : lastX, { fromScrub: true });
            return;
          }

          const isDedicatedTab = targetBtn.hasAttribute('data-discover-tab-switch')
            || targetBtn.hasAttribute('data-work-edit-tab')
            || targetBtn.hasAttribute('data-ws-studio-tab')
            || targetBtn.hasAttribute('data-article-section-link');
          if (isDedicatedTab) {
            pendingScrubFromX = reduced ? null : lastX;
            try { targetBtn.click(); } finally { pendingScrubFromX = null; }
            if (observedGliderNav.isConnected && !targetBtn.classList.contains('is-active')) {
              syncLiquidGlider(reduced ? null : lastX, { fromScrub: true });
            }
            return;
          }

          const npTarget = targetBtn.getAttribute('data-np-tab-btn');
          const hasMatchingPanel = Boolean(
            npTarget && Array.from(document.querySelectorAll('[data-np-tab-panel]')).some((p) => p.getAttribute('data-np-tab-panel') === npTarget),
          );
          if (hasMatchingPanel) {
            pendingScrubFromX = reduced ? null : lastX;
            try { switchSpaceTab(npTarget); } finally { pendingScrubFromX = null; }
            return;
          }

          if (targetBtn.hasAttribute('href')) {
            const targetMetrics = snapGliderToElement(targetBtn, false);
            const fallbackX = targetMetrics ? targetMetrics.x : lastX;
            targetBtn.click();
            if (!observedGliderNav.isConnected) return;
            const confirmOpen = Boolean(document.getElementById('pn-edit-confirm-dialog')?.hasAttribute('open'));
            const softNavigating = Boolean(window.__tpSoftNav && typeof window.__tpSoftNav.isNavigating === 'function' && window.__tpSoftNav.isNavigating());
            const dirtyBlocked = Boolean(typeof window.__tpHasUnsavedChanges === 'function' && window.__tpHasUnsavedChanges() && !softNavigating);
            if (confirmOpen || dirtyBlocked || (!softNavigating && isSameUrlLink(targetBtn))) {
              syncLiquidGlider(reduced ? null : fallbackX, { fromScrub: true });
            }
            return;
          }

          if (targetBtn.tagName === 'BUTTON') {
            pendingScrubFromX = reduced ? null : lastX;
            try { targetBtn.click(); } finally { pendingScrubFromX = null; }
            if (observedGliderNav.isConnected && !targetBtn.classList.contains('is-active')) {
              syncLiquidGlider(reduced ? null : lastX, { fromScrub: true });
            }
            return;
          }

          syncLiquidGlider(reduced ? null : lastX, { fromScrub: true });
        };

        const releasePillDrag = (ev, commit) => {
          if (dragPointerId === null) return;
          const pid = dragPointerId;
          let wasDragging = isPillDragging;
          let targetBtn = dragHoveredBtn;
          let lastX = dragGliderX;
          const tabs = getVisiblePillTabs();
          const navRect = observedGliderNav.getBoundingClientRect ? observedGliderNav.getBoundingClientRect() : null;
          let cancelledByVertical = isVerticallyCancelled;

          if (commit && ev && typeof ev.clientX === 'number' && tabs.length >= 2) {
            const dx = ev.clientX - dragStartX;
            const dy = typeof ev.clientY === 'number' ? (ev.clientY - dragStartY) : 0;
            if (!wasDragging && Math.abs(dx) > SCRUB_THRESHOLD_PX && Math.abs(dx) >= Math.abs(dy)) {
              wasDragging = true;
            }
            if (wasDragging) {
              cancelledByVertical = isOutsideVerticalZone(ev.clientY, navRect);
              if (!cancelledByVertical) {
                targetBtn = findTabAtClientX(ev.clientX, tabs) || targetBtn;
                if (navRect && targetBtn) {
                  const hoveredRect = targetBtn.getBoundingClientRect();
                  const firstRect = tabs[0].getBoundingClientRect();
                  const lastRect = tabs[tabs.length - 1].getBoundingClientRect();
                  const bLeft = observedGliderNav.clientLeft || 0;
                  const minX = firstRect.left - navRect.left - bLeft;
                  const maxX = Math.max(minX, (lastRect.right - navRect.left - bLeft) - hoveredRect.width);
                  const rawX = (ev.clientX - navRect.left - bLeft) - hoveredRect.width * 0.5;
                  lastX = Math.max(minX, Math.min(maxX, rawX));
                }
              }
            }
          }

          dragPointerId = null;
          isPillDragging = false;
          isVerticallyCancelled = false;
          dragHoveredBtn = null;
          lastPrefetchedBtn = null;
          if (hasPointerCapture && observedGliderNav.releasePointerCapture) {
            try { observedGliderNav.releasePointerCapture(pid); } catch (error) { console.warn('[touched.page] Pill pointer capture release fallback:', error); }
          }
          hasPointerCapture = false;
          clearScrubVisuals();
          if (!wasDragging) return;

          suppressNextPillClick = true;
          if (suppressClickTimer) clearTimeout(suppressClickTimer);
          suppressClickTimer = setTimeout(() => { suppressClickTimer = 0; suppressNextPillClick = false; }, 380);

          if (commit && !cancelledByVertical && targetBtn) {
            activatePillScrubTarget(targetBtn, lastX);
          } else {
            syncLiquidGlider(prefersReducedNavMotion() ? null : lastX, { fromScrub: true });
          }
        };

        observedGliderNav.addEventListener('dragstart', (ev) => {
          ev.preventDefault();
        }, evOpt);

        observedGliderNav.addEventListener('click', (ev) => {
          if (suppressNextPillClick && ev.isTrusted) {
            suppressNextPillClick = false;
            if (suppressClickTimer) { clearTimeout(suppressClickTimer); suppressClickTimer = 0; }
            ev.preventDefault();
            ev.stopPropagation();
          }
        }, capOpt);

        observedGliderNav.addEventListener('pointerdown', (ev) => {
          if (dragPointerId !== null) return;
          if (ev.pointerType === 'mouse' && typeof ev.button === 'number' && ev.button !== 0) return;
          suppressNextPillClick = false;
          if (suppressClickTimer) { clearTimeout(suppressClickTimer); suppressClickTimer = 0; }
          const tabs = getVisiblePillTabs();
          if (tabs.length < 2) return;
          dragPointerId = ev.pointerId;
          dragStartX = typeof ev.clientX === 'number' ? ev.clientX : 0;
          dragStartY = typeof ev.clientY === 'number' ? ev.clientY : 0;
          isPillDragging = false;
          isVerticallyCancelled = false;
          hasPointerCapture = false;
          dragHoveredBtn = findTabAtClientX(dragStartX, tabs);
          lastPrefetchedBtn = null;
          const activeBtn = observedGliderNav.querySelector('.np-tab-trigger.is-active');
          dragGliderX = activeBtn ? measureGliderTarget(observedGliderNav, activeBtn).x : 0;
        }, evOpt);

        window.addEventListener('touchmove', (ev) => {
          if (isPillDragging && ev.cancelable) ev.preventDefault();
        }, touchMoveOpt);

        window.addEventListener('pointermove', (ev) => {
          if (dragPointerId === null || ev.pointerId !== dragPointerId) return;
          if (!observedGliderNav.isConnected) {
            dragPointerId = null;
            isPillDragging = false;
            clearScrubVisuals();
            return;
          }
          const tabs = getVisiblePillTabs();
          const glider = observedGliderNav.querySelector('[data-liquid-glider]');
          if (tabs.length < 2 || !glider) return;

          const dx = ev.clientX - dragStartX;
          const dy = typeof ev.clientY === 'number' ? (ev.clientY - dragStartY) : 0;
          if (!isPillDragging) {
            if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx) * 1.25) {
              dragPointerId = null;
              dragHoveredBtn = null;
              return;
            }
            if (Math.abs(dx) <= SCRUB_THRESHOLD_PX || Math.abs(dx) < Math.abs(dy)) return;
            isPillDragging = true;
            gliderScrubbing = true;
            observedGliderNav.classList.add('is-scrubbing');
            glider.classList.add('is-scrubbing');
            if (typeof window.__tpCancelPillMorph === 'function') window.__tpCancelPillMorph();
            if (observedGliderNav.setPointerCapture) {
              try { observedGliderNav.setPointerCapture(ev.pointerId); hasPointerCapture = true; } catch (error) { console.warn('[touched.page] Pill pointer capture fallback:', error); }
            }
          }

          const navRect = observedGliderNav.getBoundingClientRect();
          if (isOutsideVerticalZone(ev.clientY, navRect)) {
            if (!isVerticallyCancelled) {
              isVerticallyCancelled = true;
              setScrubTargetHighlight(null);
              const activeBtn = observedGliderNav.querySelector('.np-tab-trigger.is-active');
              if (activeBtn) {
                const activeMetrics = snapGliderToElement(activeBtn, true);
                if (activeMetrics) dragGliderX = activeMetrics.x;
              }
            }
            return;
          }

          isVerticallyCancelled = false;
          const hovered = findTabAtClientX(ev.clientX, tabs);
          dragHoveredBtn = hovered;
          setScrubTargetHighlight(hovered);

          if (hovered && hovered !== lastPrefetchedBtn && !hovered.classList.contains('is-active') && hovered.hasAttribute('href')) {
            lastPrefetchedBtn = hovered;
            if (typeof window.__tpSoftPrefetch === 'function') window.__tpSoftPrefetch(hovered);
          }

          const hoveredRect = hovered ? hovered.getBoundingClientRect() : tabs[0].getBoundingClientRect();
          const firstRect = tabs[0].getBoundingClientRect();
          const lastRect = tabs[tabs.length - 1].getBoundingClientRect();
          const bLeft = observedGliderNav.clientLeft || 0;
          const minX = firstRect.left - navRect.left - bLeft;
          const maxX = Math.max(minX, (lastRect.right - navRect.left - bLeft) - hoveredRect.width);
          const rawX = (ev.clientX - navRect.left - bLeft) - hoveredRect.width * 0.5;
          dragGliderX = Math.max(minX, Math.min(maxX, rawX));
          glider.classList.remove('is-animating', 'is-stretching');
          glider.classList.add('is-scrubbing');
          glider.style.opacity = '1';
          glider.style.width = hoveredRect.width + 'px';
          glider.style.transform = 'translate3d(' + dragGliderX + 'px, 0, 0)';
        }, evOpt);

        window.addEventListener('pointerup', (ev) => {
          if (ev.pointerId === dragPointerId) releasePillDrag(ev, true);
        }, evOpt);

        window.addEventListener('pointercancel', (ev) => {
          if (ev.pointerId === dragPointerId) releasePillDrag(ev, false);
        }, evOpt);
`;
