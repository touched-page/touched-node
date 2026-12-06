export const APP_WINDOW_CHROME_CSS = `
  /* Desktop Tauri Frameless / macOS Overlay Window Chrome (ZERO effect on web & mobile) */
  .tp-win-controls {
    display: none;
  }

  @media (min-width: 769px) {
    html[data-tp-window-chrome="overlay"] .site-header,
    html[data-tp-window-chrome="frameless"] .site-header {
      cursor: default;
      padding-left: 0;
      padding-right: 0;
    }

    html[data-tp-window-chrome="overlay"] .site-header-inner,
    html[data-tp-window-chrome="frameless"] .site-header-inner {
      max-width: none;
    }

    /* macOS Overlay: 78px clearance on left brand beside native traffic lights while keeping center pill true-centered */
    html[data-tp-window-chrome="overlay"] .site-header .brand-identity {
      padding-left: 78px;
    }

    html[data-tp-window-chrome="overlay"] .site-header .header-actions {
      padding-right: 1.5rem;
    }

    /* Windows / Linux Frameless: balanced left brand + snug top-right monochrome controls with true-centered pill */
    html[data-tp-window-chrome="frameless"] .site-header .brand-identity {
      padding-left: 1.5rem;
    }

    html[data-tp-window-chrome="frameless"] .site-header .header-actions {
      padding-right: 0.75rem;
    }

    html[data-tp-window-chrome="frameless"] .tp-win-controls {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 2px;
      margin-left: 0.3rem;
      padding-left: 0.6rem;
      flex-shrink: 0;
    }

    html[data-tp-window-chrome="frameless"] .tp-win-controls::before {
      content: "";
      position: absolute;
      left: 0;
      top: 50%;
      width: 1px;
      height: 18px;
      transform: translateY(-50%);
      background: var(--tp-border-strong);
      pointer-events: none;
    }

    html[data-tp-window-chrome="frameless"] .tp-win-btn {
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      height: var(--tp-ctrl-sm, 32px);
      min-height: var(--tp-ctrl-sm, 32px);
      padding: 0;
      margin: 0;
      border: 1px solid transparent;
      border-radius: 8px;
      background: transparent;
      color: var(--tp-ink-secondary);
      line-height: 1;
      white-space: nowrap;
      cursor: pointer;
      flex-shrink: 0;
      transition: background-color 0.14s ease, color 0.14s ease;
    }

    html[data-tp-window-chrome="frameless"] .tp-win-btn:hover {
      background: var(--tp-bg-hover);
      color: var(--tp-ink);
    }

    html[data-theme="light"][data-tp-window-chrome="frameless"] .tp-win-btn:hover {
      background: rgba(15, 23, 42, 0.075);
      color: #0F172A;
    }

    html[data-tp-window-chrome="frameless"] .tp-win-btn:active {
      background: var(--tp-bg-inset);
    }

    html[data-theme="light"][data-tp-window-chrome="frameless"] .tp-win-btn:active {
      background: rgba(15, 23, 42, 0.12);
    }

    html[data-tp-window-chrome="frameless"] .tp-win-btn[data-app-win-action="close"]:hover {
      background: rgba(244, 63, 94, 0.18);
      color: #FDA4AF;
    }

    html[data-theme="light"][data-tp-window-chrome="frameless"] .tp-win-btn[data-app-win-action="close"]:hover {
      background: rgba(225, 29, 72, 0.12);
      color: #E11D48;
    }

    html[data-tp-window-chrome="frameless"] .tp-win-btn[data-app-win-action="close"]:active {
      background: rgba(244, 63, 94, 0.28);
      color: #FFE4E6;
    }

    html[data-theme="light"][data-tp-window-chrome="frameless"] .tp-win-btn[data-app-win-action="close"]:active {
      background: rgba(225, 29, 72, 0.2);
      color: #BE123C;
    }

    html[data-tp-window-chrome="frameless"] .tp-win-btn svg {
      display: block;
      width: 14px;
      height: 14px;
      pointer-events: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    html[data-tp-window-chrome="frameless"] .tp-win-btn {
      transition: none !important;
    }
  }
`;
