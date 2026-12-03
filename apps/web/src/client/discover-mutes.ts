import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderDiscoverMutesScript(config: ClientScriptConfig): ClientScriptParts {
  const inf = config.i18nStrings.infiniteFeed;
  const loginReturnToBase = (config.loginPath || '/login') + '?returnTo=';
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
`,
    clicks: {
      outside: `      if (!e.target.closest('[data-card-mute-wrap]')) {
        closeCardMuteMenus();
      }
`,
      mutes: `      const muteTrigger = e.target.closest('[data-card-mute-trigger]');
      if (muteTrigger) {
        e.preventDefault();
        const wrap = muteTrigger.closest('[data-card-mute-wrap]');
        const menu = wrap ? wrap.querySelector('[data-card-mute-menu]') : null;
        if (wrap && menu) {
          const wasOpen = wrap.classList.contains('is-open');
          closeCardMuteMenus();
          if (!wasOpen) {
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
            if (el.getAttribute('data-work-id') === workId && el.getAttribute('data-muted-hidden') !== '1') {
              matchedEls.push(el);
            }
          });
        } else if (actionType === 'user' && handle) {
          const lower = handle.toLowerCase();
          document.querySelectorAll('.tp-discover-stream > article[data-author-handle], [data-following-person]').forEach((el) => {
            const h = (el.getAttribute('data-author-handle') || el.getAttribute('data-following-person') || '').toLowerCase();
            if (h === lower && el.getAttribute('data-muted-hidden') !== '1') matchedEls.push(el);
          });
        }
        const hideMatched = () => {
          matchedEls.forEach((el) => {
            el.setAttribute('data-muted-hidden', '1');
            el.style.display = 'none';
          });
          if (typeof applyDiscoverFilters === 'function') applyDiscoverFilters();
        };
        const restoreMatched = () => {
          matchedEls.forEach((el) => {
            el.removeAttribute('data-muted-hidden');
            el.style.display = '';
          });
          if (typeof applyDiscoverFilters === 'function') applyDiscoverFilters();
        };
        hideMatched();
        fetch('/api/me/mutes', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify(payload),
        })
          .then(async (res) => {
            if (res.status === 401) {
              restoreMatched();
              location.href = ${cfgJs(config, "(TP_CFG.loginPath || '/login') + '?returnTo='", loginReturnToBase)} + encodeURIComponent(location.pathname + location.search);
              return;
            }
            const data = await res.json().catch((error) => {
              console.warn('[touched.page] Mute response JSON parse fallback:', error);
              return null;
            });
            if (!res.ok || !data || !data.ok || !data.mute) throw new Error('HTTP ' + res.status);
            const mute = data.mute;
            const addedSources = Array.isArray(mute.sourceKeys) ? mute.sourceKeys : [];
            if (actionType === 'work' && workId) tpViewerMutes.workIds.add(workId);
            if (actionType === 'user' && handle) tpViewerMutes.handles.add(handle.toLowerCase());
            addedSources.forEach((k) => tpViewerMutes.sourceKeys.add(k));
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            if (typeof window.__tpRefreshExternalNodesFeed === 'function') window.__tpRefreshExternalNodesFeed();
            const msgTpl = actionType === 'work' ? ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.hiddenWorkToast || ''", inf.hiddenWorkToast)} : ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.mutedUserToast || ''", inf.mutedUserToast)};
            const msg = msgTpl.replace('{title}', label).replace('{name}', label);
            if (typeof showToast === 'function') {
              showToast({
                message: msg,
                actionLabel: ${cfgJs(config, "TP_CFG.i18nStrings?.wave2?.undo || ''", config.i18nStrings.wave2.undo)},
                onAction: () => {
                  fetch('/api/me/mutes/' + encodeURIComponent(mute.id), {
                    method: 'DELETE',
                    headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
                  })
                    .then((delRes) => {
                      if (!delRes.ok) throw new Error('HTTP ' + delRes.status);
                      restoreMatched();
                      if (actionType === 'work' && workId) tpViewerMutes.workIds.delete(workId);
                      if (actionType === 'user' && handle) tpViewerMutes.handles.delete(handle.toLowerCase());
                      addedSources.forEach((k) => tpViewerMutes.sourceKeys.delete(k));
                      if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
                      if (typeof window.__tpRefreshExternalNodesFeed === 'function') window.__tpRefreshExternalNodesFeed();
                      if (typeof showToast === 'function') showToast({ message: ${cfgJs(config, "TP_CFG.i18nStrings?.wave2?.undone || ''", config.i18nStrings.wave2.undone)} });
                    })
                    .catch((error) => {
                      console.warn('[touched.page] Undo mute failed:', error);
                      if (typeof showToast === 'function') showToast({ message: ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.muteFailed || ''", inf.muteFailed)}, tone: 'error' });
                    });
                },
              });
            }
          })
          .catch((error) => {
            restoreMatched();
            console.warn('[touched.page] Mute request failed:', error);
            if (typeof showToast === 'function') showToast({ message: ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.muteFailed || ''", inf.muteFailed)}, tone: 'error' });
          });
        return;
      }
      const workMuteBtn = e.target.closest('[data-work-page-mute-btn]');
      if (workMuteBtn) {
        e.preventDefault();
        if (workMuteBtn.disabled) return;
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
        workMuteBtn.disabled = true;
        if (!currentMuteId) {
          fetch('/api/me/mutes', {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
            body: JSON.stringify({ targetType: 'work', workId }),
          })
            .then(async (res) => {
              if (res.status === 401) {
                location.href = ${cfgJs(config, "(TP_CFG.loginPath || '/login') + '?returnTo='", loginReturnToBase)} + encodeURIComponent(location.pathname + location.search);
                return;
              }
              const data = await res.json().catch((error) => {
                console.warn('[touched.page] Mute response JSON parse fallback:', error);
                return null;
              });
              if (!res.ok || !data || !data.ok || !data.mute) throw new Error('HTTP ' + res.status);
              if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
              setWorkMuteUi(data.mute.id);
              if (typeof showToast === 'function') {
                showToast({
                  message: ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.hiddenWorkToast || ''", inf.hiddenWorkToast)}.replace('{title}', workTitle),
                  actionLabel: ${cfgJs(config, "TP_CFG.i18nStrings?.wave2?.undo || ''", config.i18nStrings.wave2.undo)},
                  onAction: () => {
                    fetch('/api/me/mutes/' + encodeURIComponent(data.mute.id), {
                      method: 'DELETE',
                      headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
                    }).then((r) => {
                      if (r.ok) {
                        setWorkMuteUi('');
                        if (typeof showToast === 'function') showToast({ message: ${cfgJs(config, "TP_CFG.i18nStrings?.wave2?.undone || ''", config.i18nStrings.wave2.undone)} });
                      }
                    }).catch((err) => console.warn('[touched.page] Work unmute failed:', err));
                  },
                });
              }
            })
            .catch((error) => {
              console.warn('[touched.page] Work mute failed:', error);
              if (typeof showToast === 'function') showToast({ message: ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.muteFailed || ''", inf.muteFailed)}, tone: 'error' });
            })
            .finally(() => { workMuteBtn.disabled = false; });
        } else {
          fetch('/api/me/mutes/' + encodeURIComponent(currentMuteId), {
            method: 'DELETE',
            headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
          })
            .then((res) => {
              if (!res.ok) throw new Error('HTTP ' + res.status);
              if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
              setWorkMuteUi('');
              if (typeof showToast === 'function') showToast({ message: ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.unmutedToast || ''", inf.unmutedToast)} });
            })
            .catch((error) => {
              console.warn('[touched.page] Work unmute failed:', error);
              if (typeof showToast === 'function') showToast({ message: ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.muteFailed || ''", inf.muteFailed)}, tone: 'error' });
            })
            .finally(() => { workMuteBtn.disabled = false; });
        }
        return;
      }
      const settingsUnmuteBtn = e.target.closest('[data-settings-unmute-btn]');
      if (settingsUnmuteBtn) {
        e.preventDefault();
        if (settingsUnmuteBtn.disabled) return;
        const muteId = settingsUnmuteBtn.getAttribute('data-mute-id') || '';
        const muteType = settingsUnmuteBtn.getAttribute('data-mute-type') || 'work';
        if (!muteId) return;
        settingsUnmuteBtn.disabled = true;
        fetch('/api/me/mutes/' + encodeURIComponent(muteId), {
          method: 'DELETE',
          headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
        })
          .then((res) => {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            const row = document.querySelector('[data-muted-row="' + muteId + '"]');
            const list = row ? row.parentElement : null;
            if (row) row.remove();
            if (list && list.querySelectorAll('[data-muted-row]').length === 0) {
              list.remove();
              const emptyEl = document.querySelector('[data-settings-muted-empty="' + muteType + '"]');
              if (emptyEl) emptyEl.hidden = false;
            }
            if (typeof showToast === 'function') showToast({ message: ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.unmutedToast || ''", inf.unmutedToast)} });
          })
          .catch((error) => {
            settingsUnmuteBtn.disabled = false;
            console.warn('[touched.page] Settings unmute failed:', error);
            if (typeof showToast === 'function') showToast({ message: ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.muteFailed || ''", inf.muteFailed)}, tone: 'error' });
          });
        return;
      }
`,
    },
    after: `    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') closeCardMuteMenus();
    });
`,
  };
}
