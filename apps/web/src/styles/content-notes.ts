export const CONTENT_NOTES_CSS = `
  /* Dedicated Writing Entry CTA in 随笔 Header */
  .tp-blog-write-cta {
    height: var(--tp-ctrl-sm); padding: 0 0.85rem; font-size: 0.78rem; white-space: nowrap; text-decoration: none;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .tp-blog-write-first-cta {
    height: var(--tp-ctrl-md); padding: 0 1.05rem; font-size: 0.82rem; white-space: nowrap; text-decoration: none;
    display: inline-flex; align-items: center; justify-content: center;
  }

  /* Legacy Titleless Note Cards (Stream, Profile & Discover — locked 80x120 right-poster) */
  .tp-blog-compact-card.is-quick-note .tp-note-mini-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .tp-note-body-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.65rem; min-width: 0; }
  .tp-note-prose {
    flex: 1; min-width: 0; color: var(--tp-ink); font-size: 0.94rem; line-height: 1.68; overflow-wrap: anywhere;
  }
  .tp-note-prose.is-clickable-note { cursor: pointer; transition: color 0.14s ease; }
  .tp-note-prose.is-clickable-note:hover { color: var(--tp-accent-hover); }
  html[data-theme="light"] .tp-note-prose.is-clickable-note:hover { color: var(--tp-accent); }
  .tp-note-prose p { margin: 0 0 0.45em; }
  .tp-note-prose p:last-child { margin-bottom: 0; }
  .tp-note-prose blockquote {
    margin: 0.35em 0; padding-left: 0.75rem; border-left: 1px solid var(--tp-accent); color: var(--tp-ink-secondary);
  }
  .tp-note-prose code {
    font-family: var(--tp-font-mono); font-size: 0.85em; padding: 0.1rem 0.32rem;
    border-radius: 4px; background: var(--tp-bg-inset);
  }
  .tp-note-card-prose { margin: 0.35rem 0 0.2rem; font-size: 0.93rem; }
  .tp-note-submeta { margin-top: 0.22rem; }
  .tp-note-permalink { color: var(--tp-ink-secondary) !important; text-decoration: none; transition: color 0.14s ease; }
  .tp-note-permalink:hover { color: var(--tp-accent) !important; }
  .tp-note-private-badge {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center;
    width: var(--tp-badge-h, 22px); height: var(--tp-badge-h, 22px);
    padding: 0; border-radius: 999px; flex-shrink: 0;
    line-height: 1; vertical-align: middle;
    background: var(--tp-bg-inset); color: var(--tp-ink-muted);
    border: 1px solid var(--tp-border-strong);
  }
  .tp-note-private-badge svg { display: block; width: 11px; height: 11px; flex-shrink: 0; }
  html[data-theme="light"] .tp-note-private-badge {
    background: var(--tp-bg-inset); color: var(--tp-ink-secondary);
    border-color: var(--tp-border-strong);
  }
  .tp-note-works-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem; margin-top: 0.45rem; }
  .tp-note-work-pill { height: 26px; padding: 0 0.6rem; font-size: 0.74rem; border-radius: 8px; }
  .tp-note-card-footer,
  .tp-post-card-footer {
    display: flex; align-items: center; justify-content: space-between; gap: 0.45rem;
    font-size: 0.76rem; margin-top: 0.5rem; min-height: var(--tp-ctrl-xs, 28px);
  }
  .tp-post-card-footer.tp-feed-card-footer {
    margin-top: 0.5rem; width: 100%;
  }
  .tp-post-card-footer-compact {
    margin-top: 0.35rem;
  }
  .feed-media-main > .tp-post-card-footer {
    margin-top: 0;
  }
  .tp-blog-compact-card > .tp-post-card-footer {
    margin-top: 0;
  }
  .tp-note-card-footer-left,
  .tp-post-card-footer-left,
  .tp-post-card-footer-right,
  .tp-post-footer-right {
    display: flex; align-items: center; flex-wrap: wrap; gap: 0.42rem; min-width: 0;
  }
  .tp-post-card-footer-right,
  .tp-post-footer-right {
    flex-shrink: 0; margin-left: auto;
  }
  .tp-post-card-footer .tp-post-footer-ctrl {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.28rem;
    height: var(--tp-ctrl-xs, 28px); line-height: 1; white-space: nowrap;
    vertical-align: middle; border-radius: 7px; border: 1px solid transparent;
    background: transparent; padding: 0 0.2rem; font-family: inherit; font-size: 0.76rem;
    text-decoration: none;
    transition: color 0.15s ease, background 0.15s ease, border-color 0.15s ease;
  }
  .tp-post-card-footer .tp-post-footer-ctrl svg {
    display: block; flex-shrink: 0;
  }
  .tp-post-card-footer .tp-post-footer-read {
    padding-left: 0; padding-right: 0.22rem; font-weight: 600; color: var(--tp-accent);
  }
  .tp-post-card-footer .tp-post-footer-read:hover {
    color: var(--tp-accent-hover);
  }
  .tp-post-card-footer .tp-post-footer-icon {
    width: var(--tp-ctrl-xs, 28px); min-width: var(--tp-ctrl-xs, 28px); padding: 0;
    color: var(--tp-ink-muted);
  }
  .tp-post-card-footer .tp-post-footer-icon:hover {
    color: var(--tp-ink); background: var(--tp-bg-inset);
  }
  .tp-post-card-footer .comment-count-link {
    padding: 0 0.32rem; font-size: 0.75rem; font-weight: 500; color: var(--tp-ink-muted);
  }
  .tp-post-card-footer .comment-count-link:hover {
    color: var(--tp-accent); background: var(--tp-bg-inset);
  }
  .tp-post-card-footer .comment-quiet-note {
    padding: 0 0.15rem; font-size: 0.74rem; color: var(--tp-ink-muted);
  }
  .tp-post-card-footer .tp-article-like-btn {
    padding: 0 0.42rem; border-radius: 999px;
  }
  .tp-note-permalink-cta { font-weight: 600; color: var(--tp-accent); }

  /* Article Reader Bottom Monochrome Reaction Bar */
  .tp-article-reader-reaction {
    display: flex; align-items: center; flex-wrap: wrap; gap: 0.55rem;
    margin-top: 1.85rem;
  }
  .tp-article-reader-reaction + .essay-author-card {
    margin-top: 1.35rem;
  }
  .tp-note-reader-card .tp-article-reader-reaction {
    margin-top: 1.25rem;
  }
  .tp-article-reader-reaction .tp-reader-like-btn,
  .tp-article-reader-reaction .tp-reader-action-link {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem;
    height: var(--tp-ctrl-sm, 32px); min-width: var(--tp-ctrl-sm, 32px); padding: 0 0.68rem;
    border-radius: 999px; border: 1px solid var(--tp-border);
    background: transparent; color: var(--tp-ink-secondary);
    font-family: inherit; font-size: 0.78rem; font-weight: 600; line-height: 1; white-space: nowrap;
    text-decoration: none;
    transition: color 0.16s ease, background 0.16s ease, border-color 0.16s ease, transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .tp-article-reader-reaction .tp-reader-like-btn svg,
  .tp-article-reader-reaction .tp-reader-action-link svg {
    display: block; flex-shrink: 0;
  }
  .tp-article-reader-reaction .tp-reader-action-link:hover {
    color: var(--tp-ink); background: var(--tp-bg-inset); border-color: var(--tp-border-strong);
  }
  .tp-article-reader-reaction .tp-reader-like-btn:hover,
  .tp-article-reader-reaction .tp-reader-like-btn.is-liked {
    color: var(--tp-rose-ink); background: var(--tp-rose-bg); border-color: rgba(244, 63, 94, 0.3);
  }
  .tp-blog-time-post-link.is-quick-note { color: var(--tp-ink-secondary); }
  .pn-stage-essay-summary.is-quick-note-excerpt { color: var(--tp-ink); -webkit-line-clamp: 3; }
  .pn-stage-note-link { color: inherit; text-decoration: none; transition: color 0.14s ease; }
  .pn-stage-note-link:hover { color: var(--tp-accent); }

  /* Single-Column Titleless Note Reader */
  .essay-reader-shell.is-note-reader-shell,
  .essay-reader-shell.is-note-reader-shell:has([data-np-tab-panel="article"]:not([style*="display:none"])) {
    max-width: 760px;
  }
  .essay-reader-grid.is-note-reader { display: block; max-width: 720px; margin: 0 auto; }
  .tp-note-reader-card {
    background: transparent; border: 0; border-radius: 0; padding: 0; box-shadow: none;
  }
  .tp-note-reader-header {
    display: flex; flex-direction: column; gap: 0.75rem;
    padding-bottom: 1.1rem; border-bottom: 1px solid var(--tp-border); margin-bottom: 1.25rem;
  }
  .tp-note-reader-byline { margin-bottom: 0; gap: 0.7rem; }
  .tp-note-reader-author-col { display: flex; flex-direction: column; gap: 0.14rem; min-width: 0; }
  .tp-note-reader-handle { font-family: var(--tp-font-mono); font-size: 0.78rem; font-weight: 500; color: var(--tp-ink-secondary); }
  .tp-note-reader-meta-sub {
    display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; font-size: 0.76rem; color: var(--tp-ink-secondary);
  }
  .tp-note-reader-works { margin-top: 0; }
  .tp-note-reader-body { font-family: var(--tp-font-sans); font-size: 1.03rem; line-height: 1.82; color: var(--tp-ink); }
  .tp-note-reader-body > .essay-p:first-child { margin-top: 0; }
  .tp-note-reader-work-cards .essay-work-card { margin: 1.25rem 0 0; }
  .tp-note-reader-comments .tp-article-comments-section { margin-top: 1.65rem; padding-top: 1.35rem; }
  .tp-comment-eligibility-notice {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.65rem 1rem;
    padding: 0.9rem 1.05rem; margin: 0.4rem 0 1rem; border-radius: 12px;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border);
    color: var(--tp-ink-secondary); font-size: 0.84rem; line-height: 1.55;
  }
  .tp-comment-eligibility-notice p { margin: 0; flex: 1 1 240px; }
  .tp-comment-eligibility-link {
    display: inline-flex; align-items: center; flex-shrink: 0; font-weight: 600;
    color: var(--tp-accent); text-decoration: none; white-space: nowrap;
  }
  .tp-comment-eligibility-link:hover { color: var(--tp-accent-hover); text-decoration: underline; }

  /* Profile Cold-Start Onboarding, Clean About Label & Quiet Zero-Post Empty States (随笔 & 我) */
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
  [data-blog-page-status][hidden],
  .tp-blog-sort-switch[hidden],
  .tp-blog-stage-head[hidden],
  .tp-blog-write-cta[hidden],
  .tp-blog-workbench.is-zero-notes .tp-blog-stage-head,
  .tp-blog-workbench.is-zero-notes .tp-blog-mobile-stream { display: none !important; }
  .tp-blog-workbench.is-zero-notes { display: block !important; max-width: 820px; margin: 0 auto; }
  .tp-blog-workbench.is-zero-notes > .tp-blog-time-rail,
  .tp-blog-workbench.is-zero-notes .tp-blog-mobile-stream { display: none !important; }
  .tp-blog-workbench.is-empty-visitor .tp-blog-stage.is-empty-visitor-stage { padding: 2.25rem 1.5rem; }
  .tp-blog-zero-empty {
    padding: 2.4rem 1.25rem; text-align: center; color: var(--tp-ink-secondary); font-size: 0.9rem; line-height: 1.65;
    display: flex; flex-direction: column; align-items: center; gap: 0.9rem;
  }
  .tp-blog-zero-title { font-size: 1.08rem; font-weight: 700; color: var(--tp-ink); margin: 0 0 0.45rem; letter-spacing: -0.015em; }
  .tp-blog-zero-empty p, .tp-quiet-empty-inline p, .tp-quiet-empty-row p { margin: 0; }
  .tp-blog-zero-empty[hidden], .tp-blog-pagination[hidden] { display: none !important; }
  .tp-quiet-empty-inline {
    padding: 1.5rem 1.35rem; border-radius: 16px; border: 1px solid var(--tp-border); background: var(--tp-bg-elevated);
    display: flex; flex-direction: column; align-items: flex-start; gap: 0.75rem;
    color: var(--tp-ink-secondary); font-size: 0.88rem;
  }
  .tp-quiet-empty-row {
    padding: 1.45rem 1.4rem; border-radius: 16px; border: 1px solid var(--tp-border); background: var(--tp-bg-elevated);
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.85rem;
    color: var(--tp-ink-secondary); font-size: 0.88rem;
  }

  @media (max-width: 960px) {
    .essay-reader-main.tp-note-reader-card > .tp-note-reader-header { order: 0; }
    .essay-reader-main.tp-note-reader-card > .tp-note-reader-body { order: 1; }
    .essay-reader-main.tp-note-reader-card > .tp-article-reader-reaction { order: 2; }
    .essay-reader-main.tp-note-reader-card > .tp-note-reader-comments { order: 3; }
  }

  @media (max-width: 768px) {
    .tp-me-onboarding-card { padding: 1.65rem 1.15rem; }
    .tp-note-prose { font-size: 0.9rem; line-height: 1.62; }
    .tp-note-reader-card { padding: 0; border-radius: 0; }
    .tp-note-reader-body { font-size: 0.96rem; line-height: 1.75; }
    .tp-blog-workbench.is-empty-visitor .tp-blog-stage.is-empty-visitor-stage { padding: 1.75rem 0.75rem; }
  }
`;
