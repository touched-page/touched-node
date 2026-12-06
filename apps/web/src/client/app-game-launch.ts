import type { ClientScriptConfig } from './index.js';
import { APP_CLIENT_MESSAGES } from '../locales/app-client.js';

export type LaunchableGameStore = 'steam' | 'gog' | 'epic';

export interface InstalledGameKeyLike {
  store: string;
  externalId: string;
  launchId: string;
  name?: string;
}

export interface LaunchableSourceCandidate {
  store: LaunchableGameStore;
  id: string;
}

const STEAM_ID_RE = /^[0-9]{1,10}$/;
const GOG_ID_RE = /^[0-9]{1,15}$/;
const EPIC_ID_RE = /^[A-Za-z0-9._-]{1,80}$/;

function isValidLaunchId(store: LaunchableGameStore, id: string): boolean {
  if (!id) return false;
  if (store === 'steam') return STEAM_ID_RE.test(id) && Number(id) > 0;
  if (store === 'gog') return GOG_ID_RE.test(id) && Number(id) > 0;
  return EPIC_ID_RE.test(id) && id !== '.' && id !== '..' && !id.includes('..') && /[A-Za-z0-9]/.test(id);
}

/** Extracts a strictly validated launchable store+id from source attributes or canonical URL. */
export function parseLaunchableSourceRef(input: {
  ns?: string | null;
  externalId?: string | null;
  href?: string | null;
  srText?: string | null;
}): LaunchableSourceCandidate | null {
  const rawNs = String(input.ns || '').trim().toLowerCase();
  const normalizedNs = rawNs === 'epicgames' ? 'epic' : rawNs;
  let store: LaunchableGameStore | null =
    normalizedNs === 'steam' || normalizedNs === 'gog' || normalizedNs === 'epic' ? normalizedNs : null;
  let id = String(input.externalId || '').trim();

  if (!id && input.srText) {
    const sr = String(input.srText).trim();
    const m = /^(steam|gog|epic|epicgames):([^\s]+)$/i.exec(sr);
    if (m) {
      const mNs = m[1]!.toLowerCase() === 'epicgames' ? 'epic' : (m[1]!.toLowerCase() as LaunchableGameStore);
      if (!store || store === mNs) {
        store = mNs;
        id = m[2]!.trim();
      }
    }
  }

  if ((!store || !id) && input.href) {
    try {
      const u = new URL(String(input.href));
      const host = u.hostname.toLowerCase();
      if (host === 'store.steampowered.com' || host === 'steamcommunity.com' || host === 'steampowered.com') {
        const m = /^\/app\/(\d+)(?:\/|$)/.exec(u.pathname);
        if (m) {
          store = 'steam';
          id = m[1]!;
        }
      } else if (host === 'www.gog.com' || host === 'gog.com') {
        const m = /^\/(?:[a-z]{2}\/)?game\/(\d+)(?:\/|$)/.exec(u.pathname);
        if (m) {
          store = 'gog';
          id = m[1]!;
        }
      } else if (host === 'store.epicgames.com' || host === 'www.epicgames.com' || host === 'epicgames.com') {
        const m = /^\/(?:[a-z-]+\/)?p\/([A-Za-z0-9._-]+)(?:\/|$)/.exec(u.pathname);
        if (m) {
          store = 'epic';
          id = m[1]!;
        }
      }
    } catch (error) {
      console.warn('[touched.page] Launchable source URL parse skipped:', error);
    }
  }

  if (!store || !isValidLaunchId(store, id)) return null;
  return { store, id };
}

/** Matches visible work source refs against the locally installed game keys set. */
export function findInstalledGameMatch(
  candidates: readonly LaunchableSourceCandidate[],
  installed: readonly InstalledGameKeyLike[],
): InstalledGameKeyLike | null {
  if (!candidates.length || !installed.length) return null;
  const byExternal = new Map<string, InstalledGameKeyLike>();
  const byLaunch = new Map<string, InstalledGameKeyLike>();
  for (const item of installed) {
    const st = String(item.store || '').trim().toLowerCase();
    const ext = String(item.externalId || '').trim();
    const lid = String(item.launchId || ext).trim();
    if (st !== 'steam' && st !== 'gog' && st !== 'epic') continue;
    if (!isValidLaunchId(st, lid)) continue;
    if (ext) byExternal.set(`${st}:${ext.toLowerCase()}`, item);
    byLaunch.set(`${st}:${lid.toLowerCase()}`, item);
  }
  for (const cand of candidates) {
    const key = `${cand.store}:${cand.id.toLowerCase()}`;
    const hit = byExternal.get(key) || byLaunch.get(key);
    if (hit) return hit;
  }
  return null;
}

const LAUNCH_PLAY_ICON_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';

const LAUNCH_LOCALE_PACK = Object.fromEntries(
  (['zh-CN', 'zh-TW', 'ja', 'ko', 'en'] as const).map((loc) => [
    loc,
    {
      btn: APP_CLIENT_MESSAGES[loc]['appClient.launchGameBtn'],
      aria: APP_CLIENT_MESSAGES[loc]['appClient.launchGameAria'],
      launching: APP_CLIENT_MESSAGES[loc]['appClient.launchingGameToast'],
      failed: APP_CLIENT_MESSAGES[loc]['appClient.launchGameFailedToast'],
    },
  ]),
);

export function renderAppGameLaunchScript(_config?: ClientScriptConfig): string {
  return `
    (() => {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      const PLAY_ICON_SVG = ${JSON.stringify(LAUNCH_PLAY_ICON_SVG)};
      const LAUNCH_I18N = ${JSON.stringify(LAUNCH_LOCALE_PACK)};
      const getLaunchStr = () => {
        const hl = (document.documentElement.getAttribute('data-hl') || (typeof TP_CFG === 'object' && TP_CFG ? TP_CFG.locale : '') || 'zh-CN').trim();
        return LAUNCH_I18N[hl] || LAUNCH_I18N.en;
      };
      const STEAM_ID_RE = /^[0-9]{1,10}$/;
      const GOG_ID_RE = /^[0-9]{1,15}$/;
      const EPIC_ID_RE = /^[A-Za-z0-9._-]{1,80}$/;

      let installedGamesCache = null;
      let installedGamesPromise = null;
      let launchSyncSeq = 0;

      const getDesktopLaunchBridge = () => {
        const b = window.__TOUCHED_TAURI_BRIDGE__;
        if (!b || typeof b !== 'object' || b.isDesktop === false) return null;
        if (typeof b.getInstalledGameKeys !== 'function' || typeof b.launchLocalGame !== 'function') return null;
        return b;
      };

      const isSignedInViewer = () => {
        const handle = typeof TP_CFG === 'object' && TP_CFG ? String(TP_CFG.currentUserHandle || '').trim() : '';
        return handle.length > 0;
      };

      const isValidLaunchId = (store, id) => {
        if (!id) return false;
        if (store === 'steam') return STEAM_ID_RE.test(id) && Number(id) > 0;
        if (store === 'gog') return GOG_ID_RE.test(id) && Number(id) > 0;
        if (store === 'epic') return EPIC_ID_RE.test(id) && id !== '.' && id !== '..' && !id.includes('..') && /[A-Za-z0-9]/.test(id);
        return false;
      };

      const normalizeInstalledEntries = (rawList) => {
        const byKey = new Map();
        for (const item of Array.isArray(rawList) ? rawList : []) {
          if (!item || typeof item !== 'object') continue;
          const st = String(item.store || '').trim().toLowerCase();
          if (st !== 'steam' && st !== 'gog' && st !== 'epic') continue;
          const ext = String(item.externalId || item.appId || item.launchId || '').trim();
          const lid = String(item.launchId || ext).trim();
          if (!isValidLaunchId(st, lid)) continue;
          const entry = { store: st, externalId: ext || lid, launchId: lid, name: String(item.name || '').trim() };
          byKey.set(st + ':' + entry.externalId.toLowerCase(), entry);
          byKey.set(st + ':' + entry.launchId.toLowerCase(), entry);
        }
        return byKey;
      };

      const loadInstalledGamesMap = async (bridge) => {
        if (installedGamesCache) return installedGamesCache;
        if (!installedGamesPromise) {
          installedGamesPromise = Promise.resolve(bridge.getInstalledGameKeys())
            .then((list) => {
              installedGamesCache = normalizeInstalledEntries(list);
              return installedGamesCache;
            })
            .catch((error) => {
              console.warn('[touched.page] Unable to load installed game keys:', error);
              installedGamesPromise = null;
              return null;
            });
        }
        return installedGamesPromise;
      };

      const readVisibleTextNoSr = (el) => {
        if (!el) return '';
        const clone = el.cloneNode(true);
        clone.querySelectorAll('.sr-only').forEach((n) => n.remove());
        return String(clone.textContent || '').replace(/\\s+/g, ' ').trim();
      };

      const extractSourceCandidates = (container) => {
        if (!container) return [];
        const out = [];
        const seen = new Set();
        const push = (nsRaw, idRaw, href, srText) => {
          const nsLow = String(nsRaw || '').trim().toLowerCase();
          let store = nsLow === 'epicgames' ? 'epic' : (nsLow === 'steam' || nsLow === 'gog' || nsLow === 'epic' ? nsLow : '');
          let id = String(idRaw || '').trim();
          if (!id && srText) {
            const m = /^(steam|gog|epic|epicgames):([^\\s]+)$/i.exec(String(srText).trim());
            if (m) {
              const ms = m[1].toLowerCase() === 'epicgames' ? 'epic' : m[1].toLowerCase();
              if (!store || store === ms) { store = ms; id = m[2].trim(); }
            }
          }
          if ((!store || !id) && href) {
            try {
              const u = new URL(href, location.href);
              const host = u.hostname.toLowerCase();
              if (host === 'store.steampowered.com' || host === 'steamcommunity.com' || host === 'steampowered.com') {
                const m = /^\\/app\\/(\\d+)(?:\\/|$)/.exec(u.pathname);
                if (m) { store = 'steam'; id = m[1]; }
              } else if (host === 'www.gog.com' || host === 'gog.com') {
                const m = /^\\/(?:[a-z]{2}\\/)?game\\/(\\d+)(?:\\/|$)/.exec(u.pathname);
                if (m) { store = 'gog'; id = m[1]; }
              } else if (host === 'store.epicgames.com' || host === 'www.epicgames.com' || host === 'epicgames.com') {
                const m = /^\\/(?:[a-z-]+\\/)?p\\/([A-Za-z0-9._-]+)(?:\\/|$)/.exec(u.pathname);
                if (m) { store = 'epic'; id = m[1]; }
              }
            } catch (error) {
              console.warn('[touched.page] Source URL inspect skipped:', error);
            }
          }
          if (!store || !isValidLaunchId(store, id)) return;
          const k = store + ':' + id.toLowerCase();
          if (seen.has(k)) return;
          seen.add(k);
          out.push({ store, id, key: k });
        };

        container.querySelectorAll('.pn-source-pill').forEach((el) => {
          const ns = el.getAttribute('data-source-ns') || el.getAttribute('data-source-namespace') || '';
          const groupRaw = el.getAttribute('data-source-group-items');
          if (groupRaw) {
            try {
              const items = JSON.parse(groupRaw);
              if (Array.isArray(items)) {
                items.forEach((it) => push(ns, it && it.externalId, it && it.url, ''));
              }
            } catch (error) {
              console.warn('[touched.page] Source group parse skipped:', error);
            }
            return;
          }
          const extId = el.getAttribute('data-source-id') || '';
          const href = el.getAttribute('href') || '';
          const sr = el.querySelector('.sr-only')?.textContent || '';
          push(ns, extId, href, sr);
        });
        return out;
      };

      const mountLaunchButtonInBar = (barEl, anchorEl, btnClass, match, workTitle) => {
        const existing = barEl.querySelector('[data-app-launch-btn]');
        if (!match) {
          if (existing) existing.remove();
          return;
        }
        const l10n = getLaunchStr();
        const label = l10n.btn;
        const ariaTpl = l10n.aria;
        const titleForAria = workTitle || match.name || match.launchId;
        const aria = ariaTpl.replace('{title}', titleForAria);
        const btn = existing || document.createElement('button');
        btn.type = 'button';
        btn.className = btnClass + ' tp-app-launch-btn';
        btn.setAttribute('data-app-launch-btn', '');
        btn.setAttribute('data-launch-store', match.store);
        btn.setAttribute('data-launch-id', match.launchId);
        btn.setAttribute('data-launch-title', titleForAria);
        btn.setAttribute('aria-label', aria);
        btn.setAttribute('title', aria);
        if (!existing) {
          btn.innerHTML = PLAY_ICON_SVG + '<span data-app-launch-label></span>';
          if (anchorEl && anchorEl.parentElement === barEl) {
            anchorEl.insertAdjacentElement('afterend', btn);
          } else {
            barEl.appendChild(btn);
          }
        }
        const lblEl = btn.querySelector('[data-app-launch-label]');
        if (lblEl) lblEl.textContent = label;
      };

      const removeAllLaunchButtons = () => {
        document.querySelectorAll('[data-app-launch-btn]').forEach((el) => el.remove());
      };

      const syncSurfaceWithMap = (installedMap) => {
        // 1. Library Stage (/.pn-hero-actions)
        const stageActions = document.querySelector('.pn-stage .pn-hero-actions');
        if (stageActions) {
          const sourcesEl = document.getElementById('pn-stage-sources');
          const cands = extractSourceCandidates(sourcesEl);
          const match = cands.map((c) => installedMap.get(c.key)).find(Boolean) || null;
          const workTitle = readVisibleTextNoSr(document.getElementById('pn-stage-title'));
          const anchor = document.getElementById('pn-stage-worklink');
          mountLaunchButtonInBar(stageActions, anchor, 'pn-btn-glass', match, workTitle);
        }

        // 2. Work Detail (/works/:id -> .emby-action-bar)
        const workBar = document.querySelector('.emby-hero-stage .emby-action-bar');
        if (workBar) {
          const iconsWrap = workBar.querySelector('.emby-action-icons');
          const cands = extractSourceCandidates(iconsWrap);
          const match = cands.map((c) => installedMap.get(c.key)).find(Boolean) || null;
          const workTitle = readVisibleTextNoSr(document.querySelector('.emby-hero-stage h1.serif-heading'));
          const anchor = workBar.querySelector('[data-work-hero-primary]');
          mountLaunchButtonInBar(workBar, anchor, 'emby-pill-btn', match, workTitle);
        }
      };

      const syncAppGameLaunchUi = () => {
        const bridge = getDesktopLaunchBridge();
        if (!bridge || !isSignedInViewer()) {
          removeAllLaunchButtons();
          return;
        }
        const hasTarget = Boolean(
          document.querySelector('.pn-stage .pn-hero-actions') ||
          document.querySelector('.emby-hero-stage .emby-action-bar'),
        );
        if (!hasTarget) return;

        if (installedGamesCache) {
          syncSurfaceWithMap(installedGamesCache);
          return;
        }
        const mySeq = ++launchSyncSeq;
        void loadInstalledGamesMap(bridge).then((map) => {
          if (mySeq !== launchSyncSeq || !map) return;
          if (!isSignedInViewer()) { removeAllLaunchButtons(); return; }
          syncSurfaceWithMap(map);
        });
      };

      document.addEventListener('click', async (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-app-launch-btn]') : null;
        if (!btn) return;
        ev.preventDefault();
        if (btn.disabled) return;
        const bridge = getDesktopLaunchBridge();
        if (!bridge || !isSignedInViewer()) return;
        const store = String(btn.getAttribute('data-launch-store') || '').trim().toLowerCase();
        const launchId = String(btn.getAttribute('data-launch-id') || '').trim();
        const title = String(btn.getAttribute('data-launch-title') || '').trim() || launchId;
        if (!isValidLaunchId(store, launchId)) return;

        btn.disabled = true;
        btn.classList.add('is-launching');
        try {
          await bridge.launchLocalGame(store, launchId);
          if (typeof showToast === 'function') {
            showToast({ message: getLaunchStr().launching.replace('{title}', title), tone: 'info' });
          }
        } catch (error) {
          console.warn('[touched.page] Local game launch failed:', error);
          if (typeof showToast === 'function') {
            showToast({
              message: getLaunchStr().failed,
              tone: 'error',
            });
          }
        } finally {
          setTimeout(() => {
            if (btn.isConnected) {
              btn.disabled = false;
              btn.classList.remove('is-launching');
            }
          }, 800);
        }
      });

      window.__tpSyncAppGameLaunchUi = syncAppGameLaunchUi;
      window.__tpSyncInstalledGamesFromScan = (games) => {
        if (Array.isArray(games)) {
          installedGamesCache = normalizeInstalledEntries(games);
          installedGamesPromise = Promise.resolve(installedGamesCache);
        }
      };
      if (typeof tpDeferInitToMount === 'undefined') syncAppGameLaunchUi();
    })();
`;
}
