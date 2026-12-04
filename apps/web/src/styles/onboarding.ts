export const ONBOARDING_CSS = `
  /* First-Login Pseudonym Onboarding, Opt-In Consent Toggles, Linux.DO Ring & Public Binding Pills */
  :root { --tp-linuxdo-ring: rgba(255, 255, 255, 0.22); }
  html[data-theme="light"] { --tp-linuxdo-ring: rgba(15, 23, 42, 0.16); }
  .tp-linuxdo-logo { display: block; flex-shrink: 0; }
  .tp-oauth-btn-primary .tp-linuxdo-logo { --tp-linuxdo-ring: rgba(255, 255, 255, 0.42); }
  .tp-onboarding-shell {
    max-width: 468px; width: 100%; margin: 0 auto;
    display: flex; flex-direction: column; gap: 1.25rem; padding-bottom: 2.75rem;
  }
  .tp-onboarding-shell .tp-settings-header {
    flex-wrap: nowrap; align-items: center; gap: 0.75rem;
  }
  .tp-onboarding-heading {
    flex: 1; min-width: 0; margin: 0; font-size: clamp(1.14rem, 4.2vw, 1.38rem); line-height: 1.3;
  }
  .tp-onboarding-reassurance {
    display: flex; align-items: flex-start; gap: 0.72rem;
    padding: 0.9rem 1rem; border-radius: 14px;
    background: linear-gradient(155deg, rgba(96, 165, 250, 0.1) 0%, #131317 100%);
    border: 1px solid rgba(96, 165, 250, 0.26);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.075);
  }
  html[data-theme="light"] .tp-onboarding-reassurance {
    background: linear-gradient(155deg, rgba(59, 130, 246, 0.08) 0%, rgba(255, 255, 255, 0.92) 100%);
    border-color: rgba(37, 99, 235, 0.24);
  }
  .tp-onboarding-shield {
    width: 32px; height: 32px; border-radius: 10px; flex-shrink: 0;
    display: inline-flex; align-items: center; justify-content: center;
    background: rgba(59, 130, 246, 0.16); color: var(--tp-accent);
    border: 1px solid rgba(96, 165, 250, 0.28);
  }
  .tp-onboarding-reassurance-copy {
    display: flex; flex-direction: column; gap: 0.28rem; min-width: 0;
  }
  .tp-onboarding-provider-chip {
    display: inline-flex; align-items: center; gap: 0.35rem; align-self: flex-start;
    padding: 0.16rem 0.56rem; border-radius: 999px; margin-bottom: 0.15rem;
    font-size: 0.72rem; font-weight: 600; color: var(--tp-emerald);
    background: var(--tp-emerald-soft); border: 1px solid rgba(16, 185, 129, 0.28);
  }
  html[data-theme="light"] .tp-onboarding-provider-chip {
    color: #047857;
  }
  .tp-onboarding-reassurance-title {
    margin: 0; font-size: 0.86rem; font-weight: 700; color: var(--tp-ink); line-height: 1.4;
  }
  .tp-onboarding-reassurance-body {
    margin: 0; font-size: 0.8rem; line-height: 1.62; color: var(--tp-ink-secondary);
  }
  .tp-onboarding-form-bar {
    display: flex; align-items: center; justify-content: space-between; gap: 0.65rem; flex-wrap: wrap;
    padding-bottom: 0.5rem; border-bottom: 1px solid var(--tp-border);
  }
  .tp-onboarding-form-title {
    margin: 0; font-size: 0.88rem; font-weight: 700; color: var(--tp-ink);
  }
  .tp-handle-input-wrap {
    display: flex; align-items: center; width: 100%; border-radius: 8px;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset);
    transition: border-color 0.15s ease, box-shadow 0.15s ease; overflow: hidden;
  }
  .tp-handle-input-wrap:focus-within {
    border-color: var(--tp-accent); box-shadow: 0 0 0 3px var(--tp-accent-soft);
  }
  html[data-theme="light"] .tp-handle-input-wrap {
    background: #FFFFFF; border-color: rgba(15, 23, 42, 0.34);
  }
  .tp-handle-prefix {
    padding: 0 0.55rem 0 0.78rem; font-family: var(--tp-font-mono); font-size: 0.84rem;
    font-weight: 600; color: var(--tp-ink-muted); user-select: none; flex-shrink: 0;
  }
  .tp-handle-input-wrap > .tp-input {
    border: none !important; background: transparent !important; box-shadow: none !important;
    padding-left: 0 !important; flex: 1; min-width: 0;
  }
  .tp-field-hint {
    margin: 0; font-size: 0.74rem; line-height: 1.5; color: var(--tp-ink-muted);
  }
  .tp-onboarding-submit {
    width: 100%; height: 42px; font-size: 0.88rem; font-weight: 600; margin-top: 0.25rem;
  }

  /* Settings — Per-Binding & Blog Link Explicit Public Consent Controls */
  .tp-oauth-account-row {
    flex-direction: column; align-items: stretch; gap: 0.52rem; padding: 0.72rem 0;
  }
  .tp-oauth-account-top {
    box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.55rem; padding: 0 calc(0.65rem + 1px);
  }
  .tp-oauth-consent-bar {
    box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.5rem 0.75rem; padding: 0.42rem 0.65rem; border-radius: 9px;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border);
  }
  .tp-consent-toggle-btn {
    display: inline-flex; align-items: center; gap: 0.55rem; padding: 0;
    border: none; background: transparent; color: var(--tp-ink-secondary);
    font-family: var(--tp-font-sans); font-size: 0.79rem; font-weight: 500;
    cursor: pointer; text-align: left; line-height: 1.4;
  }
  .tp-consent-toggle-btn:hover { color: var(--tp-ink); }
  .tp-consent-toggle-btn:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 3px; border-radius: 6px;
  }
  .tp-consent-switch {
    position: relative; width: 32px; height: 18px; border-radius: 999px; flex-shrink: 0;
    background: var(--tp-border-strong); border: 1px solid var(--tp-border-strong);
    transition: background 0.16s ease, border-color 0.16s ease; display: inline-block;
  }
  .tp-consent-switch::after {
    content: ""; position: absolute; top: 1px; left: 1px; width: 14px; height: 14px;
    border-radius: 50%; background: #F8FAFC; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.28);
    transition: transform 0.16s ease;
  }
  .tp-consent-toggle-btn[aria-checked="true"] .tp-consent-switch,
  .tp-consent-check > input[type="checkbox"]:checked + .tp-consent-switch {
    background: var(--tp-accent); border-color: var(--tp-accent);
  }
  .tp-consent-toggle-btn[aria-checked="true"] .tp-consent-switch::after,
  .tp-consent-check > input[type="checkbox"]:checked + .tp-consent-switch::after {
    transform: translateX(14px);
  }
  .tp-consent-check {
    position: relative; display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.6rem;
    padding: 0.45rem 0.68rem; border-radius: 9px; margin-top: 0.15rem;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border);
    cursor: pointer; user-select: none;
  }
  .tp-consent-check > input[type="checkbox"] {
    position: absolute; opacity: 0; width: 1px; height: 1px; pointer-events: none;
  }
  .tp-consent-check:has(input[type="checkbox"]:focus-visible) {
    outline: 2px solid var(--tp-accent); outline-offset: 2px;
  }
  .tp-consent-copy {
    font-size: 0.79rem; font-weight: 500; color: var(--tp-ink-secondary); flex: 1; min-width: 140px;
  }
  .tp-consent-check:hover .tp-consent-copy { color: var(--tp-ink); }
  .tp-oauth-privacy-footnote {
    margin: 0.15rem 0 0; font-size: 0.75rem; line-height: 1.5; color: var(--tp-ink-muted);
  }

  /* Profile (/@handle) — Quiet Inline Ghost Public Links (Zero Bordered Capsules) */
  .np-public-links {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.22rem 0.72rem;
    margin: 0; line-height: 1.4;
  }
  .np-binding-pill {
    display: inline-flex; align-items: center; gap: 0.26rem;
    max-width: 100%; padding: 0.06rem 0; border-radius: 4px;
    border: none; background: transparent;
    color: var(--tp-ink-secondary); font-size: 0.76rem; font-weight: 500;
    text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    transition: color 0.14s ease;
  }
  .np-binding-pill svg { flex-shrink: 0; color: var(--tp-ink-muted); transition: color 0.14s ease; }
  .np-binding-pill:hover { color: var(--tp-accent); }
  .np-binding-pill:hover svg { color: var(--tp-accent); }
  .np-binding-provider { color: var(--tp-ink-muted); font-weight: 500; }
  .np-binding-handle { font-family: var(--tp-font-mono); color: var(--tp-ink-secondary); font-size: 0.76rem; }
  .np-binding-pill:hover .np-binding-provider,
  .np-binding-pill:hover .np-binding-handle { color: var(--tp-accent); }
  .np-binding-pill.np-profile-blog { margin-top: 0; color: var(--tp-ink-secondary); font-weight: 500; }
  .np-binding-pill.np-profile-blog:hover { color: var(--tp-accent); }

  @media (max-width: 680px) {
    .tp-onboarding-shell { gap: 1rem; padding-bottom: 5.5rem; }
    .tp-oauth-account-top { padding: 0 calc(0.6rem + 1px); }
    .tp-oauth-consent-bar { padding: 0.48rem 0.6rem; }
  }
`;
