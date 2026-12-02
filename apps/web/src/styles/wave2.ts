export const WAVE2_CSS = `
  /* Wave 2 — Add Work Modal & Theme List Inline CTA (P1 #1) */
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
  .tp-add-work-dialog {
    width: min(560px, 94vw); max-height: min(86vh, 680px);
    padding: 1.15rem 1.25rem; border-radius: 18px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-surface-popover);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    color: var(--tp-ink); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 24px 56px -12px rgba(0, 0, 0, 0.72);
    overflow-y: auto; box-sizing: border-box;
  }
  .tp-add-work-dialog::backdrop {
    background: rgba(0, 0, 0, 0.64); backdrop-filter: blur(6px);
  }
  html[data-theme="light"] .tp-add-work-dialog::backdrop {
    background: rgba(15, 23, 42, 0.28);
  }
  html[data-theme="light"] .tp-add-work-dialog {
    box-shadow: 0 20px 48px -12px rgba(15, 23, 42, 0.2);
  }
  .tp-add-work-head {
    display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
    margin-bottom: 0.85rem;
  }
  .tp-add-work-title { font-size: 1.08rem; margin: 0; line-height: 1.3; }
  .tp-add-work-close { width: var(--tp-ctrl-sm); height: var(--tp-ctrl-sm); }
  .tp-add-work-tabs {
    display: grid; grid-template-columns: 1fr 1fr; width: 100%; height: var(--tp-ctrl-md); margin-bottom: 0.85rem;
  }
  .tp-add-work-panel[hidden] { display: none !important; }
  .tp-add-work-search-box { margin-bottom: 0.75rem; height: 38px; border-radius: 10px; }
  .tp-add-work-results {
    display: flex; flex-direction: column; gap: 0.45rem;
    max-height: 44vh; overflow-y: auto; padding-right: 0.1rem;
  }
  .tp-add-work-row {
    display: flex; align-items: center; gap: 0.7rem; padding: 0.48rem 0.6rem;
    border-radius: 11px; border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .tp-add-work-row:hover { border-color: var(--tp-border-strong); background: var(--tp-bg-elevated); }
  .tp-add-work-thumb-wrap {
    position: relative; width: 34px; height: 51px; border-radius: 5px; overflow: hidden;
    flex-shrink: 0; border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
    display: block; isolation: isolate;
  }
  .tp-add-work-thumb {
    width: 100%; height: 100%; object-fit: cover; display: block;
  }
  .tp-add-work-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.15rem; }
  .tp-add-work-item-title {
    font-size: 0.86rem; font-weight: 700; color: var(--tp-ink);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-add-work-item-sub {
    font-size: 0.74rem; color: var(--tp-ink-secondary);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-add-work-pick-btn { flex-shrink: 0; height: 30px; padding: 0 0.7rem; font-size: 0.76rem; }
  .tp-add-work-added-tag {
    flex-shrink: 0; font-size: 0.74rem; font-weight: 600; color: var(--tp-emerald);
    padding: 0.2rem 0.55rem; border-radius: 999px; background: var(--tp-emerald-soft);
  }
  .tp-add-work-empty[hidden] { display: none !important; }
  .tp-add-work-empty {
    text-align: center; padding: 1.35rem 0.75rem; border-radius: 12px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
    display: flex; flex-direction: column; align-items: center; gap: 0.65rem;
  }
  .tp-add-work-empty p { margin: 0; font-size: 0.84rem; color: var(--tp-ink-secondary); }
  .tp-add-work-form { display: flex; flex-direction: column; gap: 0.75rem; }
  .tp-add-work-error {
    margin: 0; padding: 0.5rem 0.75rem; border-radius: 8px; font-size: 0.8rem; font-weight: 600;
    background: var(--tp-rose-bg); color: var(--tp-rose-ink);
  }
  .tp-add-work-form-actions {
    display: flex; align-items: center; justify-content: flex-end; gap: 0.55rem; padding-top: 0.25rem;
  }
  .tp-add-work-footer {
    margin-top: 0.95rem; padding-top: 0.75rem; border-top: 1px solid var(--tp-border);
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem;
    font-size: 0.76rem; color: var(--tp-ink-muted);
  }
  .tp-inline-link {
    color: var(--tp-accent); font-weight: 600; text-decoration: none;
  }
  .tp-inline-link:hover { text-decoration: underline; }

  /* Shared Mobile Toolbar (.tp-mobile-toolbar — 0.0px symmetric 1-row 36px shell across 库 & 随笔) */
  .tp-mob-more-wrap {
    position: relative; display: inline-flex; flex-shrink: 0;
  }
  .tp-mob-more-trigger.is-open {
    border-color: var(--tp-accent) !important;
    background: var(--tp-accent-soft) !important;
    color: var(--tp-accent) !important;
    box-shadow: 0 0 0 2px var(--tp-accent-soft);
  }
  .tp-mob-more-popover {
    left: auto; right: 0; min-width: 196px; max-width: calc(100vw - 24px);
    transform-origin: top right;
  }
  .tp-mob-more-item {
    width: 100%; border: none; background: transparent; color: var(--tp-ink);
    padding: 0.56rem 0.68rem; border-radius: 8px; font-family: var(--tp-font-sans);
    font-size: 0.82rem; font-weight: 500; line-height: 1.3; min-width: 0;
    display: flex; align-items: center; gap: 0.55rem; cursor: pointer;
    text-align: left; text-decoration: none; box-sizing: border-box;
    transition: background 0.12s ease, color 0.12s ease;
  }
  .tp-mob-more-item[hidden] {
    display: none !important;
  }
  .tp-mob-more-label {
    flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .tp-more-edit-topic-item {
    font-weight: 600; color: var(--tp-accent);
  }
  .tp-more-edit-topic-item svg {
    color: var(--tp-accent);
  }
  .tp-mob-more-item svg {
    flex-shrink: 0; color: var(--tp-ink-secondary); transition: color 0.12s ease;
  }
  .tp-mob-more-item:hover,
  .tp-mob-more-item:focus-visible {
    background: rgba(59, 130, 246, 0.14); color: var(--tp-ink); outline: none;
  }
  .tp-mob-more-item:hover svg,
  .tp-mob-more-item:focus-visible svg {
    color: var(--tp-accent);
  }
  html[data-theme="light"] .tp-mob-more-item:hover,
  html[data-theme="light"] .tp-mob-more-item:focus-visible {
    background: var(--tp-accent-soft); color: var(--tp-accent);
  }
  .tp-mob-more-item.is-copied {
    color: #10B981;
  }
  .tp-mob-more-item.is-copied svg {
    color: #10B981;
  }
  html[data-theme="light"] .tp-mob-more-item.is-copied,
  html[data-theme="light"] .tp-mob-more-item.is-copied svg {
    color: #047857;
  }
  .tp-mob-more-item.is-copied::after {
    display: none !important;
  }
  .tp-mob-more-count {
    margin-left: auto; font-family: var(--tp-font-mono); font-size: 0.72rem;
    color: var(--tp-ink-muted); font-variant-numeric: tabular-nums;
  }
  .tp-mob-more-sep {
    height: 1px; margin: 0.28rem 0.4rem; background: var(--tp-border);
  }
  @media (max-width: 768px) {
    .tp-mobile-toolbar {
      position: relative;
      display: flex; flex-direction: column; gap: 0;
      padding: 0 0 0.65rem; margin: 0;
      border-bottom: 1px solid var(--tp-border); min-width: 0; overflow: visible;
    }
    .tp-mobile-toolbar-row {
      display: flex; align-items: center; gap: 0.45rem;
      min-width: 0; width: 100%; height: var(--tp-ctrl-md);
      padding: 0; margin: 0; border: none; overflow: visible;
    }
    .tp-mobile-toolbar-row .tp-mobile-toolbar-search {
      box-sizing: border-box; flex: 1 1 0; min-width: 0; width: auto;
      height: var(--tp-ctrl-md); margin: 0; padding: 0 0.68rem; border-radius: 10px;
      border: 1px solid var(--tp-border-strong); background: var(--tp-bg-elevated);
      color: var(--tp-ink-secondary);
    }
    .tp-mobile-toolbar-row .tp-mobile-toolbar-search input {
      font-size: 0.82rem; min-width: 0;
    }
    .tp-mobile-toolbar-row .tp-mob-more-wrap {
      width: var(--tp-ctrl-md); height: var(--tp-ctrl-md); flex-shrink: 0;
    }
    .tp-mobile-toolbar-row .tp-mobile-toolbar-btn,
    .tp-mobile-toolbar-row .pn-mob-action-btn,
    .tp-mobile-toolbar-row .pn-mob-action-btn.tp-icon-btn {
      position: relative;
      box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
      width: var(--tp-ctrl-md); height: var(--tp-ctrl-md); min-width: var(--tp-ctrl-md); padding: 0 !important;
      flex-shrink: 0; border-radius: 10px;
      border: 1px solid var(--tp-border-strong); background: var(--tp-bg-elevated); color: var(--tp-ink);
      font-family: var(--tp-font-sans); line-height: 1; text-decoration: none; cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
    }
    .tp-mobile-toolbar-row .tp-mobile-toolbar-btn:not(.is-active):hover,
    .tp-mobile-toolbar-row .pn-mob-action-btn:not(.is-active):hover {
      border-color: var(--tp-accent); background: var(--tp-accent-soft); color: var(--tp-accent);
    }
    .tp-mobile-toolbar-row .tp-mobile-toolbar-btn.pn-filter-trigger.is-active,
    html[data-theme="light"] .tp-mobile-toolbar-row .tp-mobile-toolbar-btn.pn-filter-trigger.is-active {
      background: linear-gradient(135deg, #3B82F6, #2563EB); border-color: #60A5FA; color: #FFFFFF;
      box-shadow: 0 3px 10px -2px rgba(37, 99, 235, 0.45);
    }
    .tp-mobile-toolbar-row .tp-mobile-toolbar-btn.pn-filter-trigger.is-active:hover,
    html[data-theme="light"] .tp-mobile-toolbar-row .tp-mobile-toolbar-btn.pn-filter-trigger.is-active:hover {
      filter: brightness(1.06); color: #FFFFFF;
    }
    .tp-mobile-toolbar-row .tp-mobile-toolbar-btn:focus-visible,
    .tp-mobile-toolbar-row .pn-mob-action-btn:focus-visible {
      outline: none; border-color: var(--tp-accent); box-shadow: 0 0 0 2px var(--tp-accent-soft);
    }
  }

  /* Wave 2 — /login Dual-Tab & Header Logout (P1 #3 & #9) */
  .tp-auth-mode-tabs {
    display: grid; grid-template-columns: 1fr 1fr; width: 100%; height: 40px; margin-top: 0.85rem;
  }
  .tp-auth-mode-tabs .tp-seg-btn { justify-content: center; height: 100%; font-weight: 600; }
  .tp-settings-form[hidden] { display: none !important; }
  .dropdown-logout-form { margin: 0; width: 100%; }
  .dropdown-menu-danger:hover {
    background: rgba(244, 63, 94, 0.12); color: #F43F5E;
  }
  .dropdown-menu-danger:hover .dropdown-item-left svg { color: #F43F5E; }

  /* Wave 2 — Comments Tab Context Card (P1 #4) */
  .tp-comments-context-card {
    background: var(--tp-bg-card); border: 1px solid var(--tp-border);
    border-radius: 16px; padding: 1rem 1.2rem; margin-bottom: 1.25rem;
    box-shadow: var(--tp-shadow); display: flex; flex-direction: column; gap: 0.65rem;
  }
  .tp-comments-ctx-top {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.65rem;
  }
  .tp-comments-ctx-author { display: inline-flex; align-items: center; gap: 0.6rem; min-width: 0; }
  .tp-comments-ctx-meta { display: flex; flex-direction: column; gap: 0.1rem; min-width: 0; }
  .tp-comments-ctx-name {
    color: var(--tp-ink); font-size: 0.88rem; text-decoration: none;
    display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 0.35rem;
  }
  .tp-comments-ctx-date { font-size: 0.74rem; color: var(--tp-ink-muted); }
  .tp-comments-ctx-back { height: 30px; padding: 0 0.75rem; font-size: 0.78rem; white-space: nowrap; }
  .tp-comments-ctx-title { font-size: 1.08rem; line-height: 1.38; margin: 0; }
  .tp-comments-ctx-title a { color: var(--tp-ink); text-decoration: none; }
  .tp-comments-ctx-title a:hover { color: var(--tp-accent); }
  .tp-comments-ctx-excerpt {
    margin: 0; font-size: 0.86rem; line-height: 1.62; color: var(--tp-ink-secondary);
  }
  .tp-comments-ctx-works { margin-top: 0.1rem; }

  /* Wave 2 — Folded Earlier Logs Drawer (P1 #5) */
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

  /* Wave 2 — Discover Search Clear, Empty State & Mobile 2-Line Poster Title Wrap (P1 #6) */
  #np-discover-search::-webkit-search-cancel-button,
  [data-mob-lib-search]::-webkit-search-cancel-button,
  [data-add-work-search]::-webkit-search-cancel-button {
    -webkit-appearance: none; appearance: none;
  }
  .tp-discover-search-clear { flex-shrink: 0; }
  [data-discover-trending-section][hidden],
  .tp-discover-search-empty[hidden] { display: none !important; }
  .tp-discover-search-empty {
    text-align: center; padding: 2rem 1.25rem;
    display: flex; flex-direction: column; align-items: center; gap: 0.85rem;
  }
  .tp-discover-search-empty-text { margin: 0; font-size: 0.9rem; color: var(--tp-ink-secondary); }
  @media (max-width: 768px) {
    .emby-poster-wall .poster-title {
      white-space: normal !important;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
      line-height: 1.32;
    }
  }

  /* Wave 2 — TierMaker Save Toast + Undo & Accessible Quick Tier Picker (P1 #7) */
  .tp-tm-toast {
    position: fixed; left: 50%; bottom: 1.5rem; transform: translateX(-50%);
    z-index: 430; display: inline-flex; align-items: center; gap: 0.65rem;
    padding: 0.5rem 0.9rem; border-radius: 999px;
    background: var(--tp-surface-popover); border: 1px solid var(--tp-border-strong);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 14px 36px rgba(0, 0, 0, 0.62);
    color: var(--tp-ink); font-size: 0.82rem; font-weight: 600;
  }
  html[data-theme="light"] .tp-tm-toast {
    box-shadow: 0 12px 28px -8px rgba(15, 23, 42, 0.18), 0 0 0 1px rgba(15, 23, 42, 0.05);
  }
  .tp-tm-toast[hidden] { display: none !important; }
  .tp-tm-toast-dot {
    width: 7px; height: 7px; border-radius: 999px; background: var(--tp-emerald); flex-shrink: 0;
  }
  .tp-tm-toast-undo {
    border: 1px solid rgba(59, 130, 246, 0.35); background: var(--tp-accent-soft);
    color: var(--tp-accent); border-radius: 999px; padding: 0.16rem 0.62rem;
    font-size: 0.76rem; font-weight: 700; cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease;
  }
  .tp-tm-toast-undo:hover { background: var(--tp-accent); color: #FFFFFF; }
  .tp-tm-toast-undo[hidden] { display: none !important; }
  .tm-workbench .poster-card { position: relative; }
  .tp-tm-quick-btn {
    position: absolute; top: 0.35rem; left: 0.35rem; z-index: 5;
    width: 24px; height: 24px; padding: 0; border-radius: 7px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    background: rgba(9, 9, 11, 0.82); color: #F4F4F5;
    display: inline-flex; align-items: center; justify-content: center;
    cursor: pointer; opacity: 0; transition: opacity 0.15s ease, background 0.15s ease;
    backdrop-filter: blur(6px);
  }
  .tm-workbench .poster-card:hover .tp-tm-quick-btn,
  .tm-workbench .poster-card:focus-within .tp-tm-quick-btn,
  .tm-workbench .poster-card.is-tm-selected .tp-tm-quick-btn,
  .tp-tm-quick-btn:focus-visible { opacity: 1; }
  @media (hover: none) { .tp-tm-quick-btn { opacity: 0.88; } }
  .tp-tm-quick-btn:hover { background: var(--tp-accent); border-color: var(--tp-accent); }
  .tp-tm-quick-popover {
    position: fixed; z-index: 440; border-radius: 14px; padding: 0.45rem;
    background: var(--tp-surface-popover); border: 1px solid var(--tp-border-strong);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 20px 44px -8px rgba(0, 0, 0, 0.68);
    display: flex; flex-direction: column; gap: 0.2rem; box-sizing: border-box;
  }
  html[data-theme="light"] .tp-tm-quick-popover {
    box-shadow: 0 16px 36px -8px rgba(15, 23, 42, 0.18);
  }
  .tp-tm-quick-popover[hidden] { display: none !important; }
  .tp-tm-quick-head {
    padding: 0.3rem 0.55rem 0.42rem; font-size: 0.76rem; font-weight: 700;
    color: var(--tp-ink-secondary); border-bottom: 1px solid var(--tp-border);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-tm-quick-list { display: flex; flex-direction: column; gap: 0.12rem; padding: 0.15rem 0; }
  .tp-tm-quick-opt {
    display: flex; align-items: center; gap: 0.5rem; width: 100%;
    padding: 0.4rem 0.55rem; border-radius: 8px; border: none;
    background: transparent; color: var(--tp-ink); font-family: var(--tp-font-sans);
    font-size: 0.8rem; font-weight: 600; text-align: left; cursor: pointer;
    transition: background 0.12s ease, color 0.12s ease;
  }
  .tp-tm-quick-opt:hover { background: var(--tp-accent-soft); color: var(--tp-accent); }
  .tp-tm-quick-opt.is-current { background: var(--tp-accent-soft); color: var(--tp-accent); }
  .tp-tm-quick-swatch { width: 8px; height: 8px; margin: 0 2px; border-radius: 999px; flex-shrink: 0; background: #787882; }
  .tp-tm-quick-swatch[data-tier="5"] { background: var(--tp-tier-5-solid); }
  .tp-tm-quick-swatch[data-tier="4"] { background: var(--tp-tier-4-solid); }
  .tp-tm-quick-swatch[data-tier="3"] { background: var(--tp-tier-3-solid); }
  .tp-tm-quick-swatch[data-tier="2"] { background: var(--tp-tier-2-solid); }
  .tp-tm-quick-swatch[data-tier="1"] { background: var(--tp-tier-1-solid); }
  .tp-tm-quick-sep { height: 1px; margin: 0.22rem 0.35rem; background: var(--tp-border); }
  .tp-tm-quick-icon {
    width: 12px; height: 12px; display: inline-flex; align-items: center; justify-content: center;
    flex-shrink: 0; color: var(--tp-ink-secondary); transition: color 0.12s ease;
  }
  .tp-tm-quick-opt-pool { color: var(--tp-ink-secondary); }
  .tp-tm-quick-opt-pool:hover .tp-tm-quick-icon,
  .tp-tm-quick-opt-pool.is-current .tp-tm-quick-icon { color: var(--tp-accent); }
  .tp-tm-quick-foot {
    padding-top: 0.3rem; border-top: 1px solid var(--tp-border);
  }
  .tp-tm-quick-open-link {
    display: block; padding: 0.34rem 0.55rem; border-radius: 8px;
    font-size: 0.76rem; font-weight: 600; color: var(--tp-ink-secondary); text-decoration: none;
  }
  .tp-tm-quick-open-link:hover { background: var(--tp-bg-inset); color: var(--tp-ink); }

  /* Wave 2 — Settings Sticky/Bottom Save, Empty API Key Hint & Account Logout (P1 #9) */
  .tp-settings-profile-footer {
    display: flex; align-items: center; justify-content: flex-end; gap: 0.75rem;
    padding: 0.95rem 0 0.25rem;
  }
  .tp-settings-dirty-hint { font-size: 0.78rem; font-weight: 600; color: var(--tp-accent); }
  .tp-settings-dirty-hint[hidden] { display: none !important; }
  .tp-key-empty-hint {
    display: flex; flex-direction: column; gap: 0.38rem; padding: 0.85rem 1rem;
    border-radius: 12px; border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
  }
  .tp-key-empty-title { font-size: 0.84rem; color: var(--tp-ink); }
  .tp-key-empty-desc { margin: 0; font-size: 0.8rem; line-height: 1.55; color: var(--tp-ink-secondary); }
  .tp-settings-session-row {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem;
  }
  .tp-settings-session-actions { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.55rem; }
  .tp-settings-session-actions form { display: inline-flex; align-items: center; margin: 0; }
  .tp-setting-row-last { border-bottom: none; }
  @media (max-width: 768px) {
    .tp-settings-shell { padding-bottom: calc(6.5rem + env(safe-area-inset-bottom, 0px)); }
    .tp-settings-profile-footer {
      position: static;
      display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 0.55rem 0.75rem;
      margin: 0; padding: 0.9rem 0 0.25rem;
      border: none; border-radius: 0; background: transparent;
      backdrop-filter: none; -webkit-backdrop-filter: none; box-shadow: none;
    }
    .tp-tm-toast { bottom: calc(4.9rem + env(safe-area-inset-bottom, 0px)); }
  }
`;
