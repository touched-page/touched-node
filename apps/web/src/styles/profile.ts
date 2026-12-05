export const PROFILE_CSS = `
  /* 2-Tier Profile Header & Liquid Glass Capsule Navigation */
  .header-space-tabs {
    position: relative; isolation: isolate; display: inline-flex; align-items: center;
    height: 38px; gap: 0.22rem; padding: 0 0.25rem; box-sizing: border-box; border-radius: 999px; background: var(--tp-surface-glass);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); border: 1px solid var(--tp-border-strong); box-shadow: var(--tp-liquid-rim), var(--tp-liquid-shadow);
    touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-user-drag: none;
  }
  html[data-theme="light"] .header-space-tabs { backdrop-filter: blur(28px) saturate(210%) brightness(1.06); -webkit-backdrop-filter: blur(28px) saturate(210%) brightness(1.06); border-color: var(--tp-border-strong); }
  .header-space-tabs.is-global-page { display: none !important; }
  .header-space-tabs::before {
    content: ""; position: absolute; inset: 1px; border-radius: inherit;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.06) 0%, transparent 55%); pointer-events: none; z-index: 0;
  }
  html[data-theme="light"] .header-space-tabs::before {
    background: linear-gradient(165deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0.04) 40%, transparent 65%, rgba(96, 165, 250, 0.14) 100%);
  }
  .liquid-nav-glider {
    position: absolute; top: 4px; bottom: 4px; left: 0;
    width: 0; opacity: 0; border-radius: 999px; background: rgba(96, 165, 250, 0.16); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16);
    border: 1px solid rgba(96, 165, 250, 0.30); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); z-index: 0;
    pointer-events: none; will-change: transform, width;
  }
  html[data-theme="light"] .liquid-nav-glider {
    background: linear-gradient(135deg, rgba(96, 165, 250, 0.42) 0%, rgba(59, 130, 246, 0.24) 55%, rgba(147, 197, 253, 0.38) 100%);
    box-shadow: inset 0 1.5px 1.5px rgba(255, 255, 255, 0.65), inset 0 -1px 1.5px rgba(59, 130, 246, 0.32), 0 6px 18px rgba(59, 130, 246, 0.36);
    border-color: rgba(147, 197, 253, 0.52); backdrop-filter: blur(12px) brightness(1.15); -webkit-backdrop-filter: blur(12px) brightness(1.15);
  }
  .liquid-nav-glider.is-animating {
    transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), width 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease;
  }
  @keyframes liquidDropletStretch {
    0% { transform: translate3d(var(--glider-from-x, 0px), 0, 0) scaleX(1) scaleY(1); }
    45% { transform: translate3d(calc((var(--glider-from-x, 0px) + var(--glider-to-x, 0px)) * 0.5), 0, 0) scaleX(1.22) scaleY(0.88); }
    100% { transform: translate3d(var(--glider-to-x, 0px), 0, 0) scaleX(1) scaleY(1); }
  }
  .liquid-nav-glider.is-stretching {
    animation: liquidDropletStretch 0.38s cubic-bezier(0.22, 1, 0.36, 1);
  }
  @keyframes panelSlideFromRight {
    from { opacity: 0; transform: translate3d(28px, 0, 0) scale(0.99); filter: blur(4px); }
    to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); filter: blur(0); }
  }
  @keyframes panelSlideFromLeft {
    from { opacity: 0; transform: translate3d(-28px, 0, 0) scale(0.99); filter: blur(4px); }
    to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); filter: blur(0); }
  }
  .panel-slide-right {
    animation: panelSlideFromRight 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .panel-slide-left {
    animation: panelSlideFromLeft 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .header-space-tabs .np-tab-trigger {
    position: relative; z-index: 1; height: 30px; padding: 0 1.1rem; border-radius: 999px;
    display: inline-flex; align-items: center; justify-content: center; line-height: 1; box-sizing: border-box;
    font-size: 0.86rem; font-weight: 600; color: var(--tp-ink-secondary); border: 1px solid transparent;
    background: transparent; text-decoration: none; transition: color 0.22s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
    touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-user-drag: none;
  }
  .header-space-tabs .np-tab-trigger:focus:not(:focus-visible) {
    outline: none;
  }
  .header-space-tabs .np-tab-trigger:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 2px;
  }
  .header-space-tabs .np-tab-trigger:hover {
    color: var(--tp-ink); background: rgba(255, 255, 255, 0.06);
  }
  html[data-theme="light"] .header-space-tabs .np-tab-trigger:hover { background: rgba(15, 23, 42, 0.055); }
  .header-space-tabs .np-tab-trigger:active {
    transform: scale(0.94);
  }
  .header-space-tabs .np-tab-trigger[aria-current="page"] { cursor: default; }
  .header-space-tabs .np-tab-trigger[aria-current="page"]:active { transform: none; }
  .header-space-tabs .np-tab-trigger.is-active {
    background: var(--tp-accent-soft); color: #F4F4F5; border-color: var(--tp-accent-border); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
    font-weight: 700;
  }
  html[data-theme="light"] .header-space-tabs .np-tab-trigger.is-active {
    background: rgba(96, 165, 250, 0.18); border-color: rgba(147, 197, 253, 0.38); box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.38); color: var(--tp-accent);
  }
  .header-space-tabs.has-glider-ready .np-tab-trigger.is-active {
    background: transparent !important; border-color: transparent !important; box-shadow: none !important;
  }
  .header-space-tabs .np-tab-trigger.is-dirty::before {
    content: ""; display: inline-block; width: 5px; height: 5px; border-radius: 50%;
    background: #F59E0B; margin-right: 0.28rem; flex-shrink: 0;
  }
  .header-space-tabs .np-tab-count {
    margin-left: 0.32rem; font-family: var(--tp-font-mono); font-size: 0.72rem; font-weight: 700;
    font-variant-numeric: tabular-nums; opacity: 0.78; line-height: 1;
  }
  .header-space-tabs .nav-link.is-active::after {
    display: none;
  }

  .page-container:has(.np-profile-layout) {
    max-width: 1320px; padding-inline: 24px;
  }
  .np-profile-layout,
  .np-profile-layout.backdrop-hero {
    display: block; min-width: 0; border-radius: 0;
  }
  .np-profile-card {
    position: relative; display: grid; grid-template-columns: 396px minmax(0, 1fr); gap: 1.75rem; align-items: stretch;
    padding: 1.5rem 1.75rem; margin-bottom: 1.75rem; background: var(--tp-bg-card); border: 1px solid var(--tp-border);
    border-radius: 22px; box-shadow: var(--tp-shadow); text-align: left;
  }
  .gh-identity-col {
    display: flex; flex-direction: column; justify-content: flex-start; gap: 0.85rem;
    padding-right: 1.5rem; border-right: 1px solid var(--tp-border); min-width: 0;
  }
  .np-profile-tier1 {
    display: flex; flex-direction: column; gap: 0.5rem; min-width: 0;
  }
  .np-profile-head {
    display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; min-width: 0;
  }
  .np-profile-identity {
    display: flex; align-items: center; gap: 0.85rem; flex: 1 1 0; min-width: 0;
  }
  .np-profile-copy { min-width: 0; flex: 1 1 0; }
  .np-profile-name {
    display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.15rem 0.45rem; min-width: 0;
  }
  .np-profile-name h1 { font-size: 1.32rem; line-height: 1.25; letter-spacing: -0.02em; overflow-wrap: anywhere; }
  .np-profile-handle {
    font-family: var(--tp-font-mono); font-size: 0.82rem; color: var(--tp-ink-muted);
  }
  .np-profile-primary-action {
    flex-shrink: 0; display: inline-flex; align-items: center;
  }
  .np-profile-primary-action .pill.np-profile-follow-btn {
    height: var(--tp-ctrl-sm, 32px); padding: 0 0.88rem; border-radius: 999px;
    font-size: 0.8rem; font-weight: 650; line-height: 1; box-sizing: border-box;
  }
  .np-profile-primary-action .pill.np-profile-follow-btn.is-active {
    background: var(--tp-btn-solid-bg); border-color: rgba(255, 255, 255, 0.14); color: #FFFFFF;
    box-shadow: var(--tp-btn-solid-shadow);
  }
  .np-profile-primary-action .pill.np-profile-follow-btn.is-active:hover {
    background: var(--tp-btn-solid-hover); border-color: rgba(96, 165, 250, 0.5); color: #FFFFFF;
  }
  html[data-theme="light"] .np-profile-primary-action .pill.np-profile-follow-btn.is-active {
    background: #2563EB; border-color: #2563EB; color: #FFFFFF;
    box-shadow: 0 3px 10px -4px rgba(37, 99, 235, 0.4);
  }
  html[data-theme="light"] .np-profile-primary-action .pill.np-profile-follow-btn.is-active:hover {
    background: #1D4ED8; border-color: #1D4ED8; color: #FFFFFF;
  }
  .np-profile-primary-action .pill.np-profile-follow-btn.is-following {
    background: transparent; border-color: var(--tp-border-strong); color: var(--tp-ink-secondary); box-shadow: none;
  }
  .np-profile-blog {
    display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.8rem;
    color: var(--tp-accent); font-weight: 600; margin-top: 0.2rem;
  }
  .gh-signature-box {
    margin: 0; padding: 0.12rem 0 0.12rem 0.72rem; border-left: 2px solid var(--tp-accent); background: transparent;
    border-radius: 0; font-size: 0.85rem; line-height: 1.55; color: var(--tp-ink-secondary);
  }
  .np-profile-stats {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.2rem 0.44rem; min-width: 0;
  }
  .np-inline-sep {
    color: var(--tp-ink-muted); font-size: 0.78rem; opacity: 0.6; user-select: none; line-height: 1;
  }
  .np-stat-trigger {
    display: inline-flex; align-items: center; gap: 0.24rem; padding: 0.12rem 0; margin: 0;
    border: none; border-radius: 4px; background: transparent; color: var(--tp-ink-secondary);
    font-family: var(--tp-font-sans); font-size: 0.82rem; font-weight: 500; line-height: 1.4;
    font-variant-numeric: tabular-nums; cursor: pointer; white-space: nowrap; transition: color 0.14s ease;
  }
  .np-stat-trigger:hover,
  .np-stat-trigger.is-active { color: var(--tp-accent); }
  .np-stat-trigger:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: 2px; }
  .np-stat-num {
    font-weight: 700; color: var(--tp-ink); font-variant-numeric: tabular-nums; transition: color 0.14s ease;
  }
  .np-stat-trigger:hover .np-stat-num,
  .np-stat-trigger.is-active .np-stat-num { color: var(--tp-accent); }
  .np-stat-chevron {
    color: var(--tp-ink-muted); flex-shrink: 0; transition: transform 0.18s ease, color 0.14s ease;
  }
  .np-stat-activity[aria-expanded="true"] .np-stat-chevron {
    transform: rotate(180deg); color: var(--tp-accent);
  }
  .np-resonance-strip {
    display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
    padding: 0.56rem 0.85rem; margin-top: auto; border-radius: 10px; border: none;
    background: var(--tp-accent-soft); color: var(--tp-accent);
    font-size: 0.81rem; font-weight: 600; line-height: 1.4; text-decoration: none;
    transition: background 0.15s ease, color 0.15s ease;
  }
  .np-resonance-strip:hover {
    background: rgba(59, 130, 246, 0.24); color: var(--tp-accent-hover);
  }
  html[data-theme="light"] .np-resonance-strip {
    background: rgba(59, 130, 246, 0.08); color: #1D4ED8;
  }
  html[data-theme="light"] .np-resonance-strip:hover {
    background: rgba(59, 130, 246, 0.14); color: #1E40AF;
  }
  .np-resonance-arrow { flex-shrink: 0; transition: transform 0.15s ease; }
  .np-resonance-strip:hover .np-resonance-arrow { transform: translateX(2px); }
  .np-calendar-drawer {
    margin: -0.75rem 0 1.75rem; min-width: 0; max-width: 100%; width: 100%; box-sizing: border-box;
  }
  .np-calendar-drawer:not([open]) {
    display: none;
  }
  .np-calendar-drawer > summary {
    list-style: none;
  }
  .np-calendar-drawer > summary::-webkit-details-marker {
    display: none;
  }
  .np-calendar-drawer > .np-calendar-card {
    position: static; margin: 0; padding: 1.25rem 1.5rem;
    background: var(--tp-bg-card); border: 1px solid var(--tp-border); border-radius: 18px; box-shadow: var(--tp-shadow);
    min-width: 0; max-width: 100%; width: 100%; box-sizing: border-box;
  }
  .gh-about-card {
    display: flex; flex-direction: column; justify-content: flex-start; gap: 0.85rem;
    background: color-mix(in srgb, var(--tp-bg-inset) 58%, transparent); border: none; border-radius: 14px; padding: 1.15rem 1.35rem;
    min-width: 0;
  }
  @media (max-width: 960px) {
    .np-profile-card {
      grid-template-columns: minmax(0, 1fr) !important;
    }
    .gh-about-card {
      background: transparent !important; border: none !important; border-radius: 0 !important; padding: 0 !important; box-shadow: none !important;
    }
  }
  @media (max-width: 768px) {
    .header-space-tabs {
      height: 44px; padding: 0 0.28rem; box-sizing: border-box;
    }
    .header-space-tabs .np-tab-trigger {
      height: 36px; padding: 0 1rem;
    }
    .header-space-tabs .np-tab-trigger.is-dirty::before {
      margin-right: 0.22rem;
    }
    .np-profile-card {
      grid-template-columns: minmax(0, 1fr) !important;
    }
    .np-calendar-drawer {
      margin: -0.35rem 0 1.15rem;
    }
    .np-calendar-drawer > .np-calendar-card {
      padding: 0.95rem 1.05rem;
    }
    .gh-carousel-btn,
    .gh-carousel-dots {
      display: none !important;
    }
  }
  .gh-readme-bar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.5rem; padding-bottom: 0.6rem; border-bottom: 1px solid var(--tp-border); font-family: var(--tp-font-mono);
    font-size: 0.75rem; color: var(--tp-ink-muted);
  }
  .gh-about-prose {
    margin: 0; font-size: 0.93rem; line-height: 1.76; color: var(--tp-ink);
  }
  .gh-about-footer {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.5rem; padding-top: 0.25rem; margin-top: auto;
  }
  .np-mobile-name { display: none; }
  .np-profile-panels, .pn-stage { min-width: 0; }

  .np-avatar-ring {
    width: 56px; height: 56px; flex-shrink: 0; margin: 0;
    border-radius: 50%; padding: 2px; background: var(--tp-bg-inset); border: 1px solid var(--tp-border-strong); box-shadow: none;
    position: relative;
  }
  .np-avatar-ring img {
    width: 100%; height: 100%; border-radius: 50%; object-fit: cover;
    border: none; background: #1A1A20; display: block;
  }
  html[data-theme="light"] .np-avatar-ring img { background: var(--tp-bg-inset); }
  .np-avatar-ring .np-avatar-fallback {
    width: 100%; height: 100%; border-radius: 50%; border: none;
    background: #1A1A20; color: #F4F4F5; display: flex; align-items: center; justify-content: center;
    font-weight: 700; font-size: 1.2rem;
  }
  html[data-theme="light"] .np-avatar-ring .np-avatar-fallback { background: #E2E8F0; color: #1E293B; }
  .np-ruby-badge {
    display: inline-flex; align-items: center; justify-content: center; gap: 0.25rem; min-width: 2.2rem; padding: 0.16rem 0.62rem;
    border-radius: 6px; font-size: 0.75rem; font-weight: 700; line-height: 1.35; white-space: nowrap; color: var(--tp-tier-5-badge-ink);
    background: var(--tp-tier-5-badge-bg); border: 1px solid var(--tp-tier-5-badge-border); box-shadow: none;
  }
  .np-ruby-badge[data-tier="4"] { background: var(--tp-tier-4-badge-bg); border-color: var(--tp-tier-4-badge-border); color: var(--tp-tier-4-badge-ink); }
  .np-ruby-badge[data-tier="3"] { background: var(--tp-tier-3-badge-bg); border-color: var(--tp-tier-3-badge-border); color: var(--tp-tier-3-badge-ink); }
  .np-ruby-badge[data-tier="2"] { background: var(--tp-tier-2-badge-bg); border-color: var(--tp-tier-2-badge-border); color: var(--tp-tier-2-badge-ink); }
  .np-ruby-badge[data-tier="1"] { background: var(--tp-tier-1-badge-bg); border-color: var(--tp-tier-1-badge-border); color: var(--tp-tier-1-badge-ink); }
  html[data-theme="light"] .np-ruby-badge { box-shadow: none; }
  html[data-theme="light"] .np-ruby-badge[data-tier="5"] { box-shadow: 0 2px 8px rgba(225, 29, 72, 0.25); }
  html[data-theme="light"] .np-ruby-badge[data-tier="4"] { box-shadow: 0 2px 8px rgba(217, 119, 6, 0.25); }
  html[data-theme="light"] .np-ruby-badge[data-tier="3"] { box-shadow: 0 2px 8px rgba(5, 150, 105, 0.25); }
  html[data-theme="light"] .np-ruby-badge[data-tier="2"] { box-shadow: 0 2px 8px rgba(71, 85, 105, 0.2); }
  html[data-theme="light"] .np-ruby-badge[data-tier="1"] { box-shadow: 0 2px 8px rgba(159, 18, 57, 0.22); }
  .np-ruby-badge[data-tier="ready"] { background: #1A1A20; border-color: var(--tp-border-strong); color: #D4D4D8; box-shadow: none; }
  html[data-theme="light"] .np-ruby-badge[data-tier="ready"] { background: var(--tp-accent-soft); border-color: rgba(59, 130, 246, 0.3); color: #1D4ED8; box-shadow: none; }
  .np-ruby-badge[data-tier="archive"] { background: var(--tp-bg-inset); border-color: var(--tp-border-strong); color: var(--tp-ink-secondary); box-shadow: none; }
  html[data-theme="light"] .np-ruby-badge[data-tier="archive"] { box-shadow: none; }

  /* GitHub-Style Unforgettable Showcase Carousel & 3:7 Split on Me Tab */
  [data-me-unforgettable] {
    margin: 0.25rem 0 2.35rem;
  }
  [data-me-unforgettable].is-sparse-1,
  [data-me-unforgettable].is-sparse-2 {
    margin: 0.15rem 0 1.45rem;
  }
  [data-me-unforgettable].is-sparse-1 .gh-carousel-track > .poster-card,
  [data-me-unforgettable].is-sparse-2 .gh-carousel-track > .poster-card {
    flex: 0 0 156px; width: 156px; max-width: 156px;
  }
  .pn-list-private-icon {
    display: inline-flex; align-items: center; justify-content: center;
    flex-shrink: 0; color: var(--tp-ink-muted); opacity: 0.82; margin-left: 0.25rem;
  }
  .gh-carousel-shell {
    position: relative; display: flex; flex-direction: column; align-items: center;
    padding: 0; width: 100%;
  }
  .gh-carousel-shell.is-centered-static {
    padding: 0;
  }
  [data-me-unforgettable] .gh-carousel-track {
    display: flex; flex-wrap: nowrap; gap: 1.15rem; overflow-x: auto;
    scroll-snap-type: x mandatory; scroll-behavior: smooth; scrollbar-width: none; -ms-overflow-style: none;
    width: 100%; margin: 0 auto; padding: 0.35rem 0 0.65rem;
  }
  [data-me-unforgettable] .gh-carousel-track > .poster-card:first-child {
    margin-left: auto;
  }
  [data-me-unforgettable] .gh-carousel-track > .poster-card:last-child {
    margin-right: auto;
  }
  [data-me-unforgettable] .gh-carousel-track::-webkit-scrollbar {
    display: none;
  }
  [data-me-unforgettable] .gh-carousel-track > .poster-card {
    flex: 0 0 calc((100% - 5 * 1.15rem) / 6); width: calc((100% - 5 * 1.15rem) / 6); max-width: 204px; scroll-snap-align: start;
  }
  [data-me-unforgettable] .gh-carousel-shell.has-carousel-nav .gh-carousel-track > .poster-card {
    max-width: none;
  }
  .gh-carousel-btn {
    position: absolute; top: 40%; transform: translateY(-50%); z-index: 12;
    width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--tp-border-strong);
    background: var(--tp-surface-glass); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); color: var(--tp-ink);
    font-size: 1.3rem; line-height: 1; display: inline-flex; align-items: center;
    justify-content: center; cursor: pointer; box-shadow: 0 8px 22px rgba(0, 0, 0, 0.45); transition: all 0.18s ease;
  }
  html[data-theme="light"] .gh-carousel-btn { box-shadow: 0 8px 20px rgba(15, 23, 42, 0.14); }
  .gh-carousel-btn:hover {
    border-color: var(--tp-accent); color: var(--tp-accent); transform: translateY(-50%) scale(1.08);
  }
  .gh-carousel-prev { left: -16px; }
  .gh-carousel-next { right: -16px; }
  .gh-carousel-dots {
    display: flex; align-items: center; justify-content: center; gap: 0.45rem;
    margin-top: 0.55rem;
  }
  .gh-carousel-dot {
    width: 7px; height: 7px; border-radius: 999px; border: none;
    padding: 0; background: var(--tp-border-strong); cursor: pointer; transition: all 0.2s ease;
  }
  .gh-carousel-dot.is-active {
    width: 22px; background: var(--tp-accent);
  }
  .gh-home-split {
    display: grid; grid-template-columns: 3fr 7fr; gap: 2.35rem; align-items: start;
  }
  .gh-home-split.is-single-col {
    grid-template-columns: minmax(0, 1fr); gap: 1.25rem;
  }
  .gh-home-split.is-single-col .gh-footprints-col,
  .gh-home-split.is-single-col .gh-timeline-rail {
    max-width: 560px;
  }
  .gh-timeline-rail {
    position: relative; margin-left: 0.45rem; padding-left: 1.35rem; border-left: 1.5px solid var(--tp-border-strong);
    display: flex; flex-direction: column; gap: 1.25rem;
  }
  .gh-timeline-item {
    position: relative; padding: 0.05rem 0 0.2rem;
  }
  .gh-timeline-item::before {
    content: ""; position: absolute; left: -1.68rem; top: 0.36rem;
    width: 9px; height: 9px; border-radius: 50%; background: var(--tp-accent);
    border: 2px solid var(--tp-bg); box-shadow: 0 0 0 3px var(--tp-accent-soft);
  }
  .gh-timeline-item:first-child::before {
    background: var(--tp-emerald); box-shadow: 0 0 0 4px var(--tp-emerald-soft);
  }
  .gh-timeline-meta {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.42rem;
    font-size: 0.74rem; color: var(--tp-ink-muted); margin-bottom: 0.22rem;
  }
  .gh-timeline-work {
    display: inline-block; font-size: 0.9rem; font-weight: 700; color: var(--tp-ink);
    margin-bottom: 0.18rem;
  }
  .gh-timeline-work:hover {
    color: var(--tp-accent);
  }
  .gh-timeline-note {
    margin: 0; font-size: 0.83rem; line-height: 1.55; color: var(--tp-ink-secondary);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .gh-thoughts-col {
    display: flex; flex-direction: column; gap: 1rem; min-width: 0;
  }
  .gh-thoughts-col .study-card {
    margin-bottom: 0;
  }
  .essay-excerpt-clamp {
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    text-overflow: ellipsis;
  }

  .np-tab-trigger {
    display: inline-flex; align-items: center; gap: 0.38rem; padding: 0.44rem 0.95rem;
    border-radius: 10px; font-size: 0.85rem; font-weight: 600; color: var(--tp-ink-secondary);
    background: transparent; border: 1px solid transparent; cursor: pointer; transition: all 0.16s ease;
  }
  .np-tab-trigger:hover {
    color: var(--tp-ink); background: var(--tp-bg-inset);
  }
  .np-tab-trigger.is-active {
    background: var(--tp-accent-soft); color: var(--tp-accent); border-color: rgba(59, 130, 246, 0.28); font-weight: 700;
  }

  /* Check-in & Footprint 12-Month Calendar Card */
  .np-calendar-card {
    background: var(--tp-bg-card); border: 1px solid var(--tp-border); border-radius: 18px; padding: 1.5rem 1.75rem;
    box-shadow: var(--tp-shadow); margin-bottom: 1.25rem; min-width: 0; max-width: 100%; width: 100%; box-sizing: border-box;
  }
  .np-calendar-head {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem;
  }
  .np-calendar-head-actions {
    display: inline-flex; align-items: center; gap: 0.45rem;
  }
  .np-calendar-head-actions [data-heatmap-count-badge] {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-xs); padding: 0 0.65rem; border-radius: 999px; line-height: 1; white-space: nowrap;
  }
  .np-calendar-close-btn {
    width: var(--tp-ctrl-xs); height: var(--tp-ctrl-xs); min-width: var(--tp-ctrl-xs); border-radius: 7px;
  }
  .np-checkin-btn {
    display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.48rem 1.05rem;
    border-radius: 10px; font-size: 0.85rem; font-weight: 700; background: var(--tp-emerald-soft);
    color: var(--tp-emerald); border: 1px solid rgba(16, 185, 129, 0.3);
  }
  .np-months-grid {
    display: block; width: 100%; min-width: 0; max-width: 100%; box-sizing: border-box; margin: 0.85rem 0 0.65rem; overflow-x: auto; overflow-y: hidden; -webkit-overflow-scrolling: touch; scrollbar-width: thin; padding-bottom: 0.25rem;
  }
  .np-months-grid svg {
    width: 100%; min-width: 680px; min-height: 112px; height: auto; display: block;
  }
  .np-day-cell {
    width: 11px; height: 11px; border-radius: 2.5px; background: var(--np-cell-empty); fill: var(--np-cell-empty); flex-shrink: 0;
  }
  .np-day-cell.is-l1 { background: #0E4429; fill: #0E4429; }
  .np-day-cell.is-l2 { background: #006D32; fill: #006D32; }
  .np-day-cell.is-l3 { background: #26A641; fill: #26A641; }
  .np-day-cell.is-l4 { background: #39D353; fill: #39D353; }
  html[data-theme="light"] .np-day-cell.is-l1 { background: #9BE9A8; fill: #9BE9A8; }
  html[data-theme="light"] .np-day-cell.is-l2 { background: #40C463; fill: #40C463; }
  html[data-theme="light"] .np-day-cell.is-l3 { background: #30A14E; fill: #30A14E; }
  html[data-theme="light"] .np-day-cell.is-l4 { background: #216E39; fill: #216E39; }
  .np-svg-month {
    font-size: 11px; font-weight: 600; fill: var(--tp-ink-secondary);
  }
  .np-svg-weekday {
    font-size: 10px; fill: var(--tp-ink-muted);
  }

`;
