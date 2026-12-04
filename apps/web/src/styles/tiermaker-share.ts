export const SHARE_CSS = `
  .tp-poster-studio {
    display: flex; flex-direction: column; gap: 1.05rem; max-width: 760px; margin: 0 auto; padding-bottom: 2.5rem;
  }
  .tp-poster-topbar,
  .tp-poster-action-bar {
    display: flex; flex-wrap: nowrap; align-items: center; justify-content: space-between; gap: 0.65rem;
    padding-bottom: 0.72rem; border-bottom: 1px solid var(--tp-border);
  }
  @media (min-width: 769px) {
    .tp-poster-action-bar {
      position: sticky; top: 62px; z-index: 35;
      padding: 0.68rem 0; margin-top: -0.68rem;
      background: color-mix(in srgb, var(--tp-bg) 88%, transparent);
      backdrop-filter: blur(18px) saturate(160%); -webkit-backdrop-filter: blur(18px) saturate(160%);
    }
  }
  .tp-poster-bar-count {
    font-size: 0.8rem; font-weight: 500; color: var(--tp-ink-secondary);
    font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0;
  }
  .tp-poster-topbar-actions {
    display: inline-flex; align-items: center; justify-content: flex-end; gap: 0.5rem; flex-wrap: nowrap; margin-left: auto; flex-shrink: 0;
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
  .tp-poster-theme-btn .tp-poster-theme-icon.is-moon { display: none; }
  .tp-poster-theme-btn[data-active-theme="light"] .tp-poster-theme-icon.is-sun { display: none; }
  .tp-poster-theme-btn[data-active-theme="light"] .tp-poster-theme-icon.is-moon { display: block; }
  html[data-theme="light"] .tp-poster-theme-btn:not([data-active-theme]) .tp-poster-theme-icon.is-sun { display: none; }
  html[data-theme="light"] .tp-poster-theme-btn:not([data-active-theme]) .tp-poster-theme-icon.is-moon { display: block; }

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
    border-radius: 8px; border: 1px solid var(--tp-border-strong); background: var(--tp-bg-elevated);
    color: var(--tp-ink-secondary); font-size: 0.79rem; font-weight: 700; line-height: 1; cursor: pointer; white-space: nowrap;
    transition: all 0.15s ease;
  }
  .tp-poster-tier-btn:hover {
    color: var(--tp-ink); border-color: var(--tp-ink-muted);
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

  /* Scoped theme token mirror so manual Dark/Light poster preview reads exact live CSS tokens */
  .tp-poster-stage {
    display: block;
  }
  .tp-poster-stage[data-poster-theme="dark"] {
    --tp-bg: #09090B; --tp-bg-solid: #131317; --tp-bg-inset: #1A1A20;
    --tp-ink: #F4F4F5; --tp-ink-secondary: #A1A1AA; --tp-ink-muted: #787882;
    --tp-border: rgba(255, 255, 255, 0.085); --tp-border-strong: rgba(255, 255, 255, 0.14);
    --tp-poster-hairline: rgba(255, 255, 255, 0.09);
    --tp-tier-5-solid: #EF4444; --tp-tier-5-soft: rgba(239, 68, 68, 0.18); --tp-tier-5-border: rgba(248, 113, 113, 0.34); --tp-tier-5-ink: #FCA5A5;
    --tp-tier-4-solid: #F59E0B; --tp-tier-4-soft: rgba(245, 158, 11, 0.18); --tp-tier-4-border: rgba(251, 191, 36, 0.32); --tp-tier-4-ink: #FCD34D;
    --tp-tier-3-solid: #10B981; --tp-tier-3-soft: rgba(16, 185, 129, 0.16); --tp-tier-3-border: rgba(52, 211, 153, 0.30); --tp-tier-3-ink: #6EE7B7;
    --tp-tier-2-solid: #94A3B8; --tp-tier-2-soft: rgba(148, 163, 184, 0.16); --tp-tier-2-border: rgba(148, 163, 184, 0.30); --tp-tier-2-ink: #CBD5E1;
    --tp-tier-1-solid: #F43F5E; --tp-tier-1-soft: rgba(244, 63, 94, 0.16); --tp-tier-1-border: rgba(251, 113, 133, 0.30); --tp-tier-1-ink: #FDA4AF;
  }
  .tp-poster-stage[data-poster-theme="light"] {
    --tp-bg: #F4F5F8; --tp-bg-solid: #FFFFFF; --tp-bg-inset: #E9EDF4;
    --tp-ink: #0F172A; --tp-ink-secondary: #475569; --tp-ink-muted: #64748B;
    --tp-border: rgba(15, 23, 42, 0.08); --tp-border-strong: rgba(15, 23, 42, 0.16);
    --tp-poster-hairline: rgba(15, 23, 42, 0.09);
    --tp-tier-5-solid: #E11D48; --tp-tier-5-soft: rgba(225, 29, 72, 0.09); --tp-tier-5-border: rgba(225, 29, 72, 0.32); --tp-tier-5-ink: #BE123C;
    --tp-tier-4-solid: #D97706; --tp-tier-4-soft: rgba(217, 119, 6, 0.10); --tp-tier-4-border: rgba(217, 119, 6, 0.34); --tp-tier-4-ink: #B45309;
    --tp-tier-3-solid: #059669; --tp-tier-3-soft: rgba(5, 150, 105, 0.09); --tp-tier-3-border: rgba(5, 150, 105, 0.32); --tp-tier-3-ink: #047857;
    --tp-tier-2-solid: #475569; --tp-tier-2-soft: rgba(71, 85, 105, 0.09); --tp-tier-2-border: rgba(71, 85, 105, 0.30); --tp-tier-2-ink: #334155;
    --tp-tier-1-solid: #9F1239; --tp-tier-1-soft: rgba(159, 18, 57, 0.09); --tp-tier-1-border: rgba(159, 18, 57, 0.32); --tp-tier-1-ink: #881337;
  }
  .tp-poster-canvas-frame {
    position: relative;
    border-radius: 14px;
    overflow: hidden;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-solid);
    box-shadow: 0 20px 50px -16px rgba(0, 0, 0, 0.56);
  }
  html[data-theme="light"] .tp-poster-canvas-frame {
    box-shadow: 0 18px 44px -14px rgba(15, 23, 42, 0.14);
  }
  .tp-poster-canvas {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 14px;
  }
  .tp-poster-loading-veil {
    position: absolute;
    top: 0.75rem;
    right: 0.75rem;
    z-index: 2;
    pointer-events: none;
  }
  .tp-poster-loading-veil[hidden] {
    display: none;
  }
  .tp-poster-loading-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    padding: 0.32rem 0.68rem;
    border-radius: 999px;
    background: rgba(12, 12, 16, 0.78);
    border: 1px solid rgba(255, 255, 255, 0.14);
    color: #E4E4E7;
    font-size: 0.74rem;
    font-weight: 600;
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
  }
  html[data-theme="light"] .tp-poster-loading-pill {
    background: rgba(255, 255, 255, 0.88);
    border-color: rgba(15, 23, 42, 0.14);
    color: #334155;
  }
  .tp-poster-loading-dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: var(--tp-accent);
    animation: tpPosterPulse 1s ease-in-out infinite;
  }
  @keyframes tpPosterPulse {
    0%, 100% { opacity: 0.35; transform: scale(0.85); }
    50% { opacity: 1; transform: scale(1.1); }
  }
  .tp-poster-noscript {
    margin-top: 0.85rem;
    padding: 1rem 1.15rem;
    border-radius: 14px;
    border: 1px solid var(--tp-border);
    background: var(--tp-bg-solid);
    color: var(--tp-ink);
  }
  .tp-poster-noscript-head {
    display: flex; align-items: baseline; justify-content: space-between; gap: 0.5rem;
    padding-bottom: 0.6rem; border-bottom: 1px solid var(--tp-border); margin-bottom: 0.6rem;
  }
  .tp-poster-noscript-row { margin-top: 0.55rem; font-size: 0.84rem; }
  .tp-poster-noscript-row p, .tp-poster-noscript-empty { margin: 0.2rem 0 0; color: var(--tp-ink-secondary); }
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
  }
`;
