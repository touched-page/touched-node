export const EXTERNAL_NODES_CSS = `
  /* Cross-Node Following — External Nodes Panel & Interleaved Card Badges */
  .tp-ext-nodes-card {
    padding: 0.85rem 1rem; margin-bottom: 0;
    background: var(--tp-bg-elevated);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  }
  .tp-ext-nodes-card.is-collapsed {
    padding: 0.62rem 1rem;
  }
  .tp-ext-nodes-card[hidden] { display: none !important; }
  .tp-ext-nodes-head-btn {
    width: 100%; border: none; background: transparent; padding: 0; margin: 0 0 0.65rem;
    display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
    color: var(--tp-ink); font-family: inherit; text-align: left; cursor: pointer;
  }
  .tp-ext-nodes-head-btn:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 4px; border-radius: 6px;
  }
  .tp-ext-nodes-head-left {
    display: inline-flex; align-items: center; gap: 0.38rem; min-width: 0;
  }
  .tp-ext-nodes-head-btn .tp-discover-rail-title {
    margin: 0; font-size: 0.86rem; color: var(--tp-ink-secondary);
    transition: color 0.14s ease;
  }
  .tp-ext-nodes-head-btn:hover .tp-discover-rail-title { color: var(--tp-ink); }
  .tp-ext-nodes-card:not(.is-collapsed) .tp-ext-nodes-head-btn .tp-discover-rail-title {
    color: var(--tp-ink);
  }
  .tp-ext-nodes-meta {
    font-family: var(--tp-font-mono); font-size: 0.74rem; font-weight: 600;
    color: var(--tp-ink-muted); font-variant-numeric: tabular-nums; white-space: nowrap;
  }
  .tp-ext-nodes-chevron {
    color: var(--tp-ink-muted); flex-shrink: 0;
    transition: transform 0.16s ease, color 0.14s ease;
  }
  .tp-ext-nodes-head-btn:hover .tp-ext-nodes-chevron { color: var(--tp-ink); }
  .tp-ext-nodes-card.is-collapsed .tp-ext-nodes-chevron {
    transform: rotate(-90deg);
  }
  .tp-ext-nodes-card.is-collapsed .tp-ext-nodes-head-btn {
    margin-bottom: 0;
  }
  .tp-ext-nodes-card.is-collapsed .tp-ext-nodes-body {
    display: none;
  }
  .tp-ext-nodes-form {
    display: flex; align-items: center; gap: 0.42rem;
    min-width: 0;
  }
  .tp-ext-nodes-input {
    box-sizing: border-box;
    flex: 1 1 0; min-width: 0; width: 100%;
    height: var(--tp-ctrl-sm); padding: 0 0.65rem;
    border-radius: 8px; border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-inset); color: var(--tp-ink);
    font-family: var(--tp-font-sans); font-size: 0.78rem; line-height: 1;
    outline: none;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .tp-ext-nodes-input::placeholder {
    color: var(--tp-ink-muted);
  }
  .tp-ext-nodes-input:focus {
    border-color: var(--tp-accent);
    box-shadow: 0 0 0 3px var(--tp-accent-soft);
  }
  .tp-ext-nodes-submit {
    box-sizing: border-box;
    height: var(--tp-ctrl-sm); padding: 0 0.72rem;
    border-radius: 8px; font-size: 0.78rem; line-height: 1;
    flex-shrink: 0;
  }
  .tp-ext-nodes-submit:disabled {
    opacity: 0.65; cursor: wait;
  }
  .tp-ext-nodes-status {
    margin: 0.45rem 0 0; font-size: 0.74rem; line-height: 1.45;
    color: var(--tp-ink-secondary);
  }
  .tp-ext-nodes-status[hidden] { display: none !important; }
  .tp-ext-nodes-status.is-ok { color: var(--tp-emerald); font-weight: 600; }
  html[data-theme="light"] .tp-ext-nodes-status.is-ok { color: #047857; }
  .tp-ext-nodes-status.is-err { color: var(--tp-rose-ink); font-weight: 600; }
  html[data-theme="light"] .tp-ext-nodes-status.is-err { color: #BE123C; }

  .tp-ext-nodes-list {
    display: flex; flex-direction: column;
    margin-top: 0.65rem; padding-top: 0.25rem;
    border-top: 1px solid var(--tp-border);
  }
  .tp-ext-nodes-list:empty {
    display: none;
  }
  .tp-ext-node-row {
    display: flex; align-items: center; justify-content: space-between;
    gap: 0.45rem; padding: 0.44rem 0;
    border-bottom: 1px solid var(--tp-border);
    min-width: 0;
  }
  .tp-ext-node-row:last-child {
    border-bottom: none; padding-bottom: 0;
  }
  .tp-ext-node-info {
    display: flex; flex-direction: column; min-width: 0; flex: 1 1 0; gap: 0.08rem;
  }
  .tp-ext-node-name-line {
    display: flex; align-items: center; gap: 0.35rem; min-width: 0;
  }
  .tp-ext-node-name {
    font-size: 0.8rem; font-weight: 650; color: var(--tp-ink);
    text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-ext-node-name:hover { color: var(--tp-accent); }
  .tp-ext-node-host {
    font-family: var(--tp-font-mono); font-size: 0.69rem; color: var(--tp-ink-muted);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-ext-node-state-tag {
    display: inline-flex; align-items: center; height: 18px; padding: 0 0.38rem;
    border-radius: 999px; font-size: 0.66rem; font-weight: 600; line-height: 1;
    white-space: nowrap; flex-shrink: 0;
    background: var(--tp-bg-inset); color: var(--tp-ink-muted);
    border: 1px solid var(--tp-border);
  }
  .tp-ext-node-state-tag.is-err {
    background: var(--tp-rose-bg); color: var(--tp-rose-ink);
    border-color: rgba(244, 63, 94, 0.28);
  }
  html[data-theme="light"] .tp-ext-node-state-tag.is-err { color: #BE123C; }
  .tp-ext-node-actions {
    display: inline-flex; align-items: center; gap: 0.2rem; flex-shrink: 0;
  }
  .tp-ext-node-icon-btn {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center;
    width: var(--tp-ctrl-xs); height: var(--tp-ctrl-xs); min-width: var(--tp-ctrl-xs);
    padding: 0; border-radius: 7px; border: 1px solid transparent;
    background: transparent; color: var(--tp-ink-muted);
    cursor: pointer; flex-shrink: 0; line-height: 1;
    transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
  }
  .tp-ext-node-icon-btn:hover {
    background: var(--tp-bg-inset); color: var(--tp-ink); border-color: var(--tp-border);
  }
  .tp-ext-node-icon-btn.is-danger:hover {
    background: var(--tp-rose-bg); color: var(--tp-rose-ink);
    border-color: rgba(244, 63, 94, 0.28);
  }
  .tp-ext-node-icon-btn:disabled { opacity: 0.5; cursor: wait; }
  .tp-ext-node-icon-btn:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 2px;
  }

  /* External Feed Card Badge & Fallback Cover */
  .tp-external-node-badge {
    display: inline-flex; align-items: center; gap: 0.26rem;
    font-family: var(--tp-font-sans); font-size: 0.7rem; font-weight: 600;
    color: var(--tp-ink-secondary); background: var(--tp-bg-inset);
    border: 1px solid var(--tp-border); text-decoration: none;
    max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .tp-external-node-badge:hover {
    color: var(--tp-ink); border-color: var(--tp-border-strong);
  }
  .tp-external-node-badge svg { flex-shrink: 0; opacity: 0.78; }
  .tp-direct-node-badge {
    color: #93C5FD;
    background: rgba(59, 130, 246, 0.14);
    border-color: rgba(59, 130, 246, 0.28);
  }
  .tp-direct-node-badge:hover {
    color: #BFDBFE;
    border-color: rgba(59, 130, 246, 0.48);
  }
  html[data-theme="light"] .tp-direct-node-badge {
    color: #1D4ED8;
    background: rgba(37, 99, 235, 0.08);
    border-color: rgba(37, 99, 235, 0.24);
  }
  html[data-theme="light"] .tp-direct-node-badge:hover {
    color: #1E40AF;
    border-color: rgba(37, 99, 235, 0.42);
  }
  .tp-external-cover-fallback {
    display: flex; align-items: center; justify-content: center;
    padding: 0.35rem; text-align: center; text-decoration: none;
    background: linear-gradient(155deg, rgba(30, 41, 59, 0.92), rgba(15, 23, 42, 0.96));
    color: #CBD5E1; font-size: 0.64rem; font-weight: 650; line-height: 1.28;
    word-break: break-word; overflow: hidden;
  }
  html[data-theme="light"] .tp-external-cover-fallback {
    background: linear-gradient(155deg, #E2E8F0, #CBD5E1);
    color: #334155;
  }
  .tp-settings-ext-row {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.55rem;
    font-size: 0.8rem; color: var(--tp-ink-secondary); line-height: 1.5;
  }

  @media (max-width: 860px) {
    .tp-ext-nodes-card { padding: 0.8rem 0.9rem; }
    .tp-ext-nodes-card.is-collapsed { padding: 0.62rem 0.9rem; }
  }
`;
