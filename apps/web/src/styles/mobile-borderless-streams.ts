export const MOBILE_BORDERLESS_STREAMS_CSS = `
  /* Wave 35 — Site-Wide Mobile (<= 768px) Edge-to-Edge Borderless Hairline Streams & Plan A Discover Rows */
  @media (hover: none) {
    .tp-card-more-btn:hover,
    html[data-theme="light"] .tp-card-more-btn:hover {
      background: transparent;
      border-color: transparent;
      color: var(--tp-ink-muted);
    }
  }

  @media (max-width: 768px) {
    /* 1. Home / Discover Feed — Plan A Full-Bleed Hairline Rows (Desktop > 768px untouched) */
    .tp-discover-layout {
      gap: 0;
    }
    .tp-discover-sticky-head {
      padding-bottom: 0;
    }
    .tp-discover-filter-bar {
      width: auto;
      margin-inline: -0.75rem;
      margin-bottom: 0;
      padding: 0 14px 10px;
      border-bottom: 1px solid var(--tp-border);
    }
    .tp-discover-stream {
      width: auto;
      margin-inline: -0.75rem;
      gap: 0;
      --tp-feed-avatar-size: 28px;
    }
    .tp-discover-stream > .tp-feed-day-sep {
      padding: 10px 14px 4px;
      margin: 0;
    }
    .tp-discover-stream > article.study-card,
    .tp-discover-stream > .tp-feed-micro-card,
    .tp-discover-stream > .tp-steam-review-card,
    .tp-discover-stream > .tp-feed-batch-card,
    .tp-discover-stream > article[data-feed-kind="article"] {
      background: transparent !important;
      border: none !important;
      border-bottom: 1px solid var(--tp-border) !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      padding: 13px 14px 12px !important;
      margin: 0 !important;
    }
    .tp-discover-stream .author-avatar,
    .tp-discover-stream .tp-micro-avatar {
      width: 28px !important;
      height: 28px !important;
      font-size: 0.76rem !important;
    }
    .tp-discover-stream .tp-feed-reason-line {
      margin: 0 0 7px;
      padding-bottom: 0;
      border-bottom: none;
      font-size: 0.72rem;
    }

    /* Flush-right (...) mute button — zero sticky hover/focus grey box border on touch */
    .tp-card-more-btn,
    .tp-card-more-btn:hover,
    .tp-card-more-btn:focus:not(:focus-visible),
    html[data-theme="light"] .tp-card-more-btn,
    html[data-theme="light"] .tp-card-more-btn:hover,
    html[data-theme="light"] .tp-card-more-btn:focus:not(:focus-visible) {
      background: transparent;
      border-color: transparent;
      box-shadow: none;
      outline: none;
      color: var(--tp-ink-muted);
    }
    .tp-card-more-wrap.is-open .tp-card-more-btn,
    html[data-theme="light"] .tp-card-more-wrap.is-open .tp-card-more-btn {
      background: var(--tp-bg-inset);
      border-color: transparent;
      color: var(--tp-ink);
    }

    /* Plan A Compact & Rating Review Cards: Full-Width Header + Mid [Text | Right Poster] + Full-Width Single-Row Footer */
    .tp-discover-stream > .tp-feed-micro-card .compact-end {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      column-gap: 12px;
      row-gap: 8px;
      align-items: start;
      width: 100%;
    }
    .tp-discover-stream > .tp-feed-micro-card .compact-end-main {
      display: contents;
    }
    .tp-discover-stream > .tp-feed-micro-card .tp-micro-headline {
      grid-column: 1 / -1;
      grid-row: 1;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
      width: 100%;
      min-width: 0;
    }
    .tp-discover-stream > .tp-feed-micro-card .tp-micro-headline-main {
      align-items: center;
      gap: 8px;
      min-width: 0;
      flex: 1 1 0;
    }
    .tp-discover-stream > .tp-feed-micro-card .tp-micro-headline > .tp-card-more-wrap {
      align-self: flex-start;
      margin-left: auto;
      flex-shrink: 0;
    }
    .tp-discover-stream > .tp-feed-micro-card .compact-end-review {
      grid-column: 1;
      grid-row: 2;
      align-self: start;
      min-width: 0;
    }
    .tp-discover-stream > .tp-feed-micro-card .tp-rating-mob-meta {
      display: flex;
      align-items: center;
      grid-column: 1;
      grid-row: 2;
      align-self: center;
      min-width: 0;
      font-size: 0.78rem;
      line-height: 1.44;
      color: var(--tp-ink-secondary);
    }
    .tp-discover-stream > .tp-feed-micro-card .tp-rating-mob-meta-link {
      color: inherit;
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    .tp-discover-stream > .tp-feed-micro-card .tp-micro-poster,
    .tp-discover-stream > .tp-feed-micro-card .compact-end-poster {
      grid-column: 2;
      grid-row: 2;
      justify-self: end;
      align-self: start;
      width: 52px;
      height: 78px;
      flex: 0 0 52px;
      border-radius: 7px;
      box-shadow: 0 3px 10px -4px rgba(0, 0, 0, 0.36);
    }
    .tp-discover-stream > .tp-feed-micro-card.is-density-compact-1 .compact-end-poster {
      width: 56px;
      height: 84px;
      flex: 0 0 56px;
    }
    .tp-discover-stream > .tp-feed-micro-card.is-density-compact-2 .compact-end-poster {
      width: 64px;
      height: 96px;
      flex: 0 0 64px;
    }
    .tp-discover-stream > .tp-feed-micro-card.is-density-compact-2[data-feed-lines="3"] .compact-end-poster {
      width: 72px;
      height: 108px;
      flex: 0 0 72px;
    }
    .tp-discover-stream > .tp-feed-micro-card .tp-micro-footer {
      grid-column: 1 / -1;
      grid-row: 3;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: nowrap;
      gap: 8px;
      width: 100%;
      min-height: 26px;
    }
    .tp-discover-stream > .tp-feed-micro-card .tp-micro-footer-left {
      display: inline-flex;
      align-items: center;
      flex-wrap: nowrap;
      gap: 8px;
      min-width: 0;
      flex-shrink: 1;
    }
    .tp-discover-stream > .tp-feed-micro-card .tp-micro-footer-right {
      display: inline-flex;
      align-items: center;
      margin-left: auto;
      flex-shrink: 0;
    }

    /* Plan A Full Reviews & Posts on Home / Discover */
    .tp-discover-stream > .tp-steam-review-card > .card-meta-row,
    .tp-discover-stream > article[data-feed-kind="article"] > .card-meta-row {
      align-items: flex-start;
      gap: 8px;
      margin-bottom: 8px;
    }
    .tp-discover-stream > .tp-steam-review-card > .card-meta-row > .tp-card-more-wrap,
    .tp-discover-stream > article[data-feed-kind="article"] > .card-meta-row > .tp-card-more-wrap {
      align-self: flex-start;
    }
    .tp-discover-stream .feed-media-layout,
    .tp-discover-stream .essay-feed-layout {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .tp-discover-stream .feed-media-layout > :not(.feed-mini-poster),
    .tp-discover-stream .essay-feed-layout > :not(.essay-feed-cover) {
      order: 1;
      flex: 1 1 0;
      min-width: 0;
    }
    .tp-discover-stream .feed-media-layout > .feed-mini-poster,
    .tp-discover-stream .essay-feed-layout > .essay-feed-cover {
      order: 2;
      width: 80px;
      height: 120px;
      flex: 0 0 80px;
      border-radius: 8px;
      align-self: flex-start;
    }
    .tp-discover-stream .tp-card-expand-wrap.is-expanded > .feed-media-layout {
      display: flow-root;
    }
    .tp-discover-stream .tp-card-expand-wrap.is-expanded > .feed-media-layout > .feed-mini-poster {
      float: right;
      width: 80px;
      height: 120px;
      flex: 0 0 80px;
      margin: 2px 0 8px 12px;
    }
    .tp-discover-stream .tp-review-card-footer.tp-feed-card-footer,
    .tp-discover-stream .tp-post-card-footer.tp-feed-card-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: nowrap;
      gap: 8px;
      width: 100%;
      margin-top: 8px;
      min-height: 26px;
    }
    .tp-discover-stream .tp-review-footer-left,
    .tp-discover-stream .tp-post-card-footer-left {
      display: inline-flex;
      align-items: center;
      flex-wrap: nowrap;
      gap: 8px;
      min-width: 0;
    }
    .tp-discover-stream .tp-review-footer-right,
    .tp-discover-stream .tp-post-card-footer-right {
      display: inline-flex;
      align-items: center;
      margin-left: auto;
      flex-shrink: 0;
    }
    .tp-discover-stream .tp-feed-collect-btn,
    .tp-discover-stream .tp-feed-collected-tag,
    .tp-discover-stream .tp-feed-resonance-chip {
      height: 26px;
      padding: 0 0.56rem;
      font-size: 0.72rem;
    }

    /* Flatten Stacked Mobile Rail Sections & Empty Cards on Home / */
    .tp-discover-works-card,
    .tp-discover-following-card,
    .tp-ext-nodes-card {
      width: auto;
      margin-inline: -0.75rem;
      margin-bottom: 0;
      padding: 14px;
      background: transparent !important;
      border: none !important;
      border-top: 1px solid var(--tp-border) !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }
    .tp-ext-nodes-card.is-collapsed {
      padding: 12px 14px;
    }
    /* Mobile-only (<= 768px) 3-column poster grid for 按作品找同好 — matches .poster-grid ("喜欢的人也喜欢") */
    .tp-discover-works-grid {
      display: grid !important;
      grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
      gap: 0.6rem !important;
      overflow: visible !important;
    }
    .tp-discover-works-grid > .poster-card:nth-child(n + 5) {
      display: flex;
    }
    .tp-discover-works-grid .poster-title {
      position: relative;
      font-size: 0.76rem;
    }
    .tp-discover-works-grid .poster-sub {
      font-size: 0.68rem;
    }
    .tp-discover-search-empty,
    .tp-subs-empty-card {
      width: auto;
      margin-inline: -0.75rem;
      background: transparent !important;
      border: none !important;
      border-bottom: 1px solid var(--tp-border) !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }

    /* 2. /@handle Tab Me Lower Streams (Reviews Timeline & Recent Posts — Top Profile Card UNTOUCHED) */
    .gh-home-split {
      gap: 0;
    }
    .gh-timeline-rail {
      width: auto;
      margin-inline: -0.75rem;
      padding-left: 0;
      border-left: none;
      gap: 0;
    }
    .gh-timeline-item {
      padding: 13px 14px 12px;
      border-bottom: 1px solid var(--tp-border);
    }
    .gh-timeline-item:first-child {
      border-top: 1px solid var(--tp-border);
    }
    .gh-timeline-item::before {
      display: none;
    }
    .gh-thoughts-col {
      width: auto;
      margin-inline: -0.75rem;
      gap: 0;
    }
    .gh-thoughts-col > .study-card {
      background: transparent !important;
      border: none !important;
      border-bottom: 1px solid var(--tp-border) !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      padding: 13px 14px 12px !important;
      margin: 0 !important;
    }
    .gh-home-split.is-single-col .gh-thoughts-col > .study-card:first-child {
      border-top: 1px solid var(--tp-border) !important;
    }
    .gh-thoughts-col > .tp-quiet-empty-inline {
      background: transparent;
      border: none;
      border-bottom: 1px solid var(--tp-border);
      border-radius: 0;
      padding: 14px;
    }

    /* 3. /@handle?tab=blog Full-Bleed Edge-to-Edge Hairline Posts Stream */
    .tp-blog-workbench .blog-column {
      width: auto;
      margin-inline: -0.75rem;
    }
    .tp-blog-workbench .blog-column .study-card,
    .pn-stage.tp-blog-stage .blog-column .study-card {
      background: transparent !important;
      border: none !important;
      border-bottom: 1px solid var(--tp-border) !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      padding: 13px 14px 12px !important;
      margin: 0 !important;
    }

    /* 4. /works/:id Reviews Stream & Related Posts List */
    [data-work-reviews-region] .tp-work-cards-grid {
      width: auto !important;
      margin-inline: -0.75rem !important;
      gap: 0 !important;
    }
    [data-work-reviews-region] .tp-work-cards-grid > .study-card {
      background: transparent !important;
      border: none !important;
      border-bottom: 1px solid var(--tp-border) !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      padding: 13px 14px 12px !important;
      margin: 0 !important;
    }
    [data-work-reviews-region] .tp-work-cards-grid > .study-card:first-child {
      border-top: 1px solid var(--tp-border) !important;
    }
    [data-work-reviews-region] .tp-work-tier-empty {
      width: auto;
      max-width: none;
      margin: 0 -0.75rem;
      background: transparent !important;
      border: none !important;
      border-top: 1px solid var(--tp-border) !important;
      border-bottom: 1px solid var(--tp-border) !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }

    /* 5. /t/:topicId Full-Bleed Hairline Tracklist Rows */
    .tp-track-list {
      width: auto;
      margin-inline: -0.75rem;
    }
    .tp-track-row {
      padding: 12px 14px;
      gap: 10px;
    }
    .tp-track-poster {
      width: 80px;
      height: 120px;
      flex: 0 0 80px;
      border-radius: 8px;
    }

    /* 6. /notifications Full-Bleed Hairline List */
    .tp-notif-page-head {
      width: auto;
      margin-inline: -0.75rem;
      padding: 0.15rem 14px 0.65rem;
    }
    .tp-notif-page-card .tp-notif-item {
      padding: 13px 14px 12px;
      border-bottom: 1px solid var(--tp-border);
    }

    /* 7. /works/search Full-Bleed Hairline Result Rows (Inputs & Filter Chips Crisp) */
    .tp-ws-results,
    .tp-ws-section .tp-catalog-skeleton-list {
      width: auto;
      margin-inline: -0.75rem;
    }
    .tp-ws-row,
    .tp-ws-results .tp-catalog-row,
    .tp-ws-section .tp-catalog-skel-row {
      padding: 12px 14px !important;
      border-radius: 0 !important;
      box-shadow: none !important;
    }
  }
`;
