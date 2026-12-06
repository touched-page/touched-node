export const SETTINGS_NAV_CSS = `
  /* /settings Plan A — 2-Column Sticky Left Rail (Desktop > 860px; Mobile Scheme A in settings-mobile.ts) */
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
  #pwa-install,
  #settings-tier-labels {
    scroll-margin-top: 84px;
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

  /* /login Dual-Tab, Browser BYOK Status, Settings Profile Save & Empty Key Hint */
  .tp-auth-mode-tabs {
    display: grid; grid-template-columns: 1fr 1fr; width: 100%; height: 40px; margin-top: 0.85rem;
  }
  .tp-auth-mode-tabs .tp-seg-btn { justify-content: center; height: 100%; font-weight: 600; }
  .tp-settings-form[hidden] { display: none !important; }
  .tp-byok-status { height: auto; min-height: 22px; padding: 0.12rem 0.56rem; line-height: 1.35; white-space: normal; max-width: 100%; }
  .tp-byok-privacy-note { margin: 0; }
  .tp-oauth-consent-bar.tp-byok-sync-bar { padding: 0.1rem 0 0; border: none; border-radius: 0; background: transparent; justify-content: flex-start; }
  .tp-byok-sync-inline-label { display: none; }
  .tp-byok-hint-link { display: inline-flex; align-items: center; gap: 0.18rem; margin-left: 0.35rem; white-space: nowrap; vertical-align: baseline; }
  .tp-byok-actions { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-top: 0.15rem; }
  .tp-settings-profile-footer {
    display: flex; align-items: center; justify-content: flex-end; gap: 0.75rem;
    padding: 0.95rem 0 0.25rem;
  }
  .tp-settings-dirty-hint { font-size: 0.78rem; font-weight: 600; color: var(--tp-accent); }
  .tp-settings-dirty-hint[hidden] { display: none !important; }
  .tp-key-empty-hint {
    display: flex; flex-direction: column; gap: 0.38rem; padding: 0.85rem 1rem;
    border-radius: 12px; border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
  }
  .tp-key-empty-title { font-size: 0.84rem; color: var(--tp-ink); }
  .tp-key-empty-desc { margin: 0; font-size: 0.8rem; line-height: 1.55; color: var(--tp-ink-secondary); }
  .tp-settings-session-row {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem;
  }
  .tp-settings-feedback-row {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.55rem 0.75rem;
  }
  .tp-settings-feedback-btn {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 0.38rem;
    height: var(--tp-ctrl-sm, 32px); line-height: 1; white-space: nowrap; flex-shrink: 0;
  }
  .tp-settings-feedback-email {
    font-family: var(--tp-font-mono); font-size: 0.78rem;
  }
  .tp-settings-session-actions { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.55rem; }
  .tp-settings-session-actions form { display: inline-flex; align-items: center; margin: 0; }
  .tp-setting-row-last { border-bottom: none; }
  @media (max-width: 768px) {
    .tp-settings-shell { padding-bottom: calc(6.5rem + env(safe-area-inset-bottom, 0px)); }
    .tp-settings-profile-footer {
      position: static;
      display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 0.55rem 0.75rem;
      margin: 0; padding: 0.9rem 0 0.25rem;
      border: none; border-radius: 0; background: transparent;
      backdrop-filter: none; -webkit-backdrop-filter: none; box-shadow: none;
    }
  }
`;
