export const SETTINGS_ACCOUNT_CONTROLS_CSS = `
  /* /settings — OAuth Unbinding, Handle Change (7d Cooldown) & Account Modals */
  .tp-btn-solid.tp-btn-danger-solid {
    background: linear-gradient(180deg, #E11D48 0%, #BE123C 100%);
    border-color: rgba(255, 255, 255, 0.14);
    color: #FFFFFF;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 2px 8px rgba(190, 18, 60, 0.34);
  }
  .tp-btn-solid.tp-btn-danger-solid:hover:not(:disabled) {
    background: linear-gradient(180deg, #CF1A42 0%, #9F1239 100%);
    border-color: rgba(255, 255, 255, 0.2);
    color: #FFFFFF;
  }
  html[data-theme="light"] .tp-btn-solid.tp-btn-danger-solid {
    background: #D11A42;
    border-color: #BE123C;
    color: #FFFFFF;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 1px 2px rgba(15, 23, 42, 0.16);
  }
  html[data-theme="light"] .tp-btn-solid.tp-btn-danger-solid:hover:not(:disabled) {
    background: #BE123C;
    border-color: #9F1239;
    color: #FFFFFF;
  }
  .tp-btn-solid.tp-btn-danger-solid:focus-visible {
    outline: 2px solid #FB7185;
    outline-offset: 2px;
  }
  html[data-theme="light"] .tp-btn-solid.tp-btn-danger-solid:focus-visible {
    outline-color: #BE123C;
  }
  .tp-btn-solid:disabled,
  .tp-btn-outline:disabled {
    opacity: 0.48;
    cursor: not-allowed;
    box-shadow: none;
  }
  .tp-btn-outline:disabled:hover,
  .tp-btn-outline.tp-btn-danger:disabled:hover {
    background: transparent;
    border-color: var(--tp-border-strong);
    color: var(--tp-ink-secondary);
  }
  html[data-theme="light"] .tp-btn-outline.tp-btn-danger:hover:not(:disabled) {
    border-color: rgba(225, 29, 72, 0.42);
    background: rgba(225, 29, 72, 0.08);
    color: #BE123C;
  }

  /* Connected OAuth Account Row — Unbind Action & Sole-Method Hint */
  .tp-oauth-unbind-btn {
    height: var(--tp-ctrl-xs);
    min-height: var(--tp-ctrl-xs);
    padding: 0 0.58rem;
    font-size: 0.74rem;
    border-radius: 7px;
  }
  .tp-oauth-unbind-btn:disabled,
  .tp-oauth-unbind-btn:disabled:hover {
    border-color: var(--tp-border);
    color: var(--tp-ink-secondary);
  }
  .tp-oauth-sole-hint {
    margin: -0.14rem 0 0;
    font-size: 0.74rem;
    line-height: 1.48;
    color: var(--tp-ink-secondary);
  }

  /* Handle Display Row inside Basic Info (Desktop + Mobile Scheme A) */
  .tp-handle-field {
    display: flex;
    flex-direction: column;
    gap: 0.28rem;
    margin-bottom: 0.25rem;
    min-width: 0;
  }
  .tp-handle-field-label {
    font-size: 0.74rem;
    font-weight: 600;
    color: var(--tp-ink-secondary);
  }
  .tp-handle-display-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.55rem;
    min-width: 0;
  }
  .tp-handle-current-value {
    box-sizing: border-box;
    flex: 1 1 auto;
    min-width: 0;
    height: var(--tp-ctrl-sm);
    display: inline-flex;
    align-items: center;
    padding: 0 0.72rem;
    border-radius: 8px;
    border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
    font-family: var(--tp-font-mono);
    font-size: 0.84rem;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  html[data-theme="light"] .tp-handle-current-value {
    background: rgba(255, 255, 255, 0.82);
    border-color: var(--tp-border-strong);
    color: var(--tp-ink);
  }
  .tp-handle-change-btn {
    height: var(--tp-ctrl-sm);
    min-height: var(--tp-ctrl-sm);
    flex-shrink: 0;
  }
  .tp-handle-cooldown-note {
    margin: 0.08rem 0 0;
    font-size: 0.74rem;
    line-height: 1.48;
    color: var(--tp-ink-secondary);
  }

  /* Account Action Modals (OAuth Unbind & Handle Change) */
  .tp-account-modal {
    width: min(92vw, 440px);
    box-sizing: border-box;
  }
  html[data-theme="light"] .tp-account-modal {
    background: #FFFFFF;
    border-color: var(--tp-border-strong);
    color: var(--tp-ink);
  }
  .tp-account-modal .pn-modal-body {
    gap: 0.8rem;
  }
  .tp-account-modal-target {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    max-width: 100%;
    padding: 0.28rem 0.68rem;
    border-radius: 8px;
    background: var(--tp-bg-inset);
    border: 1px solid var(--tp-border);
    color: var(--tp-ink);
    font-family: var(--tp-font-mono);
    font-size: 0.8rem;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tp-account-modal-target:empty,
  .tp-account-modal-target[hidden] {
    display: none !important;
  }
  html[data-theme="light"] .tp-account-modal-target {
    background: #F4F5F8;
    border-color: var(--tp-border);
    color: #0F172A;
  }
  .tp-account-modal-desc {
    margin: 0;
    font-size: 0.84rem;
    line-height: 1.62;
    color: var(--tp-ink-secondary);
  }
  .tp-account-modal-field {
    display: flex;
    flex-direction: column;
    gap: 0.36rem;
    min-width: 0;
  }
  .tp-account-modal .tp-handle-input-wrap {
    border-radius: 9px;
    border-color: var(--tp-border-strong);
    background: var(--tp-bg-inset);
  }
  html[data-theme="light"] .tp-account-modal .tp-handle-input-wrap {
    background: #FFFFFF;
    border-color: rgba(15, 23, 42, 0.24);
  }
  html[data-theme="light"] .tp-account-modal .tp-handle-input-wrap:focus-within {
    border-color: var(--tp-accent);
  }
  .tp-account-modal .tp-handle-input-wrap > .tp-input {
    height: 38px;
    border-radius: 0;
    font-family: var(--tp-font-mono);
    font-size: 0.86rem;
    color: var(--tp-ink);
  }
  .tp-account-modal .tp-field-hint {
    color: var(--tp-ink-secondary);
    font-size: 0.75rem;
    line-height: 1.5;
  }
  .tp-account-modal-warn {
    display: flex;
    align-items: flex-start;
    gap: 0.55rem;
    padding: 0.68rem 0.8rem;
    border-radius: 10px;
    background: var(--tp-amber-soft);
    border: 1px solid rgba(245, 158, 11, 0.34);
    color: #FDE68A;
    font-size: 0.8rem;
    line-height: 1.56;
  }
  .tp-account-modal-warn svg {
    flex-shrink: 0;
    margin-top: 0.12rem;
    color: var(--tp-amber);
  }
  .tp-account-modal-warn[hidden] {
    display: none !important;
  }
  html[data-theme="light"] .tp-account-modal-warn {
    background: #FFFBEB;
    border-color: rgba(217, 119, 6, 0.34);
    color: #92400E;
  }
  html[data-theme="light"] .tp-account-modal-warn svg {
    color: #B45309;
  }
  .tp-dialog-inline-error {
    margin: 0;
    padding: 0.52rem 0.72rem;
    border-radius: 8px;
    background: var(--tp-rose-bg);
    border: 1px solid rgba(244, 63, 94, 0.3);
    color: var(--tp-rose-ink);
    font-size: 0.8rem;
    font-weight: 600;
    line-height: 1.5;
  }
  .tp-dialog-inline-error[hidden] {
    display: none !important;
  }
  html[data-theme="light"] .tp-dialog-inline-error {
    background: rgba(225, 29, 72, 0.08);
    border-color: rgba(225, 29, 72, 0.26);
    color: #BE123C;
  }
  .tp-account-modal .pn-modal-actions {
    margin-top: 0.2rem;
    padding-top: 0.2rem;
  }
  .tp-account-modal .pn-modal-actions > button {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--tp-ctrl-sm);
    min-height: var(--tp-ctrl-sm);
    line-height: 1;
    white-space: nowrap;
  }

  /* Mobile /settings Scheme A Overrides (<= 860px, Zero Box-in-Box) */
  @media (max-width: 860px) {
    .tp-settings-shell .tp-handle-field {
      padding-bottom: 0.65rem;
      margin-bottom: 0.2rem;
      border-bottom: 1px solid var(--tp-border);
    }
    .tp-settings-shell .tp-handle-current-value,
    html[data-theme="light"] .tp-settings-shell .tp-handle-current-value {
      height: auto;
      padding: 0;
      border: none;
      border-radius: 0;
      background: transparent;
      font-size: 0.88rem;
    }
    .tp-oauth-account-top {
      gap: 0.42rem 0.55rem;
    }
    .tp-account-modal {
      width: min(92vw, 420px);
      padding: 1.05rem 1.1rem;
      border-radius: 16px;
    }
  }
`;
