export const WORKBENCH_MOBILE_TOOLBAR_CSS = `
  /* Shared Mobile Toolbar (.tp-mobile-toolbar — 0.0px symmetric 1-row 36px shell across 库 & 随笔) */
  .tp-mob-more-wrap {
    position: relative; display: inline-flex; flex-shrink: 0;
  }
  .tp-mob-more-trigger.is-open {
    border-color: var(--tp-accent) !important;
    background: var(--tp-accent-soft) !important;
    color: var(--tp-accent) !important;
    box-shadow: 0 0 0 2px var(--tp-accent-soft);
  }
  .tp-mob-more-popover {
    left: auto; right: 0; min-width: 196px; max-width: calc(100vw - 24px);
    transform-origin: top right;
  }
  .tp-mob-more-item {
    width: 100%; border: none; background: transparent; color: var(--tp-ink);
    padding: 0.56rem 0.68rem; border-radius: 8px; font-family: var(--tp-font-sans);
    font-size: 0.82rem; font-weight: 500; line-height: 1.3; min-width: 0;
    display: flex; align-items: center; gap: 0.55rem; cursor: pointer;
    text-align: left; text-decoration: none; box-sizing: border-box;
    transition: background 0.12s ease, color 0.12s ease;
  }
  .tp-mob-more-item[hidden] {
    display: none !important;
  }
  .tp-mob-more-label {
    flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .tp-more-edit-topic-item {
    font-weight: 600; color: var(--tp-accent);
  }
  .tp-more-edit-topic-item svg {
    color: var(--tp-accent);
  }
  .tp-mob-more-item svg {
    flex-shrink: 0; color: var(--tp-ink-secondary); transition: color 0.12s ease;
  }
  .tp-mob-more-item:hover,
  .tp-mob-more-item:focus-visible {
    background: rgba(59, 130, 246, 0.14); color: var(--tp-ink); outline: none;
  }
  .tp-mob-more-item:hover svg,
  .tp-mob-more-item:focus-visible svg {
    color: var(--tp-accent);
  }
  html[data-theme="light"] .tp-mob-more-item:hover,
  html[data-theme="light"] .tp-mob-more-item:focus-visible {
    background: var(--tp-accent-soft); color: var(--tp-accent);
  }
  .tp-mob-more-item.is-copied {
    color: #10B981;
  }
  .tp-mob-more-item.is-copied svg {
    color: #10B981;
  }
  html[data-theme="light"] .tp-mob-more-item.is-copied,
  html[data-theme="light"] .tp-mob-more-item.is-copied svg {
    color: #047857;
  }
  .tp-mob-more-item.is-copied::after {
    display: none !important;
  }
  .tp-mob-more-count {
    margin-left: auto; font-family: var(--tp-font-mono); font-size: 0.72rem;
    color: var(--tp-ink-muted); font-variant-numeric: tabular-nums;
  }
  .tp-mob-more-sep {
    height: 1px; margin: 0.28rem 0.4rem; background: var(--tp-border);
  }
  @media (max-width: 768px) {
    .pn-workbench.is-empty-library .tp-mobile-toolbar {
      display: none !important;
    }
    .tp-mobile-toolbar {
      position: relative;
      display: flex; flex-direction: column; gap: 0;
      padding: 0 0 0.65rem; margin-inline: 0; margin-bottom: 0;
      border-bottom: 1px solid var(--tp-border); min-width: 0; overflow: visible;
    }
    .tp-mobile-toolbar-row {
      display: flex; align-items: center; gap: 0.45rem;
      min-width: 0; width: 100%; height: var(--tp-ctrl-md);
      padding: 0; margin: 0; border: none; overflow: visible;
    }
    .tp-mobile-toolbar-row .tp-mobile-toolbar-search {
      box-sizing: border-box; flex: 1 1 0; min-width: 0; width: auto;
      height: var(--tp-ctrl-md); margin: 0; padding: 0 0.68rem; border-radius: 10px;
      border: 1px solid var(--tp-border-strong); background: var(--tp-bg-elevated);
      color: var(--tp-ink-secondary);
    }
    .tp-mobile-toolbar-row .tp-mobile-toolbar-search input {
      font-size: 0.82rem; min-width: 0;
    }
    .tp-mobile-toolbar-row .tp-mob-more-wrap {
      width: var(--tp-ctrl-md); height: var(--tp-ctrl-md); flex-shrink: 0;
    }
    .tp-mobile-toolbar-row .tp-mobile-toolbar-btn,
    .tp-mobile-toolbar-row .pn-mob-action-btn,
    .tp-mobile-toolbar-row .pn-mob-action-btn.tp-icon-btn {
      position: relative;
      box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
      width: var(--tp-ctrl-md); height: var(--tp-ctrl-md); min-width: var(--tp-ctrl-md); padding: 0 !important;
      flex-shrink: 0; border-radius: 10px;
      border: 1px solid var(--tp-border-strong); background: var(--tp-bg-elevated); color: var(--tp-ink);
      font-family: var(--tp-font-sans); line-height: 1; text-decoration: none; cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
    }
    .tp-mobile-toolbar-row .tp-mobile-toolbar-btn:not(.is-active):hover,
    .tp-mobile-toolbar-row .pn-mob-action-btn:not(.is-active):hover {
      border-color: var(--tp-accent); background: var(--tp-accent-soft); color: var(--tp-accent);
    }
    .tp-mobile-toolbar-row .tp-mobile-toolbar-btn.pn-filter-trigger.is-active,
    html[data-theme="light"] .tp-mobile-toolbar-row .tp-mobile-toolbar-btn.pn-filter-trigger.is-active {
      background: linear-gradient(135deg, #3B82F6, #2563EB); border-color: #60A5FA; color: #FFFFFF;
      box-shadow: 0 3px 10px -2px rgba(37, 99, 235, 0.45);
    }
    .tp-mobile-toolbar-row .tp-mobile-toolbar-btn.pn-filter-trigger.is-active:hover,
    html[data-theme="light"] .tp-mobile-toolbar-row .tp-mobile-toolbar-btn.pn-filter-trigger.is-active:hover {
      filter: brightness(1.06); color: #FFFFFF;
    }
    .tp-mobile-toolbar-row .tp-mobile-toolbar-btn:focus-visible,
    .tp-mobile-toolbar-row .pn-mob-action-btn:focus-visible {
      outline: none; border-color: var(--tp-accent); box-shadow: 0 0 0 2px var(--tp-accent-soft);
    }
  }
`;
