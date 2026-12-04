import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderDiscoverMutesScript(config: ClientScriptConfig): ClientScriptParts {
  const inf = config.i18nStrings.infiniteFeed;
  const undoLabelJs = cfgJs(config, "TP_CFG.i18nStrings?.wave2?.undo || ''", config.i18nStrings.wave2.undo);
  const undoneToastJs = cfgJs(config, "TP_CFG.i18nStrings?.wave2?.undone || ''", config.i18nStrings.wave2.undone);
  const muteFailedJs = cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.muteFailed || ''", inf.muteFailed);
  const unmutedToastJs = cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.unmutedToast || ''", inf.unmutedToast);
  const hiddenWorkToastJs = cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.hiddenWorkToast || ''", inf.hiddenWorkToast);
  const mutedUserToastJs = cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.mutedUserToast || ''", inf.mutedUserToast);
  return {
    setup: `    const tpViewerMutes = { workIds: new Set(), handles: new Set(), sourceKeys: new Set() };
    const initViewerMutesMount = () => {
      const el = document.getElementById('tp-viewer-mutes-data');
      if (!el || !el.textContent) return;
      try {
        const parsed = JSON.parse(el.textContent);
        tpViewerMutes.workIds.clear();
        tpViewerMutes.handles.clear();
        tpViewerMutes.sourceKeys.clear();
        (parsed.workIds || []).forEach((v) => tpViewerMutes.workIds.add(String(v)));
        (parsed.handles || []).forEach((v) => tpViewerMutes.handles.add(String(v).toLowerCase()));
        (parsed.sourceKeys || []).forEach((v) => tpViewerMutes.sourceKeys.add(String(v)));
      } catch (error) {
        console.warn('[touched.page] Viewer mutes bootstrap skipped:', error);
      }
      if (typeof window !== 'undefined') window.__tpViewerMutes = tpViewerMutes;
    };
    if (typeof window !== 'undefined') window.__tpViewerMutes = tpViewerMutes;
    if (typeof tpDeferInitToMount === 'undefined') initViewerMutesMount();
    const closeCardMuteMenus = () => {
      document.querySelectorAll('[data-card-mute-wrap].is-open').forEach((wrap) => {
        wrap.classList.remove('is-open');
        const btn = wrap.querySelector('[data-card-mute-trigger]');
        const menu = wrap.querySelector('[data-card-mute-menu]');
        if (btn) btn.setAttribute('aria-expanded', 'false');
        if (menu) menu.hidden = true;
      });
    };
    if (typeof registerDismissiblePopover === 'function') registerDismissiblePopover({
      id: 'card-mute-menu',
      isOpen: () => Boolean(document.querySelector('[data-card-mute-wrap].is-open')),
      contains: (target) => Boolean(target && target.closest && target.closest('[data-card-mute-wrap]')),
      close: () => closeCardMuteMenus(),
      closeOnResize: false,
    });
`,
    clicks: {
      mutes: `      const muteTrigger = e.target.closest('[data-card-mute-trigger]');
      if (muteTrigger) {
        e.preventDefault();
        const wrap = muteTrigger.closest('[data-card-mute-wrap]');
        const menu = wrap ? wrap.querySelector('[data-card-mute-menu]') : null;
        if (wrap && menu) {
          const wasOpen = wrap.classList.contains('is-open');
          closeCardMuteMenus();
          if (!wasOpen) {
            if (typeof closeRegisteredPopovers === 'function') closeRegisteredPopovers('card-mute-menu', false);
            wrap.classList.add('is-open');
            muteTrigger.setAttribute('aria-expanded', 'true');
            menu.hidden = false;
          }
        }
        return;
      }
      const muteActionBtn = e.target.closest('[data-mute-action]');
      if (muteActionBtn) {
        e.preventDefault();
        closeCardMuteMenus();
        const actionType = muteActionBtn.getAttribute('data-mute-action');
        const label = muteActionBtn.getAttribute('data-mute-label') || '';
        const workId = muteActionBtn.getAttribute('data-mute-work-id') || '';
        const handle = muteActionBtn.getAttribute('data-mute-handle') || '';
        if (actionType !== 'work' && actionType !== 'user') return;
        const payload = actionType === 'work' ? { targetType: 'work', workId } : { targetType: 'user', handle };
        const matchedEls = [];
        if (actionType === 'work' && workId) {
          document.querySelectorAll('.tp-discover-stream > article[data-work-id], .tp-discover-rail [data-work-id]').forEach((el) => {
            if (el.getAttribute('data-work-id') === workId && el.getAttribute('data-muted-hidden') !== '1') matchedEls.push(el);
          });
        } else if (actionType === 'user' && handle) {
          const lower = handle.toLowerCase();
          document.querySelectorAll('.tp-discover-stream > article[data-author-handle], [data-following-person]').forEach((el) => {
            const h = (el.getAttribute('data-author-handle') || el.getAttribute('data-following-person') || '').toLowerCase();
            if (h === lower && el.getAttribute('data-muted-hidden') !== '1') matchedEls.push(el);
          });
        }
        const toggleMatched = (hide) => {
          matchedEls.forEach((el) => {
            if (hide) el.setAttribute('data-muted-hidden', '1');
            else el.removeAttribute('data-muted-hidden');
            el.style.display = hide ? 'none' : '';
          });
          if (typeof applyDiscoverFilters === 'function') applyDiscoverFilters();
        };
        runOptimisticAction({
          label: 'Mute request',
          url: '/api/me/mutes',
          body: payload,
          optimistic: () => toggleMatched(true),
          rollback: () => toggleMatched(false),
          validate: (data) => Boolean(data && data.ok && data.mute),
          commit: (data) => {
            const addedSources = Array.isArray(data.mute.sourceKeys) ? data.mute.sourceKeys : [];
            if (actionType === 'work' && workId) tpViewerMutes.workIds.add(workId);
            if (actionType === 'user' && handle) tpViewerMutes.handles.add(handle.toLowerCase());
            addedSources.forEach((k) => tpViewerMutes.sourceKeys.add(k));
            if (typeof window.__tpRefreshExternalNodesFeed === 'function') window.__tpRefreshExternalNodesFeed();
          },
          successToast: (data) => {
            const addedSources = Array.isArray(data.mute.sourceKeys) ? data.mute.sourceKeys : [];
            const msgTpl = actionType === 'work' ? ${hiddenWorkToastJs} : ${mutedUserToastJs};
            return {
              message: msgTpl.replace('{title}', label).replace('{name}', label),
              actionLabel: ${undoLabelJs},
              onAction: () => runOptimisticAction({
                label: 'Undo mute',
                url: '/api/me/mutes/' + encodeURIComponent(data.mute.id),
                method: 'DELETE',
                parseJson: false,
                commit: () => {
                  toggleMatched(false);
                  if (actionType === 'work' && workId) tpViewerMutes.workIds.delete(workId);
                  if (actionType === 'user' && handle) tpViewerMutes.handles.delete(handle.toLowerCase());
                  addedSources.forEach((k) => tpViewerMutes.sourceKeys.delete(k));
                  if (typeof window.__tpRefreshExternalNodesFeed === 'function') window.__tpRefreshExternalNodesFeed();
                },
                successToast: ${undoneToastJs},
                errorToast: ${muteFailedJs},
              }),
            };
          },
          errorToast: ${muteFailedJs},
        });
        return;
      }
      const workMuteBtn = e.target.closest('[data-work-page-mute-btn]');
      if (workMuteBtn) {
        e.preventDefault();
        const workId = workMuteBtn.getAttribute('data-work-id') || '';
        const workTitle = workMuteBtn.getAttribute('data-work-title') || '';
        const currentMuteId = workMuteBtn.getAttribute('data-mute-id') || '';
        if (!workId) return;
        const setWorkMuteUi = (muteId) => {
          const muted = Boolean(muteId);
          workMuteBtn.setAttribute('data-mute-id', muteId || '');
          workMuteBtn.classList.toggle('is-muted', muted);
          workMuteBtn.setAttribute('aria-pressed', String(muted));
          const lbl = muted ? ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.unmuteThisWork || ''", inf.unmuteThisWork)} : ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.hideThisWork || ''", inf.hideThisWork)};
          workMuteBtn.setAttribute('title', lbl);
          workMuteBtn.setAttribute('aria-label', lbl);
        };
        if (!currentMuteId) {
          runOptimisticAction({
            label: 'Work mute',
            url: '/api/me/mutes',
            body: { targetType: 'work', workId },
            lockEl: workMuteBtn,
            lockMode: 'disabled',
            validate: (data) => Boolean(data && data.ok && data.mute),
            commit: (data) => setWorkMuteUi(data.mute.id),
            successToast: (data) => ({
              message: ${hiddenWorkToastJs}.replace('{title}', workTitle),
              actionLabel: ${undoLabelJs},
              onAction: () => runOptimisticAction({
                label: 'Work unmute',
                url: '/api/me/mutes/' + encodeURIComponent(data.mute.id),
                method: 'DELETE',
                parseJson: false,
                commit: () => setWorkMuteUi(''),
                successToast: ${undoneToastJs},
              }),
            }),
            errorToast: ${muteFailedJs},
          });
        } else {
          runOptimisticAction({
            label: 'Work unmute',
            url: '/api/me/mutes/' + encodeURIComponent(currentMuteId),
            method: 'DELETE',
            parseJson: false,
            lockEl: workMuteBtn,
            lockMode: 'disabled',
            commit: () => setWorkMuteUi(''),
            successToast: ${unmutedToastJs},
            errorToast: ${muteFailedJs},
          });
        }
        return;
      }
      const settingsUnmuteBtn = e.target.closest('[data-settings-unmute-btn]');
      if (settingsUnmuteBtn) {
        e.preventDefault();
        const muteId = settingsUnmuteBtn.getAttribute('data-mute-id') || '';
        const muteType = settingsUnmuteBtn.getAttribute('data-mute-type') || 'work';
        if (!muteId) return;
        runOptimisticAction({
          label: 'Settings unmute',
          url: '/api/me/mutes/' + encodeURIComponent(muteId),
          method: 'DELETE',
          parseJson: false,
          lockEl: settingsUnmuteBtn,
          lockMode: 'disabled',
          keepLockedOnSuccess: true,
          commit: () => {
            const row = document.querySelector('[data-muted-row="' + muteId + '"]');
            const list = row ? row.parentElement : null;
            if (row) row.remove();
            if (list && list.querySelectorAll('[data-muted-row]').length === 0) {
              list.remove();
              const emptyEl = document.querySelector('[data-settings-muted-empty="' + muteType + '"]');
              if (emptyEl) emptyEl.hidden = false;
            }
          },
          successToast: ${unmutedToastJs},
          errorToast: ${muteFailedJs},
        });
        return;
      }
`,
    },
    after: '',
  };
}
