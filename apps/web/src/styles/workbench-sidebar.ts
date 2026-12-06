export const WORKBENCH_SIDEBAR_CSS = `
  /* Steam × Media Library Master-Detail Workbench */
  .pn-workbench {
    display: grid; grid-template-columns: 284px minmax(0, 1fr); gap: 1.15rem; align-items: start;
    margin-bottom: 1.25rem;
  }
  .pn-workbench.is-empty-library {
    grid-template-columns: minmax(0, 1fr);
  }
  .pn-workbench.is-empty-library > .pn-sidebar {
    display: none;
  }
  @media (max-width: 768px) {
    .pn-workbench {
      display: block !important; grid-template-columns: 1fr;
    }
    .tp-desktop-only-ext { display: none !important; }
    .tp-mobile-only-hint { display: block; }
  }
  .pn-sidebar {
    position: sticky; top: 74px; max-height: calc(100vh - 90px); display: flex;
    flex-direction: column; background: var(--tp-bg-card); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    border: 1px solid var(--tp-border); border-radius: 14px; box-shadow: var(--tp-shadow); padding: 0.72rem 0.75rem 0.58rem;
    color: var(--tp-ink); z-index: 30;
  }
  .pn-sidebar-header {
    display: flex; flex-direction: column; gap: 0.52rem; padding: 0;
    margin-bottom: 0.42rem;
  }
  .pn-sidebar-toprow {
    width: 100%; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between;
    gap: 0.45rem; padding: 0; min-height: 32px;
  }
  .pn-sidebar-searchrow {
    position: relative; width: 100%; box-sizing: border-box; display: flex; align-items: center;
    gap: 0.375rem; padding: 0;
  }
  .pn-new-topic-bar {
    display: flex; align-items: center; gap: 0.35rem; margin: 0 0 0.45rem;
  }
  .pn-new-topic-input {
    flex: 1; min-width: 0; height: 28px; padding: 0 0.55rem; border-radius: 6px;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset); color: var(--tp-ink);
    font-family: var(--tp-font-sans); font-size: 0.76rem; outline: none;
  }
  .pn-new-topic-input:focus {
    border-color: var(--tp-accent);
  }
  .pn-new-topic-btn {
    width: 28px; height: 28px; flex-shrink: 0; border-radius: 6px;
    border: 1px solid var(--tp-border-strong); background: var(--tp-accent-soft); color: var(--tp-accent);
    font-weight: 800; font-size: 0.9rem; cursor: pointer; display: inline-flex;
    align-items: center; justify-content: center;
  }
  .pn-topics-tab-footer {
    display: flex; align-items: center; gap: 0.38rem; margin: 0.42rem 0.35rem 0.2rem;
  }
  .pn-new-topic-inline-link {
    flex: 1 1 auto; min-width: 0; box-sizing: border-box; height: var(--tp-ctrl-sm);
    display: inline-flex; align-items: center; gap: 0.42rem; padding: 0 0.65rem;
    border-radius: 8px; border: 1px dashed var(--tp-border-strong);
    color: var(--tp-ink-secondary); font-size: 0.78rem; font-weight: 600; line-height: 1;
    white-space: nowrap; text-decoration: none;
    transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
  }
  .pn-new-topic-inline-link:hover {
    border-color: var(--tp-accent); color: var(--tp-accent); background: var(--tp-accent-soft);
  }
  .pn-manage-topics-inline-btn {
    flex-shrink: 0; box-sizing: border-box; height: var(--tp-ctrl-sm); padding: 0 0.62rem;
    border-radius: 8px; border: 1px solid var(--tp-border); background: transparent;
    color: var(--tp-ink-secondary); font-family: inherit; font-size: 0.76rem; font-weight: 600;
    line-height: 1; white-space: nowrap; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center;
    transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
  }
  .pn-manage-topics-inline-btn:hover,
  .pn-manage-topics-inline-btn:focus-visible {
    border-color: var(--tp-accent); color: var(--tp-accent); background: var(--tp-accent-soft); outline: none;
  }
  .tp-mobile-only-hint { display: none; }
  .pn-sidebar-shared-empty[hidden] {
    display: none !important;
  }
  .pn-sidebar-shared-empty {
    padding: 1.25rem 0.8rem; text-align: center;
    display: flex; flex-direction: column; align-items: center; gap: 0.7rem;
    color: var(--tp-ink-secondary); font-size: 0.8rem; line-height: 1.55;
  }
  .pn-sidebar-shared-empty p { margin: 0; }
  .pn-group-actions {
    position: absolute; right: 0.32rem; top: 50%; transform: translateY(-50%);
    display: inline-flex; align-items: center; gap: 0.2rem;
    opacity: 0; pointer-events: none; transition: opacity 0.14s ease;
  }
  .pn-group-title:hover .pn-group-actions,
  .pn-group-title:focus-within .pn-group-actions,
  .pn-group-title:has(.is-active, .is-copied) .pn-group-actions {
    opacity: 1; pointer-events: auto;
  }
  .pn-group-title:has(.pn-group-actions):hover .pn-group-count,
  .pn-group-title:has(.pn-group-actions):focus-within .pn-group-count,
  .pn-group-title:has(.pn-group-actions .is-active, .pn-group-actions .is-copied) .pn-group-count {
    opacity: 0;
  }
  .pn-topic-edit-link,
  .pn-topic-rank-link {
    width: 22px; height: 22px; padding: 0; border-radius: 5px;
    display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
    font-size: 0.72rem; color: var(--tp-ink-secondary); background: var(--tp-bg-inset);
    border: 1px solid var(--tp-border); text-decoration: none; cursor: pointer; transition: all 0.14s ease;
  }
  .pn-topic-edit-link:hover,
  .pn-topic-rank-link:hover {
    color: var(--tp-accent); border-color: var(--tp-accent); background: var(--tp-accent-soft);
  }

  /* Custom Glassmorphic Popover Select (.tp-custom-select) */
  @keyframes tpPopoverIn {
    from { opacity: 0; transform: scale(0.96) translateY(-4px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
  .tp-custom-select {
    position: relative; display: inline-flex; min-width: 0;
  }
  .tp-custom-select-sidebar,
  .tp-custom-select-mob {
    flex: 1; min-width: 0;
  }
  .tp-custom-select-tm {
    min-width: 172px;
  }
  .tp-custom-select-tm .tp-select-trigger {
    height: var(--tp-ctrl-sm);
  }
  .tp-select-trigger {
    width: 100%; height: 32px; padding: 0 0.62rem; border-radius: 8px;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset); color: var(--tp-ink);
    font-family: var(--tp-font-sans); font-size: 0.78rem; font-weight: 600;
    display: inline-flex; align-items: center; justify-content: space-between; gap: 0.4rem;
    cursor: pointer; outline: none; transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
  }
  .tp-select-trigger:hover,
  .tp-custom-select.is-open .tp-select-trigger {
    border-color: var(--tp-accent); box-shadow: 0 0 0 2px var(--tp-accent-soft);
  }
  .tp-select-trigger:focus-visible {
    border-color: var(--tp-accent); outline: 2px solid var(--tp-accent); outline-offset: 2px;
    box-shadow: 0 0 0 3px var(--tp-accent-soft);
  }
  html[data-theme="light"] .tp-select-trigger:focus-visible {
    border-color: #2563EB; outline-color: #2563EB;
  }
  .tp-select-label {
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: left;
  }
  .tp-select-chevron {
    flex-shrink: 0; color: var(--tp-ink-secondary); transition: transform 0.16s ease, color 0.16s ease;
  }
  .tp-custom-select.is-open .tp-select-chevron {
    transform: rotate(180deg); color: var(--tp-accent);
  }
  .tp-select-popover {
    box-sizing: border-box;
    position: absolute; top: calc(100% + 6px); left: 0; min-width: max(100%, 208px); max-width: calc(100vw - 24px);
    max-height: 310px; overflow-y: auto; z-index: 160; padding: 0.35rem; border-radius: 12px;
    scrollbar-width: thin; scrollbar-color: rgba(161, 161, 170, 0.4) transparent;
    background: var(--tp-surface-popover); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    border: 1px solid var(--tp-border-strong); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.075), 0 18px 42px rgba(0, 0, 0, 0.72);
    transform-origin: top left; animation: tpPopoverIn 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .tp-select-popover.has-scroll-more {
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.075), inset 0 -18px 16px -14px rgba(0, 0, 0, 0.65), 0 18px 42px rgba(0, 0, 0, 0.72);
  }
  html[data-theme="light"] .tp-select-popover {
    background: rgba(255, 255, 255, 0.96); border-color: var(--tp-border-strong);
    scrollbar-color: rgba(100, 116, 139, 0.38) transparent;
    box-shadow: 0 16px 38px rgba(15, 23, 42, 0.16);
  }
  html[data-theme="light"] .tp-select-popover.has-scroll-more {
    box-shadow: inset 0 -18px 16px -14px rgba(15, 23, 42, 0.2), 0 16px 38px rgba(15, 23, 42, 0.16);
  }
  .tp-select-popover[hidden] {
    display: none !important;
  }
  .tp-select-popover.is-portaled {
    position: fixed; margin: 0; z-index: 420; overflow-y: auto; -webkit-overflow-scrolling: touch;
  }
  .tp-select-group-label {
    padding: 0.42rem 0.55rem 0.2rem; font-size: 0.68rem; font-weight: 700;
    color: var(--tp-ink-muted); letter-spacing: 0.03em;
  }
  .tp-select-option {
    width: 100%; border: none; background: transparent; color: var(--tp-ink-secondary);
    padding: 0.42rem 0.55rem; border-radius: 7px; font-family: var(--tp-font-sans);
    font-size: 0.78rem; font-weight: 500; display: flex; align-items: center;
    justify-content: space-between; gap: 0.5rem; cursor: pointer; text-align: left;
    transition: background 0.12s ease, color 0.12s ease;
  }
  .tp-select-option.tp-select-option-sub {
    padding-left: 1.35rem; font-size: 0.75rem;
  }
  .tp-select-option:focus {
    outline: none;
  }
  .tp-select-option:hover {
    background: rgba(255, 255, 255, 0.07); color: var(--tp-ink);
  }
  .tp-select-option:focus-visible,
  .tp-select-option.is-focused {
    background: rgba(96, 165, 250, 0.16); color: var(--tp-ink);
    outline: 2px solid var(--tp-accent); outline-offset: -2px;
  }
  html[data-theme="light"] .tp-select-option {
    color: #334155;
  }
  html[data-theme="light"] .tp-select-option:hover {
    background: var(--tp-bg-inset); color: #0F172A;
  }
  html[data-theme="light"] .tp-select-option:focus-visible,
  html[data-theme="light"] .tp-select-option.is-focused {
    background: rgba(37, 99, 235, 0.1); color: #0F172A;
    outline: 2px solid #2563EB; outline-offset: -2px;
  }
  .tp-select-option.is-selected {
    background: var(--tp-accent-soft); color: var(--tp-accent); font-weight: 700;
  }
  .tp-select-option.is-selected:focus-visible,
  .tp-select-option.is-selected.is-focused {
    background: rgba(96, 165, 250, 0.22); color: #93C5FD;
  }
  html[data-theme="light"] .tp-select-option.is-selected {
    background: rgba(37, 99, 235, 0.12); color: #1D4ED8; font-weight: 700;
  }
  html[data-theme="light"] .tp-select-option.is-selected:focus-visible,
  html[data-theme="light"] .tp-select-option.is-selected.is-focused {
    background: rgba(37, 99, 235, 0.18); color: #1E40AF;
  }
  .tp-select-check {
    flex-shrink: 0; opacity: 0; color: var(--tp-accent); transition: opacity 0.12s ease;
  }
  .tp-select-option.is-selected .tp-select-check {
    opacity: 1;
  }
  html[data-theme="light"] .tp-select-option.is-selected .tp-select-check {
    color: #1D4ED8;
  }

  select.sr-only {
    display: none !important;
  }
  .pn-search-box {
    box-sizing: border-box; flex: 1; min-width: 0; height: 32px; display: flex;
    align-items: center; gap: 0.42rem; padding: 0 0.6rem; border-radius: 8px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset); color: var(--tp-ink-secondary);
    transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
  }
  .pn-sidebar .pn-search-box {
    background: var(--tp-bg-inset);
  }
  html[data-theme="light"] .pn-sidebar .pn-search-box {
    background: rgba(238, 241, 246, 0.78);
  }
  .pn-search-box:focus-within {
    border-color: var(--tp-accent); box-shadow: 0 0 0 2px var(--tp-accent-soft);
  }
  .pn-search-box input {
    flex: 1; min-width: 0; border: none; background: transparent;
    color: var(--tp-ink); font-family: var(--tp-font-sans); font-size: 0.8rem; outline: none;
  }
  .pn-search-box input::placeholder {
    color: var(--tp-ink-secondary);
  }
  .pn-search-box input[type="search"]::-webkit-search-cancel-button {
    -webkit-appearance: none; appearance: none;
  }
  .pn-search-clear {
    border: none; background: transparent; color: var(--tp-ink-secondary); font-size: 0.75rem;
    padding: 0 2px; cursor: pointer; line-height: 1;
  }
  .pn-search-clear:hover {
    color: var(--tp-ink);
  }
  .pn-filter-trigger {
    position: relative; box-sizing: border-box; width: 32px; height: 32px; padding: 0; margin: 0; flex-shrink: 0;
    border-radius: 8px; border: 1px solid var(--tp-border); background: var(--tp-bg-inset); color: var(--tp-ink-secondary);
    display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
  }
  html[data-theme="light"] .pn-filter-trigger:not(.is-active) {
    background: rgba(238, 241, 246, 0.78); border-color: rgba(15, 23, 42, 0.14);
  }
  .pn-filter-trigger:not(.is-active):hover {
    border-color: rgba(96, 165, 250, 0.45); background: rgba(59, 130, 246, 0.14); color: var(--tp-ink);
  }
  html[data-theme="light"] .pn-filter-trigger:not(.is-active):hover {
    border-color: rgba(59, 130, 246, 0.4); background: rgba(59, 130, 246, 0.1); color: #2563EB;
  }
  .pn-filter-trigger.is-active,
  html[data-theme="light"] .pn-filter-trigger.is-active {
    background: linear-gradient(135deg, #3B82F6, #2563EB); border-color: #60A5FA; color: #FFFFFF;
    box-shadow: 0 1px 2px rgba(37, 99, 235, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.2);
  }
  .pn-filter-trigger.is-active:hover,
  html[data-theme="light"] .pn-filter-trigger.is-active:hover {
    filter: brightness(1.06);
  }
  .pn-filter-badge {
    position: absolute; top: -5px; right: -5px; min-width: 16px;
    height: 16px; padding: 0 4px; border-radius: 999px; background: var(--tp-tier-5-solid);
    color: #FFFFFF; font-size: 0.64rem; font-weight: 800; font-variant-numeric: tabular-nums;
    display: inline-flex; align-items: center; justify-content: center;
    box-shadow: 0 0 0 1.5px var(--tp-bg-solid);
  }
  .pn-filter-badge[hidden],
  .pn-search-clear[hidden] {
    display: none !important;
  }

  /* Collapsible Steam / Media Library Tree Groups & High-Density Rows */
  .pn-sidebar-scroll {
    flex: 1; min-height: 0; max-height: 670px; overflow-y: auto;
    padding-right: 0;
  }
  @media (min-width: 769px) {
    .pn-sidebar-scroll {
      margin-right: -0.75rem;
      padding-right: 0.75rem;
    }
    .pn-sidebar-scroll::-webkit-scrollbar {
      width: 4px;
      height: 4px;
      background: transparent;
    }
    .pn-sidebar-scroll::-webkit-scrollbar-track {
      background: transparent;
      margin: 4px 0;
    }
    .pn-sidebar-scroll::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.14);
      border-radius: 999px;
    }
    .pn-sidebar-scroll:hover::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.28);
    }
    .pn-sidebar-scroll::-webkit-scrollbar-thumb:hover,
    .pn-sidebar-scroll::-webkit-scrollbar-thumb:active {
      background: rgba(255, 255, 255, 0.42);
    }
    html[data-theme="light"] .pn-sidebar-scroll::-webkit-scrollbar-thumb {
      background: rgba(15, 23, 42, 0.14);
    }
    html[data-theme="light"] .pn-sidebar-scroll:hover::-webkit-scrollbar-thumb {
      background: rgba(15, 23, 42, 0.28);
    }
    html[data-theme="light"] .pn-sidebar-scroll::-webkit-scrollbar-thumb:hover,
    html[data-theme="light"] .pn-sidebar-scroll::-webkit-scrollbar-thumb:active {
      background: rgba(15, 23, 42, 0.42);
    }
    @supports not selector(::-webkit-scrollbar) {
      .pn-sidebar-scroll {
        scrollbar-width: thin;
        scrollbar-color: rgba(255, 255, 255, 0.22) transparent;
      }
      html[data-theme="light"] .pn-sidebar-scroll {
        scrollbar-color: rgba(15, 23, 42, 0.22) transparent;
      }
    }
  }
  details.pn-tree-group {
    margin-bottom: 2px;
  }
  details.pn-tree-group > summary {
    list-style: none;
  }
  details.pn-tree-group > summary::-webkit-details-marker {
    display: none;
  }
  .pn-group-title {
    position: relative; font-size: 0.76rem; font-weight: 700; color: var(--tp-accent); padding: 0.36rem 0.48rem;
    border-radius: 6px; background: transparent; display: flex; align-items: center;
    gap: 0.42rem; cursor: pointer; user-select: none; transition: background 0.14s ease, color 0.14s ease;
  }
  .pn-group-title:hover {
    background: rgba(59, 130, 246, 0.08);
  }
  html[data-theme="light"] .pn-group-title:hover {
    background: rgba(15, 23, 42, 0.045);
  }
  .pn-tree-sign {
    width: 12px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
    font-family: var(--tp-font-mono); font-size: 0.85rem; font-weight: 800; color: var(--tp-ink-secondary);
  }
  .pn-tree-sign::before {
    content: "+";
  }
  details.pn-tree-group[open] > summary .pn-tree-sign::before {
    content: "−";
  }
  .pn-group-name {
    min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .pn-group-count {
    margin-left: auto; flex-shrink: 0; font-family: var(--tp-font-mono); font-size: 0.72rem;
    font-weight: 600; font-variant-numeric: tabular-nums; color: var(--tp-ink-muted);
    transition: opacity 0.14s ease;
  }
  .pn-group-items {
    display: flex; flex-direction: column; gap: 1px; padding: 2px 0 4px;
  }
  .pn-list-item {
    display: flex; align-items: center; gap: 0.55rem; padding: 0.3rem 0.55rem 0.3rem 1.15rem;
    border-radius: 5px; color: var(--tp-ink-secondary); font-size: 0.82rem; font-weight: 500;
    cursor: pointer; border: none; background: transparent; width: 100%;
    text-align: left; transition: background 0.12s ease, color 0.12s ease;
  }
  .pn-list-item:hover {
    background: var(--tp-bg-hover); color: var(--tp-ink);
  }
  html[data-theme="light"] .pn-list-item:hover {
    background: var(--tp-bg-inset);
  }
  .pn-list-item.is-active {
    background: linear-gradient(90deg, rgba(59, 130, 246, 0.28) 0%, rgba(59, 130, 246, 0.1) 100%); color: #FFFFFF; font-weight: 700;
  }
  html[data-theme="light"] .pn-list-item.is-active {
    color: var(--tp-accent);
  }
  .pn-list-thumb {
    width: 20px; height: 20px; border-radius: 4px; object-fit: cover; display: block;
    flex-shrink: 0; border: 1px solid var(--tp-border-strong); box-sizing: border-box;
  }

  .pn-mobile-stream {
    display: none;
  }
  @keyframes kcdSidebarInFromLeft {
    from { opacity: 0; transform: translate3d(-64px, 0, 0); }
    to { opacity: 1; transform: translate3d(0, 0, 0); }
  }
  @keyframes kcdStagePanFromLeft {
    from { opacity: 0.2; transform: translate3d(-48px, 0, 0); }
    to { opacity: 1; transform: translate3d(0, 0, 0); }
  }
  @keyframes kcdSidebarOutLeft {
    from { opacity: 1; transform: translate3d(0, 0, 0); }
    to { opacity: 0; transform: translate3d(-56px, 0, 0); }
  }
  @keyframes kcdStageOutLeft {
    from { opacity: 1; transform: translate3d(0, 0, 0); }
    to { opacity: 0.15; transform: translate3d(-36px, 0, 0); }
  }
  @keyframes pnStageFadeIn {
    from { opacity: 0.32; transform: translateY(4px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes mobSheetUp {
    from { opacity: 0; transform: translate3d(0, 100%, 0); }
    to { opacity: 1; transform: translate3d(0, 0, 0); }
  }
  @media (min-width: 769px) {
    .pn-workbench.is-kcd-entering .pn-sidebar {
      animation: kcdSidebarInFromLeft 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .pn-workbench.is-kcd-entering .pn-stage {
      animation: kcdStagePanFromLeft 0.44s cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .pn-workbench.is-kcd-exiting-left .pn-sidebar {
      animation: kcdSidebarOutLeft 0.18s cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .pn-workbench.is-kcd-exiting-left .pn-stage {
      animation: kcdStageOutLeft 0.18s cubic-bezier(0.22, 1, 0.36, 1) both;
    }
  }`;
