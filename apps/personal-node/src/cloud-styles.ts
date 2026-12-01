export const CLOUD_BRIDGE_CSS = `
  .tp-cloud-shell,
  .tp-pn-discover-guide {
    --tp-cloud-glass-label: #B4C4DA;
    --tp-cloud-link: #93C5FD;
    --tp-cloud-link-hover: #BFDBFE;
  }
  html[data-theme="light"] .tp-cloud-shell,
  html[data-theme="light"] .tp-pn-discover-guide {
    --tp-cloud-glass-label: #475569;
    --tp-cloud-link: #1D4ED8;
    --tp-cloud-link-hover: #1E40AF;
  }
  .tp-cloud-shell {
    max-width: 820px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    padding-bottom: 3rem;
  }
  .tp-cloud-header-left {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.6rem;
  }
  .tp-cloud-header-title {
    margin: 0;
    font-size: 1.38rem;
    line-height: 1.25;
  }
  .tp-cloud-status-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--tp-ink-muted);
    margin-right: 0.32rem;
    flex-shrink: 0;
  }
  .tp-meta-status.is-ok .tp-cloud-status-dot {
    background: var(--tp-emerald);
    box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.22);
  }
  .tp-cloud-status-card {
    margin-bottom: 0;
    padding: 1.25rem 1.4rem;
    background: var(--tp-surface-glass);
    backdrop-filter: blur(22px);
    -webkit-backdrop-filter: blur(22px);
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  html[data-theme="light"] .tp-cloud-status-card {
    background: #FFFFFF;
    border-color: var(--tp-border-strong);
    box-shadow: 0 10px 28px -8px rgba(15, 23, 42, 0.08);
  }
  .tp-cloud-lead {
    margin: 0;
    font-size: 0.92rem;
    font-weight: 600;
    line-height: 1.55;
    color: var(--tp-ink);
  }
  .tp-cloud-sub {
    margin: 0.25rem 0 0;
    font-size: 0.84rem;
    line-height: 1.6;
    color: var(--tp-cloud-glass-label);
  }
  .tp-cloud-meta-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
    gap: 0.72rem 1.25rem;
  }
  .tp-cloud-meta-item {
    display: flex;
    flex-direction: column;
    gap: 0.18rem;
    min-width: 0;
  }
  .tp-cloud-meta-k {
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--tp-cloud-glass-label);
    line-height: 1.35;
  }
  .tp-cloud-meta-v {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--tp-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .tp-cloud-meta-v.is-mono {
    font-family: var(--tp-font-mono);
    font-size: 0.8rem;
  }
  .tp-cloud-meta-v a {
    color: var(--tp-cloud-link);
    text-decoration: none;
  }
  .tp-cloud-meta-v a:hover {
    color: var(--tp-cloud-link-hover);
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .tp-cloud-meta-v a:focus-visible,
  .tp-cloud-inline-link:focus-visible {
    outline: 2px solid var(--tp-accent);
    outline-offset: 2px;
    border-radius: 3px;
  }
  .tp-cloud-inline-link {
    color: var(--tp-cloud-link);
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: currentColor;
    text-underline-offset: 2px;
  }
  .tp-cloud-inline-link:hover {
    color: var(--tp-cloud-link-hover);
  }
  .tp-cloud-ext-icon {
    display: inline-block;
    vertical-align: -0.1em;
    margin-left: 0.16em;
  }
  .tp-cloud-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem;
    padding-top: 0.95rem;
    border-top: 1px solid var(--tp-border);
  }
  .tp-cloud-actions .tp-btn-solid,
  .tp-cloud-actions .tp-btn-outline,
  .tp-cloud-form-actions .tp-btn-solid,
  .tp-cloud-form-actions .tp-btn-outline,
  .tp-pn-discover-guide-actions .tp-btn-solid,
  .tp-pn-discover-guide-actions .tp-btn-outline {
    box-sizing: border-box;
    height: var(--tp-ctrl-md);
    min-height: var(--tp-ctrl-md);
    line-height: 1;
  }
  .tp-cloud-shell svg { flex-shrink: 0; }
  .tp-cloud-actions .tp-btn-solid:disabled,
  .tp-cloud-actions .tp-btn-outline:disabled { opacity: 0.65; cursor: wait; }
  .tp-cloud-sync-btn.is-syncing .tp-cloud-sync-icon { animation: tp-cloud-spin 0.85s linear infinite; }
  @keyframes tp-cloud-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) {
    .tp-cloud-sync-btn.is-syncing .tp-cloud-sync-icon { animation: none; }
  }
  .tp-cloud-feedback {
    margin: 0;
    padding: 0.65rem 0.88rem;
    border-radius: 10px;
    font-size: 0.82rem;
    font-weight: 600;
    line-height: 1.55;
    background: var(--tp-accent-soft);
    border: 1px solid rgba(59, 130, 246, 0.28);
    color: #93C5FD;
  }
  .tp-cloud-shell [hidden] { display: none !important; }
  .tp-cloud-feedback[hidden] { display: none !important; }
  .tp-cloud-feedback.is-ok {
    background: var(--tp-emerald-soft);
    border-color: rgba(16, 185, 129, 0.32);
    color: #6EE7B7;
  }
  .tp-cloud-feedback.is-err {
    background: var(--tp-rose-bg);
    border-color: rgba(244, 63, 94, 0.34);
    color: #FDA4AF;
  }
  html[data-theme="light"] .tp-cloud-feedback { color: #1D4ED8; }
  html[data-theme="light"] .tp-cloud-feedback.is-ok { color: #047857; }
  html[data-theme="light"] .tp-cloud-feedback.is-err { color: #BE123C; }
  .tp-cloud-form-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem;
    padding-top: 0.2rem;
  }
  .tp-cloud-field-hint {
    margin: 0;
    font-size: 0.78rem;
    line-height: 1.55;
    color: var(--tp-ink-secondary);
  }
  .tp-cloud-shell .tp-input {
    height: var(--tp-ctrl-md);
    border-radius: 9px;
    font-size: 0.85rem;
  }
  .tp-cloud-shell .tp-input::placeholder {
    color: #94A3B8;
    opacity: 1;
  }
  html[data-theme="light"] .tp-cloud-shell .tp-input {
    background: #FFFFFF;
    border-color: rgba(15, 23, 42, 0.24);
  }
  html[data-theme="light"] .tp-cloud-shell .tp-input::placeholder {
    color: #475569;
    opacity: 1;
  }
  html[data-theme="light"] .tp-cloud-shell .tp-input:focus { border-color: #2563EB; }
  html[data-theme="light"] .tp-cloud-shell .tp-btn-danger:hover {
    color: #BE123C;
    border-color: rgba(190, 18, 60, 0.42);
    background: rgba(225, 29, 72, 0.08);
  }
  .tp-cloud-key-head {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.45rem;
  }
  .tp-pn-discover-guide {
    margin-bottom: 1rem;
    padding: 1.35rem 1.45rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    background: var(--tp-surface-glass);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
  }
  html[data-theme="light"] .tp-pn-discover-guide {
    background: #FFFFFF;
    border-color: var(--tp-border-strong);
    box-shadow: 0 10px 28px -8px rgba(15, 23, 42, 0.08);
  }
  .tp-pn-discover-guide h1 {
    margin: 0;
    font-size: 1.22rem;
    line-height: 1.35;
    color: var(--tp-ink);
  }
  .tp-pn-discover-guide p {
    margin: 0;
    font-size: 0.86rem;
    line-height: 1.65;
    color: var(--tp-cloud-glass-label);
  }
  .tp-pn-discover-guide-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem;
    padding-top: 0.25rem;
  }
  @media (max-width: 680px) {
    .tp-cloud-shell { gap: 1.2rem; padding-bottom: 5.5rem; }
    .tp-cloud-status-card { padding: 1rem 1.05rem; }
    .tp-cloud-meta-grid { grid-template-columns: 1fr; gap: 0.55rem; }
    .tp-cloud-actions,
    .tp-cloud-form-actions,
    .tp-pn-discover-guide-actions { flex-direction: column; align-items: stretch; }
    .tp-cloud-actions > *,
    .tp-cloud-form-actions > *,
    .tp-pn-discover-guide-actions > * { width: 100%; }
  }
`;
