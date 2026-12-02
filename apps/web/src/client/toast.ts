export function renderToastScript(): string {
  return `    let tpToastTimer = null;
    let tpToastOnAction = null;
    const ensureGlobalToast = () => {
      let el = document.getElementById('tp-global-toast');
      if (!el && document.body) {
        el = document.createElement('div');
        el.id = 'tp-global-toast';
        el.className = 'tp-global-toast';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'polite');
        if (typeof el.showPopover === 'function') {
          el.setAttribute('popover', 'manual');
        }
        el.hidden = true;
        el.innerHTML = '<span class="tp-global-toast-dot" aria-hidden="true"></span><span class="tp-global-toast-msg" data-tp-toast-msg></span><a class="tp-global-toast-action" data-tp-toast-action hidden></a><button type="button" class="tp-global-toast-action tp-global-toast-btn" data-tp-toast-btn hidden></button>';
        el.addEventListener('click', (ev) => {
          const btn = ev.target && ev.target.closest ? ev.target.closest('[data-tp-toast-btn]') : null;
          if (!btn) return;
          ev.preventDefault();
          const fn = tpToastOnAction;
          tpToastOnAction = null;
          hideGlobalToast();
          if (typeof fn === 'function') fn();
        });
        document.body.appendChild(el);
      }
      return el;
    };
    const hideGlobalToast = () => {
      tpToastOnAction = null;
      const el = document.getElementById('tp-global-toast');
      if (!el) return;
      el.classList.remove('is-visible');
      if (typeof el.hidePopover === 'function') {
        try {
          if (el.matches(':popover-open')) el.hidePopover();
        } catch (error) {
          console.warn('[touched.page] Toast hidePopover fallback:', error);
        }
      }
      el.hidden = true;
    };
    const showToast = (input) => {
      const opts = typeof input === 'string' ? { message: input } : (input || {});
      const message = String(opts.message || '').trim();
      if (!message) return;
      const el = ensureGlobalToast();
      if (!el) return;
      const msgEl = el.querySelector('[data-tp-toast-msg]');
      const actionEl = el.querySelector('[data-tp-toast-action]');
      const btnEl = el.querySelector('[data-tp-toast-btn]');
      if (msgEl) msgEl.textContent = message;
      const hasLinkAction = Boolean(opts.actionLabel && opts.actionHref);
      const hasCallbackAction = Boolean(opts.actionLabel && typeof opts.onAction === 'function');
      tpToastOnAction = hasCallbackAction ? opts.onAction : null;
      if (actionEl) {
        if (hasLinkAction && !hasCallbackAction) {
          actionEl.textContent = String(opts.actionLabel);
          actionEl.setAttribute('href', String(opts.actionHref));
          actionEl.hidden = false;
        } else {
          actionEl.textContent = '';
          actionEl.removeAttribute('href');
          actionEl.hidden = true;
        }
      }
      if (btnEl) {
        if (hasCallbackAction) {
          btnEl.textContent = String(opts.actionLabel);
          btnEl.hidden = false;
        } else {
          btnEl.textContent = '';
          btnEl.hidden = true;
        }
      }
      const isError = opts.tone === 'error';
      el.classList.toggle('is-error', isError);
      el.setAttribute('role', isError ? 'alert' : 'status');
      el.hidden = false;
      if (typeof el.showPopover === 'function') {
        try {
          if (el.matches(':popover-open') && typeof el.hidePopover === 'function') el.hidePopover();
          el.showPopover();
        } catch (error) {
          console.warn('[touched.page] Toast showPopover fallback:', error);
        }
      }
      void el.offsetWidth;
      el.classList.add('is-visible');
      clearTimeout(tpToastTimer);
      const duration = Number(opts.durationMs) > 0 ? Number(opts.durationMs) : ((hasLinkAction || hasCallbackAction) ? 5000 : 3200);
      tpToastTimer = setTimeout(hideGlobalToast, duration);
    };
    if (typeof window !== 'undefined') window.tpShowToast = showToast;
`;
}
