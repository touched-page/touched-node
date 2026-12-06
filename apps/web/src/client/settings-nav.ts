export function renderSettingsNavScript(): string {
  return `
    const initSettingsSectionNavMount = (signal) => {
      const shell = document.querySelector('[data-settings-shell]');
      const nav = document.querySelector('[data-settings-nav]');
      if (!nav) return;
      const evOpt = signal ? { signal } : undefined;
      const passiveOpt = signal ? { passive: true, signal } : { passive: true };
      const links = Array.from(nav.querySelectorAll('[data-settings-nav-link]'));
      const sections = Array.from(document.querySelectorAll('[data-settings-section]'));
      if (!links.length || !sections.length) return;
      const sectionIds = new Set(sections.map((el) => el.id).filter(Boolean));
      const mobRows = Array.from(shell?.querySelectorAll('[data-settings-mob-row]') || []);
      const mobTitleEl = shell?.querySelector('[data-settings-mob-title]');
      const mobSaveBtn = shell?.querySelector('[data-settings-mob-save]');
      const mobBackBtn = shell?.querySelector('[data-settings-mob-back]');
      let lastMobileRow = null;
      const mobLabels = {};
      mobRows.forEach((row) => {
        const id = row.getAttribute('data-settings-mob-row');
        const label = row.getAttribute('data-settings-mob-label') || row.querySelector('.tp-settings-mob-row-title')?.textContent?.trim() || '';
        if (id && label) mobLabels[id] = label;
      });

      let activeId = sections[0].id;
      let clickLockId = '';
      let clickLockUntil = 0;
      let rafPending = false;

      const isMobileSettings = () => typeof window !== 'undefined' && window.innerWidth <= 860;
      const prefersReducedMotion = () =>
        typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const resolveSectionIdForHash = (rawHash) => {
        const clean = String(rawHash || '').replace(/^#/, '').trim();
        if (!clean) return '';
        if (sectionIds.has(clean)) return clean;
        const target = document.getElementById(clean);
        const ancestor = target && target.closest ? target.closest('[data-settings-section]') : null;
        return ancestor && ancestor.id && sectionIds.has(ancestor.id) ? ancestor.id : '';
      };

      const buildSettingsUrl = (hash) => {
        try {
          const url = new URL(window.location.href);
          if (url.pathname.startsWith('/settings/')) url.pathname = '/settings';
          url.searchParams.delete('saved');
          url.searchParams.delete('keyCreated');
          url.searchParams.delete('linked');
          url.searchParams.delete('error');
          url.hash = hash || '';
          return url.pathname + url.search + url.hash;
        } catch (error) {
          console.warn('[touched.page] Settings URL build failed:', error);
          return '/settings' + (hash || '');
        }
      };

      const setActive = (nextId) => {
        if (!nextId || !sectionIds.has(nextId)) return;
        activeId = nextId;
        links.forEach((link) => {
          const isMatch = link.getAttribute('data-settings-target') === nextId;
          link.classList.toggle('is-active', isMatch);
          if (isMatch) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      };

      const applyMobileView = (sectionId, scrollTop) => {
        if (!shell) return;
        if (sectionId && sectionIds.has(sectionId)) {
          shell.setAttribute('data-mobile-view', 'section');
          shell.setAttribute('data-mobile-section', sectionId);
          if (mobTitleEl && mobLabels[sectionId]) mobTitleEl.textContent = mobLabels[sectionId];
          if (mobSaveBtn) mobSaveBtn.hidden = sectionId !== 'settings-profile';
          setActive(sectionId);
        } else {
          shell.setAttribute('data-mobile-view', 'home');
          shell.removeAttribute('data-mobile-section');
          if (mobSaveBtn) mobSaveBtn.hidden = true;
        }
        if (scrollTop && isMobileSettings() && typeof window.scrollTo === 'function') {
          window.scrollTo(0, 0);
        }
      };

      const computeActivationLine = () => {
        const header = document.querySelector('.site-header');
        const headerBottom = header ? header.getBoundingClientRect().bottom : 62;
        return Math.max(88, headerBottom + 36);
      };

      const syncFromScroll = () => {
        rafPending = false;
        if (isMobileSettings()) return;
        if (clickLockId && Date.now() < clickLockUntil) {
          setActive(clickLockId);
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
          if (lastId && lastId !== activeId) setActive(lastId);
          return;
        }
        const line = computeActivationLine();
        let chosen = sections[0].id;
        for (let i = 0; i < sections.length; i++) {
          const rect = sections[i].getBoundingClientRect();
          if (rect.top <= line) chosen = sections[i].id;
        }
        if (chosen && chosen !== activeId) setActive(chosen);
      };

      const scheduleSync = () => {
        if (rafPending || isMobileSettings()) return;
        rafPending = true;
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(syncFromScroll);
        else syncFromScroll();
      };

      // Desktop left sticky directory click
      nav.addEventListener('click', (e) => {
        const link = e.target && e.target.closest ? e.target.closest('[data-settings-nav-link]') : null;
        if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const targetId = link.getAttribute('data-settings-target') || '';
        const targetEl = targetId ? document.getElementById(targetId) : null;
        if (!targetEl) return;
        e.preventDefault();
        clickLockId = targetId;
        clickLockUntil = Date.now() + 750;
        setActive(targetId);
        if (typeof targetEl.scrollIntoView === 'function') {
          targetEl.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
        }
        try {
          if (typeof history !== 'undefined' && typeof history.replaceState === 'function') {
            history.replaceState(null, '', '#' + targetId);
          }
        } catch (error) {
          console.warn('[touched.page] Settings hash update failed:', error);
        }
      }, evOpt);

      // Mobile Scheme A — iOS drill-in row tap
      mobRows.forEach((row) => {
        row.addEventListener('click', (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          const targetId = row.getAttribute('data-settings-mob-row') || '';
          if (!targetId || !sectionIds.has(targetId)) return;
          e.preventDefault();
          lastMobileRow = row;
          applyMobileView(targetId, true);
          mobTitleEl?.focus({ preventScroll: true });
          try {
            if (typeof history !== 'undefined' && typeof history.pushState === 'function') {
              history.pushState({ settingsMobileSection: targetId, fromOverview: true }, '', buildSettingsUrl('#' + targetId));
            }
          } catch (error) {
            console.warn('[touched.page] Settings mobile pushState failed:', error);
          }
        }, evOpt);
      });

      // Mobile Scheme A — Sticky subbar Back button
      if (mobBackBtn) {
        mobBackBtn.addEventListener('click', (e) => {
          e.preventDefault();
          const hasOverviewHistory = Boolean(
            typeof history !== 'undefined' &&
            history.state &&
            history.state.fromOverview,
          );
          if (hasOverviewHistory && typeof history.back === 'function') {
            history.back();
            return;
          }
          applyMobileView('', true);
          lastMobileRow?.focus({ preventScroll: true });
          try {
            if (typeof history !== 'undefined' && typeof history.replaceState === 'function') {
              history.replaceState(null, '', buildSettingsUrl(''));
            }
          } catch (error) {
            console.warn('[touched.page] Settings mobile back replaceState failed:', error);
          }
        }, evOpt);
      }

      const scrollToChildAnchor = (rawHash, sectionId) => {
        const clean = String(rawHash || '').replace(/^#/, '').trim();
        if (!clean || clean === sectionId) return false;
        const target = document.getElementById(clean);
        if (!target || typeof target.scrollIntoView !== 'function') return false;
        const doScroll = () => target.scrollIntoView({ behavior: 'auto', block: 'start' });
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(doScroll);
        else doScroll();
        return true;
      };

      const handleLocationSync = () => {
        if (window.location.pathname !== '/settings') return;
        const oldSection = shell?.getAttribute('data-mobile-section');
        const mapped = resolveSectionIdForHash(window.location.hash);
        if (mapped) {
          const cleanHash = String(window.location.hash || '').replace(/^#/, '').trim();
          const hasChildAnchor = Boolean(cleanHash && cleanHash !== mapped && document.getElementById(cleanHash));
          clickLockId = mapped;
          clickLockUntil = Date.now() + 500;
          applyMobileView(mapped, isMobileSettings() && !hasChildAnchor);
          if (hasChildAnchor) {
            scrollToChildAnchor(window.location.hash, mapped);
          } else if (isMobileSettings() && oldSection !== mapped) {
            mobTitleEl?.focus({ preventScroll: true });
          }
        } else if (isMobileSettings()) {
          applyMobileView('', true);
          if (oldSection) lastMobileRow?.focus({ preventScroll: true });
        }
      };

      const releaseClickLock = () => { clickLockId = ''; clickLockUntil = 0; };
      window.addEventListener('wheel', releaseClickLock, passiveOpt);
      window.addEventListener('touchstart', releaseClickLock, passiveOpt);
      window.addEventListener('scroll', scheduleSync, passiveOpt);
      let wasMobile = isMobileSettings();
      window.addEventListener('resize', () => {
        const mobile = isMobileSettings();
        if (mobile && !wasMobile) handleLocationSync();
        if (!mobile) scheduleSync();
        wasMobile = mobile;
      }, passiveOpt);
      window.addEventListener('hashchange', handleLocationSync, evOpt);
      window.addEventListener('popstate', handleLocationSync, evOpt);

      const initialHash = typeof window !== 'undefined' && window.location ? window.location.hash : '';
      const hashSectionId = resolveSectionIdForHash(initialHash);
      const params = new URLSearchParams(window.location.search);
      const hasFreshKey = params.get('keyCreated') === '1' || Boolean(document.querySelector('.tp-raw-key-banner'));
      const ssrSectionId = shell ? (shell.getAttribute('data-mobile-section') || '') : '';
      const mobileSection = hasFreshKey ? 'settings-keys' : hashSectionId || ssrSectionId;
      const resolvedInitial = isMobileSettings() ? mobileSection : hashSectionId;

      if (resolvedInitial) {
        applyMobileView(resolvedInitial, false);
        if (isMobileSettings() && (hasFreshKey || !hashSectionId)) {
          try {
            if (typeof history !== 'undefined' && typeof history.replaceState === 'function') {
              history.replaceState({ settingsMobileSection: resolvedInitial }, '', buildSettingsUrl('#' + resolvedInitial));
            }
          } catch (error) {
            console.warn('[touched.page] Settings initial hash sync failed:', error);
          }
        }
        if (!isMobileSettings()) {
          clickLockId = resolvedInitial;
          clickLockUntil = Date.now() + 750;
          const exactTarget = initialHash ? document.getElementById(initialHash.replace(/^#/, '')) : null;
          const scrollTarget = exactTarget || document.getElementById(resolvedInitial);
          if (scrollTarget && typeof scrollTarget.scrollIntoView === 'function') {
            requestAnimationFrame(() => {
              scrollTarget.scrollIntoView({ behavior: 'auto', block: 'start' });
            });
          }
        } else if (hashSectionId) {
          scrollToChildAnchor(initialHash, resolvedInitial);
        }
      } else {
        applyMobileView('', false);
        setActive(sections[0].id);
        scheduleSync();
      }
    };
    if (typeof window !== 'undefined') window.__tpMountSettingsNav = initSettingsSectionNavMount;
    if (typeof tpDeferInitToMount === 'undefined') initSettingsSectionNavMount();
`;
}
