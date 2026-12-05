export const DISCOVER_STEAM_CSS = `
  /* Steam Friend Activity Home / — Date Dividers, Micro-Cards, In-Place Collect & Right Rail */
  :root {
    --tp-feed-avatar-size: 34px;
  }
  .tp-feed-batch-card .author-avatar,
  .tp-feed-micro-card .author-avatar,
  .tp-steam-review-card .author-avatar,
  article.study-card[data-feed-kind="article"] > .card-meta-row > .author-avatar {
    width: var(--tp-feed-avatar-size);
    height: var(--tp-feed-avatar-size);
    font-size: 0.84rem;
    flex-shrink: 0;
  }
  .tp-feed-day-sep {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    margin: 0.35rem 0 -0.2rem;
    font-size: 0.76rem;
    font-weight: 700;
    color: var(--tp-ink-muted);
    letter-spacing: 0.015em;
    user-select: none;
  }
  .tp-feed-day-sep:first-child { margin-top: 0; }
  .tp-feed-day-sep::after {
    content: "";
    flex: 1 1 0;
    height: 1px;
    background: var(--tp-border);
  }
  .tp-feed-card-headline { display: flex; align-items: center; gap: 0.38rem; flex-wrap: wrap; line-height: 1.32; min-width: 0; overflow-wrap: anywhere; }
  .tp-feed-action-headline {
    display: block;
    line-height: 1.32;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .tp-feed-action-headline > strong { margin-right: 0.24rem; }
  .tp-feed-action-headline > .tp-feed-action-verb { margin-right: 0.26rem; }
  .tp-feed-action-headline > .tp-feed-action-verb:has(+ .tp-feed-work-link.is-cjk-quoted) { margin-right: 0; }
  .tp-feed-action-headline > .tp-feed-action-verb.is-rated-prefix { margin-right: 0; }
  .tp-feed-action-headline > .tp-feed-work-link.is-cjk-quoted + .rating { margin-left: 0.12rem !important; }
  .tp-feed-action-headline > .tp-feed-action-verb.is-rated-suffix + .rating { margin-left: 0 !important; }
  .tp-feed-action-headline .rating,
  .tp-micro-headline .rating {
    margin-left: 0 !important;
  }
  .tp-feed-action-headline .rating {
    display: inline-flex;
    align-items: center;
    vertical-align: middle;
    margin-left: 0.32rem !important;
    line-height: 1;
    transform: translateY(-1px);
  }
  .tp-feed-action-headline .rating-score {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 20px;
    min-height: 20px;
    min-width: 24px;
    padding: 0 0.44rem;
    border-radius: 5px;
    font-size: 0.72rem;
    font-weight: 700;
    line-height: 1;
    white-space: nowrap;
  }
  .tp-feed-card-subline,
  .tp-feed-review-subline {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.3rem 0.45rem;
    margin-top: 0.15rem;
    font-size: 0.74rem;
    line-height: 1.25;
    color: var(--tp-ink-muted);
    font-variant-numeric: tabular-nums;
    min-width: 0;
  }
  .tp-feed-card-subline .badge-mono,
  .tp-feed-review-subline .badge-mono {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--tp-badge-h, 22px);
    min-height: var(--tp-badge-h, 22px);
    padding-top: 0;
    padding-bottom: 0;
    line-height: 1;
    white-space: nowrap;
  }
  .tp-feed-card-subline .tp-feed-time,
  .tp-feed-review-subline .tp-feed-time {
    margin-top: 0;
    font-size: inherit;
    line-height: 1.25;
    white-space: nowrap;
  }
  .tp-feed-author-link {
    color: var(--tp-ink);
    font-size: 0.9rem;
    text-decoration: none;
  }
  .tp-feed-author-link:hover { color: var(--tp-accent); }
  .tp-feed-action-verb {
    font-size: 0.84rem;
    color: var(--tp-ink-secondary);
    font-weight: 500;
    white-space: nowrap;
  }
  .tp-feed-work-link {
    color: var(--tp-ink);
    font-size: 0.9rem;
    font-weight: 700;
    text-decoration: none;
  }
  .tp-feed-work-link:hover { color: var(--tp-accent); }
  .tp-feed-time {
    font-size: 0.73rem;
    color: var(--tp-ink-muted);
    font-variant-numeric: tabular-nums;
    margin-top: 0.22rem;
  }
  .tp-steam-review-card .tp-review-card-content {
    margin-top: 0;
  }
  .tp-steam-review-card .feed-media-copy > :first-child {
    margin-top: 0;
  }
  .tp-card-expand-wrap > .tp-review-card-footer {
    margin-top: 0.5rem;
    width: 100%;
  }
  .tp-feed-card-footer { margin-top: 0.5rem; width: 100%; }
  .tp-review-card-footer.has-right-action {
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.45rem 0.65rem;
  }
  .tp-review-footer-left {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.45rem;
    min-width: 0;
  }
  .tp-review-footer-left > .tp-review-like-btn:first-child:not(.is-liked) {
    margin-left: -7px;
  }
  .tp-review-footer-right {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    margin-left: auto;
    flex-shrink: 0;
  }
  .tp-feed-resonance-chip {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--tp-ctrl-xs, 28px);
    padding: 0 0.6rem;
    border-radius: 999px;
    font-size: 0.74rem;
    font-weight: 650;
    line-height: 1;
    white-space: nowrap;
    flex-shrink: 0;
    color: var(--tp-accent);
    background: var(--tp-accent-soft);
    border: 1px solid rgba(59, 130, 246, 0.24);
  }
  .tp-rating-mob-meta { display: none; }
  html[data-theme="light"] .tp-feed-resonance-chip {
    color: #1D4ED8;
    border-color: rgba(37, 99, 235, 0.28);
  }
  .tp-feed-collect-btn,
  .tp-feed-collected-tag {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--tp-ctrl-xs, 28px);
    padding: 0 0.62rem;
    border-radius: 999px;
    font-family: var(--tp-font-sans);
    font-size: 0.74rem;
    font-weight: 650;
    line-height: 1;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .tp-feed-collect-btn {
    border: 1px solid rgba(59, 130, 246, 0.34);
    background: var(--tp-accent-soft);
    color: var(--tp-accent);
    cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .tp-feed-collect-btn:hover {
    background: var(--tp-accent);
    border-color: var(--tp-accent);
    color: #FFFFFF;
  }
  html[data-theme="light"] .tp-feed-collect-btn {
    color: #1D4ED8;
    border-color: rgba(37, 99, 235, 0.38);
  }
  html[data-theme="light"] .tp-feed-collect-btn:hover { color: #FFFFFF; }
  .tp-feed-collected-tag {
    border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset);
    color: var(--tp-ink-muted);
    cursor: default;
  }

  /* Unified Compact Right-End Review Card (0-word Rating & 1–3 Line Short Reviews) */
  .tp-feed-micro-card { display: flex; flex-direction: column; padding: 0.92rem 1.4rem !important; }
  .tp-feed-micro-card > .tp-feed-reason-line { margin: -0.15rem 0 0.52rem; }
  .compact-end { display: flex; align-items: stretch; gap: 14px; min-width: 0; width: 100%; }
  .tp-micro-main,
  .compact-end-main { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 6px; }
  .tp-micro-poster,
  .compact-end-poster {
    position: relative; display: block; width: 52px; height: 78px; aspect-ratio: 2 / 3; align-self: center;
    border-radius: 8px; overflow: hidden; border: 1px solid var(--tp-poster-hairline); background: var(--tp-bg-inset);
    box-shadow: 0 4px 12px -4px rgba(0, 0, 0, 0.42); flex-shrink: 0;
  }
  .tp-feed-micro-card.is-density-compact-1 .compact-end-poster { width: 62px; height: 93px; }
  .tp-feed-micro-card.is-density-compact-2 .compact-end-poster { width: 72px; height: 108px; }
  html[data-theme="light"] .tp-micro-poster { box-shadow: 0 4px 12px -4px rgba(15, 23, 42, 0.16); }
  .tp-micro-poster img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .tp-micro-headline { display: flex; align-items: center; flex-wrap: nowrap; justify-content: space-between; gap: 0.42rem; min-width: 0; line-height: 1.44; }
  .tp-micro-headline > .tp-card-more-wrap { align-self: center; }
  .tp-micro-headline-main { display: flex; align-items: center; flex-wrap: nowrap; gap: 0.52rem; flex: 1 1 0; min-width: 0; }
  .tp-micro-avatar { width: var(--tp-feed-avatar-size, 34px); height: var(--tp-feed-avatar-size, 34px); font-size: 0.84rem; flex-shrink: 0; }
  .tp-micro-copy { display: block; flex: 1 1 0; min-width: 0; font-size: 0.86rem; line-height: 1.44; color: var(--tp-ink); overflow-wrap: anywhere; }
  .tp-micro-copy > strong { margin-right: 0.24rem; }
  .tp-micro-copy > .tp-feed-action-verb { margin-right: 0.24rem; }
  .tp-micro-copy > .tp-feed-action-verb:has(+ .tp-feed-work-link.is-cjk-quoted) { margin-right: 0; }
  .tp-micro-copy > .tp-feed-action-verb.is-rated-prefix { margin-right: 0; }
  .tp-micro-copy .rating { display: inline-flex; align-items: center; vertical-align: middle; margin-left: 0 !important; line-height: 1; transform: translateY(-1px); }
  .tp-micro-copy > .tp-feed-work-link + .rating { margin-left: 0.3rem !important; }
  .tp-micro-copy > .tp-feed-work-link.is-cjk-quoted + .rating { margin-left: 0.14rem !important; }
  .tp-micro-copy .rating-score {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: 20px; min-height: 20px; min-width: 24px; padding: 0 0.44rem; border-radius: 5px;
    font-size: 0.72rem; font-weight: 700; line-height: 1; white-space: nowrap;
  }
  .tp-micro-copy .badge-mono { vertical-align: middle; margin-left: 0.28rem !important; transform: translateY(-0.5px); }
  .compact-end-review { display: flex; flex-direction: column; gap: 0.2rem; min-width: 0; }
  .compact-end-review .tp-review-lead { font-size: 0.96rem; font-weight: 700; line-height: 1.44; letter-spacing: -0.015em; color: var(--tp-ink); margin: 0; }
  .compact-end-review .tp-review-card-body { margin: 0; font-size: 0.86rem; line-height: 1.55; color: var(--tp-ink-secondary); }
  .compact-end-review .tp-review-card-body .tp-review-p { margin: 0 0 0.25em; }
  .compact-end-review .tp-review-card-body .tp-review-p:last-child { margin-bottom: 0; }
  .tp-micro-footer { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.38rem 0.55rem; min-height: var(--tp-ctrl-xs, 28px); }
  .tp-micro-footer-left { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 0.42rem; min-width: 0; }
  .tp-micro-footer-left .tp-feed-time { margin-top: 0; display: inline-flex; align-items: center; height: var(--tp-ctrl-xs, 28px); line-height: 1; }
  .tp-micro-footer-left .tp-review-card-footer { margin-top: 0; min-height: var(--tp-ctrl-xs, 28px); width: auto; }
  .tp-micro-footer-left .tp-review-card-footer > .tp-review-like-btn:first-child:not(.is-liked) { margin-left: 0; }
  .tp-micro-footer-right { display: inline-flex; align-items: center; margin-left: auto; flex-shrink: 0; }

  /* Right Rail: Following People Card */
  .tp-discover-following-card {
    padding: 0.95rem 1.05rem;
    margin-bottom: 0;
    background: var(--tp-bg-card);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
  }
  .tp-discover-following-card[hidden] { display: none !important; }
  .tp-rail-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    margin-bottom: 0.65rem;
  }
  .tp-rail-head .tp-discover-rail-title { margin: 0; }
  .tp-rail-count {
    font-family: var(--tp-font-mono);
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--tp-ink-muted);
    font-variant-numeric: tabular-nums;
  }
  .tp-rail-manage-link {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--tp-ink-muted);
    text-decoration: none;
    white-space: nowrap;
  }
  .tp-rail-manage-link:hover { color: var(--tp-accent); }
  .tp-rail-people-list {
    display: flex;
    flex-direction: column;
  }
  .tp-rail-person-row {
    display: flex;
    align-items: center;
    gap: 0.62rem;
    padding: 0.48rem 0.35rem;
    margin: 0 -0.35rem;
    border-radius: 10px;
    text-decoration: none;
    color: inherit;
    min-width: 0;
    transition: background 0.14s ease;
  }
  .tp-rail-person-row:hover { background: var(--tp-bg-inset); }
  .tp-rail-person-avatar {
    width: 30px !important;
    height: 30px !important;
    font-size: 0.76rem !important;
  }
  .tp-rail-person-meta {
    display: flex;
    flex-direction: column;
    gap: 0.08rem;
    min-width: 0;
    flex: 1 1 0;
  }
  .tp-rail-person-name-line {
    display: flex;
    align-items: baseline;
    gap: 0.34rem;
    min-width: 0;
  }
  .tp-rail-person-name {
    font-size: 0.83rem;
    font-weight: 700;
    color: var(--tp-ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tp-rail-person-row:hover .tp-rail-person-name { color: var(--tp-accent); }
  .tp-rail-person-handle {
    font-family: var(--tp-font-mono);
    font-size: 0.7rem;
    color: var(--tp-ink-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tp-rail-person-snippet {
    font-size: 0.73rem;
    color: var(--tp-ink-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Mobile Feed-First Layout (<= 860px): Search -> Stream -> Following -> Works (2-col) -> External Nodes */
  .tp-discover-mob-search {
    display: none;
  }
  @media (max-width: 860px) {
    .tp-discover-layout {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.9rem;
    }
    .tp-discover-rail {
      display: contents;
    }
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
    .tp-discover-following-card { order: 3; }
    .tp-discover-works-card { order: 4; }
    .tp-ext-nodes-card { order: 5; }
    .tp-discover-works-grid {
      display: grid !important;
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      gap: 0.75rem !important;
      overflow: visible !important;
    }
    .tp-discover-works-grid > .poster-card {
      flex: none !important;
      width: auto !important;
      max-width: none !important;
    }
    .tp-discover-works-grid > .poster-card:nth-child(n + 5) {
      display: none;
    }
  }
  @media (max-width: 768px) {
    .tp-feed-micro-card { padding: 0.82rem 1.05rem !important; }
    .compact-end { gap: 10px; }
    .tp-micro-poster,
    .compact-end-poster { width: 46px; height: 69px; border-radius: 7px; }
    .tp-feed-micro-card.is-density-compact-1 .compact-end-poster { width: 52px; height: 78px; }
    .tp-feed-micro-card.is-density-compact-2 .compact-end-poster { width: 58px; height: 87px; }
  }
  @media (max-width: 640px) {
    .tp-discover-following-card {
      padding: 0.85rem 0.9rem;
    }
  }
`;
