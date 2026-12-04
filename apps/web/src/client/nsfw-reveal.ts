import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderNsfwClientScript(config: ClientScriptConfig): ClientScriptParts {
  const nsfwStrings = config.i18nStrings.nsfw ?? {
    veilRevealAria: 'Reveal NSFW cover',
    veilHideAria: 'Blur NSFW cover',
    prefSavedToast: 'Saved',
  };
  const prefSaveFailed = config.i18nStrings.infiniteFeed?.prefSaveFailed ?? 'Failed';
  const veilHideAriaJs = cfgJs(config, "TP_CFG.i18nStrings?.nsfw?.veilHideAria || 'Blur NSFW cover'", nsfwStrings.veilHideAria);
  const veilRevealAriaJs = cfgJs(config, "TP_CFG.i18nStrings?.nsfw?.veilRevealAria || 'Reveal NSFW cover'", nsfwStrings.veilRevealAria);
  const prefSavedToastJs = cfgJs(config, "TP_CFG.i18nStrings?.nsfw?.prefSavedToast || 'Saved'", nsfwStrings.prefSavedToast);
  const prefSaveFailedJs = cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.prefSaveFailed || 'Failed'", prefSaveFailed);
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
      const hideLbl = nsfwCover.getAttribute('data-nsfw-hide-label') || ${veilHideAriaJs};
      const revealLbl = nsfwCover.getAttribute('data-nsfw-reveal-label') || ${veilRevealAriaJs};
      const isLightbox = nsfwCover.getAttribute('data-cover-lightbox') === '1';
      const lbl = nextRevealed
        ? (isLightbox ? (nsfwCover.getAttribute('data-cover-lightbox-label') || hideLbl) : hideLbl)
        : revealLbl;
      nsfwCover.setAttribute('title', lbl);
      if (nsfwCover.hasAttribute('aria-label')) {
        nsfwCover.setAttribute('aria-label', lbl);
      }
      const reblurChip = nsfwCover.querySelector('[data-nsfw-reblur-chip]');
      if (reblurChip && isLightbox) {
        reblurChip.setAttribute('title', hideLbl);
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
        const clickedReblurChip = Boolean(e.target.closest('[data-nsfw-reblur-chip]'));
        const isBlurred = nsfwCover.classList.contains('is-nsfw-blurred');
        const isLightboxTrigger = nsfwCover.getAttribute('data-cover-lightbox') === '1';
        if (isBlurred || clickedReblurChip || !isLightboxTrigger) {
          e.preventDefault();
          e.stopPropagation();
          toggleNsfwCoverReveal(nsfwCover);
          if (e.detail > 0 && document.activeElement === nsfwCover && typeof nsfwCover.blur === 'function') {
            nsfwCover.blur();
          }
          return;
        }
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
        runOptimisticAction({
          label: 'NSFW preference',
          url: '/api/me/preferences',
          method: 'PATCH',
          body: { nsfwMode: nextMode },
          lockElements: allBtns,
          lockMode: 'disabled',
          optimistic: () => applyNsfwModeUi(nextMode),
          rollback: () => applyNsfwModeUi(prevMode),
          validate: (data) => Boolean(data && data.ok),
          commit: (data) => {
            const persisted = data.nsfwMode === 'hide' || data.nsfwMode === 'blur' || data.nsfwMode === 'show' ? data.nsfwMode : nextMode;
            applyNsfwModeUi(persisted);
          },
          successToast: ${prefSavedToastJs},
          errorToast: ${prefSaveFailedJs},
        });
        return;
      }
      const defaultVisBtn = e.target.closest('[data-settings-default-work-vis]');
      if (defaultVisBtn) {
        e.preventDefault();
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
        runOptimisticAction({
          label: 'Default work visibility',
          url: '/api/me/preferences',
          method: 'PATCH',
          body: { defaultWorkVisibility: nextVis },
          lockElements: allBtns,
          lockMode: 'disabled',
          optimistic: () => applyDefaultVisUi(nextVis),
          rollback: () => applyDefaultVisUi(prevVis),
          validate: (data) => Boolean(data && data.ok),
          commit: (data) => applyDefaultVisUi(data.defaultWorkVisibility === 'private' ? 'private' : 'public'),
          successToast: (data) => {
            const persisted = data.defaultWorkVisibility === 'private' ? 'private' : 'public';
            return (group && group.getAttribute(persisted === 'private' ? 'data-saved-private' : 'data-saved-public')) || ${prefSavedToastJs};
          },
          errorToast: ${prefSaveFailedJs},
        });
        return;
      }
`,
    },
    after: `    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
      const nsfwCover = e.target && e.target.closest ? e.target.closest('[data-nsfw-cover="1"][tabindex]') : null;
      if (!nsfwCover || nsfwCover !== e.target) return;
      if (!nsfwCover.classList.contains('is-nsfw-blurred') && nsfwCover.getAttribute('data-cover-lightbox') === '1') return;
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
