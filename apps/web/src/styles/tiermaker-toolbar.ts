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
`;
