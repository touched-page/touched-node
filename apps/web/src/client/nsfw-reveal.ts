import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderNsfwClientScript(config: ClientScriptConfig): ClientScriptParts {
  const nsfwStrings = config.i18nStrings.nsfw ?? {
    veilRevealAria: 'Reveal NSFW cover',
    veilHideAria: 'Blur NSFW cover',
    prefSavedToast: 'Saved',
  };
  const prefSaveFailed = config.i18nStrings.infiniteFeed?.prefSaveFailed ?? 'Failed';
  const loginReturnToBase = (config.loginPath || '/login') + '?returnTo=';
  const veilHideAriaJs = cfgJs(config, "TP_CFG.i18nStrings?.nsfw?.veilHideAria || 'Blur NSFW cover'", nsfwStrings.veilHideAria);
  const veilRevealAriaJs = cfgJs(config, "TP_CFG.i18nStrings?.nsfw?.veilRevealAria || 'Reveal NSFW cover'", nsfwStrings.veilRevealAria);
  const prefSavedToastJs = cfgJs(config, "TP_CFG.i18nStrings?.nsfw?.prefSavedToast || 'Saved'", nsfwStrings.prefSavedToast);
  const prefSaveFailedJs = cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.prefSaveFailed || 'Failed'", prefSaveFailed);
  const loginReturnToBaseJs = cfgJs(config, "(TP_CFG.loginPath || '/login') + '?returnTo='", loginReturnToBase);
  return {
    setup: `    const getViewerNsfwMode = () => {
      const m = document.documentElement.getAttribute('data-nsfw-mode') || 'blur';
      return (m === 'hide' || m === 'blur' || m === 'show') ? m : 'blur';
    };
    const shouldBlurNsfwClient = () => getViewerNsfwMode() !== 'show';
    const toggleNsfwCoverReveal = (nsfwCover) => {
      if (!nsfwCover) return;
      const isBlurred = nsfwCover.classList.contains('is-nsfw-blurred');
      const nextRevealed = isBlurred;
      nsfwCover.classList.toggle('is-nsfw-blurred', !nextRevealed);
      nsfwCover.classList.toggle('is-nsfw-revealed', nextRevealed);
      nsfwCover.setAttribute('data-nsfw-revealed', nextRevealed ? 'true' : 'false');
      if (nsfwCover.hasAttribute('aria-pressed')) {
        nsfwCover.setAttribute('aria-pressed', nextRevealed ? 'true' : 'false');
      }
      const lbl = nextRevealed
        ? (nsfwCover.getAttribute('data-nsfw-hide-label') || ${veilHideAriaJs})
        : (nsfwCover.getAttribute('data-nsfw-reveal-label') || ${veilRevealAriaJs});
      nsfwCover.setAttribute('title', lbl);
      if (nsfwCover.hasAttribute('aria-label')) {
        nsfwCover.setAttribute('aria-label', lbl);
      }
      if (nsfwCover.hasAttribute('data-work-cover')) {
        const ambientShell = nsfwCover.closest('.emby-ambient-shell');
        if (ambientShell) {
          const ambientBg = ambientShell.querySelector('.emby-ambient-bg:not(.is-nsfw-neutral)');
          if (ambientBg) ambientBg.classList.toggle('is-nsfw-backdrop-blurred', !nextRevealed);
        }
      }
      if (nsfwCover.id === 'pn-stage-boxart-wrap') {
        const stageHero = nsfwCover.closest('#pn-stage-hero');
        if (stageHero) {
          const heroBg = stageHero.querySelector('.pn-hero-bg');
          if (heroBg) heroBg.classList.toggle('is-nsfw-backdrop-blurred', !nextRevealed);
        }
      }
    };
`,
    clicks: {
      nsfw: `      const nsfwCover = e.target.closest('[data-nsfw-cover="1"]');
      if (nsfwCover) {
        e.preventDefault();
        e.stopPropagation();
        toggleNsfwCoverReveal(nsfwCover);
        if (e.detail > 0 && document.activeElement === nsfwCover && typeof nsfwCover.blur === 'function') {
          nsfwCover.blur();
        }
        return;
      }
      const nsfwModeBtn = e.target.closest('[data-settings-nsfw-mode]');
      if (nsfwModeBtn) {
        e.preventDefault();
        if (nsfwModeBtn.disabled) return;
        const nextMode = nsfwModeBtn.getAttribute('data-settings-nsfw-mode');
        if (nextMode !== 'hide' && nextMode !== 'blur' && nextMode !== 'show') return;
        const group = nsfwModeBtn.closest('[data-settings-nsfw-group]');
        const prevMode = (group && group.getAttribute('data-current-mode')) || getViewerNsfwMode();
        if (prevMode === nextMode) return;
        const applyNsfwModeUi = (mode) => {
          document.documentElement.setAttribute('data-nsfw-mode', mode);
          if (group) group.setAttribute('data-current-mode', mode);
          document.querySelectorAll('[data-settings-nsfw-mode]').forEach((btn) => {
            const active = btn.getAttribute('data-settings-nsfw-mode') === mode;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-checked', String(active));
          });
        };
        const allBtns = Array.from(document.querySelectorAll('[data-settings-nsfw-mode]'));
        allBtns.forEach((b) => { b.disabled = true; });
        applyNsfwModeUi(nextMode);
        fetch('/api/me/preferences', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify({ nsfwMode: nextMode }),
        })
          .then(async (res) => {
            if (res.status === 401) {
              applyNsfwModeUi(prevMode);
              location.href = ${loginReturnToBaseJs} + encodeURIComponent(location.pathname + location.search);
              return;
            }
            const data = await res.json().catch((error) => {
              console.warn('[touched.page] NSFW preference JSON parse fallback:', error);
              return null;
            });
            if (!res.ok || !data || !data.ok) throw new Error('HTTP ' + res.status);
            const persisted = data.nsfwMode === 'hide' || data.nsfwMode === 'blur' || data.nsfwMode === 'show'
              ? data.nsfwMode
              : nextMode;
            applyNsfwModeUi(persisted);
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            if (typeof showToast === 'function') {
              showToast({ message: ${prefSavedToastJs} });
            }
          })
          .catch((error) => {
            applyNsfwModeUi(prevMode);
            console.warn('[touched.page] NSFW preference save failed:', error);
            if (typeof showToast === 'function') {
              showToast({ message: ${prefSaveFailedJs}, tone: 'error' });
            }
          })
          .finally(() => {
            allBtns.forEach((b) => { b.disabled = false; });
          });
        return;
      }
      const defaultVisBtn = e.target.closest('[data-settings-default-work-vis]');
      if (defaultVisBtn) {
        e.preventDefault();
        if (defaultVisBtn.disabled) return;
        const nextVis = defaultVisBtn.getAttribute('data-settings-default-work-vis');
        if (nextVis !== 'public' && nextVis !== 'private') return;
        const group = defaultVisBtn.closest('[data-settings-default-work-vis-group]');
        const prevVis = (group && group.getAttribute('data-current-visibility')) || 'public';
        if (prevVis === nextVis) return;
        const applyDefaultVisUi = (vis) => {
          if (group) group.setAttribute('data-current-visibility', vis);
          document.querySelectorAll('[data-settings-default-work-vis]').forEach((btn) => {
            const active = btn.getAttribute('data-settings-default-work-vis') === vis;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-checked', String(active));
          });
        };
        const allBtns = Array.from(document.querySelectorAll('[data-settings-default-work-vis]'));
        allBtns.forEach((b) => { b.disabled = true; });
        applyDefaultVisUi(nextVis);
        fetch('/api/me/preferences', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify({ defaultWorkVisibility: nextVis }),
        })
          .then(async (res) => {
            if (res.status === 401) {
              applyDefaultVisUi(prevVis);
              location.href = ${loginReturnToBaseJs} + encodeURIComponent(location.pathname + location.search);
              return;
            }
            const data = await res.json().catch((error) => {
              console.warn('[touched.page] Default work visibility JSON parse fallback:', error);
              return null;
            });
            if (!res.ok || !data || !data.ok) throw new Error('HTTP ' + res.status);
            const persisted = data.defaultWorkVisibility === 'private' ? 'private' : 'public';
            applyDefaultVisUi(persisted);
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            const savedMsg = (group && group.getAttribute(persisted === 'private' ? 'data-saved-private' : 'data-saved-public')) || ${prefSavedToastJs};
            if (typeof showToast === 'function') {
              showToast({ message: savedMsg });
            }
          })
          .catch((error) => {
            applyDefaultVisUi(prevVis);
            console.warn('[touched.page] Default work visibility save failed:', error);
            if (typeof showToast === 'function') {
              showToast({ message: ${prefSaveFailedJs}, tone: 'error' });
            }
          })
          .finally(() => {
            allBtns.forEach((b) => { b.disabled = false; });
          });
        return;
      }
`,
    },
    after: `    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
      const nsfwCover = e.target && e.target.closest ? e.target.closest('[data-nsfw-cover="1"][tabindex]') : null;
      if (!nsfwCover || nsfwCover !== e.target) return;
      e.preventDefault();
      e.stopPropagation();
      toggleNsfwCoverReveal(nsfwCover);
    });
    document.addEventListener('click', (e) => {
      const picked = e.target.closest && e.target.closest('[data-pick-work-id][data-work-nsfw="true"]');
      if (!picked) return;
      const hintEl = document.querySelector('[data-writer-nsfw-suggest]');
      if (hintEl) hintEl.hidden = false;
    });
`,
  };
}
