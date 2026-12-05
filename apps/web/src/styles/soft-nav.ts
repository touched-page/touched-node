export const SOFT_NAV_CSS = `
  /* Wave C — Native-App-Feel Soft-Nav Shell (Pure Carbon Gallery Dark & Porcelain Light Skeletons) */
  :root {
    --tp-skel-base: #19191F;
    --tp-skel-highlight: #24242D;
    --tp-skel-card-bg: linear-gradient(180deg, #17171C 0%, #121216 100%);
    --tp-skel-card-border: rgba(255, 255, 255, 0.08);
    --tp-skel-card-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
  }
  html[data-theme="light"] {
    --tp-skel-base: #E6EAF1;
    --tp-skel-highlight: #F1F4F9;
    --tp-skel-card-bg: #FFFFFF;
    --tp-skel-card-border: rgba(15, 23, 42, 0.08);
    --tp-skel-card-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
  }

  @keyframes tpSoftSkelShimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
  @keyframes tpSoftNavEnter { from { opacity: 0.42; } to { opacity: 1; } }
  @keyframes tpSlideInFromRight { from { opacity: 0; transform: translate3d(16px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
  @keyframes tpSlideInFromLeft { from { opacity: 0; transform: translate3d(-16px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
  @keyframes tpPillItemCrossFade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes tpPillGhostFadeOut { from { opacity: 0.9; } to { opacity: 0; } }
  @keyframes tpPillEnterFade { from { opacity: 0; } to { opacity: 1; } }

  main.page-container.tp-soft-nav-entering {
    animation: tpSoftNavEnter 130ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .tp-slide-in-right {
    animation: tpSlideInFromRight 220ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .tp-slide-in-left {
    animation: tpSlideInFromLeft 220ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .header-space-tabs.is-soft-nav-pending {
    opacity: 0.46;
    transition: opacity 120ms ease;
  }
  .site-nav.header-space-tabs.is-pill-morphing {
    overflow: hidden;
    justify-content: center;
    flex-shrink: 0;
    will-change: width;
  }
  .site-nav.header-space-tabs.is-pill-morphing .np-tab-trigger {
    flex-shrink: 0;
    white-space: nowrap;
  }
  .site-nav.header-space-tabs.is-pill-items-fading .np-tab-trigger {
    animation: tpPillItemCrossFade 140ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .site-nav.header-space-tabs.is-pill-entering {
    animation: tpPillEnterFade 140ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .header-space-tabs .tp-pill-ghost-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    user-select: none;
    z-index: 1;
    overflow: hidden;
    border-radius: inherit;
  }
  .header-space-tabs .tp-pill-ghost-item {
    position: absolute;
    top: 50%;
    height: 30px;
    transform: translateY(-50%);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    font-size: 0.86rem;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    color: var(--tp-ink-secondary);
    pointer-events: none;
  }
  .header-space-tabs .tp-pill-ghost-item.is-active {
    color: #F4F4F5;
    font-weight: 700;
  }
  html[data-theme="light"] .header-space-tabs .tp-pill-ghost-item.is-active {
    color: #1D4ED8;
  }
  .header-space-tabs.is-pill-items-fading .tp-pill-ghost-layer {
    animation: tpPillGhostFadeOut 90ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }
  .header-space-tabs .liquid-nav-glider.is-pill-morph-glider {
    transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), width 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 140ms ease;
  }
  .header-space-tabs.is-scrubbing .np-tab-trigger:active {
    transform: none;
  }
  .header-space-tabs.is-scrubbing.has-scrub-other .np-tab-trigger.is-active {
    color: var(--tp-ink-secondary);
  }
  .header-space-tabs.is-scrubbing .np-tab-trigger.is-scrub-target {
    color: #F4F4F5;
    font-weight: 700;
  }
  html[data-theme="light"] .header-space-tabs.is-scrubbing .np-tab-trigger.is-scrub-target {
    color: #1D4ED8;
  }
  .header-space-tabs .liquid-nav-glider.is-scrubbing {
    top: 3px;
    bottom: 3px;
    transition: width 110ms cubic-bezier(0.22, 1, 0.36, 1), opacity 120ms ease, top 120ms ease, bottom 120ms ease;
    background: rgba(96, 165, 250, 0.22);
    border-color: rgba(147, 197, 253, 0.44);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 4px 14px rgba(59, 130, 246, 0.24);
  }
  html[data-theme="light"] .header-space-tabs .liquid-nav-glider.is-scrubbing {
    background: linear-gradient(135deg, rgba(96, 165, 250, 0.48) 0%, rgba(59, 130, 246, 0.3) 55%, rgba(147, 197, 253, 0.44) 100%);
    border-color: rgba(96, 165, 250, 0.62);
    box-shadow: inset 0 1.5px 1.5px rgba(255, 255, 255, 0.72), inset 0 -1px 1.5px rgba(59, 130, 246, 0.38), 0 8px 20px rgba(59, 130, 246, 0.42);
  }
  .tp-skel-shimmer {
    display: block;
    background: linear-gradient(90deg, var(--tp-skel-base) 25%, var(--tp-skel-highlight) 50%, var(--tp-skel-base) 75%);
    background-size: 200% 100%;
    animation: tpSoftSkelShimmer 1.45s ease-in-out infinite;
    border-radius: 7px;
  }
  @media (max-width: 768px) {
    .header-space-tabs .tp-pill-ghost-item {
      height: 36px;
      font-size: 0.8rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .tp-skel-shimmer { animation: none !important; background: var(--tp-skel-base); }
    main.page-container.tp-soft-nav-entering,
    .tp-slide-in-right,
    .tp-slide-in-left,
    .panel-slide-right,
    .panel-slide-left { animation: none !important; }
    .site-nav.header-space-tabs.is-pill-morphing,
    .site-nav.header-space-tabs.is-pill-morphing .np-tab-trigger,
    .site-nav.header-space-tabs.is-pill-items-fading .np-tab-trigger,
    .site-nav.header-space-tabs.is-pill-entering,
    .header-space-tabs .liquid-nav-glider.is-pill-morph-glider,
    .header-space-tabs .liquid-nav-glider.is-scrubbing,
    .header-space-tabs .liquid-nav-glider.is-animating,
    .header-space-tabs .liquid-nav-glider.is-stretching {
      animation: none !important;
      transition: none !important;
    }
    .header-space-tabs .liquid-nav-glider.is-scrubbing {
      top: 4px;
      bottom: 4px;
    }
    .header-space-tabs .tp-pill-ghost-layer {
      display: none !important;
      animation: none !important;
    }
  }

  .tp-skel-shell { width: 100%; max-width: 1080px; margin: 0 auto; min-width: 0; overflow-x: hidden; }
  .tp-skel-library, .tp-skel-blog, .tp-skel-profile { max-width: 1320px; margin: 0 auto; }
  .tp-skel-article { max-width: 1060px; margin: 0 auto; }
  .tp-skel-settings { max-width: 1020px; margin: 0 auto; }
  .tp-skel-work, .tp-skel-topic { max-width: 960px; margin: 0 auto; }
  .tp-skel-card {
    background: var(--tp-skel-card-bg); border: 1px solid var(--tp-skel-card-border);
    box-shadow: var(--tp-skel-card-shadow); border-radius: 14px; padding: 1rem 1.05rem;
  }
  .tp-skel-stack { display: flex; flex-direction: column; gap: 0.9rem; }
  .tp-skel-meta-row { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
  .tp-skel-pill-group { display: inline-flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; }
  .tp-skel-avatar { width: 24px; height: 24px; border-radius: 999px; flex-shrink: 0; }
  .tp-skel-avatar.is-lg { width: 48px; height: 48px; }
  .tp-skel-pill { width: 72px; height: 30px; border-radius: 999px; flex-shrink: 0; }
  .tp-skel-pill.is-narrow { width: 56px; }
  .tp-skel-chip { width: 46px; height: 20px; border-radius: 6px; flex-shrink: 0; }
  .tp-skel-icon-box { width: 34px; height: 34px; border-radius: 9px; flex-shrink: 0; }
  .tp-skel-search-box { width: 100%; height: 36px; border-radius: 10px; }
  .tp-skel-input { width: 100%; height: 38px; border-radius: 9px; }
  .tp-skel-line { height: 12px; border-radius: 6px; }
  .tp-skel-line.is-title { height: 16px; }
  .tp-skel-line.is-hero-title { height: 24px; border-radius: 8px; }
  .tp-skel-line.is-nav { height: 34px; width: 100%; border-radius: 9px; }
  .tp-skel-line.is-w20 { width: 20%; } .tp-skel-line.is-w22 { width: 78px; } .tp-skel-line.is-w28 { width: 28%; }
  .tp-skel-line.is-w32 { width: 32%; } .tp-skel-line.is-w35 { width: 35%; } .tp-skel-line.is-w36 { width: 36%; }
  .tp-skel-line.is-w40 { width: 40%; } .tp-skel-line.is-w42 { width: 42%; } .tp-skel-line.is-w44 { width: 44%; }
  .tp-skel-line.is-w48 { width: 48%; } .tp-skel-line.is-w52 { width: 52%; } .tp-skel-line.is-w54 { width: 54%; }
  .tp-skel-line.is-w58 { width: 58%; } .tp-skel-line.is-w60 { width: 60%; } .tp-skel-line.is-w62 { width: 62%; }
  .tp-skel-line.is-w64 { width: 64%; } .tp-skel-line.is-w68 { width: 68%; } .tp-skel-line.is-w70 { width: 70%; }
  .tp-skel-line.is-w72 { width: 72%; } .tp-skel-line.is-w76 { width: 76%; } .tp-skel-line.is-w78 { width: 78%; }
  .tp-skel-line.is-w82 { width: 82%; } .tp-skel-line.is-w84 { width: 84%; } .tp-skel-line.is-w86 { width: 86%; }
  .tp-skel-line.is-w88 { width: 88%; } .tp-skel-line.is-w90 { width: 90%; } .tp-skel-line.is-w92 { width: 92%; }
  .tp-skel-line.is-w94 { width: 94%; } .tp-skel-line.is-w96 { width: 96%; } .tp-skel-line.is-w100 { width: 100%; }

  /* 2:3 Poster Skeleton Blocks */
  .tp-skel-poster { border-radius: 9px; flex-shrink: 0; }
  .tp-skel-poster.is-xs { width: 22px; height: 33px; border-radius: 4px; }
  .tp-skel-poster.is-sm { width: 56px; height: 84px; border-radius: 7px; }
  .tp-skel-poster.is-md { width: 80px; height: 120px; border-radius: 9px; }
  .tp-skel-poster.is-hero { width: 168px; height: 252px; border-radius: 12px; }
  .tp-skel-work .tp-skel-poster.is-hero { width: 240px; height: 360px; border-radius: 14px; }
  .tp-skel-poster.is-grid { width: 100%; aspect-ratio: 2 / 3; border-radius: 9px; }
  .tp-skel-poster.is-strip { width: 100%; max-width: 204px; height: auto; aspect-ratio: 2 / 3; border-radius: 10px; }

  /* 1. Discover 2-Column Skeleton */
  .tp-skel-discover { max-width: 1080px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 1.75rem; align-items: start; }
  .tp-skel-discover-main { display: flex; flex-direction: column; gap: 0.85rem; min-width: 0; }
  .tp-skel-mob-search { display: none; width: 100%; height: 36px; border-radius: 10px; }
  .tp-skel-filter-row {
    display: flex; align-items: center; justify-content: space-between;
    gap: 0.6rem; padding-bottom: 0.45rem; border-bottom: 1px solid var(--tp-border);
  }
  .tp-skel-feed-card { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
  .tp-skel-feed-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.55rem; }
  .tp-skel-discover-rail { display: flex; flex-direction: column; gap: 0.9rem; min-width: 0; }
  .tp-skel-rail-card { display: flex; flex-direction: column; gap: 0.75rem; }
  .tp-skel-mini-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.65rem; }

  /* 2 & 3. Space Library & Blog Skeletons */
  .tp-skel-mob-only { display: none; }
  .tp-skel-desk-only { display: block; }
  .tp-skel-workbench, .tp-skel-blog-grid {
    display: grid; grid-template-columns: 284px minmax(0, 1fr); gap: 1.15rem; align-items: start;
  }
  .tp-skel-sidebar {
    display: flex; flex-direction: column; gap: 0.75rem; padding: 0.9rem;
    border-radius: 14px; background: var(--tp-skel-card-bg); border: 1px solid var(--tp-skel-card-border);
  }
  .tp-skel-sidebar-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .tp-skel-tabs-row { display: flex; align-items: center; gap: 0.6rem; padding: 0.2rem 0 0.45rem; border-bottom: 1px solid var(--tp-border); }
  .tp-skel-tree-list { display: flex; flex-direction: column; gap: 0.62rem; }
  .tp-skel-tree-item { display: flex; align-items: center; gap: 0.6rem; }
  .tp-skel-stage {
    display: flex; flex-direction: column; gap: 1.25rem; padding: 1.25rem; border-radius: 16px;
    background: var(--tp-skel-card-bg); border: 1px solid var(--tp-skel-card-border); min-height: 440px;
  }
  .tp-skel-stage-hero { display: flex; flex-direction: row-reverse; align-items: flex-end; justify-content: space-between; gap: 1.5rem; }
  .tp-skel-stage-meta, .tp-skel-stage-body, .tp-skel-blog-stream {
    flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.7rem;
  }

  /* 4. Space Profile Skeleton */
  .tp-skel-profile { display: flex; flex-direction: column; gap: 1.5rem; }
  .tp-skel-profile-head {
    display: grid; grid-template-columns: 396px minmax(0, 1fr); gap: 1.75rem;
    align-items: stretch; padding: 1.35rem 1.5rem; border-radius: 20px;
  }
  .tp-skel-profile-id-col {
    display: flex; flex-direction: column; gap: 0.85rem; padding-right: 1.5rem;
    border-right: 1px solid var(--tp-border); min-width: 0;
  }
  .tp-skel-profile-about-col {
    display: flex; flex-direction: column; gap: 0.65rem; min-width: 0; justify-content: center;
  }
  .tp-skel-profile-top { display: flex; align-items: center; gap: 0.85rem; }
  .tp-skel-profile-id { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.48rem; }
  .tp-skel-strip {
    display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 1.15rem;
    width: 100%; justify-items: center; margin: 0 auto;
  }
  .tp-skel-profile-split {
    display: grid; grid-template-columns: 3fr 7fr; gap: 2.35rem; align-items: start;
  }
  .tp-skel-profile-timeline {
    display: flex; flex-direction: column; gap: 1rem; padding-left: 1rem;
    border-left: 1.5px solid var(--tp-border);
  }
  .tp-skel-profile-tl-item { display: flex; flex-direction: column; gap: 0.42rem; }

  /* 5. Work Detail Skeleton */
  .tp-skel-work { display: flex; flex-direction: column; gap: 1.25rem; }
  .tp-skel-work-hero {
    display: flex; align-items: flex-start; gap: 2.25rem; padding: 0.5rem 0 1.25rem;
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-skel-work-hero-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.72rem; padding-top: 0.35rem; }
  .tp-skel-work-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.95rem; }
  .tp-skel-review-card { display: flex; flex-direction: column; gap: 0.62rem; }

  /* 6. Article Reader Skeleton */
  .tp-skel-article-col {
    width: 100%; max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 0.85rem; padding-top: 0.5rem;
  }
  .tp-skel-article-author { padding: 0.35rem 0 0.9rem; border-bottom: 1px solid var(--tp-border); }
  .tp-skel-para { display: flex; flex-direction: column; gap: 0.58rem; padding-top: 0.45rem; }

  /* 7. Topic Share Page Skeleton */
  .tp-skel-topic { display: flex; flex-direction: column; gap: 1.15rem; }
  .tp-skel-topic-head { display: flex; align-items: center; gap: 1.35rem; padding: 1.35rem 1.5rem; border-radius: 18px; }
  .tp-skel-mosaic { width: 128px; height: 128px; border-radius: 14px; flex-shrink: 0; }
  .tp-skel-topic-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.65rem; }
  .tp-skel-track-row { display: flex; align-items: flex-start; gap: 0.95rem; }

  /* 8. Settings Skeleton */
  .tp-skel-settings-mob { display: none; }
  .tp-skel-settings-desk { display: grid; grid-template-columns: 192px minmax(0, 1fr); gap: 2.5rem; align-items: start; }
  .tp-skel-settings-rail { display: flex; flex-direction: column; gap: 0.48rem; }
  .tp-skel-settings-panel { display: flex; flex-direction: column; gap: 1rem; }
  .tp-skel-form-row { display: flex; flex-direction: column; gap: 0.45rem; }

  @media (max-width: 1180px) {
    .tp-skel-strip { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 1.1rem; }
    .tp-skel-strip > :nth-child(n+6) { display: none; }
  }

  @media (max-width: 960px) {
    .tp-skel-profile-head { grid-template-columns: minmax(0, 1fr); gap: 1rem; padding: 1.1rem 1.15rem; }
    .tp-skel-profile-id-col { padding-right: 0; border-right: none; padding-bottom: 0.85rem; border-bottom: 1px solid var(--tp-border); }
    .tp-skel-profile-split { grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
  }

  @media (max-width: 860px) {
    .tp-skel-discover { grid-template-columns: minmax(0, 1fr); }
    .tp-skel-discover-rail { display: none; }
    .tp-skel-mob-search { display: block; }
    .tp-skel-strip { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
    .tp-skel-strip > :nth-child(n+5) { display: none; }
    .tp-skel-settings-desk { display: none; }
    .tp-skel-settings-mob { display: flex; flex-direction: column; gap: 0.9rem; padding-top: 2rem; }
    .tp-skel-settings-acct { display: flex; align-items: center; gap: 0.85rem; }
    .tp-skel-settings-group { padding: 0; overflow: hidden; }
    .tp-skel-settings-row { display: flex; align-items: center; gap: 0.78rem; padding: 0.78rem 0.9rem; min-height: 60px; }
    .tp-skel-settings-row + .tp-skel-settings-row { border-top: 1px solid var(--tp-border); }
  }

  @media (max-width: 768px) {
    .tp-skel-desk-only { display: none !important; }
    .tp-skel-mob-only { display: block; }
    .tp-skel-blog-grid { grid-template-columns: minmax(0, 1fr); margin-top: 0.7rem; }
    .tp-skel-mob-toolbar { display: flex; align-items: center; gap: 0.45rem; margin-bottom: 0.65rem; }
    .tp-skel-mob-search-pill { flex: 1; height: 36px; border-radius: 10px; }
    .tp-skel-mob-list { display: flex; flex-direction: column; }
    .tp-skel-mob-row { display: flex; align-items: flex-start; gap: 0.75rem; padding: 0.78rem 0; border-bottom: 1px solid var(--tp-border); }
    .tp-skel-mob-row-copy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.48rem; }
    .tp-skel-work-hero { flex-direction: column; align-items: flex-start; gap: 0.95rem; padding: 0 0 1rem; }
    .tp-skel-work-hero-meta { width: 100%; padding-top: 0; }
    .tp-skel-poster.is-hero,
    .tp-skel-work .tp-skel-poster.is-hero { width: 118px; height: 177px; border-radius: 10px; }
    .tp-skel-work-grid { grid-template-columns: minmax(0, 1fr); }
    .tp-skel-topic-head { padding: 1rem; gap: 0.95rem; border-radius: 14px; }
    .tp-skel-mosaic { width: 100px; height: 100px; }
    .tp-skel-profile { gap: 1.1rem; }
    .tp-skel-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.55rem; }
    .tp-skel-strip > :nth-child(n+4) { display: none; }
    .tp-skel-poster.is-strip { max-width: 118px; border-radius: 8px; }
  }
`;
