export const GUARDRAILS_CSS = `
  /* Quiet Low-Contrast Site Footer (Cleared Above Mobile Floating Dock, Hidden on PC Library Workbench) */
  body:has(> .tp-site-footer) .page-container {
    padding-bottom: 2.1rem;
  }
  .tp-site-footer {
    max-width: 1380px;
    margin: 0 auto;
    padding: 0 2rem 2.25rem;
    box-sizing: border-box;
  }
  .tp-site-footer-inner {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.45rem;
    padding-top: 1.05rem;
    border-top: 1px solid var(--tp-border);
    font-size: 0.76rem;
    line-height: 1.4;
    color: var(--tp-ink-muted);
  }
  .tp-site-footer-brand {
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--tp-ink-muted);
  }
  .tp-site-footer-sep {
    opacity: 0.55;
  }
  .tp-site-footer-link {
    color: var(--tp-ink-muted);
    text-decoration: none;
    transition: color 0.15s ease;
  }
  .tp-site-footer-link:hover {
    color: var(--tp-ink-secondary);
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  html[data-theme="light"] .tp-site-footer-inner {
    border-top-color: var(--tp-border);
    color: #64748B;
  }
  html[data-theme="light"] .tp-site-footer-brand,
  html[data-theme="light"] .tp-site-footer-link {
    color: #64748B;
  }
  html[data-theme="light"] .tp-site-footer-link:hover {
    color: #0F172A;
  }
  @media (min-width: 769px) {
    body {
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
    }
    body > main.page-container {
      flex: 1 0 auto;
      width: 100%;
    }
    .tp-site-footer {
      width: 100%;
      flex-shrink: 0;
    }
    body:has([data-tab-panel="library"]:not([style*="display: none"]):not([style*="display:none"])) > .tp-site-footer {
      display: none;
    }
  }
  @media (max-width: 768px) {
    body:has(> .tp-site-footer) .page-container,
    body:has(> .tp-site-footer) .page-container:has(.np-profile-layout) {
      padding-bottom: calc(6.2rem + env(safe-area-inset-bottom, 0px));
    }
    body:has(> .tp-site-footer) .tp-settings-shell {
      padding-bottom: 1.5rem;
    }
    .tp-site-footer {
      display: none !important;
    }
  }

  /* /guidelines Editorial Page (Light & Dark Clean Glass Skin) */
  .tp-guidelines-shell {
    max-width: 780px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 1.15rem;
  }
  .tp-guidelines-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.65rem;
  }
  .tp-guidelines-back {
    display: inline-flex;
    align-items: center;
    gap: 0.36rem;
    height: var(--tp-ctrl-sm, 32px);
    padding: 0 0.72rem;
    border-radius: 9px;
    border: 1px solid var(--tp-border);
    background: var(--tp-bg-elevated);
    color: var(--tp-ink-secondary);
    font-size: 0.8rem;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    text-decoration: none;
    transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
  }
  .tp-guidelines-back:hover {
    border-color: var(--tp-border-strong);
    color: var(--tp-ink);
    background: var(--tp-bg-inset);
  }
  html[data-theme="light"] .tp-guidelines-back {
    background: #FFFFFF;
    border-color: var(--tp-border-strong);
    color: #475569;
  }
  html[data-theme="light"] .tp-guidelines-back:hover {
    background: #F1F5F9;
    color: #0F172A;
  }
  .tp-guidelines-hero {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    padding-bottom: 0.9rem;
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-guidelines-title {
    margin: 0;
    font-size: 1.68rem;
    font-weight: 750;
    letter-spacing: -0.025em;
    line-height: 1.28;
    color: var(--tp-ink);
  }
  .tp-guidelines-lead {
    margin: 0;
    font-size: 0.92rem;
    line-height: 1.65;
    color: var(--tp-ink-secondary);
  }
  .tp-guidelines-card {
    background: var(--tp-bg-card);
    border: 1px solid var(--tp-border);
    border-radius: 18px;
    padding: 1.35rem 1.55rem;
    box-shadow: var(--tp-shadow);
    display: flex;
    flex-direction: column;
  }
  html[data-theme="light"] .tp-guidelines-card {
    background: rgba(255, 255, 255, 0.92);
    border-color: var(--tp-border);
    box-shadow: 0 10px 28px -8px rgba(15, 23, 42, 0.08);
  }
  .tp-guidelines-section {
    padding: 1.15rem 0;
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-guidelines-section:first-child {
    padding-top: 0;
  }
  .tp-guidelines-section:last-child {
    padding-bottom: 0;
    border-bottom: none;
  }
  .tp-guidelines-sec-title {
    margin: 0 0 0.62rem;
    font-size: 1.04rem;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: var(--tp-ink);
  }
  .tp-guidelines-list {
    margin: 0;
    padding-left: 1.18rem;
    display: flex;
    flex-direction: column;
    gap: 0.46rem;
    font-size: 0.9rem;
    line-height: 1.68;
    color: var(--tp-ink-secondary);
  }
  .tp-guidelines-list li {
    padding-left: 0.12rem;
  }
  .tp-guidelines-contact-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem 0.75rem;
    margin-bottom: 0.68rem;
    padding: 0.62rem 0.85rem;
    border-radius: 10px;
    background: var(--tp-bg-inset);
  }
  html[data-theme="light"] .tp-guidelines-contact-row {
    background: #F1F5F9;
  }
  .tp-guidelines-contact-label {
    font-size: 0.82rem;
    font-weight: 600;
    color: var(--tp-ink-secondary);
  }
  .tp-guidelines-contact-email {
    font-family: var(--tp-font-mono);
    font-size: 0.84rem;
    font-weight: 600;
    color: var(--tp-accent);
    text-decoration: none;
    word-break: break-all;
  }
  .tp-guidelines-contact-email:hover {
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  html[data-theme="light"] .tp-guidelines-contact-email {
    color: #1D4ED8;
  }
  .tp-guidelines-note {
    margin: 0.35rem 0 0;
    font-size: 0.88rem;
    line-height: 1.66;
    color: var(--tp-ink-secondary);
  }
  @media (max-width: 768px) {
    .tp-guidelines-title { font-size: 1.38rem; }
    .tp-guidelines-card { padding: 1.05rem 1.05rem; border-radius: 16px; }
    .tp-guidelines-list { font-size: 0.87rem; }
    body:has([data-docs-workdb-page]) .site-header {
      display: none !important;
    }
    body:has([data-docs-workdb-page]) .page-container {
      padding-bottom: 2.25rem;
    }
  }

  /* Hairline Separator & Quiet Report Action inside Card (...) Popover */
  .tp-mute-menu-sep {
    height: 1px;
    margin: 0.22rem 0.35rem;
    background: var(--tp-border);
  }
  .tp-mute-menu-item.tp-report-menu-item {
    color: var(--tp-ink-secondary);
  }
  .tp-mute-menu-item.tp-report-menu-item:hover {
    color: var(--tp-ink);
  }
  html[data-theme="light"] .tp-mute-menu-item.tp-report-menu-item {
    color: #475569;
  }
  html[data-theme="light"] .tp-mute-menu-item.tp-report-menu-item:hover {
    color: #0F172A;
  }

  /* Shared Quiet Report <dialog> (Light & Dark Clean Glass Skin) */
  .tp-report-dialog {
    width: min(460px, 92vw);
    max-height: min(86vh, 620px);
    padding: 1.15rem 1.25rem;
    border-radius: 18px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-surface-popover);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    color: var(--tp-ink);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 24px 56px -12px rgba(0, 0, 0, 0.72);
    overflow-y: auto;
    box-sizing: border-box;
  }
  .tp-report-dialog::backdrop {
    background: rgba(0, 0, 0, 0.64);
    backdrop-filter: blur(6px);
  }
  html[data-theme="light"] .tp-report-dialog {
    background: rgba(255, 255, 255, 0.98);
    border-color: var(--tp-border-strong);
    color: #0F172A;
    box-shadow: 0 20px 48px -12px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(15, 23, 42, 0.05);
  }
  html[data-theme="light"] .tp-report-dialog::backdrop {
    background: rgba(15, 23, 42, 0.28);
  }
  .tp-report-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 0.7rem;
  }
  .tp-report-head .tp-close-btn {
    border: 0;
    background: transparent;
    color: var(--tp-ink-secondary);
    box-shadow: none;
  }
  .tp-report-head .tp-close-btn:hover {
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
  }
  html[data-theme="light"] .tp-report-head .tp-close-btn {
    color: #64748B;
  }
  html[data-theme="light"] .tp-report-head .tp-close-btn:hover {
    background: rgba(15, 23, 42, 0.06);
    color: #0F172A;
  }
  .tp-report-title {
    margin: 0;
    font-size: 1.04rem;
    font-weight: 700;
    line-height: 1.3;
    color: var(--tp-ink);
  }
  .tp-report-target-chip {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    margin: 0 0 0.85rem;
    padding: 0.24rem 0.62rem;
    border-radius: 8px;
    background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary);
    font-size: 0.79rem;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tp-report-target-chip[hidden] { display: none !important; }
  html[data-theme="light"] .tp-report-target-chip {
    background: #F1F5F9;
    color: #334155;
  }
  .tp-report-form {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
  }
  .tp-report-fieldset {
    border: 0;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.48rem;
  }
  .tp-report-label {
    font-size: 0.8rem;
    font-weight: 650;
    color: var(--tp-ink-secondary);
  }
  .tp-report-reasons {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.45rem;
  }
  .tp-report-reason-pill {
    box-sizing: border-box;
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--tp-ctrl-md, 36px);
    padding: 0 0.72rem;
    border-radius: 10px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary);
    font-size: 0.82rem;
    font-weight: 600;
    line-height: 1;
    cursor: pointer;
    user-select: none;
    transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
  }
  .tp-report-reason-pill input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }
  .tp-report-reason-pill:hover {
    border-color: var(--tp-accent);
    color: var(--tp-ink);
  }
  .tp-report-reason-pill:has(input:checked) {
    border-color: var(--tp-accent);
    background: var(--tp-accent-soft);
    color: var(--tp-accent);
  }
  html[data-theme="light"] .tp-report-reason-pill {
    background: #F8FAFC;
    border-color: var(--tp-border-strong);
    color: #475569;
  }
  html[data-theme="light"] .tp-report-reason-pill:has(input:checked) {
    background: rgba(59, 130, 246, 0.12);
    border-color: #2563EB;
    color: #1D4ED8;
  }
  .tp-report-detail-wrap {
    display: flex;
    flex-direction: column;
    gap: 0.36rem;
  }
  .tp-report-detail-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .tp-report-counter {
    font-family: var(--tp-font-mono);
    font-size: 0.72rem;
    color: var(--tp-ink-muted);
  }
  .tp-report-textarea {
    width: 100%;
    min-height: 82px;
    padding: 0.62rem 0.78rem;
    border-radius: 10px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
    font-family: var(--tp-font-sans);
    font-size: 0.84rem;
    line-height: 1.5;
    resize: vertical;
    box-sizing: border-box;
    outline: none;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .tp-report-textarea::placeholder {
    color: var(--tp-ink-muted);
  }
  .tp-report-textarea:focus {
    border-color: var(--tp-accent);
    box-shadow: 0 0 0 3px var(--tp-accent-soft);
  }
  html[data-theme="light"] .tp-report-textarea {
    background: #FFFFFF;
    color: #0F172A;
    border-color: rgba(15, 23, 42, 0.18);
  }
  .tp-report-error {
    margin: 0;
    padding: 0.48rem 0.7rem;
    border-radius: 8px;
    background: var(--tp-rose-bg);
    color: var(--tp-rose-ink);
    font-size: 0.79rem;
    font-weight: 600;
  }
  .tp-report-error[hidden] { display: none !important; }
  html[data-theme="light"] .tp-report-error {
    color: #BE123C;
  }
  .tp-report-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.5rem;
    padding-top: 0.15rem;
  }
  .tp-report-actions .tp-btn-outline,
  .tp-report-actions .pn-btn-primary {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--tp-ctrl-md, 36px);
    padding: 0 0.95rem;
    border-radius: 10px;
    font-size: 0.82rem;
    font-weight: 650;
    line-height: 1;
    white-space: nowrap;
  }
`;
