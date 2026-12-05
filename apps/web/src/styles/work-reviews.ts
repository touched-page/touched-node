export const WORK_REVIEWS_CSS = `
  /* Work Detail Dual-Tab (评价 | 随笔), 3-Sort, Grid/List Toggle, Sparse Layouts & Folded Logs */
  .tp-work-tabs-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.45rem 0.75rem;
    margin-bottom: 0.9rem;
    padding-bottom: 0;
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-work-dual-tabs {
    display: inline-flex;
    align-items: center;
    gap: 1.15rem;
  }
  .tp-work-dual-tab {
    position: relative;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    gap: 0.36rem;
    height: 44px;
    padding: 0;
    margin: 0;
    font-size: 1.05rem;
    font-weight: 600;
    line-height: 1;
    color: var(--tp-ink-muted);
    text-decoration: none;
    border-bottom: none;
    transition: color 0.15s ease;
    white-space: nowrap;
  }
  .tp-work-dual-tab::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: -1px;
    height: 2px;
    border-radius: 1px;
    background: transparent;
    transition: background 0.15s ease;
  }
  .tp-work-dual-tab:hover {
    color: var(--tp-ink);
  }
  .tp-work-dual-tab.is-active {
    color: var(--tp-ink);
    font-weight: 700;
  }
  .tp-work-dual-tab.is-active::after {
    background: var(--tp-accent);
  }
  .tp-work-tab-count {
    font-family: var(--tp-font-mono);
    font-size: 0.78rem;
    font-weight: 500;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: var(--tp-ink-muted);
  }
  .tp-work-dual-tab.is-active .tp-work-tab-count {
    color: var(--tp-ink-secondary);
  }
  .tp-work-toolbar-right {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    margin-left: auto;
    padding: 4px 0;
    flex-wrap: wrap;
  }
  .tp-work-layout-toggle {
    display: inline-flex;
    align-items: center;
    height: 36px;
    padding: 3px;
    border-radius: 12px;
    border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset);
    gap: 3px;
    box-sizing: border-box;
    flex-shrink: 0;
  }
  .tp-work-layout-btn {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 1px solid transparent;
    border-radius: 9px;
    background: transparent;
    color: var(--tp-ink-muted);
    cursor: pointer;
    line-height: 1;
    transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
  }
  .tp-work-layout-btn:hover {
    color: var(--tp-ink);
  }
  .tp-work-layout-btn.is-active {
    background: var(--tp-bg-elevated);
    border-color: var(--tp-border-strong);
    color: var(--tp-ink);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.34);
  }
  html[data-theme="light"] .tp-work-layout-btn.is-active {
    background: #FFFFFF;
    border-color: rgba(37, 99, 235, 0.34);
    color: #1D4ED8;
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.14);
  }
  .tp-work-tab-panel {
    position: relative;
  }
  .tp-work-tab-panel[hidden] {
    display: none !important;
  }
  .tp-work-inline-loader {
    height: 2px;
    margin: -0.35rem 0 0.65rem;
    border-radius: 999px;
    overflow: hidden;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.14s ease;
  }
  [data-work-reviews-region].is-loading .tp-work-inline-loader,
  .tp-work-tab-panel.is-loading .tp-work-inline-loader {
    opacity: 1;
  }
  .tp-work-loader-track {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    background: rgba(255, 255, 255, 0.08);
    border-radius: 999px;
    overflow: hidden;
  }
  html[data-theme="light"] .tp-work-loader-track {
    background: rgba(15, 23, 42, 0.08);
  }
  .tp-work-loader-shimmer {
    position: absolute;
    inset: 0 auto 0 0;
    width: 38%;
    border-radius: 999px;
    background: linear-gradient(90deg, transparent 0%, var(--tp-accent) 50%, transparent 100%);
    transform: translateX(-110%);
  }
  [data-work-reviews-region].is-loading .tp-work-loader-shimmer,
  .tp-work-tab-panel.is-loading .tp-work-loader-shimmer {
    animation: tpWorkInlineShimmer 0.92s cubic-bezier(0.4, 0, 0.2, 1) infinite;
  }
  @keyframes tpWorkInlineShimmer {
    0% { transform: translateX(-110%); }
    100% { transform: translateX(360%); }
  }
  .tp-work-panel-body {
    transition: opacity 0.16s ease;
  }
  [data-work-reviews-region].is-loading .tp-work-panel-body,
  .tp-work-tab-panel.is-loading .tp-work-panel-body {
    opacity: 0.46;
    pointer-events: none;
  }
  @media (prefers-reduced-motion: reduce) {
    [data-work-reviews-region].is-loading .tp-work-loader-shimmer,
    .tp-work-tab-panel.is-loading .tp-work-loader-shimmer {
      animation: none;
      width: 100%;
      transform: none;
      opacity: 0.72;
    }
  }

  /* Work Detail Card Grid (Default on > 768px: auto-fill min 2 cols, <= 520px per card) vs List Mode */
  [data-work-reviews-region][data-work-layout="grid"] .tp-work-cards-grid {
    display: grid !important;
    grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)) !important;
    gap: 0.95rem !important;
    align-items: start !important;
    column-count: auto !important;
  }
  [data-work-reviews-region][data-work-layout="grid"] .tp-work-cards-grid > .study-card {
    width: 100% !important;
    max-width: 520px !important;
    min-width: 0;
    margin-bottom: 0 !important;
  }
  [data-work-reviews-region][data-work-layout="list"] .tp-work-cards-grid {
    display: grid !important;
    grid-template-columns: minmax(0, 1fr) !important;
    gap: 0.85rem !important;
    align-items: start !important;
    column-count: auto !important;
  }
  [data-work-reviews-region][data-work-layout="list"] .tp-work-cards-grid > .study-card {
    width: 100% !important;
    max-width: none !important;
    min-width: 0;
    margin-bottom: 0 !important;
  }

  /* Sparse Review Balance & 0-Rating Taste Hint */
  .tp-reviews-single {
    display: flex; flex-direction: column; gap: 1rem;
  }
  .tp-reviews-single > .study-card {
    margin-bottom: 0; width: 100%;
  }
  .tp-reviews-two {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.25rem; align-items: start;
  }
  .tp-reviews-two > .study-card {
    margin-bottom: 0; min-width: 0;
  }
  .tp-taste-zero-hint {
    margin: -0.25rem 0 0.75rem; font-size: 0.76rem; line-height: 1.45;
    color: var(--tp-ink-muted);
  }

  /* Folded Earlier Logs Drawer */
  .tp-folded-logs-drawer { margin-top: 0.5rem; }
  .tp-folded-logs-summary {
    display: inline-flex; align-items: center; gap: 0.3rem;
    list-style: none; cursor: pointer; user-select: none;
    font-size: 0.76rem; font-weight: 600; color: var(--tp-ink-muted);
    padding: 0.18rem 0.55rem; border-radius: 999px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
    transition: color 0.14s ease, border-color 0.14s ease, background 0.14s ease;
  }
  .tp-folded-logs-summary::-webkit-details-marker { display: none; }
  .tp-folded-logs-summary:hover,
  .tp-folded-logs-drawer[open] .tp-folded-logs-summary {
    color: var(--tp-accent); border-color: rgba(59, 130, 246, 0.34); background: var(--tp-accent-soft);
  }
  .tp-folded-logs-list {
    margin-top: 0.55rem; padding-left: 0.85rem;
    border-left: 2px solid var(--tp-border-strong);
    display: flex; flex-direction: column; gap: 0.5rem;
  }
  .tp-folded-log-row { display: flex; flex-direction: column; gap: 0.2rem; }
  .tp-folded-log-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem; }
  .tp-folded-log-body {
    margin: 0; font-size: 0.82rem; line-height: 1.52; color: var(--tp-ink-secondary);
  }

  @media (max-width: 768px) {
    .tp-work-layout-toggle {
      display: none !important;
    }
    .tp-work-tabs-toolbar {
      gap: 0.4rem 0.55rem;
    }
    .tp-work-dual-tabs {
      gap: 0.85rem;
    }
    .tp-work-dual-tab {
      font-size: 0.94rem;
      height: 42px;
    }
    .tp-work-toolbar-right {
      padding: 4px 0;
    }
    .tp-reviews-two {
      grid-template-columns: minmax(0, 1fr); gap: 0.9rem;
    }
    [data-work-reviews-region] .tp-work-cards-grid {
      display: grid !important;
      grid-template-columns: minmax(0, 1fr) !important;
      gap: 0.78rem !important;
    }
    [data-work-reviews-region] .tp-work-cards-grid > .study-card {
      max-width: none !important;
    }
  }

  /* Wave 37 — Unified Report Triggers & Target-Aware Report Dialog Polish */
  .np-profile-primary-action {
    gap: 0.4rem;
  }
  .np-profile-primary-action .pill.np-profile-report-btn {
    box-sizing: border-box;
    width: var(--tp-ctrl-sm, 32px);
    min-width: var(--tp-ctrl-sm, 32px);
    height: var(--tp-ctrl-sm, 32px);
    padding: 0 !important;
    border-radius: 999px;
    background: transparent;
    border: 1px solid var(--tp-border-strong);
    color: var(--tp-ink-secondary);
  }
  .np-profile-primary-action .pill.np-profile-report-btn:hover,
  .np-profile-primary-action .pill.np-profile-report-btn:focus-visible {
    color: var(--tp-ink);
    background: var(--tp-bg-inset);
    border-color: var(--tp-border-strong);
  }
  html[data-theme="light"] .np-profile-primary-action .pill.np-profile-report-btn {
    color: #475569;
    background: transparent;
    border-color: var(--tp-border-strong);
  }
  html[data-theme="light"] .np-profile-primary-action .pill.np-profile-report-btn:hover,
  html[data-theme="light"] .np-profile-primary-action .pill.np-profile-report-btn:focus-visible {
    color: #0F172A;
    background: rgba(15, 23, 42, 0.055);
  }
  @media (max-width: 768px) {
    .np-profile-primary-action .pill.np-profile-follow-btn {
      height: 30px;
      padding: 0 0.72rem;
      font-size: 0.76rem;
    }
    .np-profile-primary-action .pill.np-profile-report-btn {
      width: 30px;
      min-width: 30px;
      height: 30px;
    }
  }
  .tp-review-report-btn {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--tp-ctrl-xs, 28px);
    height: var(--tp-ctrl-xs, 28px);
    min-width: var(--tp-ctrl-xs, 28px);
    padding: 0;
    border-radius: 999px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--tp-ink-muted);
    opacity: 0.58;
    cursor: pointer;
    line-height: 1;
    transition: opacity 0.14s ease, color 0.14s ease, background 0.14s ease;
  }
  .tp-review-report-btn svg {
    display: block;
    flex-shrink: 0;
  }
  .tp-review-footer-right > .tp-review-report-btn:last-child {
    margin-right: calc((13px - var(--tp-ctrl-xs, 28px)) / 2);
  }
  .tp-review-report-btn:hover,
  .tp-review-report-btn:focus-visible {
    opacity: 1;
    color: var(--tp-ink);
    background: var(--tp-bg-inset);
  }
  html[data-theme="light"] .tp-review-report-btn:hover,
  html[data-theme="light"] .tp-review-report-btn:focus-visible {
    color: #0F172A;
    background: rgba(15, 23, 42, 0.06);
  }
  .tp-report-target-chip {
    gap: 0.36rem;
  }
  .tp-report-target-kind {
    color: var(--tp-ink);
    font-weight: 700;
    flex-shrink: 0;
  }
  html[data-theme="light"] .tp-report-target-kind {
    color: #0F172A;
  }
  .tp-report-target-sep {
    opacity: 0.55;
    flex-shrink: 0;
  }
  .tp-report-target-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tp-report-reason-pill.is-wide {
    grid-column: 1 / -1;
    height: auto;
    min-height: var(--tp-ctrl-md, 36px);
    padding: 0.45rem 0.72rem;
    line-height: 1.3;
    text-align: center;
  }
`;
