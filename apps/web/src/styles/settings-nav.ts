export const SETTINGS_NAV_CSS = `
  /* /settings Plan A — 2-Column Sticky Left Rail (Desktop) & Sticky Pill Strip (Mobile) */
  .tp-settings-layout {
    display: grid;
    grid-template-columns: 192px minmax(0, 1fr);
    gap: 2.5rem;
    align-items: start;
  }
  .tp-settings-nav {
    position: sticky;
    top: 84px;
    z-index: 40;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0;
    margin: 0;
    background: transparent;
    border: none;
    min-width: 0;
  }
  .tp-settings-nav-link {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 0.58rem;
    height: var(--tp-ctrl-md, 36px);
    padding: 0 0.78rem;
    border-radius: 10px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--tp-ink-secondary);
    font-family: var(--tp-font-sans);
    font-size: 0.85rem;
    font-weight: 550;
    line-height: 1;
    text-decoration: none;
    white-space: nowrap;
    transition: color 0.15s ease, background 0.15s ease, border-color 0.15s ease;
  }
  .tp-settings-nav-link svg {
    flex-shrink: 0;
    display: block;
    color: var(--tp-ink-muted);
    transition: color 0.15s ease;
  }
  .tp-settings-nav-link:hover {
    color: var(--tp-ink);
    background: var(--tp-bg-inset);
  }
  .tp-settings-nav-link:hover svg {
    color: var(--tp-ink-secondary);
  }
  .tp-settings-nav-link:focus-visible {
    outline: 2px solid var(--tp-accent);
    outline-offset: 2px;
  }
  .tp-settings-nav-link.is-active {
    color: var(--tp-accent);
    background: var(--tp-accent-soft);
    border-color: rgba(59, 130, 246, 0.28);
    font-weight: 650;
  }
  .tp-settings-nav-link.is-active svg {
    color: var(--tp-accent);
  }
  html[data-theme="light"] .tp-settings-nav-link.is-active {
    color: #1D4ED8;
    background: rgba(59, 130, 246, 0.11);
    border-color: rgba(37, 99, 235, 0.28);
  }
  html[data-theme="light"] .tp-settings-nav-link.is-active svg {
    color: #1D4ED8;
  }
  .tp-settings-content {
    display: flex;
    flex-direction: column;
    gap: 2.35rem;
    min-width: 0;
  }
  .tp-settings-anchor {
    display: flex;
    flex-direction: column;
    gap: 2.25rem;
    scroll-margin-top: 84px;
    min-width: 0;
  }
  #pwa-install {
    scroll-margin-top: 84px;
  }

  @media (max-width: 860px) {
    html:has(.tp-settings-shell),
    body:has(.tp-settings-shell) {
      overflow-x: clip !important;
    }
    .tp-settings-shell {
      gap: 1rem;
    }
    .tp-settings-layout {
      grid-template-columns: minmax(0, 1fr);
      gap: 1.15rem;
    }
    .tp-settings-nav {
      position: sticky;
      top: 62px;
      z-index: 40;
      width: calc(100% + 4rem);
      max-width: none;
      margin-inline: -2rem;
      box-sizing: border-box;
      display: flex;
      flex-direction: row;
      flex-wrap: nowrap;
      align-items: center;
      gap: 0.22rem;
      padding: 0.5rem 2rem;
      overflow-x: auto;
      overflow-y: hidden;
      overscroll-behavior-x: contain;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
      background: color-mix(in srgb, var(--tp-bg) 88%, transparent);
      backdrop-filter: blur(18px) saturate(165%);
      -webkit-backdrop-filter: blur(18px) saturate(165%);
      border-bottom: 1px solid var(--tp-border);
    }
    .tp-settings-nav::-webkit-scrollbar {
      display: none;
    }
    .tp-settings-nav::before,
    .tp-settings-nav::after {
      content: "";
      position: sticky;
      top: 0;
      z-index: 2;
      flex: 0 0 14px;
      height: calc(var(--tp-ctrl-sm, 32px) + 1rem);
      margin-block: -0.5rem;
      pointer-events: none;
      background: var(--tp-bg);
      opacity: 0;
      transition: opacity 0.16s ease;
    }
    .tp-settings-nav::before {
      left: -2rem;
      margin-left: -2rem;
      margin-right: calc(-14px - 0.22rem + 2rem);
      -webkit-mask-image: linear-gradient(to left, transparent 0%, rgba(0, 0, 0, 0.28) 52%, rgba(0, 0, 0, 0.9) 100%);
      mask-image: linear-gradient(to left, transparent 0%, rgba(0, 0, 0, 0.28) 52%, rgba(0, 0, 0, 0.9) 100%);
    }
    .tp-settings-nav::after {
      right: -2rem;
      margin-right: -2rem;
      margin-left: calc(-14px - 0.22rem + 2rem);
      -webkit-mask-image: linear-gradient(to right, transparent 0%, rgba(0, 0, 0, 0.28) 52%, rgba(0, 0, 0, 0.9) 100%);
      mask-image: linear-gradient(to right, transparent 0%, rgba(0, 0, 0, 0.28) 52%, rgba(0, 0, 0, 0.9) 100%);
    }
    .tp-settings-nav.has-scroll-left::before,
    .tp-settings-nav.has-scroll-right::after {
      opacity: 1;
    }
    .tp-settings-nav-link {
      flex: 0 0 auto;
      height: var(--tp-ctrl-sm, 32px);
      padding: 0 0.5rem;
      border-radius: 999px;
      font-size: 0.75rem;
      gap: 0.28rem;
      border-color: var(--tp-border);
      background: var(--tp-bg-elevated);
    }
    .tp-settings-nav-link svg {
      width: 12px;
      height: 12px;
    }
    .tp-settings-content {
      gap: 1.95rem;
    }
    .tp-settings-anchor {
      gap: 1.85rem;
      scroll-margin-top: 124px;
    }
    #pwa-install {
      scroll-margin-top: 124px;
    }
  }

  @media (max-width: 768px) {
    .tp-settings-shell {
      gap: 0.85rem;
    }
    .tp-settings-header {
      padding-bottom: 0.72rem;
    }
    .tp-settings-nav {
      top: 0;
      width: calc(100% + 1.5rem);
      margin-inline: -0.75rem;
      padding: 0.5rem 0.75rem;
      background: color-mix(in srgb, var(--tp-bg) 90%, transparent);
    }
    .tp-settings-nav::before {
      left: -0.75rem;
      margin-left: -0.75rem;
      margin-right: calc(-14px - 0.22rem + 0.75rem);
    }
    .tp-settings-nav::after {
      right: -0.75rem;
      margin-right: -0.75rem;
      margin-left: calc(-14px - 0.22rem + 0.75rem);
    }
    .tp-settings-anchor {
      scroll-margin-top: 64px;
    }
    #pwa-install {
      scroll-margin-top: 64px;
    }
  }

  .tp-mcp-endpoint-row {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    min-width: 0;
  }
  .tp-mcp-endpoint-code {
    box-sizing: border-box;
    flex: 1;
    min-width: 0;
    height: var(--tp-ctrl-sm, 32px);
    display: inline-flex;
    align-items: center;
    padding: 0 0.72rem;
    border-radius: 8px;
    border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
    font-family: var(--tp-font-mono);
    font-size: 0.78rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  html[data-theme="light"] .tp-mcp-endpoint-code {
    background: rgba(255, 255, 255, 0.76);
    border-color: var(--tp-border-strong);
    color: var(--tp-ink);
  }
  .tp-mcp-copy-btn {
    height: var(--tp-ctrl-sm, 32px);
    flex-shrink: 0;
  }
  .tp-mcp-details {
    border: 1px solid var(--tp-border);
    border-radius: 10px;
    background: var(--tp-bg-inset);
    padding: 0.58rem 0.85rem;
    min-width: 0;
  }
  html[data-theme="light"] .tp-mcp-details {
    background: rgba(255, 255, 255, 0.72);
    border-color: var(--tp-border-strong);
  }
  .tp-mcp-summary {
    cursor: pointer;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--tp-ink-secondary);
    user-select: none;
    line-height: 1.45;
  }
  .tp-mcp-summary:hover {
    color: var(--tp-ink);
  }
  .tp-mcp-snippet-body {
    margin-top: 0.65rem;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    min-width: 0;
  }
  .tp-mcp-snippet-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .tp-mcp-clients-hint {
    font-size: 0.74rem;
    color: var(--tp-ink-muted);
    min-width: 0;
  }
  .tp-mcp-code {
    margin: 0;
    font-size: 0.75rem;
    border: none;
  }
  html[data-theme="light"] .tp-mcp-code {
    border: none;
    background: rgba(15, 23, 42, 0.045);
  }
`;
