export const NAV_SCROLLBAR_SCRIPT = `    const webScrollbar = document.getElementById('tp-web-scrollbar') || document.querySelector('[data-web-scrollbar]');
    const webScrollbarThumb = document.getElementById('tp-web-scrollbar-thumb') || document.querySelector('[data-web-scrollbar-thumb]');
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
`;
