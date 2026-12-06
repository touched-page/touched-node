export const PWA_CSS = `
  /* PWA Standalone Native Safe-Area Polish */
  @media (display-mode: standalone) {
    @media (min-width: 769px) {
      .site-header {
        padding-top: env(safe-area-inset-top, 0px);
        height: calc(62px + env(safe-area-inset-top, 0px));
      }
    }
    @media (max-width: 768px) {
      .page-container,
      .page-container:has(.np-profile-layout) {
        padding-top: calc(0.85rem + var(--tp-safe-top, env(safe-area-inset-top, 0px)));
        padding-bottom: calc(6.5rem + env(safe-area-inset-bottom, 0px));
      }
      .site-header {
        bottom: calc(0.85rem + env(safe-area-inset-bottom, 0px));
      }
      .site-header::before {
        height: calc(4.8rem + env(safe-area-inset-bottom, 0px));
      }
      .header-dropdown-menu {
        bottom: calc(4.35rem + env(safe-area-inset-bottom, 0px));
      }
    }
  }

  /* Restrained /settings PWA Install Entry */
  .tp-pwa-install-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }
  .tp-pwa-install-tip {
    margin: 0.35rem 0 0;
    padding: 0.62rem 0.85rem;
    border-radius: 10px;
    background: var(--tp-bg-inset);
    border: 1px solid var(--tp-border);
    color: var(--tp-ink-secondary);
    font-size: 0.8rem;
    line-height: 1.55;
  }
  .tp-pwa-install-tip[hidden],
  [data-pwa-install-section][hidden],
  [data-pwa-install-menu-item][hidden],
  [data-native-server-switcher][hidden],
  [data-pwa-install-done][hidden],
  .tp-share-poster-wrap[hidden],
  .tp-share-badges [hidden],
  .tp-nsfw-veil[hidden],
  .tp-nsfw-reblur-chip[hidden] {
    display: none !important;
  }

  /* Mobile-First /share Quick Capture */
  .tp-share-shell {
    max-width: 560px;
    width: 100%;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 1.1rem;
    padding-bottom: 2.25rem;
  }
  .tp-share-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.65rem;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-share-header-left {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    min-width: 0;
  }
  .tp-share-heading {
    margin: 0;
    font-size: 1.32rem;
    line-height: 1.25;
  }
  .tp-share-card {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1.15rem 1.2rem;
    border-radius: 16px;
    background: var(--tp-bg-card);
    border: 1px solid var(--tp-border);
    box-shadow: var(--tp-shadow);
  }
  .tp-share-matched-card,
  .tp-share-enrich-preview {
    display: flex;
    align-items: flex-start;
    gap: 0.85rem;
    padding: 0 0 0.95rem;
    border-radius: 0;
    background: transparent;
    border: none;
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-share-enrich-preview[hidden],
  .tp-share-enrich-status[hidden] {
    display: none !important;
  }
  .tp-share-poster {
    width: 56px;
    height: 84px;
    border-radius: 8px;
    object-fit: cover;
    flex-shrink: 0;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-solid);
    display: block;
  }
  .tp-share-matched-info {
    display: flex;
    flex-direction: column;
    gap: 0.28rem;
    min-width: 0;
    flex: 1;
  }
  .tp-share-badges {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
  }
  .tp-share-work-title {
    margin: 0;
    font-size: 0.98rem;
    font-weight: 700;
    line-height: 1.35;
    color: var(--tp-ink);
    word-break: break-word;
  }
  .tp-share-work-meta {
    margin: 0;
    font-size: 0.78rem;
    color: var(--tp-ink-secondary);
    line-height: 1.45;
  }
  .tp-share-matched-links {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
    margin-top: 0.12rem;
    font-size: 0.78rem;
  }
  .tp-share-source-url { overflow-wrap: anywhere; }
  .tp-share-enrich-status {
    margin: 0;
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    font-size: 0.78rem;
    color: var(--tp-ink-secondary);
  }
  .tp-share-enrich-status.is-loading::before {
    content: "";
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 2px solid var(--tp-border-strong);
    border-top-color: var(--tp-accent);
    flex-shrink: 0;
    animation: tp-share-spin 0.8s linear infinite;
  }
  @keyframes tp-share-spin {
    to { transform: rotate(360deg); }
  }
  .tp-share-nsfw-row {
    display: flex;
    align-items: center;
    padding-top: 0.1rem;
  }
  .tp-share-candidates {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .tp-share-section-label {
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--tp-ink-secondary);
  }
  .tp-share-candidate-list {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
  }
  .tp-share-candidate-chip {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    padding: 0.55rem 0.72rem;
    border-radius: 12px;
    background: var(--tp-bg-elevated);
    border: 1px solid var(--tp-border);
    color: var(--tp-ink);
    text-decoration: none;
    transition: border-color 0.15s ease, background 0.15s ease;
  }
  .tp-share-candidate-chip:hover {
    border-color: var(--tp-accent);
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
  }
  .tp-share-candidate-thumb {
    width: 34px;
    height: 51px;
    border-radius: 6px;
    object-fit: cover;
    flex-shrink: 0;
    border: 1px solid var(--tp-border);
  }
  .tp-share-candidate-meta {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    min-width: 0;
    flex: 1;
  }
  .tp-share-candidate-title {
    font-size: 0.86rem;
    font-weight: 700;
    color: var(--tp-ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tp-share-candidate-sub {
    font-size: 0.74rem;
    color: var(--tp-ink-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tp-share-candidate-action {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--tp-ctrl-xs);
    padding: 0 0.62rem;
    border-radius: 7px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
    font-size: 0.74rem;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
  }
  .tp-share-field-group {
    display: flex;
    flex-direction: column;
    gap: 0.42rem;
  }
  .tp-share-visibility-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.65rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--tp-border);
  }
  .tp-share-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.55rem;
    padding-top: 0.35rem;
  }
  @media (max-width: 768px) {
    .page-container:has(.tp-share-shell) {
      padding-bottom: calc(2rem + env(safe-area-inset-bottom, 0px));
    }
  }
  @media (max-width: 560px) {
    .tp-share-shell {
      gap: 0.85rem;
    }
    .tp-share-card {
      padding: 0.95rem 0.95rem;
      border-radius: 14px;
    }
    .tp-share-card .tp-control-grid-2 {
      grid-template-columns: 1fr;
    }
  }
`;
