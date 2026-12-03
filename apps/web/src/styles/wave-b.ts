export const WAVE_B_CSS = `
  /* Wave B — Profile Cold-Start Onboarding & Clean About Label */
  .gh-about-heading {
    font-family: var(--tp-font-sans); font-size: 0.82rem; color: var(--tp-ink);
  }
  .gh-about-edit-link {
    display: inline-flex; align-items: center; margin-left: 0.35rem;
    font-size: 0.82rem; white-space: nowrap;
  }
  .tp-me-onboarding-card {
    padding: 2.15rem 1.75rem; text-align: center; margin-bottom: 0;
    display: flex; flex-direction: column; align-items: center; gap: 0.7rem;
  }
  .tp-me-onboarding-title {
    font-size: 1.16rem; line-height: 1.38; margin: 0; color: var(--tp-ink);
  }
  .tp-me-onboarding-desc {
    max-width: 460px; margin: 0; font-size: 0.88rem; line-height: 1.65; color: var(--tp-ink-secondary);
  }
  .tp-me-onboarding-actions {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: center;
    gap: 0.6rem 0.75rem; margin-top: 0.4rem;
  }
  .tp-me-onboarding-discover {
    display: inline-flex; align-items: center; height: var(--tp-ctrl-md);
    padding: 0 0.4rem; font-size: 0.82rem; font-weight: 600;
    color: var(--tp-ink-secondary); text-decoration: none;
    transition: color 0.15s ease;
  }
  .tp-me-onboarding-discover:hover {
    color: var(--tp-accent);
  }

  /* Wave B — Zero-Post Blog Empty State Hygiene */
  [data-blog-page-status][hidden],
  .tp-blog-sort-switch[hidden],
  .tp-blog-stage-head[hidden],
  .tp-blog-write-cta[hidden],
  .tp-blog-workbench.is-zero-notes .tp-blog-stage-head,
  .tp-blog-workbench.is-zero-notes .tp-blog-mobile-stream {
    display: none !important;
  }

  /* Wave B — Library Empty States, Visitor Shared-0 Rail & Stable Add-Work Dialog */
  .tp-mobile-only-hint { display: none; }
  .pn-sidebar-shared-empty[hidden],
  .pn-filter-empty-state [hidden] {
    display: none !important;
  }
  .pn-sidebar-shared-empty {
    padding: 1.25rem 0.8rem; text-align: center;
    display: flex; flex-direction: column; align-items: center; gap: 0.7rem;
    color: var(--tp-ink-secondary); font-size: 0.8rem; line-height: 1.55;
  }
  .pn-sidebar-shared-empty p { margin: 0; }
  .tp-add-work-dialog {
    margin: min(10vh, 72px) auto auto;
  }
  .tp-add-work-panel[data-add-work-panel="search"] {
    min-height: 268px;
  }
  .tp-add-work-results {
    min-height: 210px;
  }

  /* Wave B — Work Detail Sparse Review Balance & 0-Rating Taste Hint */
  .tp-reviews-single {
    display: flex; flex-direction: column; gap: 1rem;
  }
  .tp-reviews-single > .study-card {
    margin-bottom: 0; width: 100%;
  }
  .tp-reviews-two {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.25rem; align-items: start;
  }
  .tp-reviews-two > .study-card {
    margin-bottom: 0; min-width: 0;
  }
  .tp-taste-zero-hint {
    margin: -0.25rem 0 0.75rem; font-size: 0.76rem; line-height: 1.45;
    color: var(--tp-ink-muted);
  }

  /* Wave B — Article Reader Author Card Sibling Alignment */
  .tp-author-card-actions {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem;
  }
  .tp-author-card-actions > .pill,
  .tp-author-card-actions > .tp-follow-ajax-form > .pill {
    height: var(--tp-ctrl-sm); box-sizing: border-box;
  }
  .tp-author-card-actions > .pill.tp-icon-pill {
    width: var(--tp-ctrl-sm); min-width: var(--tp-ctrl-sm); padding: 0;
  }

  @media (max-width: 768px) {
    .tp-desktop-only-ext { display: none !important; }
    .tp-mobile-only-hint { display: block; }
    .pn-workbench.is-empty-library .tp-mobile-toolbar { display: none !important; }
    .tp-me-onboarding-card { padding: 1.65rem 1.15rem; }

    /* Stable top-anchored Add-Work dialog on mobile: zero vertical jump while typing */
    .tp-add-work-dialog {
      width: calc(100vw - 24px); max-width: 560px;
      margin: 10vh auto auto; max-height: 78dvh;
      padding: 1rem 1rem 1.1rem;
    }
    .tp-add-work-panel[data-add-work-panel="search"] {
      min-height: 248px;
    }
    .tp-add-work-results {
      max-height: 44dvh; min-height: 196px;
    }

    /* Work Detail mobile 5-tier filter bar: clean wrap, zero viewport-edge clipping */
    .tp-work-tier-bar {
      flex-wrap: wrap; overflow-x: visible;
      gap: 0.36rem; padding-bottom: 0; margin: -0.1rem 0 0.85rem;
    }
    .tp-work-tier-pill {
      flex-shrink: 0; min-width: 0; height: 29px;
      padding: 0 0.56rem; font-size: 0.75rem;
    }
    .tp-reviews-two {
      grid-template-columns: minmax(0, 1fr); gap: 0.9rem;
    }

    /* Article Reader mobile comment sort pill polish */
    .tp-comment-sort-bar .tp-seg-btn {
      padding: 0 0.52rem; font-size: 0.72rem;
    }

    /* Work Editor mobile sticky save top bar & generous bottom clearance above floating dock */
    .pn-edit-shell {
      padding: 0 0 calc(124px + env(safe-area-inset-bottom, 0px));
    }
    .pn-edit-card-bar {
      position: sticky; top: 0; z-index: 45; box-sizing: border-box; width: auto; align-self: stretch;
      margin: -0.85rem -0.75rem 0.35rem; padding: 0.52rem 0.75rem;
      background: color-mix(in srgb, var(--tp-bg-solid) 95%, transparent);
      backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
      border-bottom: 1px solid var(--tp-border);
    }
    html[data-theme="light"] .pn-edit-card-bar {
      background: rgba(244, 245, 248, 0.96);
    }
    .pn-edit-footer {
      padding: 1rem 0 0.75rem;
    }
  }
`;
