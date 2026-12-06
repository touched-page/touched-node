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
  .tp-poster-topbar-actions > [data-download-share-png].is-demoted {
    color: var(--tp-ink-muted); border-color: var(--tp-border); background: transparent;
    box-shadow: none; opacity: 0.72;
  }
  .tp-poster-topbar-actions > [data-download-share-png].is-demoted:hover {
    color: var(--tp-ink-secondary); border-color: var(--tp-border-strong); background: var(--tp-bg-inset);
  }
  html[data-theme="light"] .tp-poster-topbar-actions > [data-download-share-png].is-demoted {
    color: #64748B; border-color: rgba(15, 23, 42, 0.14);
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

  /* CORS / Unexported Original Cover Notice & Borderless Screenshot View */
  .tp-poster-cors-notice[hidden],
  .tp-poster-screenshot-view[hidden],
  .tp-poster-ss-close-btn[hidden],
  .tp-poster-bar-count[hidden] { display: none !important; }
  [data-poster-studio]:not([data-poster-screenshot-mode="true"]) [data-poster-screenshot-close] { display: none !important; }
  .tp-poster-cors-notice {
    display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem 0.85rem;
    padding: 0.58rem 0.85rem; border-radius: 10px; border: none;
    background: var(--tp-bg-inset); color: var(--tp-ink);
  }
  html[data-theme="light"] .tp-poster-cors-notice {
    background: rgba(15, 23, 42, 0.045); border: none;
  }
  .tp-poster-cors-notice-text {
    margin: 0; flex: 1 1 250px; font-size: 0.79rem; line-height: 1.45; color: var(--tp-ink-secondary);
  }
  .tp-poster-cors-notice-actions {
    display: inline-flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; flex-shrink: 0;
  }
  .tp-poster-ss-open-btn,
  .tp-poster-ext-link,
  .tp-poster-ss-close-btn {
    box-sizing: border-box; height: var(--tp-ctrl-sm, 32px); min-height: var(--tp-ctrl-sm, 32px);
    display: inline-flex; align-items: center; justify-content: center; gap: 0.36rem;
    line-height: 1; white-space: nowrap; border-radius: 8px; flex-shrink: 0;
  }
  [data-poster-studio][data-poster-screenshot-mode="true"] .tp-poster-controls,
  [data-poster-studio][data-poster-screenshot-mode="true"] .tp-poster-cors-notice,
  [data-poster-studio][data-poster-screenshot-mode="true"] .tp-poster-canvas-frame,
  [data-poster-studio][data-poster-screenshot-mode="true"] .tp-poster-bar-count,
  [data-poster-studio][data-poster-screenshot-mode="true"] [data-download-share-png] { display: none !important; }
  .tp-poster-ss-frame {
    padding: 1.75rem 1.6rem 1.35rem; border-radius: 14px; border: none;
    background: var(--tp-bg); color: var(--tp-ink); box-sizing: border-box;
  }
  .tp-poster-ss-frame[data-poster-theme="dark"] {
    background: radial-gradient(ellipse 100% 320px at 50% -40px, rgba(255, 255, 255, 0.045) 0%, transparent 72%), var(--tp-bg);
  }
  .tp-poster-ss-frame[data-poster-theme="light"] {
    background: linear-gradient(180deg, #FFFFFF 0%, var(--tp-bg) 18%, var(--tp-bg) 100%);
  }
  .tp-poster-ss-header { padding-bottom: 0.85rem; margin-bottom: 1.1rem; border-bottom: 1px solid var(--tp-border); }
  .tp-poster-ss-title {
    margin: 0; font-size: 1.56rem; font-weight: 700; line-height: 1.26; letter-spacing: -0.02em; color: var(--tp-ink);
  }
  .tp-poster-ss-subtitle {
    margin-top: 0.34rem; font-size: 0.94rem; font-weight: 500; color: var(--tp-ink-secondary);
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.22rem 0.42rem;
  }
  .tp-poster-ss-sub-token { white-space: nowrap; }
  .tp-poster-ss-sub-sep { color: var(--tp-ink-muted); }
  .tp-poster-ss-empty { margin: 2.2rem 0; text-align: center; font-size: 0.94rem; color: var(--tp-ink-muted); }
  .tp-poster-ss-tier-section { margin-bottom: 1.45rem; }
  .tp-poster-ss-tier-section:last-of-type { margin-bottom: 1rem; }
  .tp-poster-ss-tier-head { display: flex; align-items: center; gap: 0.72rem; margin-bottom: 0.82rem; }
  .tp-poster-ss-pill {
    display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem;
    min-height: 36px; padding: 0 0.92rem; border-radius: 10px; font-size: 1rem; font-weight: 800; line-height: 1;
    border: 1.5px solid transparent; white-space: nowrap;
  }
  .tp-poster-ss-pill-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
  .tp-poster-ss-pill[data-tier="5"] { background: var(--tp-tier-5-soft); border-color: var(--tp-tier-5-border); color: var(--tp-tier-5-ink); }
  .tp-poster-ss-pill[data-tier="5"] .tp-poster-ss-pill-dot { background: var(--tp-tier-5-solid); }
  .tp-poster-ss-pill[data-tier="4"] { background: var(--tp-tier-4-soft); border-color: var(--tp-tier-4-border); color: var(--tp-tier-4-ink); }
  .tp-poster-ss-pill[data-tier="4"] .tp-poster-ss-pill-dot { background: var(--tp-tier-4-solid); }
  .tp-poster-ss-pill[data-tier="3"] { background: var(--tp-tier-3-soft); border-color: var(--tp-tier-3-border); color: var(--tp-tier-3-ink); }
  .tp-poster-ss-pill[data-tier="3"] .tp-poster-ss-pill-dot { background: var(--tp-tier-3-solid); }
  .tp-poster-ss-pill[data-tier="2"] { background: var(--tp-tier-2-soft); border-color: var(--tp-tier-2-border); color: var(--tp-tier-2-ink); }
  .tp-poster-ss-pill[data-tier="2"] .tp-poster-ss-pill-dot { background: var(--tp-tier-2-solid); }
  .tp-poster-ss-pill[data-tier="1"] { background: var(--tp-tier-1-soft); border-color: var(--tp-tier-1-border); color: var(--tp-tier-1-ink); }
  .tp-poster-ss-pill[data-tier="1"] .tp-poster-ss-pill-dot { background: var(--tp-tier-1-solid); }
  .tp-poster-ss-frame[data-poster-theme="light"] .tp-poster-ss-pill .tp-poster-ss-pill-dot { display: none; }
  .tp-poster-ss-frame[data-poster-theme="light"] .tp-poster-ss-pill[data-tier="5"] { background: var(--tp-tier-5-solid); border-color: transparent; color: #FFFFFF; }
  .tp-poster-ss-frame[data-poster-theme="light"] .tp-poster-ss-pill[data-tier="4"] { background: var(--tp-tier-4-solid); border-color: transparent; color: #FFFFFF; }
  .tp-poster-ss-frame[data-poster-theme="light"] .tp-poster-ss-pill[data-tier="3"] { background: var(--tp-tier-3-solid); border-color: transparent; color: #FFFFFF; }
  .tp-poster-ss-frame[data-poster-theme="light"] .tp-poster-ss-pill[data-tier="2"] { background: var(--tp-tier-2-solid); border-color: transparent; color: #FFFFFF; }
  .tp-poster-ss-frame[data-poster-theme="light"] .tp-poster-ss-pill[data-tier="1"] { background: var(--tp-tier-1-solid); border-color: transparent; color: #FFFFFF; }
  .tp-poster-ss-rule { flex: 1; height: 1px; background: var(--tp-border); }
  .tp-poster-ss-count { font-family: var(--tp-font-mono); font-size: 0.95rem; font-weight: 700; color: var(--tp-ink-secondary); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .tp-poster-ss-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.85rem 0.72rem; }
  .tp-poster-ss-frame[data-poster-cols="3"] .tp-poster-ss-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 8px; }
  .tp-poster-ss-card { display: flex; flex-direction: column; gap: 0.36rem; min-width: 0; }
  .tp-poster-ss-poster {
    position: relative; width: 100%; aspect-ratio: 2 / 3; border-radius: 9px; overflow: hidden;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-poster-hairline);
    box-shadow: 0 5px 14px rgba(0, 0, 0, 0.36);
  }
  .tp-poster-ss-frame[data-poster-theme="light"] .tp-poster-ss-poster {
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.11);
  }
  .tp-poster-ss-img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .tp-poster-ss-img[hidden] { display: none !important; }
  .tp-poster-ss-fallback[hidden] { display: none !important; }
  .tp-poster-ss-fallback {
    width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between;
    padding: 0.52rem; box-sizing: border-box; background: linear-gradient(180deg, #1B1B22 0%, #121217 100%);
    border-top: 3px solid var(--tp-tier-5-solid);
  }
  .tp-poster-ss-fallback[data-tier="4"] { border-top-color: var(--tp-tier-4-solid); }
  .tp-poster-ss-fallback[data-tier="3"] { border-top-color: var(--tp-tier-3-solid); }
  .tp-poster-ss-fallback[data-tier="2"] { border-top-color: var(--tp-tier-2-solid); }
  .tp-poster-ss-fallback[data-tier="1"] { border-top-color: var(--tp-tier-1-solid); }
  .tp-poster-ss-frame[data-poster-theme="light"] .tp-poster-ss-fallback { background: linear-gradient(180deg, #FFFFFF 0%, #EDF1F7 100%); }
  .tp-poster-ss-fb-cat { font-family: var(--tp-font-mono); font-size: 0.62rem; font-weight: 600; color: var(--tp-ink-muted); letter-spacing: 0.04em; }
  .tp-poster-ss-fb-title { font-size: 0.82rem; font-weight: 700; line-height: 1.3; text-align: center; color: var(--tp-ink); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word; }
  .tp-poster-ss-fb-mark { font-family: var(--tp-font-mono); font-size: 0.68rem; font-weight: 700; color: var(--tp-ink-muted); align-self: flex-end; }
  .tp-poster-ss-nsfw-veil {
    width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
    background: linear-gradient(135deg, #22222A 0%, #141419 100%);
  }
  .tp-poster-ss-frame[data-poster-theme="light"] .tp-poster-ss-nsfw-veil { background: linear-gradient(135deg, #EAEEF5 0%, #DCE2EE 100%); }
  .tp-poster-ss-nsfw-pill {
    display: inline-flex; align-items: center; gap: 0.34rem; height: 28px; padding: 0 0.68rem; border-radius: 999px;
    font-family: var(--tp-font-mono); font-size: 0.72rem; font-weight: 700; color: #E4E4E7;
    background: rgba(12, 12, 16, 0.82); border: 1px solid rgba(255, 255, 255, 0.2);
  }
  .tp-poster-ss-frame[data-poster-theme="light"] .tp-poster-ss-nsfw-pill {
    color: #334155; background: rgba(255, 255, 255, 0.88); border-color: rgba(15, 23, 42, 0.16);
  }
  .tp-poster-ss-quote {
    position: absolute; inset: auto 0 0 0; padding: 1.75rem 0.56rem 0.52rem;
    background: linear-gradient(to top, rgba(9, 9, 11, 0.985) 0%, rgba(9, 9, 11, 0.94) 56%, rgba(9, 9, 11, 0.84) 76%, rgba(9, 9, 11, 0.46) 90%, transparent 100%);
    color: #FFFFFF; font-size: 0.82rem; font-weight: 600; line-height: 1.38; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.78); pointer-events: none; z-index: 2;
  }
  .tp-poster-ss-quote-text {
    display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;
    overflow: hidden; white-space: pre-line; word-break: break-word;
  }
  .tp-poster-ss-card-title {
    font-size: 0.9rem; font-weight: 700; line-height: 1.3; color: var(--tp-ink);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word;
  }
  .tp-poster-ss-footer { margin-top: 1.15rem; padding-top: 0.8rem; border-top: 1px solid var(--tp-border); display: flex; justify-content: flex-end; }
  .tp-poster-ss-watermark { font-family: var(--tp-font-mono); font-size: 0.84rem; font-weight: 500; color: var(--tp-ink-muted); white-space: nowrap; }
  @media (max-width: 768px) {
    .tp-poster-studio {
      gap: 0.58rem; padding-bottom: 3rem;
    }
    [data-poster-studio][data-poster-screenshot-mode="true"] {
      padding-bottom: 1.5rem;
    }
    html.tp-poster-screenshot-active .site-header,
    body:has([data-poster-studio][data-poster-screenshot-mode="true"]) .site-header {
      display: none !important;
    }
    .tp-poster-controls {
      gap: 0.52rem; padding: 0 0 0.58rem;
    }
    .tp-poster-control-row {
      grid-template-columns: 1fr 1fr; gap: 0.48rem 0.55rem;
    }
    .tp-poster-field {
      gap: 0.18rem;
    }
    .tp-poster-field .tp-input-sm,
    .tp-poster-field .tp-custom-select-form .tp-select-trigger {
      height: var(--tp-ctrl-sm, 32px); font-size: 0.8rem;
    }
    .tp-poster-tiers-bar {
      gap: 0.42rem;
    }
    .tp-poster-controls .tp-poster-nsfw-bar {
      flex-direction: row; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 0.36rem 0.6rem; padding-top: 0.45rem;
    }
    .tp-poster-controls .tp-poster-nsfw-bar .tp-nsfw-segmented {
      order: 3; flex: 1 0 100%; width: 100%;
    }
    .tp-poster-controls .tp-poster-nsfw-bar .tp-nsfw-seg-btn {
      height: var(--tp-ctrl-xs, 28px);
    }
    .tp-poster-controls .tp-poster-private-toggle {
      font-size: 0.76rem; gap: 0.36rem;
    }
    .tp-poster-cors-notice {
      padding: 0.48rem 0.68rem; gap: 0.42rem 0.58rem; align-items: center;
    }
    .tp-poster-cors-notice-text {
      flex: 1 1 160px; font-size: 0.75rem; line-height: 1.36;
    }
    .tp-poster-ss-open-btn,
    .tp-poster-ss-close-btn {
      padding: 0 0.68rem; font-size: 0.75rem;
    }
    .tp-poster-field-wide {
      grid-column: 1 / -1;
    }
    .tp-poster-ext-link { display: none !important; }
    .tp-poster-ss-frame { padding: 1rem 0.68rem 0.9rem; border-radius: 12px; }
    .tp-poster-ss-header { padding-bottom: 0.66rem; margin-bottom: 0.85rem; }
    .tp-poster-ss-title { font-size: 1.32rem; line-height: 1.24; }
    .tp-poster-ss-subtitle { margin-top: 0.28rem; font-size: 0.82rem; gap: 0.18rem 0.36rem; }
    .tp-poster-ss-tier-section { margin-bottom: 1.05rem; }
    .tp-poster-ss-tier-section:last-of-type { margin-bottom: 0.72rem; }
    .tp-poster-ss-tier-head { gap: 0.52rem; margin-bottom: 0.62rem; }
    .tp-poster-ss-pill { min-height: 31px; padding: 0 0.74rem; border-radius: 9px; font-size: 0.92rem; font-weight: 800; gap: 0.38rem; }
    .tp-poster-ss-pill-dot { width: 7px; height: 7px; }
    .tp-poster-ss-count { font-size: 0.86rem; font-weight: 700; color: var(--tp-ink-secondary); }
    .tp-poster-ss-grid,
    .tp-poster-ss-frame[data-poster-cols="3"] .tp-poster-ss-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 8px;
    }
    .tp-poster-ss-card { gap: 0.32rem; }
    .tp-poster-ss-poster { border-radius: 7px; }
    .tp-poster-ss-nsfw-pill { height: 26px; padding: 0 0.56rem; gap: 0.26rem; font-size: 0.7rem; }
    .tp-poster-ss-nsfw-pill svg { width: 12px; height: 12px; flex-shrink: 0; }
    .tp-poster-ss-fallback { padding: 0.42rem; border-top-width: 2.5px; }
    .tp-poster-ss-fb-cat { font-size: 0.58rem; }
    .tp-poster-ss-fb-title { font-size: 0.76rem; line-height: 1.26; }
    .tp-poster-ss-fb-mark { font-size: 0.62rem; }
    .tp-poster-ss-quote { padding: 1.2rem 0.38rem 0.36rem; font-size: 0.7rem; font-weight: 600; line-height: 1.32; }
    .tp-poster-ss-card-title { font-size: 0.82rem; font-weight: 700; line-height: 1.28; }
    .tp-poster-ss-footer { margin-top: 0.88rem; padding-top: 0.64rem; }
    .tp-poster-ss-watermark { font-size: 0.76rem; }
  }
`;
