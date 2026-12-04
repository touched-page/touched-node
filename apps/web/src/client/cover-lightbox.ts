import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderCoverLightboxScript(config: ClientScriptConfig): ClientScriptParts {
  const lb = config.i18nStrings.coverLightbox ?? {
    openAria: 'View full cover',
    dialogAria: 'Full cover preview',
    closeAria: 'Close',
  };
  const openAriaJs = cfgJs(config, "TP_CFG.i18nStrings?.coverLightbox?.openAria || 'View full cover'", lb.openAria);
  const dialogAriaJs = cfgJs(config, "TP_CFG.i18nStrings?.coverLightbox?.dialogAria || 'Full cover preview'", lb.dialogAria);
  const closeAriaJs = cfgJs(config, "TP_CFG.i18nStrings?.coverLightbox?.closeAria || 'Close'", lb.closeAria);

  return {
    setup: `    let tpCoverLightboxReturnFocus = null;
    const isRealCoverArtworkUrl = (raw) => {
      const s = String(raw || '').trim();
      return Boolean(s) && !/^data:image\\/svg\\+xml/i.test(s);
    };
    const resolveLightboxCoverSrc = (raw, isNsfw) => {
      const trimmed = String(raw || '').trim();
      if (!trimmed) return '';
      if (isNsfw) {
        const m = /^\\/api\\/(?:proxy\\/image|image-proxy)\\?url=([^&]+)/i.exec(trimmed);
        if (m && m[1]) {
          try { return decodeURIComponent(m[1]); } catch (err) { console.warn('[touched.page] Lightbox URL decode fallback:', err); }
        }
      }
      return trimmed;
    };
    const syncCoverLightboxEl = (wrapEl, opts) => {
      if (!wrapEl) return;
      const src = String((opts && opts.src) || '').trim();
      const alt = String((opts && opts.alt) || '').trim();
      const isNsfw = Boolean(opts && opts.isNsfw);
      const blurred = Boolean(opts && opts.blurred);
      const hasArtwork = isRealCoverArtworkUrl(src);
      if (hasArtwork) {
        const openLbl = ${openAriaJs};
        wrapEl.classList.add('tp-cover-zoomable');
        wrapEl.setAttribute('data-cover-lightbox', '1');
        wrapEl.setAttribute('data-cover-lightbox-src', resolveLightboxCoverSrc(src, isNsfw));
        wrapEl.setAttribute('data-cover-lightbox-alt', alt);
        wrapEl.setAttribute('data-cover-lightbox-nsfw', isNsfw ? '1' : '0');
        wrapEl.setAttribute('data-cover-lightbox-label', openLbl);
        if (!blurred) {
          wrapEl.setAttribute('role', 'button');
          wrapEl.setAttribute('tabindex', '0');
          wrapEl.setAttribute('aria-label', openLbl);
          wrapEl.setAttribute('title', openLbl);
        }
      } else {
        wrapEl.classList.remove('tp-cover-zoomable');
        wrapEl.removeAttribute('data-cover-lightbox');
        wrapEl.removeAttribute('data-cover-lightbox-src');
        wrapEl.removeAttribute('data-cover-lightbox-alt');
        wrapEl.removeAttribute('data-cover-lightbox-nsfw');
        wrapEl.removeAttribute('data-cover-lightbox-label');
        if (!blurred) {
          wrapEl.removeAttribute('role');
          wrapEl.removeAttribute('tabindex');
          wrapEl.removeAttribute('aria-label');
          wrapEl.removeAttribute('title');
        }
      }
    };
    const ensureCoverLightboxDialog = () => {
      let dlg = document.getElementById('tp-cover-lightbox');
      if (dlg) return dlg;
      dlg = document.createElement('dialog');
      dlg.id = 'tp-cover-lightbox';
      dlg.className = 'tp-cover-lightbox';
      dlg.setAttribute('tabindex', '-1');
      dlg.setAttribute('data-cover-lightbox-dialog', '');
      dlg.setAttribute('aria-label', ${dialogAriaJs});
      dlg.innerHTML =
        '<button type="button" class="tp-cover-lightbox-close" data-cover-lightbox-close aria-label="' +
        String(${closeAriaJs}).replace(/"/g, '&quot;') +
        '"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
        '<div class="tp-cover-lightbox-stage" data-cover-lightbox-stage>' +
        '<img class="tp-cover-lightbox-img" data-cover-lightbox-img referrerpolicy="no-referrer" alt="" />' +
        '</div>';
      const closeDlg = () => {
        if (typeof dlg.close === 'function') {
          try { if (dlg.open) dlg.close(); } catch (err) { console.warn('[touched.page] Lightbox close fallback:', err); dlg.removeAttribute('open'); }
        } else {
          dlg.removeAttribute('open');
        }
      };
      dlg.addEventListener('click', (ev) => {
        if (ev.target === dlg || ev.target.closest('[data-cover-lightbox-close]') || (ev.target && ev.target.hasAttribute && ev.target.hasAttribute('data-cover-lightbox-stage'))) {
          ev.preventDefault();
          ev.stopPropagation();
          closeDlg();
        }
      });
      dlg.addEventListener('close', () => {
        const img = dlg.querySelector('[data-cover-lightbox-img]');
        if (img) {
          img.removeAttribute('src');
          img.removeAttribute('data-no-proxy');
          img.removeAttribute('data-nsfw-img');
        }
        const prev = tpCoverLightboxReturnFocus;
        tpCoverLightboxReturnFocus = null;
        if (prev && prev.isConnected && typeof prev.focus === 'function') {
          try { prev.focus({ preventScroll: true }); } catch (err) { console.warn('[touched.page] Focus restore fallback:', err); }
        }
      });
      document.body.appendChild(dlg);
      return dlg;
    };
    const openCoverLightbox = (triggerEl) => {
      if (!triggerEl || triggerEl.classList.contains('is-nsfw-blurred')) return false;
      const innerImg = triggerEl.querySelector('img');
      const isNsfw = triggerEl.getAttribute('data-cover-lightbox-nsfw') === '1' || Boolean(innerImg && innerImg.getAttribute('data-nsfw-img') === '1');
      const rawSrc = triggerEl.getAttribute('data-cover-lightbox-src') || (innerImg && innerImg.getAttribute('src')) || '';
      const safeSrc = resolveLightboxCoverSrc(rawSrc, isNsfw);
      if (!isRealCoverArtworkUrl(safeSrc)) return false;
      const dlg = ensureCoverLightboxDialog();
      const img = dlg.querySelector('[data-cover-lightbox-img]');
      const closeBtn = dlg.querySelector('[data-cover-lightbox-close]');
      dlg.setAttribute('aria-label', ${dialogAriaJs});
      if (closeBtn) closeBtn.setAttribute('aria-label', ${closeAriaJs});
      if (img) {
        img.setAttribute('referrerpolicy', 'no-referrer');
        if (isNsfw) {
          img.setAttribute('data-no-proxy', '1');
          img.setAttribute('data-nsfw-img', '1');
        } else {
          img.removeAttribute('data-no-proxy');
          img.removeAttribute('data-nsfw-img');
        }
        img.setAttribute('alt', triggerEl.getAttribute('data-cover-lightbox-alt') || (innerImg && innerImg.getAttribute('alt')) || '');
        img.setAttribute('src', safeSrc);
      }
      tpCoverLightboxReturnFocus = triggerEl;
      if (typeof dlg.showModal === 'function') {
        if (!dlg.open) dlg.showModal();
        if (typeof dlg.focus === 'function') dlg.focus({ preventScroll: true });
      } else {
        dlg.setAttribute('open', '');
      }
      return true;
    };
`,
    clicks: {
      coverLightbox: `      const lightboxTrigger = e.target.closest('[data-cover-lightbox="1"]');
      if (lightboxTrigger && !lightboxTrigger.classList.contains('is-nsfw-blurred') && !e.target.closest('[data-nsfw-reblur-chip]')) {
        e.preventDefault();
        e.stopPropagation();
        openCoverLightbox(lightboxTrigger);
        return;
      }
`,
    },
    after: `    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
      const target = e.target;
      if (!target || !target.matches || !target.matches('[data-cover-lightbox="1"]')) return;
      if (target.classList.contains('is-nsfw-blurred')) return;
      e.preventDefault();
      e.stopPropagation();
      openCoverLightbox(target);
    });
    window.addEventListener('popstate', () => {
      const dlg = document.getElementById('tp-cover-lightbox');
      if (dlg && dlg.open && typeof dlg.close === 'function') dlg.close();
    });
`,
  };
}
