import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';
import { renderPosterLocalBridgeScript } from './poster-local-bridge.js';
import { renderPosterCanvasRendererScript } from './poster-canvas.js';

export function renderTiermakerShare(config: ClientScriptConfig): ClientScriptParts {
  const posterExportedExpr = cfgJs(config, 'TP_CFG.i18nStrings?.posterExported || ""', config.i18nStrings.posterExported);
  return {
    setup: '',
    clicks: {
      share: '',
    },
    submit: '',
    after: `${renderPosterLocalBridgeScript(config)}${renderPosterCanvasRendererScript()}
    let posterRenderSeq = 0;
    let posterPendingPromise = Promise.resolve();
    let posterThemeObserver = null;
    let posterManualTheme = '';
    let posterLastSnapshot = null;
    let posterLastCols = 0;
    let posterRafId = 0;
    let posterRafIsTimeout = false;
    let posterFlushDraw = null;

    const cancelScheduledPosterRaf = () => {
      if (!posterRafId) return;
      if (posterRafIsTimeout) clearTimeout(posterRafId);
      else if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(posterRafId);
      posterRafId = 0; posterRafIsTimeout = false;
    };

    const readPosterStudioPayload = (studio) => {
      const scriptEl = studio ? (studio.querySelector('#tp-poster-data') || document.getElementById('tp-poster-data')) : null;
      if (!scriptEl || !scriptEl.textContent) return null;
      try { return JSON.parse(scriptEl.textContent); }
      catch (error) { console.warn('[touched.page] Poster payload parse failed:', error); return null; }
    };

    const getEffectivePosterTheme = () => {
      if (posterManualTheme === 'light' || posterManualTheme === 'dark') return posterManualTheme;
      return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    };

    const syncPosterThemeControls = (studio, themeName) => {
      const stage = studio.querySelector('[data-poster-stage]');
      if (stage) stage.setAttribute('data-poster-theme', themeName);
      const toggleBtn = studio.querySelector('[data-poster-theme-toggle]');
      if (toggleBtn) {
        const nextLabel = themeName === 'light'
          ? (toggleBtn.getAttribute('data-label-dark') || 'Dark')
          : (toggleBtn.getAttribute('data-label-light') || 'Light');
        toggleBtn.setAttribute('data-active-theme', themeName);
        toggleBtn.setAttribute('title', nextLabel);
        toggleBtn.setAttribute('aria-label', nextLabel);
        const srLabel = toggleBtn.querySelector('[data-poster-theme-label]');
        if (srLabel) srLabel.textContent = nextLabel;
      }
    };

    const computePosterViewState = (studio, payload) => {
      const nsfwMode = studio.getAttribute('data-poster-nsfw-active') || payload.initialNsfwMode || 'blur';
      const excludeNsfw = nsfwMode === 'exclude' || nsfwMode === 'hide';
      const scopeVal = studio.querySelector('[data-poster-scope]')?.value || '';
      const catVal = studio.querySelector('[data-poster-cat]')?.value || 'all';
      const includePrivate = Boolean(studio.querySelector('[data-poster-include-private]')?.checked);
      const titleInput = studio.querySelector('[data-poster-title-input]');
      const topics = Array.isArray(payload.topics) ? payload.topics : [];
      const works = Array.isArray(payload.works) ? payload.works : [];
      const globalLabels = payload.globalLabels || {};
      const activeTopic = scopeVal ? (topics.find((t) => t.id === scopeVal) || null) : null;

      if (titleInput && titleInput.getAttribute('data-title-dirty') !== 'true') {
        const suffix = activeTopic ? activeTopic.title : (payload.defaultSuffix || '');
        titleInput.value = payload.ownerName ? (payload.ownerName + ' · ' + suffix) : suffix;
      }
      const title = (titleInput && titleInput.value ? titleInput.value.trim() : '') || payload.defaultTitle || payload.watermark;

      let totalVisible = 0;
      const visibleRows = [];
      [5, 4, 3, 2, 1].forEach((tier) => {
        const key = String(tier);
        const label = (activeTopic && activeTopic.tierLabels && activeTopic.tierLabels[key]) || globalLabels[key] || key;
        const btn = studio.querySelector('[data-poster-tier-toggle="' + tier + '"]');
        const enabled = btn ? btn.classList.contains('is-active') : true;
        const btnLabel = studio.querySelector('[data-poster-tier-btn-label="' + tier + '"]');
        if (btnLabel) btnLabel.textContent = label;
        const matched = works.filter((w) => {
          if (!includePrivate && w.isPrivate) return false;
          if (excludeNsfw && w.isNsfw) return false;
          if (catVal !== 'all' && w.category !== catVal) return false;
          const wTier = activeTopic ? ((w.topics && w.topics[activeTopic.id]) || 0) : w.globalTier;
          return wTier === tier;
        });
        const btnCount = studio.querySelector('[data-poster-tier-btn-count="' + tier + '"]');
        if (btnCount) btnCount.textContent = String(matched.length);
        if (enabled && matched.length > 0) {
          visibleRows.push({ tier, label, items: matched });
          totalVisible += matched.length;
        }
      });

      const tplPlural = payload.rankedCountTplPlural || '{count}';
      const tplSingular = payload.rankedCountTplSingular || tplPlural;
      const countText = (totalVisible === 1 ? tplSingular : tplPlural).replace(/\\{count\\}/g, String(totalVisible));

      const totalLabelEl = studio.querySelector('[data-share-total-label]');
      if (totalLabelEl) {
        const tpl = totalVisible === 1 ? tplSingular : tplPlural;
        const parts = tpl.split('{count}');
        const countEl = totalLabelEl.querySelector('[data-share-total-count]') || document.createElement('span');
        countEl.setAttribute('data-share-total-count', '');
        countEl.textContent = String(totalVisible);
        totalLabelEl.replaceChildren(
          document.createTextNode(parts[0] || ''),
          countEl,
          document.createTextNode(parts.slice(1).join('{count}')),
        );
      }

      const watermark = payload.watermark || (payload.handle ? 'touched.page/@' + payload.handle : 'touched.page');
      return {
        title, subtitle: watermark + ' · ' + countText, watermark,
        emptyLabel: payload.emptyLabel || '', handle: payload.handle || '',
        corsExportBlockedToast: payload.corsExportBlockedToast || '',
        activeTopic, nsfwMode, visibleRows, totalVisible,
      };
    };

    const emitPosterToast = (msg, tone) => {
      if (!msg) return;
      const fn = typeof showToast === 'function' ? showToast : (typeof window !== 'undefined' && typeof window.tpShowToast === 'function' ? window.tpShowToast : null);
      if (fn) fn(tone ? { message: msg, tone } : msg);
    };

    const setPosterScreenshotMode = (enabled) => {
      const studio = document.querySelector('[data-poster-studio]');
      if (!studio) return;
      if (enabled) {
        const freshCols = resolvePosterCols();
        const freshTheme = getEffectivePosterTheme();
        if (!posterLastSnapshot) {
          const payload = readPosterStudioPayload(studio);
          if (payload) posterLastSnapshot = { ...computePosterViewState(studio, payload), cols: freshCols, themeName: freshTheme, corsBlockedCount: 0 };
        } else {
          posterLastSnapshot.cols = freshCols;
          posterLastSnapshot.themeName = freshTheme;
        }
        posterLastCols = freshCols;
        syncPosterThemeControls(studio, freshTheme);
      }
      applyPosterScreenshotMode(studio, Boolean(enabled), posterLastSnapshot);
    };

    const syncPosterStudio = () => {
      const studio = document.querySelector('[data-poster-studio]');
      if (!studio) return Promise.resolve();
      const payload = readPosterStudioPayload(studio);
      if (!payload) return Promise.resolve();

      const themeName = getEffectivePosterTheme();
      syncPosterThemeControls(studio, themeName);
      const state = computePosterViewState(studio, payload);
      const allItems = state.visibleRows.flatMap((r) => r.items);
      const nsfwItems = allItems.filter((w) => w.isNsfw);
      const blurredNsfwCount = state.nsfwMode === 'blur' ? nsfwItems.length : 0;

      const canvas = studio.querySelector('[data-poster-canvas]');
      const stage = studio.querySelector('[data-poster-stage]');
      const loadingEl = studio.querySelector('[data-poster-loading]');
      const cols = resolvePosterCols();
      posterLastCols = cols;

      if (canvas) {
        canvas.setAttribute('aria-label', state.title);
        canvas.setAttribute('data-poster-rendered-count', String(state.totalVisible));
        canvas.setAttribute('data-poster-rendered-cols', String(cols));
        canvas.setAttribute('data-poster-rendered-nsfw-count', String(nsfwItems.length));
        canvas.setAttribute('data-poster-rendered-nsfw-blurred', String(blurredNsfwCount));
        canvas.setAttribute('data-poster-rendered-theme', themeName);
        canvas.setAttribute('data-poster-rendered-title', state.title);
        canvas.setAttribute('data-poster-rendered-work-ids', allItems.map((w) => w.workId).join(','));
      }

      posterLastSnapshot = { ...state, cols, themeName, nsfwCount: nsfwItems.length, blurredNsfwCount, workIds: allItems.map((w) => w.workId) };
      if (!canvas) {
        if (studio.getAttribute('data-poster-screenshot-mode') === 'true') renderPosterScreenshotView(studio.querySelector('[data-poster-screenshot-view]'), posterLastSnapshot);
        return Promise.resolve();
      }
      cancelScheduledPosterRaf();
      posterFlushDraw = null;
      const seq = ++posterRenderSeq;
      const coverMap = new Map();
      const pendingLoads = [];
      let remainingCount = 0;
      let rafScheduled = false;

      const collectBlockedCoverIds = () => {
        const ids = [];
        state.visibleRows.forEach((row) => {
          row.items.forEach((item) => {
            if (item.isNsfw && state.nsfwMode === 'blur') return;
            const spec = resolvePosterCoverRequest(item);
            if (!spec) return;
            const cs = coverMap.get(item.workId) || getCachedPosterCoverState(spec);
            if (cs.status === 'failed' || cs.status === 'cors_blocked') ids.push(item.workId);
          });
        });
        return ids;
      };

      const drawCurrentFrame = (stillLoading) => {
        if (seq !== posterRenderSeq) return;
        const freshTheme = getEffectivePosterTheme();
        const freshPalette = readPosterThemePalette(stage, freshTheme);
        drawPosterToCanvas(canvas, { ...state, cols, palette: freshPalette, coverMap, loading: Boolean(stillLoading) });
        const blockedIds = collectBlockedCoverIds();
        if (posterLastSnapshot) { posterLastSnapshot.failedWorkIds = blockedIds; posterLastSnapshot.isLoading = Boolean(stillLoading); }
        syncPosterCorsNotice(studio, blockedIds.length, posterLastSnapshot, Boolean(stillLoading));
        if (studio.getAttribute('data-poster-screenshot-mode') === 'true') {
          if (posterLastSnapshot) { posterLastSnapshot.themeName = freshTheme; posterLastSnapshot.cols = cols; }
          renderPosterScreenshotView(studio.querySelector('[data-poster-screenshot-view]'), posterLastSnapshot);
        }
      };

      const scheduleProgressiveRedraw = () => {
        if (seq !== posterRenderSeq || rafScheduled) return;
        rafScheduled = true;
        const run = () => { posterRafId = 0; posterRafIsTimeout = false; rafScheduled = false; drawCurrentFrame(remainingCount > 0); };
        if (typeof requestAnimationFrame === 'function') { posterRafIsTimeout = false; posterRafId = requestAnimationFrame(run); }
        else { posterRafIsTimeout = true; posterRafId = setTimeout(run, 0); }
      };

      allItems.forEach((item) => {
        const spec = resolvePosterCoverRequest(item);
        let cached = getCachedPosterCoverState(spec);
        if (spec && (cached.status === 'uncached' || cached.status === 'loading')) {
          const loadP = loadPosterCoverCached(spec);
          cached = getCachedPosterCoverState(spec);
          if (cached.status === 'loaded' || cached.status === 'failed' || cached.status === 'cors_blocked') {
            coverMap.set(item.workId, cached);
          } else {
            remainingCount += 1;
            coverMap.set(item.workId, { status: 'loading', img: null });
            pendingLoads.push(loadP.then((img) => {
              const latest = getCachedPosterCoverState(spec);
              coverMap.set(item.workId, { status: img ? 'loaded' : (latest.status === 'cors_blocked' ? 'cors_blocked' : 'failed'), img });
              remainingCount = Math.max(0, remainingCount - 1);
              scheduleProgressiveRedraw();
            }));
          }
        } else {
          coverMap.set(item.workId, cached);
        }
      });

      // Never stall the preview behind a blocking loading overlay: draw immediately
      // with all instant/cached covers and progressively paint remaining slots on arrival.
      if (loadingEl) loadingEl.hidden = true;
      drawCurrentFrame(remainingCount > 0);

      if (!pendingLoads.length) {
        posterPendingPromise = Promise.resolve();
        return posterPendingPromise;
      }

      const flushFinalDraw = () => {
        if (seq !== posterRenderSeq) return;
        cancelScheduledPosterRaf();
        rafScheduled = false;
        drawCurrentFrame(false);
      };
      posterFlushDraw = flushFinalDraw;

      const promise = Promise.all(pendingLoads).then(() => {
        if (seq !== posterRenderSeq) return;
        flushFinalDraw();
        if (posterFlushDraw === flushFinalDraw) posterFlushDraw = null;
      });
      posterPendingPromise = promise;
      return promise;
    };

    const exportLivePosterPng = async (dlBtn) => {
      const studio = document.querySelector('[data-poster-studio]');
      const canvas = studio ? studio.querySelector('[data-poster-canvas]') : null;
      if (!studio || !canvas || dlBtn.disabled) return;
      dlBtn.disabled = true;
      try {
        let waitSeq = posterRenderSeq;
        while (true) {
          const pending = posterPendingPromise;
          await pending;
          if (!studio.isConnected || !document.body || !document.body.contains(studio)) return;
          if (posterRenderSeq === waitSeq && posterPendingPromise === pending) break;
          waitSeq = posterRenderSeq;
        }
        if (studio.getAttribute('data-poster-screenshot-mode') === 'true') return;
        if (typeof posterFlushDraw === 'function') posterFlushDraw();
        if (posterRenderSeq !== waitSeq) return;
        const snap = posterLastSnapshot || {};
        if ((snap.corsBlockedCount || 0) > 0) {
          const notice = studio.querySelector('[data-poster-cors-notice]');
          const noticeVisible = Boolean(notice && !notice.hidden);
          if (!noticeVisible) {
            const blockedMsg = snap.corsExportBlockedToast || readPosterStudioPayload(studio)?.corsExportBlockedToast || '';
            emitPosterToast(blockedMsg, 'error');
            if (notice) notice.hidden = false;
          }
          if (notice && typeof notice.scrollIntoView === 'function') notice.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          return;
        }
        const handle = String(snap.handle || studio.getAttribute('data-poster-handle') || 'tier-wall').replace(/^@+/, '');
        const themeTag = getEffectivePosterTheme();
        const filename = 'touched-page-' + (handle || 'tier-wall') + '-' + themeTag + '.png';
        const rawExportedMsg = ${posterExportedExpr};
        const cleanExportedMsg = String(rawExportedMsg || '').replace(/^\\s*✓\\s*/, '').trim();
        if (hasTauriSavePosterSupport() && typeof canvas.toDataURL === 'function') {
          const saveRes = await savePosterPngViaTauri(canvas.toDataURL('image/png'), filename);
          if (saveRes && saveRes.handled) {
            if (saveRes.saved) emitPosterToast(cleanExportedMsg);
            return;
          }
        }
        const triggerDownload = (href, revokeAfter) => {
          const link = document.createElement('a');
          link.download = filename;
          link.href = href;
          document.body.appendChild(link);
          link.click();
          link.remove();
          if (revokeAfter && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
            setTimeout(() => URL.revokeObjectURL(href), 1500);
          }
        };
        if (typeof canvas.toBlob === 'function') {
          const blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
          if (blob && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
            triggerDownload(URL.createObjectURL(blob), true);
          } else {
            triggerDownload(canvas.toDataURL('image/png'), false);
          }
        } else {
          triggerDownload(canvas.toDataURL('image/png'), false);
        }
        emitPosterToast(cleanExportedMsg);
      } catch (error) {
        console.warn('[touched.page] Poster export failed:', error);
      } finally {
        dlBtn.disabled = false;
      }
    };

    const initPosterStudioMount = (signal) => {
      if (posterThemeObserver) {
        try { posterThemeObserver.disconnect(); } catch (error) { console.warn('[touched.page] Poster theme observer disconnect:', error); }
        posterThemeObserver = null;
      }
      posterManualTheme = '';
      const studio = document.querySelector('[data-poster-studio]');
      if (!studio) return;
      if (typeof MutationObserver === 'function') {
        posterThemeObserver = new MutationObserver(() => { posterManualTheme = ''; void syncPosterStudio(); });
        posterThemeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      }
      const onThemeEvent = () => { posterManualTheme = ''; void syncPosterStudio(); };
      const onResize = () => {
        const activeStudio = document.querySelector('[data-poster-studio]');
        if (!activeStudio) return;
        const nextCols = resolvePosterCols();
        if (nextCols === posterLastCols) return;
        if (posterLastSnapshot) posterLastSnapshot.cols = nextCols;
        void syncPosterStudio();
      };
      const onKeyDown = (ev) => {
        if (ev.key === 'Escape' && studio.getAttribute('data-poster-screenshot-mode') === 'true') setPosterScreenshotMode(false);
      };
      document.addEventListener('keydown', onKeyDown, signal ? { signal } : undefined);
      bindPosterScreenshotFallback(studio.querySelector('[data-poster-screenshot-view]'));
      posterExtReadyNotified = posterExtState === 'ready';
      posterOnExtReady = () => {
        clearStalePosterCorsCache();
        if (document.querySelector('[data-poster-studio]')) void syncPosterStudio();
      };
      const initPayload = readPosterStudioPayload(studio);
      if (initPayload && Array.isArray(initPayload.works) && initPayload.works.some((w) => w && (w.isNsfw || w.noProxy))) {
        const initMode = studio.getAttribute('data-poster-nsfw-active') || initPayload.initialNsfwMode || 'blur';
        void probePosterExtensionBridge(initMode === 'show' ? 40 : 12);
      }
      if (typeof window !== 'undefined') {
        window.addEventListener('tp:theme-change', onThemeEvent, signal ? { signal } : undefined);
        window.addEventListener('resize', onResize, signal ? { signal } : undefined);
        window.__tpPosterStudio = {
          renderNow: () => syncPosterStudio(),
          getState: () => posterLastSnapshot,
          getCacheSize: () => posterCoverCache.size,
          getLastDrawnNoteLines: () => (document.querySelector('[data-poster-canvas]')?.__tpLastDrawnNoteLines) || {},
          enterScreenshotView: () => setPosterScreenshotMode(true),
          exitScreenshotView: () => setPosterScreenshotMode(false),
        };
      }
      if (signal && typeof signal.addEventListener === 'function') {
        signal.addEventListener('abort', () => {
          cancelScheduledPosterRaf();
          if (document.documentElement) document.documentElement.classList.remove('tp-poster-screenshot-active');
          if (posterThemeObserver) {
            try { posterThemeObserver.disconnect(); } catch (error) { console.warn('[touched.page] Poster theme observer abort:', error); }
            posterThemeObserver = null;
          }
        }, { once: true });
      }
      void syncPosterStudio();
      if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
        document.fonts.ready.then(() => { if (document.querySelector('[data-poster-studio]')) void syncPosterStudio(); })
          .catch((error) => { console.warn('[touched.page] Poster font ready redraw skipped:', error); });
      }
    };

    if (typeof tpDeferInitToMount === 'undefined') initPosterStudioMount();

    document.addEventListener('change', (e) => {
      if (e.target && e.target.matches && e.target.matches('[data-poster-scope], [data-poster-cat], [data-poster-include-private]')) void syncPosterStudio();
    });
    document.addEventListener('input', (e) => {
      if (e.target && e.target.matches && e.target.matches('[data-poster-title-input]')) {
        e.target.setAttribute('data-title-dirty', 'true');
        void syncPosterStudio();
      }
    });
    document.addEventListener('click', (e) => {
      const target = e.target;
      if (!target || !target.closest) return;
      if (target.closest('[data-poster-theme-toggle]')) {
        posterManualTheme = getEffectivePosterTheme() === 'light' ? 'dark' : 'light';
        void syncPosterStudio();
        return;
      }
      const nsfwModeBtn = target.closest('[data-poster-nsfw-mode]');
      if (nsfwModeBtn) {
        const studio = nsfwModeBtn.closest('[data-poster-studio]');
        const mode = nsfwModeBtn.getAttribute('data-poster-nsfw-mode');
        if (!studio || !['blur', 'exclude', 'hide', 'show'].includes(mode)) return;
        studio.setAttribute('data-poster-nsfw-active', mode);
        studio.querySelectorAll('[data-poster-nsfw-mode]').forEach((btn) => {
          const active = btn.getAttribute('data-poster-nsfw-mode') === mode;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        if (mode === 'show') {
          if (preparePosterShowExtensionHandshake()) {
            clearStalePosterCorsCache();
            void probePosterExtensionBridge(32);
          } else if (isPosterExtBridgeReady()) {
            clearStalePosterCorsCache();
          }
        }
        void syncPosterStudio();
        return;
      }
      const tierToggle = target.closest('[data-poster-tier-toggle]');
      if (tierToggle) {
        const next = !tierToggle.classList.contains('is-active');
        tierToggle.classList.toggle('is-active', next);
        tierToggle.setAttribute('aria-pressed', next ? 'true' : 'false');
        void syncPosterStudio();
        return;
      }
      const tierPreset = target.closest('[data-poster-tier-preset]');
      if (tierPreset) {
        const mode = tierPreset.getAttribute('data-poster-tier-preset');
        document.querySelectorAll('[data-poster-tier-toggle]').forEach((btn) => {
          const tNum = Number(btn.getAttribute('data-poster-tier-toggle'));
          const on = mode === 'top2' ? (tNum === 5 || tNum === 4) : true;
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        void syncPosterStudio();
        return;
      }
      if (target.closest('[data-poster-screenshot-open]')) { e.preventDefault(); setPosterScreenshotMode(true); return; }
      if (target.closest('[data-poster-screenshot-close]')) { e.preventDefault(); setPosterScreenshotMode(false); return; }
      const dlBtn = target.closest('[data-download-share-png]');
      if (dlBtn) void exportLivePosterPng(dlBtn);
    });
`,
  };
}
