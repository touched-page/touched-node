import { TIERMAKER_TOOLBAR_CSS } from './tiermaker-toolbar.js';
export { SHARE_CSS } from './tiermaker-share.js';

export const TIERMAKER_CSS = `
  /* TierMaker × Media Library Left-Right Studio & Puzzle Pool */
  .tm-workbench { padding: 0; margin: 0 0 1.25rem; background: transparent; border: none; box-shadow: none; }
  .tm-workbench > .section-title-row { margin-bottom: 1rem; padding: 0 0 0.75rem; border-bottom: 1px solid var(--tp-border); }
  .tm-scope-select { height: 32px; padding: 0 0.65rem; font-size: 0.8rem; font-weight: 700; color: var(--tp-ink); background: var(--tp-bg-elevated); border: 1px solid var(--tp-border-strong); cursor: pointer; outline: none; }
  .tm-scope-select:focus { border-color: var(--tp-accent); }
  @keyframes kcdMainPanFromRight { from { opacity: 0.15; transform: translate3d(56px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
  @keyframes kcdPoolSlideInRight { from { opacity: 0; transform: translate3d(84px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
  @media (min-width: 769px) {
    .tm-workbench.is-kcd-entering .tm-board { animation: kcdMainPanFromRight 0.44s cubic-bezier(0.22, 1, 0.36, 1) backwards; }
    .tm-workbench.is-kcd-entering .tm-ready-pool { animation: kcdPoolSlideInRight 0.48s cubic-bezier(0.22, 1, 0.36, 1) backwards; }
  }
  .tm-studio-split { display: grid; grid-template-columns: minmax(0, 1fr) 310px; gap: 1rem; align-items: start; }
  .tm-studio-split.is-visitor-readonly { grid-template-columns: 1fr !important; }
  @media (max-width: 960px) { .tm-studio-split { grid-template-columns: 1fr; } }
  .tm-board {
    --tm-poster-h: 104px; --tm-gap: 8px;
    display: flex; flex-direction: column; gap: 0; min-width: 0;
    background: var(--tp-bg-card); border: 1px solid var(--tp-border); border-radius: 18px;
    box-shadow: var(--tp-shadow); padding: 0; overflow: hidden;
  }
  html[data-theme="light"] .tm-board { background: var(--tp-bg-elevated); border-color: var(--tp-border-strong); }
  .tm-zoom-pill {
    display: inline-flex; align-items: center; height: var(--tp-ctrl-sm); box-sizing: border-box; border-radius: 9px;
    border: 1px solid var(--tp-border); background: var(--tp-bg-elevated); overflow: hidden;
  }
  .tm-zoom-btn {
    border: none; background: transparent; color: var(--tp-ink-secondary);
    height: 100%; padding: 0 0.62rem; display: inline-flex; align-items: center; justify-content: center;
    font-size: 0.88rem; font-weight: 700; line-height: 1;
    cursor: pointer; transition: background 0.15s ease, color 0.15s ease;
  }
  .tm-zoom-btn:hover { background: var(--tp-bg-inset); color: var(--tp-ink); }
  .tm-zoom-val {
    padding: 0 0.38rem; font-family: var(--tp-font-mono); font-size: 0.75rem; font-weight: 700;
    color: var(--tp-ink); user-select: none; min-width: 2.6rem; text-align: center;
  }
  /* Desktop (> 768px) Horizontal 2-Column Gallery Pill Lane + Same-Row Posters */
  .tm-row {
    display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 0; padding: 0;
    border: none; border-top: 1px solid var(--tp-border); border-radius: 0;
    background: transparent; overflow: visible;
    transition: background 0.16s ease, box-shadow 0.16s ease, min-height 0.18s ease;
  }
  .tm-row:first-child, .tm-row.is-tm-first-visible { border-top: none; }
  .tm-label {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 0.34rem; padding: 10px 8px; min-width: 0;
    background: rgba(255, 255, 255, 0.018); border-right: 1px solid var(--tp-border);
    text-align: center; user-select: none; cursor: default;
    transition: padding 0.18s ease, background 0.16s ease;
  }
  html[data-theme="light"] .tm-label {
    background: rgba(15, 23, 42, 0.02); border-right-color: var(--tp-border);
  }
  .tm-label-meta {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 0.28rem; flex-shrink: 0; max-width: 100%;
  }
  .tm-tier-name {
    display: inline-flex; align-items: center; justify-content: center;
    max-width: 100%; min-width: 2.35rem; min-height: 26px; padding: 3px 0.62rem; border-radius: 7px;
    font-size: 0.8rem; font-weight: 750; letter-spacing: 0.02em; line-height: 1.15;
    white-space: nowrap; text-align: center; border: 1px solid transparent; overflow-wrap: anywhere;
  }
  .tm-tier-name[data-tier-len="letter"] { font-size: 0.84rem; font-weight: 800; letter-spacing: 0.01em; min-width: 2.3rem; }
  .tm-tier-name[data-tier-len="1"] { font-size: 0.82rem; font-weight: 750; min-width: 2.35rem; }
  .tm-tier-name[data-tier-len="2"] { font-size: 0.78rem; font-weight: 750; padding: 3px 0.56rem; }
  .tm-tier-name[data-tier-len="3"] { font-size: 0.76rem; font-weight: 750; padding: 3px 0.5rem; }
  .tm-tier-name[data-tier-len="long"] {
    font-size: 0.72rem; font-weight: 700; padding: 3px 0.44rem;
    white-space: normal; word-break: break-word;
  }
  .tm-label-sub {
    order: 1; font-family: var(--tp-font-mono); font-size: 0.72rem; font-weight: 600;
    font-variant-numeric: tabular-nums; color: var(--tp-ink-muted); margin-top: 0; line-height: 1; white-space: nowrap;
  }
  .tm-label-5 .tm-tier-name { background: var(--tp-tier-5-badge-bg); color: var(--tp-tier-5-badge-ink); border-color: var(--tp-tier-5-badge-border); }
  .tm-label-4 .tm-tier-name { background: var(--tp-tier-4-badge-bg); color: var(--tp-tier-4-badge-ink); border-color: var(--tp-tier-4-badge-border); }
  .tm-label-3 .tm-tier-name { background: var(--tp-tier-3-badge-bg); color: var(--tp-tier-3-badge-ink); border-color: var(--tp-tier-3-badge-border); }
  .tm-label-2 .tm-tier-name { background: var(--tp-tier-2-badge-bg); color: var(--tp-tier-2-badge-ink); border-color: var(--tp-tier-2-badge-border); }
  .tm-label-1 .tm-tier-name { background: var(--tp-tier-1-badge-bg); color: var(--tp-tier-1-badge-ink); border-color: var(--tp-tier-1-badge-border); }
  html[data-theme="light"] .tm-label-5 .tm-tier-name { box-shadow: 0 2px 8px rgba(225, 29, 72, 0.22); }
  html[data-theme="light"] .tm-label-4 .tm-tier-name { box-shadow: 0 2px 8px rgba(217, 119, 6, 0.22); }
  html[data-theme="light"] .tm-label-3 .tm-tier-name { box-shadow: 0 2px 8px rgba(5, 150, 105, 0.22); }
  html[data-theme="light"] .tm-label-2 .tm-tier-name { box-shadow: 0 2px 8px rgba(71, 85, 105, 0.18); }
  html[data-theme="light"] .tm-label-1 .tm-tier-name { box-shadow: 0 2px 8px rgba(159, 18, 57, 0.2); }
  [data-np-tab-panel="me"] h2.serif-heading { margin: 1.25rem 0 0.75rem; font-size: 1.2rem; }
  .tm-track {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 112px)); gap: 0.65rem; padding: 10px 14px;
    align-items: start; min-height: 112px;
  }
  .tm-board .poster-card, .tm-ready-pool .poster-card, details.tm-archive-drawer .poster-card { animation: none !important; opacity: 1 !important; transform: none; max-width: 118px; width: 100%; }
  .emby-poster-wall {
    display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 1rem;
  }
  @media (max-width: 1180px) {
    .emby-poster-wall {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }
  }
  @media (max-width: 768px) {
    .emby-poster-wall {
      display: flex !important; flex-wrap: nowrap; overflow-x: auto; scroll-snap-type: x mandatory;
      gap: 0.65rem; padding-bottom: 0.35rem; scrollbar-width: none;
    }
    .emby-poster-wall::-webkit-scrollbar {
      display: none;
    }
    .emby-poster-wall > .poster-card {
      flex: 0 0 calc((100% - 2 * 0.65rem) / 3) !important; width: calc((100% - 2 * 0.65rem) / 3) !important; max-width: 122px !important; scroll-snap-align: start;
    }
    .emby-poster-wall .poster-title { font-size: 0.76rem; }
    .emby-poster-wall .poster-sub { font-size: 0.68rem; }
  }
  .tm-row.is-dragover, .tm-ready-pool.is-dragover, details.tm-archive-drawer.is-dragover,
  .tm-row.is-drag-over, .tm-ready-pool.is-drag-over, details.tm-archive-drawer.is-drag-over {
    outline: none; border-radius: 0;
    box-shadow: inset 0 0 0 1.5px rgba(96, 165, 250, 0.55);
    background: rgba(59, 130, 246, 0.08);
  }
  .tm-ready-pool.is-dragover, .tm-ready-pool.is-drag-over { border-radius: 14px; }
  html[data-theme="light"] .tm-row.is-dragover, html[data-theme="light"] .tm-ready-pool.is-dragover,
  html[data-theme="light"] .tm-row.is-drag-over, html[data-theme="light"] .tm-ready-pool.is-drag-over {
    background: rgba(59, 130, 246, 0.07);
    box-shadow: inset 0 0 0 1.5px rgba(37, 99, 235, 0.42);
  }
  .poster-card.is-dragging,
  .tm-board .poster-card.is-dragging,
  .tm-ready-pool .tm-track > .poster-card.is-dragging {
    transform: scale(1.05) !important;
    box-shadow: 0 14px 28px rgba(0, 0, 0, 0.55) !important;
    z-index: 20 !important;
  }
  .tm-ready-pool {
    position: sticky; top: 126px; z-index: 15;
    background: #111115; border: 1px solid var(--tp-border);
    box-shadow: inset 0 2px 12px rgba(0, 0, 0, 0.5); border-radius: 14px;
    padding: 0.95rem 1rem 1.25rem; transition: all 0.16s ease;
  }
  html[data-theme="light"] .tm-ready-pool {
    background: var(--tp-bg-inset); border-color: var(--tp-border-strong);
    box-shadow: inset 0 2px 8px rgba(15, 23, 42, 0.06);
  }
  .tm-ready-header {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.5rem; margin-bottom: 0.75rem; padding-bottom: 0.55rem; border-bottom: 1px solid var(--tp-border);
    cursor: default;
  }
  .tm-ready-pool .tm-track.poster-grid {
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.55rem; padding: 0.65rem 0.55rem 1.65rem;
    min-height: 160px; max-height: min(70vh, calc(100vh - 208px)); overflow-y: auto; scrollbar-width: none; -ms-overflow-style: none;
  }
  .tm-ready-pool .tm-track.poster-grid::-webkit-scrollbar { display: none; }
  .tm-ready-pool .tm-track.poster-grid:empty {
    min-height: 84px; padding: 1.1rem 0.65rem; display: flex; align-items: center; justify-content: center;
  }
  .tm-ready-pool .tm-track.poster-grid:empty::before {
    content: attr(data-empty-hint); font-size: 0.78rem; color: var(--tp-ink-muted); text-align: center; line-height: 1.5;
  }
  .badge-mono:empty { display: none; }
  .tm-row-expand-btn {
    order: 2; margin: 0; height: 20px; padding: 0 0.48rem; border-radius: 999px;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary); font-size: 0.68rem; font-weight: 600; line-height: 1; white-space: nowrap;
    cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  }
  .tm-row-expand-btn:hover { background: var(--tp-accent-soft); border-color: var(--tp-accent); color: var(--tp-accent); }
  .tm-row-expand-btn[hidden] { display: none !important; }
  .tm-board .tm-row .tm-track.poster-grid {
    display: flex !important; gap: var(--tm-gap, 8px) !important; padding: 10px 14px !important;
    align-items: center; min-height: calc(var(--tm-poster-h, 104px) + 20px) !important; border-radius: 0;
    transition: min-height 0.18s ease, padding 0.18s ease;
  }
  /* Collapsed empty dropzones (~50px) on Owner Draggable TierMaker so all 5 tiers fit 1440×900 at 100% scale */
  .tm-board .tm-row.is-empty {
    min-height: 50px;
  }
  .tm-board .tm-row.is-empty .tm-label {
    padding: 6px 8px; gap: 0.22rem;
  }
  .tm-board .tm-row.is-empty .tm-tier-name {
    min-height: 22px; padding: 2px 0.55rem; font-size: 0.74rem;
  }
  .tm-board .tm-row.is-empty .tm-label-sub {
    font-size: 0.6875rem; opacity: 0.78;
  }
  .tm-board .tm-row.is-empty .tm-track.poster-grid {
    min-height: 50px !important; padding: 6px 14px !important;
  }
  .tm-board .tm-row:not(.is-expanded) .tm-track.poster-grid { flex-wrap: nowrap !important; overflow: hidden !important; }
  .tm-board .tm-row:not(.is-expanded) .tm-track.poster-grid::-webkit-scrollbar { display: none; }
  .tm-board .tm-row .tm-track.poster-grid > .poster-card {
    flex: 0 0 calc(var(--tm-poster-h, 104px) * 2 / 3) !important;
    width: calc(var(--tm-poster-h, 104px) * 2 / 3) !important;
    height: var(--tm-poster-h, 104px) !important;
    max-width: none !important; position: relative; overflow: hidden; border-radius: 7px;
  }
  .tm-board .tm-row:not(.is-expanded) .tm-track.poster-grid > .poster-card.is-tm-overflow-hidden { display: none !important; }
  .tm-board .tm-row.is-expanded .tm-track.poster-grid,
  .tm-board.is-all-expanded .tm-row .tm-track.poster-grid { flex-wrap: wrap !important; overflow: visible !important; }
  .tm-board .tm-row.is-expanded .tm-track.poster-grid > .poster-card:not([style*="display: none"]):not([style*="display:none"]),
  .tm-board.is-all-expanded .tm-row .tm-track.poster-grid > .poster-card:not([style*="display: none"]):not([style*="display:none"]) { display: flex !important; }
  .tm-board .poster-art-wrap {
    width: 100% !important; height: 100% !important; aspect-ratio: 2 / 3 !important; overflow: hidden;
    border-radius: 7px !important; box-shadow: none !important; border: 1px solid var(--tp-poster-hairline) !important;
  }
  .tm-board .poster-meta, .tm-ready-pool .poster-meta {
    display: block !important; position: absolute; inset: auto 0 0 0; padding: 0.75rem 0.25rem 0.2rem !important;
    background: linear-gradient(to top, rgba(9, 9, 11, 0.92) 0%, rgba(9, 9, 11, 0.58) 65%, transparent 100%);
    pointer-events: none; z-index: 2; border-radius: 0 0 7px 7px;
  }
  .tm-board .poster-title, .tm-ready-pool .poster-title, .tm-board .poster-title a, .tm-ready-pool .poster-title a {
    font-size: 0.6875rem !important; font-weight: 600 !important; color: #F4F4F5 !important;
    text-align: center; line-height: 1.2 !important; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
  }
  .tm-board .poster-sub, .tm-ready-pool .poster-sub { display: none !important; }
  /* Visitor Read-Only Gallery Pill Tier Wall (Desktop: 96px left pill lane + 88×132px compact 2:3 cards) */
  .tm-studio-split.is-visitor-readonly .tm-board { padding: 0; overflow: hidden; }
  .tm-studio-split.is-visitor-readonly .tm-row { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 0; padding: 0; }
  .tm-studio-split.is-visitor-readonly .tm-label { cursor: default; }
  .tm-studio-split.is-visitor-readonly .tm-board .tm-row .tm-track.poster-grid {
    display: grid !important; grid-template-columns: repeat(auto-fill, calc(var(--tm-poster-h, 104px) * 88 / 104)) !important;
    gap: 0.72rem 0.68rem !important; padding: 12px 16px !important; min-height: 0 !important; align-items: start !important; overflow: visible !important;
  }
  .tm-studio-split.is-visitor-readonly .tm-board .tm-row .tm-track.poster-grid > .poster-card {
    flex: none !important; width: 100% !important; height: auto !important; overflow: visible !important; border-radius: 0 !important;
    display: flex; flex-direction: column; gap: 0.36rem;
  }
  .tm-studio-split.is-visitor-readonly .tm-board .poster-art-wrap { height: auto !important; border-radius: 8px !important; overflow: hidden; }
  .tm-studio-split.is-visitor-readonly .tm-board .poster-meta {
    position: static !important; background: none !important; padding: 0 !important; pointer-events: auto !important; border-radius: 0;
  }
  .tm-studio-split.is-visitor-readonly .tm-board .poster-title,
  .tm-studio-split.is-visitor-readonly .tm-board .poster-title a {
    font-size: 0.75rem !important; font-weight: 600 !important; color: var(--tp-ink) !important; text-align: left !important;
    line-height: 1.3 !important; text-shadow: none !important; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .tm-studio-split.is-visitor-readonly .tm-board .poster-title a:hover { color: var(--tp-accent) !important; }
  @media (max-width: 768px) {
    .tm-workbench[data-is-owner="true"] { display: none !important; }
    .tm-workbench[data-is-owner="false"] .tm-zoom-pill,
    .tm-workbench[data-is-owner="false"] .tm-expand-all-btn { display: none !important; }
    .tm-studio-split.is-visitor-readonly .tm-board { padding: 0.25rem 0.95rem; border-radius: 16px; overflow: visible; }
    .tm-studio-split.is-visitor-readonly .tm-row {
      display: flex; flex-direction: column; gap: 0.7rem; padding: 0.95rem 0;
    }
    .tm-studio-split.is-visitor-readonly .tm-label {
      flex-direction: row; align-items: center; justify-content: space-between;
      padding: 0; background: transparent; border-right: none; text-align: left;
    }
    html[data-theme="light"] .tm-studio-split.is-visitor-readonly .tm-label {
      background: transparent; border-right: none;
    }
    .tm-studio-split.is-visitor-readonly .tm-label-meta {
      flex-direction: row; gap: 0.48rem;
    }
    .tm-studio-split.is-visitor-readonly .tm-board .tm-row .tm-track.poster-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 0.65rem 0.55rem !important; padding: 0 !important;
    }
    .tm-studio-split.is-visitor-readonly .tm-board .poster-art-wrap { border-radius: 8px !important; }
    .tm-studio-split.is-visitor-readonly .tm-board .poster-title,
    .tm-studio-split.is-visitor-readonly .tm-board .poster-title a {
      display: block; white-space: normal; overflow-wrap: anywhere; font-size: 0.72rem !important;
    }
  }
  .tm-board .poster-card .poster-badge-tr,
  .tm-board .poster-card .poster-tier-corner,
  .tm-ready-pool .poster-card .poster-badge-tr,
  .tm-ready-pool .poster-card .poster-tier-corner,
  .tm-workbench .poster-hover-quote {
    display: none !important;
  }
  .poster-card {
    animation: none !important; animation-delay: 0s !important; opacity: 1 !important; transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .tm-ready-pool .tm-track > .poster-card {
    margin-bottom: 0; transform: none; position: relative; overflow: hidden; border-radius: 6px; transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), filter 0.22s ease;
  }
  .tm-ready-pool .tm-track > .poster-card .poster-sub {
    display: none;
  }
  .tm-ready-pool .tm-track > .poster-card:hover {
    transform: translateY(-4px) scale(1.04); z-index: 35; filter: drop-shadow(0 10px 20px rgba(0, 0, 0, 0.45));
  }
  .poster-card.is-tm-selected,
  .tm-board .poster-card.is-tm-selected,
  .tm-ready-pool .tm-track > .poster-card.is-tm-selected,
  details.tm-archive-drawer .poster-card.is-tm-selected {
    outline: 2.5px solid var(--tp-accent); outline-offset: 2px; border-radius: 7px;
    transform: translateY(-1.5px) scale(1.015);
    box-shadow: 0 4px 14px rgba(59, 130, 246, 0.34); z-index: 40;
  }
  .pn-theme-card {
    padding: 0.65rem 0.85rem; border-radius: 12px; background: var(--tp-bg-inset); border: 1px solid var(--tp-border);
    margin-bottom: 0.55rem;
  }
  .pn-form-grid {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.55rem;
  }
  @media (max-width: 640px) {
    .pn-form-grid { grid-template-columns: 1fr; }
  }
  .poster-card[draggable="true"] {
    cursor: grab;
  }
  .poster-card[draggable="true"]:active {
    cursor: grabbing;
  }
  details.tm-archive-drawer {
    display: none !important;
  }
  details.tm-archive-drawer > summary {
    cursor: pointer; font-size: 0.82rem; font-weight: 600; color: var(--tp-ink-secondary);
    list-style: none; user-select: none; display: flex; align-items: center;
    justify-content: space-between; gap: 0.5rem;
  }
  details.tm-archive-drawer > summary::-webkit-details-marker { display: none; }
  details.tm-archive-drawer[open] > summary {
    margin-bottom: 0.65rem; padding-bottom: 0.5rem; border-bottom: 1px solid var(--tp-border); color: var(--tp-ink);
  }
  details.tm-archive-drawer .tm-track.poster-grid {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 112px)); gap: 0.65rem; padding: 0.45rem 0.2rem 0.25rem; min-height: 96px; align-items: start;
  }

` + TIERMAKER_TOOLBAR_CSS;
