export const CONTENT_SETTINGS_CSS = `  .code-header-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; margin-bottom: 0.5rem; }
  .copy-btn {
    display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.34rem 0.85rem;
    border-radius: 8px; font-size: 0.78rem; font-weight: 600; border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-inset); color: var(--tp-ink); cursor: pointer;
  }
  pre.code-snippet {
    margin: 0.45rem 0 0; padding: 0.85rem 1rem; background: #131317; color: #E4E4E7;
    border: 1px solid var(--tp-border);
    border-radius: 10px; font-family: var(--tp-font-mono); font-size: 0.78rem; overflow-x: auto; max-width: 100%; box-sizing: border-box;
    scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.2) transparent; line-height: 1.5;
  }
  html[data-theme="light"] pre.code-snippet {
    background: var(--tp-bg-inset); color: var(--tp-ink); border: 1px solid var(--tp-border-strong);
  }
  .tp-studio-preview-col { min-width: 0; max-width: 100%; padding: 0.25rem 0; }
  .tp-studio-card-stage { margin-bottom: 1.15rem; min-width: 0; max-width: 100%; }
  .tp-studio-card-stage .work-card { max-width: 100%; box-sizing: border-box; }
  .tp-studio-card-stage .work-card .source-link { color: var(--tp-ink-secondary); }
  @media (max-width: 768px) {
    .tp-studio-card-stage .work-card { grid-template-columns: 72px minmax(0, 1fr); gap: 0.75rem; padding: 0.85rem 0.9rem; }
    .tp-studio-card-stage .work-card .cover-wrap { width: 72px; height: 104px; }
    .tp-studio-card-stage .work-card .footer-row { flex-wrap: wrap; gap: 0.35rem; }
  }
  details.shelf-preview-details { margin-top: 0.75rem; border: 1px solid var(--tp-border); border-radius: 14px; background: var(--tp-bg-elevated); padding: 0.85rem 1.1rem; }
  details.shelf-preview-details > summary { cursor: pointer; font-size: 0.84rem; font-weight: 600; color: var(--tp-ink-secondary); user-select: none; }

  .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }

  .tp-form-label {
    display: flex; flex-direction: column; gap: 0.38rem; font-size: 0.8rem;
    font-weight: 600; color: var(--tp-ink-secondary); min-width: 0;
  }
  .tp-input, .tp-textarea, .pn-modal-input, .pn-modal-textarea {
    width: 100%; height: 38px; padding: 0 0.8rem; line-height: 1.2; border-radius: 10px;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset);
    color: var(--tp-ink); font-family: var(--tp-font-sans); font-size: 0.86rem;
    transition: border-color 0.15s ease, box-shadow 0.15s ease; outline: none; box-sizing: border-box;
  }
  .tp-textarea, .pn-modal-textarea {
    height: auto; padding: 0.58rem 0.8rem; resize: vertical; line-height: 1.65;
  }
  .tp-input:focus, .tp-textarea:focus, .pn-modal-input:focus, .pn-modal-textarea:focus {
    border-color: var(--tp-accent); box-shadow: 0 0 0 3px var(--tp-accent-soft);
  }
  .tp-custom-select-form,
  .tp-form-label > .tp-custom-select,
  .pn-modal-field > .tp-custom-select {
    width: 100%; display: flex; flex: 1;
  }
  .tp-custom-select-form .tp-select-trigger,
  .tp-form-label > .tp-custom-select .tp-select-trigger,
  .pn-modal-field > .tp-custom-select .tp-select-trigger {
    height: 38px; padding: 0 0.8rem; border-radius: 10px; font-size: 0.86rem;
  }
  .tp-custom-select-form .tp-select-popover,
  .tp-form-label > .tp-custom-select .tp-select-popover,
  .pn-modal-field > .tp-custom-select .tp-select-popover {
    width: 100%; min-width: 0; max-width: 100%; left: 0; right: 0; box-sizing: border-box;
  }

  /* Linear / GitHub / Apple System Settings Clean Hairline Row Architecture */
  .tp-settings-shell {
    max-width: 1020px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.85rem; padding-bottom: 2.5rem;
  }
  .tp-auth-shell {
    max-width: 440px; width: 100%; margin: 0 auto; display: flex; flex-direction: column; gap: 1.45rem; padding-bottom: 2.5rem;
  }
  .tp-settings-header {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.75rem; padding-bottom: 0.85rem; border-bottom: 1px solid var(--tp-border);
  }
  .tp-settings-header-links {
    display: inline-flex; align-items: center; gap: 0.5rem; font-size: 0.84rem;
  }
  .tp-link-muted {
    color: var(--tp-ink-secondary); text-decoration: none; font-weight: 500; transition: color 0.15s ease;
  }
  .tp-link-muted:hover {
    color: var(--tp-ink);
  }
  .tp-sep {
    color: var(--tp-ink-muted); user-select: none;
  }
  .tp-settings-toast {
    margin: 0; padding: 0.6rem 0.88rem; border-radius: 8px;
    background: var(--tp-accent-soft); border: 1px solid rgba(59, 130, 246, 0.28);
    color: var(--tp-accent); font-size: 0.82rem; font-weight: 600; line-height: 1.5; white-space: normal;
  }
  html[data-theme="light"] .tp-settings-toast {
    color: #1D4ED8;
  }
  .tp-settings-toast.is-error {
    background: var(--tp-rose-bg); border-color: rgba(244, 63, 94, 0.34); color: var(--tp-rose-ink);
  }
  html[data-theme="light"] .tp-settings-toast.is-error {
    color: #BE123C;
  }
  .tp-settings-group {
    display: flex; flex-direction: column; margin: 0; background: transparent; border: none; padding: 0;
  }
  .tp-sec-bar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.75rem; padding-bottom: 0.65rem; border-bottom: 1px solid var(--tp-border-strong);
  }
  .tp-sec-title {
    margin: 0; font-family: var(--tp-font-sans); font-size: 1rem; font-weight: 700;
    letter-spacing: -0.01em; color: var(--tp-ink);
  }
  .tp-sec-actions {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.5rem;
  }
  .tp-setting-row {
    display: grid; grid-template-columns: 176px minmax(0, 1fr); gap: 1.25rem;
    align-items: start; padding: 1rem 0; border-bottom: 1px solid var(--tp-border);
  }
  .tp-setting-label {
    font-size: 0.82rem; font-weight: 600; color: var(--tp-ink-secondary);
    padding-top: 0.35rem; line-height: 1.4;
  }
  .tp-setting-control {
    min-width: 0; display: flex; flex-direction: column; gap: 0.45rem;
  }
  .tp-identity-inline {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.48rem 0.72rem;
    font-size: 0.84rem; color: var(--tp-ink); min-height: 34px;
  }
  .tp-identity-person,
  .tp-identity-meta-group {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.42rem 0.6rem;
  }
  .tp-meta-dot {
    color: var(--tp-ink-muted); user-select: none;
  }
  .tp-meta-text {
    color: var(--tp-ink-secondary); font-size: 0.8rem;
  }
  .tp-meta-status {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-badge-h, 22px); padding: 0 0.54rem;
    border-radius: 999px; font-size: 0.74rem; font-weight: 600; line-height: 1; white-space: nowrap;
    background: var(--tp-bg-inset); color: var(--tp-ink-secondary); border: 1px solid var(--tp-border);
  }
  .tp-meta-status.is-ok {
    background: var(--tp-emerald-soft); color: var(--tp-emerald); border-color: rgba(16, 185, 129, 0.28);
  }
  html[data-theme="light"] .tp-meta-status.is-ok {
    color: #047857;
  }
  .tp-meta-status.is-err {
    background: var(--tp-rose-bg); color: var(--tp-rose-ink); border-color: rgba(244, 63, 94, 0.28);
  }
  html[data-theme="light"] .tp-meta-status.is-err {
    color: #BE123C;
  }
  .badge-tier {
    display: inline-flex; align-items: center; justify-content: center; min-width: 2.25rem; height: 24px; padding: 0 0.62rem;
    border-radius: 6px; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.02em; white-space: nowrap; color: var(--tp-tier-5-badge-ink);
    background: var(--tp-tier-5-badge-bg); border: 1px solid var(--tp-tier-5-badge-border);
  }
  .badge-tier[data-tier="4"] { background: var(--tp-tier-4-badge-bg); color: var(--tp-tier-4-badge-ink); border-color: var(--tp-tier-4-badge-border); }
  .badge-tier[data-tier="3"] { background: var(--tp-tier-3-badge-bg); color: var(--tp-tier-3-badge-ink); border-color: var(--tp-tier-3-badge-border); }
  .badge-tier[data-tier="2"] { background: var(--tp-tier-2-badge-bg); color: var(--tp-tier-2-badge-ink); border-color: var(--tp-tier-2-badge-border); }
  .badge-tier[data-tier="1"] { background: var(--tp-tier-1-badge-bg); color: var(--tp-tier-1-badge-ink); border-color: var(--tp-tier-1-badge-border); }
  .tp-settings-shell .tp-input:not(textarea),
  .tp-settings-shell .tp-custom-select-form .tp-select-trigger {
    height: var(--tp-ctrl-md); padding: 0 0.78rem; border-radius: 9px; font-size: 0.84rem;
  }
  .tp-auth-shell .tp-input:not(textarea) {
    height: 36px; padding: 0 0.75rem; border-radius: 8px; font-size: 0.84rem;
    background: var(--tp-bg-inset); border-color: var(--tp-border-strong);
  }
  .tp-auth-shell .tp-input:hover {
    border-color: rgba(255, 255, 255, 0.24);
  }
  .tp-auth-shell .tp-input:focus {
    border-color: var(--tp-accent);
  }
  .tp-auth-shell .tp-input::placeholder {
    color: var(--tp-ink-muted); opacity: 1;
  }
  html[data-theme="light"] .tp-auth-shell .tp-input:not(textarea) {
    background: #FFFFFF; border-color: rgba(15, 23, 42, 0.34);
  }
  html[data-theme="light"] .tp-auth-shell .tp-input:hover {
    border-color: rgba(15, 23, 42, 0.5);
  }
  html[data-theme="light"] .tp-auth-shell .tp-input:focus {
    border-color: var(--tp-accent);
  }
  html[data-theme="light"] .tp-auth-shell .tp-input::placeholder {
    color: #475569; opacity: 1;
  }
  .tp-control-grid-2 {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem;
  }
  .tp-field-compact {
    display: flex; flex-direction: column; gap: 0.28rem; min-width: 0;
  }
  .tp-field-compact > span {
    font-size: 0.74rem; font-weight: 600; color: var(--tp-ink-secondary);
  }
  .tp-input-sm {
    height: 38px; padding: 0 0.75rem; font-size: 0.8rem;
  }
  .tp-segmented-control {
    box-sizing: border-box;
    display: inline-flex; align-items: center; gap: 2px; height: var(--tp-ctrl-sm); padding: 3px;
    border-radius: 9px; background: var(--tp-bg-inset); border: 1px solid var(--tp-border);
    align-self: flex-start; max-width: 100%; overflow-x: auto;
  }
  .tp-seg-btn {
    box-sizing: border-box; border: none; background: transparent; color: var(--tp-ink-secondary);
    display: inline-flex; align-items: center; justify-content: center;
    height: 100%; padding: 0 0.72rem; border-radius: 6px; font-family: inherit;
    font-size: 0.78rem; font-weight: 600; line-height: 1; cursor: pointer; white-space: nowrap;
    transition: background 0.14s ease, color 0.14s ease;
  }
  .tp-seg-btn:hover {
    color: var(--tp-ink);
  }
  .tp-seg-btn.is-active {
    background: var(--tp-bg-elevated); color: var(--tp-ink);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
  }
  .tp-btn-solid,
  .tp-btn-solid.pill,
  .tp-btn-solid.pill.is-active {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.42rem;
    height: var(--tp-ctrl-md); padding: 0 0.95rem; border-radius: 9px;
    background: var(--tp-btn-solid-bg); border: 1px solid rgba(255, 255, 255, 0.14); color: #FFFFFF;
    font-family: inherit; font-size: 0.82rem; font-weight: 600; line-height: 1;
    text-decoration: none; cursor: pointer; white-space: nowrap; flex-shrink: 0;
    box-shadow: var(--tp-btn-solid-shadow);
    transition: background 0.15s ease, transform 0.15s ease;
  }
  .tp-btn-solid:hover,
  .tp-btn-solid.pill:hover,
  .tp-btn-solid.pill.is-active:hover {
    background: var(--tp-btn-solid-hover); color: #FFFFFF;
  }
  .tp-btn-outline,
  .tp-btn-outline.pill {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.42rem;
    height: var(--tp-ctrl-md); padding: 0 0.9rem; border-radius: 9px;
    background: transparent; border: 1px solid var(--tp-border-strong); color: var(--tp-ink);
    font-family: inherit; font-size: 0.82rem; font-weight: 600; line-height: 1;
    text-decoration: none; cursor: pointer; white-space: nowrap; flex-shrink: 0;
    transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
  }
  .tp-btn-outline:hover,
  .tp-btn-outline.pill:hover {
    background: var(--tp-bg-inset); border-color: var(--tp-ink-muted); color: var(--tp-ink);
  }
  .tp-btn-solid:focus-visible,
  .tp-btn-outline:focus-visible,
  .tp-account-switch-row:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 2px;
  }
  .tp-btn-sm,
  .tp-btn-solid.tp-btn-sm,
  .tp-btn-outline.tp-btn-sm,
  .tp-btn-ghost.tp-btn-sm {
    height: var(--tp-ctrl-sm); padding: 0 0.78rem; font-size: 0.78rem; border-radius: 8px;
  }
  .tp-btn-xs,
  .tp-btn-solid.tp-btn-xs,
  .tp-btn-outline.tp-btn-xs,
  .tp-btn-ghost.tp-btn-xs {
    height: var(--tp-ctrl-xs); padding: 0 0.62rem; font-size: 0.74rem; border-radius: 7px;
  }
  .tp-btn-danger {
    color: var(--tp-ink-secondary); border-color: var(--tp-border-strong);
  }
  .tp-btn-danger:hover {
    border-color: rgba(244, 63, 94, 0.45); background: rgba(244, 63, 94, 0.1); color: #F43F5E;
  }
  .tp-inline-input-group {
    display: flex; align-items: center; gap: 0.55rem;
  }
  .tp-inline-input-group .tp-input {
    flex: 1; min-width: 0; height: var(--tp-ctrl-md); padding: 0 0.78rem;
  }
  .tp-raw-key-banner {
    padding: 0.75rem 0.95rem; border-radius: 10px; background: var(--tp-bg-inset);
    border: 1px solid var(--tp-border-strong); margin-top: 0.25rem;
  }
  .tp-raw-key-banner p {
    margin: 0 0 0.35rem; font-size: 0.8rem; font-weight: 600; color: var(--tp-accent);
  }
  .tp-key-list,
  .tp-account-switch-list {
    display: flex; flex-direction: column;
  }
  .tp-key-row {
    display: flex; align-items: center; justify-content: space-between;
    gap: 0.75rem; padding: 0.65rem 0; border-bottom: 1px solid var(--tp-border);
    font-size: 0.82rem; color: var(--tp-ink);
  }
  .tp-key-row:first-child {
    padding-top: 0.15rem;
  }
  .tp-key-row:last-child {
    border-bottom: none; padding-bottom: 0;
  }
  .tp-key-meta {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; min-width: 0; flex: 1;
  }
  .tp-settings-outbound-links {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem;
  }
  .tp-outbound-pill {
    gap: 0.4rem; margin: 0; max-width: 100%; color: var(--tp-ink); font-size: 0.78rem;
  }
  .tp-outbound-pill code {
    font-family: var(--tp-font-mono); font-size: 0.74rem; color: var(--tp-ink-secondary);
    overflow: hidden; text-overflow: ellipsis;
  }
  .tp-outbound-pill:disabled { opacity: 0.55; cursor: wait; }
  .tp-protocol-import-status {
    margin: 0.25rem 0 0; font-size: 0.78rem; line-height: 1.5; color: var(--tp-ink-secondary);
  }
  .tp-protocol-import-status.is-ok { color: var(--tp-emerald); font-weight: 600; }
  html[data-theme="light"] .tp-protocol-import-status.is-ok { color: #047857; }
  .tp-protocol-import-status.is-warn { color: var(--tp-amber); font-weight: 600; }
  html[data-theme="light"] .tp-protocol-import-status.is-warn { color: #B45309; }
  .tp-protocol-import-status.is-err { color: var(--tp-rose-ink); font-weight: 600; }
  html[data-theme="light"] .tp-protocol-import-status.is-err { color: #BE123C; }
  .tp-key-prefix {
    font-family: var(--tp-font-mono); font-size: 0.75rem; padding: 0.1rem 0.42rem;
    border-radius: 5px; background: var(--tp-bg-inset); color: var(--tp-ink-secondary);
  }
  .tp-key-scopes {
    font-size: 0.76rem; color: var(--tp-ink-secondary);
  }
  .tp-key-date {
    font-family: var(--tp-font-mono); font-size: 0.74rem; color: var(--tp-ink-secondary); white-space: nowrap;
  }
  .tp-sync-caption {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.65rem;
    font-size: 0.78rem; color: var(--tp-ink-secondary); padding-top: 0.15rem;
  }
  .tp-sync-item {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.35rem;
  }
  .tp-settings-form {
    display: flex; flex-direction: column; gap: 0.85rem; padding-top: 0.75rem;
  }
  .tp-session-bar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.65rem; padding: 0.15rem 0 0.95rem; border-bottom: 1px solid var(--tp-border);
  }
  .tp-session-identity {
    display: inline-flex; align-items: center; gap: 0.55rem; min-width: 0;
  }
  .tp-session-text {
    display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 0.38rem; min-width: 0; font-size: 0.84rem;
  }
  .tp-session-actions {
    display: inline-flex; align-items: center; gap: 0.65rem; flex-shrink: 0;
  }
  .tp-session-actions form {
    display: inline-flex; align-items: center; margin: 0;
  }
  .tp-session-link {
    font-size: 0.8rem; white-space: nowrap;
  }
  .tp-oauth-stack {
    display: flex; flex-direction: column; gap: 0.65rem; padding-top: 0.25rem;
  }
  .tp-oauth-btn {
    width: 100%; height: 38px; justify-content: center; gap: 0.5rem;
  }
  .tp-oauth-btn-primary {
    height: 42px; font-size: 0.88rem; font-weight: 600;
  }
  .tp-oauth-secondary-grid {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem;
  }
  .tp-oauth-empty-hint {
    margin: 0.2rem 0 0; font-size: 0.82rem; color: var(--tp-ink-secondary); line-height: 1.5;
  }
  .tp-auth-divider {
    display: flex; align-items: center; gap: 0.75rem; color: var(--tp-ink-secondary);
    font-family: var(--tp-font-sans); font-size: 0.76rem; letter-spacing: 0.01em; margin-top: 1.05rem;
  }
  .tp-auth-divider::before,
  .tp-auth-divider::after {
    content: ""; flex: 1; height: 1px; background: var(--tp-border);
  }
  .tp-auth-actions {
    display: flex; align-items: stretch; gap: 0.6rem; padding-top: 0.3rem;
  }
  .tp-auth-actions > button {
    flex: 1 1 0; min-height: 42px; height: auto; padding: 0.5rem 0.72rem;
    white-space: normal; text-align: center; line-height: 1.25;
  }
  .tp-oauth-account-list {
    display: flex; flex-direction: column;
  }
  .tp-oauth-account-row {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.6rem; padding: 0.5rem 0; border-bottom: 1px solid var(--tp-border);
    font-size: 0.82rem; color: var(--tp-ink);
  }
  .tp-oauth-account-row:first-child {
    padding-top: 0.1rem;
  }
  .tp-oauth-account-row:last-child {
    border-bottom: none; padding-bottom: 0.1rem;
  }
  .tp-oauth-account-meta {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; min-width: 0;
  }
  .tp-oauth-provider-icon {
    display: inline-flex; align-items: center; justify-content: center; color: var(--tp-ink-secondary); flex-shrink: 0;
  }
  .tp-oauth-account-badges {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.38rem; flex-shrink: 0;
  }
  .tp-oauth-connect-row {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; padding-top: 0.25rem;
  }
  .tp-eligibility-details {
    margin: 0.2rem 0 0;
  }
  .tp-eligibility-summary {
    display: inline-flex; align-items: center; gap: 0.35rem; cursor: pointer;
    font-size: 0.78rem; font-weight: 600; color: var(--tp-ink-secondary); user-select: none;
  }
  .tp-eligibility-summary:hover {
    color: var(--tp-ink);
  }
  .tp-eligibility-note {
    margin: 0.25rem 0 0; font-size: 0.78rem; line-height: 1.55; color: var(--tp-ink-secondary);
  }
  .tp-eligibility-note.is-ok {
    color: var(--tp-emerald);
  }
  html[data-theme="light"] .tp-eligibility-note.is-ok {
    color: #047857;
  }
  .tp-account-switch-row {
    width: 100%; display: flex; align-items: center; justify-content: space-between;
    gap: 0.75rem; padding: 0.62rem 0.5rem; border: none; border-bottom: 1px solid var(--tp-border);
    background: transparent; color: var(--tp-ink); font-family: var(--tp-font-sans);
    font-size: 0.84rem; font-weight: 500; text-align: left; cursor: pointer;
    transition: background 0.14s ease;
  }
  .tp-account-switch-row:hover {
    background: var(--tp-bg-inset);
  }
  @media (max-width: 768px) {
    .tp-auth-shell {
      gap: 1.05rem; padding-bottom: 6rem;
    }
    .tp-auth-shell .tp-settings-form {
      gap: 0.68rem; padding-top: 0.6rem;
    }
    .tp-auth-shell .tp-auth-divider {
      margin-top: 0.8rem;
    }
  }
  @media (max-width: 680px) {
    .tp-settings-shell {
      gap: 1.75rem;
    }
    .tp-setting-row {
      grid-template-columns: 1fr; gap: 0.42rem; padding: 0.8rem 0;
    }
    .tp-setting-label {
      padding-top: 0;
    }
  }
  @media (max-width: 520px) {
    .tp-settings-shell .tp-control-grid-2 {
      grid-template-columns: 1fr; gap: 0.55rem;
    }
    .tp-auth-shell .tp-control-grid-2 {
      gap: 0.55rem;
    }
  }
  @media (max-width: 440px) {
    .tp-oauth-secondary-grid {
      grid-template-columns: 1fr;
    }
  }


`;
