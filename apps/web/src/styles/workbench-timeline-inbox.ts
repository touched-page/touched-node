export const WORKBENCH_TIMELINE_INBOX_CSS = `  /* Timeline & Media Panels */
  .pn-empty-stage {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    text-align: center; gap: 0.75rem; padding: 4.5rem 2rem; min-height: 360px;
  }
  .pn-empty-stage-title {
    font-size: 1.25rem; margin: 0; color: var(--tp-ink);
  }
  .pn-empty-stage-sub {
    max-width: 440px; margin: 0; font-size: 0.88rem; line-height: 1.65; color: var(--tp-ink-secondary);
  }
  .pn-empty-stage-actions {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.65rem; margin-top: 0.5rem;
  }
  .pn-edit-new-footprint {
    display: flex; flex-direction: column; gap: 0.65rem; padding: 1rem 0 1.25rem;
    border-bottom: 1px solid var(--tp-border);
  }
  .pn-edit-sec-head {
    display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0.5rem;
  }
  .pn-edit-sec-title {
    font-size: 0.92rem; font-weight: 700; color: var(--tp-ink); margin: 0;
  }
  .pn-edit-fp-grid {
    display: grid; grid-template-columns: minmax(0, 1fr) 160px; gap: 0.65rem; align-items: center;
  }
  .pn-fp-date-input {
    font-family: var(--tp-font-mono); font-size: 0.8rem; color-scheme: dark;
  }
  html[data-theme="light"] .pn-fp-date-input {
    color-scheme: light;
  }
  .pn-fp-composer-bar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.65rem; padding-top: 0.25rem;
  }
  .pn-edit-check {
    display: inline-flex; align-items: center; gap: 0.45rem; font-size: 0.83rem;
    color: var(--tp-ink-secondary); cursor: pointer; user-select: none; white-space: nowrap;
  }
  .pn-edit-check input[type="checkbox"] {
    width: 16px; height: 16px; accent-color: var(--tp-accent); cursor: pointer; margin: 0;
  }
  .pn-edit-timeline-sec {
    display: flex; flex-direction: column; gap: 0.75rem; padding: 1.15rem 0 0.5rem;
  }
  .pn-edit-timeline-sec .timeline-node {
    background: transparent; border: none; border-bottom: 1px solid var(--tp-border);
    border-radius: 0; box-shadow: none; padding: 0.75rem 0;
  }
  .pn-fp-node-head {
    display: flex; flex-wrap: nowrap; align-items: center; justify-content: space-between;
    gap: 0.5rem; margin-bottom: 0.3rem;
  }
  .pn-fp-node-head > .pill-bar {
    min-width: 0; flex: 1 1 auto; display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem;
  }
  .pn-fp-tier-pill {
    height: 20px; padding: 0 0.52rem; border-radius: 999px; font-size: 0.7rem; font-weight: 700;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .pn-fp-prog-text {
    font-size: 0.84rem; font-weight: 700; color: var(--tp-ink); line-height: 1.3;
  }
  .pn-fp-date-text {
    font-family: var(--tp-font-mono); font-size: 0.74rem; color: var(--tp-ink-muted); white-space: nowrap;
  }
  .pn-fp-node-actions {
    display: inline-flex; align-items: center; gap: 0.25rem; flex-shrink: 0;
  }
  .pn-fp-action-btn {
    width: 26px; height: 26px; padding: 0; border-radius: 6px;
    border: 1px solid var(--tp-border); background: transparent;
    color: var(--tp-ink-muted); font-family: var(--tp-font-sans);
    font-size: 0.72rem; font-weight: 600; display: inline-flex; align-items: center;
    justify-content: center; gap: 0; cursor: pointer; transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
  }
  .pn-fp-action-btn:hover {
    border-color: var(--tp-accent); background: var(--tp-bg-inset); color: var(--tp-ink);
  }
  .pn-fp-action-btn.is-danger:hover {
    border-color: rgba(244, 63, 94, 0.5); background: rgba(244, 63, 94, 0.12); color: #F43F5E;
  }
  .pn-edit-fp-content {
    font-size: 0.86rem; line-height: 1.6; color: var(--tp-ink-secondary);
  }
  .pn-edit-fp-content[hidden],
  .pn-fp-edit-box[hidden] {
    display: none !important;
  }
  .pn-fp-edit-box {
    display: flex; flex-direction: column; gap: 0.55rem; padding-top: 0.35rem;
  }
  .pn-fp-edit-actions {
    display: flex; align-items: center; justify-content: flex-end; gap: 0.5rem;
  }
  .pn-edit-media-top-row {
    display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 1rem 1.35rem; align-items: end;
  }
  .pn-edit-media-url-grid {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.9rem;
  }
  @media (max-width: 768px) {
    .pn-edit-media-top-row,
    .pn-edit-media-url-grid {
      grid-template-columns: 1fr;
    }
  }
  .pn-edit-inline-controls {
    display: flex; flex-wrap: nowrap; align-items: center; gap: 0.85rem; height: 34px;
  }
  .pn-edit-inline-controls > .pn-edit-select,
  .pn-edit-inline-controls > .tp-custom-select {
    width: 116px; max-width: 136px; flex: 0 0 116px; height: 34px;
  }

  /* Bottom Action Bar (.pn-edit-footer) */
  .pn-edit-footer {
    position: static; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 0.65rem;
    padding: 0.85rem 1.5rem 1.15rem; border-top: 1px solid var(--tp-border);
    background: transparent; border-radius: 0;
  }
  .pn-btn-danger,
  .tp-btn-outline.pn-btn-danger {
    margin-right: auto; color: var(--tp-rose-ink) !important;
    border-color: rgba(244, 63, 94, 0.36) !important; background: rgba(244, 63, 94, 0.06) !important;
  }
  .pn-edit-footer .pn-delete-work-btn,
  .pn-edit-footer .tp-btn-outline.pn-btn-danger.pn-delete-work-btn {
    margin-left: auto; margin-right: 0;
  }
  .pn-btn-danger:hover,
  .tp-btn-outline.pn-btn-danger:hover {
    background: rgba(244, 63, 94, 0.14) !important; border-color: rgba(244, 63, 94, 0.58) !important; color: var(--tp-rose-ink) !important;
  }

  /* Concise History View (/@handle?tab=library&view=history) */
  .pn-history-workbench {
    display: flex; flex-direction: column; gap: 0.75rem;
  }
  .pn-history-empty {
    padding: 3rem 1.5rem; text-align: center; font-size: 0.86rem; color: var(--tp-ink-muted);
    border-radius: 14px; border: 1px solid var(--tp-border); background: var(--tp-bg-card);
  }
  .pn-history-list {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 0.85rem;
  }
  .pn-history-row {
    display: grid; grid-template-columns: 56px minmax(0, 1fr); gap: 0.85rem;
    align-items: start; padding: 0.85rem 0.95rem; border-radius: 12px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-card);
    box-shadow: var(--tp-shadow); transition: border-color 0.15s ease, transform 0.15s ease;
  }
  .pn-history-row:hover {
    border-color: var(--tp-border-strong);
  }
  .pn-history-cover {
    width: 56px; height: 84px; border-radius: 7px; overflow: hidden;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset);
    display: block; flex-shrink: 0;
  }
  .pn-history-cover img {
    width: 100%; height: 100%; object-fit: cover; display: block;
  }
  .pn-history-main {
    display: flex; flex-direction: column; gap: 0.3rem; min-width: 0;
  }
  .pn-history-top {
    display: flex; align-items: flex-start; justify-content: space-between; gap: 0.5rem; min-width: 0;
  }
  .pn-history-head {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; min-width: 0;
  }
  .pn-history-title {
    font-size: 0.94rem; font-weight: 700; color: var(--tp-ink); text-decoration: none;
    line-height: 1.35; word-break: break-word;
  }
  .pn-history-title:hover {
    color: var(--tp-accent);
  }
  .pn-history-status {
    font-size: 0.75rem; color: var(--tp-ink-secondary);
  }
  .pn-history-head .np-ruby-badge {
    padding: 0.1rem 0.46rem; border-radius: 5px; font-size: 0.68rem; font-weight: 700;
    background: var(--tp-tier-5-badge-bg); color: var(--tp-tier-5-badge-ink); border: 1px solid var(--tp-tier-5-badge-border);
  }
  .pn-history-head .np-ruby-badge[data-tier="4"] { background: var(--tp-tier-4-badge-bg); color: var(--tp-tier-4-badge-ink); border-color: var(--tp-tier-4-badge-border); }
  .pn-history-head .np-ruby-badge[data-tier="3"] { background: var(--tp-tier-3-badge-bg); color: var(--tp-tier-3-badge-ink); border-color: var(--tp-tier-3-badge-border); }
  .pn-history-head .np-ruby-badge[data-tier="2"] { background: var(--tp-tier-2-badge-bg); color: var(--tp-tier-2-badge-ink); border-color: var(--tp-tier-2-badge-border); }
  .pn-history-head .np-ruby-badge[data-tier="1"] { background: var(--tp-tier-1-badge-bg); color: var(--tp-tier-1-badge-ink); border-color: var(--tp-tier-1-badge-border); }
  .pn-history-head .np-ruby-badge[data-tier="ready"] {
    background: var(--tp-accent-soft); color: var(--tp-accent); border-color: var(--tp-accent-border);
  }
  .pn-history-head .pn-meta-pill {
    background: var(--tp-bg-inset); border-color: var(--tp-border-strong); color: var(--tp-ink-secondary);
    font-size: 0.68rem; padding: 0.08rem 0.45rem;
  }
  .pn-history-date {
    font-family: var(--tp-font-mono); font-size: 0.72rem; color: var(--tp-ink-muted);
    white-space: nowrap;
  }
  .pn-history-note {
    margin: 0.1rem 0 0; font-size: 0.8rem; line-height: 1.5; color: var(--tp-ink-secondary);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .pn-history-note:empty {
    display: none;
  }
  .pn-history-actions {
    display: inline-flex; align-items: center; gap: 0.35rem; flex-shrink: 0;
  }
  .pn-history-actions .pn-mob-edit-trigger,
  .pn-history-restore-btn {
    padding: 0; cursor: pointer; width: 26px; height: 26px; border-radius: 6px; border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-inset); color: var(--tp-ink-secondary);
    display: inline-flex; align-items: center; justify-content: center; text-decoration: none;
    transition: border-color 0.15s ease, color 0.15s ease;
  }
  .pn-history-actions .pn-mob-edit-trigger:hover,
  .pn-history-restore-btn:hover {
    border-color: var(--tp-accent); color: var(--tp-accent);
  }
`;
