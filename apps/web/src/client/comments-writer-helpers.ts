import type { ClientScriptConfig } from './index.js';
import { isStaticRuntimeConfig } from './runtime-config.js';
import { localeContext, t } from '../i18n.js';
import { renderClientCommentMarkdownHelper } from '../utils/comment-markdown.js';

export function renderCommentHelpersScript(config: ClientScriptConfig): string {
  const staticMode = isStaticRuntimeConfig(config);
  const expandTpl = staticMode
    ? "(TP_CFG.i18nStrings?.showMoreRepliesTpl || TP_CFG.i18nStrings?.expandAllRepliesTpl || 'Show {count} more replies')"
    : JSON.stringify(localeContext.run(config.locale || 'zh-CN', () => t('comments.showMoreReplies')));
  const collapseTpl = staticMode
    ? "(TP_CFG.i18nStrings?.collapseAllRepliesTpl || 'Hide {count} replies')"
    : JSON.stringify(localeContext.run(config.locale || 'zh-CN', () => t('comments.collapseAllReplies')));
  const errFallback = staticMode
    ? "(TP_CFG.i18nStrings?.social?.commentSubmitFailed || TP_CFG.i18nStrings?.saveFailed || 'Failed to post comment')"
    : JSON.stringify(config.i18nStrings?.social?.commentSubmitFailed || config.i18nStrings?.saveFailed || 'Failed to post comment');
  const errElig = staticMode
    ? "(TP_CFG.i18nStrings?.social?.commentEligibilityRequired || 'Replying requires public publishing eligibility. Unlock it in Settings.')"
    : JSON.stringify(config.i18nStrings?.social?.commentEligibilityRequired || localeContext.run(config.locale || 'zh-CN', () => t('social.commentEligibilityRequired')));
  const errReviewOff = staticMode
    ? "(TP_CFG.i18nStrings?.social?.commentReviewDisabled || 'Comments are not available on reviews.')"
    : JSON.stringify(config.i18nStrings?.social?.commentReviewDisabled || localeContext.run(config.locale || 'zh-CN', () => t('social.commentReviewDisabled')));
  const errAuthorOff = staticMode
    ? "(TP_CFG.i18nStrings?.social?.commentAuthorDisabled || 'The author has turned off replies.')"
    : JSON.stringify(config.i18nStrings?.social?.commentAuthorDisabled || localeContext.run(config.locale || 'zh-CN', () => t('social.commentAuthorDisabled')));
  return String.raw`    const TP_COMMENT_TEXTAREA_SEL = 'textarea[data-comment-input], textarea[name="content"], textarea[name="reply"]';
    const getCommentTextareaEl = (root) => (root ? root.querySelector(TP_COMMENT_TEXTAREA_SEL) : null);
    const getCommentInputEl = (root) => (root ? (root.querySelector(TP_COMMENT_TEXTAREA_SEL) || root.querySelector('[data-comment-input], [name="content"], [name="reply"]')) : null);
    const mapCommentSubmitError = (data) => {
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
${renderClientCommentMarkdownHelper()}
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
      if (typeof closeCommentLinkBar === 'function') closeCommentLinkBar(form, false);
      const input = getCommentInputEl(form);
      if (input) {
        const defaultPh = input.getAttribute('data-default-placeholder') ?? input.placeholder;
        if (typeof syncCommentComposerPlaceholder === 'function') syncCommentComposerPlaceholder(form, defaultPh);
        else input.placeholder = defaultPh;
        if (!form.classList.contains('is-live-editor')) input.hidden = false;
      }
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
      if (e.key === 'Escape' && e.target?.matches?.(TP_COMMENT_TEXTAREA_SEL) && e.target.closest?.('.tp-article-reply-form.is-inline-mounted')) {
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
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && e.target?.matches?.(TP_COMMENT_TEXTAREA_SEL)) {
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
        const input = getCommentInputEl(drawer);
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
      if (e.target.matches?.(TP_COMMENT_TEXTAREA_SEL)) {
        const form = e.target.closest('[data-inline-reply-form]');
        if (typeof updateCommentComposerCount === 'function') {
          updateCommentComposerCount(form, e.target.value || '');
        } else {
          const count = form?.querySelector('[data-comment-char-count]');
          const len = Array.from(e.target.value || '').length;
          if (count) count.textContent = len + ' / 2000';
          const box = form?.querySelector('.tp-comment-composer-box');
          if (box) { box.classList.toggle('has-content', len > 0); box.classList.toggle('is-near-limit', len >= 1800 && len <= 2000); box.classList.toggle('is-over-limit', len > 2000); }
        }
        autoGrowReplyTextarea(e.target);
      }
    });
`;
}
