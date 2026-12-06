export const AUDIO_PREVIEW_CSS = `
  /* Minimalist 30s Audio Preview Player (Work Hero & Library Reading Stage) */
  .tp-audio-preview {
    display: flex; flex-direction: column; gap: 0.5rem;
    min-width: 0; max-width: 100%;
  }
  .tp-audio-preview.is-surface-work {
    margin: 0.8rem 0 0.15rem; max-width: 560px; width: 100%;
  }
  .tp-audio-preview.is-surface-stage {
    max-width: 560px; width: 100%;
  }
  .pn-stage-audio-slot {
    padding: 0.85rem 2.25rem;
    border-bottom: 1px solid var(--tp-border);
    background: transparent;
  }
  .pn-stage-audio-slot[hidden],
  .tp-audio-preview [hidden] {
    display: none !important;
  }
  .tp-ap-actions {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.48rem;
  }
  .tp-ap-pill {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.38rem;
    height: var(--tp-ctrl-sm, 32px); padding: 0 0.84rem;
    border-radius: 999px; line-height: 1; white-space: nowrap; flex-shrink: 0;
    font-family: var(--tp-font-sans); font-size: 0.78rem; font-weight: 600;
    border: 1px solid var(--tp-border-strong);
    background: rgba(20, 20, 25, 0.72);
    backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
    color: var(--tp-ink); cursor: pointer; text-decoration: none;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  }
  .tp-audio-preview.is-surface-stage .tp-ap-pill {
    background: var(--tp-bg-inset); backdrop-filter: none; -webkit-backdrop-filter: none;
    border-color: var(--tp-border);
  }
  .tp-ap-pill:hover:not(:disabled) {
    background: rgba(34, 34, 42, 0.88); border-color: var(--tp-ink-muted); color: #FFFFFF;
  }
  .tp-audio-preview.is-surface-stage .tp-ap-pill:hover:not(:disabled) {
    background: var(--tp-bg-hover); border-color: var(--tp-border-strong); color: var(--tp-ink);
  }
  .tp-ap-pill.is-active {
    background: var(--tp-accent-soft); border-color: var(--tp-accent-border); color: var(--tp-accent);
  }
  .tp-ap-pill:disabled {
    opacity: 0.62; cursor: wait;
  }
  .tp-ap-pill:focus-visible,
  .tp-ap-icon-btn:focus-visible,
  .tp-ap-scrub:focus-visible,
  .tp-ap-track-row:focus-visible,
  .tp-ap-fallback-link:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 2px;
  }
  html[data-theme="light"] .tp-ap-pill {
    background: rgba(255, 255, 255, 0.82); border-color: var(--tp-border-strong); color: var(--tp-ink);
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
  }
  html[data-theme="light"] .tp-audio-preview.is-surface-stage .tp-ap-pill {
    background: var(--tp-bg-inset); border-color: var(--tp-border); box-shadow: none;
  }
  html[data-theme="light"] .tp-ap-pill:hover:not(:disabled) {
    background: #FFFFFF; border-color: var(--tp-accent); color: var(--tp-ink);
  }
  html[data-theme="light"] .tp-ap-pill.is-active {
    background: var(--tp-accent-soft); border-color: var(--tp-accent-border); color: var(--tp-accent);
  }
  .tp-ap-embed-btn {
    color: var(--tp-ink-secondary); font-weight: 500;
  }
  .tp-ap-chevron {
    transition: transform 0.18s ease; flex-shrink: 0; opacity: 0.72;
  }
  .tp-ap-pill[aria-expanded="true"] .tp-ap-chevron {
    transform: rotate(180deg);
  }
  .tp-ap-svg {
    flex-shrink: 0; display: block;
  }
  .tp-ap-spinner {
    animation: tpApSpin 0.85s linear infinite;
  }
  @keyframes tpApSpin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  /* Active Player Strip */
  .tp-ap-bar {
    display: flex; flex-direction: column; gap: 0.42rem; min-width: 0;
  }
  .tp-audio-preview.is-surface-work .tp-ap-bar {
    padding: 0.62rem 0.78rem;
    border-radius: 14px;
    border: 1px solid var(--tp-border-strong);
    background: rgba(20, 20, 25, 0.78);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
  }
  html[data-theme="light"] .tp-audio-preview.is-surface-work .tp-ap-bar {
    background: rgba(255, 255, 255, 0.86);
    border-color: var(--tp-border-strong);
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.07);
  }
  .tp-audio-preview.is-surface-stage .tp-ap-bar {
    padding: 0; border: none; border-radius: 0; background: transparent; box-shadow: none;
  }
  .tp-ap-track-caption {
    font-size: 0.76rem; font-weight: 600; line-height: 1.35; color: var(--tp-ink);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-left: 0.1rem;
  }
  .tp-ap-controls {
    display: flex; align-items: center; gap: 0.68rem; min-width: 0;
  }
  .tp-ap-icon-btn {
    box-sizing: border-box;
    width: var(--tp-ctrl-sm, 32px); height: var(--tp-ctrl-sm, 32px);
    min-width: var(--tp-ctrl-sm, 32px); padding: 0;
    border-radius: 999px; display: inline-flex; align-items: center; justify-content: center;
    line-height: 1; flex-shrink: 0; cursor: pointer;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-elevated); color: var(--tp-ink);
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  }
  .tp-ap-icon-btn:hover {
    border-color: var(--tp-accent-border); background: var(--tp-accent-soft); color: var(--tp-accent);
  }
  .tp-ap-icon-btn.is-playing {
    background: var(--tp-accent-soft); border-color: var(--tp-accent-border); color: var(--tp-accent);
  }
  html[data-theme="light"] .tp-ap-icon-btn {
    background: #FFFFFF; border-color: var(--tp-border-strong); color: var(--tp-ink);
  }
  html[data-theme="light"] .tp-ap-icon-btn.is-playing {
    background: var(--tp-accent-soft); border-color: var(--tp-accent-border); color: var(--tp-accent);
  }

  /* Scrub Bar */
  .tp-ap-scrub {
    flex: 1 1 auto; min-width: 72px; height: 28px;
    display: flex; align-items: center; cursor: pointer;
    touch-action: none; user-select: none; -webkit-user-select: none;
  }
  .tp-ap-scrub-track {
    position: relative; width: 100%; height: 4px; border-radius: 999px;
    background: rgba(255, 255, 255, 0.16); overflow: visible;
  }
  html[data-theme="light"] .tp-ap-scrub-track {
    background: rgba(15, 23, 42, 0.12);
  }
  .tp-ap-scrub-fill {
    position: relative; height: 100%; width: 0%; min-width: 0; max-width: 100%;
    border-radius: inherit; background: var(--tp-accent);
    transition: width 0.08s linear;
  }
  .tp-ap-scrub-fill::after {
    content: ""; position: absolute; right: -4px; top: 50%; transform: translateY(-50%);
    width: 9px; height: 9px; border-radius: 50%;
    background: var(--tp-ink); box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
    opacity: 0.92; transition: transform 0.14s ease;
  }
  html[data-theme="light"] .tp-ap-scrub-fill::after {
    background: var(--tp-accent); box-shadow: 0 1px 4px rgba(15, 23, 42, 0.25);
  }
  .tp-ap-scrub:hover .tp-ap-scrub-fill::after {
    transform: translateY(-50%) scale(1.22);
  }
  .tp-ap-time {
    font-family: var(--tp-font-mono); font-size: 0.73rem; font-weight: 500;
    font-variant-numeric: tabular-nums; color: var(--tp-ink-secondary);
    white-space: nowrap; flex-shrink: 0; letter-spacing: -0.01em;
  }

  /* Collapsible Album Tracklist */
  .tp-ap-tracklist {
    display: flex; flex-direction: column; gap: 1px;
    max-height: 220px; overflow-y: auto; scrollbar-width: thin;
  }
  .tp-audio-preview.is-surface-work .tp-ap-tracklist {
    padding: 0.38rem;
    border-radius: 12px;
    border: 1px solid var(--tp-border-strong);
    background: rgba(20, 20, 25, 0.78);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
  }
  html[data-theme="light"] .tp-audio-preview.is-surface-work .tp-ap-tracklist {
    background: rgba(255, 255, 255, 0.88);
    border-color: var(--tp-border-strong);
    box-shadow: 0 4px 14px rgba(15, 23, 42, 0.06);
  }
  .tp-audio-preview.is-surface-stage .tp-ap-tracklist {
    padding-top: 0.38rem;
    border-top: 1px solid var(--tp-border);
  }
  .tp-ap-track-row {
    box-sizing: border-box; width: 100%; min-height: 34px;
    display: flex; align-items: center; gap: 0.55rem;
    padding: 0.34rem 0.5rem; border: none; border-radius: 8px;
    background: transparent; color: rgba(244, 244, 245, 0.86);
    font-family: var(--tp-font-sans); font-size: 0.81rem; line-height: 1.35;
    text-align: left; cursor: pointer;
    transition: background 0.13s ease, color 0.13s ease;
  }
  html[data-theme="light"] .tp-ap-track-row {
    color: var(--tp-ink-secondary);
  }
  .tp-ap-track-row:hover {
    background: rgba(255, 255, 255, 0.06); color: var(--tp-ink);
  }
  html[data-theme="light"] .tp-ap-track-row:hover {
    background: rgba(15, 23, 42, 0.045); color: var(--tp-ink);
  }
  .tp-ap-track-row.is-active {
    background: var(--tp-accent-soft); color: var(--tp-ink); font-weight: 600;
  }
  .tp-ap-track-num {
    width: 1.45rem; flex-shrink: 0; text-align: right;
    font-family: var(--tp-font-mono); font-size: 0.74rem;
    font-variant-numeric: tabular-nums; color: #A1A1AA;
  }
  html[data-theme="light"] .tp-ap-track-num {
    color: var(--tp-ink-secondary);
  }
  .tp-ap-track-row.is-active .tp-ap-track-num {
    color: var(--tp-accent);
  }
  .tp-ap-track-name {
    flex: 1 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-ap-track-dur {
    flex-shrink: 0; font-family: var(--tp-font-mono); font-size: 0.74rem;
    font-variant-numeric: tabular-nums; color: #A1A1AA;
  }
  html[data-theme="light"] .tp-ap-track-dur {
    color: var(--tp-ink-secondary);
  }

  /* Calm Status & Podcast Fallback */
  .tp-ap-status {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem 0.65rem;
    font-size: 0.78rem; line-height: 1.45; color: var(--tp-ink-secondary);
  }
  .tp-ap-fallback-link {
    box-sizing: border-box;
    display: inline-flex; align-items: center; gap: 0.28rem;
    height: var(--tp-ctrl-xs, 28px); padding: 0 0.68rem; border-radius: 999px;
    border: 1px solid var(--tp-border-strong); background: transparent;
    color: var(--tp-accent); font-size: 0.75rem; font-weight: 600;
    line-height: 1; white-space: nowrap; text-decoration: none;
    transition: background 0.14s ease, border-color 0.14s ease;
  }
  .tp-ap-fallback-link:hover {
    background: var(--tp-accent-soft); border-color: var(--tp-accent-border);
  }

  /* On-Demand Official Embed Container */
  .tp-ap-embed-slot {
    width: 100%; max-width: 100%; border-radius: 12px; overflow: hidden;
    background: var(--tp-bg-inset);
  }
  .tp-ap-embed-slot iframe {
    display: block; width: 100%; border: 0; border-radius: 12px;
  }

  @media (max-width: 768px) {
    .tp-audio-preview.is-surface-work {
      margin: 0.5rem 0 0.2rem; max-width: 100%; gap: 0.42rem;
    }
    .tp-audio-preview.is-surface-work .tp-ap-bar {
      padding: 0.54rem 0.68rem; border-radius: 12px;
    }
    .tp-ap-actions {
      gap: 0.34rem;
    }
    .tp-ap-controls {
      gap: 0.5rem;
    }
    .tp-ap-pill {
      padding: 0 0.58rem; gap: 0.28rem; font-size: 0.72rem;
    }
    .tp-ap-time {
      font-size: 0.7rem;
    }
  }
`;
