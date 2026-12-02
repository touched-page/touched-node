export const DISCOVER_INFINITE_CSS = `
  /* Infinite Feed, Personalization Toggle, White-Box Reason, Batch Collapse & Quiet Mutes */
  .tp-discover-filter-right {
    display: inline-flex;
    align-items: center;
    gap: 0.48rem;
    flex-shrink: 0;
  }
  .tp-discover-live-count {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--tp-ctrl-xs, 28px);
    padding: 0 0.56rem;
    line-height: 1;
  }
  .tp-pref-toggle-pill {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.38rem;
    height: var(--tp-ctrl-xs, 28px);
    padding: 0 0.68rem;
    border-radius: 999px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary);
    font-family: var(--tp-font-sans);
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease;
  }
  .tp-pref-toggle-pill[hidden] { display: none !important; }
  .tp-pref-toggle-pill:hover {
    border-color: var(--tp-accent);
    color: var(--tp-ink);
  }
  .tp-pref-toggle-pill.is-on {
    background: var(--tp-accent-soft);
    border-color: rgba(59, 130, 246, 0.36);
    color: var(--tp-accent);
  }
  .tp-pref-toggle-pill:disabled { opacity: 0.6; cursor: wait; }
  .tp-pref-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--tp-ink-muted);
    flex-shrink: 0;
    transition: background 0.16s ease, box-shadow 0.16s ease;
  }
  .tp-pref-toggle-pill.is-on .tp-pref-dot {
    background: var(--tp-accent);
    box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.22);
  }
  html[data-theme="light"] .tp-pref-toggle-pill {
    background: #FFFFFF;
    border-color: var(--tp-border-strong);
    color: #475569;
  }
  html[data-theme="light"] .tp-pref-toggle-pill:hover {
    border-color: rgba(37, 99, 235, 0.42);
    color: #0F172A;
  }
  html[data-theme="light"] .tp-pref-toggle-pill.is-on {
    background: rgba(59, 130, 246, 0.12);
    border-color: rgba(37, 99, 235, 0.38);
    color: #1D4ED8;
  }
  html[data-theme="light"] .tp-pref-toggle-pill.is-on .tp-pref-dot {
    background: #2563EB;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.18);
  }

  /* White-Box Recommendation Reason Line */
  .tp-feed-reason-line {
    display: flex;
    align-items: center;
    gap: 0.34rem;
    margin: -0.15rem 0 0.58rem;
    padding-bottom: 0.46rem;
    border-bottom: 1px solid var(--tp-border);
    font-size: 0.74rem;
    font-weight: 600;
    line-height: 1.35;
    color: var(--tp-accent);
  }
  .tp-feed-reason-line svg { flex-shrink: 0; opacity: 0.88; }
  html[data-theme="light"] .tp-feed-reason-line {
    color: #1D4ED8;
    border-bottom-color: var(--tp-border);
  }

  /* Card More (...) Quiet Mute Menu */
  .card-meta-row.has-card-more {
    flex-wrap: nowrap;
    align-items: flex-start;
    justify-content: space-between;
  }
  .tp-card-more-wrap {
    position: relative;
    margin-left: auto;
    flex-shrink: 0;
  }
  .tp-card-more-btn {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--tp-ctrl-xs, 28px);
    height: var(--tp-ctrl-xs, 28px);
    padding: 0;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--tp-ink-muted);
    cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
  }
  .tp-card-more-btn:hover,
  .tp-card-more-wrap.is-open .tp-card-more-btn {
    background: var(--tp-bg-inset);
    border-color: var(--tp-border);
    color: var(--tp-ink);
  }
  html[data-theme="light"] .tp-card-more-btn:hover,
  html[data-theme="light"] .tp-card-more-wrap.is-open .tp-card-more-btn {
    background: rgba(15, 23, 42, 0.06);
    border-color: var(--tp-border);
    color: #0F172A;
  }
  .tp-mute-popover {
    position: absolute;
    top: calc(100% + 4px);
    right: 0;
    z-index: 160;
    min-width: 192px;
    max-width: min(268px, calc(100vw - 32px));
    padding: 0.3rem;
    border-radius: 12px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-surface-popover);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.075), 0 18px 38px -10px rgba(0, 0, 0, 0.68);
    display: flex;
    flex-direction: column;
    gap: 0.14rem;
  }
  .tp-mute-popover[hidden] { display: none !important; }
  html[data-theme="light"] .tp-mute-popover {
    background: rgba(255, 255, 255, 0.98);
    border-color: var(--tp-border-strong);
    box-shadow: 0 14px 32px -10px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(15, 23, 42, 0.04);
  }
  .tp-mute-menu-item {
    box-sizing: border-box;
    width: 100%;
    min-height: var(--tp-ctrl-sm, 32px);
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.36rem 0.62rem;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--tp-ink);
    font-family: var(--tp-font-sans);
    font-size: 0.79rem;
    font-weight: 550;
    line-height: 1.3;
    text-align: left;
    cursor: pointer;
    transition: background 0.12s ease, color 0.12s ease;
  }
  .tp-mute-menu-item span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tp-mute-menu-item svg {
    flex-shrink: 0;
    color: var(--tp-ink-muted);
  }
  .tp-mute-menu-item:hover {
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
  }
  .tp-mute-menu-item:hover svg { color: var(--tp-ink); }
  html[data-theme="light"] .tp-mute-menu-item {
    color: #0F172A;
  }
  html[data-theme="light"] .tp-mute-menu-item:hover {
    background: rgba(15, 23, 42, 0.06);
  }

  /* Same-Day Batch Rating Collapse Card */
  .tp-feed-batch-card {
    display: flex;
    flex-direction: column;
    gap: 0.72rem;
  }
  .tp-batch-head {
    display: flex;
    align-items: center;
    gap: 0.52rem;
    min-width: 0;
  }
  .tp-batch-head-copy {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.36rem;
    min-width: 0;
    line-height: 1.4;
  }
  .tp-batch-poster-strip {
    display: flex;
    align-items: flex-start;
    gap: 0.58rem;
    overflow-x: auto;
    padding: 0.18rem 0.12rem 0.28rem;
    margin: 0 -0.12rem;
    scrollbar-width: thin;
    -webkit-overflow-scrolling: touch;
  }
  .tp-batch-poster-btn {
    flex: 0 0 auto;
    padding: 0;
    border: 0;
    background: transparent;
    border-radius: 9px;
    cursor: pointer;
    position: relative;
    transition: transform 0.16s ease;
  }
  .tp-batch-poster-btn:hover { transform: translateY(-2px); }
  .tp-batch-poster-img-wrap {
    display: block;
    position: relative;
    width: 66px;
    aspect-ratio: 2 / 3;
    border-radius: 8px;
    overflow: hidden;
    border: 1.5px solid var(--tp-border);
    background: var(--tp-bg-inset);
    transition: border-color 0.16s ease, box-shadow 0.16s ease;
  }
  .tp-batch-poster-btn.is-selected .tp-batch-poster-img-wrap {
    border-color: var(--tp-accent);
    box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.28);
  }
  html[data-theme="light"] .tp-batch-poster-btn.is-selected .tp-batch-poster-img-wrap {
    border-color: #2563EB;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.24);
  }
  .tp-batch-poster-img-wrap img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .tp-batch-tier-pill {
    position: absolute;
    top: 4px;
    right: 4px;
    min-width: 1.45rem;
    height: 18px;
    padding: 0 0.34rem;
    border-radius: 5px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.62rem;
    font-weight: 750;
    line-height: 1;
    color: var(--tp-tier-5-badge-ink);
    background: linear-gradient(var(--tp-tier-5-badge-bg), var(--tp-tier-5-badge-bg)), rgba(9, 9, 11, 0.86);
    border: 1px solid var(--tp-tier-5-badge-border);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
  }
  .tp-batch-tier-pill[data-tier="4"] { background: linear-gradient(var(--tp-tier-4-badge-bg), var(--tp-tier-4-badge-bg)), rgba(9, 9, 11, 0.86); color: var(--tp-tier-4-badge-ink); border-color: var(--tp-tier-4-badge-border); }
  .tp-batch-tier-pill[data-tier="3"] { background: linear-gradient(var(--tp-tier-3-badge-bg), var(--tp-tier-3-badge-bg)), rgba(9, 9, 11, 0.86); color: var(--tp-tier-3-badge-ink); border-color: var(--tp-tier-3-badge-border); }
  .tp-batch-tier-pill[data-tier="2"] { background: linear-gradient(var(--tp-tier-2-badge-bg), var(--tp-tier-2-badge-bg)), rgba(9, 9, 11, 0.86); color: var(--tp-tier-2-badge-ink); border-color: var(--tp-tier-2-badge-border); }
  .tp-batch-tier-pill[data-tier="1"] { background: linear-gradient(var(--tp-tier-1-badge-bg), var(--tp-tier-1-badge-bg)), rgba(9, 9, 11, 0.86); color: var(--tp-tier-1-badge-ink); border-color: var(--tp-tier-1-badge-border); }
  html[data-theme="light"] .tp-batch-tier-pill { background: var(--tp-tier-5-bg); color: #FFFFFF; border: none; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.38); }
  html[data-theme="light"] .tp-batch-tier-pill[data-tier="4"] { background: var(--tp-tier-4-bg); }
  html[data-theme="light"] .tp-batch-tier-pill[data-tier="3"] { background: var(--tp-tier-3-bg); }
  html[data-theme="light"] .tp-batch-tier-pill[data-tier="2"] { background: var(--tp-tier-2-bg); }
  html[data-theme="light"] .tp-batch-tier-pill[data-tier="1"] { background: var(--tp-tier-1-bg); }
  .tp-batch-drawer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.65rem;
    flex-wrap: wrap;
    padding-top: 0.68rem;
    border-top: 1px solid var(--tp-border);
  }
  .tp-batch-drawer-main {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.42rem;
    min-width: 0;
    flex: 1 1 180px;
  }
  .tp-batch-drawer-title {
    font-size: 0.9rem;
    font-weight: 700;
    color: var(--tp-ink);
    text-decoration: none;
    line-height: 1.35;
  }
  .tp-batch-drawer-title:hover { color: var(--tp-accent); }
  html[data-theme="light"] .tp-batch-drawer-title { color: #0F172A; }
  html[data-theme="light"] .tp-batch-drawer-title:hover { color: #1D4ED8; }
  .tp-batch-drawer-status {
    font-size: 0.78rem;
    color: var(--tp-ink-secondary);
  }
  .tp-batch-drawer-status[hidden] { display: none !important; }
  .tp-batch-drawer-actions {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    flex-shrink: 0;
  }

  /* Work Page Quiet Mute Button */
  .tp-work-mute-btn.is-muted {
    border-color: rgba(244, 63, 94, 0.38);
    background: var(--tp-rose-bg);
    color: var(--tp-rose-ink);
  }
  html[data-theme="light"] .tp-work-mute-btn.is-muted {
    border-color: rgba(225, 29, 72, 0.34);
    background: rgba(225, 29, 72, 0.08);
    color: #BE123C;
  }

  /* Infinite Scroll Sentinel, Loader, Error & Calm End Boundary */
  .tp-feed-footer {
    margin-top: 0.95rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
  }
  .tp-feed-sentinel {
    width: 100%;
    height: 1px;
    pointer-events: none;
  }
  .tp-feed-loading,
  .tp-feed-error,
  .tp-feed-end {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.45rem;
    padding: 0.75rem 0.6rem 1.25rem;
    font-size: 0.8rem;
    color: var(--tp-ink-muted);
    text-align: center;
  }
  .tp-feed-loading[hidden],
  .tp-feed-error[hidden],
  .tp-feed-end[hidden] { display: none !important; }
  .tp-feed-spinner {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 2px solid var(--tp-border-strong);
    border-top-color: var(--tp-accent);
    animation: tp-feed-spin 0.75s linear infinite;
  }
  @keyframes tp-feed-spin { to { transform: rotate(360deg); } }
  .tp-feed-end-cta {
    color: var(--tp-accent);
    font-weight: 650;
    text-decoration: none;
  }
  .tp-feed-end-cta:hover { text-decoration: underline; text-underline-offset: 2px; }
  html[data-theme="light"] .tp-feed-end-cta { color: #1D4ED8; }

  /* Toast Action Button Variant (Undo) */
  .tp-global-toast-btn {
    background: transparent;
    border: 0;
    border-left: 1px solid var(--tp-border);
    padding: 0 0 0 0.45rem;
    margin: 0;
    font-family: inherit;
    font-size: inherit;
    line-height: 1.35;
    cursor: pointer;
  }
  html[data-theme="light"] .tp-global-toast-btn { color: #1D4ED8; }

  /* Settings Mutes List */
  .tp-muted-list {
    display: flex;
    flex-direction: column;
  }
  .tp-muted-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.5rem 0;
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-muted-row:first-child { padding-top: 0; }
  .tp-muted-row:last-child { border-bottom: 0; padding-bottom: 0; }
  .tp-muted-meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.4rem;
    min-width: 0;
  }
  .tp-muted-name {
    font-size: 0.86rem;
    font-weight: 650;
    color: var(--tp-ink);
    text-decoration: none;
  }
  .tp-muted-name:hover { color: var(--tp-accent); }
  html[data-theme="light"] .tp-muted-name { color: #0F172A; }
  html[data-theme="light"] .tp-muted-name:hover { color: #1D4ED8; }

  @media (max-width: 640px) {
    .tp-batch-poster-img-wrap { width: 58px; }
    .tp-batch-drawer { gap: 0.5rem; }
  }
`;
