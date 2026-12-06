import type { ClientScriptConfig } from './index.js';
import { isStaticRuntimeConfig } from './runtime-config.js';

/**
 * Client-side unified no-proxy image bridge & borderless DOM Screenshot View renderer
 * for `/@:handle/poster`.
 * - Priority chain for no-proxy/CORS covers: Tauri v2 -> Chrome Extension postMessage -> direct crossOrigin="anonymous".
 * - Scopes postMessage strictly to exact trusted `location.origin` + `event.source === window`.
 * - Gates `__TOUCHED_TAURI_BRIDGE__` / `__TOUCHED_EXTENSION_BRIDGE__` mock hooks to test environments only.
 */
export function renderPosterLocalBridgeScript(config?: ClientScriptConfig): string {
  const staticBundle = isStaticRuntimeConfig(config) ? 'true' : 'false';
  return `    const POSTER_STATIC_BUNDLE = ${staticBundle};
    const POSTER_SAFE_DATA_URL_RE = /^data:image\\/(?:png|jpeg|jpg|webp|gif|avif);base64,[A-Za-z0-9+\\/=\\s]+$/i;
    const POSTER_PNG_PREFIX_RE = /^data:image\\/png;base64,/i;
    const POSTER_SS_EYE_OFF_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    const posterExtPendingPings = new Map();
    const posterExtPendingFetches = new Map();
    let posterExtState = 'unknown';
    let posterExtPingPromise = null;
    let posterExtListenerBound = false;
    let posterExtReqSeq = 0;
    let posterExtLastPingId = '';
    let posterExtShowProbed = false;
    let posterExtReadyNotified = false;
    let posterOnExtReady = null;

    const escapePosterHtml = (val) => {
      const raw = String(val ?? '');
      if (typeof escapeClientHtml === 'function') {
        const out = escapeClientHtml(raw);
        if (!/[<>"']/.test(out)) return out;
      }
      return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    };

    const POSTER_PROD_ORIGIN = 'https://touched.page';
    const POSTER_DEV_ORIGIN = 'https://dev.touched.page';
    const isPosterMockHookEnv = () => typeof window !== 'undefined' && (typeof window.happyDOM !== 'undefined' || !POSTER_STATIC_BUNDLE);
    const isPosterExtBridgeReady = () => posterExtState === 'ready';

    const getTrustedPosterBridgeOrigin = () => {
      if (typeof location === 'undefined') return '';
      const origin = String(location.origin || '').trim();
      if (origin === POSTER_PROD_ORIGIN || origin === POSTER_DEV_ORIGIN) return origin;
      return (isPosterMockHookEnv() && /^http:\\/\\/(?:localhost|127\\.0\\.0\\.1)(?::\\d+)?$/i.test(origin)) ? origin : '';
    };

    const isTrustedTauriOrigin = () => Boolean(getTrustedPosterBridgeOrigin());
    const normalizeBridgeHttpsUrl = (rawUrl) => {
      try { const u = new URL(String(rawUrl || '').trim(), location.href); return u.protocol === 'https:' ? u.href : ''; }
      catch (error) { console.warn('[touched.page] Invalid bridge URL:', error); return ''; }
    };
    const isValidPosterBridgeDataUrl = (val) => typeof val === 'string' && val.trim().length > 0 && val.trim().length <= 24 * 1024 * 1024 && POSTER_SAFE_DATA_URL_RE.test(val.trim());

    const withBridgeTimeout = (promise, timeoutMs) => new Promise((resolve) => {
      let settled = false;
      const done = (val) => { if (!settled) { settled = true; clearTimeout(timer); resolve(val); } };
      const timer = setTimeout(() => done(null), timeoutMs);
      Promise.resolve(promise).then(done).catch((error) => { console.warn('[touched.page] Poster bridge promise failed:', error); done(null); });
    });

    const loadPosterImgDirect = (src, useCors, timeoutMs) => new Promise((resolve) => {
      if (!src || typeof Image !== 'function') { resolve(null); return; }
      const img = new Image();
      if (useCors) { img.crossOrigin = 'anonymous'; img.referrerPolicy = 'no-referrer'; }
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(ok && (img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0 ? img : null);
      };
      const timer = setTimeout(() => finish(false), timeoutMs);
      img.onload = () => finish(true);
      img.onerror = () => finish(false);
      img.src = src;
      if (img.complete && (img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0) finish(true);
    });

    const extractPosterOriginalUrlFromProxy = (src) => {
      const raw = String(src || '').trim();
      if (!raw || !isPosterProxyUrl(raw)) return '';
      try {
        const inner = (new URL(raw, location.href).searchParams.get('url') || '').trim();
        if (!inner || isPosterProxyUrl(inner)) return '';
        const target = new URL(inner, location.href);
        return (target.protocol === 'https:' || target.protocol === 'http:') ? target.href : '';
      } catch (error) { console.warn('[touched.page] Proxy URL unwrap failed:', error); return ''; }
    };

    const getTauriTransport = () => {
      if (typeof window === 'undefined' || !isTrustedTauriOrigin()) return null;
      const b = window.__TOUCHED_TAURI_BRIDGE__;
      const inv = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
      return { bridge: b && typeof b === 'object' ? b : null, invoke: typeof inv === 'function' ? inv : null };
    };

    const hasTauriSavePosterSupport = () => {
      const t = getTauriTransport();
      return Boolean(t && ((t.bridge && typeof t.bridge.savePosterPng === 'function') || t.invoke));
    };

    const savePosterPngViaTauri = async (dataUrl, filename) => {
      const raw = String(dataUrl || '').trim();
      const t = getTauriTransport();
      if (!t || !POSTER_PNG_PREFIX_RE.test(raw)) return { handled: false, saved: false };
      const base64 = raw.replace(POSTER_PNG_PREFIX_RE, '');
      const hasBridgeSave = Boolean(t.bridge && typeof t.bridge.savePosterPng === 'function');
      if (!base64 || (!hasBridgeSave && !t.invoke)) return { handled: false, saved: false };
      try {
        const res = hasBridgeSave ? await t.bridge.savePosterPng(base64, filename) : await t.invoke('save_poster_png', { dataBase64: base64, filename });
        const cancelled = res === false || (res && typeof res === 'object' && (res.cancelled === true || res.canceled === true || res.saved === false));
        return { handled: true, saved: !cancelled };
      } catch (error) { console.warn('[touched.page] Tauri poster PNG save failed or canceled:', error); return { handled: true, saved: false }; }
    };

    const fetchViaTauriBridge = async (rawUrl) => {
      const httpsUrl = normalizeBridgeHttpsUrl(rawUrl);
      const t = httpsUrl ? getTauriTransport() : null;
      if (!t) return null;
      const call = typeof t.bridge?.fetchImageDataUrl === 'function'
        ? t.bridge.fetchImageDataUrl(httpsUrl)
        : (t.invoke ? t.invoke('fetch_image_data_url', { url: httpsUrl }) : null);
      if (!call) return null;
      const res = await withBridgeTimeout(call, 10000);
      const dataUrl = typeof res === 'string' ? res : (res && typeof res.dataUrl === 'string' ? res.dataUrl : '');
      return isValidPosterBridgeDataUrl(dataUrl) ? dataUrl.trim() : null;
    };

    const notifyExtBridgeReadyOnce = () => {
      posterExtState = 'ready';
      posterExtLastPingId = '';
      if (!posterExtReadyNotified && typeof posterOnExtReady === 'function') {
        posterExtReadyNotified = true;
        posterOnExtReady();
      }
    };

    const ensurePosterExtMessageListener = () => {
      if (posterExtListenerBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
      posterExtListenerBound = true;
      window.addEventListener('message', (ev) => {
        const exactOrigin = getTrustedPosterBridgeOrigin();
        if (!exactOrigin || !ev || ev.source !== window || !ev.origin || ev.origin === 'null' || ev.origin !== exactOrigin) return;
        const msg = ev.data;
        if (!msg || typeof msg !== 'object' || msg.source !== 'touched-extension') return;
        if (msg.type === 'touched:bridge-ready') {
          posterExtPendingPings.forEach((finish) => finish(true));
          posterExtPendingPings.clear();
          notifyExtBridgeReadyOnce();
        } else if (msg.type === 'touched:bridge-pong' && typeof msg.requestId === 'string' && msg.requestId) {
          const finish = posterExtPendingPings.get(msg.requestId);
          if (finish) {
            posterExtState = 'ready';
            posterExtLastPingId = '';
            posterExtReadyNotified = true;
            posterExtPendingPings.delete(msg.requestId);
            finish(true);
          } else if (msg.requestId === posterExtLastPingId) {
            notifyExtBridgeReadyOnce();
          }
        } else if (msg.type === 'touched:fetch-image-result' && msg.requestId) {
          const finish = posterExtPendingFetches.get(msg.requestId);
          if (finish) { posterExtPendingFetches.delete(msg.requestId); finish(msg); }
        }
      });
    };

    const sendPosterExtRequest = (pendingMap, payload, exactOrigin, timeoutMs, onAfterSettle) => new Promise((resolve) => {
      let settled = false;
      const finish = (val) => {
        if (settled) return;
        settled = true; clearTimeout(timer); pendingMap.delete(payload.requestId);
        if (onAfterSettle) onAfterSettle(val);
        resolve(val);
      };
      pendingMap.set(payload.requestId, finish);
      const timer = setTimeout(() => finish(null), timeoutMs);
      try { window.postMessage(payload, exactOrigin); }
      catch (error) { console.warn('[touched.page] Extension postMessage failed:', error); finish(null); }
    });

    const probePosterExtensionBridge = (timeoutOverrideMs) => {
      const exactOrigin = getTrustedPosterBridgeOrigin();
      if (!exactOrigin || typeof window === 'undefined' || typeof window.postMessage !== 'function') return Promise.resolve(false);
      ensurePosterExtMessageListener();
      if (posterExtState === 'ready') return Promise.resolve(true);
      if (posterExtState === 'absent') return Promise.resolve(false);
      if (posterExtPingPromise) return posterExtPingPromise;
      const requestId = 'tp-ping-' + (++posterExtReqSeq);
      posterExtLastPingId = requestId;
      const waitMs = Number(timeoutOverrideMs) > 0 ? Number(timeoutOverrideMs) : 12;
      if (waitMs >= 25) posterExtShowProbed = true;
      posterExtPingPromise = sendPosterExtRequest(
        posterExtPendingPings, { source: 'touched-page', type: 'touched:bridge-ping', requestId }, exactOrigin, waitMs,
        (ok) => { posterExtPingPromise = null; if (!ok && posterExtState === 'unknown') posterExtState = 'absent'; },
      ).then((ok) => Boolean(ok));
      return posterExtPingPromise;
    };

    const preparePosterShowExtensionHandshake = () => {
      if (posterExtState !== 'absent' || posterExtShowProbed) return false;
      posterExtState = 'unknown';
      posterExtPingPromise = null;
      return true;
    };

    const fetchViaExtensionBridge = async (rawUrl) => {
      const httpsUrl = normalizeBridgeHttpsUrl(rawUrl);
      const exactOrigin = getTrustedPosterBridgeOrigin();
      if (!httpsUrl || !exactOrigin) return null;
      if (isPosterMockHookEnv() && typeof window.__TOUCHED_EXTENSION_BRIDGE__?.fetchImageDataUrl === 'function') {
        const res = await withBridgeTimeout(window.__TOUCHED_EXTENSION_BRIDGE__.fetchImageDataUrl(httpsUrl), 10000);
        return isValidPosterBridgeDataUrl(res) ? res.trim() : null;
      }
      if (!(await probePosterExtensionBridge())) return null;
      const requestId = 'tp-fetch-' + (++posterExtReqSeq);
      const res = await sendPosterExtRequest(
        posterExtPendingFetches,
        { source: 'touched-page', type: 'touched:fetch-image', requestId, url: httpsUrl },
        exactOrigin,
        10000,
      );
      return res && res.ok && isValidPosterBridgeDataUrl(res.dataUrl) ? res.dataUrl.trim() : null;
    };

    const loadNoProxyPosterCoverWithBridge = async (spec) => {
      const tauriDataUrl = await fetchViaTauriBridge(spec.url);
      if (tauriDataUrl && isValidPosterBridgeDataUrl(tauriDataUrl)) {
        const img = await loadPosterImgDirect(tauriDataUrl.trim(), false, 5000);
        if (img) return { status: 'loaded', img };
      }
      const extDataUrl = await fetchViaExtensionBridge(spec.url);
      if (extDataUrl && isValidPosterBridgeDataUrl(extDataUrl)) {
        const img = await loadPosterImgDirect(extDataUrl.trim(), false, 5000);
        if (img) return { status: 'loaded', img };
      }
      const img = await loadPosterImgDirect(spec.url, true, spec.isNsfw ? 2500 : 8000);
      return img ? { status: 'loaded', img } : { status: 'cors_blocked', img: null };
    };

    const bindPosterScreenshotFallback = (root) => {
      if (!root || root.getAttribute('data-ss-error-bound') === 'true') return;
      root.setAttribute('data-ss-error-bound', 'true');
      root.addEventListener('error', (ev) => {
        const img = ev && ev.target;
        if (!img || img.tagName !== 'IMG' || !img.hasAttribute('data-poster-ss-img')) return;
        const orig = img.getAttribute('data-no-proxy') !== '1' ? extractPosterOriginalUrlFromProxy(img.getAttribute('src') || '') : '';
        if (orig) { img.setAttribute('data-no-proxy', '1'); img.src = orig; return; }
        img.hidden = true;
        img.setAttribute('alt', '');
        const fb = img.closest('.tp-poster-ss-poster')?.querySelector('.tp-poster-ss-fallback');
        if (fb) fb.hidden = false;
      }, true);
    };

    const renderPosterScreenshotView = (container, snapshot) => {
      if (!container || !snapshot) return;
      const frame = container.matches && container.matches('[data-poster-screenshot-frame]') ? container : container.querySelector?.('[data-poster-screenshot-frame]');
      if (!frame) return;
      bindPosterScreenshotFallback(frame);
      frame.setAttribute('data-poster-theme', snapshot.themeName === 'light' ? 'light' : 'dark');
      frame.setAttribute('data-poster-cols', String(snapshot.cols === 3 ? 3 : 4));
      const failedSet = new Set(Array.isArray(snapshot.failedWorkIds) ? snapshot.failedWorkIds : []);
      const rows = Array.isArray(snapshot.visibleRows) ? snapshot.visibleRows : [];
      const rowsHtml = rows.length ? rows.map((row) => {
        const cardsHtml = (row.items || []).map((item) => {
          const isBlurred = Boolean(item.isNsfw && snapshot.nsfwMode === 'blur');
          const activeNote = String((snapshot.activeTopic && item.topicNotes && item.topicNotes[snapshot.activeTopic.id]) || item.summaryNote || '').trim();
          const spec = !isBlurred ? resolvePosterCoverRequest(item) : null;
          const cached = spec && typeof getCachedPosterCoverState === 'function' ? getCachedPosterCoverState(spec) : null;
          const failedOnCanvas = failedSet.has(item.workId) || Boolean(cached && (cached.status === 'failed' || cached.status === 'cors_blocked'));
          let imgSrc = spec && spec.url ? spec.url : '';
          if (imgSrc && isPosterProxyUrl(imgSrc) && (failedOnCanvas || item.isNsfw || item.noProxy)) {
            imgSrc = extractPosterOriginalUrlFromProxy(imgSrc) || imgSrc;
          }
          const fbHtml = '<div class="tp-poster-ss-fallback" data-tier="' + escapePosterHtml(row.tier) + '"' + (isBlurred || imgSrc ? ' hidden' : '') + '>'
            + '<span class="tp-poster-ss-fb-cat">' + escapePosterHtml(String(item.category || 'WORK').toUpperCase()) + '</span>'
            + '<span class="tp-poster-ss-fb-title">' + escapePosterHtml(item.cleanTitle || 'touched.page') + '</span><span class="tp-poster-ss-fb-mark">t.</span></div>';
          const artHtml = isBlurred
            ? '<div class="tp-poster-ss-nsfw-veil"><span class="tp-poster-ss-nsfw-pill">' + POSTER_SS_EYE_OFF_SVG + '<span>NSFW</span></span></div>'
            : imgSrc
              ? '<img class="tp-poster-ss-img" data-poster-ss-img src="' + escapePosterHtml(imgSrc) + '" alt="" referrerpolicy="no-referrer"' + (!isPosterProxyUrl(imgSrc) ? ' data-no-proxy="1"' : '') + ' data-tp-fallback="1" loading="eager" />' + fbHtml
              : fbHtml;
          const quoteHtml = activeNote && !isBlurred ? '<div class="tp-poster-ss-quote"><span class="tp-poster-ss-quote-text">' + escapePosterHtml(activeNote) + '</span></div>' : '';
          return '<article class="tp-poster-ss-card" data-work-id="' + escapePosterHtml(item.workId) + '"><div class="tp-poster-ss-poster">' + artHtml + quoteHtml + '</div><div class="tp-poster-ss-card-title">' + escapePosterHtml(item.cleanTitle) + '</div></article>';
        }).join('');
        return '<section class="tp-poster-ss-tier-section" data-tier="' + escapePosterHtml(row.tier) + '"><div class="tp-poster-ss-tier-head"><span class="tp-poster-ss-pill" data-tier="' + escapePosterHtml(row.tier) + '"><span class="tp-poster-ss-pill-dot" aria-hidden="true"></span><span>' + escapePosterHtml(row.label) + '</span></span><span class="tp-poster-ss-rule" aria-hidden="true"></span><span class="tp-poster-ss-count">' + escapePosterHtml((row.items || []).length) + '</span></div><div class="tp-poster-ss-grid">' + cardsHtml + '</div></section>';
      }).join('') : '<p class="tp-poster-ss-empty">' + escapePosterHtml(snapshot.emptyLabel || '') + '</p>';
      const subTokens = String(snapshot.subtitle || '').split(' · ').map((part) => part.trim()).filter(Boolean);
      const subtitleHtml = subTokens.map((part) => '<span class="tp-poster-ss-sub-token">' + escapePosterHtml(part) + '</span>').join('<span class="tp-poster-ss-sub-sep" aria-hidden="true">·</span>');
      frame.innerHTML = '<header class="tp-poster-ss-header"><h2 class="tp-poster-ss-title">' + escapePosterHtml(snapshot.title || '') + '</h2><div class="tp-poster-ss-subtitle">' + subtitleHtml + '</div></header>' + rowsHtml + '<footer class="tp-poster-ss-footer"><span class="tp-poster-ss-watermark">' + escapePosterHtml(snapshot.watermark || '') + '</span></footer>';
    };

    const dismissPosterGlobalToast = () => {
      const toastEl = typeof document !== 'undefined' ? document.getElementById('tp-global-toast') : null;
      if (!toastEl) return;
      toastEl.classList.remove('is-visible');
      if (typeof toastEl.hidePopover === 'function') {
        try { if (toastEl.matches(':popover-open')) toastEl.hidePopover(); }
        catch (error) { console.warn('[touched.page] Poster toast dismiss failed:', error); }
      }
      toastEl.hidden = true;
    };

    const syncPosterCorsNotice = (studio, blockedCount, snapshot, stillLoading) => {
      const count = Math.max(0, Number(blockedCount) || 0);
      const isStable = stillLoading !== true;
      const canvas = studio ? studio.querySelector('[data-poster-canvas]') : null;
      if (canvas) canvas.setAttribute('data-poster-cors-blocked', String(count));
      if (snapshot) { snapshot.corsBlockedCount = count; snapshot.isLoading = Boolean(stillLoading); }
      const notice = studio ? studio.querySelector('[data-poster-cors-notice]') : null;
      const inSs = studio && studio.getAttribute('data-poster-screenshot-mode') === 'true';
      const ssViable = Boolean(studio && studio.querySelector('[data-poster-screenshot-open]') && (snapshot ? Number(snapshot.totalVisible || 0) > 0 : true));
      const demote = isStable && count > 0 && ssViable;
      const dlBtn = studio ? studio.querySelector('[data-download-share-png]') : null;
      if (dlBtn) {
        dlBtn.classList.toggle('tp-btn-solid', !demote);
        dlBtn.classList.toggle('tp-btn-outline', demote);
        dlBtn.classList.toggle('is-demoted', demote);
        if (demote) { dlBtn.setAttribute('data-poster-png-demoted', 'true'); dlBtn.setAttribute('aria-disabled', 'true'); }
        else { dlBtn.removeAttribute('data-poster-png-demoted'); dlBtn.removeAttribute('aria-disabled'); }
      }
      if (notice) notice.hidden = !(isStable && count > 0 && !inSs);
    };

    const applyPosterScreenshotMode = (studio, enabled, snapshot) => {
      if (!studio) return;
      if (enabled) dismissPosterGlobalToast();
      const ssView = studio.querySelector('[data-poster-screenshot-view]');
      const canvasFrame = studio.querySelector('.tp-poster-canvas-frame');
      const controls = studio.querySelector('.tp-poster-controls');
      const dlBtn = studio.querySelector('[data-download-share-png]');
      const barCount = studio.querySelector('.tp-poster-bar-count');
      const closeBtn = studio.querySelector('[data-poster-screenshot-close]');
      if (enabled) studio.setAttribute('data-poster-screenshot-mode', 'true');
      else studio.removeAttribute('data-poster-screenshot-mode');
      if (typeof document !== 'undefined' && document.documentElement) document.documentElement.classList.toggle('tp-poster-screenshot-active', Boolean(enabled));
      if (canvasFrame) canvasFrame.hidden = enabled;
      if (controls) controls.hidden = enabled;
      if (dlBtn) dlBtn.hidden = enabled;
      if (barCount) barCount.hidden = enabled;
      if (closeBtn) closeBtn.hidden = !enabled;
      if (ssView) { ssView.hidden = !enabled; if (enabled && snapshot) renderPosterScreenshotView(ssView, snapshot); }
      syncPosterCorsNotice(studio, snapshot?.corsBlockedCount || 0, snapshot, Boolean(snapshot?.isLoading));
    };
`;
}
