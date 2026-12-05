import { SPOILERS_STICKERS_CSS } from './spoilers-stickers.js';

export const OVERLAYS_CSS = `
  /* Opt-in mobile sheet. Keep geometry together, after the dialog skins. */
  @media (max-width: 768px) {
    dialog.pn-mob-dialog {
      position: fixed;
      inset: auto 0 0 0;
      box-sizing: border-box;
      width: 100%;
      max-width: 100vw;
      margin: 0;
      border-radius: 20px 20px 0 0;
      border-left: 0;
      border-right: 0;
      border-bottom: 0;
      padding-bottom: calc(1.25rem + env(safe-area-inset-bottom, 0px));
    }
  }
  @media (max-width: 768px) and (prefers-reduced-motion: no-preference) {
    dialog.pn-mob-dialog { animation: mobSheetUp 0.26s cubic-bezier(0.22, 1, 0.36, 1); }
  }

  /* Unified Restrained Global Toast (Light & Dark, Safe Above Mobile Dock) */
  .tp-global-toast {
    position: fixed;
    margin: 0;
    inset: auto auto 24px 50%;
    transform: translateX(-50%) translateY(8px);
    z-index: 460;
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    max-width: min(460px, calc(100vw - 24px));
    padding: 0.56rem 0.92rem;
    border-radius: 999px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-surface-popover);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 16px 38px -10px rgba(0, 0, 0, 0.66);
    color: var(--tp-ink);
    font-family: var(--tp-font-sans);
    font-size: 0.82rem;
    font-weight: 600;
    line-height: 1.35;
    opacity: 0;
    pointer-events: auto;
    transition: opacity 0.18s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .tp-global-toast::backdrop { display: none; }
  .tp-global-toast[hidden] { display: none !important; }
  .tp-global-toast.is-visible {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
  html[data-theme="light"] .tp-global-toast {
    background: rgba(255, 255, 255, 0.96);
    border-color: var(--tp-border-strong);
    box-shadow: 0 14px 32px -10px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(15, 23, 42, 0.05);
  }
  .tp-global-toast-dot {
    width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0;
    background: var(--tp-emerald);
  }
  .tp-global-toast.is-error {
    border-color: rgba(244, 63, 94, 0.42);
  }
  .tp-global-toast.is-error .tp-global-toast-dot {
    background: #F43F5E;
  }
  .tp-global-toast-msg {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tp-global-toast-action {
    flex-shrink: 0;
    color: var(--tp-accent-hover, #93C5FD);
    font-weight: 700;
    text-decoration: none;
    white-space: nowrap;
    padding-left: 0.35rem;
    border-left: 1px solid var(--tp-border);
  }
  .tp-global-toast-action[hidden] { display: none !important; }
  .tp-global-toast-action:hover { text-decoration: underline; text-underline-offset: 2px; }
  html[data-theme="light"] .tp-global-toast-action { color: #1D4ED8; }
  @media (max-width: 768px) {
    .tp-global-toast {
      inset: auto auto calc(76px + env(safe-area-inset-bottom, 0px)) 50%;
      max-width: calc(100vw - 24px);
      padding: 0.52rem 0.82rem;
      font-size: 0.79rem;
    }
  }

  /* Shared Floating Glass Hover Info Card across ALL 3 Desktop Tier Views (#tp-tier-hover-card) */
  .tp-tm-hover-card {
    position: fixed;
    z-index: 435;
    max-width: 280px;
    min-width: 184px;
    padding: 0.72rem 0.84rem;
    border-radius: 13px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(20, 20, 25, 0.94);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 18px 40px -10px rgba(0, 0, 0, 0.68);
    color: var(--tp-ink);
    pointer-events: none;
    box-sizing: border-box;
    opacity: 0;
    transform: translateY(4px);
    transition: opacity 0.14s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .tp-tm-hover-card[hidden] { display: none !important; }
  .tp-tm-hover-card.is-visible {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
  html[data-theme="light"] .tp-tm-hover-card {
    background: rgba(255, 255, 255, 0.96);
    border-color: rgba(15, 23, 42, 0.12);
    box-shadow: 0 14px 34px -10px rgba(15, 23, 42, 0.2), 0 2px 6px rgba(15, 23, 42, 0.06);
  }
  .tp-tm-hover-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .tp-tm-hover-title {
    font-size: 0.84rem;
    font-weight: 700;
    line-height: 1.32;
    color: var(--tp-ink);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    word-break: break-word;
  }
  .tp-tm-hover-tier {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1.75rem;
    height: 20px;
    padding: 0 0.44rem;
    border-radius: 6px;
    font-size: 0.67rem;
    font-weight: 800;
    line-height: 1;
    white-space: nowrap;
    color: var(--tp-tier-5-badge-ink);
    background: var(--tp-tier-5-badge-bg);
    border: 1px solid var(--tp-tier-5-badge-border);
  }
  .tp-tm-hover-tier[data-tier="4"] { background: var(--tp-tier-4-badge-bg); color: var(--tp-tier-4-badge-ink); border-color: var(--tp-tier-4-badge-border); }
  .tp-tm-hover-tier[data-tier="3"] { background: var(--tp-tier-3-badge-bg); color: var(--tp-tier-3-badge-ink); border-color: var(--tp-tier-3-badge-border); }
  .tp-tm-hover-tier[data-tier="2"] { background: var(--tp-tier-2-badge-bg); color: var(--tp-tier-2-badge-ink); border-color: var(--tp-tier-2-badge-border); }
  .tp-tm-hover-tier[data-tier="1"] { background: var(--tp-tier-1-badge-bg); color: var(--tp-tier-1-badge-ink); border-color: var(--tp-tier-1-badge-border); }
  .tp-tm-hover-tier[data-tier="ready"] {
    background: var(--tp-accent-soft);
    color: var(--tp-accent);
    border-color: var(--tp-accent-border);
  }
  .tp-tm-hover-meta-row {
    margin-top: 0.34rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.28rem 0.42rem;
    font-size: 0.72rem;
    line-height: 1.4;
    color: var(--tp-ink-muted);
    word-break: break-word;
  }
  .tp-tm-hover-meta-row[hidden],
  .tp-tm-hover-meta[hidden],
  .tp-tm-hover-status[hidden] { display: none !important; }
  .tp-tm-hover-status {
    display: inline-flex;
    align-items: center;
    height: 18px;
    padding: 0 0.38rem;
    border-radius: 5px;
    border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary);
    font-size: 0.67rem;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
  }
  .tp-tm-hover-quote {
    margin: 0.46rem 0 0;
    padding-top: 0.44rem;
    border-top: 1px solid var(--tp-border);
    font-size: 0.78rem;
    line-height: 1.52;
    color: var(--tp-ink-secondary);
    display: -webkit-box;
    -webkit-line-clamp: 5;
    -webkit-box-orient: vertical;
    overflow: hidden;
    white-space: pre-line;
    word-break: break-word;
  }
  .tp-tm-hover-quote[hidden] { display: none !important; }

  /* Full-Site AJAX Follow Buttons & Subtle Unfollow Hover Affordance */
  .tp-follow-ajax-form {
    display: inline-flex;
    align-items: center;
    margin: 0;
    flex-shrink: 0;
  }
  .tp-follow-btn {
    min-width: 4.5rem;
  }
  .tp-follow-btn[data-following="true"]:hover,
  .tp-inline-sub-btn[data-following="true"]:hover {
    background: var(--tp-rose-bg) !important;
    border-color: rgba(244, 63, 94, 0.36) !important;
    color: var(--tp-rose-ink) !important;
  }
  html[data-theme="light"] .tp-follow-btn[data-following="true"]:hover,
  html[data-theme="light"] .tp-inline-sub-btn[data-following="true"]:hover {
    color: #BE123C !important;
  }
  .tp-follow-btn[data-following="true"]:hover .tp-follow-btn-text,
  .tp-inline-sub-btn[data-following="true"]:hover [data-sub-label],
  .tp-inline-sub-btn[data-following="true"]:hover [data-sub-icon] {
    display: none;
  }
  .tp-follow-btn[data-following="true"]:hover::after,
  .tp-inline-sub-btn[data-following="true"]:hover::after {
    content: attr(data-unfollow-label);
  }
  .tp-follow-btn:disabled {
    opacity: 0.6;
    cursor: wait;
  }

  /* Add Work Dialog */
  .tp-add-work-dialog {
    width: min(560px, 94vw); max-height: min(86vh, 680px);
    margin: min(10vh, 72px) auto auto;
    padding: 1.15rem 1.25rem; border-radius: 18px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-surface-popover);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    color: var(--tp-ink); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 24px 56px -12px rgba(0, 0, 0, 0.72);
    overflow-y: auto; box-sizing: border-box;
  }
  .tp-add-work-dialog::backdrop {
    background: rgba(0, 0, 0, 0.64); backdrop-filter: blur(6px);
  }
  html[data-theme="light"] .tp-add-work-dialog::backdrop {
    background: rgba(15, 23, 42, 0.28);
  }
  html[data-theme="light"] .tp-add-work-dialog {
    box-shadow: 0 20px 48px -12px rgba(15, 23, 42, 0.2);
  }
  .tp-add-work-head {
    display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
    margin-bottom: 0.85rem;
  }
  .tp-add-work-title { font-size: 1.08rem; margin: 0; line-height: 1.3; }
  .tp-add-work-close { width: var(--tp-ctrl-sm); height: var(--tp-ctrl-sm); }
  .tp-add-work-tabs {
    display: grid; grid-template-columns: 1fr 1fr; width: 100%; height: var(--tp-ctrl-md); margin-bottom: 0.85rem;
  }
  .tp-add-work-panel[hidden] { display: none !important; }
  .tp-add-work-panel[data-add-work-panel="search"] {
    min-height: 268px;
  }
  .tp-add-work-search-box { margin-bottom: 0.75rem; height: 38px; border-radius: 10px; }
  .tp-add-work-results {
    display: flex; flex-direction: column; gap: 0.45rem;
    min-height: 210px; max-height: 44vh; overflow-y: auto; padding-right: 0.1rem;
  }
  .tp-add-work-row {
    display: flex; align-items: center; gap: 0.7rem; padding: 0.48rem 0.6rem;
    border-radius: 11px; border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .tp-add-work-row:hover { border-color: var(--tp-border-strong); background: var(--tp-bg-elevated); }
  .tp-add-work-thumb-wrap {
    position: relative; width: 34px; height: 51px; border-radius: 5px; overflow: hidden;
    flex-shrink: 0; border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
    display: block; isolation: isolate;
  }
  .tp-add-work-thumb {
    width: 100%; height: 100%; object-fit: cover; display: block;
  }
  .tp-add-work-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.15rem; }
  .tp-add-work-item-title {
    font-size: 0.86rem; font-weight: 700; color: var(--tp-ink);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-add-work-item-sub {
    font-size: 0.74rem; color: var(--tp-ink-secondary);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-add-work-pick-btn { flex-shrink: 0; height: 30px; padding: 0 0.7rem; font-size: 0.76rem; }
  .tp-add-work-added-tag {
    flex-shrink: 0; font-size: 0.74rem; font-weight: 600; color: var(--tp-emerald);
    padding: 0.2rem 0.55rem; border-radius: 999px; background: var(--tp-emerald-soft);
  }
  .tp-add-work-empty[hidden] { display: none !important; }
  .tp-add-work-empty {
    text-align: center; padding: 1.35rem 0.75rem; border-radius: 12px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
    display: flex; flex-direction: column; align-items: center; gap: 0.65rem;
  }
  .tp-add-work-empty p { margin: 0; font-size: 0.84rem; color: var(--tp-ink-secondary); }
  .tp-add-work-form { display: flex; flex-direction: column; gap: 0.75rem; }
  .tp-add-work-error {
    margin: 0; padding: 0.5rem 0.75rem; border-radius: 8px; font-size: 0.8rem; font-weight: 600;
    background: var(--tp-rose-bg); color: var(--tp-rose-ink);
  }
  .tp-add-work-form-actions {
    display: flex; align-items: center; justify-content: flex-end; gap: 0.55rem; padding-top: 0.25rem;
  }
  .tp-add-work-footer {
    margin-top: 0.95rem; padding-top: 0.75rem; border-top: 1px solid var(--tp-border);
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem;
    font-size: 0.76rem; color: var(--tp-ink-muted);
  }
  .tp-inline-link {
    color: var(--tp-accent); font-weight: 600; text-decoration: none;
  }
  .tp-inline-link:hover { text-decoration: underline; }

  /* Multi-Edition Source Group Glass Popover (.tp-source-editions-popover) */
  button.pn-source-pill.tp-source-group-trigger {
    cursor: pointer; font: inherit;
  }
  button.pn-source-pill.tp-source-group-trigger.is-open,
  button.pn-source-pill.tp-source-group-trigger[aria-expanded="true"] {
    box-shadow: 0 0 0 2px var(--tp-accent), 0 4px 12px rgba(0, 0, 0, 0.34);
  }
  .tp-glass-popover.tp-source-editions-popover {
    position: fixed;
    z-index: 440;
    width: min(296px, calc(100vw - 24px));
    max-height: min(320px, calc(100vh - 112px));
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: 14px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-surface-popover);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.09), 0 18px 42px -10px rgba(0, 0, 0, 0.72);
    color: var(--tp-ink);
  }
  .tp-glass-popover.tp-source-editions-popover[hidden] { display: none !important; }
  html[data-theme="light"] .tp-glass-popover.tp-source-editions-popover {
    background: rgba(255, 255, 255, 0.96);
    border-color: rgba(15, 23, 42, 0.14);
    box-shadow: 0 16px 38px -10px rgba(15, 23, 42, 0.2), 0 0 0 1px rgba(15, 23, 42, 0.04);
  }
  .tp-source-popover-head {
    display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
    padding: 0.62rem 0.78rem 0.54rem;
    border-bottom: 1px solid var(--tp-border);
    flex-shrink: 0;
  }
  .tp-source-popover-brand {
    display: inline-flex; align-items: center; gap: 0.44rem; min-width: 0;
  }
  .tp-source-popover-brand-icon {
    width: 18px; height: 18px; border-radius: 50%; flex-shrink: 0; display: block;
  }
  .tp-source-popover-title {
    font-size: 0.8rem; font-weight: 700; color: var(--tp-ink); line-height: 1.2;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-source-popover-count {
    font-family: var(--tp-font-mono); font-size: 0.7rem; font-weight: 600;
    font-variant-numeric: tabular-nums; color: var(--tp-ink-muted);
    padding: 0.08rem 0.42rem; border-radius: 999px;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border); flex-shrink: 0;
  }
  .tp-source-popover-list {
    display: flex; flex-direction: column; gap: 0.14rem;
    padding: 0.34rem; overflow-y: auto; overscroll-behavior: contain;
    scrollbar-width: thin;
  }
  .tp-source-edition-row {
    display: flex; align-items: center; justify-content: space-between; gap: 0.55rem;
    padding: 0.48rem 0.56rem; border-radius: 9px;
    color: var(--tp-ink); text-decoration: none;
    transition: background 0.13s ease, color 0.13s ease;
  }
  .tp-source-edition-row:hover,
  .tp-source-edition-row:focus-visible {
    background: var(--tp-bg-inset); color: var(--tp-ink); outline: none;
  }
  html[data-theme="light"] .tp-source-edition-row:hover,
  html[data-theme="light"] .tp-source-edition-row:focus-visible {
    background: rgba(15, 23, 42, 0.055);
  }
  .tp-source-edition-copy {
    display: flex; flex-direction: column; gap: 0.12rem; min-width: 0; flex: 1 1 auto;
  }
  .tp-source-edition-title {
    font-size: 0.82rem; font-weight: 600; line-height: 1.35; color: var(--tp-ink);
    overflow-wrap: anywhere;
  }
  .tp-source-edition-row:hover .tp-source-edition-title { color: var(--tp-accent); }
  .tp-source-edition-meta {
    font-family: var(--tp-font-mono); font-size: 0.71rem; line-height: 1.25;
    color: var(--tp-ink-muted); font-variant-numeric: tabular-nums;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-source-edition-ext {
    flex-shrink: 0; color: var(--tp-ink-muted); transition: color 0.13s ease, transform 0.13s ease;
  }
  .tp-source-edition-row:hover .tp-source-edition-ext {
    color: var(--tp-accent); transform: translate(1px, -1px);
  }

  @media (max-width: 768px) {
    .tp-add-work-dialog {
      width: calc(100vw - 24px); max-width: 560px;
      margin: 10vh auto auto; max-height: 78dvh;
      padding: 1rem 1rem 1.1rem;
    }
    .tp-add-work-panel[data-add-work-panel="search"] {
      min-height: 248px;
    }
    .tp-add-work-results {
      max-height: 44dvh; min-height: 196px;
    }
  }
  /* Lightweight Work Cover Click-to-Enlarge Lightbox (<dialog class="tp-cover-lightbox">) */
  .tp-cover-zoomable:not(.is-nsfw-blurred) { cursor: zoom-in; }
  .tp-cover-zoomable:not(.is-nsfw-blurred):focus-visible { outline: 2px solid var(--tp-accent); outline-offset: 3px; }
  .tp-cover-zoomable:not(.is-nsfw-blurred) > img { transition: transform 0.22s ease; }
  .tp-cover-zoomable:not(.is-nsfw-blurred):hover > img { transform: scale(1.015); }
  .tp-cover-zoomable .tp-nsfw-reblur-chip { cursor: pointer; }
  @media (prefers-reduced-motion: reduce) {
    .tp-cover-zoomable:not(.is-nsfw-blurred) > img { transition: none; }
    .tp-cover-zoomable:not(.is-nsfw-blurred):hover > img { transform: none; }
  }
  dialog.tp-cover-lightbox {
    position: fixed; inset: 0; width: 100vw; height: 100dvh; max-width: 100vw; max-height: 100dvh;
    margin: 0; padding: 0; border: 0; background: transparent; overflow: hidden; z-index: 480; outline: none;
  }
  dialog.tp-cover-lightbox[open] { display: flex; align-items: center; justify-content: center; }
  dialog.tp-cover-lightbox::backdrop {
    background: rgba(6, 7, 10, 0.84); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  }
  html[data-theme="light"] dialog.tp-cover-lightbox::backdrop {
    background: rgba(15, 23, 42, 0.72);
  }
  .tp-cover-lightbox-stage {
    width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
    padding: 3rem 1.25rem 2rem; box-sizing: border-box; cursor: zoom-out;
  }
  .tp-cover-lightbox-img {
    display: block; width: auto; height: auto; max-width: min(92vw, 680px); max-height: 86vh;
    object-fit: contain; border-radius: 12px; cursor: default; user-select: none;
    box-shadow: 0 28px 72px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.14);
    background: #131317;
  }
  .tp-cover-lightbox-close {
    position: fixed; top: max(16px, env(safe-area-inset-top, 16px)); right: max(16px, env(safe-area-inset-right, 16px));
    z-index: 2; width: var(--tp-ctrl-md, 36px); height: var(--tp-ctrl-md, 36px); padding: 0; border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.22); background: rgba(24, 24, 29, 0.82); color: #F4F4F5;
    backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
    display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45); transition: background 0.14s ease, border-color 0.14s ease;
  }
  .tp-cover-lightbox-close:hover { background: rgba(39, 39, 46, 0.96); border-color: rgba(255, 255, 255, 0.36); color: #FFFFFF; }
  .tp-cover-lightbox-close:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: 2px; }
` + SPOILERS_STICKERS_CSS;
