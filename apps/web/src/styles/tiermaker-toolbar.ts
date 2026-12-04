export const TIERMAKER_TOOLBAR_CSS = `
  /* Sticky TierMaker Toolbar, Sibling Control Alignment & Safe Hover Layering */
  .tm-workbench > .section-title-row.tm-toolbar {
    position: sticky;
    top: 62px;
    z-index: 60;
    margin: -0.55rem -12px 0.9rem;
    padding: 0.55rem 12px 0.65rem;
    border-bottom: 1px solid var(--tp-border);
    background: rgba(9, 9, 11, 0.88);
    background: color-mix(in srgb, var(--tp-bg) 88%, transparent);
    backdrop-filter: blur(18px) saturate(170%);
    -webkit-backdrop-filter: blur(18px) saturate(170%);
    align-items: center;
    gap: 0.55rem 0.75rem;
  }
  html[data-theme="light"] .tm-workbench > .section-title-row.tm-toolbar {
    background: rgba(244, 245, 248, 0.92);
    background: color-mix(in srgb, var(--tp-bg) 90%, transparent);
  }
  .tm-toolbar-left,
  .tm-toolbar-right {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    min-width: 0;
  }
  .tm-toolbar-left {
    gap: 0.55rem;
  }
  .tm-toolbar-right {
    gap: 0.45rem;
  }
  .tm-toolbar .pill,
  .tm-toolbar .tp-icon-pill,
  .tm-toolbar .tm-zoom-pill,
  .tm-toolbar .tp-custom-select-tm,
  .tm-toolbar .tp-custom-select-tm .tp-select-trigger {
    box-sizing: border-box;
    height: var(--tp-ctrl-sm);
    min-height: var(--tp-ctrl-sm);
    margin: 0;
  }
  .tm-toolbar .tp-custom-select-tm .tp-select-trigger {
    border-radius: 9px;
    line-height: 1;
  }
  .tm-toolbar .tm-zoom-val {
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .tm-toolbar .pill:focus-visible,
  .tm-toolbar .tm-zoom-btn:focus-visible,
  .tm-toolbar .tp-select-trigger:focus-visible {
    outline: 2px solid var(--tp-accent);
    outline-offset: 2px;
  }
  .tm-toolbar .tm-zoom-btn:focus-visible {
    outline-offset: -2px;
  }
  .tm-toolbar [data-tier-save-status][hidden],
  .tm-toolbar [data-tm-expand-all][hidden],
  .tm-toolbar #tm-share-topic-btn[hidden] {
    display: none !important;
  }
  @media (max-width: 768px) {
    .tm-workbench[data-is-owner="false"] {
      padding-bottom: calc(4rem + env(safe-area-inset-bottom, 0px));
    }
    .tm-workbench[data-is-owner="false"] > .tm-toolbar {
      top: 0; margin: 0 0 0.75rem; padding: 0.25rem 0 0.65rem;
    }
    .tm-toolbar .tp-custom-select-tm {
      width: clamp(84px, calc(100vw - 194px), 132px); min-width: 0;
    }
  }
  .tm-expand-all-btn .tm-expand-all-icon {
    display: block;
    flex-shrink: 0;
  }
  .tm-expand-all-btn .tm-icon-collapse {
    display: none;
  }
  .tm-expand-all-btn[aria-pressed="true"] .tm-icon-expand {
    display: none;
  }
  .tm-expand-all-btn[aria-pressed="true"] .tm-icon-collapse {
    display: block;
  }
  .tm-expand-all-btn.is-active {
    background: var(--tp-accent-soft);
    border-color: rgba(59, 130, 246, 0.34);
    color: var(--tp-accent);
  }
  html[data-theme="light"] .tm-expand-all-btn.is-active {
    background: rgba(59, 130, 246, 0.12);
    border-color: rgba(37, 99, 235, 0.32);
    color: #1D4ED8;
  }
  @media (min-width: 769px) {
    .tm-workbench.panel-slide-right {
      animation-fill-mode: backwards;
    }
  }
  @media (max-width: 1180px) {
    .tm-ready-pool {
      position: static;
      top: auto;
      order: -1;
    }
  }
  body > .tp-tm-hover-card[data-tm-hover-card] {
    z-index: 55;
  }
  body > .tp-tm-hover-card[data-tm-hover-card][data-placement="right"] {
    transform: translateX(-4px);
  }
  body > .tp-tm-hover-card[data-tm-hover-card][data-placement="left"] {
    transform: translateX(4px);
  }
  body > .tp-tm-hover-card[data-tm-hover-card][data-placement="bottom"] {
    transform: translateY(-4px);
  }
  body > .tp-tm-hover-card[data-tm-hover-card][data-placement="right"].is-visible,
  body > .tp-tm-hover-card[data-tm-hover-card][data-placement="left"].is-visible,
  body > .tp-tm-hover-card[data-tm-hover-card][data-placement="bottom"].is-visible {
    transform: translate3d(0, 0, 0);
  }

  /* TierMaker Save Toast + Undo & Accessible Quick Tier Picker */
  .tp-tm-toast {
    position: fixed; left: 50%; bottom: 1.5rem; transform: translateX(-50%);
    z-index: 430; display: inline-flex; align-items: center; gap: 0.65rem;
    padding: 0.5rem 0.9rem; border-radius: 999px;
    background: var(--tp-surface-popover); border: 1px solid var(--tp-border-strong);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 14px 36px rgba(0, 0, 0, 0.62);
    color: var(--tp-ink); font-size: 0.82rem; font-weight: 600;
  }
  html[data-theme="light"] .tp-tm-toast {
    box-shadow: 0 12px 28px -8px rgba(15, 23, 42, 0.18), 0 0 0 1px rgba(15, 23, 42, 0.05);
  }
  .tp-tm-toast[hidden] { display: none !important; }
  .tp-tm-toast-dot {
    width: 7px; height: 7px; border-radius: 999px; background: var(--tp-emerald); flex-shrink: 0;
  }
  .tp-tm-toast-undo {
    border: 1px solid rgba(59, 130, 246, 0.35); background: var(--tp-accent-soft);
    color: var(--tp-accent); border-radius: 999px; padding: 0.16rem 0.62rem;
    font-size: 0.76rem; font-weight: 700; cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease;
  }
  .tp-tm-toast-undo:hover { background: var(--tp-accent); color: #FFFFFF; }
  .tp-tm-toast-undo[hidden] { display: none !important; }
  .tm-workbench .poster-card { position: relative; }
  .tp-tm-quick-btn {
    position: absolute; top: 0.35rem; left: 0.35rem; z-index: 5;
    width: 24px; height: 24px; padding: 0; border-radius: 7px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    background: rgba(9, 9, 11, 0.82); color: #F4F4F5;
    display: inline-flex; align-items: center; justify-content: center;
    cursor: pointer; opacity: 0; transition: opacity 0.15s ease, background 0.15s ease;
    backdrop-filter: blur(6px);
  }
  .tm-workbench .poster-card:hover .tp-tm-quick-btn,
  .tm-workbench .poster-card:focus-within .tp-tm-quick-btn,
  .tm-workbench .poster-card.is-tm-selected .tp-tm-quick-btn,
  .tp-tm-quick-btn:focus-visible { opacity: 1; }
  @media (hover: none) { .tp-tm-quick-btn { opacity: 0.88; } }
  .tp-tm-quick-btn:hover { background: var(--tp-accent); border-color: var(--tp-accent); }
  .tp-tm-quick-popover {
    position: fixed; z-index: 440; border-radius: 14px; padding: 0.45rem;
    background: var(--tp-surface-popover); border: 1px solid var(--tp-border-strong);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 20px 44px -8px rgba(0, 0, 0, 0.68);
    display: flex; flex-direction: column; gap: 0.2rem; box-sizing: border-box;
  }
  html[data-theme="light"] .tp-tm-quick-popover {
    box-shadow: 0 16px 36px -8px rgba(15, 23, 42, 0.18);
  }
  .tp-tm-quick-popover[hidden] { display: none !important; }
  .tp-tm-quick-head {
    padding: 0.3rem 0.55rem 0.42rem; font-size: 0.76rem; font-weight: 700;
    color: var(--tp-ink-secondary); border-bottom: 1px solid var(--tp-border);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-tm-quick-list { display: flex; flex-direction: column; gap: 0.12rem; padding: 0.15rem 0; }
  .tp-tm-quick-opt {
    display: flex; align-items: center; gap: 0.5rem; width: 100%;
    padding: 0.4rem 0.55rem; border-radius: 8px; border: none;
    background: transparent; color: var(--tp-ink); font-family: var(--tp-font-sans);
    font-size: 0.8rem; font-weight: 600; text-align: left; cursor: pointer;
    transition: background 0.12s ease, color 0.12s ease;
  }
  .tp-tm-quick-opt:hover { background: var(--tp-accent-soft); color: var(--tp-accent); }
  .tp-tm-quick-opt.is-current { background: var(--tp-accent-soft); color: var(--tp-accent); }
  .tp-tm-quick-swatch { width: 8px; height: 8px; margin: 0 2px; border-radius: 999px; flex-shrink: 0; background: #787882; }
  .tp-tm-quick-swatch[data-tier="5"] { background: var(--tp-tier-5-solid); }
  .tp-tm-quick-swatch[data-tier="4"] { background: var(--tp-tier-4-solid); }
  .tp-tm-quick-swatch[data-tier="3"] { background: var(--tp-tier-3-solid); }
  .tp-tm-quick-swatch[data-tier="2"] { background: var(--tp-tier-2-solid); }
  .tp-tm-quick-swatch[data-tier="1"] { background: var(--tp-tier-1-solid); }
  .tp-tm-quick-sep { height: 1px; margin: 0.22rem 0.35rem; background: var(--tp-border); }
  .tp-tm-quick-icon {
    width: 12px; height: 12px; display: inline-flex; align-items: center; justify-content: center;
    flex-shrink: 0; color: var(--tp-ink-secondary); transition: color 0.12s ease;
  }
  .tp-tm-quick-opt-pool { color: var(--tp-ink-secondary); }
  .tp-tm-quick-opt-pool:hover .tp-tm-quick-icon,
  .tp-tm-quick-opt-pool.is-current .tp-tm-quick-icon { color: var(--tp-accent); }
  .tp-tm-quick-foot {
    padding-top: 0.3rem; border-top: 1px solid var(--tp-border);
  }
  .tp-tm-quick-open-link {
    display: block; padding: 0.34rem 0.55rem; border-radius: 8px;
    font-size: 0.76rem; font-weight: 600; color: var(--tp-ink-secondary); text-decoration: none;
  }
  .tp-tm-quick-open-link:hover { background: var(--tp-bg-inset); color: var(--tp-ink); }
  @media (max-width: 768px) {
    .tp-tm-toast { bottom: calc(4.9rem + env(safe-area-inset-bottom, 0px)); }
  }
`;
