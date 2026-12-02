export function renderSettingsNavScript(): string {
  return `
    (function initSettingsSectionNav() {
      const nav = document.querySelector('[data-settings-nav]');
      if (!nav) return;
      const links = Array.from(nav.querySelectorAll('[data-settings-nav-link]'));
      const sections = Array.from(document.querySelectorAll('[data-settings-section]'));
      if (!links.length || !sections.length) return;
      const sectionIds = new Set(sections.map((el) => el.id).filter(Boolean));
      let activeId = sections[0].id;
      let clickLockId = '';
      let clickLockUntil = 0;
      let rafPending = false;
      let edgeRafPending = false;

      const prefersReducedMotion = () =>
        typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const syncScrollEdges = () => {
        edgeRafPending = false;
        const isHorizontal = window.innerWidth <= 860;
        const overflow = nav.scrollWidth - nav.clientWidth;
        const canScroll = isHorizontal && overflow > 4;
        const hasRight = canScroll && (overflow - nav.scrollLeft) > 4;
        const hasLeft = canScroll && nav.scrollLeft > 4;
        nav.classList.toggle('has-scroll-right', hasRight);
        nav.classList.toggle('has-scroll-left', hasLeft);
      };

      const scheduleEdgeSync = () => {
        if (edgeRafPending) return;
        edgeRafPending = true;
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(syncScrollEdges);
        } else {
          syncScrollEdges();
        }
      };

      const resolveSectionIdForHash = (rawHash) => {
        const clean = String(rawHash || '').replace(/^#/, '').trim();
        if (!clean) return '';
        if (sectionIds.has(clean)) return clean;
        const target = document.getElementById(clean);
        const ancestor = target && target.closest ? target.closest('[data-settings-section]') : null;
        return ancestor && ancestor.id && sectionIds.has(ancestor.id) ? ancestor.id : '';
      };

      const ensurePillVisible = (link, smooth) => {
        if (!link || nav.scrollWidth <= nav.clientWidth + 2) return;
        const navRect = nav.getBoundingClientRect();
        const linkRect = link.getBoundingClientRect();
        if (linkRect.left < navRect.left + 20 || linkRect.right > navRect.right - 28) {
          const nextLeft = Math.max(0, link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2);
          if (Math.abs(nextLeft - nav.scrollLeft) > 1) {
            nav.scrollTo({ left: nextLeft, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' });
          }
        }
      };

      const setActive = (nextId, scrollPill) => {
        if (!nextId || !sectionIds.has(nextId)) return;
        activeId = nextId;
        let activeLink = null;
        links.forEach((link) => {
          const isMatch = link.getAttribute('data-settings-target') === nextId;
          link.classList.toggle('is-active', isMatch);
          if (isMatch) {
            link.setAttribute('aria-current', 'location');
            activeLink = link;
          } else {
            link.removeAttribute('aria-current');
          }
        });
        if (scrollPill && activeLink) ensurePillVisible(activeLink, true);
      };

      const computeActivationLine = () => {
        const isHorizontal = window.innerWidth <= 860;
        if (isHorizontal) {
          const navRect = nav.getBoundingClientRect();
          return Math.max(72, navRect.bottom + 24);
        }
        const header = document.querySelector('.site-header');
        const headerBottom = header ? header.getBoundingClientRect().bottom : 62;
        return Math.max(88, headerBottom + 36);
      };

      const syncFromScroll = () => {
        rafPending = false;
        if (clickLockId && Date.now() < clickLockUntil) {
          setActive(clickLockId, false);
          return;
        }
        clickLockId = '';
        const docHeight = Math.max(
          document.documentElement ? document.documentElement.scrollHeight : 0,
          document.body ? document.body.scrollHeight : 0,
        );
        const scrollBottom = window.scrollY + window.innerHeight;
        if (docHeight > window.innerHeight + 16 && docHeight - scrollBottom <= 24) {
          const lastId = sections[sections.length - 1].id;
          if (lastId && lastId !== activeId) setActive(lastId, true);
          return;
        }
        const line = computeActivationLine();
        let chosen = sections[0].id;
        for (let i = 0; i < sections.length; i++) {
          const rect = sections[i].getBoundingClientRect();
          if (rect.top <= line) chosen = sections[i].id;
        }
        if (chosen && chosen !== activeId) setActive(chosen, true);
      };

      const scheduleSync = () => {
        if (rafPending) return;
        rafPending = true;
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(syncFromScroll);
        } else {
          syncFromScroll();
        }
      };

      nav.addEventListener('click', (e) => {
        const link = e.target && e.target.closest ? e.target.closest('[data-settings-nav-link]') : null;
        if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const targetId = link.getAttribute('data-settings-target') || '';
        const targetEl = targetId ? document.getElementById(targetId) : null;
        if (!targetEl) return;
        e.preventDefault();
        clickLockId = targetId;
        clickLockUntil = Date.now() + 750;
        setActive(targetId, true);
        const reduced = prefersReducedMotion();
        if (typeof targetEl.scrollIntoView === 'function') {
          targetEl.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        }
        try {
          if (typeof history !== 'undefined' && typeof history.replaceState === 'function') {
            history.replaceState(null, '', '#' + targetId);
          }
        } catch (error) {
          console.warn('[touched.page] Settings hash update failed:', error);
        }
      });

      const releaseClickLock = () => { clickLockId = ''; clickLockUntil = 0; };
      nav.addEventListener('scroll', scheduleEdgeSync, { passive: true });
      window.addEventListener('wheel', releaseClickLock, { passive: true });
      window.addEventListener('touchstart', releaseClickLock, { passive: true });
      window.addEventListener('scroll', scheduleSync, { passive: true });
      window.addEventListener('resize', () => {
        scheduleSync();
        scheduleEdgeSync();
      }, { passive: true });
      if (typeof ResizeObserver === 'function') {
        const navObserver = new ResizeObserver(scheduleEdgeSync);
        navObserver.observe(nav);
      }
      if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
        document.fonts.ready.then(scheduleEdgeSync).catch((error) => {
          console.warn('[touched.page] Settings nav font-ready sync failed:', error);
        });
      }
      window.addEventListener('hashchange', () => {
        const mapped = resolveSectionIdForHash(window.location.hash);
        if (mapped) {
          clickLockId = mapped;
          clickLockUntil = Date.now() + 500;
          setActive(mapped, true);
        }
      });

      const initialHash = typeof window !== 'undefined' && window.location ? window.location.hash : '';
      const initialSectionId = resolveSectionIdForHash(initialHash);
      if (initialSectionId) {
        clickLockId = initialSectionId;
        clickLockUntil = Date.now() + 750;
        setActive(initialSectionId, false);
        const exactTarget = document.getElementById(initialHash.replace(/^#/, ''));
        const scrollTarget = exactTarget || document.getElementById(initialSectionId);
        if (scrollTarget && typeof scrollTarget.scrollIntoView === 'function') {
          requestAnimationFrame(() => {
            scrollTarget.scrollIntoView({ behavior: 'auto', block: 'start' });
            const activeLink = nav.querySelector('[data-settings-target="' + initialSectionId + '"]');
            if (activeLink) ensurePillVisible(activeLink, false);
            syncScrollEdges();
          });
        }
      } else {
        setActive(sections[0].id, false);
        scheduleSync();
      }
      syncScrollEdges();
    })();
`;
}
