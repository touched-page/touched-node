import { TIERMAKER_TOOLBAR_CSS } from './tiermaker-toolbar.js';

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
    box-shadow: var(--tp-shadow); padding: 0.25rem 1.25rem; overflow: visible;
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
  .tm-row {
    display: flex; flex-direction: column; gap: 0.7rem; padding: 0.95rem 0.2rem;
    border: none; border-top: 1px solid var(--tp-border); border-radius: 0;
    background: transparent; overflow: visible; transition: background 0.16s ease, box-shadow 0.16s ease;
  }
  .tm-row:first-child, .tm-row.is-tm-first-visible { border-top: none; }
  .tm-label {
    display: flex; flex-direction: row; align-items: center; justify-content: space-between;
    gap: 0.65rem; padding: 0; background: transparent; text-align: left; user-select: none;
  }
  .tm-label-meta { display: inline-flex; align-items: center; gap: 0.48rem; flex-shrink: 0; }
  .tm-tier-name {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 2.6rem; height: 26px; padding: 0 0.72rem; border-radius: 7px;
    font-size: 0.8rem; font-weight: 750; letter-spacing: 0.02em; line-height: 1;
    white-space: nowrap; border: 1px solid transparent;
  }
  .tm-tier-name[data-tier-len="letter"] { font-size: 0.84rem; font-weight: 800; letter-spacing: 0.01em; }
  .tm-tier-name[data-tier-len="1"] { font-size: 0.82rem; font-weight: 750; }
  .tm-tier-name[data-tier-len="2"] { font-size: 0.79rem; font-weight: 750; }
  .tm-tier-name[data-tier-len="3"] { font-size: 0.78rem; font-weight: 750; }
  .tm-tier-name[data-tier-len="long"] { font-size: 0.74rem; font-weight: 700; }
  .tm-label-sub {
    font-family: var(--tp-font-mono); font-size: 0.75rem; font-weight: 600;
    font-variant-numeric: tabular-nums; color: var(--tp-ink-muted); margin-top: 0; line-height: 1;
  }
  .tm-label-5, .tm-label-4, .tm-label-3, .tm-label-2, .tm-label-1 { background: transparent; }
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
    display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 112px)); gap: 0.65rem; padding: 0.25rem 0;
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
    outline: none; border-radius: 12px;
    box-shadow: inset 0 0 0 1.5px rgba(96, 165, 250, 0.55);
    background: rgba(59, 130, 246, 0.08);
  }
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
    margin: 0; height: 24px; padding: 0 0.58rem; border-radius: 999px;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary); font-size: 0.72rem; font-weight: 600; line-height: 1; white-space: nowrap;
    cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  }
  .tm-row-expand-btn:hover { background: var(--tp-accent-soft); border-color: var(--tp-accent); color: var(--tp-accent); }
  .tm-row-expand-btn[hidden] { display: none !important; }
  .tm-board .tm-row .tm-track.poster-grid {
    display: flex !important; gap: var(--tm-gap, 8px) !important; padding: 4px 2px 6px !important;
    align-items: center; min-height: calc(var(--tm-poster-h, 104px) + 10px) !important; border-radius: 10px;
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
    width: 100% !important; height: 100% !important; aspect-ratio: 2 / 3 !important;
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
  /* Visitor Read-Only Gallery Pill Tier Wall (spacious 2:3 poster grid with titles beneath) */
  .tm-studio-split.is-visitor-readonly .tm-board { padding: 0.35rem 1.5rem; }
  .tm-studio-split.is-visitor-readonly .tm-row { gap: 0.85rem; padding: 1.15rem 0; }
  .tm-studio-split.is-visitor-readonly .tm-label { cursor: default; }
  .tm-studio-split.is-visitor-readonly .tm-board .tm-row .tm-track.poster-grid {
    display: grid !important; grid-template-columns: repeat(auto-fill, minmax(calc(var(--tm-poster-h, 104px) * 1.12), calc(var(--tm-poster-h, 104px) * 1.4))) !important;
    gap: 0.9rem 0.85rem !important; padding: 0 !important; min-height: 0 !important; align-items: start !important; overflow: visible !important;
  }
  .tm-studio-split.is-visitor-readonly .tm-board .tm-row .tm-track.poster-grid > .poster-card {
    flex: none !important; width: 100% !important; height: auto !important; overflow: visible !important; border-radius: 0 !important;
    display: flex; flex-direction: column; gap: 0.42rem;
  }
  .tm-studio-split.is-visitor-readonly .tm-board .poster-art-wrap { height: auto !important; border-radius: 9px !important; overflow: hidden; }
  .tm-studio-split.is-visitor-readonly .tm-board .poster-meta {
    position: static !important; background: none !important; padding: 0 !important; pointer-events: auto !important; border-radius: 0;
  }
  .tm-studio-split.is-visitor-readonly .tm-board .poster-title,
  .tm-studio-split.is-visitor-readonly .tm-board .poster-title a {
    font-size: 0.78rem !important; font-weight: 600 !important; color: var(--tp-ink) !important; text-align: left !important;
    line-height: 1.32 !important; text-shadow: none !important; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .tm-studio-split.is-visitor-readonly .tm-board .poster-title a:hover { color: var(--tp-accent) !important; }
  @media (max-width: 768px) {
    .tm-workbench[data-is-owner="true"] { display: none !important; }
    .tm-workbench[data-is-owner="false"] .tm-zoom-pill,
    .tm-workbench[data-is-owner="false"] .tm-expand-all-btn { display: none !important; }
    .tm-studio-split.is-visitor-readonly .tm-board { padding: 0.25rem 0.95rem; border-radius: 16px; }
    .tm-studio-split.is-visitor-readonly .tm-row { gap: 0.7rem; padding: 0.95rem 0; }
    .tm-studio-split.is-visitor-readonly .tm-board .tm-row .tm-track.poster-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 0.65rem 0.55rem !important;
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
  .tm-label, .tm-ready-header {
    cursor: pointer;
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

export const SHARE_CSS = `
  .np-share-modal {
    position: fixed; inset: 0; z-index: 250; background: rgba(0, 0, 0, 0.72);
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); display: none;
    align-items: center; justify-content: center; padding: 1.25rem;
  }
  html[data-theme="light"] .np-share-modal { background: rgba(15, 23, 42, 0.28); }
  .np-share-modal.is-open {
    display: flex;
  }
  .np-share-card {
    width: 100%; max-width: 580px; max-height: min(86vh, 720px); display: flex; flex-direction: column;
    background: var(--tp-bg-card); color: var(--tp-ink); border-radius: 22px;
    border: 1px solid var(--tp-border-strong); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 28px 60px -12px rgba(0, 0, 0, 0.68);
    padding: 1.35rem 1.5rem; overflow: hidden;
  }
  html[data-theme="light"] .np-share-card { background: var(--tp-bg-solid); box-shadow: 0 24px 52px -12px rgba(15, 23, 42, 0.2); }
  .np-share-head {
    display: flex; align-items: flex-start; justify-content: space-between; gap: 0.75rem;
    padding-bottom: 0.85rem; border-bottom: 1px solid var(--tp-border); flex-shrink: 0;
  }
  .np-share-tiers {
    display: flex; flex-direction: column; flex: 1; min-height: 0; overflow-y: auto; padding: 0.15rem 0;
  }
  .np-share-tier-row {
    display: flex; flex-direction: column; gap: 0.55rem; padding: 0.75rem 0;
    border-bottom: 1px solid var(--tp-border);
  }
  .np-share-tier-row:last-child {
    border-bottom: none;
  }
  .np-share-tier-head {
    display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
  }
  .np-share-tier-pill {
    display: inline-flex; align-items: center; justify-content: center; min-width: 2.8rem; height: 24px;
    padding: 0 0.68rem; border-radius: 6px; color: #FFFFFF; font-weight: 800;
    font-size: 0.78rem; letter-spacing: 0.02em; line-height: 1; white-space: nowrap;
  }
  .np-share-tier-count {
    font-family: var(--tp-font-mono); font-size: 0.74rem; color: var(--tp-ink-muted);
  }
  .np-share-tier-track {
    display: flex; align-items: flex-start; gap: 0.65rem; overflow-x: auto; padding-bottom: 0.2rem;
  }
  .np-share-item {
    width: 68px; flex-shrink: 0; display: flex; flex-direction: column; gap: 0.3rem;
  }
  .np-share-thumb {
    width: 68px; height: 102px; object-fit: cover; border-radius: 7px;
    border: 1px solid var(--tp-border-strong); display: block; background: var(--tp-bg-inset);
  }
  .np-share-item-title {
    font-size: 0.74rem; font-weight: 600; line-height: 1.25; color: var(--tp-ink);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
    overflow: hidden; word-break: break-word;
  }
  .np-share-foot {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 0.75rem;
    padding-top: 0.85rem; border-top: 1px solid var(--tp-border); flex-shrink: 0;
  }
  .np-share-foot [data-download-share-png] {
    margin-left: auto; white-space: nowrap;
  }
  @media (max-width: 768px) {
    .np-share-modal {
      padding: 0.75rem; align-items: flex-end;
    }
    .np-share-card {
      padding: 1.05rem 1.1rem; border-radius: 20px; max-height: 86vh;
    }
    .np-share-foot [data-download-share-png] {
      font-size: 0.78rem; padding: 0.42rem 0.8rem;
    }
  }
  .tp-poster-studio {
    display: flex; flex-direction: column; gap: 1.05rem; max-width: 760px; margin: 0 auto; padding-bottom: 2.5rem;
  }
  .tp-poster-topbar,
  .tp-poster-action-bar {
    display: flex; flex-wrap: nowrap; align-items: center; justify-content: flex-end; gap: 0.55rem;
    padding-bottom: 0.72rem; border-bottom: 1px solid var(--tp-border);
  }
  .tp-poster-topbar-actions {
    display: inline-flex; align-items: center; justify-content: flex-end; gap: 0.5rem; flex-wrap: nowrap; margin-left: auto;
  }
  .tp-poster-topbar-actions > .tp-icon-btn,
  .tp-poster-topbar-actions > .pill.tp-icon-pill {
    box-sizing: border-box;
    width: var(--tp-ctrl-sm, 32px); height: var(--tp-ctrl-sm, 32px); min-width: var(--tp-ctrl-sm, 32px);
    padding: 0; border-radius: 8px;
  }
  .tp-poster-topbar-actions > [data-download-share-png] {
    height: var(--tp-ctrl-sm, 32px); min-height: var(--tp-ctrl-sm, 32px); border-radius: 8px;
  }
  .tp-poster-controls {
    display: flex; flex-direction: column; gap: 0.85rem; padding: 0.15rem 0 0.85rem;
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-poster-control-row {
    display: grid; grid-template-columns: minmax(150px, 1fr) minmax(130px, 0.9fr) minmax(200px, 1.4fr);
    gap: 0.75rem; align-items: end;
  }
  .tp-poster-field {
    display: flex; flex-direction: column; gap: 0.32rem; min-width: 0;
  }
  .tp-poster-field .tp-input-sm,
  .tp-poster-field .tp-custom-select-form .tp-select-trigger {
    height: var(--tp-ctrl-md, 36px); border-radius: 10px; font-size: 0.84rem;
  }
  .tp-poster-field-label {
    font-size: 0.74rem; font-weight: 600; color: var(--tp-ink-secondary);
  }
  .tp-poster-tiers-bar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.6rem;
  }
  .tp-poster-tier-toggles {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.42rem;
  }
  .tp-poster-tier-btn {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; min-width: 3.5rem; height: var(--tp-ctrl-sm, 32px); padding: 0 0.72rem;
    border-radius: 8px; border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset);
    color: var(--tp-ink-muted); font-size: 0.79rem; font-weight: 700; line-height: 1; cursor: pointer; white-space: nowrap;
    transition: all 0.15s ease; opacity: 0.56;
  }
  .tp-poster-tier-btn .tp-poster-tier-check {
    opacity: 0; width: 0; transition: all 0.15s ease;
  }
  .tp-poster-tier-btn.is-active {
    opacity: 1; color: var(--tp-tier-5-badge-ink); border-color: var(--tp-tier-5-badge-border);
  }
  .tp-poster-tier-btn.is-active .tp-poster-tier-check {
    opacity: 1; width: 12px;
  }
  .tp-poster-tier-btn.is-active[data-tier="5"] { background: var(--tp-tier-5-badge-bg); color: var(--tp-tier-5-badge-ink); border-color: var(--tp-tier-5-badge-border); }
  .tp-poster-tier-btn.is-active[data-tier="4"] { background: var(--tp-tier-4-badge-bg); color: var(--tp-tier-4-badge-ink); border-color: var(--tp-tier-4-badge-border); }
  .tp-poster-tier-btn.is-active[data-tier="3"] { background: var(--tp-tier-3-badge-bg); color: var(--tp-tier-3-badge-ink); border-color: var(--tp-tier-3-badge-border); }
  .tp-poster-tier-btn.is-active[data-tier="2"] { background: var(--tp-tier-2-badge-bg); color: var(--tp-tier-2-badge-ink); border-color: var(--tp-tier-2-badge-border); }
  .tp-poster-tier-btn.is-active[data-tier="1"] { background: var(--tp-tier-1-badge-bg); color: var(--tp-tier-1-badge-ink); border-color: var(--tp-tier-1-badge-border); }
  .tp-poster-tier-btn-count {
    font-family: var(--tp-font-mono); font-size: 0.72rem; opacity: 0.88;
  }
  .tp-poster-presets {
    display: flex; align-items: center; gap: 0.4rem;
  }
  .tp-poster-preset-btn {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-sm, 32px); padding: 0 0.72rem; border-radius: 8px; border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-elevated); color: var(--tp-ink-secondary); font-size: 0.76rem;
    font-weight: 600; line-height: 1; white-space: nowrap; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease;
  }
  .tp-poster-preset-btn:hover {
    color: var(--tp-ink); border-color: var(--tp-accent);
  }
  .tp-poster-stage {
    display: block;
  }
  .np-share-card.is-stage-card {
    max-width: 100%; max-height: none; overflow: visible; padding: 1.5rem 1.75rem;
  }
  .np-share-card.is-stage-card .np-share-tiers {
    overflow: visible;
  }
  .np-share-card.is-stage-card .np-share-tier-track {
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.9rem; overflow: visible;
  }
  .np-share-card.is-stage-card .np-share-item {
    width: 100%;
  }
  .np-share-card.is-stage-card .np-share-thumb {
    width: 100%; height: auto; aspect-ratio: 2 / 3; border-radius: 10px;
  }
  .np-share-card.is-stage-card .np-share-item-title {
    font-size: 0.82rem; line-height: 1.3;
  }
  @media (max-width: 768px) {
    .tp-poster-studio {
      padding-bottom: 3rem;
    }
    .tp-poster-control-row {
      grid-template-columns: 1fr 1fr;
    }
    .tp-poster-field-wide {
      grid-column: 1 / -1;
    }
    .np-share-card.is-stage-card {
      padding: 1.1rem 1.15rem; max-height: none;
    }
    .np-share-card.is-stage-card .np-share-tier-track {
      grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.65rem;
    }
    .np-share-card.is-stage-card .np-share-item-title {
      font-size: 0.76rem;
    }
  }
`;
