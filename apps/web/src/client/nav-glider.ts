import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { NAV_SWIPE_SCRIPT } from './nav-swipe.js';

export function renderNavGlider(config: ClientScriptConfig): ClientScriptParts {
  return {
    setup: `    const resolveThemeMode = (mode) => (mode === 'light' || mode === 'dark')
      ? mode
      : (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    const persistThemeCookie = (mode) => {
      try {
        if (typeof document !== 'undefined') document.cookie = 'tp_theme=' + mode + '; path=/; max-age=31536000; SameSite=Lax';
      } catch (error) { console.warn('[touched.page] Fallback:', error); }
    };
    const syncThemeUi = () => {
      const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
      const currentMode = document.documentElement.getAttribute('data-theme-mode') || currentTheme;
      const schemeVal = currentTheme === 'light' ? 'only light' : 'dark';
      document.documentElement.style.colorScheme = schemeVal;
      const colorSchemeMeta = document.getElementById('tp-color-scheme-meta');
      if (colorSchemeMeta) colorSchemeMeta.setAttribute('content', schemeVal);
      document.querySelectorAll('[data-theme-select]').forEach((sel) => {
        if (['system', 'dark', 'light'].includes(currentMode) && sel.value !== currentMode) {
          sel.value = currentMode;
          if (typeof rebuildCustomSelectMenu === 'function') rebuildCustomSelectMenu(sel);
        }
      });
      document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
        const label = btn.querySelector('[data-theme-label]');
        if (label) label.textContent = currentTheme === 'dark' ? ${JSON.stringify(config.darkLabel)} : ${JSON.stringify(config.lightLabel)};
        else btn.textContent = currentTheme === 'dark' ? ${JSON.stringify(config.darkLabel)} : ${JSON.stringify(config.lightLabel)};
      });
      document.querySelectorAll('touched-work-card').forEach((el) => {
        el.setAttribute('theme', currentTheme);
      });
      const themeColorMeta = document.getElementById('tp-theme-color-meta');
      if (themeColorMeta) themeColorMeta.setAttribute('content', currentTheme === 'light' ? '#F4F5F8' : '#0B0E14');
      try {
        if (typeof window !== 'undefined' && window.TouchedNative && typeof window.TouchedNative.setStatusBarTheme === 'function') {
          window.TouchedNative.setStatusBarTheme(currentTheme === 'light' ? 'light' : 'dark');
        }
      } catch (error) { console.warn('[touched.page] Native status bar sync failed:', error); }
    };
    const applyThemeMode = (mode) => {
      const validMode = ['system', 'dark', 'light'].includes(mode) ? mode : 'dark';
      const effective = resolveThemeMode(validMode);
      document.documentElement.setAttribute('data-theme-mode', validMode);
      document.documentElement.setAttribute('data-theme', effective);
      try { localStorage.setItem('tp-theme', validMode); } catch (error) { console.warn('[touched.page] Fallback:', error); }
      persistThemeCookie(validMode);
      syncThemeUi();
    };
    const syncThemeFromStorage = () => {
      try {
        const stored = localStorage.getItem('tp-theme');
        if (stored === 'system' || stored === 'dark' || stored === 'light') {
          document.documentElement.setAttribute('data-theme-mode', stored);
          document.documentElement.setAttribute('data-theme', resolveThemeMode(stored));
          persistThemeCookie(stored);
          syncThemeUi();
        }
      } catch (error) { console.warn('[touched.page] Fallback:', error); }
    };
    syncThemeUi();
    if (typeof window !== 'undefined') {
      if (window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: light)');
        const onSchemeChange = () => {
          if ((document.documentElement.getAttribute('data-theme-mode') || 'dark') === 'system') {
            document.documentElement.setAttribute('data-theme', mq.matches ? 'light' : 'dark');
            syncThemeUi();
          }
        };
        if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onSchemeChange);
      }
      window.addEventListener('pageshow', (ev) => { if (ev.persisted) syncThemeFromStorage(); });
      window.addEventListener('storage', (ev) => { if (ev.key === 'tp-theme') syncThemeFromStorage(); });
    }
    let gliderSyncRaf = 0;
    let gliderAnimatingUntil = 0;
    let gliderAnimTimer = 0;
    let gliderDeferredTimer = 0;
    let lastGliderActiveBtn = null;
    const measureGliderTarget = (nav, btn) => {
      const navRect = nav && nav.getBoundingClientRect ? nav.getBoundingClientRect() : null;
      const btnRect = btn && btn.getBoundingClientRect ? btn.getBoundingClientRect() : null;
      const useRect = Boolean(navRect && btnRect && navRect.width > 0 && btnRect.width > 0);
      return {
        x: useRect ? (btnRect.left - navRect.left - (nav.clientLeft || 0)) : btn.offsetLeft,
        width: useRect ? btnRect.width : btn.offsetWidth,
      };
    };
    const isGliderAnimating = (glider) => Boolean(
      (glider && (glider.classList.contains('is-stretching') || glider.classList.contains('is-animating')) && Date.now() < gliderAnimatingUntil)
      || Date.now() < gliderAnimatingUntil
    );
    const syncLiquidGlider = (fromX = null) => {
      const nav = document.querySelector('.header-space-tabs');
      const glider = nav ? nav.querySelector('[data-liquid-glider]') : null;
      const activeBtn = nav ? nav.querySelector('.np-tab-trigger.is-active') : null;
      if (!nav || !glider || !activeBtn) {
        if (glider) {
          glider.classList.remove('is-animating', 'is-stretching');
          glider.style.opacity = '0';
        }
        if (nav) nav.classList.remove('has-glider-ready');
        gliderAnimatingUntil = 0;
        lastGliderActiveBtn = null;
        try { sessionStorage.removeItem('tp-glider-x'); } catch (error) { console.warn('[touched.page] Fallback:', error); }
        return;
      }
      const metrics = measureGliderTarget(nav, activeBtn);
      const toX = metrics.x;
      const width = metrics.width;
      lastGliderActiveBtn = activeBtn;
      if (fromX === null) {
        if (gliderAnimTimer) { clearTimeout(gliderAnimTimer); gliderAnimTimer = 0; }
        gliderAnimatingUntil = 0;
        glider.classList.remove('is-animating', 'is-stretching');
        glider.style.width = width + 'px';
        glider.style.transform = 'translate3d(' + toX + 'px, 0, 0)';
        glider.style.opacity = '1';
        void glider.offsetWidth;
      } else {
        gliderAnimatingUntil = Date.now() + 420;
        if (gliderAnimTimer) clearTimeout(gliderAnimTimer);
        glider.classList.add('is-animating');
        glider.style.opacity = '1';
        glider.style.width = width + 'px';
        if (Math.abs(fromX - toX) > 2) {
          glider.style.setProperty('--glider-from-x', fromX + 'px');
          glider.style.setProperty('--glider-to-x', toX + 'px');
          glider.classList.remove('is-stretching');
          void glider.offsetWidth;
          glider.classList.add('is-stretching');
        }
        glider.style.transform = 'translate3d(' + toX + 'px, 0, 0)';
        gliderAnimTimer = setTimeout(() => {
          gliderAnimTimer = 0;
          gliderAnimatingUntil = 0;
          glider.classList.remove('is-stretching');
        }, 420);
      }
      nav.classList.add('has-glider-ready');
      try { sessionStorage.setItem('tp-glider-x', String(toX)); } catch (error) { console.warn('[touched.page] Fallback:', error); }
    };
    const syncLiquidGliderPassive = () => {
      const nav = document.querySelector('.header-space-tabs');
      const glider = nav ? nav.querySelector('[data-liquid-glider]') : null;
      const activeBtn = nav ? nav.querySelector('.np-tab-trigger.is-active') : null;
      if (!nav || !glider || !activeBtn) return;
      if (isGliderAnimating(glider)) {
        const waitMs = Math.max(40, gliderAnimatingUntil - Date.now() + 20);
        if (gliderDeferredTimer) clearTimeout(gliderDeferredTimer);
        gliderDeferredTimer = setTimeout(() => {
          gliderDeferredTimer = 0;
          syncLiquidGliderPassive();
        }, waitMs);
        return;
      }
      const metrics = measureGliderTarget(nav, activeBtn);
      glider.style.width = metrics.width + 'px';
      glider.style.transform = 'translate3d(' + metrics.x + 'px, 0, 0)';
      glider.style.opacity = '1';
      nav.classList.add('has-glider-ready');
      lastGliderActiveBtn = activeBtn;
    };
    const scheduleLiquidGliderSync = () => {
      if (gliderSyncRaf) cancelAnimationFrame(gliderSyncRaf);
      gliderSyncRaf = requestAnimationFrame(() => {
        gliderSyncRaf = 0;
        syncLiquidGliderPassive();
      });
    };
    const initLiquidGlider = () => {
      syncLiquidGlider(null);
    };
    initLiquidGlider();
    requestAnimationFrame(syncLiquidGliderPassive);
    window.addEventListener('load', () => syncLiquidGliderPassive());
    window.addEventListener('resize', scheduleLiquidGliderSync);
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
      document.fonts.ready.then(scheduleLiquidGliderSync);
    }
    const observedGliderNav = document.querySelector('.header-space-tabs');
    if (observedGliderNav) {
      if (typeof ResizeObserver !== 'undefined') {
        const gliderRo = new ResizeObserver(scheduleLiquidGliderSync);
        gliderRo.observe(observedGliderNav);
        observedGliderNav.querySelectorAll('.np-tab-trigger').forEach((btn) => gliderRo.observe(btn));
      }
      if (typeof MutationObserver !== 'undefined') {
        const gliderMo = new MutationObserver((records) => {
          const needsResync = records.some((rec) => {
            if (rec.target === observedGliderNav || (rec.target && rec.target.hasAttribute && rec.target.hasAttribute('data-liquid-glider'))) return false;
            if (rec.type === 'attributes' && rec.attributeName === 'class') {
              const prevCls = String(rec.oldValue || '').split(/\\s+/).filter(Boolean);
              const nextCls = Array.from(rec.target.classList || []);
              const prevDirty = prevCls.includes('is-dirty');
              const nextDirty = nextCls.includes('is-dirty');
              return prevDirty !== nextDirty;
            }
            return true;
          });
          if (needsResync) scheduleLiquidGliderSync();
        });
        gliderMo.observe(observedGliderNav, { subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true, attributeFilter: ['class'] });
      }
    }

    const switchSpaceTab = (target) => {
      const panels = document.querySelectorAll('[data-np-tab-panel]');
      if (!panels.length) return false;
      const nav = document.querySelector('.header-space-tabs');
      const prevBtn = nav ? nav.querySelector('.np-tab-trigger.is-active') : null;
      const prevTab = prevBtn ? prevBtn.getAttribute('data-np-tab-btn') : 'me';
      const fromX = prevBtn ? measureGliderTarget(nav, prevBtn).x : null;
      const order = Array.from(document.querySelectorAll('.header-space-tabs [data-np-tab-btn]')).map((b) => b.getAttribute('data-np-tab-btn'));
      const slideClass = order.indexOf(target) >= order.indexOf(prevTab) ? 'panel-slide-right' : 'panel-slide-left';
      document.querySelectorAll('.header-space-tabs [data-np-tab-btn]').forEach((b) => {
        const active = b.getAttribute('data-np-tab-btn') === target;
        b.classList.toggle('is-active', active);
        if (b.getAttribute('role') === 'tab') b.setAttribute('aria-selected', String(active));
      });
      syncLiquidGlider(fromX);
      panels.forEach((p) => {
        const isMatch = p.getAttribute('data-np-tab-panel') === target;
        p.classList.remove('panel-slide-right', 'panel-slide-left');
        p.style.display = isMatch ? '' : 'none';
        if (isMatch && prevTab !== target) {
          void p.offsetWidth;
          p.classList.add(slideClass);
        }
      });
      try {
        const nextUrl = new URL(location.href);
        nextUrl.searchParams.set('tab', target);
        nextUrl.searchParams.delete('feed');
        history.replaceState(null, '', nextUrl.href);
      } catch (error) { console.warn('[touched.page] Fallback:', error); }
      if (typeof syncExternalNodesPanelVisibility === 'function') syncExternalNodesPanelVisibility(target);
      if (typeof applyDiscoverFilters === 'function') applyDiscoverFilters();
      requestAnimationFrame(syncWebScrollbar);
      if (typeof location !== 'undefined' && location.pathname.startsWith('/articles/')) window.scrollTo({ top: 0, behavior: 'instant' });
      return true;
    };
    if (typeof location !== 'undefined' && location.hash === '#comments' && document.querySelector('.header-space-tabs [data-np-tab-btn="comments"]')) switchSpaceTab('comments');

    const webScrollbar = document.querySelector('[data-web-scrollbar]');
    const webScrollbarThumb = document.querySelector('[data-web-scrollbar-thumb]');
    let scrollHideTimer = null;
    function syncWebScrollbar() {
      if (!webScrollbar || !webScrollbarThumb) return;
      const doc = document.documentElement;
      const scrollHeight = Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0);
      const clientHeight = window.innerHeight || doc.clientHeight || 1;
      const maxScroll = Math.max(0, scrollHeight - clientHeight);
      const isScrollable = maxScroll > 4;
      webScrollbar.classList.toggle('is-scrollable', isScrollable);
      if (!isScrollable) {
        webScrollbarThumb.style.height = '0px';
        webScrollbarThumb.style.transform = 'translate3d(0,0,0)';
        return;
      }
      const trackHeight = webScrollbar.clientHeight || Math.max(1, clientHeight - 72);
      const thumbHeight = Math.max(36, Math.round((clientHeight / scrollHeight) * trackHeight));
      const maxThumbTop = Math.max(0, trackHeight - thumbHeight);
      const thumbTop = maxScroll > 0 ? Math.min(maxThumbTop, Math.max(0, (window.scrollY / maxScroll) * maxThumbTop)) : 0;
      webScrollbarThumb.style.height = thumbHeight + 'px';
      webScrollbarThumb.style.transform = 'translate3d(0,' + thumbTop + 'px,0)';
    };
    if (webScrollbar && webScrollbarThumb) {
      let dragStartY = 0;
      let dragStartScrollY = 0;
      webScrollbarThumb.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        dragStartY = ev.clientY;
        dragStartScrollY = window.scrollY;
        webScrollbar.classList.add('is-dragging');
        if (webScrollbarThumb.setPointerCapture) {
          try { webScrollbarThumb.setPointerCapture(ev.pointerId); } catch (error) { console.warn('[touched.page] Fallback:', error); }
        }
      });
      webScrollbarThumb.addEventListener('pointermove', (ev) => {
        if (!webScrollbar.classList.contains('is-dragging')) return;
        const doc = document.documentElement;
        const scrollHeight = Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0);
        const clientHeight = window.innerHeight || doc.clientHeight || 1;
        const maxScroll = Math.max(0, scrollHeight - clientHeight);
        const trackHeight = webScrollbar.clientHeight || Math.max(1, clientHeight - 72);
        const thumbHeight = Math.max(36, Math.round((clientHeight / scrollHeight) * trackHeight));
        const maxThumbTop = Math.max(1, trackHeight - thumbHeight);
        const deltaY = ev.clientY - dragStartY;
        const nextScroll = dragStartScrollY + (deltaY / maxThumbTop) * maxScroll;
        window.scrollTo({ top: Math.max(0, Math.min(maxScroll, nextScroll)), behavior: 'instant' });
      });
      const endDrag = (ev) => {
        if (!webScrollbar.classList.contains('is-dragging')) return;
        webScrollbar.classList.remove('is-dragging');
        if (ev && webScrollbarThumb.releasePointerCapture) {
          try { webScrollbarThumb.releasePointerCapture(ev.pointerId); } catch (error) { console.warn('[touched.page] Fallback:', error); }
        }
      };
      webScrollbarThumb.addEventListener('pointerup', endDrag);
      webScrollbarThumb.addEventListener('pointercancel', endDrag);
      webScrollbar.addEventListener('pointerdown', (ev) => {
        if (ev.target === webScrollbarThumb || webScrollbarThumb.contains(ev.target)) return;
        const rect = webScrollbar.getBoundingClientRect();
        const doc = document.documentElement;
        const scrollHeight = Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0);
        const clientHeight = window.innerHeight || doc.clientHeight || 1;
        const maxScroll = Math.max(0, scrollHeight - clientHeight);
        const thumbHeight = webScrollbarThumb.offsetHeight || 36;
        const clickRatio = Math.max(0, Math.min(1, (ev.clientY - rect.top - thumbHeight / 2) / Math.max(1, rect.height - thumbHeight)));
        window.scrollTo({ top: clickRatio * maxScroll, behavior: 'smooth' });
      });
      window.addEventListener('scroll', () => {
        syncWebScrollbar();
        webScrollbar.classList.add('is-scrolling');
        if (scrollHideTimer) clearTimeout(scrollHideTimer);
        scrollHideTimer = setTimeout(() => webScrollbar.classList.remove('is-scrolling'), 700);
      }, { passive: true });
      window.addEventListener('resize', syncWebScrollbar, { passive: true });
      window.addEventListener('load', syncWebScrollbar);
      if (typeof ResizeObserver !== 'undefined' && document.body) {
        new ResizeObserver(syncWebScrollbar).observe(document.body);
      }
      syncWebScrollbar();
      requestAnimationFrame(syncWebScrollbar);
    }

    const getVisiblePillTabs = () => {
      const nav = document.querySelector('.header-space-tabs');
      if (!nav || getComputedStyle(nav).display === 'none') return [];
      return Array.from(nav.querySelectorAll('.np-tab-trigger'));
    };
    const activatePillTabByElement = (targetBtn) => {
      if (!targetBtn) return false;
      const npTarget = targetBtn.getAttribute('data-np-tab-btn');
      if (npTarget && document.querySelectorAll('[data-np-tab-panel]').length > 0) {
        return switchSpaceTab(npTarget);
      }
      if (targetBtn.hasAttribute('data-work-edit-tab') || targetBtn.hasAttribute('data-discover-tab-switch')) {
        targetBtn.click();
        return true;
      }
      return false;
    };

    if (observedGliderNav) {
      let dragPointerId = null;
      let dragStartX = 0;
      let isPillDragging = false;
      let hasPointerCapture = false;
      let dragHoveredBtn = null;
      let dragGliderX = 0;
      let suppressNextPillClick = false;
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
      const releasePillDrag = (ev, commit) => {
        if (dragPointerId === null) return;
        const pid = dragPointerId;
        const wasDragging = isPillDragging;
        const targetBtn = dragHoveredBtn;
        const lastX = dragGliderX;
        dragPointerId = null;
        isPillDragging = false;
        dragHoveredBtn = null;
        if (hasPointerCapture && observedGliderNav.releasePointerCapture) {
          try { observedGliderNav.releasePointerCapture(pid); } catch (error) { console.warn('[touched.page] Fallback:', error); }
        }
        hasPointerCapture = false;
        if (!wasDragging) return;
        if (commit && targetBtn) {
          suppressNextPillClick = true;
          setTimeout(() => { suppressNextPillClick = false; }, 120);
          if (!targetBtn.classList.contains('is-active')) {
            activatePillTabByElement(targetBtn);
            if (!targetBtn.classList.contains('is-active')) syncLiquidGlider(lastX);
          } else {
            syncLiquidGlider(lastX);
          }
        } else {
          syncLiquidGlider(null);
        }
      };
      observedGliderNav.addEventListener('click', (ev) => {
        if (suppressNextPillClick && ev.isTrusted) {
          suppressNextPillClick = false;
          ev.preventDefault();
          ev.stopPropagation();
        }
      }, true);
      observedGliderNav.addEventListener('pointerdown', (ev) => {
        if (ev.pointerType === 'mouse' && ev.button !== 0) return;
        const tabs = getVisiblePillTabs();
        if (tabs.length < 2) return;
        dragPointerId = ev.pointerId;
        dragStartX = ev.clientX;
        isPillDragging = false;
        hasPointerCapture = false;
        dragHoveredBtn = findTabAtClientX(ev.clientX, tabs);
      });
      observedGliderNav.addEventListener('pointermove', (ev) => {
        if (dragPointerId === null || ev.pointerId !== dragPointerId) return;
        const tabs = getVisiblePillTabs();
        const glider = observedGliderNav.querySelector('[data-liquid-glider]');
        if (tabs.length < 2 || !glider) return;
        if (!isPillDragging) {
          if (Math.abs(ev.clientX - dragStartX) <= 6) return;
          isPillDragging = true;
          if (observedGliderNav.setPointerCapture) {
            try { observedGliderNav.setPointerCapture(ev.pointerId); hasPointerCapture = true; } catch (error) { console.warn('[touched.page] Fallback:', error); }
          }
        }
        const navRect = observedGliderNav.getBoundingClientRect();
        const hovered = findTabAtClientX(ev.clientX, tabs);
        dragHoveredBtn = hovered;
        const hoveredRect = hovered ? hovered.getBoundingClientRect() : tabs[0].getBoundingClientRect();
        const firstRect = tabs[0].getBoundingClientRect();
        const lastRect = tabs[tabs.length - 1].getBoundingClientRect();
        const minX = firstRect.left - navRect.left - (observedGliderNav.clientLeft || 0);
        const maxX = Math.max(minX, (lastRect.right - navRect.left - (observedGliderNav.clientLeft || 0)) - hoveredRect.width);
        const rawX = (ev.clientX - navRect.left - (observedGliderNav.clientLeft || 0)) - hoveredRect.width * 0.5;
        dragGliderX = Math.max(minX, Math.min(maxX, rawX));
        glider.classList.remove('is-animating', 'is-stretching');
        glider.style.opacity = '1';
        glider.style.width = hoveredRect.width + 'px';
        glider.style.transform = 'translate3d(' + dragGliderX + 'px, 0, 0)';
      });
      observedGliderNav.addEventListener('pointerup', (ev) => {
        if (ev.pointerId === dragPointerId) releasePillDrag(ev, true);
      });
      observedGliderNav.addEventListener('pointercancel', (ev) => {
        if (ev.pointerId === dragPointerId) releasePillDrag(ev, false);
      });
    }

${NAV_SWIPE_SCRIPT}
`,
    clicks: {
      header: `      requestAnimationFrame(syncWebScrollbar);
      document.querySelectorAll('details[data-header-dropdown][open]').forEach((dd) => {
        if (!dd.contains(e.target)) dd.removeAttribute('open');
      });
`,
      theme: `      const themeBtn = e.target.closest('[data-theme-toggle]');
      if (themeBtn) {
        const nextTheme = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        applyThemeMode(nextTheme);
        return;
      }
`,
      tabs: `      const tabBtn = e.target.closest('[data-np-tab-btn]');
      if (tabBtn) {
        const target = tabBtn.getAttribute('data-np-tab-btn');
        if (switchSpaceTab(target)) {
          e.preventDefault();
          return;
        }
        try { sessionStorage.setItem('tp-glider-x', String(tabBtn.offsetLeft)); } catch (error) { console.warn('[touched.page] Fallback:', error); }
      }
`,
    },
    after: `    document.querySelectorAll('[data-theme-select]').forEach((el) => {
      el.addEventListener('change', (event) => applyThemeMode(event.target.value));
    });
    document.querySelector('[data-hl-select]')?.addEventListener('change', (event) => {
      const locale = event.target.value;
      if (!['zh-CN', 'zh-TW', 'ja', 'ko', 'en'].includes(locale)) return;
      try { localStorage.setItem('tp-hl', locale); } catch (error) { console.warn('[touched.page] Fallback:', error); }
      const url = new URL(location.href); url.searchParams.set('hl', locale); location.assign(url.href);
    });
`,
  };
}
