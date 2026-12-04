import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs, isStaticRuntimeConfig } from './runtime-config.js';
import { renderBlogLiveWriterScript } from './blog-live-writer.js';
import { renderCommentHelpersScript } from './comments-writer-helpers.js';
import { localeContext, t } from '../i18n.js';

export function renderCommentsWriter(config: ClientScriptConfig): ClientScriptParts {
  const staticMode = isStaticRuntimeConfig(config);
  const commentSubmitFailed = config.i18nStrings?.social?.commentSubmitFailed || config.i18nStrings?.saveFailed || 'Failed to post comment';
  const commentDeleteFailed = config.i18nStrings?.social?.commentDeleteFailed || config.i18nStrings?.saveFailed || 'Failed to delete comment';
  const commentLikeFailed = config.i18nStrings?.social?.commentLikeFailed || config.i18nStrings?.saveFailed || 'Failed to update like';
  const replyTargetTplExpr = staticMode
    ? "(TP_CFG.i18nStrings?.replyTargetTpl || 'to {target}')"
    : JSON.stringify(localeContext.run(config.locale || 'zh-CN', () => t('comments.replyTarget')));
  return {
    setup: '',
    clicks: {
      carousel: `      const carouselBtn = e.target.closest('[data-carousel-prev], [data-carousel-next], [data-carousel-dot]');
      if (carouselBtn) {
        const shell = carouselBtn.closest('[data-carousel-root]');
        const track = shell ? shell.querySelector('[data-carousel-track]') : null;
        if (track) {
          const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
          const firstCard = track.querySelector('.poster-card');
          const gap = parseFloat(getComputedStyle(track).gap) || 20;
          const pitch = firstCard ? firstCard.getBoundingClientRect().width + gap : 220;
          const step = Math.max(pitch, Math.round(track.clientWidth / pitch) * pitch);
          let nextLeft = track.scrollLeft;
          if (carouselBtn.hasAttribute('data-carousel-dot')) {
            const idx = Number(carouselBtn.getAttribute('data-carousel-dot') || '0');
            nextLeft = idx === 0 ? 0 : maxScroll;
          } else if (carouselBtn.hasAttribute('data-carousel-next')) {
            nextLeft = track.scrollLeft >= maxScroll - 16 ? 0 : Math.min(maxScroll, track.scrollLeft + step);
          } else {
            nextLeft = track.scrollLeft <= 16 ? maxScroll : Math.max(0, track.scrollLeft - step);
          }
          track.scrollTo({ left: nextLeft, behavior: 'smooth' });
          shell.querySelectorAll('[data-carousel-dot]').forEach((d, i) => d.classList.toggle('is-active', (nextLeft > maxScroll / 2 ? 1 : 0) === i));
        }
        return;
      }
`,
      discover: `      const viewBtn = e.target.closest('[data-discover-view-btn]');
      if (viewBtn) {
        const view = viewBtn.getAttribute('data-discover-view-btn');
        document.querySelectorAll('[data-discover-view-btn]').forEach((b) => b.classList.toggle('is-active', b === viewBtn));
        document.querySelectorAll('[data-discover-view-panel]').forEach((p) => {
          p.style.display = p.getAttribute('data-discover-view-panel') === view ? '' : 'none';
        });
        return;
      }
      const shelfModeBtn = e.target.closest('[data-shelf-mode-btn]');
      if (shelfModeBtn) {
        const mode = shelfModeBtn.getAttribute('data-shelf-mode-btn');
        document.querySelectorAll('[data-shelf-mode-btn]').forEach((b) => b.classList.toggle('is-active', b === shelfModeBtn));
        document.querySelectorAll('[data-shelf-mode-panel]').forEach((p) => {
          p.style.display = p.getAttribute('data-shelf-mode-panel') === mode ? '' : 'none';
        });
        return;
      }
      const followDialogBtn = e.target.closest('[data-open-follow-dialog]');
      if (followDialogBtn) {
        const tab = followDialogBtn.getAttribute('data-open-follow-dialog') || 'following';
        const dialog = document.getElementById('np-follow-dialog');
        if (dialog) {
          e.preventDefault();
          dialog.querySelectorAll('[data-follow-panel]').forEach((panel) => {
            panel.style.display = panel.getAttribute('data-follow-panel') === tab ? '' : 'none';
          });
          dialog.querySelectorAll('[data-follow-tab]').forEach((t) => {
            const active = t.getAttribute('data-follow-tab') === tab;
            t.classList.toggle('is-active', active);
            t.setAttribute('aria-selected', String(active));
          });
          if (!dialog.hasAttribute('open')) {
            if (typeof dialog.showModal === 'function') {
              try { dialog.showModal(); } catch (error) { console.warn('[touched.page] Follow dialog showModal fallback:', error); dialog.setAttribute('open', ''); }
            } else {
              dialog.setAttribute('open', '');
            }
          }
        }
        return;
      }
      const mdBtn = e.target.closest('[data-comment-md]');
      if (mdBtn) {
        e.preventDefault();
        const input = mdBtn.closest('[data-inline-reply-form]')?.querySelector('textarea[name="reply"]');
        if (!input) return;
        const start = input.selectionStart, end = input.selectionEnd, selected = input.value.slice(start, end);
        const syntax = { bold: ['**', '**'], italic: ['*', '*'], heading: ['### ', ''], quote: ['> ', ''], code: [String.fromCharCode(96), String.fromCharCode(96)], link: ['[', '](https://)'], list: ['- ', ''], strike: ['~~', '~~'], spoiler: ['||', '||'] }[mdBtn.getAttribute('data-comment-md')];
        if (syntax) {
          input.setRangeText(syntax[0] + (selected || (mdBtn.getAttribute('data-comment-md') === 'link' ? 'text' : '')) + syntax[1], start, end, 'end');
          input.focus(); input.dispatchEvent(new Event('input', { bubbles: true }));
        }
        return;
      }
      const previewBtn = e.target.closest('[data-comment-preview-toggle]');
      if (previewBtn) {
        e.preventDefault();
        const form = previewBtn.closest('[data-inline-reply-form]'), input = form?.querySelector('textarea[name="reply"]'), stage = form?.querySelector('[data-comment-preview-stage]');
        if (input && stage) {
          const isPreviewing = stage.hidden;
          stage.hidden = !isPreviewing;
          input.hidden = isPreviewing;
          form.classList.toggle('is-previewing', isPreviewing);
          previewBtn.classList.toggle('is-active', isPreviewing);
          previewBtn.setAttribute('aria-pressed', String(isPreviewing));
          const renderedPreview = renderClientCommentMd(input.value || '');
          const emptyPreviewText = stage.getAttribute('data-empty-preview') || '';
          stage.innerHTML = renderedPreview || (emptyPreviewText ? '<p class="tp-comment-preview-empty">' + escapeCommentHtml(emptyPreviewText) + '</p>' : '');
          previewBtn.textContent = previewBtn.getAttribute(isPreviewing ? 'data-hide-label' : 'data-show-label') || previewBtn.textContent;
        }
        return;
      }
      const replyBtn = e.target.closest('[data-reply-to]');
      if (replyBtn) {
        const name = (replyBtn.getAttribute('data-reply-to') || '').replace(/^@+/, '').trim();
        const pid = replyBtn.getAttribute('data-comment-id') || '';
        const rid = replyBtn.getAttribute('data-reply-rid') || pid;
        const targetFloor = replyBtn.closest('.tp-comment-body')?.querySelector('[data-comment-floor]')?.getAttribute('data-comment-floor')
          || replyBtn.closest('[data-comment-item]')?.querySelector('[data-comment-floor]')?.getAttribute('data-comment-floor') || '';
        const list = replyBtn.closest('.comment-list');
        const drawer = list ? list.querySelector('details.reply-drawer') : null;
        if (drawer) {
          drawer.setAttribute('open', '');
          drawer.open = true;
        }
        const form = list ? list.querySelector('[data-inline-reply-form]') : null;
        if (replyBtn.classList.contains('is-active') && form?.classList.contains('is-inline-mounted')) { resetCommentReplyTarget(form); return; }
        const bar = form ? form.querySelector('[data-replying-bar]') : null;
        const label = form ? form.querySelector('[data-replying-label]') : null;
        resetCommentReplyTarget(form);
        list?.querySelectorAll('[data-reply-to]').forEach(btn => btn.classList.remove('is-active'));
        replyBtn.classList.add('is-active');
        if (form && bar && label && name) {
          form.setAttribute('data-reply-to-name', name);
          if (targetFloor) form.setAttribute('data-reply-to-floor', targetFloor);
          if (pid) form.setAttribute('data-reply-pid', pid);
          if (rid) form.setAttribute('data-reply-rid', rid);
          label.textContent = targetFloor ? (targetFloor + ' @' + name) : ('@' + name);
          bar.hidden = false;
          bar.removeAttribute('hidden');
        }
        if (form && form.classList.contains('tp-article-reply-form')) {
          const commentItem = replyBtn.closest('.tp-article-comment-item');
          const rowEl = commentItem ? Array.from(commentItem.children).find(child => child.matches('.tp-comment-row')) : null;
          const body = replyBtn.closest('.tp-comment-body')
            || (rowEl ? Array.from(rowEl.children).find(child => child.matches('.tp-comment-body')) : null)
            || (commentItem ? Array.from(commentItem.children).find(child => child.matches('.tp-comment-body')) : null);
          const mountAfter = body ? Array.from(body.children).find(child => child.matches('.tp-comment-actions-row'))
            || Array.from(body.children).find(child => child.matches('.comment-prose')) || commentItem : commentItem;
          if (mountAfter) {
            mountAfter.insertAdjacentElement('afterend', form);
            form.classList.add('is-inline-mounted');
          }
        }
        const input = list ? list.querySelector('[name="reply"]') : null;
        if (input) {
          if (!input.hasAttribute('data-default-placeholder')) input.setAttribute('data-default-placeholder', input.placeholder || '');
          if (form?.classList.contains('tp-article-reply-form')) input.placeholder = '@' + name + '...';
          if (!bar && name) input.value = '@' + name + ' ';
          if (typeof window !== 'undefined' && window.innerWidth <= 768) {
            try { input.focus({ preventScroll: true }); } catch (error) { console.warn('[touched.page] Focus fallback:', error); input.focus(); }
            if (form && typeof form.getBoundingClientRect === 'function') {
              requestAnimationFrame(() => {
                const rect = form.getBoundingClientRect();
                const dock = document.querySelector('.site-header');
                const dockTop = dock ? dock.getBoundingClientRect().top : (window.innerHeight - 76);
                const safeBottom = Math.min(window.innerHeight - 96, dockTop - 20);
                if (rect.bottom > safeBottom) {
                  window.scrollBy({ top: Math.ceil(rect.bottom - safeBottom), behavior: 'smooth' });
                } else if (rect.top < 16) {
                  window.scrollBy({ top: Math.floor(rect.top - 16), behavior: 'smooth' });
                }
              });
            }
          } else {
            input.focus();
          }
        }
        return;
      }
      const cancelReplyBtn = e.target.closest('[data-replying-cancel]');
      if (cancelReplyBtn) {
        const form = cancelReplyBtn.closest('[data-inline-reply-form]');
        resetCommentReplyTarget(form);
        form?.querySelector('[name="reply"]')?.focus();
        return;
      }
      const replySummary = e.target.closest('details.reply-drawer > summary');
      if (replySummary) {
        const drawer = replySummary.parentElement;
        setTimeout(() => {
          const input = drawer ? drawer.querySelector('[name="reply"]') : null;
          if (input && drawer.open) input.focus();
        }, 0);
      }
      const sortBtn = e.target.closest('[data-comment-sort]');
      if (sortBtn && sortBtn.closest('.tp-article-comments-section')) {
        const sortBy = sortBtn.getAttribute('data-comment-sort');
        const bar = sortBtn.closest('.tp-comment-sort-bar');
        bar?.querySelectorAll('[data-comment-sort]').forEach(btn => btn.classList.toggle('is-active', btn === sortBtn));
        const itemsBox = sortBtn.closest('.tp-article-comments-section')?.querySelector('[data-article-comments-items]');
        if (itemsBox) {
          const items = Array.from(itemsBox.children).filter(item => item.matches('.tp-article-comment-item'));
          items.sort((a, b) => {
            if (sortBy === 'like_desc') return (Number(b.getAttribute('data-likes')) || 0) - (Number(a.getAttribute('data-likes')) || 0);
            if (sortBy === 'insertedAt_asc') return String(a.getAttribute('data-created-at') || '').localeCompare(String(b.getAttribute('data-created-at') || ''));
            return String(b.getAttribute('data-created-at') || '').localeCompare(String(a.getAttribute('data-created-at') || ''));
          });
          items.forEach(item => itemsBox.appendChild(item));
        }
        return;
      }
      const likeBtn = e.target.closest('[data-like-comment]');
      if (likeBtn) {
        const id = likeBtn.getAttribute('data-like-comment') || '';
        if (!id || id === 'pending') return;
        const prevLiked = likeBtn.classList.contains('is-liked');
        const isLiked = !prevLiked;
        const count = likeBtn.querySelector('[data-like-count]');
        const prevCountText = count ? count.textContent || '' : '';
        const seq = (likeBtn._tpLikeSeq || 0) + 1;
        likeBtn._tpLikeSeq = seq;
        likeBtn.classList.toggle('is-liked', isLiked);
        likeBtn.setAttribute('aria-pressed', String(isLiked));
        const nextLikeCount = Math.max(0, (Number(prevCountText) || 0) + (isLiked ? 1 : -1));
        if (count) count.textContent = nextLikeCount > 0 ? String(nextLikeCount) : '';
        fetch('/api/comment/' + encodeURIComponent(id), {
          method: 'PUT', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ like: isLiked }),
        })
          .then((res) => { if (!res.ok) throw new Error('HTTP ' + res.status); if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache(); })
          .catch((error) => {
            if (likeBtn._tpLikeSeq === seq) {
              likeBtn.classList.toggle('is-liked', prevLiked);
              likeBtn.setAttribute('aria-pressed', String(prevLiked));
              if (count) count.textContent = prevCountText;
            }
            console.warn('[touched.page] Comment like failed:', error);
            if (typeof showToast === 'function') showToast({ message: ${cfgJs(config, "TP_CFG.i18nStrings?.social?.commentLikeFailed || TP_CFG.i18nStrings?.saveFailed || 'Failed to update like'", commentLikeFailed)}, tone: 'error' });
          });
        return;
      }
      const deleteCommentBtn = e.target.closest('[data-delete-comment]');
      if (deleteCommentBtn) {
        if (deleteCommentBtn.getAttribute('data-confirming') !== 'true') {
          deleteCommentBtn.setAttribute('data-prev-html', deleteCommentBtn.innerHTML);
          deleteCommentBtn.setAttribute('data-confirming', 'true');
          deleteCommentBtn.textContent = '✓?';
          setTimeout(() => {
            if (deleteCommentBtn.isConnected) {
              deleteCommentBtn.removeAttribute('data-confirming');
              deleteCommentBtn.innerHTML = deleteCommentBtn.getAttribute('data-prev-html') || '×';
              deleteCommentBtn.removeAttribute('data-prev-html');
            }
          }, 3000);
          return;
        }
        const origBtnHtml = deleteCommentBtn.getAttribute('data-prev-html') || '×';
        deleteCommentBtn.removeAttribute('data-confirming');
        deleteCommentBtn.innerHTML = origBtnHtml;
        deleteCommentBtn.removeAttribute('data-prev-html');
        const commentId = deleteCommentBtn.getAttribute('data-delete-comment') || '';
        const list = deleteCommentBtn.closest('.comment-list');
        const form = list ? list.querySelector('[data-inline-reply-form]') : null;
        const targetType = form ? (form.getAttribute('data-target-type') || 'work_state') : (deleteCommentBtn.closest('[data-article-id]') ? 'article' : 'work_state');
        const targetId = (form && form.getAttribute('data-target-id')) || deleteCommentBtn.closest('[data-review-id]')?.getAttribute('data-review-id') || deleteCommentBtn.closest('[data-footprint-id]')?.getAttribute('data-footprint-id') || deleteCommentBtn.closest('[data-article-id]')?.getAttribute('data-article-id') || '';
        const item = deleteCommentBtn.closest('.comment-item');
        const parentDrawer = item?.closest('details.tp-child-more-drawer');
        const parentDrawerParent = parentDrawer?.parentElement || null;
        const parentDrawerNext = parentDrawer?.nextSibling || null;
        const toRemove = [];
        const removedItems = new Set(item ? [item, ...item.querySelectorAll('.comment-item')] : []);
        if (list) list.querySelectorAll('[data-root-id], [data-parent-id]').forEach((node) => {
          if (node === item || (item && item.contains(node))) return;
          if (node.getAttribute('data-root-id') === commentId || node.getAttribute('data-parent-id') === commentId) {
            if (node.matches('.comment-item')) removedItems.add(node);
            node.querySelectorAll('.comment-item').forEach(child => removedItems.add(child));
            toRemove.push({ node, parent: node.parentNode, nextSibling: node.nextSibling });
          }
        });
        if (item) toRemove.push({ node: item, parent: item.parentNode, nextSibling: item.nextSibling });
        toRemove.forEach((snap) => snap.node.remove());
        syncChildRepliesDrawer(parentDrawer, true);
        const countEl = list ? list.querySelector('[data-comment-count]') : null;
        const prevCountNum = Number(countEl?.textContent) || Math.max(1, removedItems.size);
        const nextDelCount = Math.max(0, prevCountNum - Math.max(1, removedItems.size));
        if (countEl) countEl.textContent = String(nextDelCount);
        if (list?.classList.contains('tp-article-comments-section') || targetType === 'article') syncArticleCommentPillCount(nextDelCount);
        runOptimisticAction({
          label: 'Comment delete',
          url: '/api/comments/delete',
          body: { commentId, targetType, targetId },
          parseJson: false,
          redirectOn401: false,
          rollback: () => {
            if (parentDrawer && !parentDrawer.isConnected && parentDrawerParent) parentDrawerParent.insertBefore(parentDrawer, parentDrawerNext);
            for (let i = toRemove.length - 1; i >= 0; i--) {
              const snap = toRemove[i];
              if (snap.parent && !snap.node.isConnected) snap.parent.insertBefore(snap.node, snap.nextSibling && snap.nextSibling.parentNode === snap.parent ? snap.nextSibling : null);
            }
            syncChildRepliesDrawer(parentDrawer, false);
            if (countEl) countEl.textContent = String(prevCountNum);
            if (list?.classList.contains('tp-article-comments-section') || targetType === 'article') syncArticleCommentPillCount(prevCountNum);
          },
          errorToast: ${cfgJs(config, "TP_CFG.i18nStrings?.social?.commentDeleteFailed || TP_CFG.i18nStrings?.saveFailed || 'Failed to delete comment'", commentDeleteFailed)},
        });
        return;
      }
`,
      copy: `      const btn = e.target.closest('[data-copy-target]');
      if (!btn) return;
      const targetId = btn.getAttribute('data-copy-target');
      const codeEl = targetId ? document.getElementById(targetId) : null;
      if (!codeEl) return;
      const text = codeEl.textContent || '';
      const originalLabel = btn.getAttribute('data-original-label') || btn.textContent;
      btn.setAttribute('data-original-label', originalLabel);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch((error) => { console.warn('[touched.page] Request failed:', error); });
      }
      btn.textContent = ${cfgJs(config, "TP_CFG.i18nStrings?.copiedHtml || ''", config.i18nStrings.copiedHtml)};
      setTimeout(() => {
        btn.textContent = originalLabel;
      }, 2000);
`,
    },
    submit: `      const form = e.target.closest('[data-inline-reply-form]');
      if (!form) return;
      e.preventDefault();
      const input = form.querySelector('[name="reply"]');
      const val = (input ? input.value.trim() : '').replace(/^@@+/, '@');
      if (!val) return;
      const activeReplyTo = (form.getAttribute('data-reply-to-name') || '').replace(/^@+/, '').trim();
      const activePid = form.getAttribute('data-reply-pid') || '';
      const activeRid = form.getAttribute('data-reply-rid') || '';
      const mentionMatch = /^@([A-Za-z0-9_.-]+(?:\\s+[A-Z][A-Za-z0-9_.-]+)*|[^\\s:：<]+)\\s*(.*)$/.exec(val);
      const effectiveReplyTo = activeReplyTo || (mentionMatch ? mentionMatch[1] : undefined);
      const list = form.closest('.comment-list');
      let createdItem = null;
      if (list) {
        const escapeCommentText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        const articleItems = list.querySelector('[data-article-comments-items]');
        const bodyText = articleItems && activeRid && activeReplyTo && val.startsWith('@' + activeReplyTo)
          ? val.slice(1 + activeReplyTo.length).replace(/^\\s+/, '') : val;
        let formattedBody = escapeCommentText(bodyText)
          .replace(/^@([A-Za-z0-9_.-]+(?:\\s+[A-Z][A-Za-z0-9_.-]+)*|[^\\s:：<]+)/, '<span class="comment-mention">@$1</span>')
          .replace(/\\*\\*([^*]+)\\*\\*/g, '<strong>$1</strong>')
          .replace(/\\*([^*]+)\\*/g, '<em>$1</em>')
          .replace(/\`([^\`]+)\`/g, '<code>$1</code>');
        if (activeReplyTo && !/^@/.test(val) && !articleItems) {
          formattedBody = '<span class="comment-mention">@' + escapeCommentText(activeReplyTo) + '</span> ' + formattedBody;
        }
        const tpl = document.createElement('div');
        tpl.innerHTML = ${cfgJs(config, "TP_CFG.i18nStrings?.replyMarkup || ''", config.i18nStrings.replyMarkup)};
        const authorName = (tpl.querySelector('strong')?.textContent || '我').replace(/\\s*\\([^)]*\\)\\s*$/, '').replace(/^@+/, '').trim();
        const monogram = authorName.charAt(0).toUpperCase() || '读';
        const avatarHue = Array.from(authorName).reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 5;
        const avatarUrl = ${cfgJs(config, "TP_CFG.currentUserAvatarUrl || ''", config.currentUserAvatarUrl || '')};
        const nowText = (tpl.lastElementChild?.textContent || ${cfgJs(config, "TP_CFG.i18nStrings?.justNow || ''", config.i18nStrings.justNow)}).trim();
        const replyLabel = (list.querySelector('[data-reply-to]')?.textContent || ${cfgJs(config, "TP_CFG.i18nStrings?.replyLabel || ''", config.i18nStrings.replyLabel)}).trim();
        const deleteLabel = ${cfgJs(config, "TP_CFG.i18nStrings?.deleteCommentLabel || ''", config.i18nStrings.deleteCommentLabel)};
        const handleAttr = ${cfgJs(config, "TP_CFG.currentUserHandle || ''", config.currentUserHandle || '')};
        const maxFloor = Array.from(list.querySelectorAll('[data-comment-floor]')).reduce((max, el) => {
          const m = (el.getAttribute('data-comment-floor') || el.textContent || '').match(/^#(\\d+)$/);
          return m ? Math.max(max, Number(m[1])) : max;
        }, list.querySelectorAll('.comment-item').length);
        const floorLabel = '#' + (maxFloor + 1);
        const activeReplyFloor = form.getAttribute('data-reply-to-floor') || (activePid ? (list.querySelector('[data-comment-item="' + activePid + '"] [data-comment-floor]')?.getAttribute('data-comment-floor') || '') : '');
        const item = document.createElement('div');
        if (articleItems) {
          const replyTargetTpl = ${replyTargetTplExpr};
          const replyBadgeText = activeReplyFloor || ('@' + activeReplyTo);
          const headerReplyHtml = (activeRid && activePid && activePid !== activeRid && (activeReplyFloor || activeReplyTo))
            ? '<span class="tp-comment-reply-to"' + (activeReplyFloor ? ' data-reply-target-floor="' + escapeCommentText(activeReplyFloor) + '"' : '') + '>' + escapeCommentText(replyTargetTpl.replace('{target}', replyBadgeText)) + '</span>' : '';
          const avatarTag = handleAttr ? 'a' : 'span';
          const avatarAttrs = handleAttr ? (' href="/@' + escapeCommentText(handleAttr) + '" aria-label="' + escapeCommentText(authorName) + '"') : ' aria-hidden="true"';
          const avatarHtml = '<' + avatarTag + avatarAttrs + ' class="author-avatar tp-comment-avatar' + (handleAttr ? ' tp-avatar-link' : '') + (avatarUrl ? ' has-avatar-img' : '') + '"' + (avatarUrl ? '' : ' data-avatar-hue="' + avatarHue + '"') + '>' + (avatarUrl ? '<img class="tp-avatar-img" referrerpolicy="no-referrer" src="' + escapeCommentText(avatarUrl) + '" alt="" />' : escapeCommentText(monogram)) + '</' + avatarTag + '>';
          const likeSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>';
          const replySvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>';
          const trashSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
          item.className = 'comment-item tp-article-comment-item';
          item.setAttribute('data-created-at', new Date().toISOString());
          item.setAttribute('data-likes', '0');
          item.innerHTML = '<div class="tp-comment-row">' + avatarHtml + '<div class="tp-comment-body"><div class="tp-comment-head">' +
            '<span class="tp-comment-author-meta"><strong class="tp-comment-author-name"><a href="/@' + escapeCommentText(handleAttr) + '" class="comment-author-link">' + escapeCommentText(authorName) + '</a></strong>' + headerReplyHtml + '<time class="tp-comment-time">' + escapeCommentText(nowText) + '</time></span>' +
            '<span class="tp-comment-floor" data-comment-floor="' + escapeCommentText(floorLabel) + '">' + escapeCommentText(floorLabel) + '</span></div>' +
            '<div class="comment-prose">' + formattedBody + '</div>' +
            '<div class="comment-meta tp-comment-actions-row">' +
            '<button type="button" class="comment-action-btn comment-like-btn" data-like-comment="pending" aria-label="Like">' + likeSvg + '<span data-like-count></span></button>' +
            '<button type="button" class="comment-action-btn comment-reply-trigger" data-reply-to="' + escapeCommentText(authorName) + '" data-reply-handle="' + escapeCommentText(handleAttr) + '" title="' + escapeCommentText(replyLabel) + '" aria-label="' + escapeCommentText(replyLabel) + '">' + replySvg + '<span>' + escapeCommentText(replyLabel) + '</span></button>' +
            '<button type="button" class="comment-action-btn comment-delete-btn" data-delete-comment="pending" title="' + escapeCommentText(deleteLabel) + '" aria-label="' + escapeCommentText(deleteLabel) + '">' + trashSvg + '<span class="sr-only">×</span></button></div></div></div>' +
            (activeRid ? '' : '<div class="tp-comment-children" data-comment-children="pending"></div>');
          const childBox = activeRid ? Array.from(list.querySelectorAll('[data-comment-children]')).find(box => box.getAttribute('data-comment-children') === activeRid) : null;
          let moreDrawer = childBox ? childBox.querySelector('details.tp-child-more-drawer') : null;
          const directChildCount = childBox ? Array.from(childBox.children).filter(el => el.classList && el.classList.contains('is-child-comment')).length : 0;
          if (childBox && !moreDrawer && directChildCount >= 3) {
            moreDrawer = document.createElement('details'); moreDrawer.className = 'comment-more-drawer tp-child-more-drawer'; moreDrawer.setAttribute('data-comment-replies-drawer', '');
            moreDrawer.innerHTML = '<summary class="comment-more-summary"><svg class="tp-replies-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg><span class="tp-replies-expand-label"></span><span class="tp-replies-collapse-label"></span></summary><div class="comment-more-items"></div>';
            childBox.appendChild(moreDrawer);
          }
          if (activeRid) {
            item.classList.add('is-child-comment');
            item.setAttribute('data-root-id', activeRid);
          }
          if (activeRid) (moreDrawer?.querySelector('.comment-more-items') || childBox || articleItems).appendChild(item);
          else if (list.querySelector('.tp-comment-sort-bar [data-comment-sort="insertedAt_asc"].is-active')) articleItems.appendChild(item);
          else articleItems.prepend(item);
          if (moreDrawer) {
            moreDrawer.setAttribute('open', '');
            moreDrawer.open = true;
            syncChildRepliesDrawer(moreDrawer);
          }
        } else {
          item.className = 'comment-item';
          item.innerHTML = '<span class="comment-prose"><span class="tp-comment-floor" data-comment-floor="' + escapeCommentText(floorLabel) + '">' + escapeCommentText(floorLabel) + '</span> <strong><a href="/@' + escapeCommentText(handleAttr) + '" class="comment-author-link">' + escapeCommentText(authorName) + '</a></strong><span class="comment-colon">:</span>' + formattedBody + '</span>' +
            '<span class="comment-meta"><time>' + escapeCommentText(nowText) + '</time>' +
            '<button type="button" class="comment-action-btn" data-reply-to="' + escapeCommentText(authorName) + '" data-reply-handle="' + escapeCommentText(handleAttr) + '">' + escapeCommentText(replyLabel) + '</button>' +
            '<button type="button" class="comment-action-btn comment-delete-btn" data-delete-comment="pending" aria-label="' + escapeCommentText(deleteLabel) + '">×</button></span>';
          const drawer = form.closest('details.reply-drawer') || form;
          list.insertBefore(item, drawer);
        }
        if (activePid) item.setAttribute('data-parent-id', activePid);
        const countEl = list.querySelector('[data-comment-count]');
        const nextAddCount = (Number(countEl?.textContent) || 0) + 1;
        if (countEl) countEl.textContent = String(nextAddCount);
        if (list.classList.contains('tp-article-comments-section') || form.getAttribute('data-target-type') === 'article') syncArticleCommentPillCount(nextAddCount);
        createdItem = item;
      }
      const rollbackOptimistic = (errMsg) => {
        if (createdItem && createdItem.isConnected) {
          const rollbackDrawer = createdItem.closest('details.tp-child-more-drawer');
          createdItem.remove();
          syncChildRepliesDrawer(rollbackDrawer, true);
          const countEl = list ? list.querySelector('[data-comment-count]') : null;
          const nextRbCount = Math.max(0, (Number(countEl?.textContent) || 1) - 1);
          if (countEl) countEl.textContent = String(nextRbCount);
          if (list?.classList.contains('tp-article-comments-section') || form.getAttribute('data-target-type') === 'article') syncArticleCommentPillCount(nextRbCount);
        }
        if (input && !input.value) { input.value = val; input.dispatchEvent(new Event('input', { bubbles: true })); }
        if (typeof showToast === 'function') showToast({ message: errMsg || ${cfgJs(config, "TP_CFG.i18nStrings?.social?.commentSubmitFailed || TP_CFG.i18nStrings?.saveFailed || 'Failed to post comment'", commentSubmitFailed)}, tone: 'error' });
      };
      fetch('/api/comments', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ targetType: form.getAttribute('data-target-type') || 'work_state', targetId: form.getAttribute('data-target-id') || '', content: val, replyTo: effectiveReplyTo, pid: activePid || undefined, rid: activeRid || undefined }) })
        .then(async (r) => {
          const data = await r.json().catch((error) => {
            console.warn('[touched.page] Invalid comment submit JSON:', error);
            return null;
          });
          if (!r.ok) {
            rollbackOptimistic(typeof mapCommentSubmitError === 'function' ? mapCommentSubmitError(data) : ((data && (data.errmsg || data.error)) || ${cfgJs(config, "TP_CFG.i18nStrings?.social?.commentSubmitFailed || TP_CFG.i18nStrings?.saveFailed || 'Failed to post comment'", commentSubmitFailed)}));
            return null;
          }
          return data;
        })
        .then((data) => {
          if (data && data.comment && createdItem) {
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            const delBtn = createdItem.querySelector('[data-delete-comment]');
            if (delBtn) delBtn.setAttribute('data-delete-comment', data.comment.id);
            const likeBtn = createdItem.querySelector('[data-like-comment]');
            if (likeBtn) likeBtn.setAttribute('data-like-comment', data.comment.id);
            const replyBtn = createdItem.querySelector('[data-reply-to]');
            if (replyBtn) {
              replyBtn.setAttribute('data-comment-id', data.comment.id);
              replyBtn.setAttribute('data-reply-rid', data.comment.rid || data.comment.id);
            }
            createdItem.id = 'comment-' + data.comment.id;
            createdItem.setAttribute('data-comment-id', data.comment.id);
            createdItem.setAttribute('data-comment-item', data.comment.id);
            createdItem.setAttribute('data-root-id', data.comment.rid || data.comment.id);
            if (data.comment.createdAt) createdItem.setAttribute('data-created-at', data.comment.createdAt);
            const children = createdItem.querySelector('[data-comment-children="pending"]');
            if (children) children.setAttribute('data-comment-children', data.comment.id);
          }
        })
        .catch((error) => { rollbackOptimistic(${cfgJs(config, "TP_CFG.i18nStrings?.social?.commentSubmitFailed || TP_CFG.i18nStrings?.saveFailed || 'Failed to post comment'", commentSubmitFailed)}); console.warn('[touched.page] Comment submit failed:', error); });
      input.value = '';
      if (input.matches?.('.tp-article-reply-textarea')) input.style.height = '';
      const composerBox = form.querySelector('.tp-comment-composer-box');
      if (composerBox) composerBox.classList.remove('has-content', 'is-near-limit');
      const charCount = form.querySelector('[data-comment-char-count]'); if (charCount) charCount.textContent = '0 / 2000';
      resetCommentReplyTarget(form);
      const openDrawer = form.closest('details.reply-drawer');
      if (openDrawer) {
        openDrawer.removeAttribute('open');
        openDrawer.open = false;
      }
`,
    after: renderCommentHelpersScript(config),
    writer: renderBlogLiveWriterScript(config),
  };
}
