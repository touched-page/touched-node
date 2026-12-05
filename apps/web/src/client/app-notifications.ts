import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';

export const APP_NATIVE_NOTIF_PREF_KEY = 'tp-app-native-notifications';

/**
 * Pure URL guard restricting native notification targets to safe same-origin
 * relative paths (or https://touched.page paths). Falls back to `/notifications`.
 */
export function normalizeAppNotificationUrl(rawHref: unknown, baseOrigin = 'https://touched.page'): string {
  const raw = String(rawHref ?? '').trim();
  if (!raw || raw.length > 2048 || /[\s\x00-\x1f\x7f\\]/.test(raw)) return '/notifications';
  if (raw.startsWith('/')) {
    if (raw.startsWith('//')) return '/notifications';
    try {
      const parsed = new URL(raw, baseOrigin);
      if (parsed.origin !== new URL(baseOrigin).origin) return '/notifications';
      return `${parsed.pathname}${parsed.search}${parsed.hash}` || '/notifications';
    } catch (error) {
      console.warn('[touched.page] Invalid relative notification URL:', error);
      return '/notifications';
    }
  }
  try {
    const parsed = new URL(raw);
    const allowedOrigin = new URL(baseOrigin).origin;
    if (parsed.origin !== allowedOrigin && parsed.origin !== 'https://touched.page') {
      return '/notifications';
    }
    if (parsed.protocol !== 'https:' && parsed.origin !== allowedOrigin) {
      return '/notifications';
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}` || '/notifications';
  } catch (error) {
    console.warn('[touched.page] Invalid absolute notification URL:', error);
    return '/notifications';
  }
}

export function renderAppNotificationsScript(config: ClientScriptConfig): string {
  const n = config.i18nStrings.notifications;
  const cfgNotif = (key: string, fallback: string) =>
    cfgJs(config, `TP_CFG.i18nStrings?.notifications?.${key} || ''`, fallback);
  const handleJs = cfgJs(config, "TP_CFG.currentUserHandle || ''", config.currentUserHandle || '');
  const untitledJs = cfgJs(config, "TP_CFG.i18nStrings?.untitledPost || ''", config.i18nStrings.untitledPost || 'Untitled');

  return `
    (() => {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      const PREF_KEY = '${APP_NATIVE_NOTIF_PREF_KEY}';
      const SEEN_PREFIX = 'tp-app-native-notif-seen:';
      const POLL_INTERVAL_MS = 60000;
      const WAKE_MIN_GAP_MS = 5000;
      const MAX_SEEN_IDS = 50;
      const MAX_DISPATCH_PER_POLL = 5;

      let pollTimer = 0;
      let inFlight = false;
      let lastPollAt = 0;
      let bootChecked = false;
      let visListenerBound = false;

      const getBridge = () => {
        const b = window.__TOUCHED_TAURI_BRIDGE__;
        return b && typeof b === 'object' && typeof b.sendNativeNotification === 'function' ? b : null;
      };

      const getCurrentHandle = () => String(${handleJs}).trim();

      const isPrefEnabled = () => {
        try {
          return window.localStorage.getItem(PREF_KEY) === '1';
        } catch (error) {
          console.warn('[touched.page] Unable to read app notification preference:', error);
          return false;
        }
      };

      const setPrefEnabled = (enabled) => {
        try {
          if (enabled) window.localStorage.setItem(PREF_KEY, '1');
          else window.localStorage.removeItem(PREF_KEY);
        } catch (error) {
          console.warn('[touched.page] Unable to save app notification preference:', error);
        }
      };

      const normalizeUrl = (rawHref) => {
        const raw = String(rawHref ?? '').trim();
        const origin = (typeof location !== 'undefined' && location.origin && location.origin !== 'null')
          ? location.origin
          : 'https://touched.page';
        if (!raw || raw.length > 2048 || /[\\s\\x00-\\x1f\\x7f\\\\]/.test(raw)) return '/notifications';
        if (raw.startsWith('/')) {
          if (raw.startsWith('//')) return '/notifications';
          try {
            const u = new URL(raw, origin);
            if (u.origin !== origin) return '/notifications';
            return (u.pathname + u.search + u.hash) || '/notifications';
          } catch (error) {
            console.warn('[touched.page] Relative app notification URL rejected:', error);
            return '/notifications';
          }
        }
        try {
          const u = new URL(raw);
          if (u.origin !== origin && u.origin !== 'https://touched.page') return '/notifications';
          return (u.pathname + u.search + u.hash) || '/notifications';
        } catch (error) {
          console.warn('[touched.page] Absolute app notification URL rejected:', error);
          return '/notifications';
        }
      };

      const readSeenState = (handle) => {
        if (!handle) return { seeded: false, lastCreatedAt: '', seenIds: [] };
        try {
          const raw = window.localStorage.getItem(SEEN_PREFIX + handle);
          if (!raw) return { seeded: false, lastCreatedAt: '', seenIds: [] };
          const parsed = JSON.parse(raw);
          return {
            seeded: parsed && parsed.seeded === true,
            lastCreatedAt: typeof parsed?.lastCreatedAt === 'string' ? parsed.lastCreatedAt : '',
            seenIds: Array.isArray(parsed?.seenIds) ? parsed.seenIds.map((x) => String(x)).filter(Boolean).slice(0, MAX_SEEN_IDS) : [],
          };
        } catch (error) {
          console.warn('[touched.page] App notification seen-state read fallback:', error);
          return { seeded: false, lastCreatedAt: '', seenIds: [] };
        }
      };

      const writeSeenState = (handle, state) => {
        if (!handle) return;
        try {
          window.localStorage.setItem(SEEN_PREFIX + handle, JSON.stringify({
            seeded: Boolean(state.seeded),
            lastCreatedAt: String(state.lastCreatedAt || ''),
            seenIds: Array.isArray(state.seenIds) ? state.seenIds.slice(0, MAX_SEEN_IDS) : [],
          }));
        } catch (error) {
          console.warn('[touched.page] App notification seen-state write failed:', error);
        }
      };

      const buildPayload = (item) => {
        const actorName = typeof normalizeNotifActorName === 'function'
          ? normalizeNotifActorName(item && item.actor ? item.actor : {})
          : String((item && item.actor && (item.actor.displayName || item.actor.handle)) || 'touched.page').replace(/^@+/, '').trim() || 'touched.page';
        const articleTitle = (item && item.article && item.article.title) ? String(item.article.title) : (${untitledJs});
        const actionText = item && item.eventType === 'comment_reply'
          ? (${cfgNotif('actionReply', n?.actionReply ?? 'replied to your comment on "{title}"')}).replace('{title}', articleTitle)
          : item && item.eventType === 'article_comment'
            ? (${cfgNotif('actionComment', n?.actionComment ?? 'commented on "{title}"')}).replace('{title}', articleTitle)
            : (${cfgNotif('actionFollow', n?.actionFollow ?? 'followed you')});
        const summaryLine = (actorName + ' ' + actionText).trim();
        const excerpt = item && typeof item.excerpt === 'string' ? item.excerpt.trim() : '';
        return {
          title: excerpt ? summaryLine : 'touched.page',
          body: excerpt || summaryLine,
          url: normalizeUrl(item && item.href),
          id: item && item.id ? String(item.id) : undefined,
        };
      };

      const stopPoller = () => {
        if (pollTimer) {
          clearInterval(pollTimer);
          pollTimer = 0;
        }
      };

      const pollNow = async (opts) => {
        const bridge = getBridge();
        const handle = getCurrentHandle();
        if (!bridge || !handle || !isPrefEnabled()) return { polled: false, dispatched: 0 };
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return { polled: false, dispatched: 0 };
        if (inFlight) return { polled: false, dispatched: 0 };
        inFlight = true;
        lastPollAt = Date.now();
        try {
          const res = await fetch('/api/notifications?limit=5', {
            credentials: 'same-origin',
            headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
          });
          if (res.status === 401 || res.status === 403 || res.status === 404) {
            stopPoller();
            return { polled: false, status: res.status, dispatched: 0 };
          }
          if (!res.ok) return { polled: false, status: res.status, dispatched: 0 };
          const data = await res.json();
          const items = Array.isArray(data && data.items) ? data.items : [];
          if (typeof syncNotifDots === 'function') syncNotifDots(Boolean(data && data.hasUnread));

          const prev = readSeenState(handle);
          const prevIds = new Set(prev.seenIds);
          let maxTs = prev.lastCreatedAt ? Date.parse(prev.lastCreatedAt) : 0;
          if (Number.isNaN(maxTs)) maxTs = 0;
          let maxIso = prev.lastCreatedAt || '';

          const nextIds = [];
          for (const item of items) {
            const id = item && item.id ? String(item.id) : '';
            if (id && !nextIds.includes(id)) nextIds.push(id);
            const itemMs = item && item.createdAt ? Date.parse(String(item.createdAt)) : NaN;
            if (!Number.isNaN(itemMs) && itemMs >= maxTs) {
              maxTs = itemMs;
              maxIso = String(item.createdAt);
            }
          }
          for (const oldId of prev.seenIds) {
            if (nextIds.length >= MAX_SEEN_IDS) break;
            if (!nextIds.includes(oldId)) nextIds.push(oldId);
          }

          if (!prev.seeded || (opts && opts.seedOnly)) {
            writeSeenState(handle, { seeded: true, lastCreatedAt: maxIso, seenIds: nextIds });
            return { polled: true, seeded: true, dispatched: 0 };
          }

          const prevCutoffMs = prev.lastCreatedAt ? Date.parse(prev.lastCreatedAt) : 0;
          const freshUnread = items.filter((item) => {
            if (!item || item.read || !item.id) return false;
            const id = String(item.id);
            if (prevIds.has(id)) return false;
            const itemMs = item.createdAt ? Date.parse(String(item.createdAt)) : NaN;
            if (prevCutoffMs && !Number.isNaN(prevCutoffMs) && !Number.isNaN(itemMs) && itemMs < prevCutoffMs) {
              return false;
            }
            return true;
          });

          writeSeenState(handle, { seeded: true, lastCreatedAt: maxIso, seenIds: nextIds });

          const toSend = freshUnread.slice(0, MAX_DISPATCH_PER_POLL).reverse();
          let dispatched = 0;
          for (const item of toSend) {
            try {
              await bridge.sendNativeNotification(buildPayload(item));
              dispatched += 1;
            } catch (error) {
              console.warn('[touched.page] Native OS notification dispatch failed:', error);
            }
          }
          return { polled: true, seeded: false, dispatched };
        } catch (error) {
          console.warn('[touched.page] App notification poll failed:', error);
          return { polled: false, dispatched: 0 };
        } finally {
          inFlight = false;
        }
      };

      const startPoller = () => {
        if (pollTimer) return;
        pollTimer = setInterval(() => {
          void pollNow();
        }, POLL_INTERVAL_MS);
        if (!visListenerBound) {
          visListenerBound = true;
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState !== 'visible') return;
            if (!getBridge() || !isPrefEnabled() || !getCurrentHandle()) return;
            if (Date.now() - lastPollAt < WAKE_MIN_GAP_MS) return;
            void pollNow();
          });
        }
      };

      const applyToggleUi = (enabled) => {
        const flag = Boolean(enabled);
        document.querySelectorAll('[data-settings-app-notif-toggle]').forEach((btn) => {
          btn.setAttribute('aria-checked', flag ? 'true' : 'false');
          const status = btn.closest('.tp-oauth-consent-bar')?.querySelector('[data-settings-app-notif-status]');
          if (status) {
            status.textContent = flag
              ? (btn.getAttribute('data-label-on') || '')
              : (btn.getAttribute('data-label-off') || '');
            status.classList.toggle('is-ok', flag);
          }
        });
      };

      const syncUi = () => {
        const bridge = getBridge();
        const sections = document.querySelectorAll('[data-settings-app-notif-section]');
        const notifRows = document.querySelectorAll('[data-settings-app-notif-row]');
        if (!bridge) {
          notifRows.forEach((row) => { row.hidden = true; });
          sections.forEach((sec) => { sec.hidden = true; });
          if (typeof window.__tpSyncAppSectionDividers === 'function') window.__tpSyncAppSectionDividers();
          stopPoller();
          return;
        }
        sections.forEach((sec) => { sec.hidden = false; });
        notifRows.forEach((row) => { row.hidden = false; });
        if (typeof window.__tpSyncAppSectionDividers === 'function') window.__tpSyncAppSectionDividers();
        const enabled = isPrefEnabled();
        applyToggleUi(enabled);
        const handle = getCurrentHandle();
        if (!enabled || !handle) {
          stopPoller();
          return;
        }
        startPoller();
        if (!bootChecked) {
          bootChecked = true;
          const checkPerm = typeof bridge.getNotificationPermission === 'function'
            ? Promise.resolve(bridge.getNotificationPermission()).catch((error) => {
                console.warn('[touched.page] App notification permission check failed:', error);
                return 'prompt';
              })
            : Promise.resolve('granted');
          void checkPerm.then((perm) => {
            if (perm !== 'granted') {
              setPrefEnabled(false);
              stopPoller();
              applyToggleUi(false);
              return;
            }
            if (isPrefEnabled()) void pollNow();
          });
        }
      };

      document.addEventListener('click', async (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-settings-app-notif-toggle]') : null;
        if (!btn) return;
        ev.preventDefault();
        if (btn.disabled) return;
        const bridge = getBridge();
        if (!bridge) return;

        const currentlyOn = btn.getAttribute('aria-checked') === 'true';
        if (currentlyOn) {
          setPrefEnabled(false);
          stopPoller();
          applyToggleUi(false);
          if (typeof showToast === 'function') {
            showToast({
              message: ${cfgNotif('appNativeDisabledToast', n?.appNativeDisabledToast ?? 'OS notifications turned off')},
              tone: 'info',
            });
          }
          return;
        }

        btn.disabled = true;
        try {
          const perm = typeof bridge.requestNotificationPermission === 'function'
            ? await bridge.requestNotificationPermission()
            : (typeof bridge.getNotificationPermission === 'function' ? await bridge.getNotificationPermission() : 'denied');
          if (perm === 'granted') {
            setPrefEnabled(true);
            applyToggleUi(true);
            bootChecked = true;
            startPoller();
            if (typeof showToast === 'function') {
              showToast({
                message: ${cfgNotif('appNativeEnabledToast', n?.appNativeEnabledToast ?? 'OS notifications enabled')},
                tone: 'success',
              });
            }
            await pollNow({ seedOnly: true });
          } else {
            setPrefEnabled(false);
            stopPoller();
            applyToggleUi(false);
            if (typeof showToast === 'function') {
              showToast({
                message: ${cfgNotif('appNativeDeniedToast', n?.appNativeDeniedToast ?? 'Notification permission denied. Allow notifications in system settings.')},
                tone: 'error',
              });
            }
          }
        } catch (error) {
          console.warn('[touched.page] App notification toggle failed:', error);
          setPrefEnabled(false);
          stopPoller();
          applyToggleUi(false);
          if (typeof showToast === 'function') {
            showToast({
              message: ${cfgNotif('appNativeFailedToast', n?.appNativeFailedToast ?? 'Could not update OS notification setting')},
              tone: 'error',
            });
          }
        } finally {
          btn.disabled = false;
        }
      });

      window.__tpSyncAppNotifUi = syncUi;
      window.__tpAppNotifications = {
        syncUi,
        pollNow,
        stop: stopPoller,
        isEnabled: isPrefEnabled,
        normalizeUrl,
      };
      if (typeof tpDeferInitToMount === 'undefined') syncUi();
    })();
`;
}
