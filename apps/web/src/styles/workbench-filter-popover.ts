export const WORKBENCH_FILTER_POPOVER_CSS = `
  /* Shared PC Sidebar Family Header, Underline Tabs & Footer (Library + Posts) */
  .pn-sidebar-heading {
    display: inline-flex; align-items: baseline; gap: 0.34rem; min-width: 0; overflow: hidden;
  }
  .pn-sidebar-title {
    font-size: 0.94rem; font-weight: 700; letter-spacing: -0.015em;
    color: var(--tp-ink); line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .pn-sidebar-count {
    font-family: var(--tp-font-mono); font-size: 0.74rem; font-weight: 600;
    font-variant-numeric: tabular-nums; color: var(--tp-ink-secondary); line-height: 1; flex-shrink: 0;
  }
  .pn-sidebar-actions {
    display: inline-flex; align-items: center; gap: 0.375rem; margin: 0; padding: 0; flex-shrink: 0;
  }
  .pn-sidebar-rank-btn {
    box-sizing: border-box; height: 32px; padding: 0 0.54rem; margin: 0; border-radius: 8px;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.34rem;
    font-family: var(--tp-font-sans); font-size: 0.76rem; font-weight: 600; line-height: 1;
    white-space: nowrap; text-decoration: none; cursor: pointer;
    background: var(--tp-accent-soft); border: 1px solid var(--tp-accent-border); color: var(--tp-accent);
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
  }
  .pn-sidebar-rank-btn:hover,
  .pn-sidebar-rank-btn.is-active {
    background: rgba(96, 165, 250, 0.2); border-color: rgba(96, 165, 250, 0.48); color: #F4F4F5;
    box-shadow: 0 3px 10px -3px rgba(37, 99, 235, 0.34);
  }
  html[data-theme="light"] .pn-sidebar-rank-btn {
    background: rgba(59, 130, 246, 0.08); border-color: rgba(59, 130, 246, 0.22); color: #2563EB;
  }
  html[data-theme="light"] .pn-sidebar-rank-btn:hover,
  html[data-theme="light"] .pn-sidebar-rank-btn.is-active {
    background: rgba(59, 130, 246, 0.16); border-color: #3B82F6; color: #1D4ED8;
    box-shadow: 0 2px 8px -2px rgba(37, 99, 235, 0.2);
  }
  .pn-sidebar-add-btn {
    box-sizing: border-box; width: 32px; height: 32px; padding: 0; margin: 0; border-radius: 8px; flex-shrink: 0;
    border: 1px solid rgba(255, 255, 255, 0.16);
    background: var(--tp-btn-solid-bg); color: #FFFFFF;
    display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.2);
    transition: transform 0.14s ease, filter 0.14s ease, box-shadow 0.14s ease;
  }
  .pn-sidebar-add-btn:hover {
    filter: brightness(1.08);
    box-shadow: 0 2px 4px rgba(37, 99, 235, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.24);
  }
  .pn-sidebar-add-btn:active {
    transform: translateY(0.5px);
  }
  a.pn-sidebar-add-btn { text-decoration: none; color: #FFFFFF; box-sizing: border-box; }
  a.pn-sidebar-add-btn:hover { color: #FFFFFF; }
  html[data-theme="light"] .pn-sidebar-add-btn {
    background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%);
    border-color: rgba(37, 99, 235, 0.36);
    box-shadow: 0 1px 2px rgba(37, 99, 235, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.22);
  }
  .pn-sidebar-ghost-btn {
    box-sizing: border-box; width: 32px; height: 32px; padding: 0; margin: 0; border-radius: 8px; flex-shrink: 0;
    border: 1px solid transparent; background: transparent; color: var(--tp-ink-secondary);
    display: inline-flex; align-items: center; justify-content: center;
    cursor: pointer; text-decoration: none;
    transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
  }
  .pn-sidebar-ghost-btn:hover {
    background: rgba(255, 255, 255, 0.07); color: var(--tp-ink);
  }
  .pn-sidebar-ghost-btn.is-open {
    border-color: rgba(96, 165, 250, 0.38); background: var(--tp-accent-soft); color: var(--tp-accent);
  }
  html[data-theme="light"] .pn-sidebar-ghost-btn:hover {
    background: rgba(15, 23, 42, 0.06); color: var(--tp-ink);
  }
  html[data-theme="light"] .pn-sidebar-ghost-btn.is-open {
    border-color: rgba(37, 99, 235, 0.32); background: var(--tp-accent-soft); color: #1D4ED8;
  }
  .pn-sidebar-rank-btn:focus-visible,
  .pn-sidebar-add-btn:focus-visible,
  .pn-sidebar-ghost-btn:focus-visible,
  .pn-filter-trigger:focus-visible,
  .pn-filter-pill:focus-visible,
  .pn-filter-reset-btn:focus-visible,
  .pn-sidebar-archive-link:focus-visible,
  .pn-group-tab:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 1px;
  }

  /* Lightweight Underline Grouping Tabs */
  .pn-group-tabs {
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.15rem;
    padding: 0; background: transparent; border: none;
    border-bottom: 1px solid var(--tp-border); border-radius: 0;
  }
  .pn-group-tabs.is-two-tabs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .pn-group-tab {
    position: relative; border: none; background: transparent; color: var(--tp-ink-secondary);
    padding: 0.36rem 0.25rem 0.5rem; border-radius: 4px 4px 0 0;
    font-family: var(--tp-font-sans); font-size: 0.76rem; font-weight: 600;
    cursor: pointer; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    transition: color 0.15s ease;
  }
  .pn-group-tab::after {
    content: ""; position: absolute; left: 16%; right: 16%; bottom: -1px;
    height: 2px; border-radius: 2px; background: transparent;
    transform: scaleX(0.4); opacity: 0;
    transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.16s ease, background 0.16s ease;
  }
  .pn-group-tab:hover {
    color: var(--tp-ink);
  }
  .pn-group-tab.is-active {
    background: transparent; color: var(--tp-accent); font-weight: 700;
  }
  .pn-group-tab.is-active::after {
    background: var(--tp-accent); transform: scaleX(1); opacity: 1;
    box-shadow: 0 2px 8px rgba(96, 165, 250, 0.42);
  }
  html[data-theme="light"] .pn-group-tab.is-active::after {
    box-shadow: 0 1px 4px rgba(59, 130, 246, 0.26);
  }

  /* Bottom Owner-Only Archive Footer */
  .pn-sidebar-footer {
    flex-shrink: 0; margin-top: 0.4rem; padding-top: 0.42rem;
    border-top: 1px solid var(--tp-border);
  }
  .pn-sidebar-archive-link {
    display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
    padding: 0.42rem 0.55rem; border-radius: 8px; color: var(--tp-ink-secondary);
    font-size: 0.78rem; font-weight: 600; text-decoration: none;
    transition: background 0.14s ease, color 0.14s ease;
  }
  .pn-sidebar-archive-link:hover {
    background: rgba(255, 255, 255, 0.055); color: var(--tp-ink);
  }
  html[data-theme="light"] .pn-sidebar-archive-link:hover {
    background: rgba(15, 23, 42, 0.045); color: var(--tp-ink);
  }
  .pn-sidebar-archive-link.is-active {
    background: var(--tp-accent-soft); color: var(--tp-accent);
  }
  .pn-sidebar-archive-left {
    display: inline-flex; align-items: center; gap: 0.42rem; min-width: 0;
  }
  .pn-sidebar-archive-count {
    font-family: var(--tp-font-mono); font-size: 0.72rem; font-weight: 600;
    font-variant-numeric: tabular-nums; color: var(--tp-ink-secondary);
  }
  .pn-sidebar-archive-arrow {
    font-size: 0.8rem; color: var(--tp-ink-secondary);
    transition: transform 0.15s ease, color 0.15s ease;
  }
  .pn-sidebar-archive-link:hover .pn-sidebar-archive-arrow {
    transform: translateX(2px); color: var(--tp-accent);
  }
  .pn-sidebar-archive-link.is-active .pn-sidebar-archive-count,
  .pn-sidebar-archive-link.is-active .pn-sidebar-archive-arrow {
    color: var(--tp-accent);
  }

  /* Compact Single-Column Horizontal Pill-Chip Filter Popover */
  @keyframes tpPopoverInRight {
    from { opacity: 0; transform: translateX(-6px) scale(0.98); }
    to { opacity: 1; transform: translateX(0) scale(1); }
  }
  .pn-filter-popover {
    position: absolute; left: calc(100% + 22px); top: -6px;
    width: 324px; min-width: 288px; max-width: 340px; max-height: min(74vh, 580px);
    overflow: hidden; overscroll-behavior: contain; z-index: 140; display: none;
    padding: 0; border-radius: 14px; transform-origin: top left;
    background: var(--tp-surface-popover); backdrop-filter: blur(22px); -webkit-backdrop-filter: blur(22px);
    color: var(--tp-ink); border: 1px solid var(--tp-border-strong);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.09), 12px 24px 56px -10px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.04);
  }
  html[data-theme="light"] .pn-filter-popover {
    background: rgba(255, 255, 255, 0.92); backdrop-filter: blur(22px) saturate(160%); -webkit-backdrop-filter: blur(22px) saturate(160%);
    color: var(--tp-ink); border-color: rgba(15, 23, 42, 0.14);
    box-shadow: 10px 20px 44px -10px rgba(15, 23, 42, 0.18), 0 4px 16px -4px rgba(59, 130, 246, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.98);
  }
  .pn-filter-popover.is-open {
    display: flex; flex-direction: column; animation: tpPopoverInRight 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .pn-filter-popover.tp-mob-filter-popover.is-open {
    animation: tpPopoverIn 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .pn-filter-popover.is-portaled.is-desktop-right {
    min-width: 0; transform-origin: top left;
  }
  .pn-filter-popover > .pn-filter-popover-head {
    flex: 0 0 auto; margin-bottom: 0; padding: 0.78rem 0.9rem 0.65rem;
  }
  .pn-filter-popover > .pn-filter-body {
    flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
    padding: 0.78rem 0.9rem 0.92rem;
    scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.18) transparent;
  }
  html[data-theme="light"] .pn-filter-popover > .pn-filter-body {
    scrollbar-color: rgba(15, 23, 42, 0.22) transparent;
  }
  .pn-filter-popover.is-portaled {
    position: fixed; margin: 0; z-index: 420; -webkit-overflow-scrolling: touch;
  }
  .tp-mob-filter-backdrop {
    position: fixed; inset: 0; z-index: 410;
    background: rgba(0, 0, 0, 0.48);
  }
  html[data-theme="light"] .tp-mob-filter-backdrop {
    background: rgba(15, 23, 42, 0.14);
  }
  .tp-mob-filter-backdrop[hidden] {
    display: none !important;
  }
  .pn-filter-popover.tp-mob-filter-popover {
    border-radius: 16px;
    padding: 0;
    overflow: hidden;
    overscroll-behavior: contain;
    backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);
  }
  .pn-filter-popover.tp-mob-filter-popover:focus {
    outline: none;
  }
  .pn-filter-popover.tp-mob-filter-popover.is-open {
    display: flex;
    flex-direction: column;
  }
  .tp-mob-filter-popover > .pn-filter-popover-head {
    flex: 0 0 auto;
    margin-bottom: 0;
    padding: 0.82rem 0.95rem 0.68rem;
  }
  .tp-mob-filter-popover > .pn-filter-body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    padding: 0.78rem 0.95rem 0.95rem;
    gap: 0.82rem;
    scrollbar-width: thin;
    scrollbar-color: rgba(255, 255, 255, 0.18) transparent;
  }
  html[data-theme="light"] .tp-mob-filter-popover > .pn-filter-body {
    scrollbar-color: rgba(15, 23, 42, 0.22) transparent;
  }
  .tp-mob-filter-popover > .pn-filter-body.has-scroll-bottom {
    padding-bottom: 1.15rem;
    -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 18px), transparent 100%);
    mask-image: linear-gradient(to bottom, #000 calc(100% - 18px), transparent 100%);
  }
  .tp-mob-filter-popover .pn-filter-topics-wrap,
  .tp-mob-filter-popover .pn-tag-pills-wrap {
    max-height: none;
    overflow-y: visible;
    padding: 0;
  }
  .tp-mob-filter-popover .pn-tag-pills-wrap.has-scroll-bottom {
    padding-bottom: 0;
    -webkit-mask-image: none;
    mask-image: none;
  }
  .tp-blog-ym-pill-text {
    font-family: var(--tp-font-mono); font-size: 0.73rem; font-variant-numeric: tabular-nums;
  }
  @media (max-width: 768px) {
    .pn-filter-popover.tp-mob-filter-popover {
      position: fixed; left: 12px; right: 12px; width: auto; max-width: none;
      top: 108px; max-height: calc(100vh - 196px); z-index: 420;
      padding: 0;
    }
    .tp-mob-filter-popover .pn-filter-pill {
      height: 30px; padding: 0 0.68rem; font-size: 0.77rem;
    }
    .tp-mob-filter-popover .pn-tag-search-input {
      height: var(--tp-ctrl-sm, 32px);
      font-size: 0.82rem;
      margin-top: 0;
    }
  }
  .pn-filter-popover-head {
    display: flex; align-items: center; justify-content: space-between; gap: 0.6rem;
    padding-bottom: 0.68rem; margin-bottom: 0.8rem; border-bottom: 1px solid var(--tp-border);
  }
  .pn-filter-head-left {
    display: inline-flex; align-items: center; gap: 0.5rem; min-width: 0; flex-wrap: wrap;
  }
  .pn-filter-popover-title {
    font-size: 0.88rem; font-weight: 700; letter-spacing: -0.01em; color: var(--tp-ink); line-height: 1.2;
  }
  .pn-filter-summary-badge {
    font-size: 0.74rem; font-weight: 500; font-variant-numeric: tabular-nums;
    color: var(--tp-ink-secondary); line-height: 1.2;
  }
  .pn-filter-summary-badge.is-active {
    color: var(--tp-accent); font-weight: 600;
  }
  .pn-filter-reset-btn {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-xs); padding: 0 0.65rem; border-radius: 999px; flex-shrink: 0;
    border: 1px solid var(--tp-border); background: transparent; color: var(--tp-ink-secondary);
    font-family: inherit; font-size: 0.73rem; font-weight: 600; line-height: 1; white-space: nowrap;
    cursor: pointer; transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease, opacity 0.14s ease;
  }
  .pn-filter-reset-btn:disabled {
    opacity: 0.4; cursor: default;
  }
  .pn-filter-reset-btn.is-active:not(:disabled) {
    background: var(--tp-accent-soft); border-color: rgba(96, 165, 250, 0.42); color: var(--tp-accent);
  }
  .pn-filter-reset-btn.is-active:not(:disabled):hover {
    background: rgba(59, 130, 246, 0.24); border-color: var(--tp-accent);
  }
  html[data-theme="light"] .pn-filter-reset-btn.is-active:not(:disabled):hover {
    background: rgba(59, 130, 246, 0.18);
  }
  .pn-filter-body {
    display: flex; flex-direction: column; gap: 0.88rem;
  }
  .pn-filter-section {
    display: flex; flex-direction: column; gap: 0.44rem;
  }
  .pn-filter-sec-head {
    display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
  }
  .pn-filter-sec-label {
    font-size: 0.72rem; font-weight: 700; letter-spacing: 0.02em;
    color: var(--tp-ink-secondary); line-height: 1.2;
  }
  .pn-filter-sec-action {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    padding: 0.1rem 0.28rem; margin: -0.1rem -0.28rem; border: none; border-radius: 6px;
    background: transparent; color: var(--tp-ink-secondary);
    font-family: inherit; font-size: 0.72rem; font-weight: 600; line-height: 1.2;
    cursor: pointer; white-space: nowrap; transition: color 0.14s ease, background 0.14s ease;
  }
  .pn-filter-sec-action:hover,
  .pn-filter-sec-action:focus-visible {
    color: var(--tp-accent); background: var(--tp-accent-soft); outline: none;
  }
  .pn-filter-pills {
    display: flex; flex-wrap: wrap; gap: 0.38rem;
  }
  .pn-filter-topics-wrap,
  .pn-tag-pills-wrap {
    max-height: none; overflow-y: visible; padding: 0;
  }
  .pn-tag-pills-wrap.has-scroll-bottom {
    padding-bottom: 0;
  }
  .pn-filter-pill {
    display: inline-flex; align-items: center; gap: 0.35rem;
    height: 28px; padding: 0 0.62rem; border-radius: 999px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
    color: var(--tp-ink); font-family: var(--tp-font-sans); font-size: 0.76rem; font-weight: 500;
    line-height: 1; cursor: pointer; user-select: none; max-width: 100%;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease, opacity 0.14s ease, box-shadow 0.14s ease;
  }
  .pn-filter-pill > span:not(.pn-filter-dot):not(.pn-filter-pill-count) {
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 185px;
  }
  html[data-theme="light"] .pn-filter-pill {
    background: rgba(241, 245, 249, 0.88); border-color: rgba(15, 23, 42, 0.1); color: var(--tp-ink);
  }
  .pn-filter-pill:hover {
    border-color: rgba(96, 165, 250, 0.45); background: rgba(59, 130, 246, 0.12);
  }
  html[data-theme="light"] .pn-filter-pill:hover {
    border-color: rgba(59, 130, 246, 0.42); background: rgba(59, 130, 246, 0.08);
  }
  .pn-filter-pill.is-selected,
  .pn-filter-pill[aria-pressed="true"] {
    opacity: 1 !important;
    background: rgba(59, 130, 246, 0.24); border-color: #60A5FA; color: #EFF6FF; font-weight: 600;
    box-shadow: 0 2px 8px -2px rgba(37, 99, 235, 0.34);
  }
  html[data-theme="light"] .pn-filter-pill.is-selected,
  html[data-theme="light"] .pn-filter-pill[aria-pressed="true"] {
    background: rgba(59, 130, 246, 0.14); border-color: #3B82F6; color: #1D4ED8; font-weight: 600;
    box-shadow: 0 2px 6px -2px rgba(37, 99, 235, 0.2);
  }
  .pn-filter-pill.is-zero:not(.is-selected):not([aria-pressed="true"]) {
    opacity: 0.45;
  }
  .pn-filter-pill[hidden] {
    display: none !important;
  }
  .pn-filter-dot {
    width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0;
  }
  .pn-filter-dot[data-tier="5"] { background: var(--tp-tier-5-solid); }
  .pn-filter-dot[data-tier="4"] { background: var(--tp-tier-4-solid); }
  .pn-filter-dot[data-tier="3"] { background: var(--tp-tier-3-solid); }
  .pn-filter-dot[data-tier="2"] { background: var(--tp-tier-2-solid); }
  .pn-filter-dot[data-tier="1"] { background: var(--tp-tier-1-solid); }
  .pn-filter-dot[data-tier="ready"] {
    background: transparent; border: 1.5px solid var(--tp-ink-secondary);
  }
  .pn-filter-pill.is-selected .pn-filter-dot[data-tier="ready"],
  .pn-filter-pill[aria-pressed="true"] .pn-filter-dot[data-tier="ready"] {
    border-color: currentColor;
  }
  .pn-filter-pill-count {
    font-family: var(--tp-font-mono); font-size: 0.69rem; font-weight: 600;
    font-variant-numeric: tabular-nums; color: var(--tp-ink-secondary);
  }
  .pn-filter-pill.is-selected .pn-filter-pill-count,
  .pn-filter-pill[aria-pressed="true"] .pn-filter-pill-count {
    color: rgba(219, 234, 254, 0.92);
  }
  html[data-theme="light"] .pn-filter-pill.is-selected .pn-filter-pill-count,
  html[data-theme="light"] .pn-filter-pill[aria-pressed="true"] .pn-filter-pill-count {
    color: #2563EB;
  }
  .pn-filter-tags-sec {
    padding-top: 0.72rem; border-top: 1px solid var(--tp-border);
  }
  .pn-tag-search-input {
    box-sizing: border-box; width: 100%; height: 30px; padding: 0 0.68rem; border-radius: 8px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
    color: var(--tp-ink); font-family: var(--tp-font-sans); font-size: 0.78rem;
    outline: none; margin-top: 0;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .pn-tag-search-input::placeholder {
    color: var(--tp-ink-secondary);
  }
  .pn-tag-search-input:focus {
    border-color: var(--tp-accent); box-shadow: 0 0 0 2px var(--tp-accent-soft);
  }
  html[data-theme="light"] .pn-tag-search-input {
    background: rgba(238, 241, 246, 0.8); border-color: var(--tp-border-strong);
  }
  .pn-filter-empty-themes-row {
    display: flex; align-items: center; justify-content: space-between; gap: 0.6rem;
    padding-top: 0.62rem; border-top: 1px solid var(--tp-border);
    font-size: 0.75rem; color: var(--tp-ink-secondary);
  }
  .pn-filter-new-theme-link {
    font-size: 0.75rem; font-weight: 600; color: var(--tp-accent);
    text-decoration: none; white-space: nowrap;
  }
  .pn-filter-new-theme-link:hover {
    color: var(--tp-accent-hover); text-decoration: underline; text-underline-offset: 3px;
  }
`;
