export const SHELF_PICKER_CSS = `
  /* Unified Curated External Shelf Picker (/works/search, Signed-In Only) */
  .tp-ws-shelf-trigger {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 0.36rem;
    height: var(--tp-ctrl-sm, 32px); padding: 0 0.72rem; border-radius: 8px;
    font-size: 0.77rem; font-weight: 600; line-height: 1; white-space: nowrap; flex-shrink: 0;
  }
  .tp-ws-shelf-trigger svg { flex-shrink: 0; display: block; }
  .tp-ws-shelf-trigger.is-active {
    background: var(--tp-accent-soft); border-color: var(--tp-accent-border); color: var(--tp-accent);
  }
  html[data-theme="light"] .tp-ws-shelf-trigger.is-active {
    background: rgba(59, 130, 246, 0.12); border-color: rgba(37, 99, 235, 0.36); color: #1D4ED8;
  }
  .tp-ws-shelf-trigger[hidden],
  .tp-ws-shelf-section[hidden],
  .tp-ws-shelf-meta[hidden],
  .tp-ws-shelf-controls[hidden],
  .tp-ws-shelf-empty[hidden],
  .tp-ws-shelf-more-wrap[hidden],
  .tp-ws-shelf-empty [hidden] {
    display: none !important;
  }

  .tp-ws-shelf-section {
    display: flex; flex-direction: column; gap: 0.68rem;
    padding: 0.9rem 0 1.05rem; margin-bottom: 0.1rem;
    border-top: 1px solid var(--tp-border);
    border-bottom: 1px solid var(--tp-border-strong);
  }
  .tp-ws-shelf-query-bar {
    display: flex; align-items: center; gap: 0.5rem; min-width: 0;
  }
  .tp-ws-shelf-source-seg {
    box-sizing: border-box; display: inline-flex; align-items: center; gap: 2px;
    height: var(--tp-ctrl-sm, 32px); padding: 2px; border-radius: 8px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
    flex-shrink: 0;
  }
  .tp-ws-shelf-source-btn {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 0.34rem;
    height: 26px; padding: 0 0.64rem; border: none; border-radius: 6px;
    background: transparent; color: var(--tp-ink-secondary);
    font-family: inherit; font-size: 0.76rem; font-weight: 600; line-height: 1; white-space: nowrap;
    cursor: pointer; transition: background 0.14s ease, color 0.14s ease, box-shadow 0.14s ease;
  }
  .tp-ws-shelf-source-btn svg { width: 14px; height: 14px; border-radius: 50%; display: block; flex-shrink: 0; }
  .tp-ws-shelf-source-btn:hover { color: var(--tp-ink); }
  .tp-ws-shelf-source-btn.is-active {
    background: var(--tp-bg-elevated); color: var(--tp-ink);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 1px 2px rgba(0, 0, 0, 0.32);
  }
  .tp-ws-shelf-source-btn:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: 1px; }

  .tp-ws-shelf-form {
    flex: 1 1 0; min-width: 0; display: flex; align-items: center; gap: 0.45rem; margin: 0;
  }
  .tp-ws-shelf-input {
    box-sizing: border-box; flex: 1 1 0; min-width: 0; height: var(--tp-ctrl-sm, 32px);
    padding: 0 0.72rem; border-radius: 8px;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-elevated); color: var(--tp-ink);
    font-family: inherit; font-size: 0.82rem; line-height: 1; outline: none;
    transition: border-color 0.14s ease, box-shadow 0.14s ease;
  }
  .tp-ws-shelf-input::placeholder { color: var(--tp-ink-muted); }
  .tp-ws-shelf-input:focus { border-color: var(--tp-accent); box-shadow: 0 0 0 2px var(--tp-accent-soft); }
  .tp-ws-shelf-load-btn {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-sm, 32px); padding: 0 0.85rem; border-radius: 8px;
    font-size: 0.78rem; font-weight: 600; line-height: 1; white-space: nowrap; flex-shrink: 0;
  }

  .tp-ws-shelf-controls {
    display: flex; align-items: center; justify-content: flex-start;
    flex-wrap: wrap; gap: 0.42rem 0.65rem; min-width: 0;
  }
  .tp-ws-shelf-score-seg {
    box-sizing: border-box; display: inline-flex; align-items: center; gap: 2px;
    height: var(--tp-ctrl-xs, 28px); padding: 2px; border-radius: 999px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset); flex-shrink: 0;
  }
  .tp-ws-shelf-score-btn {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: 22px; padding: 0 0.62rem; border: none; border-radius: 999px;
    background: transparent; color: var(--tp-ink-secondary);
    font-family: inherit; font-size: 0.74rem; font-weight: 600; line-height: 1; white-space: nowrap;
    cursor: pointer; font-variant-numeric: tabular-nums;
    transition: background 0.14s ease, color 0.14s ease, box-shadow 0.14s ease;
  }
  .tp-ws-shelf-score-btn:hover { color: var(--tp-ink); }
  .tp-ws-shelf-score-btn.is-active {
    background: var(--tp-bg-elevated); color: var(--tp-ink);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 1px 2px rgba(0, 0, 0, 0.3);
  }
  .tp-ws-shelf-score-btn:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: 1px; }
  .tp-ws-shelf-controls-sep {
    width: 1px; height: 16px; background: var(--tp-border-strong); flex-shrink: 0;
  }
  .tp-ws-shelf-tab-group {
    display: inline-flex; align-items: center; flex-wrap: wrap; gap: 0.36rem; min-width: 0;
  }
  .tp-ws-shelf-score-ref {
    display: inline-flex; align-items: center; flex-shrink: 0;
    font-size: 0.74rem; font-weight: 600; color: var(--tp-ink-secondary);
    font-variant-numeric: tabular-nums; white-space: nowrap;
  }
  .tp-ws-shelf-empty-actions {
    display: inline-flex; align-items: center; flex-wrap: wrap; justify-content: center; gap: 0.45rem;
  }
  .tp-ws-shelf-more-wrap {
    display: flex; justify-content: center; padding-top: 0.35rem;
  }
  .tp-ws-shelf-more-btn {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-sm, 32px); padding: 0 1.05rem; border-radius: 8px;
    font-size: 0.78rem; font-weight: 600; line-height: 1; white-space: nowrap;
  }

  /* Porcelain Light Theme Parity */
  html[data-theme="light"] .tp-ws-shelf-source-seg,
  html[data-theme="light"] .tp-ws-shelf-score-seg {
    background: #EEF2F7; border-color: rgba(15, 23, 42, 0.12);
  }
  html[data-theme="light"] .tp-ws-shelf-source-btn,
  html[data-theme="light"] .tp-ws-shelf-score-btn { color: #475569; }
  html[data-theme="light"] .tp-ws-shelf-source-btn:hover,
  html[data-theme="light"] .tp-ws-shelf-score-btn:hover { color: #0F172A; }
  html[data-theme="light"] .tp-ws-shelf-source-btn.is-active,
  html[data-theme="light"] .tp-ws-shelf-score-btn.is-active {
    background: #FFFFFF; color: #0F172A;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.1);
  }
  html[data-theme="light"] .tp-ws-shelf-input {
    background: #FFFFFF; border-color: rgba(15, 23, 42, 0.16); color: #0F172A;
  }
  html[data-theme="light"] .tp-ws-shelf-input:focus {
    background: #FFFFFF; border-color: var(--tp-accent);
  }
  html[data-theme="light"] .tp-ws-shelf-score-ref { color: #334155; }

  @media (max-width: 768px) {
    .tp-ws-filter-actions {
      margin-left: 0; width: 100%; justify-content: space-between; flex-wrap: wrap; gap: 0.45rem 0.65rem;
    }
  }
  @media (max-width: 640px) {
    .tp-ws-shelf-query-bar { flex-direction: column; align-items: stretch; gap: 0.48rem; }
    .tp-ws-shelf-source-seg { align-self: flex-start; }
    .tp-ws-shelf-form { width: 100%; }
    .tp-ws-shelf-input { height: var(--tp-ctrl-md, 36px); font-size: 0.85rem; }
    .tp-ws-shelf-form .tp-ws-shelf-load-btn,
    .tp-ws-shelf-form .tp-ws-shelf-load-btn.tp-btn-sm { height: var(--tp-ctrl-md, 36px); padding: 0 0.85rem; }
    .tp-ws-shelf-controls { align-items: flex-start; gap: 0.42rem 0.5rem; }
    .tp-ws-shelf-controls-sep { display: none; }
  }
`;
