export const WORKBENCH_FULL_PAGE_EDITOR_CSS = `  /* Media Library Full-Page Work Editor (/@handle/works/:id/edit) */
  .pn-edit-shell {
    max-width: 1120px; margin: 0 auto; padding: 0 0 2.5rem;
    display: flex; flex-direction: column; gap: 1.5rem;
  }
  .pn-edit-card-bar {
    display: flex; flex-wrap: nowrap; align-items: center; justify-content: space-between;
    gap: 0.75rem; padding: 0.85rem 1.5rem; border-bottom: 1px solid var(--tp-border);
  }
  .pn-edit-card-bar-left { display: flex; align-items: center; gap: 0.6rem; min-width: 0; }
  .pn-edit-card-bar-right { display: inline-flex; align-items: center; gap: 0.55rem; flex-shrink: 0; }
  .pn-edit-card-title {
    margin: 0; font-family: var(--tp-font-sans); font-size: 1rem; font-weight: 700;
    letter-spacing: -0.01em; line-height: 1.25; color: var(--tp-ink); white-space: nowrap;
  }
  .pn-edit-card-title > [data-work-edit-title-for][hidden] { display: none !important; }
  .pn-edit-shell .tp-link-muted:hover { color: var(--tp-accent); }
  .pn-edit-shell .tp-link-muted {
    font-size: 0.8rem; font-weight: 600; color: var(--tp-ink-secondary);
    text-decoration: none; display: inline-flex; align-items: center; gap: 0.2rem;
    white-space: nowrap; transition: color 0.15s ease;
  }
  .pn-edit-shell .tp-custom-select-form .tp-select-trigger { height: 34px; padding: 0 0.72rem; border-radius: 8px; font-size: 0.82rem; }
  .pn-edit-heading { font-size: 1.15rem; margin: 0; line-height: 1.25; color: var(--tp-ink); }
  .pn-edit-layout { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 2rem; align-items: start; }
  .pn-edit-sidebar {
    position: sticky; top: 82px; display: flex; flex-direction: column; gap: 0.85rem;
    padding: 1rem; border-radius: 16px; background: var(--tp-bg-card);
    border: 1px solid var(--tp-border); box-shadow: var(--tp-shadow);
  }
  .pn-edit-poster-wrap {
    width: 100%; aspect-ratio: 2 / 3; border-radius: 10px; overflow: hidden;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border-strong);
    box-shadow: 0 12px 28px rgba(0, 0, 0, 0.36);
  }
  a.pn-edit-poster-wrap {
    display: block; transition: border-color 0.16s ease, transform 0.16s ease;
  }
  a.pn-edit-poster-wrap:hover {
    border-color: var(--tp-accent); transform: translateY(-1px);
  }
  .pn-edit-poster-wrap img {
    width: 100%; height: 100%; object-fit: cover; display: block;
  }
  .pn-edit-sidebar-info {
    display: flex; flex-direction: column; gap: 0.45rem; min-width: 0;
  }
  .pn-edit-work-title {
    font-size: 1.08rem; line-height: 1.35; margin: 0; color: var(--tp-ink);
    word-break: break-word;
  }
  .pn-edit-title-link {
    color: inherit; text-decoration: none; display: inline-flex; align-items: baseline; gap: 0.26rem;
    max-width: 100%; transition: color 0.15s ease;
  }
  .pn-edit-title-link:hover {
    color: var(--tp-accent);
  }
  .pn-edit-title-ext-icon {
    flex-shrink: 0; color: var(--tp-ink-muted); transform: translateY(2px);
    transition: color 0.15s ease, transform 0.15s ease;
  }
  .pn-edit-title-link:hover .pn-edit-title-ext-icon {
    color: var(--tp-accent); transform: translate(1px, 0);
  }
  .pn-edit-work-sub {
    font-size: 0.78rem; line-height: 1.45; color: var(--tp-ink-secondary);
  }
  .pn-edit-live-badges {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; margin-top: 0.15rem;
  }
  #pn-edit-tier-preview {
    min-width: 2.25rem; height: 22px; padding: 0 0.62rem; border-radius: 999px; font-size: 0.72rem; font-weight: 700;
    display: inline-flex; align-items: center; justify-content: center; white-space: nowrap;
    background: var(--tp-tier-5-badge-bg); color: var(--tp-tier-5-badge-ink);
    border: 1px solid var(--tp-tier-5-badge-border);
  }
  #pn-edit-tier-preview[data-tier="4"] { background: var(--tp-tier-4-badge-bg); color: var(--tp-tier-4-badge-ink); border-color: var(--tp-tier-4-badge-border); }
  #pn-edit-tier-preview[data-tier="3"] { background: var(--tp-tier-3-badge-bg); color: var(--tp-tier-3-badge-ink); border-color: var(--tp-tier-3-badge-border); }
  #pn-edit-tier-preview[data-tier="2"] { background: var(--tp-tier-2-badge-bg); color: var(--tp-tier-2-badge-ink); border-color: var(--tp-tier-2-badge-border); }
  #pn-edit-tier-preview[data-tier="1"] { background: var(--tp-tier-1-badge-bg); color: var(--tp-tier-1-badge-ink); border-color: var(--tp-tier-1-badge-border); }
  #pn-edit-tier-preview[data-tier="ready"] { background: var(--tp-accent-soft); color: var(--tp-accent); border-color: var(--tp-accent-border); box-shadow: none; }
  html[data-theme="light"] #pn-edit-tier-preview[data-tier="ready"] { color: #1D4ED8; box-shadow: none; }
  #pn-edit-tier-preview[data-tier="archive"] { background: var(--tp-bg-inset); color: var(--tp-ink-secondary); border-color: var(--tp-border-strong); box-shadow: none; }
  .pn-edit-sidebar .pn-meta-pill {
    height: 22px; padding: 0 0.6rem; border-radius: 999px; font-size: 0.72rem;
    display: inline-flex; align-items: center;
    background: var(--tp-bg-inset); border-color: var(--tp-border-strong); color: var(--tp-ink);
  }
  .pn-edit-sidebar-sources {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; padding-top: 0.35rem;
  }

  .pn-edit-main {
    display: flex; flex-direction: column; min-width: 0;
    background: var(--tp-bg-card); border: 1px solid var(--tp-border);
    border-radius: 18px; box-shadow: var(--tp-shadow); overflow: visible;
  }
  .pn-edit-saved-toast {
    box-sizing: border-box;
    display: inline-flex; align-items: center; gap: 0.3rem;
    height: var(--tp-ctrl-xs); padding: 0 0.65rem; border-radius: 999px;
    background: rgba(16, 185, 129, 0.16); border: 1px solid rgba(16, 185, 129, 0.4);
    color: #34D399; font-size: 0.76rem; font-weight: 600; line-height: 1;
  }
  html[data-theme="light"] .pn-edit-saved-toast {
    background: rgba(5, 150, 105, 0.12); color: #059669;
  }
  .pn-edit-saved-toast[hidden],
  .pn-edit-dirty-hint[hidden],
  .pn-save-dirty-dot[hidden],
  .pn-edit-footer[hidden],
  .pn-confirm-actions [hidden] {
    display: none !important;
  }
  .pn-edit-dirty-hint {
    margin-right: 0; font-size: 0.78rem; font-weight: 600; color: #F59E0B;
    display: inline-flex; align-items: center; gap: 0.3rem; white-space: nowrap;
  }
  html[data-theme="light"] .pn-edit-dirty-hint {
    color: #B45309;
  }
  .pn-delete-work-btn,
  .tp-btn-outline.pn-delete-work-btn {
    margin-left: auto; margin-right: 0; font-size: 0.8rem; padding: 0 0.85rem; height: var(--tp-ctrl-sm); white-space: nowrap;
  }
  .pn-edit-save-btn,
  .tp-btn-solid.tp-btn-sm.pn-edit-save-btn {
    height: var(--tp-ctrl-sm); padding: 0 0.95rem; border-radius: 9px; font-size: 0.8rem; white-space: nowrap; flex-shrink: 0;
  }
  .pn-save-dirty-dot {
    width: 6px; height: 6px; border-radius: 50%; background: #FBBF24;
    box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.28); flex-shrink: 0;
  }
  .pn-confirm-desc {
    margin: 0; font-size: 0.86rem; line-height: 1.6; color: var(--tp-ink-secondary);
  }
  .pn-confirm-actions {
    display: flex; flex-direction: row; flex-wrap: wrap; align-items: center; justify-content: flex-end;
    gap: 0.6rem; margin-top: 0.4rem;
  }
  .pn-confirm-actions button {
    outline: none;
  }
  .pn-confirm-actions button:focus-visible {
    box-shadow: 0 0 0 2px rgba(96, 165, 250, 0.45);
  }
  .pn-confirm-actions .pn-btn-danger {
    margin-right: 0;
  }
  .pn-btn-danger-solid {
    background: #E11D48 !important; border-color: #BE123C !important; color: #FFFFFF !important;
  }
  .pn-btn-danger-solid:hover {
    background: #BE123C !important;
  }

  .pn-edit-panel {
    display: flex; flex-direction: column; padding: 1.15rem 1.5rem 1.35rem;
  }
  .pn-edit-panel[hidden] {
    display: none !important;
  }
  .pn-edit-meta-cluster {
    display: flex; flex-direction: column; gap: 0.85rem;
  }
  .pn-edit-status-placement-row {
    display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0.95rem 1.35rem;
  }
  .pn-edit-status-col {
    flex: 1 1 240px; max-width: 380px;
  }
  .pn-edit-placement-col {
    flex: 0 0 auto;
  }
  .pn-edit-writing-sec {
    margin-top: 1rem; display: flex; flex-direction: column; gap: 0.65rem;
  }
  .pn-edit-visibility-row {
    margin-top: 1rem; padding-top: 0.85rem; border-top: 1px solid var(--tp-border);
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.65rem 1rem;
  }
  .pn-edit-topics-sec,
  .pn-edit-sources-sec {
    margin-top: 1.35rem; padding-top: 1.15rem; border-top: 1px solid var(--tp-border);
    display: flex; flex-direction: column; gap: 0.65rem;
  }
  .pn-edit-tag-cluster {
    display: flex; flex-direction: column; gap: 0.42rem;
  }
  .pn-edit-field {
    display: flex; flex-direction: column; gap: 0.38rem; padding: 0; border-bottom: none; min-width: 0;
  }
  .pn-edit-label {
    font-size: 0.78rem; font-weight: 700; color: var(--tp-ink-secondary); letter-spacing: 0.01em;
  }
  .pn-edit-hint {
    font-size: 0.74rem; color: var(--tp-ink-muted); margin-top: -0.15rem;
  }
  .pn-edit-aliases-list {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem 0.45rem;
    margin-top: 0.15rem;
  }
  .pn-edit-aliases-label {
    font-size: 0.72rem; font-weight: 600; color: var(--tp-ink-muted);
  }
  .pn-edit-alias-chip {
    display: inline-flex; align-items: center; gap: 0.3rem;
    padding: 0.12rem 0.48rem; border-radius: 6px;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border);
    font-size: 0.74rem; line-height: 1.4; color: var(--tp-ink-secondary);
    max-width: 100%; overflow-wrap: anywhere;
  }
  .pn-edit-alias-loc {
    font-family: var(--tp-font-mono); font-size: 0.64rem; font-weight: 700;
    letter-spacing: 0.03em; color: var(--tp-ink-muted); flex-shrink: 0;
  }
  .pn-edit-input,
  .pn-edit-textarea,
  .pn-edit-select {
    width: 100%; padding: 0.44rem 0.75rem; border-radius: 8px;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset);
    color: var(--tp-ink); font-family: var(--tp-font-sans); font-size: 0.84rem;
    outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .pn-edit-input,
  .pn-edit-select {
    height: 34px;
  }
  .pn-edit-textarea {
    resize: vertical; line-height: 1.65;
  }
  .pn-edit-note-canvas {
    min-height: 118px; padding: 0.78rem 0.96rem; font-size: 0.93rem; line-height: 1.65; border-radius: 11px;
  }
  .pn-edit-note-canvas[aria-invalid="true"] {
    border-color: rgba(244, 63, 94, 0.7); box-shadow: 0 0 0 3px rgba(244, 63, 94, 0.14);
  }
  .pn-edit-sec-label-group {
    display: inline-flex; align-items: baseline; gap: 0.55rem;
  }
  .tp-review-char-count {
    font-family: var(--tp-font-mono); font-size: 0.74rem; font-weight: 500;
    color: var(--tp-ink-muted); font-variant-numeric: tabular-nums; letter-spacing: 0.01em;
    transition: color 0.14s ease;
  }
  .tp-review-char-count.is-over {
    color: #F43F5E; font-weight: 700;
  }
  html[data-theme="light"] .tp-review-char-count.is-over {
    color: #BE123C;
  }
  .tp-review-char-count.is-quote-over {
    color: #F59E0B; font-weight: 600;
  }
  html[data-theme="light"] .tp-review-char-count.is-quote-over {
    color: #B45309;
  }
  .tp-review-quote-hint {
    margin: 0.15rem 0 0; font-size: 0.75rem; line-height: 1.48; color: #FBBF24;
  }
  html[data-theme="light"] .tp-review-quote-hint {
    color: #B45309;
  }
  .tp-review-quote-hint[hidden] {
    display: none !important;
  }
  .tp-write-post-bridge {
    font-size: 0.78rem; font-weight: 600; color: var(--tp-ink-secondary);
    text-decoration: none; display: inline-flex; align-items: center; gap: 0.2rem;
    white-space: nowrap; transition: color 0.15s ease;
  }
  .tp-write-post-bridge:hover {
    color: var(--tp-accent);
  }
  .tp-field-label-row {
    display: flex; align-items: baseline; justify-content: space-between; gap: 0.5rem;
  }
  .tp-writer-linked-work {
    font-size: 0.74rem; color: var(--tp-accent); background: var(--tp-accent-soft);
    border: 1px solid rgba(96, 165, 250, 0.26); border-radius: 999px; padding: 0.12rem 0.6rem;
  }
  .pn-edit-input:focus,
  .pn-edit-textarea:focus,
  .pn-edit-select:focus {
    border-color: var(--tp-accent); box-shadow: 0 0 0 3px var(--tp-accent-soft);
  }

  /* Compact Inline Rating Pill Bar (.pn-tier-radio-grid) & Segmented Control (.pn-placement-grid) */
  .pn-tier-radio-grid {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.38rem;
  }
  .pn-placement-grid,
  .pn-visibility-grid {
    display: inline-grid; grid-template-columns: 1fr 1fr; align-items: center; height: 34px; padding: 2px; border-radius: 8px;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border-strong); gap: 2px;
  }
  .pn-tier-choice {
    position: relative; display: inline-flex; align-items: center; justify-content: center;
    min-width: 48px; height: 32px; padding: 0 0.8rem; border-radius: 999px; border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-inset); color: var(--tp-ink-secondary); font-size: 0.8rem;
    font-weight: 600; cursor: pointer; user-select: none; white-space: nowrap; flex: 0 0 auto;
    transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
  }
  .pn-placement-grid .pn-tier-choice,
  .pn-visibility-grid .pn-tier-choice {
    min-width: 0; height: 28px; padding: 0 0.75rem; border-radius: 6px; border: none; background: transparent; font-size: 0.77rem;
  }
  html[data-theme="light"] .pn-placement-grid .pn-tier-choice.is-selected,
  html[data-theme="light"] .pn-placement-grid .pn-tier-choice:has(input:checked),
  html[data-theme="light"] .pn-visibility-grid .pn-tier-choice.is-selected,
  html[data-theme="light"] .pn-visibility-grid .pn-tier-choice:has(input:checked) {
    color: #1D4ED8;
  }
  .pn-tier-choice input[type="radio"] { position: absolute; opacity: 0; pointer-events: none; }
  .pn-tier-choice:hover { border-color: var(--tp-accent); color: var(--tp-ink); }
  .pn-tier-choice.is-selected, .pn-tier-choice:has(input:checked) {
    background: var(--tp-accent-soft); border-color: var(--tp-accent); color: var(--tp-accent); font-weight: 700;
  }
  .pn-tier-choice[data-tier="5"].is-selected, .pn-tier-choice[data-tier="5"]:has(input:checked) {
    background: var(--tp-tier-5-badge-bg); border-color: var(--tp-tier-5-badge-border); color: var(--tp-tier-5-badge-ink);
  }
  .pn-tier-choice[data-tier="4"].is-selected, .pn-tier-choice[data-tier="4"]:has(input:checked) {
    background: var(--tp-tier-4-badge-bg); border-color: var(--tp-tier-4-badge-border); color: var(--tp-tier-4-badge-ink);
  }
  .pn-tier-choice[data-tier="3"].is-selected, .pn-tier-choice[data-tier="3"]:has(input:checked) {
    background: var(--tp-tier-3-badge-bg); border-color: var(--tp-tier-3-badge-border); color: var(--tp-tier-3-badge-ink);
  }
  .pn-tier-choice[data-tier="2"].is-selected, .pn-tier-choice[data-tier="2"]:has(input:checked) {
    background: var(--tp-tier-2-badge-bg); border-color: var(--tp-tier-2-badge-border); color: var(--tp-tier-2-badge-ink);
  }
  .pn-tier-choice[data-tier="1"].is-selected, .pn-tier-choice[data-tier="1"]:has(input:checked) {
    background: var(--tp-tier-1-badge-bg); border-color: var(--tp-tier-1-badge-border); color: var(--tp-tier-1-badge-ink);
  }

  /* Custom Theme Lists Compact Rows (.pn-topic-edit-row) */
  .pn-topic-edit-list { display: flex; flex-direction: column; gap: 0.15rem; margin-top: 0.4rem; }
  .pn-topic-edit-row {
    display: grid; grid-template-columns: minmax(120px, auto) 112px minmax(0, 1fr) var(--tp-ctrl-sm, 32px);
    gap: 0.5rem; align-items: center; padding: 0.45rem 0;
    border: none; border-bottom: 1px solid var(--tp-border); border-radius: 0; background: transparent;
  }
  .pn-topic-edit-row:last-child { border-bottom: none; padding-bottom: 0.1rem; }
  .pn-topic-row-badge { display: inline-flex; align-items: center; min-width: 0; }
  .pn-topic-row-badge .badge-topic {
    display: inline-flex; align-items: center; height: 26px; padding: 0 0.65rem; border-radius: 999px;
    border: 1px solid rgba(96, 165, 250, 0.28); background: var(--tp-accent-soft);
    font-family: var(--tp-font-sans); font-size: 0.78rem; font-weight: 600; color: var(--tp-accent);
    text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;
  }
  html[data-theme="light"] .pn-topic-row-badge .badge-topic {
    color: #1D4ED8; border-color: rgba(37, 99, 235, 0.28); background: rgba(59, 130, 246, 0.1);
  }
  .pn-edit-shell .pn-topic-edit-row > .tp-custom-select .tp-select-trigger,
  .pn-topic-edit-row > select.pn-edit-select {
    box-sizing: border-box; height: var(--tp-ctrl-sm, 32px); padding: 0 0.55rem; border-radius: 7px; font-size: 0.78rem;
    background: var(--tp-bg-inset); border-color: var(--tp-border-strong);
  }
  .pn-topic-edit-row > input.pn-edit-input {
    box-sizing: border-box; height: var(--tp-ctrl-sm, 32px); padding: 0 0.62rem; border-radius: 7px; font-size: 0.8rem;
    background: var(--tp-bg-inset); border-color: var(--tp-border-strong);
  }
  .pn-topic-edit-row .pn-topic-remove-btn {
    box-sizing: border-box; width: var(--tp-ctrl-sm, 32px); height: var(--tp-ctrl-sm, 32px); padding: 0;
    display: inline-flex; align-items: center; justify-content: center;
    font-size: 0.95rem; line-height: 1; border-radius: 7px;
  }

  /* Multi-Platform Sources Management (.pn-edit-sources-sec) */
  .pn-sidebar-source-add-btn {
    box-sizing: border-box; width: 30px; height: 30px; padding: 0; border-radius: 50%;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary); display: inline-flex; align-items: center; justify-content: center;
    cursor: pointer; flex-shrink: 0;
    transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease, transform 0.15s ease;
  }
  .pn-sidebar-source-add-btn:hover {
    border-color: var(--tp-accent); color: var(--tp-accent); background: var(--tp-accent-soft);
    transform: translateY(-1px);
  }
  .pn-sidebar-source-add-btn:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 2px;
  }
  .pn-edit-sources-head {
    justify-content: flex-start; align-items: center; gap: 0.45rem;
  }
  .pn-sources-count {
    padding: 0.08rem 0.5rem; font-size: 0.75rem; line-height: 1.4; border-radius: 999px;
    font-variant-numeric: tabular-nums;
  }
  .pn-edit-sources-list {
    display: flex; flex-direction: column; border-top: 1px solid var(--tp-border);
  }
  .pn-edit-source-row {
    display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
    padding: 0.58rem 0.35rem; margin: 0 -0.35rem;
    border-bottom: 1px solid var(--tp-border); background: transparent;
    min-width: 0; transition: background 0.15s ease;
  }
  .pn-edit-source-row:hover {
    background: rgba(96, 165, 250, 0.06);
  }
  html[data-theme="light"] .pn-edit-source-row:hover {
    background: rgba(59, 130, 246, 0.05);
  }
  .pn-edit-source-row-left {
    display: flex; align-items: center; gap: 0.65rem; min-width: 0; flex: 1 1 auto;
  }
  .pn-edit-source-row .pn-source-pill {
    width: 26px; height: 26px; padding: 0; border: none; background: transparent;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.24); flex-shrink: 0;
  }
  .pn-edit-source-row .pn-source-icon {
    width: 26px; height: 26px;
  }
  .pn-edit-source-meta {
    display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.22rem 0.55rem; min-width: 0;
  }
  .pn-edit-source-name {
    font-size: 0.84rem; font-weight: 600; color: var(--tp-ink); line-height: 1.35; white-space: nowrap;
  }
  .pn-edit-source-meta .pn-source-id-link {
    font-family: var(--tp-font-mono); font-size: 0.78rem; font-weight: 500; color: var(--tp-ink-secondary);
    max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    text-underline-offset: 3px;
  }
  .pn-edit-source-meta .pn-source-id-link:hover {
    color: var(--tp-accent); text-decoration: underline;
  }
  .pn-source-unlink-btn {
    width: 32px; height: 32px; padding: 0; justify-content: center; flex-shrink: 0;
  }
  .pn-source-unlink-btn:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 2px;
  }
  .pn-source-unlink-btn:disabled {
    opacity: 0.5; cursor: progress;
  }
  .pn-source-link-composer {
    display: flex; align-items: center; gap: 0.55rem; margin-top: 0.25rem;
  }
  .pn-source-link-composer > .pn-edit-input {
    flex: 1 1 auto; min-width: 0; height: 36px;
  }
  .pn-source-link-composer > .pn-source-link-btn {
    flex-shrink: 0; height: 36px; padding: 0 0.95rem;
  }
  .pn-source-link-composer > .pn-source-link-btn:disabled {
    opacity: 0.65; cursor: wait;
  }
  .pn-source-feedback {
    margin: 0.15rem 0 0; padding: 0.48rem 0.75rem; border-radius: 8px;
    font-size: 0.8rem; font-weight: 500; line-height: 1.45;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset); color: var(--tp-ink-secondary);
  }
  .pn-source-feedback[hidden] {
    display: none !important;
  }
  .pn-source-feedback[data-tone="success"] {
    background: rgba(16, 185, 129, 0.12); border-color: rgba(16, 185, 129, 0.34); color: #34D399;
  }
  html[data-theme="light"] .pn-source-feedback[data-tone="success"] {
    background: rgba(5, 150, 105, 0.08); border-color: rgba(5, 150, 105, 0.28); color: #047857;
  }
  .pn-source-feedback[data-tone="info"] {
    background: rgba(59, 130, 246, 0.14); border-color: rgba(96, 165, 250, 0.34); color: #93C5FD;
  }
  html[data-theme="light"] .pn-source-feedback[data-tone="info"] {
    background: rgba(59, 130, 246, 0.08); border-color: rgba(59, 130, 246, 0.28); color: #1D4ED8;
  }
  .pn-source-feedback[data-tone="error"] {
    background: rgba(244, 63, 94, 0.12); border-color: rgba(244, 63, 94, 0.36); color: #FDA4AF;
  }
  html[data-theme="light"] .pn-source-feedback[data-tone="error"] {
    background: rgba(225, 29, 72, 0.08); border-color: rgba(225, 29, 72, 0.28); color: #BE123C;
  }
  @media (max-width: 520px) {
    .pn-source-link-composer {
      flex-direction: column; align-items: stretch; gap: 0.5rem;
    }
    .pn-source-link-composer > .pn-source-link-btn {
      width: 100%; height: 38px;
    }
    .pn-edit-source-meta {
      flex-direction: column; align-items: flex-start; gap: 0.12rem;
    }
  }
`;
