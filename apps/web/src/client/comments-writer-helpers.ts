import type { ClientScriptConfig } from './index.js';
import { localeContext, t } from '../i18n.js';

export function renderCommentHelpersScript(config: ClientScriptConfig): string {
  const expandTpl = JSON.stringify(localeContext.run(config.locale || 'zh-CN', () => t('comments.expandAllReplies')));
  const collapseTpl = JSON.stringify(localeContext.run(config.locale || 'zh-CN', () => t('comments.collapseAllReplies')));
  const errFallback = JSON.stringify(config.i18nStrings?.social?.commentSubmitFailed || config.i18nStrings?.saveFailed || 'Failed to post comment');
  const errElig = JSON.stringify(config.i18nStrings?.social?.commentEligibilityRequired || localeContext.run(config.locale || 'zh-CN', () => t('social.commentEligibilityRequired')));
  const errReviewOff = JSON.stringify(config.i18nStrings?.social?.commentReviewDisabled || localeContext.run(config.locale || 'zh-CN', () => t('social.commentReviewDisabled')));
  const errAuthorOff = JSON.stringify(config.i18nStrings?.social?.commentAuthorDisabled || localeContext.run(config.locale || 'zh-CN', () => t('social.commentAuthorDisabled')));
  return String.raw`    const mapCommentSubmitError = (data) => {
      const code = String(data?.code || '').trim();
      const raw = String(data?.errmsg || data?.error || '').trim();
      if (code === 'public_publish_required' || raw === 'public_publish_required' || /public publishing eligibility/i.test(raw)) return ${errElig};
      if (code === 'review_comments_disabled' || raw === 'review_comments_disabled') return ${errReviewOff};
      if (code === 'comments_disabled' || raw === 'comments_disabled' || /comments are disabled by the author/i.test(raw)) return ${errAuthorOff};
      return raw || ${errFallback};
    };
    const syncArticleCommentPillCount = (nextCount) => {
      const count = Math.max(0, Number(nextCount) || 0);
      const pillBtn = document.querySelector('.header-space-tabs [data-np-tab-btn="comments"]');
      if (pillBtn) {
        let badge = pillBtn.querySelector('.np-tab-count');
        if (count > 0) {
          if (!badge) {
            badge = document.createElement('span');
            badge.className = 'np-tab-count';
            pillBtn.appendChild(badge);
          }
          badge.textContent = String(count);
        } else if (badge) {
          badge.remove();
        }
        if (typeof scheduleLiquidGliderSync === 'function') scheduleLiquidGliderSync();
        else if (typeof syncLiquidGlider === 'function') requestAnimationFrame(() => syncLiquidGlider(null));
      }
      const tocLink = document.querySelector('.essay-toc-comments-link');
      if (tocLink) {
        const base = tocLink.getAttribute('data-base-label') || tocLink.textContent.replace(/\s*\(\d+\)\s*$/, '').trim();
        tocLink.setAttribute('data-base-label', base);
        tocLink.textContent = count > 0 ? (base + ' (' + count + ')') : base;
      }
    };
    const renderClientCommentMd = (raw) => String(raw).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
      .replace(/\x60([^\x60]+)\x60/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/~~([^~]+)~~/g, '<del>$1</del>').replace(/\|\|([^|]+)\|\|/g, '<span class="comment-spoiler">$1</span>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/^### (.*)$/gm, '<strong>$1</strong>').replace(/^&gt; (.*)$/gm, '<blockquote>$1</blockquote>')
      .replace(/(^|\s)@([^\s<]+)/g, '$1<span class="comment-mention">@$2</span>');
    const syncChildRepliesDrawer = (drawer, removeIfEmpty) => {
      if (!drawer || !drawer.isConnected) return;
      const summary = drawer.querySelector('summary'), count = drawer.querySelectorAll('.is-child-comment').length;
      if (count === 0) { if (removeIfEmpty) drawer.remove(); return; }
      if (!summary) return;
      const expandTpl = ${expandTpl}, collapseTpl = ${collapseTpl};
      const expandSpan = summary.querySelector('.tp-replies-expand-label'), collapseSpan = summary.querySelector('.tp-replies-collapse-label');
      if (expandSpan || collapseSpan) {
        if (expandSpan) expandSpan.textContent = expandTpl.replace('{count}', String(count));
        if (collapseSpan) collapseSpan.textContent = collapseTpl.replace('{count}', String(count));
      } else summary.textContent = (drawer.open ? collapseTpl : expandTpl).replace('{count}', String(count));
    };
    document.addEventListener('toggle', e => { if (e.target.matches?.('details.tp-child-more-drawer')) syncChildRepliesDrawer(e.target); }, true);
    const resetCommentReplyTarget = (form) => {
      if (!form) return;
      form.removeAttribute('data-reply-to-name');
      form.removeAttribute('data-reply-to-floor');
      form.removeAttribute('data-reply-pid');
      form.removeAttribute('data-reply-rid');
      form.closest('.comment-list')?.querySelectorAll('[data-reply-to]').forEach(btn => btn.classList.remove('is-active'));
      const input = form.querySelector('[name="reply"]'), preview = form.querySelector('[data-comment-preview-stage]'), toggle = form.querySelector('[data-comment-preview-toggle]');
      if (input) { input.placeholder = input.getAttribute('data-default-placeholder') ?? input.placeholder; input.hidden = false; }
      if (preview) preview.hidden = true; form.classList.remove('is-previewing');
      if (toggle) toggle.textContent = toggle.getAttribute('data-show-label') || toggle.textContent;
      const home = form.closest('.tp-article-comments-section')?.querySelector('[data-reply-form-home]');
      if (home && form.classList.contains('is-inline-mounted')) {
        home.insertAdjacentElement('afterend', form);
        form.classList.remove('is-inline-mounted');
      }
      const bar = form.querySelector('[data-replying-bar]');
      if (bar) {
        bar.hidden = true;
        bar.setAttribute('hidden', '');
      }
    };
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && e.target && e.target.matches && e.target.matches('.tp-article-reply-form.is-inline-mounted textarea[name="reply"]')) {
        resetCommentReplyTarget(e.target.closest('[data-inline-reply-form]'));
      }
      if (e.key === 'Escape' && e.target && e.target.matches && e.target.matches('details.reply-drawer input[name="reply"]')) {
        e.target.value = '';
        e.target.blur();
        const drawer = e.target.closest('details.reply-drawer');
        if (drawer) {
          resetCommentReplyTarget(drawer.querySelector('[data-inline-reply-form]'));
          drawer.removeAttribute('open');
          drawer.open = false;
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && e.target && e.target.matches && e.target.matches('textarea[name="reply"]')) {
        const form = e.target.closest('[data-inline-reply-form]');
        if (form) {
          e.preventDefault();
          if (typeof form.requestSubmit === 'function') form.requestSubmit();
          else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        }
      }
    });
    document.addEventListener('focusout', (e) => {
      const drawer = e.target && e.target.closest ? e.target.closest('details.reply-drawer[open]') : null;
      if (!drawer) return;
      setTimeout(() => {
        if (drawer.contains(document.activeElement)) return;
        const input = drawer.querySelector('[name="reply"]');
        if (!input || !input.value.trim()) {
          resetCommentReplyTarget(drawer.querySelector('[data-inline-reply-form]'));
          drawer.removeAttribute('open');
          drawer.open = false;
        }
      }, 150);
    });
    const autoGrowReplyTextarea = (ta) => {
      if (!ta || !ta.matches?.('.tp-article-reply-textarea')) return;
      ta.style.height = 'auto';
      if (ta.value) ta.style.height = Math.min(280, Math.max(68, ta.scrollHeight)) + 'px';
      else ta.style.height = '';
    };
    document.addEventListener('input', (e) => {
      if (e.target.matches?.('textarea[name="reply"]')) {
        const form = e.target.closest('[data-inline-reply-form]'), count = form?.querySelector('[data-comment-char-count]'), preview = form?.querySelector('[data-comment-preview-stage]');
        const len = Array.from(e.target.value || '').length;
        if (count) count.textContent = len + ' / 2000';
        const box = form?.querySelector('.tp-comment-composer-box');
        if (box) { box.classList.toggle('has-content', len > 0); box.classList.toggle('is-near-limit', len >= 1800); }
        autoGrowReplyTextarea(e.target);
        if (preview && !preview.hidden) preview.innerHTML = renderClientCommentMd(e.target.value || '');
      }
    });
`;
}
