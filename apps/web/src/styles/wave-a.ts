export const WAVE_A_CSS = `
  /* Wave A — Comment Markdown Prose & Active Preview Toggle */
  .tp-comment-preview-btn.is-active,
  .tp-comment-preview-btn[aria-pressed="true"] {
    background: var(--tp-accent-soft);
    color: var(--tp-accent);
  }
  html[data-theme="light"] .tp-comment-preview-btn.is-active,
  html[data-theme="light"] .tp-comment-preview-btn[aria-pressed="true"] {
    background: rgba(59, 130, 246, 0.14);
    color: #1D4ED8;
  }
  .tp-comment-preview-stage {
    background: color-mix(in srgb, var(--tp-bg-inset) 62%, transparent);
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-comment-preview-empty {
    margin: 0;
    font-size: 0.84rem;
    color: var(--tp-ink-muted);
  }
  html[data-theme="light"] .tp-comment-preview-stage {
    background: rgba(241, 245, 249, 0.72);
  }
  .comment-prose p {
    margin: 0 0 0.42em;
  }
  .comment-prose p:last-child,
  .comment-prose ul:last-child,
  .comment-prose ol:last-child,
  .comment-prose blockquote:last-child,
  .comment-prose pre:last-child,
  .comment-prose h3:last-child,
  .comment-prose h4:last-child {
    margin-bottom: 0;
  }
  .comment-prose h3.comment-md-h {
    margin: 0.25em 0 0.35em;
    font-size: 1.04rem;
    font-weight: 700;
    line-height: 1.38;
    color: var(--tp-ink);
  }
  .comment-prose h4.comment-md-h {
    margin: 0.25em 0 0.3em;
    font-size: 0.95rem;
    font-weight: 700;
    line-height: 1.4;
    color: var(--tp-ink);
  }
  .comment-prose blockquote {
    margin: 0.35em 0 0.45em;
    padding: 0.18rem 0 0.18rem 0.72rem;
    border-left: 2px solid var(--tp-accent);
    color: var(--tp-ink-secondary);
  }
  .comment-prose ul,
  .comment-prose ol {
    margin: 0.3em 0 0.45em;
    padding-left: 1.25rem;
  }
  .comment-prose li {
    margin: 0.14em 0;
  }
  .comment-prose code {
    font-family: var(--tp-font-mono);
    font-size: 0.84em;
    padding: 0.08rem 0.34rem;
    border-radius: 4px;
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
  }
  .comment-prose pre {
    margin: 0.4em 0 0.5em;
    padding: 0.58rem 0.76rem;
    border-radius: 8px;
    background: var(--tp-bg-inset);
    border: 1px solid var(--tp-border);
    overflow-x: auto;
  }
  .comment-prose pre code {
    padding: 0;
    background: transparent;
    font-size: 0.8rem;
    line-height: 1.55;
  }
  .comment-prose a {
    color: var(--tp-accent);
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  html[data-theme="light"] .comment-prose a {
    color: #1D4ED8;
  }
  .comment-prose del {
    opacity: 0.72;
  }

  /* Wave A — Mobile Discover Search Placement & Unified Smart-Sticky Topbars (<= 768px) */
  .tp-discover-mob-search {
    display: none;
  }
  @media (max-width: 860px) {
    .tp-discover-rail > .tp-discover-search-wrap {
      display: none !important;
    }
    .tp-discover-main {
      display: contents;
    }
    .tp-discover-sticky-head {
      order: 1;
    }
    .tp-discover-main > [data-discover-panel] {
      order: 2;
      min-width: 0;
    }
    .tp-discover-mob-search {
      display: flex;
      margin-bottom: 0.55rem;
    }
  }
  @media (max-width: 768px) {
    .tp-mobile-smart-sticky {
      position: sticky !important;
      top: 0;
      z-index: 40;
      margin-inline: -0.75rem !important;
      padding-inline: 0.75rem !important;
      padding-top: 0.45rem !important;
      background: color-mix(in srgb, var(--tp-bg) 94%, transparent);
      backdrop-filter: blur(20px) saturate(165%);
      -webkit-backdrop-filter: blur(20px) saturate(165%);
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease;
      will-change: transform;
    }
    html[data-theme="light"] .tp-mobile-smart-sticky {
      background: rgba(244, 245, 248, 0.95);
    }
    .tp-mobile-smart-sticky.is-sticky-stuck {
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.22);
    }
    html[data-theme="light"] .tp-mobile-smart-sticky.is-sticky-stuck {
      box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08);
    }
    .tp-mobile-smart-sticky.is-sticky-hidden {
      transform: translateY(calc(-100% - 8px));
    }
    .tp-discover-sticky-head.tp-mobile-smart-sticky {
      padding-bottom: 0;
      margin-bottom: 0.78rem;
    }
    .tp-discover-sticky-head.tp-mobile-smart-sticky .tp-discover-filter-bar {
      margin-bottom: 0;
      padding-bottom: 0.58rem;
    }
    .tp-mobile-toolbar.tp-mobile-smart-sticky {
      padding-bottom: 0.58rem !important;
      margin-bottom: 0 !important;
    }
    .tp-poster-action-bar.tp-mobile-smart-sticky {
      padding-top: max(0.75rem, env(safe-area-inset-top, 0px)) !important;
      padding-bottom: 0.58rem !important;
      margin-top: -0.85rem !important;
      margin-bottom: 0 !important;
      border-bottom: 1px solid var(--tp-border);
    }
  }
  @media (display-mode: standalone) and (max-width: 768px) {
    .tp-poster-action-bar.tp-mobile-smart-sticky {
      margin-top: calc(-0.85rem - env(safe-area-inset-top, 0px)) !important;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .tp-mobile-smart-sticky {
      transition: none !important;
    }
  }

  /* Wave A — Mobile /settings Overview Quiet "About" Grouped Card */
  .tp-settings-mob-about-group {
    display: flex;
    flex-direction: column;
    gap: 0.42rem;
    margin-top: 0.25rem;
  }
  .tp-settings-mob-group-label {
    padding: 0 0.35rem;
    font-size: 0.73rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: var(--tp-ink-muted);
  }
  .tp-settings-mob-about-row {
    min-height: 48px !important;
    padding-top: 0.68rem !important;
    padding-bottom: 0.68rem !important;
  }

  /* Wave A — Work Detail Dual-Tab (评价 | 随笔) + Shared 3-Sort + Card Grid <-> List */
  .tp-work-tabs-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.75rem 1rem;
    margin-bottom: 0.9rem;
    padding-bottom: 0.62rem;
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-work-dual-tabs {
    display: inline-flex;
    align-items: center;
    gap: 1.15rem;
  }
  .tp-work-dual-tab {
    position: relative;
    display: inline-flex;
    align-items: baseline;
    gap: 0.36rem;
    padding: 0.22rem 0 0.42rem;
    margin-bottom: -0.62rem;
    font-size: 1.05rem;
    font-weight: 600;
    line-height: 1.25;
    color: var(--tp-ink-muted);
    text-decoration: none;
    border-bottom: 2px solid transparent;
    transition: color 0.15s ease, border-color 0.15s ease;
    white-space: nowrap;
  }
  .tp-work-dual-tab:hover {
    color: var(--tp-ink);
  }
  .tp-work-dual-tab.is-active {
    color: var(--tp-ink);
    font-weight: 700;
    border-bottom-color: var(--tp-accent);
  }
  .tp-work-tab-count {
    font-family: var(--tp-font-mono);
    font-size: 0.78rem;
    font-weight: 500;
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
    flex-wrap: wrap;
  }
  .tp-work-layout-toggle {
    display: inline-flex;
    align-items: center;
    padding: 0.22rem;
    border-radius: 12px;
    border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset);
    gap: 0.2rem;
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
  @media (max-width: 768px) {
    .tp-work-layout-toggle {
      display: none !important;
    }
    .tp-work-tabs-toolbar {
      gap: 0.55rem 0.75rem;
    }
    .tp-work-dual-tab {
      font-size: 0.96rem;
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
`;
