export const WORKS_SEARCH_CSS = `
  /* Full-Page Add Work Studio (/works/search) + Federated Catalog Search */
  .tp-catalog-search-row { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
  .tp-catalog-search-btn { box-sizing: border-box; flex-shrink: 0; white-space: nowrap; }
  .tp-catalog-search-btn.is-loading { opacity: 0.78; cursor: wait; }
  .tp-catalog-search-btn svg { flex-shrink: 0; }
  .tp-catalog-media-pills { display: flex; align-items: center; flex-wrap: wrap; gap: 0.38rem; margin: 0.62rem 0 0; }
  .tp-ws-filter-bar {
    display: flex; align-items: center; justify-content: space-between;
    flex-wrap: wrap; gap: 0.45rem 0.75rem; margin: 0.62rem 0 0; min-width: 0;
  }
  .tp-ws-filter-bar .tp-catalog-media-pills { margin: 0; min-width: 0; }
  .tp-ws-supported-sites-link {
    display: inline-flex; align-items: center; gap: 0.22rem; margin-left: auto;
    color: var(--tp-ink-muted); font-size: 0.76rem; font-weight: 500; line-height: 1.3;
    text-decoration: none; white-space: nowrap; flex-shrink: 0; border-radius: 4px;
    transition: color 0.14s ease;
  }
  .tp-ws-supported-sites-link svg { flex-shrink: 0; opacity: 0.78; transition: transform 0.14s ease, opacity 0.14s ease; }
  .tp-ws-supported-sites-link:hover, .tp-ws-supported-sites-link:focus-visible { color: var(--tp-accent); outline: none; }
  .tp-ws-supported-sites-link:hover span, .tp-ws-supported-sites-link:focus-visible span { text-decoration: underline; text-underline-offset: 2px; }
  .tp-ws-supported-sites-link:hover svg { opacity: 1; transform: translate(1px, -1px); }
  .tp-ws-supported-sites-link:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: 2px; }
  html[data-theme="light"] .tp-ws-supported-sites-link { color: #64748B; }
  html[data-theme="light"] .tp-ws-supported-sites-link:hover,
  html[data-theme="light"] .tp-ws-supported-sites-link:focus-visible { color: var(--tp-accent); }
  .tp-catalog-media-pill {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-xs, 28px); padding: 0 0.72rem; border-radius: 999px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset); color: var(--tp-ink-secondary);
    font-family: inherit; font-size: 0.75rem; font-weight: 600; line-height: 1; white-space: nowrap;
    cursor: pointer; transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .tp-catalog-media-pill:hover { border-color: var(--tp-border-strong); background: var(--tp-bg-hover); color: var(--tp-ink); }
  .tp-catalog-media-pill:focus-visible, .tp-catalog-source-chip:focus-visible,
  .tp-ws-switch-create-link:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: 2px; }
  .tp-catalog-media-pill.is-active { background: var(--tp-accent-soft); border-color: var(--tp-accent-border); color: var(--tp-accent); }
  html[data-theme="light"] .tp-catalog-media-pill,
  html[data-theme="light"] .tp-catalog-source-chip { background: #FFFFFF; border-color: var(--tp-border-strong); color: #475569; }
  html[data-theme="light"] .tp-catalog-media-pill:hover,
  html[data-theme="light"] .tp-catalog-source-chip:hover { border-color: rgba(37, 99, 235, 0.34); background: #F8FAFC; color: #0F172A; }
  html[data-theme="light"] .tp-catalog-media-pill.is-active,
  html[data-theme="light"] .tp-catalog-source-chip.is-active { background: rgba(59, 130, 246, 0.12); border-color: rgba(37, 99, 235, 0.36); color: #1D4ED8; }

  /* Progressive Multi-Source Filter Chips (Visible ONLY for >= 2 Distinct External Sources) */
  .tp-catalog-ext-head { flex-wrap: wrap; align-items: center; gap: 0.42rem 0.65rem; }
  .tp-catalog-sec-head-main { display: flex; flex-wrap: wrap; align-items: center; gap: 0.42rem 0.56rem; min-width: 0; flex: 1 1 auto; }
  .tp-catalog-source-chips { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.32rem; min-width: 0; max-width: 100%; }
  .tp-catalog-source-chip {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 0.32rem;
    height: var(--tp-ctrl-xs, 28px); padding: 0 0.6rem; border-radius: 999px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset); color: var(--tp-ink-secondary);
    font-family: inherit; font-size: 0.72rem; font-weight: 600; line-height: 1; white-space: nowrap;
    cursor: pointer; flex-shrink: 0; transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .tp-catalog-source-chip:hover { border-color: var(--tp-border-strong); background: var(--tp-bg-hover); color: var(--tp-ink); }
  .tp-catalog-source-chip.is-active { background: var(--tp-accent-soft); border-color: var(--tp-accent-border); color: var(--tp-accent); }
  .tp-catalog-source-chip svg { width: 14px; height: 14px; border-radius: 50%; display: block; flex-shrink: 0; }
  .tp-catalog-row[hidden] { display: none !important; }

  .tp-catalog-inline-hint { margin: -0.35rem 0 0; font-size: 0.78rem; font-weight: 500; line-height: 1.4; color: var(--tp-rose-ink); }
  .tp-catalog-inline-hint[hidden], .tp-catalog-sec-head[hidden], .tp-catalog-sec-note[hidden],
  .tp-catalog-ext-section[hidden], .tp-catalog-status[hidden], .tp-catalog-skeleton-list[hidden],
  .tp-catalog-source-chips[hidden], .tp-catalog-link-existing-btn[hidden], .tp-ws-ext-actions [hidden],
  .tp-ws-search-clear[hidden], .tp-ws-link-search-clear[hidden], .tp-ws-empty[hidden], .tp-ws-panel[hidden], .tp-byok-actions [hidden] {
    display: none !important;
  }

  .tp-catalog-sec-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; min-width: 0; }
  .tp-catalog-sec-title { margin: 0; font-size: 0.8rem; font-weight: 700; color: var(--tp-ink-secondary); letter-spacing: 0.01em; flex-shrink: 0; }
  .tp-catalog-sec-count { font-family: var(--tp-font-mono); font-size: 0.74rem; font-weight: 600; color: var(--tp-ink-muted); font-variant-numeric: tabular-nums; flex-shrink: 0; }
  .tp-catalog-sec-note { font-size: 0.74rem; font-weight: 500; color: var(--tp-amber); text-align: right; }
  html[data-theme="light"] .tp-catalog-sec-note { color: #B45309; }
  .tp-catalog-ext-section { display: flex; flex-direction: column; gap: 0.55rem; padding-top: 0.95rem; border-top: 1px solid var(--tp-border); }
  .tp-catalog-results, .tp-catalog-skeleton-list { display: flex; flex-direction: column; gap: 0; }
  .tp-catalog-status { margin: 0; padding: 0.9rem 0.5rem; text-align: center; font-size: 0.84rem; color: var(--tp-ink-secondary); }

  /* Gallery-Grade Exact 80x120px (PC) / 56x84px (Mobile) 2:3 Covers */
  .tp-catalog-thumb-wrap,
  .tp-ws-thumb-wrap,
  .tp-ws-results .tp-catalog-thumb-wrap {
    box-sizing: border-box; position: relative; width: 80px; min-width: 80px; height: 120px;
    aspect-ratio: 2 / 3; border-radius: 7px; overflow: hidden; flex-shrink: 0;
    border: 1px solid var(--tp-poster-hairline); background: var(--tp-bg-inset);
    display: block; isolation: isolate; box-shadow: 0 6px 18px rgba(0, 0, 0, 0.34);
  }
  html[data-theme="light"] .tp-catalog-thumb-wrap,
  html[data-theme="light"] .tp-ws-thumb-wrap,
  html[data-theme="light"] .tp-ws-results .tp-catalog-thumb-wrap {
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.1);
  }
  .tp-catalog-thumb, .tp-ws-thumb { width: 100%; height: 100%; object-fit: cover; display: block; }
  .tp-catalog-thumb-wrap.is-square-artwork .tp-catalog-thumb,
  .tp-ws-thumb-wrap.is-square-artwork .tp-ws-thumb,
  .tp-ws-thumb-wrap.is-square-artwork img,
  .tp-ws-results .tp-catalog-thumb-wrap.is-square-artwork img { object-fit: contain; }
  .tp-catalog-meta, .tp-ws-meta { flex: 1 1 0; min-width: 0; max-width: 100%; display: flex; flex-direction: column; gap: 0.3rem; }
  .tp-catalog-item-title-row { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.35rem; min-width: 0; max-width: 100%; }
  .tp-catalog-item-title-link:hover, .tp-ws-item-title:hover { color: var(--tp-accent); }
  .tp-catalog-item-sub, .tp-ws-item-sub {
    display: flex; align-items: flex-start; gap: 0.38rem; min-width: 0; max-width: 100%;
    font-size: 0.78rem; line-height: 1.42; color: var(--tp-ink-secondary);
  }
  .tp-catalog-sub-text {
    min-width: 0; white-space: normal; overflow: hidden; text-overflow: ellipsis;
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow-wrap: anywhere;
  }
  .tp-catalog-source-badge, .tp-catalog-badge-strip { display: inline-flex; align-items: center; gap: 0.24rem; flex-shrink: 0; margin-top: 0.08rem; }
  .tp-catalog-source-badge svg, .tp-catalog-badge-strip svg { width: 18px; height: 18px; border-radius: 50%; display: block; flex-shrink: 0; }
  .tp-catalog-source-link {
    display: inline-flex; align-items: center; gap: 0.34rem; flex-shrink: 0;
    color: inherit; text-decoration: none; line-height: 1.42; transition: color 0.14s ease;
  }
  .tp-catalog-source-link .tp-catalog-source-badge { margin-top: 0; }
  .tp-catalog-source-link:hover, .tp-catalog-source-link:focus-visible { color: var(--tp-accent); outline: none; }
  .tp-catalog-source-link:hover .tp-catalog-source-link-name,
  .tp-catalog-source-link:focus-visible .tp-catalog-source-link-name { text-decoration: underline; text-underline-offset: 2px; }
  .tp-catalog-source-link:focus-visible { border-radius: 4px; outline: 2px solid var(--tp-accent); outline-offset: 2px; }
  html[data-theme="light"] .tp-catalog-source-link:hover,
  html[data-theme="light"] .tp-catalog-source-link:focus-visible { color: var(--tp-accent); }
  .tp-catalog-sub-sep { flex-shrink: 0; color: var(--tp-ink-muted); user-select: none; }
  .tp-catalog-personal-tag {
    display: inline-flex; align-items: center; flex-shrink: 0; height: 18px; padding: 0 0.44rem; border-radius: 999px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset); color: var(--tp-ink-muted);
    font-size: 0.69rem; font-weight: 600; line-height: 1; white-space: nowrap;
  }
  html[data-theme="light"] .tp-catalog-personal-tag {
    background: #F1F5F9; border-color: rgba(15, 23, 42, 0.13); color: #475569;
  }
  .tp-catalog-alt-title {
    font-size: 0.77rem; line-height: 1.35; color: var(--tp-ink-muted);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;
  }
  .tp-ws-extract-notice {
    display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
    padding: 0.82rem 0.9rem; border-radius: 10px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
  }
  html[data-theme="light"] .tp-ws-extract-notice {
    background: #F8FAFC; border-color: var(--tp-border-strong);
  }
  .tp-ws-extract-notice-text {
    margin: 0; flex: 1 1 0; min-width: 0; font-size: 0.83rem; line-height: 1.48; color: var(--tp-ink-secondary);
  }
  .tp-ws-extract-manual-btn { flex-shrink: 0; }
  .tp-catalog-materialize-btn, .tp-catalog-link-existing-btn, .tp-ws-collect-btn { flex-shrink: 0; }
  .tp-catalog-link-existing-btn.is-open { border-color: var(--tp-accent); background: var(--tp-accent-soft); color: var(--tp-accent); }
  .tp-catalog-added-link,
  .tp-ws-linked-badge {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-sm, 32px); padding: 0 0.72rem; border-radius: 8px;
    border: 1px solid rgba(16, 185, 129, 0.28); background: var(--tp-emerald-soft); color: var(--tp-emerald);
    font-size: 0.76rem; font-weight: 600; line-height: 1; white-space: nowrap; text-decoration: none;
    flex-shrink: 0; transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
  }
  .tp-catalog-added-link:hover, a.tp-ws-linked-badge:hover { border-color: var(--tp-emerald); color: var(--tp-emerald); }
  html[data-theme="light"] .tp-catalog-added-link,
  html[data-theme="light"] .tp-ws-linked-badge { color: #047857; border-color: rgba(5, 150, 105, 0.28); }
  html[data-theme="light"] .tp-catalog-added-link:hover,
  html[data-theme="light"] a.tp-ws-linked-badge:hover { color: #065F46; border-color: #059669; }
  .tp-ws-linked-badge.is-proposed { border-color: var(--tp-accent-border); background: var(--tp-accent-soft); color: var(--tp-accent); }
  html[data-theme="light"] .tp-ws-linked-badge.is-proposed { border-color: rgba(37, 99, 235, 0.28); background: rgba(59, 130, 246, 0.1); color: #1D4ED8; }

  /* Compact NSFW Veil Inside 80x120 & 56x84 Catalog Covers */
  .tp-catalog-thumb-wrap.tp-nsfw-cover .tp-nsfw-veil-pill,
  .tp-ws-thumb-wrap.tp-nsfw-cover .tp-nsfw-veil-pill { width: 26px; height: 26px; padding: 0; gap: 0; }
  .tp-catalog-thumb-wrap.tp-nsfw-cover .tp-nsfw-veil-pill > span,
  .tp-ws-thumb-wrap.tp-nsfw-cover .tp-nsfw-veil-pill > span,
  .tp-catalog-thumb-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip > span,
  .tp-ws-thumb-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip > span { display: none; }
  .tp-catalog-thumb-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip,
  .tp-ws-thumb-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip { left: 4px; bottom: 4px; width: 20px; height: 20px; padding: 0; justify-content: center; }

  /* Shimmer Skeleton Loader (Dark + Light, Matching 80x120 / 56x84 Gallery Covers) */
  @keyframes tp-catalog-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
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
    box-sizing: border-box; width: 80px; min-width: 80px; height: 120px; aspect-ratio: 2 / 3; border-radius: 7px; flex-shrink: 0;
  }
  .tp-catalog-skel-meta { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 0.48rem; }
  .tp-catalog-skel-line { height: 13px; width: 58%; }
  .tp-catalog-skel-line.is-short { height: 10px; width: 38%; }
  .tp-catalog-skel-btn { width: 72px; height: var(--tp-ctrl-sm, 32px); border-radius: 8px; flex-shrink: 0; }

  /* Full-Page Add Work Studio (/works/search) */
  .tp-works-search-page {
    width: 100%; max-width: 820px; margin: 0 auto; padding-bottom: 2.75rem;
    display: flex; flex-direction: column; gap: 1.15rem;
  }
  .tp-ws-panel { display: flex; flex-direction: column; gap: 1.1rem; min-width: 0; }
  .tp-ws-head { display: flex; align-items: center; gap: 0.72rem; min-width: 0; }
  .tp-ws-title { margin: 0; font-size: 1.32rem; font-weight: 700; letter-spacing: -0.02em; line-height: 1.25; color: var(--tp-ink); }
  .tp-ws-search-form { display: flex; flex-direction: column; gap: 0; }
  .tp-ws-search-box {
    box-sizing: border-box; flex: 1 1 0; min-width: 0; height: var(--tp-ctrl-md, 36px); margin: 0;
    padding: 0 0.75rem; border-radius: 10px; border: 1px solid var(--tp-border-strong); background: var(--tp-bg-elevated);
  }
  html[data-theme="light"] .tp-ws-search-box { background: #FFFFFF; border-color: var(--tp-border-strong); }
  .tp-ws-search-box input { font-size: 0.86rem; }
  .tp-ws-search-clear {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    width: 22px; height: 22px; padding: 0; border: none; border-radius: 6px; background: transparent;
    color: var(--tp-ink-muted); cursor: pointer; flex-shrink: 0; transition: background 0.14s ease, color 0.14s ease;
  }
  .tp-ws-search-clear:hover { background: var(--tp-bg-inset); color: var(--tp-ink); }
  .tp-ws-submit-btn { box-sizing: border-box; height: var(--tp-ctrl-md, 36px); padding: 0 0.95rem; border-radius: 10px; line-height: 1; }
  .tp-ws-guest-hint { margin: -0.2rem 0 0; font-size: 0.8rem; line-height: 1.45; color: var(--tp-ink-muted); display: flex; flex-wrap: wrap; align-items: center; gap: 0.42rem; }
  .tp-ws-section { display: flex; flex-direction: column; gap: 0.58rem; }
  .tp-ws-section[hidden] { display: none !important; }
  .tp-ws-results { display: flex; flex-direction: column; gap: 0; }
  .tp-ws-row, .tp-ws-results .tp-catalog-row {
    display: flex; align-items: center; gap: 1.05rem; padding: 0.9rem 0.5rem;
    border-radius: 0; border: none; border-top: 1px solid var(--tp-border); background: transparent;
    min-width: 0; transition: background 0.14s ease;
  }
  .tp-ws-row:last-child, .tp-ws-results .tp-catalog-row:last-child { border-bottom: 1px solid var(--tp-border); }
  .tp-ws-row:hover, .tp-ws-results .tp-catalog-row:hover { background: rgba(255, 255, 255, 0.028); }
  html[data-theme="light"] .tp-ws-row, html[data-theme="light"] .tp-ws-results .tp-catalog-row { background: transparent; }
  html[data-theme="light"] .tp-ws-row:hover, html[data-theme="light"] .tp-ws-results .tp-catalog-row:hover { background: rgba(15, 23, 42, 0.028); }
  .tp-ws-item-title, .tp-ws-results .tp-catalog-item-title-link, .tp-ws-results .tp-catalog-item-title-text {
    font-size: 0.96rem; font-weight: 700; line-height: 1.36; color: var(--tp-ink); text-decoration: none;
    white-space: normal; overflow-wrap: anywhere; min-width: 0; max-width: 100%;
  }
  .tp-ws-action, .tp-ws-ext-actions { flex-shrink: 0; display: inline-flex; align-items: center; gap: 0.42rem; }
  .tp-ws-empty {
    padding: 1.55rem 0.75rem; text-align: center; border-top: 1px solid var(--tp-border);
    border-bottom: 1px solid var(--tp-border); display: flex; flex-direction: column; align-items: center; gap: 0.5rem;
  }
  .tp-ws-empty p { margin: 0; font-size: 0.86rem; color: var(--tp-ink-secondary); }
  .tp-works-search-page[data-ws-ext-active="1"] .tp-ws-empty { padding: 0.65rem 0; border-bottom: none; align-items: flex-start; text-align: left; }
  .tp-works-search-page[data-ws-ext-active="1"] .tp-ws-empty p { font-size: 0.8rem; color: var(--tp-ink-muted); }
  .tp-ws-section .tp-catalog-skel-row {
    display: flex; align-items: center; gap: 1.05rem; padding: 0.9rem 0.5rem;
    border-radius: 0; border: none; border-top: 1px solid var(--tp-border); background: transparent;
  }
  .tp-ws-manual-footer { display: flex; justify-content: center; padding: 0.35rem 0 0.25rem; }
  .tp-ws-switch-create-link {
    box-sizing: border-box; display: inline-flex; align-items: center; gap: 0.32rem;
    height: var(--tp-ctrl-sm, 32px); padding: 0 0.78rem; border-radius: 8px;
    border: 1px solid transparent; background: transparent;
    color: var(--tp-ink-muted); font-family: inherit; font-size: 0.8rem; font-weight: 600;
    line-height: 1; cursor: pointer; transition: color 0.14s ease, background 0.14s ease, border-color 0.14s ease;
  }
  .tp-ws-switch-create-link:hover { color: var(--tp-accent); background: var(--tp-accent-soft); border-color: var(--tp-accent-border); }

  /* 1-Click "关联已有" Glassmorphic Popover (Source Context + Compact Local Search + Honest Separation) */
  .tp-ws-link-popover {
    display: flex; flex-direction: column; overflow: hidden !important; padding: 0;
    min-width: 264px; max-width: min(332px, calc(100vw - 24px)); transform-origin: top right;
  }
  .tp-ws-link-pop-head {
    flex-shrink: 0; padding: 0.62rem 0.72rem 0.5rem; display: flex; flex-direction: column; gap: 0.34rem;
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-ws-link-pop-title { font-size: 0.71rem; font-weight: 700; color: var(--tp-ink-muted); letter-spacing: 0.01em; line-height: 1.2; }
  .tp-ws-link-pop-source { display: flex; align-items: flex-start; gap: 0.42rem; min-width: 0; }
  .tp-ws-link-pop-source-badge { display: inline-flex; align-items: center; flex-shrink: 0; margin-top: 0.08rem; }
  .tp-ws-link-pop-source-badge svg { width: 16px; height: 16px; border-radius: 50%; display: block; }
  .tp-ws-link-pop-source-text { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 0.08rem; }
  .tp-ws-link-pop-source-title {
    font-size: 0.8rem; font-weight: 700; line-height: 1.3; color: var(--tp-ink);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;
  }
  .tp-ws-link-pop-source-meta {
    font-size: 0.7rem; line-height: 1.25; color: var(--tp-ink-muted);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;
  }
  .tp-ws-link-search-bar { flex-shrink: 0; padding: 0.45rem 0.55rem 0.42rem; border-bottom: 1px solid var(--tp-border); }
  .tp-ws-link-search-box {
    box-sizing: border-box; height: 30px; display: flex; align-items: center; gap: 0.36rem;
    padding: 0 0.5rem; border-radius: 8px; border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset); color: var(--tp-ink-secondary);
    transition: border-color 0.14s ease, box-shadow 0.14s ease;
  }
  .tp-ws-link-search-box:focus-within { border-color: var(--tp-accent); box-shadow: 0 0 0 2px var(--tp-accent-soft); }
  html[data-theme="light"] .tp-ws-link-search-box { background: #F8FAFC; border-color: rgba(15, 23, 42, 0.14); }
  html[data-theme="light"] .tp-ws-link-search-box:focus-within { background: #FFFFFF; border-color: var(--tp-accent); }
  .tp-ws-link-search-input {
    flex: 1 1 0; min-width: 0; border: none; background: transparent; color: var(--tp-ink);
    font-family: var(--tp-font-sans); font-size: 0.78rem; outline: none; padding: 0;
  }
  .tp-ws-link-search-input::placeholder { color: var(--tp-ink-muted); }
  .tp-ws-link-search-input::-webkit-search-cancel-button { -webkit-appearance: none; appearance: none; }
  .tp-ws-link-search-clear {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    width: 18px; height: 18px; padding: 0; border: none; border-radius: 5px; background: transparent;
    color: var(--tp-ink-muted); cursor: pointer; flex-shrink: 0;
  }
  .tp-ws-link-search-clear:hover { background: var(--tp-bg-hover); color: var(--tp-ink); }
  .tp-ws-link-pop-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 0.32rem; }
  .tp-ws-link-notice {
    margin: 0; padding: 0.38rem 0.5rem 0.42rem; font-size: 0.72rem; line-height: 1.4;
    color: var(--tp-ink-secondary);
  }
  .tp-ws-link-sep { height: 1px; background: var(--tp-border); margin: 0.22rem 0.38rem; }
  .tp-ws-link-group-label {
    padding: 0.24rem 0.5rem 0.14rem; font-size: 0.68rem; font-weight: 700;
    color: var(--tp-ink-muted); letter-spacing: 0.02em;
  }
  .tp-ws-link-empty { margin: 0; padding: 0.85rem 0.55rem; text-align: center; font-size: 0.76rem; line-height: 1.45; color: var(--tp-ink-muted); }
  .tp-ws-link-pop-list { display: flex; flex-direction: column; gap: 0.1rem; }
  .tp-ws-link-opt {
    width: 100%; border: none; background: transparent; color: var(--tp-ink);
    padding: 0.46rem 0.52rem; border-radius: 8px; font-family: var(--tp-font-sans);
    display: flex; flex-direction: column; align-items: flex-start; gap: 0.14rem;
    cursor: pointer; text-align: left; box-sizing: border-box;
    transition: background 0.12s ease, color 0.12s ease;
  }
  .tp-ws-link-opt:hover, .tp-ws-link-opt:focus-visible { background: rgba(255, 255, 255, 0.075); outline: none; }
  html[data-theme="light"] .tp-ws-link-opt:hover,
  html[data-theme="light"] .tp-ws-link-opt:focus-visible { background: rgba(15, 23, 42, 0.055); }
  .tp-ws-link-opt-title {
    font-size: 0.81rem; font-weight: 600; line-height: 1.32; color: var(--tp-ink);
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;
    overflow: hidden; overflow-wrap: anywhere; max-width: 100%;
  }
  .tp-ws-link-opt-meta { font-size: 0.71rem; line-height: 1.3; color: var(--tp-ink-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }

  /* Manual Create Studio Card (Pure Carbon Dark Specular Highlight + Porcelain Light) */
  .tp-ws-create-card {
    padding: 1.45rem 1.55rem; border-radius: 16px; background: var(--tp-bg-card);
    border: 1px solid var(--tp-border); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 18px 42px rgba(0, 0, 0, 0.42);
  }
  html[data-theme="light"] .tp-ws-create-card { background: #FFFFFF; border-color: var(--tp-border-strong); box-shadow: 0 10px 30px -6px rgba(15, 23, 42, 0.07); }
  .tp-ws-create-form { gap: 1rem; }
  .tp-ws-create-form .tp-field-label-row { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .tp-ws-create-form .tp-field-compact > span,
  .tp-ws-create-form .tp-field-label-row > label { font-size: 0.78rem; font-weight: 600; color: var(--tp-ink-secondary); }
  html[data-theme="light"] .tp-ws-create-card .tp-input,
  html[data-theme="light"] .tp-ws-create-card .tp-textarea,
  html[data-theme="light"] .tp-ws-create-card .tp-custom-select-form .tp-select-trigger {
    background: #F8FAFC; border-color: rgba(15, 23, 42, 0.15); color: #0F172A;
  }
  html[data-theme="light"] .tp-ws-create-card .tp-input:focus,
  html[data-theme="light"] .tp-ws-create-card .tp-textarea:focus { background: #FFFFFF; border-color: var(--tp-accent); }
  .tp-ws-create-actions { display: flex; align-items: center; justify-content: flex-end; gap: 0.55rem; padding-top: 0.25rem; }
  .tp-ws-ext-tip { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.38rem; font-size: 0.78rem; color: var(--tp-ink-muted); padding: 0.15rem 0; }

  @media (max-width: 768px) {
    .tp-works-search-page {
      padding-top: max(0.15rem, env(safe-area-inset-top, 0px));
      padding-bottom: calc(6.25rem + env(safe-area-inset-bottom, 0px));
      gap: 0.9rem;
    }
    .tp-ws-panel { gap: 0.9rem; }
    .tp-ws-title { font-size: 1.14rem; }
    .tp-ws-manual-footer { display: none; }
    .tp-catalog-search-row { gap: 0.42rem; }
    .tp-catalog-search-btn { padding: 0 0.72rem; font-size: 0.78rem; }
    .tp-ws-filter-bar {
      flex-direction: column; align-items: flex-start; gap: 0.42rem; margin: 0.52rem 0 0;
    }
    .tp-catalog-media-pills {
      flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch;
      gap: 0.3rem; margin: 0.52rem 0 0;
    }
    .tp-ws-filter-bar .tp-catalog-media-pills { width: 100%; max-width: 100%; margin: 0; }
    .tp-ws-supported-sites-link { margin-left: 0; font-size: 0.75rem; max-width: 100%; }
    .tp-catalog-media-pills::-webkit-scrollbar { display: none; }
    .tp-catalog-media-pill { flex-shrink: 0; height: var(--tp-ctrl-xs, 28px); padding: 0 0.56rem; font-size: 0.73rem; }
    .tp-catalog-source-chip { height: var(--tp-ctrl-sm, 32px); padding: 0 0.68rem; font-size: 0.76rem; }
    .tp-ws-row, .tp-ws-results .tp-catalog-row, .tp-ws-section .tp-catalog-skel-row { padding: 0.82rem 0.1rem; gap: 0.82rem; }
    .tp-ws-create-card { padding: 1.15rem 1.05rem; border-radius: 14px; }
  }

  /* Mobile <= 640px: Exact 56x84px 2:3 Covers & 2-Column Editorial Grid (Clean 2-Line Titles, Zero Overflow) */
  @media (max-width: 640px) {
    .tp-catalog-thumb-wrap,
    .tp-ws-thumb-wrap,
    .tp-ws-results .tp-catalog-thumb-wrap,
    .tp-catalog-skel-thumb,
    .tp-ws-section .tp-catalog-skel-thumb {
      box-sizing: border-box; width: 56px; min-width: 56px; height: 84px; aspect-ratio: 2 / 3; border-radius: 6px;
    }
    .tp-catalog-thumb-wrap.tp-nsfw-cover .tp-nsfw-veil-pill,
    .tp-ws-thumb-wrap.tp-nsfw-cover .tp-nsfw-veil-pill { width: 22px; height: 22px; }
    .tp-catalog-thumb-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip,
    .tp-ws-thumb-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip { left: 3px; bottom: 3px; width: 18px; height: 18px; }
    .tp-catalog-source-chips { flex-wrap: wrap; overflow-x: visible; width: 100%; gap: 0.34rem; }
    .tp-ws-row,
    .tp-ws-results .tp-catalog-row {
      display: grid; grid-template-columns: 56px minmax(0, 1fr);
      column-gap: 0.78rem; row-gap: 0.48rem; align-items: start; padding: 0.82rem 0.05rem;
    }
    .tp-ws-row > .tp-ws-thumb-wrap,
    .tp-ws-results .tp-catalog-row > .tp-ws-thumb-wrap,
    .tp-ws-results .tp-catalog-row > .tp-catalog-thumb-wrap { grid-column: 1; grid-row: 1 / span 2; align-self: start; }
    .tp-ws-row > .tp-ws-meta,
    .tp-ws-results .tp-catalog-row > .tp-catalog-meta { grid-column: 2; grid-row: 1; min-width: 0; max-width: 100%; }
    .tp-ws-row > .tp-ws-action,
    .tp-ws-results .tp-catalog-row > .tp-ws-action,
    .tp-ws-results .tp-catalog-row > .tp-ws-ext-actions,
    .tp-ws-results .tp-catalog-row > .tp-catalog-materialize-btn,
    .tp-ws-results .tp-catalog-row > .tp-catalog-added-link,
    .tp-ws-results .tp-catalog-row > .tp-ws-linked-badge { grid-column: 2; grid-row: 2; justify-self: start; align-self: center; }
    .tp-ws-ext-actions { flex-wrap: wrap; gap: 0.4rem; }
    .tp-ws-section .tp-catalog-skel-row {
      display: grid; grid-template-columns: 56px minmax(0, 1fr);
      column-gap: 0.78rem; row-gap: 0.5rem; align-items: start; padding: 0.82rem 0.05rem;
    }
    .tp-ws-section .tp-catalog-skel-thumb { grid-column: 1; grid-row: 1 / span 2; }
    .tp-ws-section .tp-catalog-skel-meta { grid-column: 2; grid-row: 1; }
    .tp-ws-section .tp-catalog-skel-btn { grid-column: 2; grid-row: 2; justify-self: start; }
    .tp-catalog-item-title-row { flex-wrap: nowrap; align-items: flex-start; gap: 0.34rem; }
    .tp-catalog-item-title-row .tp-nsfw-tag { flex-shrink: 0; margin-top: 0.12rem; }
    .tp-ws-item-title,
    .tp-ws-results .tp-catalog-item-title-link,
    .tp-ws-results .tp-catalog-item-title-text {
      flex: 0 1 auto; min-width: 0; max-width: 100%; font-size: 0.92rem; line-height: 1.35;
      display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;
      overflow: hidden; text-overflow: ellipsis; overflow-wrap: anywhere; word-break: break-word;
    }
    .tp-ws-create-card .tp-control-grid-2 { grid-template-columns: minmax(0, 1fr); gap: 0.85rem; }
    .tp-ws-create-actions .tp-btn-solid { width: 100%; }
    .tp-ws-extract-notice { flex-direction: column; align-items: flex-start; gap: 0.6rem; padding: 0.78rem 0.82rem; }
  }
`;
