export const SETTINGS_MOBILE_CSS = `
  /* Mobile /settings Scheme A — iOS Drill-Down Menu & Grouped Inset Cards (<= 860px; Desktop > 860px untouched) */
  .tp-settings-mob-home,
  .tp-settings-mob-subbar,
  .tp-settings-toast[data-settings-saved-query] {
    display: none;
  }

  @media (max-width: 860px) {
    .tp-settings-toast[data-settings-saved-query] { display: block; }
    html:has(.tp-settings-shell),
    body:has(.tp-settings-shell) {
      overflow-x: clip !important;
    }
    .tp-settings-shell {
      gap: 0.9rem;
    }
    .tp-settings-shell .tp-settings-nav {
      display: none !important;
    }
    .tp-settings-shell .tp-settings-layout {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }
    .tp-settings-shell .tp-settings-content {
      gap: 0;
    }

    /* Overview mode (default when no section hash) */
    .tp-settings-shell[data-mobile-view="home"] .tp-settings-mob-home {
      display: flex;
      flex-direction: column;
      gap: 0.9rem;
      padding-top: 2rem;
    }
    .tp-settings-shell[data-mobile-view="home"] .tp-settings-mob-subbar,
    .tp-settings-shell[data-mobile-view="home"] .tp-settings-layout {
      display: none !important;
    }

    /* Account summary grouped inset card */
    .tp-settings-mob-account-card {
      display: flex;
      align-items: center;
      gap: 0.85rem;
      padding: 0.9rem 1rem;
      border-radius: 14px;
      background: var(--tp-bg-card);
      border: 1px solid var(--tp-border);
    }
    html[data-theme="light"] .tp-settings-mob-account-card {
      background: #FFFFFF;
      border-color: var(--tp-border);
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
    }
    .tp-settings-mob-account-card .tp-settings-mob-avatar {
      width: 46px;
      height: 46px;
      font-size: 1.05rem;
      flex-shrink: 0;
    }
    .tp-settings-mob-account-info {
      display: flex;
      flex-direction: column;
      gap: 0.28rem;
      min-width: 0;
      flex: 1;
    }
    .tp-settings-mob-account-name-row {
      display: flex;
      align-items: baseline;
      gap: 0.4rem;
      min-width: 0;
    }
    .tp-settings-mob-account-name {
      font-size: 0.98rem;
      font-weight: 700;
      color: var(--tp-ink);
      line-height: 1.3;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tp-settings-mob-account-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.42rem;
    }

    /* 4-row iOS grouped inset navigation menu */
    .tp-settings-mob-menu {
      display: flex;
      flex-direction: column;
      border-radius: 14px;
      background: var(--tp-bg-card);
      border: 1px solid var(--tp-border);
      overflow: hidden;
    }
    html[data-theme="light"] .tp-settings-mob-menu {
      background: #FFFFFF;
      border-color: var(--tp-border);
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
    }
    .tp-settings-mob-row {
      position: relative;
      display: flex;
      align-items: center;
      gap: 0.78rem;
      padding: 0.78rem 0.9rem;
      min-height: 60px;
      color: var(--tp-ink);
      text-decoration: none;
      transition: background 0.14s ease;
    }
    .tp-settings-mob-row + .tp-settings-mob-row::before {
      content: "";
      position: absolute;
      top: 0;
      left: calc(0.9rem + 32px + 0.78rem);
      right: 0;
      height: 1px;
      background: var(--tp-border);
    }
    .tp-settings-mob-row:hover,
    .tp-settings-mob-row:active {
      background: var(--tp-bg-hover);
      color: var(--tp-ink);
    }
    html[data-theme="light"] .tp-settings-mob-row:hover,
    html[data-theme="light"] .tp-settings-mob-row:active {
      background: rgba(15, 23, 42, 0.035);
    }
    .tp-settings-mob-row:focus:not(:focus-visible) {
      outline: none;
    }
    .tp-settings-mob-row:focus-visible {
      outline: 2px solid var(--tp-accent);
      outline-offset: -2px;
    }
    .tp-settings-mob-row-icon {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--tp-bg-inset);
      border: 1px solid var(--tp-border);
      color: var(--tp-ink-secondary);
    }
    html[data-theme="light"] .tp-settings-mob-row-icon {
      background: #F4F5F8;
      border-color: rgba(15, 23, 42, 0.07);
      color: #475569;
    }
    .tp-settings-mob-row-copy {
      display: flex;
      flex-direction: column;
      gap: 0.14rem;
      min-width: 0;
      flex: 1;
    }
    .tp-settings-mob-row-title {
      font-size: 0.92rem;
      font-weight: 650;
      line-height: 1.3;
      color: var(--tp-ink);
    }
    .tp-settings-mob-row-sub {
      font-size: 0.75rem;
      line-height: 1.35;
      color: var(--tp-ink-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tp-settings-mob-row-chevron {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--tp-ink-muted);
      flex-shrink: 0;
    }

    /* Drilled-in sub-page mode */
    .tp-settings-shell[data-mobile-view="section"] .tp-settings-mob-home {
      display: none !important;
    }
    .tp-settings-shell[data-mobile-view="section"] .tp-settings-mob-subbar {
      position: sticky;
      top: 62px;
      z-index: 45;
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 0.45rem;
      min-height: 44px;
      margin-top: -0.35rem;
      margin-inline: -2rem;
      padding: 0.35rem 2rem;
      background: color-mix(in srgb, var(--tp-bg) 90%, transparent);
      backdrop-filter: blur(18px) saturate(165%);
      -webkit-backdrop-filter: blur(18px) saturate(165%);
      border-bottom: 1px solid var(--tp-border);
    }
    .tp-settings-mob-back {
      justify-self: start;
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      gap: 0.12rem;
      height: var(--tp-ctrl-sm, 32px);
      min-height: var(--tp-ctrl-sm, 32px);
      padding: 0 0.45rem 0 0.05rem;
      border: none;
      border-radius: 8px;
      background: transparent;
      color: var(--tp-accent);
      font-family: inherit;
      font-size: 0.88rem;
      font-weight: 600;
      line-height: 1;
      white-space: nowrap;
      cursor: pointer;
    }
    html[data-theme="light"] .tp-settings-mob-back {
      color: #2563EB;
    }
    .tp-settings-mob-back:focus:not(:focus-visible) {
      outline: none;
    }
    .tp-settings-mob-back:focus-visible {
      outline: 2px solid var(--tp-accent);
      outline-offset: 2px;
    }
    .tp-settings-mob-title {
      justify-self: center;
      margin: 0;
      font-size: 0.94rem;
      font-weight: 700;
      color: var(--tp-ink);
      line-height: 1.25;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
    }
    .tp-settings-mob-title:focus:not(:focus-visible) {
      outline: none;
    }
    .tp-settings-mob-title:focus-visible {
      outline: 2px solid var(--tp-accent);
      outline-offset: 2px;
      border-radius: 6px;
    }
    .tp-settings-mob-save {
      justify-self: end;
      height: var(--tp-ctrl-sm, 32px);
      min-height: var(--tp-ctrl-sm, 32px);
      padding: 0 0.82rem;
      font-size: 0.8rem;
      border-radius: 8px;
    }
    .tp-settings-mob-save[hidden] {
      display: none !important;
    }

    /* Render ONLY the active section on mobile */
    .tp-settings-shell[data-mobile-view="section"] .tp-settings-anchor {
      display: none !important;
    }
    .tp-settings-shell[data-mobile-view="section"][data-mobile-section="settings-profile"] #settings-profile,
    .tp-settings-shell[data-mobile-view="section"][data-mobile-section="settings-keys"] #settings-keys,
    .tp-settings-shell[data-mobile-view="section"][data-mobile-section="settings-protocol"] #settings-protocol,
    .tp-settings-shell[data-mobile-view="section"][data-mobile-section="settings-account"] #settings-account {
      display: flex !important;
      flex-direction: column;
      gap: 0.95rem;
    }

    /* Grouped inset cards inside sub-pages (zero box-in-box) */
    .tp-settings-shell .tp-settings-group {
      background: var(--tp-bg-card);
      border: 1px solid var(--tp-border);
      border-radius: 13px;
      overflow: hidden;
    }
    html[data-theme="light"] .tp-settings-shell .tp-settings-group {
      background: #FFFFFF;
      border-color: var(--tp-border);
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
    }
    .tp-settings-shell #settings-profile .tp-sec-bar,
    .tp-settings-shell #settings-profile [data-settings-account-status-row],
    .tp-settings-shell #settings-profile .tp-settings-profile-footer,
    .tp-settings-shell [data-settings-personalization-row] > .tp-setting-label,
    .tp-settings-shell [data-byok-sync-row] > .tp-setting-label,
    .tp-settings-shell [data-settings-app-notif-row] > .tp-setting-label,
    .tp-settings-shell [data-settings-app-tray-row] > .tp-setting-label,
    .tp-settings-shell [data-settings-app-shortcut-row] > .tp-setting-label {
      display: none !important;
    }
    .tp-settings-shell .tp-sec-bar {
      padding: 0.78rem 0.95rem 0.68rem;
      border-bottom: 1px solid var(--tp-border);
      gap: 0.55rem;
    }
    .tp-settings-shell .tp-sec-title {
      font-size: 0.9rem;
    }
    .tp-settings-shell .tp-setting-row { grid-template-columns: 1fr; gap: 0.45rem; padding: 0.85rem 0.95rem; border-bottom: 1px solid var(--tp-border); }
    .tp-settings-shell #settings-tier-labels, .tp-settings-shell #pwa-install { scroll-margin-top: 120px; }
    .tp-settings-shell .tp-settings-group > .tp-setting-row:last-of-type,
    .tp-settings-shell .tp-setting-row:has(+ .tp-settings-profile-footer),
    .tp-settings-shell .tp-setting-row.tp-setting-row-last {
      border-bottom: none;
    }
    .tp-settings-shell .tp-setting-label {
      padding-top: 0;
      font-size: 0.78rem;
      color: var(--tp-ink-muted);
    }
    html[data-theme="light"] .tp-settings-shell .tp-input,
    html[data-theme="light"] .tp-settings-shell .tp-textarea {
      background: #F4F5F8;
      border-color: rgba(15, 23, 42, 0.14);
    }
    html[data-theme="light"] .tp-settings-shell .tp-input:focus,
    html[data-theme="light"] .tp-settings-shell .tp-textarea:focus {
      background: #FFFFFF;
      border-color: var(--tp-accent);
    }

    /* Native borderless toggle rows & hide duplicate public/private/on/off badges */
    .tp-settings-shell .tp-oauth-consent-bar {
      padding: 0.16rem 0 0;
      border: none;
      border-radius: 0;
      background: transparent;
      gap: 0;
    }
    .tp-settings-shell .tp-oauth-consent-bar .tp-consent-toggle-btn {
      width: 100%;
      justify-content: space-between;
      flex-direction: row-reverse;
      gap: 0.75rem;
      min-height: 32px;
      color: var(--tp-ink);
      font-size: 0.83rem;
      font-weight: 500;
    }
    .tp-settings-shell .tp-byok-sync-inline-label { display: inline; }
    .tp-settings-shell .tp-oauth-consent-bar [data-oauth-visibility-status],
    .tp-settings-shell .tp-oauth-consent-bar [data-settings-personalization-status],
    .tp-settings-shell .tp-oauth-consent-bar [data-settings-app-notif-status],
    .tp-settings-shell .tp-oauth-consent-bar [data-settings-app-tray-status],
    .tp-settings-shell .tp-oauth-consent-bar [data-settings-app-shortcut-status],
    .tp-settings-shell .tp-consent-check [data-blog-public-status],
    .tp-settings-shell .tp-consent-check [data-node-public-status] {
      display: none !important;
    }
    .tp-settings-shell .tp-consent-check {
      padding: 0.25rem 0 0;
      margin-top: 0.12rem;
      border: none;
      border-radius: 0;
      background: transparent;
      flex-wrap: nowrap;
      justify-content: space-between;
      gap: 0.75rem;
      min-height: 32px;
    }
    .tp-settings-shell .tp-consent-check .tp-consent-copy {
      order: 1;
      flex: 1;
      min-width: 0;
      font-size: 0.81rem;
      color: var(--tp-ink-secondary);
    }
    .tp-settings-shell .tp-consent-check .tp-consent-switch {
      order: 2;
    }
    .tp-settings-shell .tp-consent-switch {
      width: 42px;
      height: 24px;
    }
    .tp-settings-shell .tp-consent-switch::after {
      width: 20px;
      height: 20px;
      top: 1px;
      left: 1px;
    }
    .tp-settings-shell .tp-consent-toggle-btn[aria-checked="true"] .tp-consent-switch::after,
    .tp-settings-shell .tp-consent-check > input[type="checkbox"]:checked + .tp-consent-switch::after {
      transform: translateX(18px);
    }

    /* Flatten full-width nested boxes inside inset cards (zero box-in-box) */
    .tp-settings-shell .tp-key-empty-hint {
      padding: 0.1rem 0;
      border: none;
      border-radius: 0;
      background: transparent;
    }
    #settings-keys .tp-inline-input-group {
      flex-wrap: wrap;
    }
    #settings-keys .tp-inline-input-group .tp-input {
      flex: 1 1 13rem;
    }
    #settings-keys .tp-inline-input-group button {
      margin-inline-start: auto;
    }
    .tp-settings-shell .tp-mcp-details,
    html[data-theme="light"] .tp-settings-shell .tp-mcp-details {
      padding: 0;
      border: none;
      border-radius: 0;
      background: transparent;
    }
    .tp-settings-shell .tp-raw-key-banner {
      border: none;
      border-radius: 9px;
      padding: 0.7rem 0.8rem;
    }
    .tp-settings-shell .tp-raw-key-banner pre.code-snippet {
      border: none;
    }
    .tp-settings-shell .tp-pwa-install-tip {
      border: none;
      border-radius: 9px;
    }
    .tp-settings-shell .tp-nsfw-segmented {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
      width: 100%;
      box-sizing: border-box;
      flex-wrap: nowrap;
    }
    .tp-settings-shell .tp-nsfw-seg-btn {
      width: 100%;
      min-width: 0;
      padding: 0 0.4rem;
    }
    .tp-settings-shell[data-mobile-view="section"] .tp-settings-content {
      padding-bottom: 3.5rem;
    }
  }

  /* Mobile /settings Overview Quiet "About" Grouped Card */
  .tp-settings-mob-about-group {
    display: flex;
    flex-direction: column;
    gap: 0.42rem;
    margin-top: 0.25rem;
  }
  .tp-settings-mob-group-label {
    padding: 0 0.35rem;
    font-size: 0.73rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: var(--tp-ink-muted);
  }
  .tp-settings-mob-about-row {
    min-height: 48px !important;
    padding-top: 0.68rem !important;
    padding-bottom: 0.68rem !important;
  }

  @media (max-width: 768px) {
    .tp-settings-shell[data-mobile-view="section"] .tp-settings-mob-subbar {
      top: var(--tp-safe-top, env(safe-area-inset-top, 0px));
      margin-top: -0.85rem;
      margin-inline: -0.75rem;
      padding: 0.45rem 0.75rem;
      background: color-mix(in srgb, var(--tp-bg) 92%, transparent);
    }
  }
  @media (max-width: 480px) {
    .tp-settings-shell .tp-nsfw-segmented:not(.is-cols-2) {
      display: flex;
      width: 100%;
    }
    .tp-settings-shell .tp-nsfw-segmented:not(.is-cols-2) .tp-nsfw-seg-btn {
      width: auto;
      flex: 1 1 auto;
      padding: 0 0.45rem;
      font-size: 0.74rem;
    }
  }
`;
