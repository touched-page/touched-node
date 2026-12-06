import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderTopicPageScript(config: ClientScriptConfig): ClientScriptParts {
  const linkCopied = config.i18nStrings.topicPage?.linkCopied || 'Topic link copied';
  const copyFailed = config.i18nStrings.topicPage?.copyFailed || config.i18nStrings.copyFailed || 'Copy failed';
  const linkCopiedJs = cfgJs(config, "TP_CFG.i18nStrings?.topicPage?.linkCopied || 'Topic link copied'", linkCopied);
  const copyFailedJs = cfgJs(config, "TP_CFG.i18nStrings?.topicPage?.copyFailed || TP_CFG.i18nStrings?.copyFailed || 'Copy failed'", copyFailed);
  return {
    setup: '',
    clicks: {
      topicPage: `      const copyTopicBtn = e.target.closest('[data-copy-topic-url]');
      if (copyTopicBtn) {
        e.preventDefault();
        e.stopPropagation();
        const rawTarget = (copyTopicBtn.getAttribute('data-copy-topic-url') || '').trim();
        if (!rawTarget) return;
        let fullUrl = rawTarget;
        try {
          fullUrl = new URL(rawTarget, location.origin).href;
        } catch (error) {
          console.warn('[touched.page] Topic copy URL resolve failed:', error);
        }
        const finishCopy = (ok) => {
          if (ok) {
            copyTopicBtn.classList.add('is-copied');
            copyTopicBtn.setAttribute('data-copied', 'true');
            clearTimeout(copyTopicBtn._tpCopyTimer);
            copyTopicBtn._tpCopyTimer = setTimeout(() => {
              copyTopicBtn.classList.remove('is-copied');
              copyTopicBtn.removeAttribute('data-copied');
            }, 1800);
            const customToastMsg = (copyTopicBtn.getAttribute('data-copy-toast-message') || '').trim();
            if (typeof showToast === 'function') showToast({ message: customToastMsg || ${linkCopiedJs} });
          } else if (typeof showToast === 'function') {
            showToast({ message: ${copyFailedJs}, tone: 'error' });
          }
        };
        const fallbackCopyText = (val) => {
          try {
            const ta = document.createElement('textarea');
            ta.value = val;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            const mount = copyTopicBtn.closest('dialog') || document.body;
            mount.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            ta.remove();
            return ok;
          } catch (error) {
            console.warn('[touched.page] Topic clipboard fallback failed:', error);
            return false;
          }
        };
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(fullUrl).then(() => finishCopy(true)).catch((error) => {
            console.warn('[touched.page] Topic clipboard API failed, falling back:', error);
            finishCopy(fallbackCopyText(fullUrl));
          });
        } else {
          finishCopy(fallbackCopyText(fullUrl));
        }
        return;
      }
      const topicViewBtn = e.target.closest('[data-topic-view-btn]');
      if (topicViewBtn) {
        const pageRoot = topicViewBtn.closest('[data-topic-page]');
        const nextView = topicViewBtn.getAttribute('data-topic-view-btn');
        if (pageRoot && (nextView === 'list' || nextView === 'tier')) {
          e.preventDefault();
          if (typeof hideTmHoverCard === 'function') hideTmHoverCard(true);
          pageRoot.querySelectorAll('[data-topic-view-btn]').forEach((btn) => {
            const active = btn.getAttribute('data-topic-view-btn') === nextView;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-selected', String(active));
          });
          pageRoot.querySelectorAll('[data-topic-view-panel]').forEach((panel) => {
            panel.hidden = panel.getAttribute('data-topic-view-panel') !== nextView;
          });
          try {
            const nextUrl = new URL(location.href);
            nextUrl.searchParams.set('view', nextView);
            history.replaceState(history.state, '', nextUrl.href);
            if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
          } catch (error) {
            console.warn('[touched.page] Topic view URL update failed:', error);
          }
          if (typeof syncWebScrollbar === 'function') requestAnimationFrame(syncWebScrollbar);
          return;
        }
      }
`,
    },
    after: '',
  };
}
