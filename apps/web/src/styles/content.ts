import { CONTENT_READING_CSS } from './content-reading';
import { CONTENT_COMMENTS_CSS } from './content-comments';
import { CONTENT_NOTES_CSS } from './content-notes';
import { CONTENT_SETTINGS_CSS } from './content-settings';
import { SETTINGS_NAV_CSS } from './settings-nav';
export const PAGE_CSS = `
  html, body { overflow-x: clip; }
  .page-container { max-width: 1380px; margin: 0 auto; padding: 1.5rem 2rem 4rem; }

`;

export const DISCOVER_CSS = `
  /* Forum / Discover Search & 3-Column Masonry Waterfall */
  .np-search-shell {
    background: transparent; border: none; border-radius: 0; padding: 0;
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.75rem; box-shadow: none; margin-bottom: 1.35rem;
  }
  .pill, .tab-btn, .np-tab-trigger { white-space: nowrap; }
  @media (min-width: 1181px) {
    .is-desktop-static .gh-carousel-btn,
    .is-desktop-static .gh-carousel-dots { display: none; }
  }
  @media (max-width: 1180px) {
    [data-me-unforgettable] .gh-carousel-track { gap: 1.1rem; }
    [data-me-unforgettable] .gh-carousel-track > .poster-card {
      flex: 0 0 calc((100% - 4 * 1.1rem) / 5); width: calc((100% - 4 * 1.1rem) / 5);
    }
    .tm-studio-split { grid-template-columns: 1fr; }
    .tm-ready-pool { position: static; order: -1; }
    .pn-details-split { grid-template-columns: 1fr; gap: 1.5rem; }
  }
  @media (max-width: 960px) {
    .np-profile-card { grid-template-columns: 1fr; padding: 1.25rem; gap: 1.15rem; }
    .gh-identity-col { padding-right: 0; border-right: none; border-bottom: 1px solid var(--tp-border); padding-bottom: 1rem; }
    .gh-home-split { grid-template-columns: 1fr; gap: 1.75rem; }
    .grid-2, .blog-writer-grid { grid-template-columns: minmax(0, 1fr) !important; }
  }
  @media (max-width: 860px) {
    [data-me-unforgettable] .gh-carousel-track { gap: 1rem; }
    [data-me-unforgettable] .gh-carousel-track > .poster-card {
      flex: 0 0 calc((100% - 3 * 1rem) / 4); width: calc((100% - 3 * 1rem) / 4);
    }
  }
  @media (max-width: 640px) {
    [data-me-unforgettable] .gh-carousel-track { gap: 0.9rem; }
    [data-me-unforgettable] .gh-carousel-track > .poster-card {
      flex: 0 0 calc((100% - 2 * 0.9rem) / 3); width: calc((100% - 2 * 0.9rem) / 3);
    }
  }
  @media (max-width: 768px) {
    body::before {
      content: "";
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      height: var(--tp-safe-top, env(safe-area-inset-top, 0px));
      background: var(--tp-bg);
      z-index: 950;
      pointer-events: none;
    }
    .page-container, .page-container:has(.np-profile-layout) { padding: calc(0.85rem + var(--tp-safe-top, env(safe-area-inset-top, 0px))) calc(0.75rem + env(safe-area-inset-right, 0px)) calc(6.5rem + env(safe-area-inset-bottom, 0px)) calc(0.75rem + env(safe-area-inset-left, 0px)); }
    body:has(.pn-edit-shell) .page-container { padding-bottom: calc(6.5rem + env(safe-area-inset-bottom, 0px)); }
    .np-profile-card {
      grid-template-columns: 1fr; padding: 0.95rem 1rem; gap: 0.75rem; margin-bottom: 1rem;
      background: var(--tp-bg-card); box-shadow: var(--tp-shadow);
    }
    html[data-theme="light"] .np-profile-card {
      background: var(--tp-surface-glass); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);
    }
    .gh-identity-col {
      padding-right: 0; border-right: none; border-bottom: 1px solid var(--tp-border); padding-bottom: 0.75rem;
      gap: 0.65rem;
    }
    .gh-about-card { background: transparent; border: none; padding: 0; gap: 0.55rem; }
    .gh-about-prose { font-size: 0.85rem; line-height: 1.62; }
    .gh-signature-box { padding: 0.42rem 0.7rem; font-size: 0.8rem; }
    .gh-home-split { grid-template-columns: 1fr; gap: 1.35rem; }
    [data-me-unforgettable] { margin: 0.15rem 0 1.35rem; }
    .gh-carousel-shell { padding: 0; }
    [data-me-unforgettable] .gh-carousel-track { gap: 0.55rem !important; padding: 0.25rem 0.1rem 0.45rem; }
    [data-me-unforgettable] .gh-carousel-track > .poster-card {
      flex: 0 0 calc((100% - 2 * 0.55rem) / 3) !important; width: calc((100% - 2 * 0.55rem) / 3) !important; max-width: 118px !important;
    }
    /* Keep the screen-reader span inside the clipped title, not the scrollable track. */
    [data-me-unforgettable] .poster-title { position: relative; font-size: 0.76rem; }
    [data-me-unforgettable] .poster-sub { font-size: 0.68rem; }
    .poster-badge-tr, .poster-tier-corner {
      top: 0.35rem; right: 0.35rem; min-width: 1.55rem; height: 1.18rem; padding: 0 0.38rem; font-size: 0.62rem;
      border-radius: 5px;
    }
    .gh-carousel-btn, .gh-carousel-dots { display: none !important; }
    .np-profile-identity { flex: 1 1 0; gap: 0.65rem; min-width: 0; }
    .np-profile-name { gap: 0.1rem 0.35rem; flex-wrap: wrap; }
    .np-profile-name h1 { font-size: 1.08rem; }
    .np-desktop-name { display: none; }
    .np-mobile-name { display: inline; }
    .np-profile-follow-btn { height: 30px; padding: 0 0.72rem; font-size: 0.76rem; }
    .np-stat-trigger { font-size: 0.78rem; }
    .np-resonance-strip { padding: 0.5rem 0.75rem; font-size: 0.78rem; }
    .header-space-tabs {
      position: relative !important; bottom: auto !important; left: auto !important; transform: none !important;
      height: 44px; padding: 0 0.22rem !important; gap: 0.12rem !important; border-radius: 999px !important; box-sizing: border-box;
      min-width: 0; max-width: min(calc(100% - 96px), calc(100vw - 118px)); overflow: hidden;
      background: var(--tp-surface-glass) !important;
      backdrop-filter: blur(18px) !important;
      -webkit-backdrop-filter: blur(18px) !important;
      border: 1px solid var(--tp-border-strong) !important;
      box-shadow: var(--tp-liquid-rim), 0 14px 34px rgba(0, 0, 0, 0.52) !important;
    }
    html[data-theme="light"] .header-space-tabs {
      backdrop-filter: blur(30px) saturate(220%) brightness(1.08) !important;
      -webkit-backdrop-filter: blur(30px) saturate(220%) brightness(1.08) !important;
      border-color: var(--tp-border-strong) !important;
      box-shadow: var(--tp-liquid-rim), 0 10px 28px rgba(15, 23, 42, 0.14) !important;
    }
    .header-space-tabs .np-tab-trigger {
      display: inline-flex !important; align-items: center; justify-content: center; height: 36px; line-height: 1; text-align: center;
      padding: 0 0.68rem !important; font-size: 0.8rem !important; border-radius: 999px !important;
      min-width: 0; flex: 0 0 auto; max-width: 96px !important; box-sizing: border-box;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .header-space-tabs .np-tab-trigger:first-of-type {
      flex: 0 1 auto; max-width: 128px !important;
    }
    .header-space-tabs:has(.np-tab-trigger:nth-of-type(4)) .np-tab-trigger {
      padding: 0 0.5rem !important; font-size: 0.75rem !important; flex: 0 1 auto; max-width: 88px !important;
    }
    .header-space-tabs:has(.np-tab-trigger:nth-of-type(4)) .np-tab-trigger:first-of-type {
      max-width: 84px !important;
    }
    .np-avatar-ring { width: 48px; height: 48px; }
    .np-search-input-wrap { width: 100%; flex: 1 1 100%; }
    .pn-workbench { display: flex; flex-direction: column; gap: 0.65rem; align-items: stretch; }
    .pn-stage { display: contents; background: transparent; border: none; border-radius: 0; overflow: visible; box-shadow: none; }
    .pn-sidebar {
      order: 0; position: relative; top: auto; max-height: 235px;
      background: var(--tp-bg-card); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    }
    .pn-sidebar-scroll { max-height: 132px; }
    .pn-hero-banner {
      order: 1; height: 158px; padding: 0.85rem 0.95rem; border-radius: 16px;
      overflow: hidden; border: 1px solid var(--tp-border);
    }
    .pn-details-split {
      order: 2; padding: 0.95rem 1rem; gap: 1rem; background: var(--tp-bg-card);
      backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); border-radius: 16px; border: 1px solid var(--tp-border);
      box-shadow: var(--tp-shadow);
    }
    html[data-theme="light"] .pn-sidebar, html[data-theme="light"] .pn-details-split { background: var(--tp-surface-glass); }
    .pn-hero-left { max-width: calc(100% - 84px); }
    #pn-stage-title { font-size: 1.15rem !important; margin-bottom: 0.35rem !important; }
    .pn-hero-boxart { width: 72px; height: 108px; margin-bottom: 0; }
    .pn-hero-banner .emby-pill-btn { height: 32px; min-height: 32px; padding: 0 0.65rem; line-height: 1; font-size: 0.72rem; box-sizing: border-box; }
    .pn-hero-banner .pill-bar { gap: 0.35rem; }
    .emby-hero-stage { grid-template-columns: 1fr !important; gap: 0.95rem !important; }
    .emby-action-bar { width: 100%; gap: 0.45rem; }
    .pn-source-pill, .emby-pill-btn.pn-source-pill { border-radius: 50% !important; width: 32px; height: 32px; padding: 0; display: inline-flex; align-items: center; justify-content: center; }
  }
  .poster-card { max-width: 204px; width: 100%; }
  .np-search-input-wrap {
    flex: 1; display: flex; align-items: center; gap: 0.55rem;
    background: var(--tp-bg-elevated); border: 1px solid var(--tp-border); border-radius: 12px; padding: 0.58rem 1rem;
    box-shadow: var(--tp-shadow); color: var(--tp-ink-muted); font-size: 0.88rem;
  }
  .np-search-input-wrap:focus-within { border-color: var(--tp-accent); box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.12); }
  .np-search-input { flex: 1; min-width: 0; border: none; background: transparent; color: var(--tp-ink); font-family: var(--tp-font-sans); font-size: 0.88rem; outline: none; }
  .np-search-input::placeholder { color: var(--tp-ink-muted); }
  .np-folder-tabs { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; border-bottom: 1px solid var(--tp-border); margin-bottom: 1.25rem; padding-bottom: 0.65rem; }
  .np-discover-feed-header { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; border-bottom: 1px solid var(--tp-border); margin-bottom: 1.25rem; padding-bottom: 0.6rem; }
  .np-discover-feed-header .np-folder-tabs { border-bottom: none; margin-bottom: 0; padding-bottom: 0; }
  .np-feed-filter-group { box-sizing: border-box; display: inline-flex; flex-wrap: nowrap; align-items: center; height: var(--tp-ctrl-sm, 32px); background: var(--tp-bg-inset); border: 1px solid var(--tp-border); padding: 2px; border-radius: 10px; gap: 2px; }
  .np-feed-filter-group .pill { border-color: transparent; background: transparent; height: 100%; padding: 0 0.72rem; font-size: 0.78rem; border-radius: 7px; }
  .np-feed-filter-group .pill.is-active { background: var(--tp-bg-elevated); border-color: var(--tp-border-strong); color: var(--tp-ink); box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3); }
  html[data-theme="light"] .np-feed-filter-group .pill.is-active { border-color: var(--tp-border); box-shadow: 0 2px 6px rgba(15, 23, 42, 0.12); }
  .np-masonry { column-count: 3; column-gap: 1.25rem; }
  @media (max-width: 1080px) { .np-masonry { column-count: 2; } }
  @media (max-width: 680px) { .np-masonry { column-count: 1; } }
  .np-masonry > .study-card { break-inside: avoid; margin-bottom: 1.25rem; }

  .section-panel { background: transparent; border: none; box-shadow: none; padding: 0; margin-bottom: 1.75rem; }

  .tp-discover-empty {
    max-width: 680px; margin: 2.5rem auto 1.5rem; padding: 2.6rem 2rem; text-align: center;
    background: var(--tp-surface-glass); backdrop-filter: blur(22px); -webkit-backdrop-filter: blur(22px);
  }
  .tp-discover-empty-inner { display: flex; flex-direction: column; align-items: center; gap: 0.9rem; }
  .tp-discover-empty-title { font-size: 1.45rem; line-height: 1.35; margin: 0; }
  .tp-discover-empty-desc { max-width: 500px; margin: 0; font-size: 0.92rem; line-height: 1.7; color: var(--tp-ink-secondary); }
  .tp-discover-empty-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.65rem; margin-top: 0.5rem; }
  [data-me-unforgettable]:empty { display: none; }
  .tp-copy-md-btn { position: relative; }
  .tp-copy-md-btn.is-copied {
    color: var(--tp-emerald) !important; border-color: rgba(16, 185, 129, 0.45) !important;
    background: var(--tp-emerald-soft) !important;
  }
  .tp-copy-md-btn.is-copied[data-copied-label]::after {
    content: attr(data-copied-label); position: absolute; right: 0; top: calc(100% + 6px); z-index: 120;
    white-space: nowrap; pointer-events: none; padding: 0.22rem 0.55rem; border-radius: 7px;
    font-size: 0.72rem; font-weight: 600; color: var(--tp-ink); background: var(--tp-bg-solid);
    border: 1px solid rgba(16, 185, 129, 0.45); box-shadow: 0 8px 20px rgba(0, 0, 0, 0.35);
  }
  html[data-theme="light"] .tp-copy-md-btn.is-copied[data-copied-label]::after { box-shadow: 0 8px 20px rgba(15, 23, 42, 0.14); }
  .tp-poster-topbar-actions .tp-copy-md-btn.is-copied[data-copied-label]::after {
    left: 0; right: auto;
  }

  .study-hero, .study-card, .backdrop-hero {
    background: var(--tp-bg-card); border: 1px solid var(--tp-border); border-radius: 18px; padding: 1.25rem 1.4rem;
    box-shadow: var(--tp-shadow); margin-bottom: 1rem; color: var(--tp-ink); transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
  }
  .study-card:hover { border-color: var(--tp-border-strong); }

  .serif-heading { font-family: var(--tp-font-sans); font-weight: 700; letter-spacing: -0.02em; color: var(--tp-ink); margin: 0; }

  .section-title-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; margin-bottom: 0.95rem; }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .rating-score[data-tier="5"] { background: var(--tp-tier-5-badge-bg) !important; color: var(--tp-tier-5-badge-ink) !important; border: 1px solid var(--tp-tier-5-badge-border) !important; }
  .rating-score[data-tier="4"] { background: var(--tp-tier-4-badge-bg) !important; color: var(--tp-tier-4-badge-ink) !important; border: 1px solid var(--tp-tier-4-badge-border) !important; }
  .rating-score[data-tier="3"] { background: var(--tp-tier-3-badge-bg) !important; color: var(--tp-tier-3-badge-ink) !important; border: 1px solid var(--tp-tier-3-badge-border) !important; }
  .rating-score[data-tier="2"] { background: var(--tp-tier-2-badge-bg) !important; color: var(--tp-tier-2-badge-ink) !important; border: 1px solid var(--tp-tier-2-badge-border) !important; }
  .rating-score[data-tier="1"] { background: var(--tp-tier-1-badge-bg) !important; color: var(--tp-tier-1-badge-ink) !important; border: 1px solid var(--tp-tier-1-badge-border) !important; }

`;

export const POSTER_CSS = `
  /* 2:3 Poster Grid */
  .poster-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 1.1rem; }
  @media (max-width: 768px) {
    .poster-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.6rem; }
    .study-card { padding: 0.95rem 1.05rem; border-radius: 16px; backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); }
  }
  .poster-card {
    position: relative; display: flex; flex-direction: column; background: transparent;
    border: none; animation: fadeUp 0.42s cubic-bezier(0.22, 1, 0.36, 1) backwards; animation-delay: calc(var(--stagger-index, 0) * 40ms); transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .poster-card:hover { transform: translateY(-6px) scale(1.02); }
  .poster-art-wrap { position: relative; width: 100%; aspect-ratio: 2 / 3; border-radius: 12px; overflow: hidden; background: var(--tp-bg-inset); border: 1px solid var(--tp-poster-hairline); box-shadow: 0 10px 24px -6px rgba(0, 0, 0, 0.52); }
  html[data-theme="light"] .poster-art-wrap { box-shadow: 0 8px 20px -6px rgba(15, 23, 42, 0.18); }
  .poster-art-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.32s ease; }
  .poster-card:hover .poster-art-wrap img { transform: scale(1.04); }
  .poster-badge-tr, .poster-tier-corner {
    position: absolute; top: 0.5rem; right: 0.5rem; z-index: 3;
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 1.9rem; height: 1.4rem; padding: 0 0.5rem; border-radius: 7px; font-size: 0.7rem; font-weight: 800; line-height: 1; white-space: nowrap;
    letter-spacing: 0.02em; background: linear-gradient(var(--tp-tier-5-badge-bg), var(--tp-tier-5-badge-bg)), rgba(9, 9, 11, 0.86); color: var(--tp-tier-5-badge-ink); border: 1px solid var(--tp-tier-5-badge-border);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5); backdrop-filter: blur(8px);
  }
  .poster-badge-tr[data-tier="4"], .poster-tier-corner[data-tier="4"] { background: linear-gradient(var(--tp-tier-4-badge-bg), var(--tp-tier-4-badge-bg)), rgba(9, 9, 11, 0.86); color: var(--tp-tier-4-badge-ink); border-color: var(--tp-tier-4-badge-border); }
  .poster-badge-tr[data-tier="3"], .poster-tier-corner[data-tier="3"] { background: linear-gradient(var(--tp-tier-3-badge-bg), var(--tp-tier-3-badge-bg)), rgba(9, 9, 11, 0.86); color: var(--tp-tier-3-badge-ink); border-color: var(--tp-tier-3-badge-border); }
  .poster-badge-tr[data-tier="2"], .poster-tier-corner[data-tier="2"] { background: linear-gradient(var(--tp-tier-2-badge-bg), var(--tp-tier-2-badge-bg)), rgba(9, 9, 11, 0.86); color: var(--tp-tier-2-badge-ink); border-color: var(--tp-tier-2-badge-border); }
  .poster-badge-tr[data-tier="1"], .poster-tier-corner[data-tier="1"] { background: linear-gradient(var(--tp-tier-1-badge-bg), var(--tp-tier-1-badge-bg)), rgba(9, 9, 11, 0.86); color: var(--tp-tier-1-badge-ink); border-color: var(--tp-tier-1-badge-border); }
  html[data-theme="light"] .poster-badge-tr, html[data-theme="light"] .poster-tier-corner { background: var(--tp-tier-5-bg); color: #FFFFFF; border-color: rgba(255, 255, 255, 0.22); box-shadow: 0 4px 12px rgba(0, 0, 0, 0.42); }
  html[data-theme="light"] .poster-badge-tr[data-tier="4"], html[data-theme="light"] .poster-tier-corner[data-tier="4"] { background: var(--tp-tier-4-bg); }
  html[data-theme="light"] .poster-badge-tr[data-tier="3"], html[data-theme="light"] .poster-tier-corner[data-tier="3"] { background: var(--tp-tier-3-bg); }
  html[data-theme="light"] .poster-badge-tr[data-tier="2"], html[data-theme="light"] .poster-tier-corner[data-tier="2"] { background: var(--tp-tier-2-bg); }
  html[data-theme="light"] .poster-badge-tr[data-tier="1"], html[data-theme="light"] .poster-tier-corner[data-tier="1"] { background: var(--tp-tier-1-bg); }
  .poster-badge-tr[data-tier="ready"], .poster-tier-corner[data-tier="ready"] { background: rgba(20, 20, 25, 0.88); border-color: var(--tp-border-strong); color: #D4D4D8; }
  html[data-theme="light"] .poster-badge-tr[data-tier="ready"], html[data-theme="light"] .poster-tier-corner[data-tier="ready"] { background: rgba(255, 255, 255, 0.9); border-color: rgba(15, 23, 42, 0.16); color: #334155; box-shadow: 0 3px 10px rgba(15, 23, 42, 0.16); }
  .poster-hover-quote {
    position: absolute; inset: auto 0 0 0; padding: 1.55rem 0.65rem 0.58rem;
    background: linear-gradient(to top, rgba(9, 9, 11, 0.96) 0%, rgba(9, 9, 11, 0.90) 62%, rgba(9, 9, 11, 0.78) 78%, rgba(9, 9, 11, 0.36) 91%, transparent 100%);
    color: #FFFFFF; font-size: 0.74rem; line-height: 1.45; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.68); opacity: 0;
    transform: translateY(6px); transition: opacity 0.22s ease, transform 0.22s ease; pointer-events: none; z-index: 2;
  }
  .poster-hover-quote:empty { display: none; }
  .poster-hover-quote-text {
    display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;
    overflow: hidden; white-space: pre-line; word-break: break-word;
  }
  .poster-card:hover .poster-hover-quote { opacity: 1; transform: translateY(0); }
  .poster-meta { padding: 0.5rem 0.15rem 0; }
  .poster-title { font-size: 0.88rem; font-weight: 700; color: var(--tp-ink); line-height: 1.3; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .poster-sub { font-size: 0.75rem; color: var(--tp-ink-secondary); margin-top: 0.12rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

`;

export const CONTROLS_CSS = `
  .pill-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; margin: 0; }
  .pill, .tab-btn {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem;
    height: var(--tp-ctrl-sm); padding: 0 0.85rem; font-family: inherit; line-height: 1; white-space: nowrap;
    border-radius: 9px; font-size: 0.8rem; font-weight: 600; border: 1px solid var(--tp-border);
    background: var(--tp-bg-elevated); color: var(--tp-ink-secondary); cursor: pointer; text-decoration: none;
    transition: all 0.15s ease;
  }
  .pill:hover, .tab-btn:hover { border-color: var(--tp-border-strong); color: var(--tp-ink); background: var(--tp-bg-hover); }
  .pill.is-active, .tab-btn.is-active { background: var(--tp-accent-soft); border-color: var(--tp-accent-border); color: var(--tp-accent); font-weight: 700; }

  .badge-mono {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.25rem;
    height: var(--tp-badge-h, 22px); padding: 0 0.52rem; line-height: 1; white-space: nowrap;
    border-radius: 6px; font-size: 0.73rem; font-weight: 600; background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary); border: 1px solid var(--tp-border);
  }
  .badge-accent { background: var(--tp-accent-soft); color: var(--tp-accent); border-color: var(--tp-accent-border); }
  .badge-amber { background: var(--tp-tier-5-badge-bg); color: var(--tp-tier-5-badge-ink); border-color: var(--tp-tier-5-badge-border); }
  .badge-topic { background: rgba(79, 70, 229, 0.1); color: #4F46E5; border-color: rgba(79, 70, 229, 0.22); }
  html[data-theme="dark"] .badge-topic { background: rgba(99, 102, 241, 0.2); color: #C7D2FE; border-color: rgba(129, 140, 248, 0.35); }
  .badge-essay { background: rgba(109, 40, 217, 0.1); color: #6D28D9; border-color: rgba(109, 40, 217, 0.22); }
  html[data-theme="dark"] .badge-essay { background: rgba(109, 40, 217, 0.2); color: #C4B5FD; border-color: rgba(139, 92, 246, 0.35); }
  .badge-emerald { background: var(--tp-emerald-soft); color: var(--tp-emerald); border-color: rgba(16, 185, 129, 0.28); }

`;



export const CONTENT_CSS = [CONTENT_READING_CSS, CONTENT_COMMENTS_CSS, CONTENT_NOTES_CSS, CONTENT_SETTINGS_CSS, SETTINGS_NAV_CSS].join('\n');
