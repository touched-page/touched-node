import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderNotificationsClientScript(config: ClientScriptConfig): ClientScriptParts {
  const n = config.i18nStrings.notifications ?? {
    title: 'Notifications',
    bellAria: 'Notifications',
    bellUnreadAria: 'Notifications (unread)',
    markAllRead: 'Mark all read',
    markedAllReadToast: 'All marked as read',
    markReadFailed: 'Could not mark as read. Try again.',
    empty: 'No notifications',
    emptyDesc: 'Post comments, replies, and new followers appear here.',
    loadFailed: 'Could not load notifications',
    retry: 'Retry',
    loadMore: 'Load more',
    actionComment: 'commented on "{title}"',
    actionReply: 'replied to your comment on "{title}"',
    actionFollow: 'followed you',
    unreadLabel: 'Unread',
    relMinutes: '{n}m ago',
    relHours: '{n}h ago',
    relDays: '{n}d ago',
  };
  const cfgVal = (key: keyof typeof n) =>
    cfgJs(config, `TP_CFG.i18nStrings?.notifications?.${key} || ''`, n[key]);
  const justNowJs = cfgJs(config, "TP_CFG.i18nStrings?.justNow || ''", config.i18nStrings.justNow);
  const untitledJs = cfgJs(config, "TP_CFG.i18nStrings?.untitledPost || ''", config.i18nStrings.untitledPost);

  return {
    setup: `    let notifPopoverLoaded = false;
    let notifPopoverLoading = false;
    let notifHighlightTimer = 0;
    const escapeNotifHtml = (raw) => String(raw ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    const getNotifWrap = () => document.querySelector('[data-notif-wrap]');
    const getNotifTrigger = () => document.querySelector('[data-notif-trigger]');
    const getNotifPopover = () => document.querySelector('[data-notif-popover]');
    const syncNotifDots = (hasUnread) => {
      const flag = Boolean(hasUnread);
      document.querySelectorAll('[data-notif-dot]').forEach((dot) => {
        dot.hidden = !flag;
      });
      const trigger = getNotifTrigger();
      if (trigger) {
        trigger.setAttribute('aria-label', flag ? ${cfgVal('bellUnreadAria')} : ${cfgVal('bellAria')});
      }
      document.querySelectorAll('[data-notif-menu-sr]').forEach((sr) => {
        sr.textContent = flag ? (' (' + (${cfgVal('unreadLabel')}) + ')') : '';
      });
      document.querySelectorAll('[data-notif-mark-all]').forEach((btn) => {
        btn.disabled = !flag;
      });
    };
    const syncNotifPopoverScrollCue = (body) => {
      if (!body) return;
      const hasMoreBelow = body.scrollHeight > body.clientHeight + body.scrollTop + 4;
      body.classList.toggle('has-scroll-more', hasMoreBelow);
    };
    const formatNotifRelTime = (iso) => {
      const ts = Date.parse(String(iso || ''));
      if (Number.isNaN(ts)) return String(iso || '').slice(0, 10);
      const diffSec = Math.floor((Date.now() - ts) / 1000);
      if (diffSec < 60) return ${justNowJs};
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) return (${cfgVal('relMinutes')}).replace('{n}', String(diffMin));
      const diffHr = Math.floor(diffMin / 60);
      if (diffHr < 24) return (${cfgVal('relHours')}).replace('{n}', String(diffHr));
      const diffDay = Math.floor(diffHr / 24);
      if (diffDay < 7) return (${cfgVal('relDays')}).replace('{n}', String(diffDay));
      return new Date(ts).toISOString().slice(0, 10);
    };
    const normalizeNotifActorName = (actor) => {
      const cleanHandle = String((actor && actor.handle) || '').replace(/^@+/, '').trim();
      const rawInput = String((actor && actor.displayName) || '').trim().replace(/^@+/, '').trim();
      if (!rawInput) return cleanHandle;
      const hl = String((typeof document !== 'undefined' && (document.documentElement.getAttribute('data-hl') || document.documentElement.lang)) || ${cfgJs(config, "TP_CFG.locale || 'zh-CN'", config.locale || 'zh-CN')});
      const localized = (hl === 'ko' || hl === 'en') && /\\p{Script=Han}/u.test(rawInput)
        ? ((/\\(([^)]+)\\)/.exec(rawInput) || [])[1] || '').trim() || rawInput
        : rawInput;
      const withoutParens = localized.replace(/\\s*\\([^)]*\\)\\s*$/, '').trim();
      return withoutParens.replace(/^@+/, '').trim() || localized.replace(/^@+/, '').trim();
    };
    const renderNotifClientRow = (item) => {
      const actor = item && item.actor ? item.actor : {};
      const actorName = normalizeNotifActorName(actor);
      const monogramSource = actorName || 'T';
      const monogram = (Array.from(monogramSource)[0] || 'T').toUpperCase();
      const hue = Array.from(monogramSource).reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 5;
      const avatarUrl = typeof actor.avatarUrl === 'string' && actor.avatarUrl ? actor.avatarUrl : '';
      const avatarHtml = '<span class="author-avatar tp-notif-avatar' + (avatarUrl ? ' has-avatar-img' : '') + '"' + (avatarUrl ? '' : ' data-avatar-hue="' + hue + '"') + ' aria-hidden="true">' +
        (avatarUrl ? '<img class="tp-avatar-img" referrerpolicy="no-referrer" src="' + escapeNotifHtml(avatarUrl) + '" alt="" />' : escapeNotifHtml(monogram)) + '</span>';
      const title = (item && item.article && item.article.title) ? String(item.article.title) : ${untitledJs};
      const actionText = item.eventType === 'comment_reply'
        ? (${cfgVal('actionReply')}).replace('{title}', title)
        : item.eventType === 'article_comment'
          ? (${cfgVal('actionComment')}).replace('{title}', title)
          : ${cfgVal('actionFollow')};
      const unread = !item.read;
      const href = typeof item.href === 'string' && item.href.startsWith('/') ? item.href : '/notifications';
      const excerptHtml = item.excerpt ? '<p class="tp-notif-item-excerpt">' + escapeNotifHtml(item.excerpt) + '</p>' : '';
      const unreadSr = unread ? '<span class="sr-only" data-notif-unread-sr>' + escapeNotifHtml(${cfgVal('unreadLabel')}) + '</span>' : '';
      return '<a class="tp-notif-item' + (unread ? ' is-unread' : '') + '" href="' + escapeNotifHtml(href) + '" data-notif-item="' + escapeNotifHtml(item.id) + '" data-notif-read="' + (unread ? 'false' : 'true') + '" data-notif-type="' + escapeNotifHtml(item.eventType || '') + '">' +
        avatarHtml +
        '<div class="tp-notif-item-body">' +
          '<div class="tp-notif-item-line"><strong class="tp-notif-actor">' + escapeNotifHtml(actorName) + '</strong> <span class="tp-notif-action">' + escapeNotifHtml(actionText) + '</span>' + unreadSr + '</div>' +
          excerptHtml +
          '<time class="tp-notif-item-time" datetime="' + escapeNotifHtml(item.createdAt || '') + '">' + escapeNotifHtml(formatNotifRelTime(item.createdAt)) + '</time>' +
        '</div>' +
        '<span class="tp-notif-row-dot" aria-hidden="true"></span>' +
      '</a>';
    };
    const renderNotifSkeletonRows = () => '<div class="tp-notif-skeleton-list" aria-hidden="true">' +
      [0, 1, 2].map(() => '<div class="tp-notif-skeleton-row"><span class="tp-skel-avatar tp-skel-shimmer"></span><div class="tp-notif-skeleton-lines"><span class="tp-skel-line is-w82 tp-skel-shimmer"></span><span class="tp-skel-line is-w48 tp-skel-shimmer"></span></div></div>').join('') +
    '</div>';
    const renderNotifEmptyMarkup = () => '<div class="tp-notif-empty" data-notif-empty>' +
      '<span class="tp-notif-empty-icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg></span>' +
      '<p class="tp-notif-empty-title">' + escapeNotifHtml(${cfgVal('empty')}) + '</p>' +
    '</div>';
    const closeNotifPopover = (restoreFocus) => {
      const pop = getNotifPopover();
      const trigger = getNotifTrigger();
      if (pop) {
        pop.classList.remove('is-open');
        pop.hidden = true;
      }
      if (trigger) {
        trigger.classList.remove('is-open');
        if (typeof setPopoverExpanded === 'function') setPopoverExpanded(trigger, false);
        else trigger.setAttribute('aria-expanded', 'false');
        if (restoreFocus) trigger.focus();
      }
    };
    const loadNotifPopover = (force) => {
      const body = document.querySelector('[data-notif-popover-body]');
      if (!body) return;
      if (notifPopoverLoading || (notifPopoverLoaded && !force)) return;
      notifPopoverLoading = true;
      body.innerHTML = renderNotifSkeletonRows();
      fetch('/api/notifications?limit=15', { headers: { accept: 'application/json', 'x-requested-with': 'fetch' } })
        .then(async (res) => {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then((data) => {
          notifPopoverLoaded = true;
          const items = Array.isArray(data?.items) ? data.items : [];
          syncNotifDots(Boolean(data?.hasUnread));
          body.innerHTML = items.length > 0 ? items.map(renderNotifClientRow).join('') : renderNotifEmptyMarkup();
          if (!body._tpScrollCueBound) {
            body._tpScrollCueBound = true;
            body.addEventListener('scroll', () => syncNotifPopoverScrollCue(body), { passive: true });
          }
          requestAnimationFrame(() => syncNotifPopoverScrollCue(body));
        })
        .catch((error) => {
          console.warn('[touched.page] Notifications popover fetch failed:', error);
          body.innerHTML = '<div class="tp-notif-error" data-notif-error><p>' + escapeNotifHtml(${cfgVal('loadFailed')}) + '</p><button type="button" class="tp-btn-outline tp-btn-xs" data-notif-retry>' + escapeNotifHtml(${cfgVal('retry')}) + '</button></div>';
        })
        .finally(() => { notifPopoverLoading = false; });
    };
    const openNotifPopover = () => {
      const pop = getNotifPopover();
      const trigger = getNotifTrigger();
      if (!pop || !trigger) return;
      document.querySelectorAll('details[data-header-dropdown][open]').forEach((dd) => dd.removeAttribute('open'));
      if (typeof closeRegisteredPopovers === 'function') closeRegisteredPopovers('notif-popover', false);
      pop.hidden = false;
      pop.classList.add('is-open');
      trigger.classList.add('is-open');
      if (typeof setPopoverExpanded === 'function') setPopoverExpanded(trigger, true);
      else trigger.setAttribute('aria-expanded', 'true');
      loadNotifPopover(false);
    };
    if (typeof registerDismissiblePopover === 'function') {
      registerDismissiblePopover({
        id: 'notif-popover',
        isOpen: () => Boolean(getNotifPopover()?.classList.contains('is-open')),
        contains: (target) => Boolean(getNotifWrap()?.contains(target)),
        getTrigger: () => getNotifTrigger(),
        close: (restoreFocus) => closeNotifPopover(restoreFocus),
      });
    }
    const focusCommentHash = (rawHash) => {
      const hash = String(rawHash || (typeof location !== 'undefined' ? location.hash : '') || '');
      const m = /^#(comment-[A-Za-z0-9_-]+)$/.exec(hash);
      if (!m) return false;
      const targetId = m[1];
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return false;
      const commentsPanel = targetEl.closest('[data-np-tab-panel="comments"]');
      if (commentsPanel && commentsPanel.style.display === 'none' && typeof switchSpaceTab === 'function') {
        switchSpaceTab('comments', { preserveScroll: true });
      } else if (typeof window !== 'undefined' && typeof window.__tpSetArticleSectionPill === 'function') {
        window.__tpSetArticleSectionPill('comments', { animate: false, lockMs: 1100, syncUrl: false });
      }
      let parentDrawer = targetEl.closest('details.tp-child-more-drawer, details.comment-more-drawer');
      while (parentDrawer) {
        parentDrawer.open = true;
        parentDrawer.setAttribute('open', '');
        parentDrawer = parentDrawer.parentElement?.closest('details.tp-child-more-drawer, details.comment-more-drawer') || null;
      }
      const reduced = Boolean(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      requestAnimationFrame(() => {
        if (typeof targetEl.scrollIntoView === 'function') {
          targetEl.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
        }
        document.querySelectorAll('.is-comment-highlighted').forEach((el) => el.classList.remove('is-comment-highlighted'));
        void targetEl.offsetWidth;
        targetEl.classList.add('is-comment-highlighted');
        if (notifHighlightTimer) clearTimeout(notifHighlightTimer);
        notifHighlightTimer = setTimeout(() => {
          notifHighlightTimer = 0;
          targetEl.classList.remove('is-comment-highlighted');
        }, 2100);
      });
      return true;
    };
    if (typeof window !== 'undefined') {
      window.__tpFocusCommentHash = focusCommentHash;
    }
    const initNotificationsMount = () => {
      notifPopoverLoaded = false;
      notifPopoverLoading = false;
      if (notifHighlightTimer) {
        clearTimeout(notifHighlightTimer);
        notifHighlightTimer = 0;
      }
      if (typeof location !== 'undefined' && location.hash && location.hash.startsWith('#comment-')) {
        focusCommentHash(location.hash);
      }
    };
`,
    clicks: {
      notifications: `      const notifTrigger = e.target.closest('[data-notif-trigger]');
      if (notifTrigger) {
        e.preventDefault();
        const pop = getNotifPopover();
        if (pop && pop.classList.contains('is-open')) closeNotifPopover(false);
        else openNotifPopover();
        return;
      }
      const notifRetry = e.target.closest('[data-notif-retry]');
      if (notifRetry) {
        e.preventDefault();
        loadNotifPopover(true);
        return;
      }
      const notifMarkAll = e.target.closest('[data-notif-mark-all]');
      if (notifMarkAll) {
        e.preventDefault();
        const allButtons = Array.from(document.querySelectorAll('[data-notif-mark-all]'));
        const prevUnreadItems = Array.from(document.querySelectorAll('[data-notif-item][data-notif-read="false"]'));
        const hadDot = Boolean(document.querySelector('[data-notif-dot]:not([hidden])'));
        const markElsRead = (items, read) => {
          items.forEach((el) => {
            el.classList.toggle('is-unread', !read);
            el.setAttribute('data-notif-read', read ? 'true' : 'false');
            const sr = el.querySelector('[data-notif-unread-sr]');
            if (sr) {
              sr.hidden = read;
              sr.textContent = read ? '' : (${cfgVal('unreadLabel')});
            }
          });
        };
        runOptimisticAction({
          label: 'Mark all notifications read',
          url: '/api/notifications/mark-read',
          body: { all: true },
          lockKey: 'notif-mark-all',
          lockElements: allButtons,
          lockMode: 'busy',
          optimistic: () => {
            markElsRead(prevUnreadItems, true);
            syncNotifDots(false);
          },
          commit: (data) => {
            syncNotifDots(Boolean(data && data.hasUnread));
          },
          rollback: () => {
            markElsRead(prevUnreadItems, false);
            syncNotifDots(hadDot);
          },
          successToast: ${cfgVal('markedAllReadToast')},
          errorToast: ${cfgVal('markReadFailed')},
        });
        return;
      }
      const notifLoadMore = e.target.closest('[data-notif-load-more]');
      if (notifLoadMore) {
        e.preventDefault();
        if (notifLoadMore.disabled) return;
        const cursor = (notifLoadMore.getAttribute('data-next-cursor') || '').trim();
        if (!cursor) return;
        notifLoadMore.disabled = true;
        fetch('/api/notifications?limit=20&cursor=' + encodeURIComponent(cursor), {
          headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
        })
          .then(async (res) => {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
          })
          .then((data) => {
            const list = document.querySelector('[data-notif-page-list]');
            const items = Array.isArray(data?.items) ? data.items : [];
            if (list && items.length > 0) {
              list.insertAdjacentHTML('beforeend', items.map(renderNotifClientRow).join(''));
            }
            const next = typeof data?.nextCursor === 'string' ? data.nextCursor : '';
            const wrap = document.querySelector('[data-notif-more-wrap]');
            if (next) {
              notifLoadMore.setAttribute('data-next-cursor', next);
              notifLoadMore.disabled = false;
            } else if (wrap) {
              wrap.hidden = true;
            }
          })
          .catch((error) => {
            notifLoadMore.disabled = false;
            console.warn('[touched.page] Load more notifications failed:', error);
            if (typeof showToast === 'function') showToast({ message: ${cfgVal('loadFailed')}, tone: 'error' });
          });
        return;
      }
      const notifRow = e.target.closest('[data-notif-item]');
      if (notifRow) {
        const notifId = (notifRow.getAttribute('data-notif-item') || '').trim();
        const isUnread = notifRow.getAttribute('data-notif-read') === 'false' || notifRow.classList.contains('is-unread');
        if (notifId && isUnread) {
          document.querySelectorAll('[data-notif-item="' + notifId + '"]').forEach((el) => {
            el.classList.remove('is-unread');
            el.setAttribute('data-notif-read', 'true');
            el.querySelector('[data-notif-unread-sr]')?.remove();
          });
          const remainingUnread = document.querySelectorAll('[data-notif-item][data-notif-read="false"]').length;
          if (remainingUnread === 0) syncNotifDots(false);
          if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
          fetch('/api/notifications/mark-read', {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
            body: JSON.stringify({ ids: [notifId] }),
            keepalive: true,
          })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
              if (data && typeof data.hasUnread === 'boolean') syncNotifDots(data.hasUnread);
            })
            .catch((error) => {
              console.warn('[touched.page] Notification item mark-read failed:', error);
            });
        }
        closeNotifPopover(false);
      }
`,
    },
    after: `    if (typeof window !== 'undefined') {
      window.addEventListener('hashchange', () => {
        if (location.hash && location.hash.startsWith('#comment-')) focusCommentHash(location.hash);
      });
    }
    document.addEventListener('toggle', (ev) => {
      const el = ev.target;
      if (el && el.matches && el.matches('details[data-header-dropdown][open]')) {
        if (typeof closeRegisteredPopovers === 'function') closeRegisteredPopovers(null, false);
      }
    }, true);
    document.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      const openDropdown = document.querySelector('details[data-header-dropdown][open]');
      if (!openDropdown) return;
      openDropdown.removeAttribute('open');
      const summary = openDropdown.querySelector('summary');
      if (summary && typeof summary.focus === 'function') summary.focus();
    });
    if (typeof tpDeferInitToMount === 'undefined') initNotificationsMount();
`,
  };
}
