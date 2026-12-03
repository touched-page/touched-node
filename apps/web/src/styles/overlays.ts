export const OVERLAYS_CSS = `
  /* Opt-in mobile sheet. Keep geometry together, after the dialog skins. */
  @media (max-width: 768px) {
    dialog.pn-mob-dialog {
      position: fixed;
      inset: auto 0 0 0;
      box-sizing: border-box;
      width: 100%;
      max-width: 100vw;
      margin: 0;
      border-radius: 20px 20px 0 0;
      border-left: 0;
      border-right: 0;
      border-bottom: 0;
      padding-bottom: calc(1.25rem + env(safe-area-inset-bottom, 0px));
    }
  }
  @media (max-width: 768px) and (prefers-reduced-motion: no-preference) {
    dialog.pn-mob-dialog { animation: mobSheetUp 0.26s cubic-bezier(0.22, 1, 0.36, 1); }
  }

  /* Unified Restrained Global Toast (Light & Dark, Safe Above Mobile Dock) */
  .tp-global-toast {
    position: fixed;
    margin: 0;
    inset: auto auto 24px 50%;
    transform: translateX(-50%) translateY(8px);
    z-index: 460;
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    max-width: min(460px, calc(100vw - 24px));
    padding: 0.56rem 0.92rem;
    border-radius: 999px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-surface-popover);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 16px 38px -10px rgba(0, 0, 0, 0.66);
    color: var(--tp-ink);
    font-family: var(--tp-font-sans);
    font-size: 0.82rem;
    font-weight: 600;
    line-height: 1.35;
    opacity: 0;
    pointer-events: auto;
    transition: opacity 0.18s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .tp-global-toast::backdrop { display: none; }
  .tp-global-toast[hidden] { display: none !important; }
  .tp-global-toast.is-visible {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
  html[data-theme="light"] .tp-global-toast {
    background: rgba(255, 255, 255, 0.96);
    border-color: var(--tp-border-strong);
    box-shadow: 0 14px 32px -10px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(15, 23, 42, 0.05);
  }
  .tp-global-toast-dot {
    width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0;
    background: var(--tp-emerald);
  }
  .tp-global-toast.is-error {
    border-color: rgba(244, 63, 94, 0.42);
  }
  .tp-global-toast.is-error .tp-global-toast-dot {
    background: #F43F5E;
  }
  .tp-global-toast-msg {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tp-global-toast-action {
    flex-shrink: 0;
    color: var(--tp-accent);
    font-weight: 700;
    text-decoration: none;
    white-space: nowrap;
    padding-left: 0.35rem;
    border-left: 1px solid var(--tp-border);
  }
  .tp-global-toast-action[hidden] { display: none !important; }
  .tp-global-toast-action:hover { text-decoration: underline; text-underline-offset: 2px; }
  html[data-theme="light"] .tp-global-toast-action { color: #1D4ED8; }
  @media (max-width: 768px) {
    .tp-global-toast {
      inset: auto auto calc(76px + env(safe-area-inset-bottom, 0px)) 50%;
      max-width: calc(100vw - 24px);
      padding: 0.52rem 0.82rem;
      font-size: 0.79rem;
    }
  }

  /* Shared Floating Glass Hover Info Card across ALL 3 Desktop Tier Views (#tp-tier-hover-card) */
  .tp-tm-hover-card {
    position: fixed;
    z-index: 435;
    max-width: 280px;
    min-width: 184px;
    padding: 0.72rem 0.84rem;
    border-radius: 13px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(20, 20, 25, 0.94);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 18px 40px -10px rgba(0, 0, 0, 0.68);
    color: var(--tp-ink);
    pointer-events: none;
    box-sizing: border-box;
    opacity: 0;
    transform: translateY(4px);
    transition: opacity 0.14s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .tp-tm-hover-card[hidden] { display: none !important; }
  .tp-tm-hover-card.is-visible {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
  html[data-theme="light"] .tp-tm-hover-card {
    background: rgba(255, 255, 255, 0.96);
    border-color: rgba(15, 23, 42, 0.12);
    box-shadow: 0 14px 34px -10px rgba(15, 23, 42, 0.2), 0 2px 6px rgba(15, 23, 42, 0.06);
  }
  .tp-tm-hover-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .tp-tm-hover-title {
    font-size: 0.84rem;
    font-weight: 700;
    line-height: 1.32;
    color: var(--tp-ink);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    word-break: break-word;
  }
  .tp-tm-hover-tier {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1.75rem;
    height: 20px;
    padding: 0 0.44rem;
    border-radius: 6px;
    font-size: 0.67rem;
    font-weight: 800;
    line-height: 1;
    white-space: nowrap;
    color: var(--tp-tier-5-badge-ink);
    background: var(--tp-tier-5-badge-bg);
    border: 1px solid var(--tp-tier-5-badge-border);
  }
  .tp-tm-hover-tier[data-tier="4"] { background: var(--tp-tier-4-badge-bg); color: var(--tp-tier-4-badge-ink); border-color: var(--tp-tier-4-badge-border); }
  .tp-tm-hover-tier[data-tier="3"] { background: var(--tp-tier-3-badge-bg); color: var(--tp-tier-3-badge-ink); border-color: var(--tp-tier-3-badge-border); }
  .tp-tm-hover-tier[data-tier="2"] { background: var(--tp-tier-2-badge-bg); color: var(--tp-tier-2-badge-ink); border-color: var(--tp-tier-2-badge-border); }
  .tp-tm-hover-tier[data-tier="1"] { background: var(--tp-tier-1-badge-bg); color: var(--tp-tier-1-badge-ink); border-color: var(--tp-tier-1-badge-border); }
  .tp-tm-hover-tier[data-tier="ready"] {
    background: var(--tp-accent-soft);
    color: var(--tp-accent);
    border-color: var(--tp-accent-border);
  }
  .tp-tm-hover-meta-row {
    margin-top: 0.34rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.28rem 0.42rem;
    font-size: 0.72rem;
    line-height: 1.4;
    color: var(--tp-ink-muted);
    word-break: break-word;
  }
  .tp-tm-hover-meta-row[hidden],
  .tp-tm-hover-meta[hidden],
  .tp-tm-hover-status[hidden] { display: none !important; }
  .tp-tm-hover-status {
    display: inline-flex;
    align-items: center;
    height: 18px;
    padding: 0 0.38rem;
    border-radius: 5px;
    border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary);
    font-size: 0.67rem;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
  }
  .tp-tm-hover-quote {
    margin: 0.46rem 0 0;
    padding-top: 0.44rem;
    border-top: 1px solid var(--tp-border);
    font-size: 0.78rem;
    line-height: 1.52;
    color: var(--tp-ink-secondary);
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
    word-break: break-word;
  }
  .tp-tm-hover-quote[hidden] { display: none !important; }

  /* Full-Site AJAX Follow Buttons & Subtle Unfollow Hover Affordance */
  .tp-follow-ajax-form {
    display: inline-flex;
    align-items: center;
    margin: 0;
    flex-shrink: 0;
  }
  .tp-follow-btn {
    min-width: 4.5rem;
  }
  .tp-follow-btn[data-following="true"]:hover,
  .tp-inline-sub-btn[data-following="true"]:hover {
    background: var(--tp-rose-bg) !important;
    border-color: rgba(244, 63, 94, 0.36) !important;
    color: var(--tp-rose-ink) !important;
  }
  html[data-theme="light"] .tp-follow-btn[data-following="true"]:hover,
  html[data-theme="light"] .tp-inline-sub-btn[data-following="true"]:hover {
    color: #BE123C !important;
  }
  .tp-follow-btn[data-following="true"]:hover .tp-follow-btn-text,
  .tp-inline-sub-btn[data-following="true"]:hover [data-sub-label],
  .tp-inline-sub-btn[data-following="true"]:hover [data-sub-icon] {
    display: none;
  }
  .tp-follow-btn[data-following="true"]:hover::after,
  .tp-inline-sub-btn[data-following="true"]:hover::after {
    content: attr(data-unfollow-label);
  }
  .tp-follow-btn:disabled {
    opacity: 0.6;
    cursor: wait;
  }
`;
