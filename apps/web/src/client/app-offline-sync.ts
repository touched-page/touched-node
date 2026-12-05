import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';
import { OFFICIAL_NODE_ORIGIN } from './app-node-switcher.js';
import {
  OFFLINE_SNAPSHOT_VERSION,
  OFFLINE_SYNC_AT_KEY,
  OFFLINE_SYNC_INTERVAL_MS,
} from './app-offline-snapshot.js';

export {
  buildOfflineSnapshotFromBackup,
  buildOfflineSnapshotFromTouchedJson,
  OFFLINE_SNAPSHOT_VERSION,
  OFFLINE_SYNC_AT_KEY,
  OFFLINE_SYNC_INTERVAL_MS,
  type OfflineSnapshotPayloadV1,
  type OfflineSnapshotPost,
  type OfflineSnapshotWork,
} from './app-offline-snapshot.js';

export function renderAppOfflineSyncScript(config: ClientScriptConfig): string {
  const a = config.i18nStrings.appClient;
  const cfgApp = (key: string, fallback: string) =>
    cfgJs(config, `TP_CFG.i18nStrings?.appClient?.${key} || ''`, fallback);
  const handleJs = cfgJs(config, "TP_CFG.currentUserHandle || ''", config.currentUserHandle || '');
  const tierNamesJs = cfgJs(config, 'TP_CFG.tierNames || {}', config.tierNames || {});

  return `
    (() => {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      const SYNC_AT_KEY = '${OFFLINE_SYNC_AT_KEY}';
      const SYNC_INTERVAL_MS = ${OFFLINE_SYNC_INTERVAL_MS};
      let syncInFlight = false;
      let autoScheduled = false;

      const getOfflineBridge = () => {
        const b = window.__TOUCHED_TAURI_BRIDGE__;
        if (!b || typeof b !== 'object') return null;
        if (typeof b.saveOfflineSnapshot !== 'function') return null;
        return b;
      };

      const getHandle = () => String(${handleJs}).trim();

      const formatShortTime = (iso) => {
        if (!iso) return '';
        const ms = Date.parse(String(iso));
        if (Number.isNaN(ms)) return String(iso).slice(0, 16);
        const d = new Date(ms);
        const pad = (n) => (n < 10 ? '0' + n : String(n));
        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
      };

      const renderOfflineMeta = (meta) => {
        const els = document.querySelectorAll('[data-settings-app-offline-meta]');
        if (!els.length) return;
        const tpl = ${cfgApp('offlineMetaTpl', a?.offlineMetaTpl ?? '{works} works · {posts} posts · {time}')};
        const emptyCopy = ${cfgApp('offlineNotSynced', a?.offlineNotSynced ?? 'No local offline cache yet')};
        const text = meta && meta.exists
          ? tpl
              .replace('{works}', String(meta.worksCount || 0))
              .replace('{posts}', String(meta.postsCount || 0))
              .replace('{time}', formatShortTime(meta.syncedAt))
          : emptyCopy;
        els.forEach((el) => { el.textContent = text; });
      };

      const buildSnapshot = (raw, kind, origin) => {
        if (!raw || typeof raw !== 'object') return null;
        const profileRaw = raw.profile && typeof raw.profile === 'object' ? raw.profile : null;
        const handle = String((profileRaw && profileRaw.handle) || '').trim();
        if (!handle) return null;
        const tierLabels = profileRaw && profileRaw.tierLabels && typeof profileRaw.tierLabels === 'object' ? profileRaw.tierLabels : {};
        const fallbackTiers = ${tierNamesJs};
        const pickTier = (rating) => {
          if (rating === null) return String((fallbackTiers && fallbackTiers.ready) || '').trim();
          const k = String(rating);
          return String((tierLabels && tierLabels[k]) || (fallbackTiers && fallbackTiers[k]) || k).trim();
        };
        const cleanRating = (v) => (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5 ? v : null);
        const works = [];
        const posts = [];

        if (kind === 'backup') {
          const byId = new Map();
          const wArr = Array.isArray(raw.works) ? raw.works : [];
          for (const w of wArr) {
            if (w && typeof w === 'object' && w.publicId) byId.set(String(w.publicId), w);
          }
          const sArr = Array.isArray(raw.states) ? raw.states : [];
          for (const st of sArr) {
            if (!st || typeof st !== 'object' || String(st.systemList || '') === 'archive') continue;
            const pubId = String(st.workPublicId || '').trim();
            if (!pubId) continue;
            const w = byId.get(pubId);
            const title = String(st.customTitle || (w && w.primaryTitle) || '').trim();
            if (!title) continue;
            const rating = cleanRating(st.rating);
            works.push({
              publicId: pubId,
              title,
              category: String(st.customCategory || (w && w.category) || 'other').trim() || 'other',
              rating,
              tierLabel: pickTier(rating),
              statusText: String(st.statusText || '').trim(),
              summaryNote: String(st.summaryNote || '').trim(),
              updatedAt: String(st.updatedAt || '').trim(),
            });
          }
          const aArr = Array.isArray(raw.articles) ? raw.articles : [];
          for (const art of aArr) {
            if (!art || typeof art !== 'object') continue;
            const slug = String(art.slug || art.id || '').trim();
            const title = String(art.title || '').trim();
            if (!slug && !title) continue;
            const summary = String(art.summary || '').trim();
            posts.push({
              slug,
              title,
              summary,
              publishedAt: String(art.publishedAt || art.updatedAt || '').trim(),
              bodyMarkdown: String(art.contentMarkdown || summary || '').trim(),
            });
          }
        } else {
          const rArr = Array.isArray(raw.reviews) ? raw.reviews : [];
          for (const rev of rArr) {
            if (!rev || typeof rev !== 'object') continue;
            const w = rev.work && typeof rev.work === 'object' ? rev.work : null;
            const pubId = String((w && w.publicId) || rev.id || '').trim();
            const title = String((w && w.title) || '').trim();
            if (!pubId || !title) continue;
            const rating = cleanRating(rev.rating);
            works.push({
              publicId: pubId,
              title,
              category: String((w && w.category) || 'other').trim() || 'other',
              rating,
              tierLabel: String(rev.tierLabel || '').trim() || pickTier(rating),
              statusText: String(rev.statusText || '').trim(),
              summaryNote: String(rev.note || '').trim(),
              updatedAt: String(rev.updatedAt || '').trim(),
            });
          }
          const pArr = Array.isArray(raw.posts) ? raw.posts : [];
          for (const p of pArr) {
            if (!p || typeof p !== 'object') continue;
            const slug = String(p.slug || p.id || '').trim();
            const title = String(p.title || '').trim();
            if (!slug && !title) continue;
            const summary = String(p.summary || '').trim();
            posts.push({
              slug,
              title,
              summary,
              publishedAt: String(p.publishedAt || p.updatedAt || '').trim(),
              bodyMarkdown: summary,
            });
          }
        }

        return {
          version: ${OFFLINE_SNAPSHOT_VERSION},
          syncedAt: new Date().toISOString(),
          nodeOrigin: origin || '${OFFICIAL_NODE_ORIGIN}',
          profile: {
            handle,
            displayName: String((profileRaw && profileRaw.displayName) || '').trim(),
            bio: String((profileRaw && profileRaw.bio) || '').trim(),
          },
          works,
          posts,
        };
      };

      const fetchOwnSnapshotPayload = async (handle, origin) => {
        try {
          const backupRes = await fetch('/api/me/export.json', {
            credentials: 'same-origin',
            headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
          });
          if (backupRes.ok) {
            const data = await backupRes.json();
            const snap = buildSnapshot(data, 'backup', origin);
            if (snap) return snap;
          }
        } catch (error) {
          console.warn('[touched.page] Offline backup snapshot fetch fallback:', error);
        }

        const touchedRes = await fetch('/@' + encodeURIComponent(handle) + '/touched.json', {
          credentials: 'same-origin',
          headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
        });
        if (!touchedRes.ok) {
          throw new Error('offline_source_http_' + touchedRes.status);
        }
        const touchedData = await touchedRes.json();
        const fallbackSnap = buildSnapshot(touchedData, 'touched', origin);
        if (!fallbackSnap) throw new Error('offline_snapshot_empty');
        return fallbackSnap;
      };

      const readLastSyncAt = () => {
        try {
          const v = Number(window.localStorage.getItem(SYNC_AT_KEY) || '0');
          return Number.isFinite(v) ? v : 0;
        } catch (error) {
          console.warn('[touched.page] Unable to read offline sync timestamp:', error);
          return 0;
        }
      };

      const writeLastSyncAt = (ts) => {
        try {
          window.localStorage.setItem(SYNC_AT_KEY, String(ts));
        } catch (error) {
          console.warn('[touched.page] Unable to persist offline sync timestamp:', error);
        }
      };

      const runOfflineSync = async (opts) => {
        const manual = Boolean(opts && opts.manual);
        const bridge = getOfflineBridge();
        const handle = getHandle();
        if (!bridge || !handle) return { synced: false };
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return { synced: false };
        if (!manual && Date.now() - readLastSyncAt() < SYNC_INTERVAL_MS) return { synced: false, throttled: true };
        if (syncInFlight) return { synced: false, busy: true };

        syncInFlight = true;
        try {
          const origin = (typeof location !== 'undefined' && location.origin && location.origin !== 'null')
            ? location.origin
            : '${OFFICIAL_NODE_ORIGIN}';
          const snapshot = await fetchOwnSnapshotPayload(handle, origin);
          const meta = await bridge.saveOfflineSnapshot(JSON.stringify(snapshot));
          writeLastSyncAt(Date.now());
          const normalizedMeta = meta && typeof meta === 'object'
            ? meta
            : { exists: true, syncedAt: snapshot.syncedAt, worksCount: snapshot.works.length, postsCount: snapshot.posts.length };
          renderOfflineMeta(normalizedMeta);
          return { synced: true, meta: normalizedMeta };
        } catch (error) {
          console.warn('[touched.page] Offline snapshot sync failed:', error);
          if (manual) throw error;
          return { synced: false };
        } finally {
          syncInFlight = false;
        }
      };

      const syncAppOfflineUi = () => {
        const bridge = getOfflineBridge();
        const rows = document.querySelectorAll('[data-settings-app-offline-row]');
        if (!bridge) {
          rows.forEach((row) => { row.hidden = true; });
          if (typeof window.__tpSyncAppSectionDividers === 'function') window.__tpSyncAppSectionDividers();
          return;
        }
        document.querySelectorAll('[data-settings-app-notif-section]').forEach((sec) => {
          sec.hidden = false;
        });
        rows.forEach((row) => { row.hidden = false; });
        const canOpenReader = typeof bridge.openOfflineReader === 'function';
        document.querySelectorAll('[data-settings-app-offline-open]').forEach((btn) => {
          btn.hidden = !canOpenReader;
        });
        if (typeof window.__tpSyncAppSectionDividers === 'function') window.__tpSyncAppSectionDividers();

        if (typeof bridge.getOfflineSnapshotMeta === 'function') {
          Promise.resolve(bridge.getOfflineSnapshotMeta())
            .then((meta) => renderOfflineMeta(meta))
            .catch((error) => {
              console.warn('[touched.page] Unable to read offline snapshot meta:', error);
            });
        }

        if (!autoScheduled && getHandle() && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
          if (Date.now() - readLastSyncAt() >= SYNC_INTERVAL_MS) {
            autoScheduled = true;
            setTimeout(() => {
              runOfflineSync({ manual: false }).catch((error) => {
                console.warn('[touched.page] Background offline sync skipped:', error);
              });
            }, 1200);
          }
        }
      };

      document.addEventListener('click', async (ev) => {
        const target = ev.target && ev.target.closest ? ev.target : null;
        if (!target) return;

        const syncBtn = target.closest('[data-settings-app-offline-sync]');
        if (syncBtn) {
          ev.preventDefault();
          if (syncBtn.disabled) return;
          const idleLabel = syncBtn.getAttribute('data-label-idle') || syncBtn.textContent || '';
          const busyLabel = syncBtn.getAttribute('data-label-busy') || idleLabel;
          syncBtn.disabled = true;
          syncBtn.textContent = busyLabel;
          try {
            const res = await runOfflineSync({ manual: true });
            if (res && res.synced && typeof showToast === 'function') {
              const m = res.meta || { worksCount: 0, postsCount: 0 };
              showToast({
                message: (${cfgApp('offlineSyncedToast', a?.offlineSyncedToast ?? 'Offline cache updated ({works} works · {posts} posts)')})
                  .replace('{works}', String(m.worksCount || 0))
                  .replace('{posts}', String(m.postsCount || 0)),
                tone: 'success',
              });
            }
          } catch (error) {
            console.warn('[touched.page] Manual offline sync failed:', error);
            if (typeof showToast === 'function') {
              showToast({
                message: ${cfgApp('offlineSyncFailedToast', a?.offlineSyncFailedToast ?? 'Could not sync offline cache')},
                tone: 'error',
              });
            }
          } finally {
            syncBtn.disabled = false;
            syncBtn.textContent = idleLabel;
          }
          return;
        }

        const openBtn = target.closest('[data-settings-app-offline-open]');
        if (openBtn) {
          ev.preventDefault();
          const bridge = getOfflineBridge();
          if (!bridge || typeof bridge.openOfflineReader !== 'function') return;
          try {
            await bridge.openOfflineReader();
          } catch (error) {
            console.warn('[touched.page] Open offline reader failed:', error);
            if (typeof showToast === 'function') {
              showToast({
                message: ${cfgApp('offlineOpenFailedToast', a?.offlineOpenFailedToast ?? 'Could not open offline reader')},
                tone: 'error',
              });
            }
          }
        }
      });

      window.__tpSyncAppOfflineUi = syncAppOfflineUi;
      window.__tpRunAppOfflineSync = runOfflineSync;
      if (typeof tpDeferInitToMount === 'undefined') syncAppOfflineUi();
    })();
`;
}
