export const SETTINGS_AVATAR_PICKER_CSS = `
  /* Shared 4-Color Google G Logo & /settings OAuth Avatar Quick-Pick Chips */
  .tp-google-logo {
    display: block;
    flex-shrink: 0;
  }
  .tp-settings-avatar-preview {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .tp-avatar-picker {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.42rem;
    margin-top: 0.48rem;
    min-width: 0;
  }
  .tp-avatar-pick-chip {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    gap: 0.38rem;
    height: var(--tp-ctrl-sm, 32px);
    max-width: 100%;
    padding: 0 0.68rem 0 0.28rem;
    border-radius: 999px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary);
    font-family: var(--tp-font-sans);
    font-size: 0.76rem;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    appearance: none;
    -webkit-appearance: none;
    -webkit-tap-highlight-color: transparent;
    transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
  }
  .tp-avatar-pick-chip:hover {
    border-color: var(--tp-ink-muted);
    background: var(--tp-bg-elevated);
    color: var(--tp-ink);
  }
  .tp-avatar-pick-chip.is-selected,
  .tp-avatar-pick-chip[aria-pressed="true"] {
    border-color: var(--tp-accent);
    background: var(--tp-accent-soft);
    color: var(--tp-ink);
    box-shadow: 0 0 0 1px var(--tp-accent);
  }
  .tp-avatar-pick-chip:focus-visible {
    outline: 2px solid var(--tp-accent);
    outline-offset: 2px;
  }
  .tp-avatar-pick-reset {
    background: transparent;
    border-color: var(--tp-border);
  }
  .tp-avatar-pick-reset:hover {
    background: var(--tp-bg-inset);
    border-color: var(--tp-border-strong);
    color: var(--tp-ink);
  }
  .tp-avatar-pick-thumb,
  .tp-avatar-pick-monogram {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    flex-shrink: 0;
    overflow: hidden;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
  }
  .tp-avatar-pick-thumb {
    background: var(--tp-bg-elevated);
    border: 1px solid var(--tp-border);
  }
  .tp-avatar-pick-thumb > img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    border-radius: inherit;
  }
  .tp-avatar-pick-monogram {
    background: linear-gradient(135deg, #3B82F6, #6366F1);
    color: #FFFFFF;
    font-size: 0.68rem;
    font-weight: 700;
    line-height: 1;
  }
  .tp-avatar-pick-monogram[data-avatar-hue="1"] { background: linear-gradient(135deg, #F43F5E, #EC4899); }
  .tp-avatar-pick-monogram[data-avatar-hue="2"] { background: linear-gradient(135deg, #10B981, #0891B2); }
  .tp-avatar-pick-monogram[data-avatar-hue="3"] { background: linear-gradient(135deg, #8B5CF6, #D946EF); }
  .tp-avatar-pick-monogram[data-avatar-hue="4"] { background: linear-gradient(135deg, #F59E0B, #EA580C); }
  .tp-avatar-pick-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: var(--tp-ink-secondary);
  }
  .tp-avatar-pick-label {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  html[data-theme="light"] .tp-avatar-pick-chip {
    background: #F4F5F8;
    border-color: rgba(15, 23, 42, 0.14);
    color: #334155;
  }
  html[data-theme="light"] .tp-avatar-pick-chip:hover {
    background: #FFFFFF;
    border-color: rgba(15, 23, 42, 0.28);
    color: #0F172A;
  }
  html[data-theme="light"] .tp-avatar-pick-chip.is-selected,
  html[data-theme="light"] .tp-avatar-pick-chip[aria-pressed="true"] {
    background: rgba(37, 99, 235, 0.1);
    border-color: #2563EB;
    color: #1D4ED8;
    box-shadow: 0 0 0 1px #2563EB;
  }
  html[data-theme="light"] .tp-avatar-pick-reset {
    background: transparent;
    border-color: rgba(15, 23, 42, 0.12);
    color: #475569;
  }
  html[data-theme="light"] .tp-avatar-pick-reset:hover {
    background: #F4F5F8;
    border-color: rgba(15, 23, 42, 0.24);
    color: #0F172A;
  }
  html[data-theme="light"] .tp-avatar-pick-reset.is-selected,
  html[data-theme="light"] .tp-avatar-pick-reset[aria-pressed="true"] {
    background: rgba(37, 99, 235, 0.1);
    border-color: #2563EB;
    color: #1D4ED8;
  }
  html[data-theme="light"] .tp-avatar-pick-thumb {
    background: #E2E8F0;
    border-color: rgba(15, 23, 42, 0.12);
  }
  @media (prefers-reduced-motion: reduce) {
    .tp-avatar-pick-chip {
      transition: none;
    }
  }
`;
