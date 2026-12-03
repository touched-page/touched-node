export const WORK_EDIT_MERGE_CSS = `
  [data-work-merge][hidden],
  .pn-merge-region:empty,
  .pn-merge-region [hidden],
  .pn-merge-dialog [hidden] { display: none !important; }
  .pn-merge-region { display: grid; gap: 0.5rem; margin-top: 1.05rem; }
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
  .pn-merge-actions, .pn-source-row-actions {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.35rem;
  }
  .pn-merge-actions button, .pn-source-row-actions button {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    min-height: var(--tp-ctrl-sm, 32px); line-height: 1; white-space: nowrap;
  }
  .pn-merge-actions button, .pn-source-split-btn { font-size: 0.78rem; }
  .pn-source-row-actions { flex-shrink: 0; }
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
`;
