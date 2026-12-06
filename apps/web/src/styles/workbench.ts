import { WORKBENCH_SIDEBAR_CSS } from './workbench-sidebar';
import { WORKBENCH_FILTER_POPOVER_CSS } from './workbench-filter-popover';
import { WORKBENCH_STAGE_CSS } from './workbench-stage';
import { WORKBENCH_EDITORS_CSS } from './workbench-editors';
import { WORKBENCH_TOPICS_INBOX_CSS } from './workbench-topics-inbox';
import { WORKBENCH_MOBILE_TOOLBAR_CSS } from './workbench-mobile-toolbar';
import { WORK_EDIT_MERGE_CSS } from './work-edit-merge';

const WORKBENCH_RESPONSIVE_CSS = `
  [data-inbox-status][hidden], [data-inbox-status]:empty {
    display: none !important;
  }
  .pn-edit-input-with-reset {
    position: relative; display: flex; align-items: center; width: 100%;
  }
  .pn-edit-input-with-reset > .pn-edit-input {
    padding-right: 2.5rem;
  }
  .pn-input-reset-btn {
    box-sizing: border-box;
    position: absolute; right: 2px; top: 50%; transform: translateY(-50%);
    width: var(--tp-ctrl-sm, 32px); height: var(--tp-ctrl-sm, 32px); min-width: var(--tp-ctrl-sm, 32px);
    padding: 0; border-radius: 7px; border: none; background: transparent; color: var(--tp-ink-muted);
    display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
    transition: color 0.14s ease, background 0.14s ease;
  }
  .pn-input-reset-btn svg {
    width: 14px; height: 14px; display: block; flex-shrink: 0;
  }
  .pn-input-reset-btn:hover,
  .pn-input-reset-btn:focus-visible {
    color: var(--tp-accent); background: var(--tp-accent-soft); outline: none;
  }
  .pn-input-reset-btn:focus-visible {
    box-shadow: inset 0 0 0 1.5px var(--tp-accent);
  }
  @media (max-width: 768px) {
    .pn-workbench {
      display: flex !important;
    }
    .pn-workbench:has(~ .pn-history-workbench:not([style*="display:none"]):not([style*="display: none"])),
    .pn-workbench:has(~ .tm-workbench[data-is-owner="false"]:not([style*="display:none"]):not([style*="display: none"])) {
      display: none !important;
    }
    .pn-edit-shell {
      gap: 0.45rem; padding: 0 0 calc(124px + env(safe-area-inset-bottom, 0px));
    }
    .pn-edit-card-bar {
      order: 1; flex-wrap: nowrap; align-items: center; justify-content: space-between;
      position: sticky; top: 0; z-index: 45; box-sizing: border-box; width: auto; align-self: stretch; gap: 0.45rem;
      margin: calc(-0.85rem - var(--tp-safe-top, env(safe-area-inset-top, 0px))) -0.75rem 0.2rem;
      padding: calc(0.48rem + var(--tp-safe-top, env(safe-area-inset-top, 0px))) 0.75rem 0.48rem;
      background: color-mix(in srgb, var(--tp-bg-solid) 95%, transparent);
      backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
      border-bottom: 1px solid var(--tp-border);
    }
    html[data-theme="light"] .pn-edit-card-bar {
      background: rgba(244, 245, 248, 0.96);
    }
    .pn-edit-card-bar-left {
      flex-wrap: nowrap; align-items: center; gap: 0.45rem; min-width: 0; flex: 1 1 auto;
    }
    .pn-edit-card-bar-right {
      gap: 0.36rem; min-width: 0; flex-shrink: 1;
    }
    .pn-edit-card-bar .pn-edit-dirty-hint {
      display: inline-block; max-width: 96px; min-width: 0;
      font-size: 0.72rem; font-weight: 600; line-height: 1.1;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      flex-shrink: 1;
    }
    .pn-edit-card-bar .pn-edit-save-btn,
    .pn-edit-card-bar .tp-btn-solid.tp-btn-sm.pn-edit-save-btn {
      padding: 0 0.78rem;
    }
    .pn-edit-layout {
      display: flex; flex-direction: column; align-items: stretch; gap: 0.25rem;
      width: 100%; min-width: 0;
    }
    .pn-edit-sidebar {
      order: 2; position: static; flex-direction: row; align-items: flex-start; gap: 0.75rem;
      width: 100%; max-width: 100%; box-sizing: border-box;
      padding: 0.1rem 0 0.55rem; border: none;
      border-radius: 0; background: transparent; box-shadow: none; min-width: 0;
    }
    .pn-edit-poster-wrap {
      width: 76px; height: 114px; flex-shrink: 0; border-radius: 8px;
    }
    .pn-edit-sidebar-info {
      gap: 0.25rem; flex: 1 1 0; min-width: 0; max-width: 100%;
    }
    .pn-edit-work-title {
      font-size: 1rem; line-height: 1.3; max-width: 100%;
    }
    .pn-edit-work-sub {
      font-size: 0.74rem; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .pn-edit-sidebar-sources {
      display: flex; flex-wrap: wrap; align-items: center; gap: 0.34rem;
      padding-top: 0.18rem; min-width: 0; max-width: 100%;
    }
    .pn-edit-sidebar .pn-edit-sidebar-sources .pn-source-pill {
      width: 24px; height: 24px; min-width: 24px;
    }
    .pn-edit-sidebar .pn-edit-sidebar-sources .pn-sidebar-source-add-btn {
      width: 24px; height: 24px; min-width: 24px;
    }
    .pn-edit-sidebar .pn-edit-sidebar-sources .pn-sidebar-source-add-btn svg {
      width: 12px; height: 12px;
    }
    html:has(.pn-edit-shell),
    body:has(.pn-edit-shell) {
      overflow-x: clip !important;
    }
    .pn-edit-main {
      display: contents; border: none; border-radius: 0; background: transparent; box-shadow: none;
    }
    .pn-edit-panel {
      order: 3; width: 100%; max-width: 100%; box-sizing: border-box; min-width: 0;
      padding: 0.65rem 0 1.1rem;
    }
    .pn-edit-field {
      padding: 0; gap: 0.35rem;
    }
    .pn-tier-radio-grid {
      display: flex; flex-wrap: nowrap; width: 100%; gap: 0.25rem;
    }
    .pn-tier-radio-grid .pn-tier-choice {
      min-width: 0; flex: 1 1 auto; height: 30px; padding: 0 0.35rem; font-size: 0.74rem;
    }
    .pn-edit-status-placement-row {
      display: grid; grid-template-columns: 1fr; gap: 0.55rem;
    }
    .pn-edit-status-col {
      max-width: none;
    }
    .pn-placement-grid {
      display: grid; grid-template-columns: 1fr 1fr; width: 100%; height: 34px;
    }
    .pn-placement-grid .pn-tier-choice {
      min-width: 0; height: 28px; padding: 0 0.5rem; font-size: 0.76rem;
    }
    .pn-edit-writing-sec {
      margin-top: 0.2rem;
    }
    .pn-edit-note-canvas {
      min-height: 108px; padding: 0.65rem 0.8rem; font-size: 0.86rem;
    }
    .pn-tag-composer-row {
      max-width: 100%;
    }
    .pn-topic-edit-row {
      grid-template-columns: minmax(0, 1fr) 96px var(--tp-ctrl-sm, 32px); gap: 0.38rem; align-items: center; padding: 0.45rem 0;
    }
    .pn-topic-row-badge {
      order: 1; justify-self: start;
    }
    .pn-topic-edit-row > select.pn-edit-select,
    .pn-topic-edit-row > .tp-custom-select {
      order: 2; grid-column: auto; width: 100%;
    }
    .pn-topic-remove-btn {
      order: 3; justify-self: end;
    }
    .pn-topic-edit-row > input.pn-edit-input {
      order: 4; grid-column: 1 / -1; height: var(--tp-ctrl-sm, 32px); font-size: 0.76rem; padding: 0 0.55rem;
    }
    .pn-edit-fp-grid {
      grid-template-columns: minmax(0, 1fr) 142px; gap: 0.48rem;
    }
    .pn-edit-footer {
      order: 4; position: static; bottom: auto; z-index: auto;
      width: 100%; max-width: 100%; box-sizing: border-box;
      display: flex; align-items: center; justify-content: flex-end;
      margin: 0.25rem 0 0; padding: 1rem 0 0.75rem;
      background: transparent; backdrop-filter: none; -webkit-backdrop-filter: none;
      border: none; border-top: 1px solid var(--tp-border); border-radius: 0;
      box-shadow: none;
    }
    .pn-edit-footer .pn-delete-work-btn {
      margin: 0 0 0 auto; height: var(--tp-ctrl-sm); padding: 0 0.9rem; font-size: 0.78rem;
    }
    .pn-history-list {
      grid-template-columns: 1fr; gap: 0; border-top: 1px solid var(--tp-border);
    }
    .pn-history-row {
      gap: 0.75rem; align-items: flex-start; padding: 0.75rem 0.1rem;
      border: none; border-bottom: 1px solid var(--tp-border); border-radius: 0;
      background: transparent; box-shadow: none;
    }
    .pn-topic-studio-layout {
      display: flex; flex-direction: column; align-items: stretch; gap: 0.85rem;
    }
    .pn-topic-card-bar {
      order: 0; grid-column: auto; grid-row: auto;
      display: flex; flex-wrap: nowrap; align-items: center; justify-content: space-between; gap: 0.42rem;
      box-sizing: border-box; width: auto; align-self: stretch; min-height: 46px;
      margin-bottom: 0.1rem;
      padding-bottom: 0 !important;
      border-bottom: 1px solid var(--tp-border);
    }
    .pn-topic-card-bar .pn-topic-card-tabs {
      display: inline-flex; align-items: stretch; gap: 0.1rem; min-width: 0; flex: 1 1 auto;
    }
    .pn-topic-card-bar .pn-topic-card-tabs .pn-edit-card-tab {
      height: 46px; padding: 0 0.56rem; font-size: 0.95rem;
    }
    .pn-topic-card-bar .pn-topic-save-rank-btn {
      display: none !important;
    }
    .pn-topic-studio-sidebar {
      display: contents;
    }
    .pn-topic-collage-wrap {
      display: none !important;
    }
    .pn-topic-studio-fields {
      order: 1; padding: 0 0 0.35rem; border-bottom: none;
    }
    .pn-topic-studio-main {
      order: 2; grid-column: auto; grid-row: auto; gap: 0.65rem;
    }
    .pn-topic-studio-layout[data-topic-mobile-tab="basics"] .pn-topic-studio-main {
      display: none;
    }
    .pn-topic-studio-layout[data-topic-mobile-tab="works"] .pn-topic-studio-fields,
    .pn-topic-studio-layout[data-topic-mobile-tab="works"] .pn-topic-edit-footer {
      display: none;
    }
    .pn-topic-picker-head {
      gap: 0.6rem; padding-bottom: 0; border-bottom: none;
    }
    .pn-topic-picker-title {
      display: none;
    }
    .pn-topic-picker-titles {
      justify-content: flex-start;
    }
    .pn-topic-picker-titles:not(:has(.pn-topic-edit-actions-bar)) {
      display: none;
    }
    .pn-topic-picker-controls {
      flex-direction: column; align-items: stretch; gap: 0.55rem;
    }
    .pn-edit-input.pn-topic-search-input,
    .pn-topic-search-input {
      flex: none; width: 100%; max-width: 100%; height: var(--tp-ctrl-sm, 32px);
    }
    .pn-topic-work-grid {
      grid-template-columns: 1fr; gap: 0; border-top: 1px solid var(--tp-border);
    }
    .pn-topic-work-card,
    .pn-topic-work-card.is-selected,
    .pn-topic-work-card:has(input[type="checkbox"]:checked) {
      border: none; border-bottom: 1px solid var(--tp-border); border-radius: 0;
      background: transparent; box-shadow: none; padding: 0.7rem 0.1rem;
    }
    .pn-topic-work-title {
      white-space: normal; overflow: visible; text-overflow: clip;
    }
    .pn-topic-edit-footer {
      order: 4; grid-column: auto; grid-row: auto;
      margin-top: 0; border-top: 1px solid var(--tp-border); padding-top: 0.85rem;
    }
  }

`;

export const WORKBENCH_CSS = [
  WORKBENCH_SIDEBAR_CSS,
  WORKBENCH_FILTER_POPOVER_CSS,
  WORKBENCH_STAGE_CSS,
  WORKBENCH_EDITORS_CSS,
  WORKBENCH_TOPICS_INBOX_CSS,
  WORKBENCH_MOBILE_TOOLBAR_CSS,
  WORKBENCH_RESPONSIVE_CSS,
  WORK_EDIT_MERGE_CSS,
].join('\n');
