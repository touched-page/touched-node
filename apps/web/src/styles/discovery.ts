export const DISCOVERY_CSS = `
  /* Cohesive Home / — Centered 1080px 2-Column Editorial Discovery Layout */
  .tp-discover-layout {
    max-width: 1080px; margin: 0 auto;
    display: grid; grid-template-columns: minmax(0, 1fr) 300px;
    gap: 1.75rem; align-items: start;
  }
  .tp-discover-main { min-width: 0; }
  .tp-discover-filter-bar {
    display: flex; align-items: center; justify-content: space-between;
    gap: 0.75rem; flex-wrap: wrap;
    padding-bottom: 0.72rem; margin-bottom: 1rem;
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-discover-live-count {
    font-family: var(--tp-font-mono); font-variant-numeric: tabular-nums;
    min-width: 2rem; justify-content: center;
  }
  .tp-discover-stream {
    display: flex; flex-direction: column; gap: 0.95rem;
  }
  .tp-discover-stream > .study-card { margin-bottom: 0; }
  .tp-discover-rail {
    position: sticky; top: 82px;
    display: flex; flex-direction: column; gap: 0.95rem; min-width: 0;
  }
  .tp-discover-search-wrap {
    width: 100%; flex: none; margin: 0; padding: 0.52rem 0.85rem;
    background: var(--tp-bg-elevated);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  }
  .tp-discover-search-submit {
    display: inline-flex; align-items: center; justify-content: center;
    padding: 0; margin: 0; border: none; background: transparent;
    color: inherit; cursor: pointer; flex-shrink: 0; line-height: 1;
    transition: color 0.14s ease;
  }
  .tp-discover-search-submit:hover,
  .tp-discover-search-submit:focus-visible { color: var(--tp-ink); }
  .tp-discover-works-card {
    padding: 1rem 1.05rem; margin-bottom: 0;
    background: var(--tp-bg-card);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  }
  .tp-discover-rail-title {
    font-size: 0.94rem; line-height: 1.35; margin: 0 0 0.8rem;
    color: var(--tp-ink); letter-spacing: -0.015em;
  }
  .tp-discover-work-sparse {
    display: grid; grid-template-columns: 62px minmax(0, 1fr);
    gap: 0.8rem; align-items: start;
  }
  .tp-discover-sparse-cover {
    width: 62px; height: 93px; border-radius: 9px; overflow: hidden;
    border: 1px solid var(--tp-poster-hairline); background: var(--tp-bg-inset);
    box-shadow: 0 8px 18px -6px rgba(0, 0, 0, 0.52);
    display: block; flex-shrink: 0;
  }
  html[data-theme="light"] .tp-discover-sparse-cover { box-shadow: 0 8px 18px -6px rgba(15, 23, 42, 0.34); }
  .tp-discover-sparse-cover img {
    width: 100%; height: 100%; object-fit: cover; display: block;
    transition: transform 0.28s ease;
  }
  .tp-discover-sparse-cover:hover img { transform: scale(1.04); }
  .tp-discover-sparse-meta {
    display: flex; flex-direction: column; gap: 0.32rem; min-width: 0;
  }
  .tp-discover-sparse-title {
    margin: 0; font-size: 0.92rem; font-weight: 700; line-height: 1.35;
    color: var(--tp-ink);
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
  }
  .tp-discover-sparse-title a { color: inherit; text-decoration: none; }
  .tp-discover-sparse-title a:hover { color: var(--tp-accent); }
  .tp-discover-sparse-badges {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.32rem;
  }
  .tp-discover-sparse-tier {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 1.7rem; height: 21px; padding: 0 0.45rem; border-radius: 6px;
    font-size: 0.69rem; font-weight: 700; line-height: 1; white-space: nowrap;
    color: var(--tp-tier-5-badge-ink); background: var(--tp-tier-5-badge-bg);
    border: 1px solid var(--tp-tier-5-badge-border);
  }
  .tp-discover-sparse-tier[data-tier="4"] { background: var(--tp-tier-4-badge-bg); color: var(--tp-tier-4-badge-ink); border-color: var(--tp-tier-4-badge-border); }
  .tp-discover-sparse-tier[data-tier="3"] { background: var(--tp-tier-3-badge-bg); color: var(--tp-tier-3-badge-ink); border-color: var(--tp-tier-3-badge-border); }
  .tp-discover-sparse-tier[data-tier="2"] { background: var(--tp-tier-2-badge-bg); color: var(--tp-tier-2-badge-ink); border-color: var(--tp-tier-2-badge-border); }
  .tp-discover-sparse-tier[data-tier="1"] { background: var(--tp-tier-1-badge-bg); color: var(--tp-tier-1-badge-ink); border-color: var(--tp-tier-1-badge-border); }
  .tp-discover-sparse-tier[data-tier="ready"] {
    background: var(--tp-accent-soft); color: var(--tp-accent); border-color: var(--tp-accent-border);
  }
  .tp-discover-sparse-count {
    font-size: 0.74rem; color: var(--tp-ink-secondary);
    font-variant-numeric: tabular-nums;
  }
  .tp-discover-sparse-cta {
    margin-top: 0.14rem; font-size: 0.78rem; font-weight: 650;
    color: var(--tp-accent); text-decoration: none;
    display: inline-flex; align-items: center; gap: 0.18rem; width: fit-content;
  }
  html[data-theme="light"] .tp-discover-sparse-cta { color: #1D4ED8; }
  .tp-discover-sparse-cta:hover { text-decoration: underline; text-underline-offset: 3px; }
  .tp-discover-works-grid {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.72rem;
  }
  .tp-discover-works-grid .poster-card { max-width: none; min-width: 0; }
  .tp-discover-works-grid .poster-card:hover { transform: translateY(-4px) scale(1.015); }
  .tp-discover-works-grid .poster-art-wrap { border-radius: 9px; }
  .tp-discover-works-grid .poster-badge-tr,
  .tp-discover-works-grid .poster-tier-corner {
    top: 0.32rem; right: 0.32rem; min-width: 1.5rem; height: 1.16rem;
    padding: 0 0.36rem; font-size: 0.62rem; border-radius: 5px;
  }
  .tp-discover-works-grid .poster-hover-quote {
    padding: 1.05rem 0.45rem 0.45rem; font-size: 0.68rem; line-height: 1.38;
  }
  .tp-discover-works-grid .poster-meta { padding: 0.36rem 0.08rem 0; }
  .tp-discover-works-grid .poster-title { font-size: 0.78rem; line-height: 1.3; }
  .tp-discover-works-grid .poster-sub { font-size: 0.68rem; }

  /* Discover Search Clear & Empty State */
  .tp-discover-search-clear {
    display: inline-flex; align-items: center; justify-content: center;
    flex-shrink: 0;
  }
  [data-discover-trending-section][hidden],
  .tp-discover-search-empty[hidden] { display: none !important; }
  .tp-discover-search-empty {
    text-align: center; padding: 2rem 1.25rem;
    display: flex; flex-direction: column; align-items: center; gap: 0.85rem;
  }
  .tp-discover-search-empty-text { margin: 0; font-size: 0.9rem; color: var(--tp-ink-secondary); }

  /* Review Media Column & Feather-Light Heart Footer */
  .feed-media-layout {
    align-items: center;
  }
  .feed-mini-poster {
    align-self: start;
  }
  .feed-media-main {
    display: flex; flex-direction: column; justify-content: flex-start;
    align-items: stretch; gap: 0.42rem; min-width: 0; margin: 0;
  }
  .feed-media-copy {
    min-width: 0;
  }
  .feed-media-work-title {
    font-weight: 700; font-size: 0.96rem; line-height: 1.4; margin: 0;
  }
  .feed-media-work-title a { color: var(--tp-ink); text-decoration: none; }
  .feed-media-work-title a:hover { color: var(--tp-accent); }
  .feed-media-work-title + .impression-body,
  .feed-media-work-title + .tp-review-lead {
    margin-top: 0.3rem;
  }
  .feed-media-copy .tp-review-lead + .tp-review-card-body,
  .feed-media-copy .tp-feed-card-title + .tp-feed-card-body {
    margin-top: 0.32rem;
  }
  .tp-review-card-stack > .tp-review-card-body,
  .tp-review-card-content > .tp-review-card-body {
    margin-top: 0;
  }
  .tp-review-card-stack {
    display: flex; flex-direction: column; align-items: stretch;
    gap: 0.35rem; min-width: 0; margin: 0;
  }
  .tp-review-card-stack.tp-review-card-content {
    margin: 0.32rem 0 0; align-items: stretch; gap: 0.35rem;
  }
  .tp-review-card-footer {
    display: flex; align-items: center; justify-content: flex-start;
    gap: 0.45rem; min-height: var(--tp-ctrl-xs, 28px);
    margin-top: 0.18rem;
  }
  .feed-media-main > .tp-review-card-footer {
    margin-top: 0;
  }
  .tp-review-card-footer .tp-review-expand-btn {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-xs, 28px); padding: 0 0.1rem 0 0; margin: 0;
    line-height: 1; white-space: nowrap;
  }
  .tp-review-like-btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 0.3rem;
    height: var(--tp-ctrl-xs, 28px); min-width: var(--tp-ctrl-xs, 28px); padding: 0 0.42rem;
    border-radius: 999px; border: 1px solid transparent;
    background: transparent; color: var(--tp-ink-muted);
    font-family: var(--tp-font-sans); font-size: 0.75rem; font-weight: 600; line-height: 1;
    white-space: nowrap;
    cursor: pointer; text-decoration: none; box-sizing: border-box;
    transition: color 0.16s ease, background 0.16s ease, border-color 0.16s ease, margin-left 0.16s ease, transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .tp-review-card-footer > .tp-review-like-btn:first-child:not(.is-liked) {
    margin-left: -7px;
  }
  .tp-review-like-btn:hover {
    color: var(--tp-rose-ink); background: var(--tp-rose-bg);
    border-color: rgba(244, 63, 94, 0.24);
  }
  .tp-review-like-btn:active { transform: scale(0.92); }
  .tp-review-like-btn:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 2px;
  }
  .tp-review-like-btn.is-liked {
    color: var(--tp-rose-ink); background: var(--tp-rose-bg);
    border-color: rgba(244, 63, 94, 0.3);
  }
  .tp-review-like-btn.is-liked .tp-review-like-icon { fill: currentColor; }
  .tp-review-like-icon { flex-shrink: 0; display: block; }
  .tp-review-like-count {
    font-family: var(--tp-font-mono); font-size: 0.74rem; font-weight: 600;
    font-variant-numeric: tabular-nums; line-height: 1;
  }
  .tp-review-like-count:empty { display: none; }

  /* Work Page 3-Mode Sort Segmented Bar & In-Place Reviews Region */
  [data-work-reviews-region].is-loading [data-impressions-list],
  [data-work-reviews-region].is-loading [data-articles-list] {
    pointer-events: none;
  }
  .tp-work-sort-bar {
    box-sizing: border-box; display: inline-flex; align-items: center;
    height: 36px; background: var(--tp-bg-inset); padding: 3px; border-radius: 12px; gap: 3px;
    border: 1px solid var(--tp-border);
  }
  .tp-work-sort-bar .pill {
    box-sizing: border-box; border-color: transparent; background: transparent;
    height: 28px; padding: 0 0.72rem; font-size: 0.78rem; border-radius: 9px; line-height: 1;
  }
  .tp-work-sort-bar .pill.is-active {
    background: var(--tp-bg-elevated); border-color: var(--tp-border-strong);
    color: var(--tp-ink); box-shadow: 0 2px 6px rgba(0, 0, 0, 0.34);
  }
  html[data-theme="light"] .tp-work-sort-bar .pill.is-active {
    background: #FFFFFF; border-color: rgba(37, 99, 235, 0.34); color: #1D4ED8; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.14);
  }

  /* Batch B — Subscriptions Empty Guidance Card on Home / */
  .tp-subs-empty-card {
    max-width: 680px; margin: 0.75rem auto 1.5rem; padding: 2.15rem 1.85rem;
    text-align: center;
    background: var(--tp-bg-card);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    display: flex; flex-direction: column; align-items: center; gap: 0.8rem;
  }
  html[data-theme="light"] .tp-subs-empty-card { background: var(--tp-surface-glass); }
  .tp-discover-main .tp-subs-empty-card {
    max-width: 100%; margin: 0;
  }
  .tp-subs-empty-icon {
    width: 42px; height: 42px; border-radius: 12px;
    display: inline-flex; align-items: center; justify-content: center;
    color: var(--tp-accent); background: var(--tp-accent-soft);
    border: 1px solid rgba(59, 130, 246, 0.28);
  }
  .tp-subs-empty-title {
    font-size: 1.12rem; line-height: 1.38; margin: 0; color: var(--tp-ink);
  }
  .tp-subs-empty-desc {
    max-width: 490px; margin: 0; font-size: 0.88rem; line-height: 1.68;
    color: var(--tp-ink-secondary);
  }
  .tp-subs-empty-actions {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: center;
    gap: 0.6rem; margin-top: 0.35rem;
  }

  /* Batch B — Work Page 5-Tier Filter Bar & Empty Filter Card */
  .tp-work-tier-bar {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.42rem;
    margin: -0.2rem 0 1.05rem;
  }
  .tp-work-tier-pill {
    min-width: 3.45rem; height: 31px; padding: 0 0.74rem; font-size: 0.8rem; font-weight: 700; gap: 0.38rem;
    border-radius: 9px; justify-content: center; white-space: nowrap;
  }
  .tp-work-tier-pill.is-zero {
    opacity: 0.66;
  }
  .tp-work-tier-pill.is-zero:hover,
  .tp-work-tier-pill.is-active {
    opacity: 1;
  }
  html[data-theme="light"] .tp-work-tier-pill {
    background: var(--tp-bg-elevated);
    border-color: var(--tp-border-strong);
    color: var(--tp-ink-secondary);
  }
  html[data-theme="light"] .tp-work-tier-pill.is-active {
    background: rgba(59, 130, 246, 0.14);
    border-color: rgba(37, 99, 235, 0.46);
    color: #1D4ED8;
  }
  .tp-work-tier-pill[data-work-tier-pill="5"]::before,
  .tp-work-tier-pill[data-work-tier-pill="4"]::before,
  .tp-work-tier-pill[data-work-tier-pill="3"]::before,
  .tp-work-tier-pill[data-work-tier-pill="2"]::before,
  .tp-work-tier-pill[data-work-tier-pill="1"]::before {
    content: ""; width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0;
  }
  .tp-work-tier-pill[data-work-tier-pill="5"]::before { background: var(--tp-tier-5-solid); }
  .tp-work-tier-pill[data-work-tier-pill="4"]::before { background: var(--tp-tier-4-solid); }
  .tp-work-tier-pill[data-work-tier-pill="3"]::before { background: var(--tp-tier-3-solid); }
  .tp-work-tier-pill[data-work-tier-pill="2"]::before { background: var(--tp-tier-2-solid); }
  .tp-work-tier-pill[data-work-tier-pill="1"]::before { background: var(--tp-tier-1-solid); }
  .tp-work-tier-pill[data-work-tier-pill="5"]:not(.is-active):hover {
    border-color: var(--tp-tier-5-border); background: var(--tp-tier-5-soft); color: var(--tp-tier-5-ink);
  }
  .tp-work-tier-pill[data-work-tier-pill="4"]:not(.is-active):hover {
    border-color: var(--tp-tier-4-border); background: var(--tp-tier-4-soft); color: var(--tp-tier-4-ink);
  }
  .tp-work-tier-pill[data-work-tier-pill="3"]:not(.is-active):hover {
    border-color: var(--tp-tier-3-border); background: var(--tp-tier-3-soft); color: var(--tp-tier-3-ink);
  }
  .tp-work-tier-pill[data-work-tier-pill="2"]:not(.is-active):hover {
    border-color: var(--tp-tier-2-border); background: var(--tp-tier-2-soft); color: var(--tp-tier-2-ink);
  }
  .tp-work-tier-pill[data-work-tier-pill="1"]:not(.is-active):hover {
    border-color: var(--tp-tier-1-border); background: var(--tp-tier-1-soft); color: var(--tp-tier-1-ink);
  }
  .tp-work-tier-pill[data-work-tier-pill="5"].is-active { background: var(--tp-tier-5-badge-bg); border-color: var(--tp-tier-5-badge-border); color: var(--tp-tier-5-badge-ink); }
  .tp-work-tier-pill[data-work-tier-pill="4"].is-active { background: var(--tp-tier-4-badge-bg); border-color: var(--tp-tier-4-badge-border); color: var(--tp-tier-4-badge-ink); }
  .tp-work-tier-pill[data-work-tier-pill="3"].is-active { background: var(--tp-tier-3-badge-bg); border-color: var(--tp-tier-3-badge-border); color: var(--tp-tier-3-badge-ink); }
  .tp-work-tier-pill[data-work-tier-pill="2"].is-active { background: var(--tp-tier-2-badge-bg); border-color: var(--tp-tier-2-badge-border); color: var(--tp-tier-2-badge-ink); }
  .tp-work-tier-pill[data-work-tier-pill="1"].is-active { background: var(--tp-tier-1-badge-bg); border-color: var(--tp-tier-1-badge-border); color: var(--tp-tier-1-badge-ink); }
  html[data-theme="light"] .tp-work-tier-pill[data-work-tier-pill="5"].is-active { background: var(--tp-tier-5-bg); border-color: rgba(255, 255, 255, 0.24); color: #FFFFFF; }
  html[data-theme="light"] .tp-work-tier-pill[data-work-tier-pill="4"].is-active { background: var(--tp-tier-4-bg); border-color: rgba(255, 255, 255, 0.24); color: #FFFFFF; }
  html[data-theme="light"] .tp-work-tier-pill[data-work-tier-pill="3"].is-active { background: var(--tp-tier-3-bg); border-color: rgba(255, 255, 255, 0.24); color: #FFFFFF; }
  html[data-theme="light"] .tp-work-tier-pill[data-work-tier-pill="2"].is-active { background: var(--tp-tier-2-bg); border-color: rgba(255, 255, 255, 0.24); color: #FFFFFF; }
  html[data-theme="light"] .tp-work-tier-pill[data-work-tier-pill="1"].is-active { background: var(--tp-tier-1-bg); border-color: rgba(255, 255, 255, 0.24); color: #FFFFFF; }
  .tp-work-tier-pill[data-work-tier-pill].is-active::before { background: currentColor; }
  html[data-theme="light"] .tp-work-tier-pill[data-work-tier-pill].is-active::before { background: rgba(255, 255, 255, 0.92); }
  .tp-tier-pill-count {
    font-family: var(--tp-font-mono); font-size: 0.7rem; font-weight: 700;
    font-variant-numeric: tabular-nums;
    padding: 0.06rem 0.38rem; border-radius: 999px;
    background: var(--tp-bg-inset); color: var(--tp-ink-muted);
    border: 1px solid var(--tp-border);
    line-height: 1.35;
  }
  .tp-work-tier-pill.is-active .tp-tier-pill-count {
    background: var(--tp-accent-soft); color: var(--tp-accent);
    border-color: var(--tp-accent-border);
  }
  html[data-theme="light"] .tp-work-tier-pill.is-active .tp-tier-pill-count {
    background: rgba(37, 99, 235, 0.14); color: #1D4ED8;
    border-color: rgba(37, 99, 235, 0.32);
  }
  .tp-work-tier-pill[data-work-tier-pill="5"].is-active .tp-tier-pill-count,
  .tp-work-tier-pill[data-work-tier-pill="4"].is-active .tp-tier-pill-count,
  .tp-work-tier-pill[data-work-tier-pill="3"].is-active .tp-tier-pill-count,
  .tp-work-tier-pill[data-work-tier-pill="2"].is-active .tp-tier-pill-count,
  .tp-work-tier-pill[data-work-tier-pill="1"].is-active .tp-tier-pill-count {
    background: rgba(255, 255, 255, 0.08); color: currentColor; border-color: currentColor;
  }
  html[data-theme="light"] .tp-work-tier-pill[data-work-tier-pill="5"].is-active .tp-tier-pill-count,
  html[data-theme="light"] .tp-work-tier-pill[data-work-tier-pill="4"].is-active .tp-tier-pill-count,
  html[data-theme="light"] .tp-work-tier-pill[data-work-tier-pill="3"].is-active .tp-tier-pill-count,
  html[data-theme="light"] .tp-work-tier-pill[data-work-tier-pill="2"].is-active .tp-tier-pill-count,
  html[data-theme="light"] .tp-work-tier-pill[data-work-tier-pill="1"].is-active .tp-tier-pill-count {
    background: rgba(255, 255, 255, 0.2); color: #FFFFFF; border-color: rgba(255, 255, 255, 0.26);
  }
  .tp-work-tier-empty {
    max-width: 560px; margin: 0.5rem auto 1rem; padding: 1.8rem 1.4rem;
    text-align: center;
    display: flex; flex-direction: column; align-items: center; gap: 0.85rem;
  }
  .tp-work-tier-empty-text {
    margin: 0; font-size: 0.88rem; color: var(--tp-ink-secondary);
  }
  .tp-empty-overlap-note {
    margin: 0; font-size: 0.88rem; line-height: 1.6; color: var(--tp-ink-secondary);
  }

  /* Batch B — Inline Subscribe Toggle & Taste-Overlap Clue on Reviewer Cards */
  .card-meta-row.has-reviewer-action {
    flex-wrap: nowrap; align-items: center; gap: 0.6rem;
  }
  .tp-card-meta-main {
    display: flex; flex-direction: column; line-height: 1.25;
    flex: 1 1 0; min-width: 0;
  }
  .tp-card-meta-actions {
    display: inline-flex; align-items: center; gap: 8px;
    margin-left: auto; flex-shrink: 0;
  }
  .tp-card-meta-actions .rating {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-xs, 28px); margin: 0; line-height: 1; white-space: nowrap; flex-shrink: 0;
  }
  .tp-card-meta-actions .rating .rating-score {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-xs, 28px); min-height: var(--tp-ctrl-xs, 28px);
    padding: 0 0.62rem; border-radius: 7px; font-size: 0.75rem; font-weight: 700; line-height: 1; white-space: nowrap;
  }
  .tp-card-meta-actions .tp-inline-sub-form {
    display: inline-flex; align-items: center; height: var(--tp-ctrl-xs, 28px); margin: 0; flex-shrink: 0;
  }
  .tp-card-meta-actions .tp-inline-sub-btn {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-xs, 28px); margin: 0; line-height: 1; white-space: nowrap; flex-shrink: 0;
  }
  .tp-inline-sub-form {
    margin: 0 0 0 auto; flex-shrink: 0;
  }
  .tp-inline-sub-btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 0.28rem;
    height: 28px; padding: 0 0.68rem; border-radius: 999px; box-sizing: border-box;
    border: 1px solid rgba(59, 130, 246, 0.36);
    background: var(--tp-accent-soft); color: var(--tp-accent);
    font-family: var(--tp-font-sans); font-size: 0.75rem; font-weight: 650; line-height: 1;
    cursor: pointer; text-decoration: none; white-space: nowrap; flex-shrink: 0;
    margin-left: auto;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.12s ease;
  }
  html[data-theme="light"] .tp-inline-sub-btn:not(.is-subscribed):not(.tp-inline-sub-guest) {
    background: rgba(59, 130, 246, 0.12);
    border-color: rgba(37, 99, 235, 0.42);
    color: #1D4ED8;
  }
  .tp-inline-sub-btn:hover {
    background: var(--tp-accent); border-color: var(--tp-accent); color: #FFFFFF;
  }
  .tp-inline-sub-btn:active { transform: scale(0.96); }
  .tp-inline-sub-btn.is-subscribed {
    background: var(--tp-bg-inset); border-color: var(--tp-border-strong);
    color: var(--tp-ink-secondary);
  }
  .tp-inline-sub-btn.is-subscribed:hover {
    background: var(--tp-bg-elevated); border-color: var(--tp-accent); color: var(--tp-ink);
  }
  .tp-inline-sub-btn.tp-inline-sub-guest {
    background: var(--tp-bg-inset); border-color: var(--tp-border-strong);
    color: var(--tp-ink-secondary);
  }
  .tp-inline-sub-btn.tp-inline-sub-guest:hover {
    background: var(--tp-accent-soft); border-color: rgba(59, 130, 246, 0.38); color: var(--tp-accent);
  }
  .tp-inline-sub-btn:disabled { opacity: 0.6; cursor: wait; }
  .tp-inline-sub-icon {
    display: inline-flex; align-items: center; justify-content: center;
  }
  .tp-reviewer-overlap-link {
    display: inline-flex; align-items: center; gap: 0.3rem;
    margin: -0.2rem 0 0.5rem; width: fit-content; max-width: 100%;
    font-size: 0.74rem; font-weight: 600; line-height: 1.38;
    color: var(--tp-accent); text-decoration: none;
    transition: color 0.14s ease, opacity 0.14s ease;
  }
  html[data-theme="light"] .tp-reviewer-overlap-link {
    color: #1D4ED8;
  }
  .tp-reviewer-overlap-link svg { flex-shrink: 0; opacity: 0.85; }
  .tp-reviewer-overlap-link:hover { text-decoration: underline; }
  .tp-reviewer-overlap-arrow { display: inline-block; margin-left: 0.18rem; opacity: 0.75; transition: transform 0.14s ease; }
  .tp-reviewer-overlap-link:hover .tp-reviewer-overlap-arrow { transform: translateX(2px); opacity: 1; }

  @media (max-width: 860px) {
    .tp-discover-layout {
      grid-template-columns: minmax(0, 1fr); gap: 1.05rem;
    }
    .tp-discover-works-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @media (max-width: 768px) {
    .tp-subs-empty-card { padding: 1.45rem 1.1rem; }
    .tp-work-sort-bar { height: 34px; padding: 3px; }
    .tp-work-sort-bar .pill { height: 26px; padding: 0 0.54rem; font-size: 0.74rem; }
    .tp-work-tier-bar {
      flex-wrap: wrap; overflow-x: visible;
      gap: 0.36rem; padding-bottom: 0; margin: -0.1rem 0 0.85rem;
    }
    .tp-work-tier-pill { flex-shrink: 0; min-width: 0; height: 29px; padding: 0 0.56rem; font-size: 0.75rem; }
    .tp-card-meta-actions .rating .rating-score { padding: 0 0.56rem; font-size: 0.73rem; }
    .tp-inline-sub-btn { height: var(--tp-ctrl-xs, 28px); padding: 0 0.58rem; font-size: 0.73rem; }
    .tp-reviewer-overlap-link { font-size: 0.72rem; }
  }
  @media (max-width: 640px) {
    .tp-discover-works-card { padding: 0.85rem 0.9rem; }
    .tp-discover-rail-title { margin-bottom: 0.65rem; font-size: 0.88rem; }
  }
`;
