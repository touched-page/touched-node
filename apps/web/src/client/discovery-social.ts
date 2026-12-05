import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderDiscoverySocialScript(config: ClientScriptConfig): ClientScriptParts {
  const disc = config.i18nStrings.discovery;
  const soc = config.i18nStrings.social;
  return {
    setup: '',
    clicks: {
      discovery: `      const tabSwitchEl = e.target.closest('[data-discover-tab-switch]');
      if (tabSwitchEl && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        const nextTab = tabSwitchEl.getAttribute('data-discover-tab-switch');
        const nextPanel = nextTab ? document.querySelector('[data-tab-panel="' + nextTab + '"]') : null;
        if (nextPanel && (nextTab === 'following' || nextTab === 'latest')) {
          e.preventDefault();
          const nav = document.querySelector('.header-space-tabs');
          const prevBtn = nav ? nav.querySelector('.np-tab-trigger.is-active') : null;
          const fromX = prevBtn ? (typeof measureGliderTarget === 'function' ? measureGliderTarget(nav, prevBtn).x : prevBtn.offsetLeft) : null;
          const pillTriggers = nav ? Array.from(nav.querySelectorAll('.np-tab-trigger')) : [];
          const fromIndex = prevBtn ? pillTriggers.indexOf(prevBtn) : -1;
          const nextPillBtn = pillTriggers.find((btn) => btn.getAttribute('data-discover-tab-switch') === nextTab || btn.getAttribute('data-np-tab-btn') === nextTab) || null;
          const toIndex = nextPillBtn ? pillTriggers.indexOf(nextPillBtn) : -1;
          ['following', 'latest'].forEach((tabName) => {
            const panel = document.querySelector('[data-tab-panel="' + tabName + '"]');
            if (panel) {
              if (typeof cleanupDirectionalSlide === 'function') cleanupDirectionalSlide(panel);
              panel.style.display = tabName === nextTab ? '' : 'none';
            }
            document.querySelectorAll('[role="tab"][data-discover-tab-switch="' + tabName + '"], .header-space-tabs [data-np-tab-btn="' + tabName + '"]').forEach((tabBtn) => {
              const active = tabName === nextTab;
              tabBtn.classList.toggle('is-active', active);
              if (tabBtn.getAttribute('role') === 'tab') tabBtn.setAttribute('aria-selected', String(active));
            });
          });
          if (fromIndex >= 0 && toIndex >= 0 && fromIndex !== toIndex && typeof playDirectionalSlide === 'function') {
            playDirectionalSlide(nextPanel, fromIndex < toIndex ? 'right' : 'left', { fromIndex, toIndex, surface: 'discover' });
          }
          document.querySelectorAll('[data-following-people-card]').forEach((card) => {
            card.hidden = nextTab !== 'following';
          });
          document.querySelectorAll('[data-personalization-toggle]').forEach((btn) => {
            btn.hidden = nextTab !== 'latest';
          });
          if (typeof syncLiquidGlider === 'function') syncLiquidGlider(fromX);
          try {
            const url = new URL(location.href);
            url.searchParams.set('tab', nextTab === 'latest' ? 'recommended' : 'following');
            url.searchParams.delete('feed');
            history.replaceState(history.state, '', url.href);
            if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
          } catch (error) {
            console.warn('[touched.page] Tab URL update failed:', error);
          }
          if (typeof syncExternalNodesPanelVisibility === 'function') syncExternalNodesPanelVisibility(nextTab);
          if (typeof applyDiscoverFilters === 'function') applyDiscoverFilters();
          if (typeof syncWebScrollbar === 'function') requestAnimationFrame(syncWebScrollbar);
          return;
        }
      }
      const likeToggleBtn = e.target.closest('[data-review-like-btn], [data-article-like-btn]');
      if (likeToggleBtn) {
        e.preventDefault();
        const isReview = likeToggleBtn.hasAttribute('data-review-like-btn');
        const btnAttr = isReview ? 'data-review-like-btn' : 'data-article-like-btn';
        const idAttr = isReview ? 'data-state-id' : 'data-article-id';
        const countSel = isReview ? '[data-review-like-count]' : '[data-article-like-count]';
        const targetId = (likeToggleBtn.getAttribute(idAttr) || '').trim();
        if (!targetId) return;
        const buttons = Array.from(document.querySelectorAll('[' + btnAttr + ']')).filter(
          (btn) => btn.getAttribute(idAttr) === targetId,
        );
        if (!buttons.length) return;
        const prevLiked = likeToggleBtn.classList.contains('is-liked');
        const prevCount = Math.max(0, Number(likeToggleBtn.getAttribute('data-like-count') || 0) || 0);
        const nextLiked = !prevLiked;
        const nextCount = Math.max(0, prevCount + (nextLiked ? 1 : -1));
        const likeLabel = isReview
          ? ${cfgJs(config, "TP_CFG.i18nStrings?.discovery?.likeReview || ''", disc.likeReview)}
          : ${cfgJs(config, "TP_CFG.i18nStrings?.discovery?.likePost || ''", disc.likePost)};
        const unlikeLabel = isReview
          ? ${cfgJs(config, "TP_CFG.i18nStrings?.discovery?.unlikeReview || ''", disc.unlikeReview)}
          : ${cfgJs(config, "TP_CFG.i18nStrings?.discovery?.unlikePost || ''", disc.unlikePost)};
        const applyLikeState = (liked, count) => {
          const safeCount = Math.max(0, Math.floor(Number(count) || 0));
          const label = liked ? unlikeLabel : likeLabel;
          buttons.forEach((btn) => {
            btn.classList.toggle('is-liked', liked);
            btn.setAttribute('aria-pressed', String(liked));
            btn.setAttribute('aria-label', label);
            btn.setAttribute('title', label);
            btn.setAttribute('data-like-count', String(safeCount));
            const countEl = btn.querySelector(countSel);
            if (countEl) countEl.textContent = safeCount > 0 ? String(safeCount) : '';
          });
        };
        runOptimisticAction({
          label: isReview ? 'Review like toggle' : 'Article like toggle',
          url: (isReview ? '/api/reviews/' : '/api/articles/') + encodeURIComponent(targetId) + '/like',
          lockElements: buttons,
          lockMode: 'busy',
          optimistic: () => applyLikeState(nextLiked, nextCount),
          validate: (data) => Boolean(data && typeof data.liked === 'boolean'),
          commit: (data) => applyLikeState(Boolean(data.liked), data.likeCount),
          rollback: () => applyLikeState(prevLiked, prevCount),
          errorToast: ${cfgJs(config, "TP_CFG.i18nStrings?.social?.likeFailed || ''", soc.likeFailed)},
        });
        return;
      }
      const focusSearchBtn = e.target.closest('[data-discover-focus-search]');
      if (focusSearchBtn) {
        e.preventDefault();
        const mobInput = document.querySelector('[data-discover-search-mob]');
        const deskInput = document.getElementById('np-discover-search');
        const isVisible = (el) => {
          if (!el) return false;
          if (el.offsetParent !== null) return true;
          const rects = el.getClientRects ? el.getClientRects() : [];
          return rects.length > 0 && getComputedStyle(el).display !== 'none';
        };
        const isNarrow = typeof window !== 'undefined' && (window.innerWidth || 1024) <= 860;
        const input = (mobInput && (isVisible(mobInput) || (isNarrow && !isVisible(deskInput))))
          ? mobInput
          : (isVisible(deskInput) ? deskInput : (mobInput || deskInput));
        if (input) {
          const stickyBar = input.closest ? input.closest('[data-mobile-smart-sticky]') : null;
          if (stickyBar) stickyBar.classList.remove('is-sticky-hidden');
          if (typeof input.scrollIntoView === 'function') input.scrollIntoView({ behavior: 'smooth', block: 'center' });
          input.focus();
          setTimeout(() => { if (document.activeElement !== input) input.focus(); }, 120);
        }
        return;
      }
`,
    },
    submit: `      const discoverSearchForm = e.target.closest('[data-discover-search-form]');
      if (discoverSearchForm) {
        const qInput = discoverSearchForm.querySelector('input[name="q"]');
        const qVal = (qInput ? qInput.value : '').trim();
        const params = new URLSearchParams();
        if (qVal) params.set('q', qVal);
        params.set('from', 'discover');
        const targetHref = '/works/search?' + params.toString();
        if (typeof window !== 'undefined' && typeof window.__tpSoftNavigate === 'function') {
          e.preventDefault();
          if (qInput && typeof qInput.blur === 'function') qInput.blur();
          void window.__tpSoftNavigate(targetHref, { mode: 'push', routeKind: 'discover' });
          return;
        }
        return;
      }
      const followForm = e.target.closest('[data-inline-subscribe-form], [data-follow-ajax-form]');
      if (followForm) {
        e.preventDefault();
        const targetHandle = (followForm.getAttribute('data-target-handle') || '').trim();
        if (!targetHandle) return;
        const inlineButtons = Array.from(document.querySelectorAll('[data-inline-subscribe-btn]')).filter(
          (btn) => btn.getAttribute('data-target-handle') === targetHandle,
        );
        const profileButtons = Array.from(document.querySelectorAll('[data-follow-toggle-btn]')).filter(
          (btn) => btn.getAttribute('data-target-handle') === targetHandle,
        );
        const allButtons = inlineButtons.concat(profileButtons);
        if (!allButtons.length || allButtons.some((btn) => btn.disabled)) return;
        const primaryBtn = followForm.querySelector('[data-follow-toggle-btn], [data-inline-subscribe-btn]') || allButtons[0];
        const prevFollowing = primaryBtn.getAttribute('data-following') === 'true';
        const targetName = (followForm.getAttribute('data-target-name') || primaryBtn.getAttribute('data-target-name') || targetHandle).trim();
        const plusSvg = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
        const checkSvg = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
        const subLabelText = ${cfgJs(config, "TP_CFG.i18nStrings?.discovery?.subscribe || ''", disc.subscribe)};
        const subbedLabelText = ${cfgJs(config, "TP_CFG.i18nStrings?.discovery?.subscribed || ''", disc.subscribed)};
        const followPillText = ${cfgJs(config, "TP_CFG.i18nStrings?.social?.follow || ''", soc.follow)};
        const followingPillText = ${cfgJs(config, "TP_CFG.i18nStrings?.social?.following || ''", soc.following)};
        const followBackText = ${cfgJs(config, "TP_CFG.i18nStrings?.social?.followBack || ''", soc.followBack)};
        const applyFollowUi = (isFollowing) => {
          inlineButtons.forEach((btn) => {
            btn.classList.toggle('is-subscribed', isFollowing);
            btn.setAttribute('data-following', String(isFollowing));
            btn.setAttribute('aria-pressed', String(isFollowing));
            const iconEl = btn.querySelector('[data-sub-icon]');
            if (iconEl) iconEl.innerHTML = isFollowing ? checkSvg : plusSvg;
            const labelEl = btn.querySelector('[data-sub-label]');
            if (labelEl) labelEl.textContent = isFollowing ? subbedLabelText : subLabelText;
          });
          profileButtons.forEach((btn) => {
            const isFollowBack = btn.getAttribute('data-follow-back') === 'true';
            btn.classList.toggle('is-following', isFollowing);
            btn.classList.toggle('is-active', !isFollowing);
            btn.setAttribute('data-following', String(isFollowing));
            btn.setAttribute('aria-pressed', String(isFollowing));
            const textEl = btn.querySelector('[data-follow-btn-text]') || btn;
            textEl.textContent = isFollowing ? followingPillText : (isFollowBack ? followBackText : followPillText);
          });
        };
        const adjustProfileCounts = (delta) => {
          if (!delta) return;
          const layout = document.querySelector('[data-profile-handle]');
          if (!layout) return;
          const profileHandle = (layout.getAttribute('data-profile-handle') || '').trim();
          const isProfileOwner = layout.getAttribute('data-is-profile-owner') === 'true';
          if (isProfileOwner) {
            document.querySelectorAll('[data-profile-following-count]').forEach((el) => {
              const cur = Number(el.textContent || 0) || 0;
              el.textContent = String(Math.max(0, cur + delta));
            });
          } else if (profileHandle && profileHandle === targetHandle) {
            document.querySelectorAll('[data-profile-followers-count]').forEach((el) => {
              const cur = Number(el.textContent || 0) || 0;
              el.textContent = String(Math.max(0, cur + delta));
            });
          }
        };
        const adjustDiscoverFollowingRail = (isFollowing, delta) => {
          if (delta) {
            document.querySelectorAll('[data-discover-following-count]').forEach((el) => {
              const cur = Number(el.textContent || 0) || 0;
              el.textContent = String(Math.max(0, cur + delta));
            });
          }
          document.querySelectorAll('[data-following-people-card] [data-following-person]').forEach((row) => {
            if (row.getAttribute('data-following-person') === targetHandle) {
              row.hidden = !isFollowing;
            }
          });
        };
        runOptimisticAction({
          label: 'Follow toggle',
          url: '/api/users/' + encodeURIComponent(targetHandle) + '/follow',
          lockElements: allButtons,
          lockMode: 'disabled',
          validate: (data) => Boolean(data && data.ok),
          commit: (data) => {
            const isFollowing = Boolean(data.following);
            applyFollowUi(isFollowing);
            if (isFollowing !== prevFollowing) {
              const delta = isFollowing ? 1 : -1;
              adjustProfileCounts(delta);
              adjustDiscoverFollowingRail(isFollowing, delta);
            }
          },
          rollback: () => applyFollowUi(prevFollowing),
          successToast: (data) => {
            const tpl = data.following
              ? ${cfgJs(config, "TP_CFG.i18nStrings?.social?.followedToast || ''", soc.followedToast)}
              : ${cfgJs(config, "TP_CFG.i18nStrings?.social?.unfollowedToast || ''", soc.unfollowedToast)};
            return { message: tpl.replace('{name}', targetName) };
          },
          errorToast: ${cfgJs(config, "TP_CFG.i18nStrings?.social?.followFailed || ''", soc.followFailed)},
        });
        return;
      }
`,
    after: `    const initFollowDialogDeepLinkMount = () => {
      try {
        const params = new URLSearchParams(location.search);
        const autoDlg = params.get('dialog');
        if (autoDlg === 'following' || autoDlg === 'followers') {
          const trigger = document.querySelector('[data-open-follow-dialog="' + autoDlg + '"]');
          if (trigger) {
            trigger.click();
            params.delete('dialog');
            const nextQs = params.toString();
            history.replaceState(history.state, '', location.pathname + (nextQs ? '?' + nextQs : '') + location.hash);
            if (typeof window.__tpSyncSoftNavKey === 'function') window.__tpSyncSoftNavKey();
          }
        }
      } catch (error) {
        console.warn('[touched.page] Follow dialog deep-link skipped:', error);
      }
    };
`,
  };
}
