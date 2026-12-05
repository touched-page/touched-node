export const WORK_EDIT_MERGE_CSS = `
  [data-work-merge][hidden],
  .pn-merge-region:empty,
  .pn-merge-region [hidden],
  .pn-merge-dialog [hidden] { display: none !important; }
  .pn-merge-region { display: grid; gap: 0.5rem; margin-top: 1.15rem; padding-top: 1rem; border-top: 1px solid var(--tp-border); }
  .pn-merge-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .pn-merge-head [data-merge-search] { margin-inline-start: auto; }
  .pn-merge-suggestions:has([data-merge-suggestion]) {
    padding: 0.65rem 0.75rem;
    border-radius: 0.65rem;
    background: var(--tp-bg-inset);
  }
  .pn-merge-suggestions h3, .pn-merge-dialog p { margin: 0; }
  .pn-merge-row {
    display: flex; align-items: center; justify-content: space-between;
    gap: 0.6rem; padding-block: 0.5rem;
  }
  .pn-merge-row + .pn-merge-row { border-top: 1px solid var(--tp-border); }
  .pn-merge-row:last-child { padding-bottom: 0; }
  .pn-merge-entry {
    display: flex; align-items: center; gap: 0.55rem;
    min-width: 0; text-align: start;
  }
  .pn-merge-cover {
    display: block; flex: 0 0 28px; height: 42px;
    border-radius: 4px; overflow: hidden; background: var(--tp-bg-inset);
  }
  .pn-merge-cover img { display: block; width: 100%; height: 100%; object-fit: contain; }
  .pn-merge-cover.is-blurred img { filter: blur(8px); }
  .pn-merge-entry-text { display: grid; min-width: 0; gap: 0.12rem; overflow-wrap: anywhere; }
  .pn-merge-entry-text strong { font-size: 0.88rem; color: var(--tp-ink); }
  .pn-merge-entry-text small, .pn-merge-note, .pn-merge-side {
    font-size: 0.79rem; line-height: 1.45; color: var(--tp-ink-secondary);
  }
  .pn-merge-note { margin: 0; }
  .pn-merge-same-ns-hint {
    margin: 0; padding: 0.52rem 0.72rem; border-radius: 9px;
    font-size: 0.8rem; line-height: 1.5;
    background: var(--tp-amber-soft); color: var(--tp-amber);
    border: 1px solid rgba(245, 158, 11, 0.28);
  }
  html[data-theme="light"] .pn-merge-same-ns-hint {
    background: #FFFBEB; color: #92400E; border-color: rgba(180, 83, 9, 0.24);
  }
  .pn-merge-actions, .pn-source-row-actions {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.35rem;
  }
  .pn-merge-actions button, .pn-source-row-actions button {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    min-height: var(--tp-ctrl-sm, 32px); line-height: 1; white-space: nowrap;
  }
  .pn-merge-actions button, .pn-source-split-btn { font-size: 0.78rem; }
  .pn-source-row-actions { flex-shrink: 0; }
  .pn-source-pending-badge {
    font-variant-numeric: tabular-nums;
  }
  .pn-source-row-actions .pn-source-withdraw-btn {
    position: relative; box-sizing: border-box;
    width: var(--tp-ctrl-xs, 28px); height: var(--tp-ctrl-xs, 28px);
    min-width: var(--tp-ctrl-xs, 28px); min-height: var(--tp-ctrl-xs, 28px);
    padding: 0; border-radius: 7px; flex-shrink: 0;
    border: 1px solid var(--tp-border-strong); background: transparent;
    color: var(--tp-ink-secondary); cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .pn-source-row-actions .pn-source-withdraw-btn:hover:not(:disabled) {
    border-color: rgba(244, 63, 94, 0.44); background: rgba(244, 63, 94, 0.12); color: var(--tp-rose-ink);
  }
  .pn-source-row-actions .pn-source-withdraw-btn:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: 2px; }
  .pn-source-row-actions .pn-source-withdraw-btn:disabled { opacity: 0.5; cursor: progress; }
  html[data-theme="light"] .pn-source-row-actions .pn-source-withdraw-btn {
    background: #FFFFFF; border-color: rgba(15, 23, 42, 0.15); color: #64748B;
  }
  html[data-theme="light"] .pn-source-row-actions .pn-source-withdraw-btn:hover:not(:disabled) {
    background: rgba(225, 29, 72, 0.08); border-color: rgba(225, 29, 72, 0.36); color: #BE123C;
  }
  .pn-source-row-actions .pn-source-unlink-btn,
  .pn-source-row-actions .tp-source-refresh-btn {
    position: relative; box-sizing: border-box;
    width: var(--tp-ctrl-sm, 32px); height: var(--tp-ctrl-sm, 32px);
    min-width: var(--tp-ctrl-sm, 32px); min-height: var(--tp-ctrl-sm, 32px);
    padding: 0; border-radius: 8px; flex-shrink: 0;
  }
  .pn-source-row-actions .tp-source-refresh-btn {
    border: 1px solid var(--tp-border-strong); background: transparent;
    color: var(--tp-ink-secondary); cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .pn-source-row-actions .tp-source-refresh-btn:hover:not(:disabled) {
    border-color: var(--tp-border-strong); background: var(--tp-bg-inset); color: var(--tp-ink);
  }
  .pn-source-row-actions .tp-source-refresh-btn:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: 2px; }
  .pn-source-row-actions .tp-source-refresh-btn:disabled { opacity: 0.55; cursor: wait; }
  html[data-theme="light"] .pn-source-row-actions .tp-source-refresh-btn {
    background: #FFFFFF; border-color: rgba(15, 23, 42, 0.15); color: #475569;
  }
  html[data-theme="light"] .pn-source-row-actions .tp-source-refresh-btn:hover:not(:disabled) {
    background: #F8FAFC; border-color: rgba(15, 23, 42, 0.28); color: #0F172A;
  }
  @keyframes tp-source-spin {
    to { transform: rotate(360deg); }
  }
  .tp-source-refresh-btn.is-loading svg { animation: tp-source-spin 0.8s linear infinite; }
  @media (prefers-reduced-motion: reduce) {
    .tp-source-refresh-btn.is-loading svg { animation: none; }
  }
  .pn-merge-dialog { width: min(38rem, calc(100% - 1.5rem)); box-sizing: border-box; }
  .pn-merge-dialog [data-merge-search-stage], .pn-merge-dialog [data-merge-confirm-stage],
  .pn-merge-dialog .pn-merge-reviews { display: grid; gap: 0.6rem; }
  .pn-merge-results:empty { display: none; }
  .pn-merge-results { display: grid; }
  .pn-merge-choices, .pn-merge-review-texts {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.45rem;
  }
  .pn-merge-entry-button {
    color: inherit; font: inherit; padding: 0.5rem;
    border: 0; border-radius: 0.45rem; background: transparent; cursor: pointer;
  }
  .pn-merge-results .pn-merge-entry-button + .pn-merge-entry-button { border-top: 1px solid var(--tp-border); }
  .pn-merge-entry-button:hover, .pn-merge-entry-button[aria-pressed="true"],
  .pn-merge-actions button[aria-pressed="true"] { background: var(--tp-accent-soft); }
  .pn-merge-entry-button[aria-pressed="true"], .pn-merge-actions button[aria-pressed="true"] {
    box-shadow: inset 0 0 0 1px var(--tp-accent);
  }
  .pn-merge-entry-button:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: -2px; }
  .pn-merge-side { font-family: var(--tp-font-mono); }
  .pn-merge-review-texts > div { min-width: 0; border-top: 1px solid var(--tp-border); padding: 0.35rem 0; }
  .pn-merge-review-text {
    color: var(--tp-ink-secondary); font-size: 0.84rem; max-height: 7em; overflow: auto;
    white-space: pre-wrap; overflow-wrap: anywhere;
  }
  @media (max-width: 600px) {
    .pn-merge-row { flex-wrap: wrap; }
    .pn-merge-row .pn-merge-entry { flex-basis: 100%; }
  }
  @media (max-width: 520px) {
    .pn-merge-choices, .pn-merge-review-texts { grid-template-columns: 1fr; }
    .pn-edit-source-row:has(.pn-source-row-actions) { flex-wrap: wrap; }
    .pn-source-row-actions { margin-inline-start: auto; }
  }

  /* Tab 3 Pending Consensus Proposals (.pn-edit-consensus-sec) */
  .pn-consensus-slot[hidden],
  .pn-consensus-disputed-pill[hidden] { display: none !important; }
  .pn-consensus-slot { margin-top: 1.15rem; }
  .pn-edit-consensus-sec { display: flex; flex-direction: column; gap: 0.45rem; }
  .pn-consensus-list {
    display: flex; flex-direction: column;
    border-top: 1px solid var(--tp-border);
  }
  .pn-consensus-row {
    display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
    padding: 0.62rem 0.35rem; margin: 0 -0.35rem;
    border-bottom: 1px solid var(--tp-border); background: transparent;
    min-width: 0; transition: background 0.14s ease;
  }
  .pn-consensus-row:hover { background: rgba(96, 165, 250, 0.05); }
  html[data-theme="light"] .pn-consensus-row:hover { background: rgba(59, 130, 246, 0.04); }
  .pn-consensus-row-left {
    display: flex; align-items: center; gap: 0.65rem; min-width: 0; flex: 1 1 auto;
  }
  .pn-consensus-badge {
    width: 26px; height: 26px; padding: 0; border: none; background: transparent;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.24); flex-shrink: 0;
  }
  html[data-theme="light"] .pn-consensus-badge {
    box-shadow: 0 1px 4px rgba(15, 23, 42, 0.12);
  }
  .pn-consensus-badge .pn-source-icon { width: 26px; height: 26px; }
  .pn-consensus-meta {
    display: flex; flex-direction: column; gap: 0.16rem; min-width: 0;
  }
  .pn-consensus-title-line {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.38rem; min-width: 0;
  }
  .pn-consensus-title,
  .pn-consensus-title-link {
    font-size: 0.84rem; font-weight: 600; color: var(--tp-ink); line-height: 1.35;
    text-decoration: none; overflow-wrap: anywhere;
  }
  .pn-consensus-title-link:hover { color: var(--tp-accent); text-decoration: underline; text-underline-offset: 3px; }
  .pn-consensus-disputed-pill {
    display: inline-flex; align-items: center; height: 20px; padding: 0 0.45rem;
    border-radius: 999px; font-size: 0.7rem; font-weight: 600; line-height: 1; white-space: nowrap;
    background: var(--tp-amber-soft); color: var(--tp-amber);
  }
  html[data-theme="light"] .pn-consensus-disputed-pill {
    background: #FEF3C7; color: #B45309;
  }
  .pn-consensus-tally {
    font-size: 0.76rem; color: var(--tp-ink-secondary); line-height: 1.35;
    font-variant-numeric: tabular-nums;
  }
  .pn-consensus-actions {
    display: inline-flex; align-items: center; gap: 0.35rem; flex-shrink: 0;
  }
  .pn-consensus-btn,
  .tp-btn-outline.tp-btn-xs.pn-consensus-btn {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-xs, 28px); min-height: var(--tp-ctrl-xs, 28px);
    padding: 0 0.65rem; border-radius: 7px;
    border: 1px solid var(--tp-border-strong); background: transparent; color: var(--tp-ink-secondary);
    font-family: var(--tp-font-sans); font-size: 0.76rem; font-weight: 550;
    line-height: 1; white-space: nowrap; cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .pn-consensus-btn:hover:not(:disabled) {
    border-color: var(--tp-accent-border); background: var(--tp-bg-hover); color: var(--tp-ink);
  }
  .pn-consensus-btn:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: 2px; }
  .pn-consensus-btn:disabled { opacity: 0.55; cursor: wait; }
  .pn-consensus-btn[data-consensus-vote="yes"][aria-pressed="true"] {
    background: var(--tp-accent-soft); border-color: var(--tp-accent); color: var(--tp-accent); font-weight: 600;
  }
  .pn-consensus-btn[data-consensus-vote="no"][aria-pressed="true"] {
    background: rgba(244, 63, 94, 0.14); border-color: rgba(251, 113, 133, 0.55); color: #FDA4AF; font-weight: 600;
  }
  html[data-theme="light"] .pn-consensus-btn,
  html[data-theme="light"] .tp-btn-outline.tp-btn-xs.pn-consensus-btn {
    background: #FFFFFF; border-color: rgba(15, 23, 42, 0.15); color: #475569;
  }
  html[data-theme="light"] .pn-consensus-btn:hover:not(:disabled) {
    background: #F8FAFC; border-color: rgba(37, 99, 235, 0.36); color: #0F172A;
  }
  html[data-theme="light"] .pn-consensus-btn[data-consensus-vote="yes"][aria-pressed="true"] {
    background: rgba(37, 99, 235, 0.10); border-color: #2563EB; color: #1D4ED8;
  }
  html[data-theme="light"] .pn-consensus-btn[data-consensus-vote="no"][aria-pressed="true"] {
    background: rgba(225, 29, 72, 0.08); border-color: rgba(225, 29, 72, 0.42); color: #BE123C;
  }
  @media (max-width: 560px) {
    .pn-consensus-row { flex-wrap: wrap; gap: 0.5rem; }
    .pn-consensus-row-left { flex: 1 1 100%; }
    .pn-consensus-actions { margin-inline-start: auto; }
  }
`;
