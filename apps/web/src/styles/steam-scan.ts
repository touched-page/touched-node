export const STEAM_SCAN_CSS = `
  /* Desktop-App-Only Local Steam Library Scanner Panel (/works/search) */
  .tp-ws-filter-actions {
    display: inline-flex; align-items: center; gap: 0.65rem;
    margin-left: auto; flex-shrink: 0;
  }
  .tp-ws-filter-actions .tp-ws-supported-sites-link { margin-left: 0; }
  .tp-ws-steam-trigger {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 0.36rem;
    height: var(--tp-ctrl-sm, 32px); padding: 0 0.72rem; border-radius: 8px;
    font-size: 0.77rem; font-weight: 600; line-height: 1; white-space: nowrap; flex-shrink: 0;
  }
  .tp-ws-steam-trigger svg { flex-shrink: 0; }
  .tp-ws-steam-trigger[hidden],
  .tp-ws-steam-section[hidden],
  .tp-ws-steam-progress[hidden],
  .tp-ws-steam-empty[hidden],
  .tp-ws-steam-meta[hidden],
  .tp-ws-steam-controls[hidden],
  .tp-ws-steam-tabs[hidden],
  .tp-ws-steam-store-chips[hidden],
  .tp-ws-steam-actions [hidden] {
    display: none !important;
  }

  .tp-ws-steam-section {
    display: flex; flex-direction: column; gap: 0.65rem;
    padding: 0.9rem 0 1.05rem; margin-bottom: 0.1rem;
    border-top: 1px solid var(--tp-border);
    border-bottom: 1px solid var(--tp-border-strong);
  }
  .tp-ws-steam-head {
    display: flex; align-items: center; justify-content: space-between;
    flex-wrap: wrap; gap: 0.5rem 0.75rem; min-width: 0;
  }
  .tp-ws-steam-head-left {
    display: flex; flex-direction: column; gap: 0.18rem; min-width: 0;
  }
  .tp-ws-steam-title-row {
    display: flex; align-items: center; gap: 0.45rem; min-width: 0;
  }
  .tp-ws-steam-title {
    margin: 0; font-size: 0.94rem; font-weight: 700; line-height: 1.3;
    letter-spacing: -0.01em; color: var(--tp-ink);
  }
  .tp-ws-steam-meta {
    margin: 0; font-size: 0.74rem; line-height: 1.35; color: var(--tp-ink-muted);
    font-variant-numeric: tabular-nums;
  }
  .tp-ws-steam-actions {
    display: inline-flex; align-items: center; flex-wrap: wrap; gap: 0.42rem; flex-shrink: 0;
  }
  .tp-ws-steam-actions .tp-btn-outline,
  .tp-ws-steam-actions .tp-btn-solid,
  .tp-ws-steam-actions .tp-icon-btn {
    box-sizing: border-box; height: var(--tp-ctrl-sm, 32px); line-height: 1;
    display: inline-flex; align-items: center; justify-content: center; white-space: nowrap;
  }
  .tp-ws-steam-actions .tp-icon-btn { width: var(--tp-ctrl-sm, 32px); border-radius: 8px; padding: 0; }
  .tp-ws-steam-actions .tp-ws-steam-import-btn {
    background: var(--tp-accent-soft); border-color: var(--tp-accent-border); color: var(--tp-accent);
    font-variant-numeric: tabular-nums;
  }
  .tp-ws-steam-actions .tp-ws-steam-import-btn:hover {
    background: rgba(96, 165, 250, 0.2); border-color: var(--tp-accent); color: #BFDBFE;
  }
  html[data-theme="light"] .tp-ws-steam-actions .tp-ws-steam-import-btn {
    background: rgba(59, 130, 246, 0.1); border-color: rgba(37, 99, 235, 0.34); color: #1D4ED8;
  }
  html[data-theme="light"] .tp-ws-steam-actions .tp-ws-steam-import-btn:hover {
    background: rgba(59, 130, 246, 0.18); border-color: rgba(37, 99, 235, 0.5); color: #1E40AF;
  }

  .tp-ws-steam-controls {
    display: flex; align-items: center; justify-content: space-between;
    flex-wrap: wrap; gap: 0.42rem 0.7rem; min-width: 0;
  }
  .tp-ws-steam-tabs {
    display: flex; align-items: center; flex-wrap: wrap; gap: 0.38rem;
  }
  .tp-ws-steam-store-chips {
    display: inline-flex; align-items: center; flex-wrap: wrap; gap: 0.32rem;
  }
  .tp-ws-steam-tab {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-xs, 28px); padding: 0 0.72rem; border-radius: 999px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset); color: var(--tp-ink-secondary);
    font-family: inherit; font-size: 0.75rem; font-weight: 600; line-height: 1; white-space: nowrap;
    cursor: pointer; font-variant-numeric: tabular-nums;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .tp-ws-steam-tab:hover { border-color: var(--tp-border-strong); background: var(--tp-bg-hover); color: var(--tp-ink); }
  .tp-ws-steam-tab.is-active { background: var(--tp-accent-soft); border-color: var(--tp-accent-border); color: var(--tp-accent); }
  .tp-ws-steam-tab:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: 2px; }

  .tp-ws-steam-progress {
    display: flex; align-items: center; gap: 0.75rem;
    padding: 0.52rem 0.72rem; border-radius: 9px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
  }
  .tp-ws-steam-progress-label {
    font-size: 0.78rem; font-weight: 600; color: var(--tp-ink-secondary);
    white-space: nowrap; font-variant-numeric: tabular-nums; flex-shrink: 0;
  }
  .tp-ws-steam-progress-track {
    flex: 1 1 0; min-width: 80px; height: 5px; border-radius: 999px;
    background: var(--tp-border-strong); overflow: hidden;
  }
  .tp-ws-steam-progress-fill {
    height: 100%; width: 0%; border-radius: 999px;
    background: var(--tp-accent); transition: width 0.18s ease;
  }

  .tp-ws-steam-empty {
    padding: 1.35rem 0.75rem; text-align: center;
    border-top: 1px solid var(--tp-border);
    display: flex; flex-direction: column; align-items: center; gap: 0.65rem;
  }
  .tp-ws-steam-empty p {
    margin: 0; max-width: 46ch; font-size: 0.84rem; line-height: 1.5; color: var(--tp-ink-secondary);
  }

  /* Porcelain Light Theme Parity */
  html[data-theme="light"] .tp-ws-steam-tab {
    background: #FFFFFF; border-color: var(--tp-border-strong); color: #475569;
  }
  html[data-theme="light"] .tp-ws-steam-tab:hover {
    border-color: rgba(37, 99, 235, 0.34); background: #F8FAFC; color: #0F172A;
  }
  html[data-theme="light"] .tp-ws-steam-tab.is-active {
    background: rgba(59, 130, 246, 0.12); border-color: rgba(37, 99, 235, 0.36); color: #1D4ED8;
  }
  html[data-theme="light"] .tp-ws-steam-progress {
    background: #F8FAFC; border-color: var(--tp-border-strong);
  }
  html[data-theme="light"] .tp-ws-steam-progress-track {
    background: rgba(15, 23, 42, 0.1);
  }

  /* Desktop-App-Only 1-Click Safe Game Launcher Button (Library Stage & /works/:id) */
  .tp-app-launch-btn {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.36rem;
    height: var(--tp-ctrl-sm, 32px); line-height: 1; white-space: nowrap; flex-shrink: 0;
  }
  .tp-app-launch-btn svg { flex-shrink: 0; display: block; }
  .tp-app-launch-btn.is-launching { opacity: 0.88; cursor: wait; }
  .pn-hero-actions .tp-app-launch-btn,
  .emby-action-bar .tp-app-launch-btn {
    height: var(--tp-ctrl-md, 36px);
    padding: 0 0.92rem;
    border-color: rgba(255, 255, 255, 0.28);
    color: #FFFFFF;
  }
  html[data-theme="light"] .pn-hero-actions .tp-app-launch-btn,
  html[data-theme="light"] .emby-action-bar .tp-app-launch-btn {
    border-color: var(--tp-border-strong);
    color: var(--tp-ink);
  }

  @media (max-width: 768px) {
    .tp-ws-filter-actions { margin-left: 0; width: 100%; justify-content: flex-start; flex-wrap: wrap; }
    .emby-action-bar .tp-app-launch-btn { height: var(--tp-ctrl-sm, 32px); padding: 0 0.78rem; }
  }
`;
