export const SETTINGS_APP_CSS = `
  /* App-only /settings#settings-account Node Switcher, Offline Cache, Shortcuts & Update Checker */
  [data-settings-app-shortcut-row][hidden],
  [data-settings-app-node-row][hidden],
  [data-settings-app-offline-row][hidden],
  [data-settings-app-version-row][hidden],
  [data-settings-app-update-notice][hidden],
  [data-settings-app-update-version][hidden],
  [data-settings-app-update-install-desktop][hidden],
  [data-settings-app-update-install-android][hidden],
  [data-settings-app-update-copy-altstore][hidden] {
    display: none !important;
  }
  .tp-oauth-consent-bar.tp-app-switch-bar {
    padding: 0.1rem 0 0;
    border: none;
    border-radius: 0;
    background: transparent;
    justify-content: flex-start;
    gap: 0.6rem;
  }
  .tp-app-switch-inline-label {
    display: none;
  }
  [data-settings-app-notif-section] [data-settings-app-notif-status],
  [data-settings-app-notif-section] [data-settings-app-tray-status],
  [data-settings-app-notif-section] [data-settings-app-shortcut-status] {
    display: none !important;
  }
  .tp-app-kbd {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--tp-badge-h, 22px);
    padding: 0 0.48rem;
    border-radius: 6px;
    border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary);
    font-family: var(--tp-font-mono);
    font-size: 0.74rem;
    font-weight: 500;
    line-height: 1;
    letter-spacing: 0.01em;
    white-space: nowrap;
  }
  html[data-theme="light"] .tp-app-kbd {
    background: #F4F5F8;
    border-color: rgba(15, 23, 42, 0.12);
    color: #334155;
  }
  .tp-app-node-summary-row,
  .tp-app-version-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.55rem;
    min-width: 0;
  }
  .tp-app-node-current {
    flex: 1 1 auto;
    min-width: 0;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  .tp-app-version-current {
    flex: 1 1 auto;
    min-width: 0;
    font-family: var(--tp-font-mono);
    font-size: 0.88rem;
    font-weight: 500;
    line-height: 1.4;
    color: var(--tp-ink);
    font-variant-numeric: tabular-nums;
  }
  .tp-app-node-toggle-btn,
  .tp-app-update-btn {
    flex-shrink: 0;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--tp-ctrl-sm, 32px);
    min-height: var(--tp-ctrl-sm, 32px);
    line-height: 1;
    white-space: nowrap;
  }
  .tp-app-node-panel {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    margin-top: 0.55rem;
    min-width: 0;
  }
  .tp-app-node-panel[hidden] {
    display: none !important;
  }
  .tp-app-node-input {
    width: 100%;
    box-sizing: border-box;
    height: var(--tp-ctrl-md, 36px);
    font-family: var(--tp-font-mono);
    font-size: 0.84rem;
  }
  .tp-app-action-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  .tp-app-action-row > button {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--tp-ctrl-sm, 32px);
    min-height: var(--tp-ctrl-sm, 32px);
    line-height: 1;
    white-space: nowrap;
  }
  .tp-app-offline-meta {
    margin: 0 0 0.5rem;
    font-size: 0.82rem;
    line-height: 1.45;
    color: var(--tp-ink-secondary);
    font-variant-numeric: tabular-nums;
  }
  .tp-app-update-notice {
    display: flex;
    flex-direction: column;
    gap: 0.42rem;
    margin: 0.38rem 0 0;
    font-size: 0.82rem;
    line-height: 1.45;
  }
  .tp-app-update-version {
    margin: 0;
    font-size: 0.82rem;
    font-weight: 400;
    line-height: 1.45;
    color: var(--tp-ink-secondary);
    font-variant-numeric: tabular-nums;
  }
  .tp-app-update-ver-num {
    font-family: var(--tp-font-mono);
    font-size: 0.86rem;
    font-weight: 500;
    color: var(--tp-ink);
    font-variant-numeric: tabular-nums;
  }
  .tp-app-update-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.7rem;
    min-width: 0;
  }
  .tp-app-update-action-btn {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--tp-ctrl-sm, 32px);
    min-height: var(--tp-ctrl-sm, 32px);
    line-height: 1;
    white-space: nowrap;
  }
  .tp-app-update-action-btn.tp-btn-solid {
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.24);
  }
  .tp-app-update-action-btn.tp-btn-solid:hover:not(:disabled) {
    box-shadow: 0 2px 6px rgba(37, 99, 235, 0.22);
  }
  html[data-theme="light"] .tp-app-update-action-btn.tp-btn-solid {
    box-shadow: 0 1px 2px rgba(37, 99, 235, 0.14);
  }
  html[data-theme="light"] .tp-app-update-ver-num {
    color: #0F172A;
  }
  .tp-app-update-link {
    display: inline-flex;
    align-items: center;
    min-height: var(--tp-ctrl-sm, 32px);
    font-weight: 500;
    line-height: 1.25;
    color: var(--tp-accent);
    text-decoration: none;
    white-space: nowrap;
  }
  .tp-app-update-link:hover {
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  html[data-theme="light"] .tp-app-offline-meta,
  html[data-theme="light"] .tp-app-update-version {
    color: #475569;
  }
  html[data-theme="light"] .tp-app-update-link {
    color: #2563EB;
  }
  @media (max-width: 860px) {
    .tp-app-switch-inline-label {
      display: inline;
    }
    .tp-app-node-summary-row,
    .tp-app-version-row {
      flex-wrap: nowrap;
    }
    .tp-app-action-row {
      gap: 0.45rem;
    }
    .tp-settings-shell [data-settings-app-notif-section] .tp-setting-label {
      color: #A1A1AA;
    }
    .tp-settings-shell [data-settings-app-notif-section] .tp-oauth-privacy-footnote {
      color: #9CA3AF;
    }
    html[data-theme="light"] .tp-settings-shell [data-settings-app-notif-section] .tp-setting-label {
      color: #475569;
    }
    html[data-theme="light"] .tp-settings-shell [data-settings-app-notif-section] .tp-oauth-privacy-footnote {
      color: #64748B;
    }
  }
`;
