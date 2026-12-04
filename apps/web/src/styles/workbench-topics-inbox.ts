import { WORKBENCH_TIMELINE_INBOX_CSS } from './workbench-timeline-inbox';

export const WORKBENCH_TOPICS_INBOX_CSS = `  /* Custom Theme List Curation Studio (/@handle/topics/new & /@handle/topics/:id/edit) */
  .pn-topic-studio-layout {
    display: grid; grid-template-columns: 310px minmax(0, 1fr); grid-template-rows: auto auto 1fr; gap: 0.85rem 2rem; align-items: start;
  }
  .pn-topic-studio-sidebar {
    grid-column: 1; grid-row: 1 / span 3;
    position: sticky; top: 82px; display: flex; flex-direction: column; gap: 1.05rem;
    padding: 1.15rem; border-radius: 16px; background: var(--tp-bg-card);
    border: 1px solid var(--tp-border); box-shadow: var(--tp-shadow);
  }
  .pn-topic-collage-wrap {
    position: relative; display: flex; flex-direction: column;
  }
  .pn-topic-collage {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.5rem;
  }
  .pn-topic-collage-slot {
    position: relative; aspect-ratio: 2 / 3; border-radius: 9px; overflow: hidden;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border-strong);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.28); isolation: isolate;
  }
  .pn-topic-collage-slot img {
    width: 100%; height: 100%; object-fit: cover; display: block;
  }
  .pn-topic-collage-slot.is-empty {
    background: linear-gradient(145deg, #1A1A20 0%, #121216 100%);
    border: 1px solid var(--tp-border); box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.28);
  }
  html[data-theme="light"] .pn-topic-collage-slot.is-empty {
    background: linear-gradient(145deg, var(--tp-bg-inset) 0%, rgba(226, 232, 240, 0.65) 100%);
    box-shadow: inset 0 1px 4px rgba(15, 23, 42, 0.06);
  }
  .pn-topic-count-pill {
    position: absolute; right: 0.55rem; bottom: 0.55rem; z-index: 3;
    padding: 0.22rem 0.65rem; border-radius: 999px;
    background: rgba(9, 9, 11, 0.86); color: #F4F4F5;
    border: 1px solid rgba(255, 255, 255, 0.16);
    font-family: var(--tp-font-mono); font-size: 0.74rem; font-weight: 700;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
  }
  html[data-theme="light"] .pn-topic-count-pill {
    background: rgba(255, 255, 255, 0.92); color: var(--tp-ink);
    border-color: rgba(15, 23, 42, 0.14); box-shadow: 0 4px 12px rgba(15, 23, 42, 0.14);
  }
  .pn-topic-studio-fields {
    display: flex; flex-direction: column; gap: 0.85rem;
  }
  .pn-topic-studio-fields .pn-edit-field {
    padding: 0; border-bottom: none; gap: 0.4rem;
  }
  .pn-topic-tier-labels-field {
    padding-top: 0.75rem !important; border-top: 1px solid var(--tp-border) !important;
    gap: 0.55rem !important;
  }
  .pn-topic-tier-labels-head {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.4rem;
  }
  .pn-tier-preset-pills {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.28rem;
  }
  .pn-tier-preset-pill {
    height: 24px; padding: 0 0.52rem; border-radius: 999px;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary); font-family: var(--tp-font-sans);
    font-size: 0.7rem; font-weight: 600; cursor: pointer; white-space: nowrap;
    transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
  }
  .pn-tier-preset-pill:hover {
    border-color: var(--tp-accent); color: var(--tp-accent); background: var(--tp-accent-soft);
  }
  .pn-tier-label-edit-list {
    display: flex; flex-direction: column; gap: 0.38rem;
  }
  .pn-tier-label-edit-row {
    display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 0.45rem; align-items: center;
  }
  .pn-tier-dot {
    width: 26px; height: 26px; border-radius: 7px;
    display: inline-flex; align-items: center; justify-content: center;
    font-family: var(--tp-font-mono); font-size: 0.72rem; font-weight: 800;
    color: #FFFFFF; background: var(--tp-tier-5-bg);
    flex-shrink: 0;
  }
  .pn-tier-dot[data-tier="4"] { background: var(--tp-tier-4-bg); }
  .pn-tier-dot[data-tier="3"] { background: var(--tp-tier-3-bg); }
  .pn-tier-dot[data-tier="2"] { background: var(--tp-tier-2-bg); }
  .pn-tier-dot[data-tier="1"] { background: var(--tp-tier-1-bg); }
  .pn-tier-label-input {
    height: 30px; padding: 0 0.62rem; font-size: 0.79rem; border-radius: 7px;
  }
  .pn-topic-card-bar {
    grid-column: 2; grid-row: 1;
    display: flex; flex-wrap: nowrap; align-items: center; justify-content: flex-end; gap: 0.55rem;
    padding: 0 0 0.72rem; border-bottom: 1px solid var(--tp-border);
  }
  .pn-topic-card-bar .pn-topic-card-tabs {
    display: none;
  }
  .pn-topic-tab-count {
    font-family: var(--tp-font-mono); font-size: 0.72rem; font-weight: 600;
    color: var(--tp-ink-muted); font-variant-numeric: tabular-nums;
  }
  .pn-edit-card-tab.is-active .pn-topic-tab-count {
    color: var(--tp-accent);
  }
  .pn-topic-card-bar-actions {
    display: inline-flex; flex-wrap: nowrap; align-items: center; gap: 0.5rem; margin-left: auto;
  }
  .pn-topic-card-bar-actions .pn-topic-save-rank-btn {
    order: 1; height: var(--tp-ctrl-sm, 32px); padding: 0 0.85rem; border-radius: 9px; font-size: 0.8rem; white-space: nowrap;
  }
  .pn-topic-card-bar-actions .pn-topic-save-only-btn {
    order: 2; height: var(--tp-ctrl-sm, 32px); padding: 0 0.95rem; border-radius: 9px; font-size: 0.8rem; white-space: nowrap;
  }
  .pn-topic-card-bar-actions .tp-btn-sm.pn-topic-save-rank-btn,
  .pn-topic-card-bar-actions .tp-btn-sm.pn-topic-save-only-btn {
    font-size: 0.8rem;
  }
  .pn-topic-edit-footer {
    grid-column: 2; grid-row: 3;
    padding: 0.9rem 0 0.25rem;
  }

  .pn-topic-studio-main {
    grid-column: 2; grid-row: 2;
    display: flex; flex-direction: column; gap: 1.15rem; min-width: 0;
  }
  .pn-topic-picker-head {
    display: flex; flex-direction: column; gap: 0.85rem;
    padding-bottom: 0.9rem; border-bottom: 1px solid var(--tp-border);
  }
  .pn-topic-picker-titles {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 0.75rem;
  }
  .pn-topic-picker-title {
    font-size: 1.02rem; font-weight: 700; color: var(--tp-ink); margin: 0;
  }
  .pn-topic-picker-sub {
    font-size: 0.78rem; color: var(--tp-ink-secondary); margin: 0;
  }
  .pn-topic-picker-controls {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem;
  }
  .pn-edit-input.pn-topic-search-input,
  .pn-topic-search-input {
    box-sizing: border-box; flex: 1 1 210px; max-width: 280px; height: var(--tp-ctrl-sm, 32px); padding: 0 0.75rem;
    font-size: 0.82rem; border-radius: 8px;
  }
  .pn-topic-filter-pills {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem;
  }
  .pn-topic-filter-pill {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-sm, 32px); padding: 0 0.72rem; border-radius: 999px; line-height: 1;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary); font-family: var(--tp-font-sans);
    font-size: 0.76rem; font-weight: 600; cursor: pointer; white-space: nowrap;
    transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
  }
  .pn-topic-filter-pill:hover {
    border-color: var(--tp-accent); color: var(--tp-ink);
  }
  .pn-topic-filter-pill.is-active {
    background: var(--tp-accent-soft); border-color: var(--tp-accent);
    color: var(--tp-accent); font-weight: 700;
  }

  .pn-topic-work-grid {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
    gap: 0.75rem; align-items: start;
  }
  .pn-topic-work-card {
    display: flex; flex-direction: column; gap: 0.65rem;
    padding: 0.75rem 0.85rem; border-radius: 12px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-card);
    box-shadow: var(--tp-shadow); min-width: 0;
    transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
  }
  .pn-topic-work-card:hover {
    border-color: var(--tp-border-strong);
  }
  .pn-topic-work-card.is-selected,
  .pn-topic-work-card:has(input[type="checkbox"]:checked) {
    border-color: var(--tp-accent);
    background: linear-gradient(180deg, var(--tp-accent-soft) 0%, var(--tp-bg-elevated) 100%);
  }
  .pn-topic-work-card:has(.tp-custom-select.is-open) {
    position: relative; z-index: 40;
  }
  .pn-topic-work-card-head {
    position: relative; display: grid; grid-template-columns: 48px minmax(0, 1fr) auto;
    gap: 0.75rem; align-items: center; cursor: pointer; user-select: none; min-width: 0;
  }
  .pn-topic-work-thumb {
    position: relative; width: 48px; height: 72px; border-radius: 6px; overflow: hidden;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border-strong);
    display: block; flex-shrink: 0; isolation: isolate;
  }
  .pn-topic-work-thumb img {
    width: 100%; height: 100%; object-fit: cover; display: block;
  }
  .pn-topic-work-info {
    display: flex; flex-direction: column; gap: 0.32rem; min-width: 0;
  }
  .pn-topic-work-title {
    font-size: 0.9rem; font-weight: 700; color: var(--tp-ink); line-height: 1.35;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block;
  }
  .pn-topic-work-meta {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.38rem; min-width: 0;
  }
  .pn-topic-work-meta .np-ruby-badge {
    padding: 0.1rem 0.46rem; border-radius: 5px; font-size: 0.68rem; font-weight: 700;
    background: var(--tp-tier-5-badge-bg); color: var(--tp-tier-5-badge-ink); border: 1px solid var(--tp-tier-5-badge-border);
  }
  .pn-topic-work-meta .np-ruby-badge[data-tier="4"] { background: var(--tp-tier-4-badge-bg); color: var(--tp-tier-4-badge-ink); border-color: var(--tp-tier-4-badge-border); }
  .pn-topic-work-meta .np-ruby-badge[data-tier="3"] { background: var(--tp-tier-3-badge-bg); color: var(--tp-tier-3-badge-ink); border-color: var(--tp-tier-3-badge-border); }
  .pn-topic-work-meta .np-ruby-badge[data-tier="2"] { background: var(--tp-tier-2-badge-bg); color: var(--tp-tier-2-badge-ink); border-color: var(--tp-tier-2-badge-border); }
  .pn-topic-work-meta .np-ruby-badge[data-tier="1"] { background: var(--tp-tier-1-badge-bg); color: var(--tp-tier-1-badge-ink); border-color: var(--tp-tier-1-badge-border); }
  .pn-topic-work-meta .np-ruby-badge[data-tier="ready"] {
    background: var(--tp-accent-soft); color: var(--tp-accent); border-color: var(--tp-accent-border);
  }
  .pn-topic-work-cat {
    font-size: 0.73rem; color: var(--tp-ink-secondary); white-space: nowrap;
  }
  .pn-topic-work-status {
    font-size: 0.72rem; color: var(--tp-ink-muted);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 150px;
  }
  .pn-topic-work-card-head input[type="checkbox"] {
    position: absolute; opacity: 0; width: 1px; height: 1px; pointer-events: none;
  }
  .pn-topic-check-badge {
    width: 22px; height: 22px; border-radius: 7px;
    border: 1.5px solid var(--tp-border-strong); background: var(--tp-bg-inset);
    color: transparent; display: inline-flex; align-items: center; justify-content: center;
    flex-shrink: 0; transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
  }
  .pn-topic-work-card-head:hover .pn-topic-check-badge {
    border-color: var(--tp-accent);
  }
  .pn-topic-work-card.is-selected .pn-topic-check-badge,
  .pn-topic-work-card-head:has(input[type="checkbox"]:checked) .pn-topic-check-badge {
    background: var(--tp-accent); border-color: var(--tp-accent); color: #FFFFFF;
  }
  .pn-topic-work-card-curation {
    display: flex; align-items: center; padding-top: 0.55rem;
    border-top: 1px solid var(--tp-border);
  }
  .pn-topic-work-card:not(.is-selected):not(:has(input[type="checkbox"]:checked)) .pn-topic-work-card-curation {
    display: none !important;
  }
  .pn-topic-work-card-curation .pn-edit-input {
    height: 34px; padding: 0 0.65rem; font-size: 0.8rem; border-radius: 8px;
  }

${WORKBENCH_TIMELINE_INBOX_CSS}
  .pn-edit-footer.pn-topic-edit-footer {
    grid-column: 2; grid-row: 3;
    padding: 0.85rem 0 0.25rem;
  }`;
