export const AUDIO_PREVIEW_CSS = `
  /* Unified Apple-Music / Linear Craft 30s Audio Preview Card (Work Hero & Library Reading Stage) */
  .tp-audio-preview {
    display: flex; flex-direction: column; gap: 0.45rem;
    min-width: 0; max-width: 100%;
  }
  .tp-audio-preview:not(.is-card-open) {
    flex-direction: row; flex-wrap: wrap; align-items: center; gap: 0.48rem;
  }
  .tp-audio-preview:not(.is-card-open) > .tp-ap-status {
    flex-basis: 100%;
  }
  .tp-audio-preview.is-surface-work {
    margin: 0.85rem 0 0.2rem; max-width: 560px; width: 100%;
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
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.48rem;
  }

  /* Idle Start Trigger Pill */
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
  .tp-ap-pill:disabled {
    opacity: 0.62; cursor: wait;
  }
  html[data-theme="light"] .tp-ap-pill {
    background: rgba(255, 255, 255, 0.9); border-color: rgba(15, 23, 42, 0.13); color: var(--tp-ink);
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  }
  html[data-theme="light"] .tp-audio-preview.is-surface-stage .tp-ap-pill {
    background: #FFFFFF; border-color: var(--tp-border); box-shadow: none;
  }
  html[data-theme="light"] .tp-ap-pill:hover:not(:disabled) {
    background: #FFFFFF; border-color: rgba(15, 23, 42, 0.24); color: var(--tp-ink);
  }

  .tp-ap-pill:focus-visible,
  .tp-ap-icon-btn:focus-visible,
  .tp-ap-tracks-btn:focus-visible,
  .tp-ap-embed-btn:focus-visible,
  .tp-ap-scrub:focus-visible,
  .tp-ap-track-row:focus-visible,
  .tp-ap-fallback-link:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 2px;
  }
  .tp-ap-svg {
    flex-shrink: 0; display: block;
  }
  .tp-ap-play-icon {
    transform: translateX(0.75px);
  }
  .tp-ap-chevron {
    transition: transform 0.18s ease; flex-shrink: 0; opacity: 0.84;
  }
  .tp-ap-tracks-btn[aria-expanded="true"] .tp-ap-chevron,
  .tp-ap-embed-btn[aria-expanded="true"] .tp-ap-chevron {
    transform: rotate(180deg);
  }
  .tp-ap-spinner {
    animation: tpApSpin 0.85s linear infinite;
  }
  @keyframes tpApSpin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  /* Unified Single Hairline Card Container */
  .tp-audio-preview:not(.is-card-open) .tp-ap-card {
    display: contents;
  }
  .tp-audio-preview.is-card-open .tp-ap-card {
    display: flex; flex-direction: column; width: 100%; min-width: 0;
    border: 1px solid rgba(255, 255, 255, 0.10);
    border-radius: 12px; overflow: hidden;
    background: rgba(20, 20, 25, 0.84);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
  }
  .tp-audio-preview.is-surface-stage.is-card-open .tp-ap-card {
    background: var(--tp-bg-elevated);
    backdrop-filter: none; -webkit-backdrop-filter: none;
    border-color: var(--tp-border);
    box-shadow: none;
  }
  html[data-theme="light"] .tp-audio-preview.is-card-open .tp-ap-card {
    background: rgba(255, 255, 255, 0.96);
    border-color: rgba(15, 23, 42, 0.11);
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.045);
  }
  html[data-theme="light"] .tp-audio-preview.is-surface-stage.is-card-open .tp-ap-card {
    background: #FFFFFF;
    border-color: rgba(15, 23, 42, 0.10);
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.035);
  }

  /* Player Header Row */
  .tp-ap-bar {
    display: flex; align-items: center; gap: 0.78rem;
    padding: 0.72rem 0.88rem; min-width: 0;
  }
  .tp-ap-icon-btn {
    box-sizing: border-box;
    width: 36px; height: 36px; min-width: 36px; padding: 0;
    border-radius: 999px; border: none;
    display: inline-flex; align-items: center; justify-content: center;
    line-height: 1; flex-shrink: 0; cursor: pointer;
    background: #F8FAFC; color: #0B0F17;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.22);
    transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), background 0.14s ease, opacity 0.14s ease;
  }
  .tp-ap-icon-btn:hover {
    background: #FFFFFF; transform: scale(1.03);
  }
  .tp-ap-icon-btn:active {
    transform: scale(0.95);
  }
  html[data-theme="light"] .tp-ap-icon-btn {
    background: #0F172A; color: #FFFFFF;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.16);
  }
  html[data-theme="light"] .tp-ap-icon-btn:hover {
    background: #1E293B;
  }
  .tp-ap-main {
    flex: 1 1 0; min-width: 0;
    display: flex; flex-direction: column; gap: 0.34rem;
  }
  .tp-ap-top-row {
    display: flex; align-items: baseline; justify-content: space-between;
    gap: 0.65rem; min-width: 0;
  }
  .tp-ap-track-caption {
    flex: 1 1 auto; min-width: 0;
    font-size: 0.875rem; font-weight: 600; line-height: 1.3; color: var(--tp-ink);
    letter-spacing: -0.01em;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-ap-time {
    font-family: var(--tp-font-mono); font-size: 0.74rem; font-weight: 500;
    font-variant-numeric: tabular-nums; color: rgba(212, 212, 216, 0.82);
    white-space: nowrap; flex-shrink: 0; letter-spacing: -0.01em;
  }
  html[data-theme="light"] .tp-ap-time {
    color: var(--tp-ink-muted);
  }

  /* Custom Ultra-Sleek 3px Scrub Rail (No Native Blue Range Knob) */
  .tp-ap-scrub {
    width: 100%; height: 18px;
    display: flex; align-items: center; cursor: pointer;
    touch-action: none; user-select: none; -webkit-user-select: none;
  }
  .tp-ap-scrub-track {
    position: relative; width: 100%; height: 3px; border-radius: 999px;
    background: rgba(255, 255, 255, 0.15); overflow: visible;
    transition: height 0.14s ease;
  }
  html[data-theme="light"] .tp-ap-scrub-track {
    background: rgba(15, 23, 42, 0.11);
  }
  .tp-ap-scrub:hover .tp-ap-scrub-track,
  .tp-ap-scrub:focus-visible .tp-ap-scrub-track,
  .tp-ap-scrub.is-dragging .tp-ap-scrub-track {
    height: 4.5px;
  }
  .tp-ap-scrub-fill {
    position: relative; height: 100%; width: 0%; min-width: 0; max-width: 100%;
    border-radius: inherit; background: #F8FAFC;
    transition: width 0.08s linear;
  }
  html[data-theme="light"] .tp-ap-scrub-fill {
    background: #0F172A;
  }
  .tp-ap-scrub.is-dragging .tp-ap-scrub-fill {
    transition: none;
  }
  .tp-ap-scrub-fill::after {
    content: ""; position: absolute; right: -5px; top: 50%;
    width: 10px; height: 10px; border-radius: 50%;
    background: #F8FAFC;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.45);
    opacity: 0;
    transform: translateY(-50%) scale(0.7);
    transition: opacity 0.14s ease, transform 0.14s ease;
    pointer-events: none;
  }
  html[data-theme="light"] .tp-ap-scrub-fill::after {
    background: #0F172A;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.25);
  }
  .tp-ap-scrub:hover .tp-ap-scrub-fill::after,
  .tp-ap-scrub:focus-visible .tp-ap-scrub-fill::after,
  .tp-ap-scrub.is-dragging .tp-ap-scrub-fill::after {
    opacity: 1;
    transform: translateY(-50%) scale(1);
  }

  /* Inline 曲目 N ⌄ Ghost Toggle Inside Header Row */
  .tp-ap-tracks-btn {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.26rem;
    height: 30px; padding: 0 0.62rem;
    border-radius: 8px; line-height: 1; white-space: nowrap; flex-shrink: 0;
    font-family: var(--tp-font-sans); font-size: 0.75rem; font-weight: 600;
    font-variant-numeric: tabular-nums;
    border: 1px solid var(--tp-border);
    background: transparent; color: var(--tp-ink-secondary); cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .tp-ap-tracks-btn:hover {
    background: rgba(255, 255, 255, 0.06); border-color: var(--tp-border-strong); color: var(--tp-ink);
  }
  .tp-ap-tracks-btn.is-active,
  .tp-ap-tracks-btn[aria-expanded="true"] {
    background: rgba(255, 255, 255, 0.08); border-color: var(--tp-border-strong); color: var(--tp-ink);
  }
  html[data-theme="light"] .tp-ap-tracks-btn {
    border-color: rgba(15, 23, 42, 0.12); color: var(--tp-ink-secondary);
  }
  html[data-theme="light"] .tp-ap-tracks-btn:hover,
  html[data-theme="light"] .tp-ap-tracks-btn.is-active,
  html[data-theme="light"] .tp-ap-tracks-btn[aria-expanded="true"] {
    background: rgba(15, 23, 42, 0.045); border-color: rgba(15, 23, 42, 0.18); color: var(--tp-ink);
  }

  /* Unified Hairline Tracklist (Zero Chunky Windows Scrollbar Arrows) */
  .tp-ap-tracklist {
    display: flex; flex-direction: column;
    max-height: 340px; overflow-y: auto;
    border-top: 1px solid var(--tp-border);
    scrollbar-width: thin;
    scrollbar-color: rgba(148, 163, 184, 0.35) transparent;
  }
  .tp-ap-tracklist::-webkit-scrollbar { width: 4px; height: 4px; }
  .tp-ap-tracklist::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
  .tp-ap-tracklist::-webkit-scrollbar-track { background: transparent; }
  .tp-ap-tracklist::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 999px; }
  .tp-ap-tracklist::-webkit-scrollbar-thumb:hover { background: rgba(148, 163, 184, 0.58); }

  .tp-ap-track-row {
    box-sizing: border-box; width: 100%; min-height: 40px;
    display: flex; align-items: center; gap: 0.65rem;
    padding: 0.5rem 0.88rem; border: none; border-bottom: 1px solid var(--tp-border); border-radius: 0;
    background: transparent; color: rgba(244, 244, 245, 0.82);
    font-family: var(--tp-font-sans); font-size: 0.82rem; line-height: 1.35;
    text-align: left; cursor: pointer;
    transition: background 0.13s ease, color 0.13s ease;
  }
  html[data-theme="light"] .tp-ap-track-row {
    color: var(--tp-ink-secondary);
  }
  .tp-ap-track-row:last-child {
    border-bottom: none;
  }
  .tp-ap-track-row:hover {
    background: rgba(255, 255, 255, 0.055); color: var(--tp-ink);
  }
  html[data-theme="light"] .tp-ap-track-row:hover {
    background: rgba(15, 23, 42, 0.032); color: var(--tp-ink);
  }
  .tp-ap-track-row.is-active {
    background: rgba(96, 165, 250, 0.10); color: var(--tp-ink); font-weight: 600;
  }
  html[data-theme="light"] .tp-ap-track-row.is-active {
    background: rgba(37, 99, 235, 0.065); color: var(--tp-ink); font-weight: 600;
  }
  .tp-ap-track-slot {
    width: 1.45rem; height: 14px; flex-shrink: 0;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .tp-ap-track-num {
    font-family: var(--tp-font-mono); font-size: 0.74rem; line-height: 1;
    font-variant-numeric: tabular-nums; color: rgba(212, 212, 216, 0.72);
  }
  html[data-theme="light"] .tp-ap-track-num {
    color: var(--tp-ink-muted);
  }
  .tp-ap-track-row.is-active .tp-ap-track-num {
    color: #60A5FA; font-weight: 600;
  }
  html[data-theme="light"] .tp-ap-track-row.is-active .tp-ap-track-num {
    color: #2563EB;
  }
  .tp-ap-eq {
    display: none; align-items: flex-end; justify-content: center;
    gap: 2px; width: 12px; height: 12px;
  }
  .tp-ap-eq i {
    display: block; width: 2px; height: 100%; border-radius: 1px;
    background: #60A5FA; transform-origin: bottom center;
    animation: tpApEqBar 0.78s ease-in-out infinite alternate;
  }
  html[data-theme="light"] .tp-ap-eq i {
    background: #2563EB;
  }
  .tp-ap-eq i:nth-child(1) { transform: scaleY(0.45); animation-delay: 0s; }
  .tp-ap-eq i:nth-child(2) { transform: scaleY(0.95); animation-delay: -0.26s; }
  .tp-ap-eq i:nth-child(3) { transform: scaleY(0.65); animation-delay: -0.52s; }
  .tp-audio-preview.is-playing .tp-ap-track-row.is-active .tp-ap-track-num {
    display: none;
  }
  .tp-audio-preview.is-playing .tp-ap-track-row.is-active .tp-ap-eq {
    display: inline-flex;
  }
  @keyframes tpApEqBar {
    0% { transform: scaleY(0.28); }
    50% { transform: scaleY(0.96); }
    100% { transform: scaleY(0.42); }
  }
  .tp-ap-track-name {
    flex: 1 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .tp-ap-track-dur {
    flex-shrink: 0; font-family: var(--tp-font-mono); font-size: 0.74rem;
    font-variant-numeric: tabular-nums; color: rgba(212, 212, 216, 0.76);
  }
  html[data-theme="light"] .tp-ap-track-dur {
    color: var(--tp-ink-muted);
  }

  /* Quiet Inset Footer Strip (Spotify / NetEase Links Only When Present) */
  .tp-audio-preview:not(.is-card-open) .tp-ap-footer {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.42rem;
  }
  .tp-audio-preview:not(.is-card-open) .tp-ap-embed-btn {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.28rem;
    height: var(--tp-ctrl-sm, 32px); padding: 0 0.74rem;
    border-radius: 999px; line-height: 1; white-space: nowrap;
    border: 1px solid var(--tp-border); background: transparent;
    color: var(--tp-ink-secondary); font-family: var(--tp-font-sans);
    font-size: 0.76rem; font-weight: 500; cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .tp-audio-preview:not(.is-card-open) .tp-ap-embed-btn:hover {
    background: var(--tp-bg-inset); border-color: var(--tp-border-strong); color: var(--tp-ink);
  }
  .tp-audio-preview.is-card-open .tp-ap-footer {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.85rem;
    padding: 8px 14px;
    border-top: 1px solid var(--tp-border);
    background: rgba(255, 255, 255, 0.025);
  }
  .tp-audio-preview.is-card-open .tp-ap-bar[hidden] ~ .tp-ap-footer {
    border-top: none;
  }
  html[data-theme="light"] .tp-audio-preview.is-card-open .tp-ap-footer {
    background: rgba(248, 250, 252, 0.88);
  }
  .tp-audio-preview.is-card-open .tp-ap-embed-btn {
    display: inline-flex; align-items: center; gap: 0.24rem;
    padding: 2px 0; border: none; background: transparent;
    color: rgba(212, 212, 216, 0.8); font-family: var(--tp-font-sans);
    font-size: 0.75rem; font-weight: 500; line-height: 1.25; white-space: nowrap;
    cursor: pointer; transition: color 0.14s ease;
  }
  html[data-theme="light"] .tp-audio-preview.is-card-open .tp-ap-embed-btn {
    color: var(--tp-ink-muted);
  }
  .tp-audio-preview.is-card-open .tp-ap-embed-btn:hover {
    color: var(--tp-ink);
  }
  .tp-audio-preview.is-card-open .tp-ap-embed-btn.is-active {
    color: var(--tp-accent); font-weight: 600;
  }

  /* On-Demand Official Embed Container Inside Unified Card */
  .tp-ap-embed-slot {
    width: 100%; max-width: 100%;
    border-top: 1px solid var(--tp-border);
    background: var(--tp-bg-inset);
    overflow: hidden;
  }
  .tp-ap-embed-slot iframe {
    display: block; width: 100%; border: 0;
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

  @media (prefers-reduced-motion: reduce) {
    .tp-ap-eq i,
    .tp-ap-spinner {
      animation: none !important;
    }
    .tp-ap-eq i:nth-child(1) { transform: scaleY(0.55); }
    .tp-ap-eq i:nth-child(2) { transform: scaleY(1); }
    .tp-ap-eq i:nth-child(3) { transform: scaleY(0.72); }
    .tp-ap-icon-btn,
    .tp-ap-scrub-track,
    .tp-ap-scrub-fill::after,
    .tp-ap-chevron {
      transition: none !important;
    }
  }

  @media (max-width: 768px) {
    .tp-audio-preview.is-surface-work {
      margin: 0.55rem 0 0.2rem; max-width: 100%;
    }
    .tp-ap-bar {
      padding: 0.64rem 0.74rem; gap: 0.64rem;
    }
    .tp-ap-track-caption {
      font-size: 0.84rem;
    }
    .tp-ap-time {
      font-size: 0.7rem;
    }
    .tp-ap-tracks-btn {
      padding: 0 0.52rem; font-size: 0.72rem;
    }
    .tp-ap-track-row {
      padding: 0.48rem 0.74rem; min-height: 38px; font-size: 0.8rem;
    }
  }
`;
