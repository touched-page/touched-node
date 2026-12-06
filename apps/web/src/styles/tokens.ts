export const TOKENS_CSS = `
  :root {
    color-scheme: dark;
    --tp-bg: #09090B; --tp-bg-elevated: #131317; --tp-bg-card: linear-gradient(180deg, #17171C 0%, #121216 100%); --tp-bg-solid: #131317; --tp-bg-inset: #1A1A20; --tp-bg-hover: #202027;
    --tp-surface-popover: rgba(20, 20, 25, 0.92);
    --tp-surface-glass: rgba(20, 20, 25, 0.88); --tp-liquid-rim: inset 0 1px 0 rgba(255, 255, 255, 0.1), inset 0 -1px 0 rgba(255, 255, 255, 0.04); --tp-liquid-shadow: 0 14px 36px rgba(0, 0, 0, 0.56); --tp-ink: #F4F4F5;
    --tp-ink-secondary: #A1A1AA; --tp-ink-muted: #787882; --tp-accent: #60A5FA; --tp-accent-hover: #93C5FD;
    --tp-accent-soft: rgba(96, 165, 250, 0.12); --tp-accent-border: rgba(96, 165, 250, 0.26); --tp-btn-solid-bg: linear-gradient(180deg, #3B82F6 0%, #2563EB 100%); --tp-btn-solid-hover: linear-gradient(180deg, #4F8FF7 0%, #2563EB 100%); --tp-btn-solid-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 2px 8px rgba(37, 99, 235, 0.32); --tp-rose-bg: rgba(225, 29, 72, 0.18); --tp-rose-ink: #FB7185; --tp-amber: #FBBF24;
    --tp-amber-soft: rgba(245, 158, 11, 0.16); --tp-emerald: #34D399; --tp-emerald-soft: rgba(16, 185, 129, 0.16); --tp-border: rgba(255, 255, 255, 0.085);
    --tp-border-strong: rgba(255, 255, 255, 0.14); --tp-poster-hairline: rgba(255, 255, 255, 0.09); --tp-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.075), 0 14px 36px rgba(0, 0, 0, 0.48); --tp-font-sans: "Inter", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "PingFang SC", "PingFang TC", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Pretendard", "Apple SD Gothic Neo", "Noto Sans SC", "Noto Sans TC", "Noto Sans JP", "Noto Sans KR", "Malgun Gothic", "Yu Gothic", "Microsoft YaHei", sans-serif; --tp-font-serif: var(--tp-font-sans);
    --tp-font-mono: "JetBrains Mono", "SFMono-Regular", Consolas, monospace; --np-cell-empty: #1A1A20; --np-cell-l1: #86EFAC; --np-cell-l2: #4ADE80;
    --np-cell-l3: #22C55E;
    --tp-ctrl-xs: 28px;
    --tp-ctrl-sm: 32px;
    --tp-ctrl-md: 36px;
    --tp-badge-h: 22px;
    --tp-safe-top: env(safe-area-inset-top, 0px);
    --tp-tier-5-bg: linear-gradient(135deg, #E11D48, #BE123C);
    --tp-tier-5-solid: #EF4444;
    --tp-tier-5-soft: rgba(239, 68, 68, 0.18);
    --tp-tier-5-border: rgba(248, 113, 113, 0.34);
    --tp-tier-5-ink: #FCA5A5;
    --tp-tier-5-badge-bg: rgba(239, 68, 68, 0.18);
    --tp-tier-5-badge-ink: #FCA5A5;
    --tp-tier-5-badge-border: rgba(248, 113, 113, 0.34);
    --tp-tier-4-bg: linear-gradient(135deg, #D97706, #B45309);
    --tp-tier-4-solid: #F59E0B;
    --tp-tier-4-soft: rgba(245, 158, 11, 0.18);
    --tp-tier-4-border: rgba(251, 191, 36, 0.32);
    --tp-tier-4-ink: #FCD34D;
    --tp-tier-4-badge-bg: rgba(245, 158, 11, 0.18);
    --tp-tier-4-badge-ink: #FCD34D;
    --tp-tier-4-badge-border: rgba(251, 191, 36, 0.32);
    --tp-tier-3-bg: linear-gradient(135deg, #059669, #047857);
    --tp-tier-3-solid: #10B981;
    --tp-tier-3-soft: rgba(16, 185, 129, 0.16);
    --tp-tier-3-border: rgba(52, 211, 153, 0.30);
    --tp-tier-3-ink: #6EE7B7;
    --tp-tier-3-badge-bg: rgba(16, 185, 129, 0.16);
    --tp-tier-3-badge-ink: #6EE7B7;
    --tp-tier-3-badge-border: rgba(52, 211, 153, 0.30);
    --tp-tier-2-bg: linear-gradient(135deg, #52525B, #3F3F46);
    --tp-tier-2-solid: #94A3B8;
    --tp-tier-2-soft: rgba(148, 163, 184, 0.16);
    --tp-tier-2-border: rgba(148, 163, 184, 0.30);
    --tp-tier-2-ink: #CBD5E1;
    --tp-tier-2-badge-bg: rgba(148, 163, 184, 0.16);
    --tp-tier-2-badge-ink: #CBD5E1;
    --tp-tier-2-badge-border: rgba(148, 163, 184, 0.30);
    --tp-tier-1-bg: linear-gradient(135deg, #9F1239, #881337);
    --tp-tier-1-solid: #F43F5E;
    --tp-tier-1-soft: rgba(244, 63, 94, 0.16);
    --tp-tier-1-border: rgba(251, 113, 133, 0.30);
    --tp-tier-1-ink: #FDA4AF;
    --tp-tier-1-badge-bg: rgba(244, 63, 94, 0.16);
    --tp-tier-1-badge-ink: #FDA4AF;
    --tp-tier-1-badge-border: rgba(251, 113, 133, 0.30);
  }

  html[data-theme="light"] {
    color-scheme: only light;
    --tp-bg: #F4F5F8; --tp-bg-elevated: rgba(255, 255, 255, 0.84); --tp-bg-card: rgba(255, 255, 255, 0.84); --tp-bg-solid: #FFFFFF; --tp-bg-inset: rgba(238, 241, 246, 0.82); --tp-bg-hover: rgba(238, 241, 246, 0.82);
    --tp-surface-popover: rgba(255, 255, 255, 0.96);
    --tp-surface-glass: linear-gradient(135deg, rgba(255, 255, 255, 0.82) 0%, rgba(255, 255, 255, 0.46) 50%, rgba(219, 234, 254, 0.54) 100%), rgba(255, 255, 255, 0.44); --tp-liquid-rim: inset 0 1.5px 1.5px rgba(255, 255, 255, 0.96), inset 0 -1px 1.5px rgba(59, 130, 246, 0.15), inset 1px 0 1px rgba(255, 255, 255, 0.78); --tp-liquid-shadow: 0 18px 40px -10px rgba(15, 23, 42, 0.16), 0 4px 14px rgba(59, 130, 246, 0.08); --tp-ink: #0F172A;
    --tp-ink-secondary: #475569; --tp-ink-muted: #64748B; --tp-accent: #3B82F6; --tp-accent-hover: #2563EB;
    --tp-accent-soft: rgba(59, 130, 246, 0.12); --tp-accent-border: rgba(59, 130, 246, 0.32); --tp-btn-solid-bg: #2563EB; --tp-btn-solid-hover: #1D4ED8; --tp-btn-solid-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 1px 2px rgba(0, 0, 0, 0.16); --tp-rose-bg: rgba(225, 29, 72, 0.1); --tp-rose-ink: #E11D48; --tp-amber: #D97706;
    --tp-amber-soft: #FEF3C7; --tp-emerald: #059669; --tp-emerald-soft: #ECFDF5; --tp-border: rgba(15, 23, 42, 0.08);
    --tp-border-strong: rgba(15, 23, 42, 0.16); --tp-poster-hairline: rgba(15, 23, 42, 0.09); --tp-shadow: 0 8px 24px -4px rgba(15, 23, 42, 0.06); --np-cell-empty: #E2E8F0;
    --tp-tier-5-solid: #E11D48; --tp-tier-5-soft: rgba(225, 29, 72, 0.09); --tp-tier-5-border: rgba(225, 29, 72, 0.32); --tp-tier-5-ink: #BE123C; --tp-tier-5-badge-bg: var(--tp-tier-5-bg); --tp-tier-5-badge-ink: #FFFFFF; --tp-tier-5-badge-border: rgba(255, 255, 255, 0.2);
    --tp-tier-4-solid: #D97706; --tp-tier-4-soft: rgba(217, 119, 6, 0.10); --tp-tier-4-border: rgba(217, 119, 6, 0.34); --tp-tier-4-ink: #B45309; --tp-tier-4-badge-bg: var(--tp-tier-4-bg); --tp-tier-4-badge-ink: #FFFFFF; --tp-tier-4-badge-border: rgba(255, 255, 255, 0.2);
    --tp-tier-3-solid: #059669; --tp-tier-3-soft: rgba(5, 150, 105, 0.09); --tp-tier-3-border: rgba(5, 150, 105, 0.32); --tp-tier-3-ink: #047857; --tp-tier-3-badge-bg: var(--tp-tier-3-bg); --tp-tier-3-badge-ink: #FFFFFF; --tp-tier-3-badge-border: rgba(255, 255, 255, 0.2);
    --tp-tier-2-bg: linear-gradient(135deg, #475569, #334155); --tp-tier-2-solid: #475569; --tp-tier-2-soft: rgba(71, 85, 105, 0.09); --tp-tier-2-border: rgba(71, 85, 105, 0.30); --tp-tier-2-ink: #334155; --tp-tier-2-badge-bg: var(--tp-tier-2-bg); --tp-tier-2-badge-ink: #FFFFFF; --tp-tier-2-badge-border: rgba(255, 255, 255, 0.2);
    --tp-tier-1-solid: #9F1239; --tp-tier-1-soft: rgba(159, 18, 57, 0.09); --tp-tier-1-border: rgba(159, 18, 57, 0.32); --tp-tier-1-ink: #881337; --tp-tier-1-badge-bg: var(--tp-tier-1-bg); --tp-tier-1-badge-ink: #FFFFFF; --tp-tier-1-badge-border: rgba(255, 255, 255, 0.2);
  }

  *, *::before, *::after { box-sizing: border-box; }

  html, body, a, button, input, select, textarea, summary, label, [role="button"], [tabindex] {
    -webkit-tap-highlight-color: transparent;
  }

  /* Hide native root browser scrollbar completely — replaced by in-page .tp-web-scrollbar */
  html,
  body {
    scrollbar-width: none;
    -ms-overflow-style: none;
  }

  html::-webkit-scrollbar,
  body::-webkit-scrollbar {
    width: 0 !important;
    height: 0 !important;
    display: none !important;
  }

  /* Built-in In-Page DOM Scrollbar (.tp-web-scrollbar) */
  .tp-web-scrollbar {
    position: fixed;
    top: 66px;
    bottom: 6px;
    right: 5px;
    width: 7px;
    z-index: 190;
    border-radius: 999px;
    pointer-events: auto;
    user-select: none;
    opacity: 0;
    transition: opacity 0.2s ease, width 0.15s ease;
  }

  .tp-web-scrollbar:not(.is-scrollable) {
    pointer-events: none;
  }

  .tp-web-scrollbar.is-scrollable {
    opacity: 0.72;
  }

  .tp-web-scrollbar:hover,
  .tp-web-scrollbar.is-dragging,
  .tp-web-scrollbar.is-scrolling {
    opacity: 1;
    width: 9px;
  }

  .tp-web-scrollbar-thumb {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    min-height: 36px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--tp-ink-muted) 42%, transparent);
    cursor: grab;
    transition: background 0.15s ease;
    will-change: transform, height;
  }

  .tp-web-scrollbar-thumb:hover,
  .tp-web-scrollbar.is-dragging .tp-web-scrollbar-thumb {
    background: color-mix(in srgb, var(--tp-ink-secondary) 68%, transparent);
    cursor: grabbing;
  }

  @media (max-width: 768px) {
    .tp-web-scrollbar {
      display: none !important;
    }
  }

  /* Inner scrollable panels — 6px recessed pill thumb, zero native OS arrow buttons */
  *::-webkit-scrollbar {
    width: 6px;
    height: 6px;
    background: transparent;
  }

  *::-webkit-scrollbar-button {
    display: none;
    width: 0;
    height: 0;
  }

  *::-webkit-scrollbar-corner {
    background: transparent;
  }

  *::-webkit-scrollbar-track {
    background: transparent;
    border-radius: 999px;
  }

  *::-webkit-scrollbar-thumb {
    background: color-mix(in srgb, var(--tp-ink-muted) 32%, transparent);
    border-radius: 999px;
    border: none;
  }

  *::-webkit-scrollbar-thumb:hover,
  *::-webkit-scrollbar-thumb:active {
    background: color-mix(in srgb, var(--tp-ink-secondary) 58%, transparent);
  }

  @supports not selector(::-webkit-scrollbar) {
    * {
      scrollbar-width: thin;
      scrollbar-color: color-mix(in srgb, var(--tp-ink-muted) 32%, transparent) transparent;
    }
    html,
    body {
      scrollbar-width: none;
    }
  }

  ::selection {
    background: var(--tp-accent-soft);
    color: var(--tp-ink);
  }

  body {
    margin: 0; background-color: var(--tp-bg);
    background-image: radial-gradient(560px 200px at 50% -60px, rgba(255, 255, 255, 0.035), transparent 70%);
    background-repeat: no-repeat; color: var(--tp-ink); font-family: var(--tp-font-sans);
    font-variant-numeric: tabular-nums; line-height: 1.6; -webkit-font-smoothing: antialiased; transition: background-color 0.2s ease, color 0.2s ease;
  }
  html[data-theme="light"] body {
    background-image: none;
  }

  button, input, select, textarea { font: inherit; }

  input[type="search"]::-webkit-search-cancel-button,
  input[type="search"]::-webkit-search-decoration,
  input[type="search"]::-webkit-search-results-button,
  input[type="search"]::-webkit-search-results-decoration {
    -webkit-appearance: none;
    appearance: none;
    display: none;
  }

  a { color: var(--tp-accent); text-decoration: none; transition: color 0.15s ease; }
  a:hover { color: var(--tp-accent-hover); text-decoration: none; }

  .tp-icon-btn, .pill.tp-icon-pill, .pn-btn-glass.tp-icon-btn, .emby-pill-btn.tp-icon-btn, .tp-btn-outline.tp-icon-btn {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center;
    width: var(--tp-ctrl-sm); height: var(--tp-ctrl-sm); min-width: var(--tp-ctrl-sm); padding: 0 !important;
    border-radius: 9px; flex-shrink: 0; font-family: inherit; line-height: 1; white-space: nowrap;
  }

  .tp-btn-ghost {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.38rem;
    height: var(--tp-ctrl-md); padding: 0 0.85rem; border-radius: 9px;
    background: transparent; border: 1px solid transparent; color: var(--tp-ink-secondary);
    font-family: inherit; font-size: 0.82rem; font-weight: 600; line-height: 1;
    white-space: nowrap; text-decoration: none; cursor: pointer; flex-shrink: 0;
    transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
  }
  .tp-btn-ghost:hover {
    background: var(--tp-bg-inset); color: var(--tp-ink);
  }
  .tp-btn-ghost:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 2px;
  }
  .tp-close-btn {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center;
    width: var(--tp-ctrl-sm); height: var(--tp-ctrl-sm); min-width: var(--tp-ctrl-sm);
    padding: 0 !important; border-radius: 8px;
    border: 1px solid transparent; background: transparent; color: var(--tp-ink-secondary);
    font-family: inherit; line-height: 1; white-space: nowrap; cursor: pointer; flex-shrink: 0;
    transition: background 0.14s ease, color 0.14s ease;
  }
  .tp-close-btn:hover {
    background: var(--tp-bg-inset); color: var(--tp-ink);
  }
  .tp-close-btn:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 2px;
  }
  .tp-close-btn.tp-ctrl-xs {
    width: var(--tp-ctrl-xs); height: var(--tp-ctrl-xs); min-width: var(--tp-ctrl-xs);
    border-radius: 7px;
  }

`;

export const RATING_OVERRIDES_CSS = `

  @supports selector(::-webkit-scrollbar) {
    .pn-sidebar-scroll,
    .pn-edit-main-scroll,
    .pn-edit-sidebar,
    .np-months-grid,
    pre.code-snippet,
    textarea {
      scrollbar-width: auto;
      scrollbar-color: auto;
    }
  }

  .rating-score[data-tier="5"] {
    background: var(--tp-tier-5-badge-bg) !important; color: var(--tp-tier-5-badge-ink) !important; border: 1px solid var(--tp-tier-5-badge-border) !important;
  }
  .rating-score[data-tier="4"] {
    background: var(--tp-tier-4-badge-bg) !important; color: var(--tp-tier-4-badge-ink) !important; border: 1px solid var(--tp-tier-4-badge-border) !important;
  }
  .rating-score[data-tier="3"] {
    background: var(--tp-tier-3-badge-bg) !important; color: var(--tp-tier-3-badge-ink) !important; border: 1px solid var(--tp-tier-3-badge-border) !important;
  }
  .rating-score[data-tier="2"] {
    background: var(--tp-tier-2-badge-bg) !important; color: var(--tp-tier-2-badge-ink) !important; border: 1px solid var(--tp-tier-2-badge-border) !important;
  }
  .rating-score[data-tier="1"] {
    background: var(--tp-tier-1-badge-bg) !important; color: var(--tp-tier-1-badge-ink) !important; border: 1px solid var(--tp-tier-1-badge-border) !important;
  }
`;
