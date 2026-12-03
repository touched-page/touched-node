export const WAVE_D_CATALOG_CSS = `
  /* Wave D — In-App Federated Catalog Search (+ Add Work Modal & /works/search Page) */
  :root { --tp-linuxdo-ring: rgba(255, 255, 255, 0.22); }
  html[data-theme="light"] { --tp-linuxdo-ring: rgba(15, 23, 42, 0.16); }
  .tp-linuxdo-logo { display: block; flex-shrink: 0; }
  .tp-oauth-btn-primary .tp-linuxdo-logo { --tp-linuxdo-ring: rgba(255, 255, 255, 0.42); }

  .tp-catalog-search-row {
    display: flex; align-items: center; gap: 0.48rem; min-width: 0;
  }
  .tp-add-work-dialog { width: min(600px, 94vw); }
  .tp-add-work-dialog .tp-add-work-search-box {
    box-sizing: border-box; flex: 1 1 0; min-width: 0; height: var(--tp-ctrl-sm, 32px);
    margin: 0; padding: 0 0.6rem; border-radius: 8px;
  }
  .tp-catalog-search-btn { box-sizing: border-box; flex-shrink: 0; white-space: nowrap; }
  .tp-catalog-search-btn.is-loading { opacity: 0.78; cursor: wait; }
  .tp-catalog-search-btn svg { flex-shrink: 0; }
  .tp-catalog-media-pills {
    display: flex; align-items: center; flex-wrap: wrap; gap: 0.36rem; margin: 0.58rem 0 0.72rem;
  }
  .tp-catalog-media-pill {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-xs, 28px); padding: 0 0.68rem; border-radius: 999px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset); color: var(--tp-ink-secondary);
    font-family: inherit; font-size: 0.75rem; font-weight: 600; line-height: 1; white-space: nowrap;
    cursor: pointer; transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .tp-catalog-media-pill:hover {
    border-color: var(--tp-border-strong); background: var(--tp-bg-hover); color: var(--tp-ink);
  }
  .tp-catalog-media-pill:focus-visible,
  .tp-catalog-source-chip:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: 2px; }
  .tp-catalog-media-pill.is-active {
    background: var(--tp-accent-soft); border-color: var(--tp-accent-border); color: var(--tp-accent);
  }
  html[data-theme="light"] .tp-catalog-media-pill,
  html[data-theme="light"] .tp-catalog-source-chip {
    background: #FFFFFF; border-color: var(--tp-border-strong); color: #475569;
  }
  html[data-theme="light"] .tp-catalog-media-pill:hover,
  html[data-theme="light"] .tp-catalog-source-chip:hover {
    border-color: rgba(37, 99, 235, 0.34); background: #F8FAFC; color: #0F172A;
  }
  html[data-theme="light"] .tp-catalog-media-pill.is-active,
  html[data-theme="light"] .tp-catalog-source-chip.is-active {
    background: rgba(59, 130, 246, 0.12); border-color: rgba(37, 99, 235, 0.36); color: #1D4ED8;
  }

  /* Progressive Multi-Source Filter Chips (Visible ONLY for >= 2 Distinct External Sources) */
  .tp-catalog-ext-head { flex-wrap: wrap; align-items: center; gap: 0.42rem 0.65rem; }
  .tp-catalog-sec-head-main {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.42rem 0.56rem;
    min-width: 0; flex: 1 1 auto;
  }
  .tp-catalog-source-chips {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.3rem;
    min-width: 0; max-width: 100%;
  }
  .tp-catalog-source-chip {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 0.3rem;
    height: var(--tp-ctrl-xs, 28px); padding: 0 0.58rem; border-radius: 999px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset); color: var(--tp-ink-secondary);
    font-family: inherit; font-size: 0.72rem; font-weight: 600; line-height: 1; white-space: nowrap;
    cursor: pointer; flex-shrink: 0;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .tp-catalog-source-chip:hover {
    border-color: var(--tp-border-strong); background: var(--tp-bg-hover); color: var(--tp-ink);
  }
  .tp-catalog-source-chip.is-active {
    background: var(--tp-accent-soft); border-color: var(--tp-accent-border); color: var(--tp-accent);
  }
  .tp-catalog-source-chip svg {
    width: 14px; height: 14px; border-radius: 50%; display: block; flex-shrink: 0;
  }
  .tp-catalog-row[hidden] { display: none !important; }

  .tp-catalog-inline-hint {
    margin: -0.35rem 0 0.6rem; font-size: 0.76rem; font-weight: 500; line-height: 1.4; color: var(--tp-rose-ink);
  }
  .tp-catalog-inline-hint[hidden], .tp-catalog-sec-head[hidden], .tp-catalog-sec-note[hidden],
  .tp-catalog-ext-section[hidden], .tp-catalog-status[hidden], .tp-catalog-skeleton-list[hidden],
  .tp-catalog-ext-create-row[hidden], .tp-catalog-source-chips[hidden], .tp-add-work-empty-actions [hidden],
  .tp-ws-search-clear[hidden], .tp-ws-empty[hidden], .tp-byok-actions [hidden] {
    display: none !important;
  }

  /* Local-Only Browser BYOK Settings Section (#settings-keys -> #catalog-byok) */
  .tp-byok-status {
    height: auto; min-height: 22px; padding: 0.12rem 0.56rem; line-height: 1.35;
    white-space: normal; max-width: 100%;
  }
  .tp-byok-privacy-note { margin: 0; }
  .tp-byok-actions {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-top: 0.15rem;
  }

  /* Modal Flex-Column Shell: Pinned Title/Close, Single Inner Vertical Scroller, Zero Box-in-Box */
  .tp-add-work-dialog[open] {
    display: flex; flex-direction: column; overflow: hidden;
  }
  .tp-add-work-dialog .tp-add-work-head,
  .tp-add-work-dialog .tp-add-work-tabs,
  .tp-add-work-dialog .tp-catalog-search-row,
  .tp-add-work-dialog .tp-catalog-media-pills,
  .tp-add-work-dialog .tp-catalog-inline-hint,
  .tp-add-work-dialog .tp-add-work-footer { flex-shrink: 0; }
  .tp-add-work-dialog .tp-add-work-panel[hidden] { display: none !important; }
  .tp-add-work-dialog .tp-add-work-panel[data-add-work-panel="search"] {
    display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; overflow: hidden;
  }
  .tp-add-work-dialog .tp-add-work-panel[data-add-work-panel="create"] {
    flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
  }
  .tp-add-work-dialog .tp-add-work-scroll-area {
    display: flex; flex-direction: column; gap: 0.55rem; flex: 1 1 auto; min-height: 0;
    max-height: none; overflow-y: auto; overscroll-behavior: contain; padding-right: 0.1rem;
  }
  .tp-add-work-dialog .tp-add-work-scroll-area > * { flex-shrink: 0; }
  .tp-add-work-dialog .tp-add-work-scroll-area .tp-add-work-results {
    flex: 0 0 auto; min-height: 0; max-height: none; overflow: visible; padding-right: 0; gap: 0;
  }
  .tp-add-work-dialog .tp-add-work-scroll-area .tp-add-work-results:empty { display: none; }
  .tp-add-work-dialog .tp-add-work-scroll-area[data-has-local="0"] .tp-catalog-ext-section {
    padding-top: 0; border-top: none;
  }
  .tp-add-work-dialog .tp-add-work-empty {
    border: none; border-radius: 0; border-top: 1px solid var(--tp-border);
    background: transparent; padding: 1.05rem 0.45rem;
  }
  .tp-add-work-empty-actions {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.48rem;
  }
  .tp-catalog-sec-head {
    display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; min-width: 0;
  }
  .tp-catalog-sec-title {
    margin: 0; font-size: 0.78rem; font-weight: 700; color: var(--tp-ink-secondary); letter-spacing: 0.01em;
    flex-shrink: 0;
  }
  .tp-catalog-sec-count {
    font-family: var(--tp-font-mono); font-size: 0.72rem; font-weight: 600;
    color: var(--tp-ink-muted); font-variant-numeric: tabular-nums; flex-shrink: 0;
  }
  .tp-catalog-sec-note { font-size: 0.72rem; font-weight: 500; color: var(--tp-amber); text-align: right; }
  html[data-theme="light"] .tp-catalog-sec-note { color: #B45309; }
  .tp-catalog-ext-section {
    display: flex; flex-direction: column; gap: 0.42rem; padding-top: 0.6rem; border-top: 1px solid var(--tp-border);
  }
  .tp-catalog-results, .tp-catalog-skeleton-list { display: flex; flex-direction: column; gap: 0; }
  .tp-catalog-status {
    margin: 0; padding: 0.85rem 0.5rem; text-align: center; font-size: 0.82rem; color: var(--tp-ink-secondary);
  }
  .tp-catalog-ext-create-row {
    display: flex; justify-content: center; padding: 0.45rem 0 0.1rem;
  }
  .tp-catalog-ext-create-link {
    border: none; background: transparent; padding: 0.25rem 0.5rem; border-radius: 6px;
    color: var(--tp-ink-muted); font-family: inherit; font-size: 0.78rem; font-weight: 600;
    cursor: pointer; transition: color 0.14s ease, background 0.14s ease;
  }
  .tp-catalog-ext-create-link:hover { color: var(--tp-accent); background: var(--tp-accent-soft); }

  /* Hairline Rows Inside Modal (Zero Box-in-Box, 2-Line Title Wrap, Desktop 56x84 Covers) */
  .tp-add-work-dialog .tp-add-work-row,
  .tp-add-work-dialog .tp-catalog-row,
  .tp-add-work-dialog .tp-catalog-skel-row {
    display: flex; align-items: center; gap: 0.85rem; padding: 0.64rem 0.25rem;
    border: none; border-radius: 0; border-top: 1px solid var(--tp-border);
    background: transparent; min-width: 0; transition: background 0.14s ease;
  }
  .tp-add-work-dialog .tp-add-work-row:last-child,
  .tp-add-work-dialog .tp-catalog-row:last-child,
  .tp-add-work-dialog .tp-catalog-skel-row:last-child {
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-add-work-dialog .tp-add-work-row:hover,
  .tp-add-work-dialog .tp-catalog-row:hover { background: rgba(255, 255, 255, 0.032); }
  html[data-theme="light"] .tp-add-work-dialog .tp-add-work-row,
  html[data-theme="light"] .tp-add-work-dialog .tp-catalog-row,
  html[data-theme="light"] .tp-add-work-dialog .tp-catalog-skel-row { background: transparent; }
  html[data-theme="light"] .tp-add-work-dialog .tp-add-work-row:hover,
  html[data-theme="light"] .tp-add-work-dialog .tp-catalog-row:hover { background: rgba(15, 23, 42, 0.032); }

  /* Desktop 56x84px 2:3 Covers Across Both + Add Work Modal & /works/search */
  .tp-add-work-dialog .tp-add-work-thumb-wrap,
  .tp-catalog-thumb-wrap,
  .tp-ws-thumb-wrap,
  .tp-ws-results .tp-catalog-thumb-wrap {
    position: relative; width: 56px; height: 84px; aspect-ratio: 2 / 3; border-radius: 6px;
    overflow: hidden; flex-shrink: 0; border: 1px solid var(--tp-poster-hairline);
    background: var(--tp-bg-inset); display: block; isolation: isolate;
  }
  .tp-catalog-thumb, .tp-ws-thumb, .tp-add-work-thumb {
    width: 100%; height: 100%; object-fit: cover; display: block;
  }
  .tp-catalog-thumb-wrap.is-square-artwork .tp-catalog-thumb,
  .tp-ws-thumb-wrap.is-square-artwork .tp-ws-thumb,
  .tp-add-work-thumb-wrap.is-square-artwork .tp-add-work-thumb {
    object-fit: contain;
  }
  .tp-catalog-meta, .tp-ws-meta {
    flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 0.24rem;
  }
  .tp-catalog-item-title-row { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.3rem; min-width: 0; }
  .tp-add-work-dialog .tp-add-work-item-title,
  .tp-add-work-dialog .tp-catalog-item-title-text,
  .tp-add-work-dialog .tp-catalog-item-title-link {
    font-size: 0.88rem; font-weight: 700; line-height: 1.35; color: var(--tp-ink); text-decoration: none;
    white-space: normal; overflow: hidden; text-overflow: ellipsis;
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;
    overflow-wrap: anywhere; min-width: 0;
  }
  .tp-catalog-item-title-link:hover, .tp-ws-item-title:hover { color: var(--tp-accent); }
  .tp-catalog-item-sub, .tp-ws-item-sub {
    display: flex; align-items: flex-start; gap: 0.36rem; min-width: 0;
    font-size: 0.75rem; line-height: 1.38; color: var(--tp-ink-secondary);
  }
  .tp-catalog-sub-text {
    min-width: 0; white-space: normal; overflow: hidden; text-overflow: ellipsis;
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;
    overflow-wrap: anywhere;
  }
  .tp-catalog-source-badge, .tp-catalog-badge-strip {
    display: inline-flex; align-items: center; gap: 0.24rem; flex-shrink: 0; margin-top: 0.06rem;
  }
  .tp-catalog-source-badge svg, .tp-catalog-badge-strip svg {
    width: 18px; height: 18px; border-radius: 50%; display: block; flex-shrink: 0;
  }
  .tp-catalog-materialize-btn, .tp-ws-collect-btn { flex-shrink: 0; }
  .tp-catalog-added-link {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-sm, 32px); padding: 0 0.68rem; border-radius: 8px;
    border: 1px solid rgba(16, 185, 129, 0.28); background: var(--tp-emerald-soft); color: var(--tp-emerald);
    font-size: 0.76rem; font-weight: 600; line-height: 1; white-space: nowrap; text-decoration: none;
    flex-shrink: 0; transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
  }
  .tp-catalog-added-link:hover { border-color: var(--tp-emerald); color: var(--tp-emerald); }
  html[data-theme="light"] .tp-catalog-added-link { color: #047857; border-color: rgba(5, 150, 105, 0.28); }
  html[data-theme="light"] .tp-catalog-added-link:hover { color: #065F46; border-color: #059669; }

  /* Compact NSFW Veil Inside 56x84 & 44x66 Catalog Covers */
  .tp-catalog-thumb-wrap.tp-nsfw-cover .tp-nsfw-veil-pill,
  .tp-ws-thumb-wrap.tp-nsfw-cover .tp-nsfw-veil-pill,
  .tp-add-work-thumb-wrap.tp-nsfw-cover .tp-nsfw-veil-pill { width: 22px; height: 22px; padding: 0; gap: 0; }
  .tp-catalog-thumb-wrap.tp-nsfw-cover .tp-nsfw-veil-pill > span,
  .tp-ws-thumb-wrap.tp-nsfw-cover .tp-nsfw-veil-pill > span,
  .tp-add-work-thumb-wrap.tp-nsfw-cover .tp-nsfw-veil-pill > span,
  .tp-catalog-thumb-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip > span,
  .tp-ws-thumb-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip > span,
  .tp-add-work-thumb-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip > span { display: none; }
  .tp-catalog-thumb-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip,
  .tp-ws-thumb-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip,
  .tp-add-work-thumb-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip {
    left: 3px; bottom: 3px; width: 18px; height: 18px; padding: 0; justify-content: center;
  }

  /* Shimmer Skeleton Loader (Dark + Light) */
  @keyframes tp-catalog-shimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
  .tp-catalog-skel-block {
    border-radius: 6px;
    background: linear-gradient(90deg, rgba(255, 255, 255, 0.04) 25%, rgba(255, 255, 255, 0.11) 50%, rgba(255, 255, 255, 0.04) 75%);
    background-size: 200% 100%; animation: tp-catalog-shimmer 1.35s ease-in-out infinite;
  }
  html[data-theme="light"] .tp-catalog-skel-block {
    background: linear-gradient(90deg, rgba(15, 23, 42, 0.05) 25%, rgba(15, 23, 42, 0.11) 50%, rgba(15, 23, 42, 0.05) 75%);
    background-size: 200% 100%;
  }
  @media (prefers-reduced-motion: reduce) { .tp-catalog-skel-block { animation: none; } }
  .tp-catalog-skel-thumb,
  .tp-ws-section .tp-catalog-skel-thumb {
    width: 56px; height: 84px; aspect-ratio: 2 / 3; border-radius: 6px; flex-shrink: 0;
  }
  .tp-catalog-skel-meta { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 0.42rem; }
  .tp-catalog-skel-line { height: 12px; width: 62%; }
  .tp-catalog-skel-line.is-short { height: 10px; width: 42%; }
  .tp-catalog-skel-btn { width: 64px; height: var(--tp-ctrl-sm, 32px); border-radius: 8px; flex-shrink: 0; }

  /* Dedicated /works/search Page */
  .tp-works-search-page {
    width: 100%; max-width: 860px; margin: 0 auto; padding-bottom: 2.5rem;
    display: flex; flex-direction: column; gap: 1.05rem;
  }
  .tp-ws-head { display: flex; align-items: baseline; justify-content: space-between; gap: 0.75rem; }
  .tp-ws-title {
    margin: 0; font-size: 1.4rem; font-weight: 700; letter-spacing: -0.02em; line-height: 1.28; color: var(--tp-ink);
  }
  .tp-ws-search-form { display: flex; flex-direction: column; gap: 0; }
  .tp-ws-search-box {
    box-sizing: border-box; flex: 1 1 0; min-width: 0; height: var(--tp-ctrl-md, 36px); margin: 0;
    padding: 0 0.72rem; border-radius: 10px; border: 1px solid var(--tp-border-strong); background: var(--tp-bg-elevated);
  }
  html[data-theme="light"] .tp-ws-search-box { background: #FFFFFF; border-color: var(--tp-border-strong); }
  .tp-ws-search-box input { font-size: 0.86rem; }
  .tp-ws-search-clear {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    width: 22px; height: 22px; padding: 0; border: none; border-radius: 6px; background: transparent;
    color: var(--tp-ink-muted); cursor: pointer; flex-shrink: 0; transition: background 0.14s ease, color 0.14s ease;
  }
  .tp-ws-search-clear:hover { background: var(--tp-bg-inset); color: var(--tp-ink); }
  .tp-ws-submit-btn { height: var(--tp-ctrl-md, 36px); border-radius: 10px; }
  .tp-ws-guest-hint {
    margin: -0.2rem 0 0; font-size: 0.8rem; line-height: 1.45; color: var(--tp-ink-muted);
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.42rem;
  }
  .tp-ws-section { display: flex; flex-direction: column; gap: 0.55rem; }
  .tp-ws-section.tp-catalog-ext-section { padding-top: 0.85rem; border-top: 1px solid var(--tp-border); }
  .tp-ws-results { display: flex; flex-direction: column; gap: 0; }
  .tp-ws-row, .tp-ws-results .tp-catalog-row {
    display: flex; align-items: center; gap: 0.85rem; padding: 0.78rem 0.5rem;
    border-radius: 0; border: none; border-top: 1px solid var(--tp-border); background: transparent;
    min-width: 0; transition: background 0.14s ease;
  }
  .tp-ws-row:last-child, .tp-ws-results .tp-catalog-row:last-child { border-bottom: 1px solid var(--tp-border); }
  .tp-ws-row:hover, .tp-ws-results .tp-catalog-row:hover { background: rgba(255, 255, 255, 0.028); }
  html[data-theme="light"] .tp-ws-row, html[data-theme="light"] .tp-ws-results .tp-catalog-row { background: transparent; }
  html[data-theme="light"] .tp-ws-row:hover, html[data-theme="light"] .tp-ws-results .tp-catalog-row:hover { background: rgba(15, 23, 42, 0.028); }
  .tp-ws-item-title, .tp-ws-results .tp-catalog-item-title-link, .tp-ws-results .tp-catalog-item-title-text {
    font-size: 0.95rem; font-weight: 700; line-height: 1.35; color: var(--tp-ink); text-decoration: none;
    white-space: normal; overflow: visible; text-overflow: clip; overflow-wrap: anywhere;
  }
  .tp-ws-action { flex-shrink: 0; display: inline-flex; align-items: center; }
  .tp-ws-empty {
    padding: 1.45rem 0.75rem; text-align: center; border-top: 1px solid var(--tp-border);
    border-bottom: 1px solid var(--tp-border); display: flex; flex-direction: column; align-items: center; gap: 0.5rem;
  }
  .tp-ws-empty p { margin: 0; font-size: 0.86rem; color: var(--tp-ink-secondary); }
  .tp-works-search-page[data-ws-ext-active="1"] .tp-ws-empty {
    padding: 0.6rem 0; border-bottom: none; align-items: flex-start; text-align: left;
  }
  .tp-works-search-page[data-ws-ext-active="1"] .tp-ws-empty p {
    font-size: 0.8rem; color: var(--tp-ink-muted);
  }
  .tp-ws-section .tp-catalog-skel-row {
    display: flex; align-items: center; gap: 0.85rem; padding: 0.78rem 0.5rem;
    border-radius: 0; border: none; border-top: 1px solid var(--tp-border); background: transparent;
  }

  @media (max-width: 860px) {
    .tp-settings-shell[data-mobile-view="section"] .tp-settings-content {
      padding-bottom: 3.5rem;
    }
  }

  @media (max-width: 768px) {
    .tp-works-search-page { padding-bottom: calc(5.5rem + env(safe-area-inset-bottom, 0px)); gap: 0.85rem; }
    .tp-ws-title { font-size: 1.2rem; }
    .tp-catalog-search-row { gap: 0.4rem; }
    .tp-catalog-search-btn { padding: 0 0.68rem; font-size: 0.78rem; }
    .tp-catalog-media-pills {
      flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch;
      gap: 0.28rem; margin: 0.5rem 0 0.65rem;
    }
    .tp-catalog-media-pills::-webkit-scrollbar { display: none; }
    .tp-catalog-media-pill {
      flex-shrink: 0; height: var(--tp-ctrl-xs, 28px); padding: 0 0.52rem; font-size: 0.72rem;
    }
    .tp-ws-row, .tp-ws-results .tp-catalog-row, .tp-ws-section .tp-catalog-skel-row { padding: 0.72rem 0.1rem; gap: 0.72rem; }
    .tp-add-work-dialog { width: min(560px, calc(100vw - 20px)); max-height: min(82dvh, 640px); padding: 1rem; }
    .tp-add-work-dialog .tp-add-work-panel[data-add-work-panel="search"] { min-height: 0; }
    .tp-add-work-dialog .tp-add-work-scroll-area { max-height: none; }
    .tp-add-work-dialog .tp-add-work-scroll-area .tp-add-work-results { min-height: 0; max-height: none; overflow: visible; }
    .tp-add-work-dialog .tp-add-work-row,
    .tp-add-work-dialog .tp-catalog-row,
    .tp-add-work-dialog .tp-catalog-skel-row { padding: 0.58rem 0.1rem; gap: 0.68rem; }
  }

  /* Mobile <= 640px: 44x66px 2:3 Covers & Wrapping Source Chips */
  @media (max-width: 640px) {
    .tp-add-work-dialog .tp-add-work-thumb-wrap,
    .tp-catalog-thumb-wrap,
    .tp-ws-thumb-wrap,
    .tp-ws-results .tp-catalog-thumb-wrap,
    .tp-catalog-skel-thumb,
    .tp-ws-section .tp-catalog-skel-thumb {
      width: 44px; height: 66px; aspect-ratio: 2 / 3; border-radius: 6px;
    }
    .tp-catalog-source-chips {
      flex-wrap: wrap; overflow-x: visible; width: 100%; gap: 0.3rem;
    }
    .tp-ws-row, .tp-ws-results .tp-catalog-row, .tp-ws-section .tp-catalog-skel-row,
    .tp-add-work-dialog .tp-add-work-row,
    .tp-add-work-dialog .tp-catalog-row,
    .tp-add-work-dialog .tp-catalog-skel-row { gap: 0.66rem; }
  }
`;
