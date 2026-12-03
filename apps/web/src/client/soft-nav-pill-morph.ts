/**
 * Liquid-Glass Pill FLIP morphing engine for Wave C Soft-Nav.
 * Smoothly morphs pill width (240ms), cross-fades outgoing (90ms) & incoming (140ms)
 * labels with zero hit targets or layout impact, and glides the active blue glass
 * indicator from origin to destination across Desktop centered pills and Mobile docks.
 */

export const PILL_MORPH_DURATION_MS = 240;
export const PILL_ITEM_FADE_MS = 140;
export const PILL_GHOST_FADE_MS = 90;
export const PILL_MORPH_SAFETY_MS = 320;
export const PILL_MORPH_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * Single source of truth for centered FLIP pill morph + viewport-locked glider math,
 * emitted verbatim into the browser runtime (and testable via `window.__tpSoftNav`).
 * Both desktop (`1fr auto 1fr`) and mobile (`flex justify-content: center`) keep the
 * pill's horizontal center invariant during width morphing, so mapping origin rects
 * against `startPillLeft = afterCenterX - beforePillRect.width * 0.5` moves the glider
 * along a straight viewport-space path from `beforeActiveRect` to `afterActiveRect`.
 */
const PILL_MORPH_GEOMETRY_FN_SRC = `      const computePillMorphGeometry = (beforePillRect, afterPillRect, beforeActiveRect, afterGlider, afterBorderLeft) => {
        const shouldMorphWidth = Math.abs(afterPillRect.width - beforePillRect.width) > 1;
        const afterCenterX = afterPillRect.left + afterPillRect.width * 0.5;
        const startPillLeft = shouldMorphWidth
          ? afterCenterX - beforePillRect.width * 0.5
          : afterPillRect.left;
        if (!beforeActiveRect || beforeActiveRect.width <= 0 || !afterGlider) {
          return {
            shouldMorphWidth,
            startPillLeft,
            fromGliderX: null,
            fromGliderW: null,
            shouldGlide: false,
          };
        }
        const fromGliderX = beforeActiveRect.left - startPillLeft - afterBorderLeft;
        const fromGliderW = beforeActiveRect.width;
        const shouldGlide =
          Math.abs(fromGliderX - afterGlider.x) > 1 ||
          Math.abs(fromGliderW - afterGlider.width) > 1;
        return {
          shouldMorphWidth,
          startPillLeft,
          fromGliderX,
          fromGliderW,
          shouldGlide,
        };
      };`;

export function renderSoftNavPillMorphScript(): string {
  return `      const PILL_MORPH_DURATION_MS = ${PILL_MORPH_DURATION_MS};
      const PILL_ITEM_FADE_MS = ${PILL_ITEM_FADE_MS};
      const PILL_GHOST_FADE_MS = ${PILL_GHOST_FADE_MS};
      const PILL_MORPH_SAFETY_MS = ${PILL_MORPH_SAFETY_MS};
      const PILL_MORPH_EASING = ${JSON.stringify(PILL_MORPH_EASING)};

      let activePillMorphCleanup = null;
      let pendingPillMorphSnapshot = undefined;
      let lastPillMorphMeta = null;

${PILL_MORPH_GEOMETRY_FN_SRC}

      const isReducedMotionPreferred = () => Boolean(
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      );

      const isHeaderPillVisible = (nav) => {
        if (!nav || !nav.isConnected || nav.classList.contains('is-global-page')) return false;
        if (typeof getComputedStyle === 'function') {
          const cs = getComputedStyle(nav);
          if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
        }
        return true;
      };

      const getPillItemSignature = (nav) => {
        if (!nav) return '';
        return Array.from(nav.querySelectorAll('.np-tab-trigger')).map((el) => {
          const id = el.getAttribute('data-np-tab-btn') || '';
          const text = (el.textContent || '').replace(/\\s+/g, ' ').trim();
          const href = el.getAttribute('href') || '';
          let path = '';
          if (href) {
            try {
              path = new URL(href, location.href).pathname.replace(/\\/+$/, '') || '/';
            } catch (error) {
              console.warn('[touched.page] Pill signature URL parse skipped:', error);
            }
          }
          return id + '|' + path + '|' + text;
        }).join('::');
      };

      const cancelActivePillMorph = () => {
        if (typeof activePillMorphCleanup === 'function') {
          const fn = activePillMorphCleanup;
          activePillMorphCleanup = null;
          fn(true);
        }
      };
      window.__tpCancelPillMorph = cancelActivePillMorph;

      const isPillMorphActive = () => typeof activePillMorphCleanup === 'function';

      const capturePillMorphSnapshot = () => {
        const nav = document.querySelector('.header-space-tabs');
        if (!isHeaderPillVisible(nav)) return null;
        const pillRect = nav.getBoundingClientRect ? nav.getBoundingClientRect() : null;
        if (!pillRect || pillRect.width <= 0 || pillRect.height <= 0) return null;

        const glider = nav.querySelector('[data-liquid-glider]');
        const activeBtn = nav.querySelector('.np-tab-trigger.is-active');
        let activeRect = null;
        if (glider && glider.getBoundingClientRect && nav.classList.contains('has-glider-ready')) {
          const gcs = typeof getComputedStyle === 'function' ? getComputedStyle(glider) : null;
          const gOpacity = gcs && gcs.opacity !== '' ? parseFloat(gcs.opacity) : parseFloat(glider.style.opacity || '0');
          const gr = glider.getBoundingClientRect();
          if (gOpacity > 0.05 && gr.width > 0 && gr.height > 0) {
            activeRect = { left: gr.left, top: gr.top, width: gr.width, height: gr.height };
          }
        }
        if (!activeRect && activeBtn && activeBtn.getBoundingClientRect) {
          const ar = activeBtn.getBoundingClientRect();
          if (ar.width > 0 && ar.height > 0) {
            activeRect = { left: ar.left, top: ar.top, width: ar.width, height: ar.height };
          }
        }

        const beforeCenterX = pillRect.left + pillRect.width * 0.5;
        const labels = Array.from(nav.querySelectorAll('.np-tab-trigger')).map((el) => {
          const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
          return {
            text: (el.textContent || '').replace(/\\s+/g, ' ').trim(),
            offsetFromCenter: r ? (r.left - beforeCenterX) : 0,
            width: r ? r.width : 0,
            active: el.classList.contains('is-active'),
          };
        }).filter((item) => item.text && item.width > 0);

        return {
          pillRect: { left: pillRect.left, top: pillRect.top, width: pillRect.width, height: pillRect.height },
          activeRect,
          labels,
          signature: getPillItemSignature(nav),
        };
      };

      const mountOutgoingGhostLayer = (nav, labels) => {
        if (!nav || !labels || !labels.length) return null;
        const layer = document.createElement('span');
        layer.className = 'tp-pill-ghost-layer';
        layer.setAttribute('data-tp-pill-ghost', '1');
        layer.setAttribute('aria-hidden', 'true');
        labels.forEach((lbl) => {
          const span = document.createElement('span');
          span.className = 'tp-pill-ghost-item' + (lbl.active ? ' is-active' : '');
          span.textContent = lbl.text;
          span.style.left = 'calc(50% + ' + lbl.offsetFromCenter.toFixed(2) + 'px)';
          span.style.width = lbl.width.toFixed(2) + 'px';
          layer.appendChild(span);
        });
        nav.appendChild(layer);
        return layer;
      };

      const playPillMorph = (beforeSnapshot) => {
        cancelActivePillMorph();
        const nav = document.querySelector('.header-space-tabs');
        if (!isHeaderPillVisible(nav)) return false;

        if (isReducedMotionPreferred()) {
          lastPillMorphMeta = {
            mode: 'reduced',
            reducedMotion: true,
            completed: true,
          };
          if (typeof releaseLiquidGliderAfterMorph === 'function') releaseLiquidGliderAfterMorph(false);
          if (typeof syncLiquidGlider === 'function') syncLiquidGlider(null);
          return false;
        }

        const afterRect = nav.getBoundingClientRect ? nav.getBoundingClientRect() : null;
        if (!afterRect || afterRect.width <= 0 || afterRect.height <= 0) return false;

        const glider = nav.querySelector('[data-liquid-glider]');
        const activeBtn = nav.querySelector('.np-tab-trigger.is-active');
        const triggers = Array.from(nav.querySelectorAll('.np-tab-trigger'));

        if (!beforeSnapshot || !beforeSnapshot.pillRect || beforeSnapshot.pillRect.width <= 0) {
          const enterAnims = [];
          let enterTimer = 0;
          let enterDone = false;
          const meta = {
            mode: 'enter',
            beforeWidth: 0,
            afterWidth: afterRect.width,
            itemsChanged: true,
            hasOutgoingGhost: false,
            reducedMotion: false,
            completed: false,
          };
          lastPillMorphMeta = meta;
          const finishEnter = () => {
            if (enterDone) return;
            enterDone = true;
            if (enterTimer) { clearTimeout(enterTimer); enterTimer = 0; }
            enterAnims.forEach((a) => {
              try { a.cancel(); } catch (error) { console.warn('[touched.page] Pill enter anim cancel skipped:', error); }
            });
            enterAnims.length = 0;
            nav.classList.remove('is-pill-entering');
            meta.completed = true;
            if (activePillMorphCleanup === finishEnter) activePillMorphCleanup = null;
          };
          activePillMorphCleanup = finishEnter;
          if (typeof nav.animate === 'function') {
            const anim = nav.animate(
              [{ opacity: 0 }, { opacity: 1 }],
              { duration: PILL_ITEM_FADE_MS, easing: PILL_MORPH_EASING, fill: 'none' },
            );
            enterAnims.push(anim);
            anim.onfinish = () => finishEnter();
            anim.oncancel = () => finishEnter();
          } else {
            nav.classList.add('is-pill-entering');
          }
          enterTimer = setTimeout(finishEnter, PILL_ITEM_FADE_MS + 80);
          return true;
        }

        const beforeRect = beforeSnapshot.pillRect;
        const afterSig = getPillItemSignature(nav);
        const itemsChanged = (beforeSnapshot.signature || '') !== afterSig;
        const afterBorderLeft = nav.clientLeft || 0;
        const toMetrics = activeBtn && typeof measureGliderTarget === 'function'
          ? measureGliderTarget(nav, activeBtn)
          : null;

        const geom = computePillMorphGeometry(
          beforeRect,
          afterRect,
          beforeSnapshot.activeRect,
          toMetrics,
          afterBorderLeft,
        );
        const { shouldMorphWidth, fromGliderX, fromGliderW, shouldGlide } = geom;

        if (!shouldMorphWidth && !itemsChanged && !shouldGlide) {
          lastPillMorphMeta = {
            mode: 'noop',
            beforeWidth: beforeRect.width,
            afterWidth: afterRect.width,
            shouldMorphWidth: false,
            shouldGlide: false,
            itemsChanged: false,
            hasOutgoingGhost: false,
            reducedMotion: false,
            completed: true,
          };
          if (typeof syncLiquidGlider === 'function') syncLiquidGlider(null);
          return false;
        }

        const morphSafetyMs = (shouldMorphWidth || shouldGlide)
          ? PILL_MORPH_SAFETY_MS
          : (PILL_ITEM_FADE_MS + 80);

        if (typeof lockLiquidGliderForMorph === 'function') {
          lockLiquidGliderForMorph(morphSafetyMs);
        }

        if (glider && toMetrics) {
          glider.classList.remove('is-animating', 'is-stretching');
          glider.style.width = toMetrics.width + 'px';
          glider.style.transform = 'translate3d(' + toMetrics.x + 'px, 0, 0)';
          glider.style.opacity = '1';
          nav.classList.add('has-glider-ready');
        }

        const clampedTriggers = [];
        if (shouldMorphWidth) {
          triggers.forEach((tr) => {
            if (tr.scrollWidth > tr.clientWidth + 1 && tr.getBoundingClientRect) {
              const trRect = tr.getBoundingClientRect();
              if (trRect.width > 0) {
                clampedTriggers.push(tr);
                tr.style.width = trRect.width + 'px';
              }
            }
          });
        }

        const ghostLayer = itemsChanged
          ? mountOutgoingGhostLayer(nav, beforeSnapshot.labels)
          : null;

        const useWaapi = typeof nav.animate === 'function' && (!glider || typeof glider.animate === 'function');
        const anims = [];
        let safetyTimer = 0;
        let cleaned = false;
        let transitionTarget = null;
        let onTransitionEnd = null;
        let animEndTarget = null;
        let onAnimEnd = null;
        let onViewportResize = null;

        const meta = {
          mode: useWaapi ? 'waapi' : 'css',
          beforeWidth: beforeRect.width,
          afterWidth: afterRect.width,
          shouldMorphWidth,
          startPillLeft: geom.startPillLeft,
          fromGliderX,
          toGliderX: toMetrics ? toMetrics.x : null,
          fromGliderW,
          toGliderW: toMetrics ? toMetrics.width : null,
          shouldGlide,
          itemsChanged,
          hasOutgoingGhost: Boolean(ghostLayer),
          reducedMotion: false,
          completed: false,
        };
        lastPillMorphMeta = meta;

        const finishMorph = (cancelled) => {
          if (cleaned) return;
          cleaned = true;
          if (safetyTimer) { clearTimeout(safetyTimer); safetyTimer = 0; }
          if (onViewportResize) {
            window.removeEventListener('resize', onViewportResize);
            onViewportResize = null;
          }
          if (transitionTarget && onTransitionEnd) {
            transitionTarget.removeEventListener('transitionend', onTransitionEnd);
            transitionTarget = null;
            onTransitionEnd = null;
          }
          if (animEndTarget && onAnimEnd) {
            animEndTarget.removeEventListener('animationend', onAnimEnd);
            animEndTarget = null;
            onAnimEnd = null;
          }
          anims.forEach((a) => {
            try { a.cancel(); } catch (error) { console.warn('[touched.page] Pill morph anim cancel skipped:', error); }
          });
          anims.length = 0;
          if (ghostLayer && ghostLayer.parentNode) ghostLayer.remove();
          nav.classList.remove('is-pill-morphing', 'is-pill-items-fading');
          nav.style.width = '';
          nav.style.transition = '';
          clampedTriggers.forEach((tr) => { tr.style.width = ''; });
          if (glider) {
            glider.classList.remove('is-pill-morph-glider');
            glider.style.transition = '';
          }
          meta.completed = true;
          if (activePillMorphCleanup === finishMorph) activePillMorphCleanup = null;
          if (typeof releaseLiquidGliderAfterMorph === 'function') {
            releaseLiquidGliderAfterMorph(!cancelled);
          } else if (!cancelled && typeof syncLiquidGliderPassive === 'function') {
            syncLiquidGliderPassive();
          }
        };
        activePillMorphCleanup = finishMorph;

        onViewportResize = () => {
          finishMorph(false);
        };
        window.addEventListener('resize', onViewportResize);

        if (shouldMorphWidth) {
          nav.classList.add('is-pill-morphing');
        }

        if (useWaapi) {
          let primaryAnim = null;
          if (shouldMorphWidth) {
            const pillAnim = nav.animate(
              [{ width: beforeRect.width + 'px' }, { width: afterRect.width + 'px' }],
              { duration: PILL_MORPH_DURATION_MS, easing: PILL_MORPH_EASING, fill: 'none' },
            );
            anims.push(pillAnim);
            primaryAnim = pillAnim;
          }
          if (glider && toMetrics) {
            if (shouldGlide && fromGliderX !== null && fromGliderW !== null) {
              const gliderAnim = glider.animate(
                [
                  { transform: 'translate3d(' + fromGliderX + 'px, 0, 0)', width: fromGliderW + 'px', opacity: 1 },
                  { transform: 'translate3d(' + toMetrics.x + 'px, 0, 0)', width: toMetrics.width + 'px', opacity: 1 },
                ],
                { duration: PILL_MORPH_DURATION_MS, easing: PILL_MORPH_EASING, fill: 'none' },
              );
              anims.push(gliderAnim);
              if (!primaryAnim) primaryAnim = gliderAnim;
            } else if (itemsChanged && !beforeSnapshot.activeRect) {
              const gliderFade = glider.animate(
                [
                  { opacity: 0, transform: 'translate3d(' + toMetrics.x + 'px, 0, 0) scale(0.94)' },
                  { opacity: 1, transform: 'translate3d(' + toMetrics.x + 'px, 0, 0) scale(1)' },
                ],
                { duration: PILL_ITEM_FADE_MS, easing: PILL_MORPH_EASING, fill: 'none' },
              );
              anims.push(gliderFade);
              if (!primaryAnim) primaryAnim = gliderFade;
            }
          }
          if (ghostLayer && typeof ghostLayer.animate === 'function') {
            const ghostAnim = ghostLayer.animate(
              [{ opacity: 0.9 }, { opacity: 0 }],
              { duration: PILL_GHOST_FADE_MS, easing: PILL_MORPH_EASING, fill: 'forwards' },
            );
            anims.push(ghostAnim);
            ghostAnim.onfinish = () => {
              if (ghostLayer.parentNode) ghostLayer.remove();
            };
          }
          if (itemsChanged) {
            triggers.forEach((tr) => {
              if (typeof tr.animate !== 'function') return;
              const itemAnim = tr.animate(
                [{ opacity: 0 }, { opacity: 1 }],
                { duration: PILL_ITEM_FADE_MS, easing: PILL_MORPH_EASING, fill: 'none' },
              );
              anims.push(itemAnim);
              if (!primaryAnim) primaryAnim = itemAnim;
            });
          }
          if (primaryAnim) {
            primaryAnim.onfinish = () => finishMorph(false);
            primaryAnim.oncancel = () => finishMorph(true);
            safetyTimer = setTimeout(() => finishMorph(false), morphSafetyMs);
          } else {
            finishMorph(false);
            return false;
          }
        } else {
          if (shouldMorphWidth) {
            nav.style.transition = 'none';
            nav.style.width = beforeRect.width + 'px';
          }
          if (glider && toMetrics && shouldGlide && fromGliderX !== null && fromGliderW !== null) {
            glider.style.transition = 'none';
            glider.style.width = fromGliderW + 'px';
            glider.style.transform = 'translate3d(' + fromGliderX + 'px, 0, 0)';
            glider.style.opacity = '1';
          }
          void nav.offsetWidth;
          if (shouldMorphWidth) {
            nav.style.transition = 'width ' + PILL_MORPH_DURATION_MS + 'ms ' + PILL_MORPH_EASING;
            nav.style.width = afterRect.width + 'px';
          }
          if (glider && toMetrics && shouldGlide) {
            glider.classList.add('is-pill-morph-glider');
            glider.style.transition = '';
            glider.style.width = toMetrics.width + 'px';
            glider.style.transform = 'translate3d(' + toMetrics.x + 'px, 0, 0)';
          }
          if (itemsChanged) {
            nav.classList.add('is-pill-items-fading');
          }
          transitionTarget = shouldMorphWidth ? nav : (shouldGlide && glider ? glider : null);
          if (transitionTarget) {
            const expectedProp = shouldMorphWidth ? 'width' : 'transform';
            onTransitionEnd = (ev) => {
              if (ev && ev.target === transitionTarget && (!ev.propertyName || ev.propertyName === expectedProp)) {
                finishMorph(false);
              }
            };
            transitionTarget.addEventListener('transitionend', onTransitionEnd);
          } else if (itemsChanged && triggers[0]) {
            animEndTarget = triggers[0];
            onAnimEnd = () => finishMorph(false);
            animEndTarget.addEventListener('animationend', onAnimEnd);
          }
          safetyTimer = setTimeout(() => finishMorph(false), morphSafetyMs);
        }

        return true;
      };
`;
}
