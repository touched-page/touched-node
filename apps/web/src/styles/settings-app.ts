export const SETTINGS_APP_CSS = `
  /* App-only /settings#settings-account Node Switcher & Offline Cache controls */
  .tp-app-node-summary-row {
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
  }
  .tp-app-node-toggle-btn {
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
  html[data-theme="light"] .tp-app-offline-meta {
    color: #475569;
  }
  @media (max-width: 860px) {
    .tp-app-node-summary-row {
      flex-wrap: nowrap;
    }
    .tp-app-action-row {
      gap: 0.45rem;
    }
  }
`;
