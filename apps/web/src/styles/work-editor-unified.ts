export const WORK_EDITOR_UNIFIED_CSS = `  /* Unified Shared WorkEditor (Create + Edit): Card-Bar Inline Tabs, Required Checklist & Source Quick-Pick Chips */
  .tp-works-search-page[data-ws-active-tab="create"] {
    max-width: 1120px;
  }
  .tp-ws-create-panel .pn-edit-shell {
    width: 100%; max-width: 1120px; padding-bottom: 1.25rem;
  }
  .pn-edit-card-bar {
    padding: 0 1.5rem; min-height: 52px;
  }
  @media (min-width: 769px) {
    .page-container:has(> .pn-edit-shell) {
      padding-top: 20px; padding-bottom: 20px;
    }
    .pn-edit-shell:not(.pn-edit-shell-create) {
      padding-bottom: 0; gap: 0;
    }
    .pn-edit-shell:not(.pn-edit-shell-create) .pn-edit-sidebar {
      position: relative; top: auto;
      max-height: max(420px, calc(100dvh - 102px));
      overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain;
    }
    .pn-edit-shell:not(.pn-edit-shell-create) .pn-edit-main {
      position: relative;
      max-height: max(420px, calc(100dvh - 102px));
      min-height: 0; overflow: hidden;
    }
    .pn-edit-card-bar {
      position: sticky; top: 64px; z-index: 20;
      background: var(--tp-bg-card);
      border-radius: 18px 18px 0 0;
      backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
    }
    html[data-theme="light"] .pn-edit-card-bar {
      background: rgba(255, 255, 255, 0.96);
    }
    .pn-edit-shell:not(.pn-edit-shell-create) .pn-edit-card-bar {
      position: relative; top: auto; flex: 0 0 auto; z-index: 2;
      border-radius: 0;
    }
    .pn-edit-shell:not(.pn-edit-shell-create) .pn-edit-main-scroll {
      position: relative;
      flex: 1 1 auto; min-height: 0; min-width: 0;
      overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain;
      scrollbar-gutter: stable;
    }
    .pn-edit-shell-create .pn-edit-main {
      overflow-x: clip;
    }
    .pn-edit-shell-create .pn-edit-main-scroll {
      display: flex; flex-direction: column; min-width: 0;
    }
    .pn-edit-main-scroll > .pn-edit-panel {
      min-width: 0;
    }
    .pn-edit-main-scroll::-webkit-scrollbar,
    .pn-edit-sidebar::-webkit-scrollbar {
      width: 5px; height: 5px; background: transparent;
    }
    .pn-edit-main-scroll::-webkit-scrollbar-track,
    .pn-edit-sidebar::-webkit-scrollbar-track {
      background: transparent; margin: 6px 0;
    }
    .pn-edit-main-scroll::-webkit-scrollbar-thumb,
    .pn-edit-sidebar::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.16); border-radius: 999px;
    }
    .pn-edit-main-scroll:hover::-webkit-scrollbar-thumb,
    .pn-edit-sidebar:hover::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.28);
    }
    .pn-edit-main-scroll::-webkit-scrollbar-thumb:hover,
    .pn-edit-main-scroll::-webkit-scrollbar-thumb:active,
    .pn-edit-sidebar::-webkit-scrollbar-thumb:hover,
    .pn-edit-sidebar::-webkit-scrollbar-thumb:active {
      background: rgba(255, 255, 255, 0.44);
    }
    html[data-theme="light"] .pn-edit-main-scroll::-webkit-scrollbar-thumb,
    html[data-theme="light"] .pn-edit-sidebar::-webkit-scrollbar-thumb {
      background: rgba(15, 23, 42, 0.16);
    }
    html[data-theme="light"] .pn-edit-main-scroll:hover::-webkit-scrollbar-thumb,
    html[data-theme="light"] .pn-edit-sidebar:hover::-webkit-scrollbar-thumb {
      background: rgba(15, 23, 42, 0.28);
    }
    html[data-theme="light"] .pn-edit-main-scroll::-webkit-scrollbar-thumb:hover,
    html[data-theme="light"] .pn-edit-main-scroll::-webkit-scrollbar-thumb:active,
    html[data-theme="light"] .pn-edit-sidebar::-webkit-scrollbar-thumb:hover,
    html[data-theme="light"] .pn-edit-sidebar::-webkit-scrollbar-thumb:active {
      background: rgba(15, 23, 42, 0.44);
    }
    @supports not selector(::-webkit-scrollbar) {
      .pn-edit-main-scroll,
      .pn-edit-sidebar {
        scrollbar-width: thin;
        scrollbar-color: rgba(255, 255, 255, 0.24) transparent;
      }
      html[data-theme="light"] .pn-edit-main-scroll,
      html[data-theme="light"] .pn-edit-sidebar {
        scrollbar-color: rgba(15, 23, 42, 0.24) transparent;
      }
    }
  }
  .pn-edit-card-bar-left {
    display: flex; align-items: stretch; gap: 0.5rem; min-width: 0;
  }
  .pn-edit-card-tabs {
    display: inline-flex; align-items: stretch; gap: 0.2rem; min-width: 0;
  }
  .pn-edit-card-tab {
    position: relative; box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.34rem;
    height: 52px; padding: 0 0.78rem; border: none; border-radius: 0;
    background: transparent; color: var(--tp-ink-secondary);
    font-family: var(--tp-font-sans); font-size: 0.95rem; font-weight: 600;
    line-height: 1; white-space: nowrap; cursor: pointer; flex-shrink: 0;
    -webkit-tap-highlight-color: transparent;
    transition: color 0.15s ease;
  }
  .pn-edit-card-tab::after {
    content: ""; position: absolute; left: 0.52rem; right: 0.52rem; bottom: -1px;
    height: 2px; border-radius: 2px 2px 0 0; background: var(--tp-accent);
    opacity: 0; transform: scaleX(0.55);
    transition: opacity 0.16s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .pn-edit-card-tab:hover {
    color: var(--tp-ink);
  }
  .pn-edit-card-tab.is-active {
    color: var(--tp-ink); font-weight: 700;
  }
  .pn-edit-card-tab.is-active::after {
    opacity: 1; transform: scaleX(1);
  }
  .pn-edit-card-tab:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: -4px; border-radius: 6px;
  }
  .pn-edit-card-tab.is-dirty::before {
    content: ""; display: inline-block; width: 5px; height: 5px; border-radius: 50%;
    background: #F59E0B; flex-shrink: 0;
  }
  html[data-theme="light"] .pn-edit-card-tab {
    color: #475569;
  }
  html[data-theme="light"] .pn-edit-card-tab:hover,
  html[data-theme="light"] .pn-edit-card-tab.is-active {
    color: #0F172A;
  }
  html[data-theme="light"] .pn-edit-card-tab::after {
    background: #2563EB;
  }
  .pn-create-req-dot {
    width: 5px; height: 5px; border-radius: 50%;
    background: #F43F5E; flex-shrink: 0;
  }
  html[data-theme="light"] .pn-create-req-dot {
    background: #E11D48;
  }
  .pn-create-req-dot[hidden],
  .pn-create-missing-hint[hidden],
  .pn-create-error[hidden] {
    display: none !important;
  }
  .pn-req-star {
    color: #F43F5E; font-weight: 700; margin-left: 0.08rem;
  }
  html[data-theme="light"] .pn-req-star {
    color: #E11D48;
  }
  .pn-create-missing-hint {
    font-size: 0.76rem; font-weight: 500; color: var(--tp-ink-muted);
    white-space: nowrap; line-height: 1;
  }
  .pn-create-field-hint {
    margin: 0.24rem 0 0; font-size: 0.74rem; line-height: 1.45; color: var(--tp-ink-muted);
  }
  html[data-theme="light"] .pn-create-field-hint {
    color: #64748B;
  }
  .pn-edit-save-btn:disabled,
  .tp-btn-solid.tp-btn-sm.pn-edit-save-btn:disabled {
    opacity: 0.45; cursor: not-allowed; box-shadow: none;
  }
  .pn-create-error {
    margin: 0.75rem 1.5rem 0; padding: 0.5rem 0.78rem; border-radius: 8px;
    font-size: 0.8rem; font-weight: 500; line-height: 1.45;
    background: rgba(244, 63, 94, 0.12); border: 1px solid rgba(244, 63, 94, 0.34); color: #FDA4AF;
  }
  html[data-theme="light"] .pn-create-error {
    background: rgba(225, 29, 72, 0.08); border-color: rgba(225, 29, 72, 0.28); color: #BE123C;
  }
  .pn-edit-work-title .is-placeholder {
    color: var(--tp-ink-muted); font-weight: 500;
  }

  /* Create Mode Sidebar Required Checklist */
  .pn-create-checklist {
    list-style: none; margin: 0.32rem 0 0; padding: 0.58rem 0 0;
    border-top: 1px solid var(--tp-border);
    display: flex; flex-direction: column; gap: 0.36rem;
  }
  .pn-create-check-item {
    display: flex; align-items: center; gap: 0.44rem;
    font-size: 0.76rem; font-weight: 500; line-height: 1.3;
    color: var(--tp-ink-muted); transition: color 0.15s ease;
  }
  .pn-create-check-icon {
    box-sizing: border-box; width: 16px; height: 16px; border-radius: 50%;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset);
    display: inline-flex; align-items: center; justify-content: center;
    flex-shrink: 0; color: transparent;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  }
  .pn-create-check-item.is-done {
    color: var(--tp-ink-secondary);
  }
  .pn-create-check-item.is-done .pn-create-check-icon {
    background: rgba(16, 185, 129, 0.16); border-color: rgba(16, 185, 129, 0.48); color: #34D399;
  }
  html[data-theme="light"] .pn-create-check-item.is-done .pn-create-check-icon {
    background: rgba(5, 150, 105, 0.12); border-color: rgba(5, 150, 105, 0.42); color: #059669;
  }

  /* Multi-Source Metadata Quick-Pick Chips (Work Editor Tab 3) */
  .pn-meta-quick-pick {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.34rem;
    margin-top: 0.24rem; min-width: 0;
  }
  .pn-meta-quick-chip {
    box-sizing: border-box;
    display: inline-flex; align-items: center; gap: 0.34rem;
    max-width: 100%; min-height: 26px; padding: 0.16rem 0.56rem 0.16rem 0.34rem;
    border-radius: 999px; border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset); color: var(--tp-ink-secondary);
    font-family: var(--tp-font-sans); font-size: 0.74rem; font-weight: 500; line-height: 1.25;
    cursor: pointer; -webkit-tap-highlight-color: transparent;
    transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
  }
  .pn-meta-quick-chip:hover {
    border-color: var(--tp-border-strong); background: var(--tp-bg-hover); color: var(--tp-ink);
  }
  .pn-meta-quick-chip:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 2px;
  }
  .pn-meta-quick-chip.is-active,
  .pn-meta-quick-chip[aria-pressed="true"] {
    background: var(--tp-accent-soft); border-color: var(--tp-accent); color: var(--tp-accent); font-weight: 600;
  }
  html[data-theme="light"] .pn-meta-quick-chip {
    background: #FFFFFF; border-color: rgba(15, 23, 42, 0.13); color: #334155;
  }
  html[data-theme="light"] .pn-meta-quick-chip:hover {
    background: #F8FAFC; border-color: rgba(37, 99, 235, 0.38); color: #0F172A;
  }
  html[data-theme="light"] .pn-meta-quick-chip.is-active,
  html[data-theme="light"] .pn-meta-quick-chip[aria-pressed="true"] {
    background: rgba(59, 130, 246, 0.12); border-color: #2563EB; color: #1D4ED8;
  }
  .pn-meta-quick-badge,
  .pn-meta-quick-badges {
    display: inline-flex; align-items: center; gap: 2px;
    height: 14px; flex-shrink: 0;
  }
  .pn-meta-quick-badge-svg {
    width: 14px; height: 14px; border-radius: 50%; display: block; flex-shrink: 0;
  }
  .pn-meta-locale-badge,
  .pn-meta-community-badge {
    display: inline-flex; align-items: center; justify-content: center;
    height: 16px; padding: 0 0.36rem; border-radius: 999px; flex-shrink: 0;
    font-size: 0.65rem; font-weight: 700; line-height: 1; letter-spacing: 0.02em;
    background: rgba(148, 163, 184, 0.15); color: var(--tp-ink-muted);
  }
  .pn-meta-locale-badge {
    font-family: var(--tp-font-mono);
  }
  .pn-meta-quick-chip.is-active .pn-meta-community-badge,
  .pn-meta-quick-chip[aria-pressed="true"] .pn-meta-community-badge,
  .pn-meta-quick-chip.is-active .pn-meta-locale-badge,
  .pn-meta-quick-chip[aria-pressed="true"] .pn-meta-locale-badge {
    background: rgba(96, 165, 250, 0.22); color: var(--tp-accent);
  }
  html[data-theme="light"] .pn-meta-locale-badge,
  html[data-theme="light"] .pn-meta-community-badge {
    background: rgba(15, 23, 42, 0.06); color: #475569;
  }
  html[data-theme="light"] .pn-meta-quick-chip.is-active .pn-meta-community-badge,
  html[data-theme="light"] .pn-meta-quick-chip[aria-pressed="true"] .pn-meta-community-badge,
  html[data-theme="light"] .pn-meta-quick-chip.is-active .pn-meta-locale-badge,
  html[data-theme="light"] .pn-meta-quick-chip[aria-pressed="true"] .pn-meta-locale-badge {
    background: rgba(37, 99, 235, 0.14); color: #1D4ED8;
  }
  .pn-meta-quick-val {
    min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    max-width: 240px;
  }

  @media (max-width: 768px) {
    .pn-edit-shell {
      padding-bottom: calc(124px + env(safe-area-inset-bottom, 0px));
    }
    .tp-ws-create-panel .pn-edit-shell {
      padding-bottom: calc(96px + env(safe-area-inset-bottom, 0px));
    }
    .pn-edit-card-bar {
      padding: 0 0.75rem; min-height: 46px; gap: 0.42rem;
    }
    .pn-edit-card-tabs {
      gap: 0.1rem; flex: 1 1 auto; min-width: 0;
      overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch;
    }
    .pn-edit-card-tabs::-webkit-scrollbar {
      display: none;
    }
    .pn-edit-card-tab {
      height: 46px; padding: 0 0.56rem; font-size: 0.95rem;
    }
    .pn-edit-card-tab::after {
      left: 0.36rem; right: 0.36rem;
    }
    .pn-create-checklist {
      flex-direction: row; flex-wrap: wrap; gap: 0.35rem 0.72rem;
      margin-top: 0.1rem; padding-top: 0; border-top: none;
    }
    .pn-create-error {
      order: 3; margin: 0.45rem 0 0;
    }
    .pn-edit-main {
      height: auto; max-height: none; overflow: visible;
    }
    .pn-edit-main-scroll {
      display: contents; height: auto; max-height: none; overflow: visible;
    }
    .pn-edit-source-row,
    .pn-consensus-row {
      margin-left: 0; margin-right: 0; padding-left: 0; padding-right: 0;
    }
    .pn-meta-quick-pick {
      gap: 0.44rem; margin-top: 0.34rem;
    }
    .pn-meta-quick-chip {
      min-height: 32px; padding: 0.24rem 0.66rem 0.24rem 0.44rem; font-size: 0.78rem;
    }
    .pn-meta-quick-val {
      max-width: 190px;
    }
  }
  @media (max-width: 640px) and (min-width: 340px) {
    .pn-edit-panel[data-work-edit-panel="media"] .pn-edit-overlay-grid.pn-create-pair-equal {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0.6rem;
    }
    .pn-edit-panel[data-work-edit-panel="media"] .pn-edit-overlay-grid.pn-create-pair-year {
      grid-template-columns: minmax(0, 1fr) 96px; gap: 0.6rem;
    }
  }
  @media (max-width: 560px) {
    .pn-create-missing-hint {
      display: none;
    }
    .pn-edit-card-bar .pn-edit-saved-toast {
      display: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .pn-edit-card-tab,
    .pn-edit-card-tab::after,
    .pn-create-check-item,
    .pn-create-check-icon,
    .pn-meta-quick-chip {
      transition: none;
    }
  }
`;
