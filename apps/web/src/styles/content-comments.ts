export const CONTENT_COMMENTS_CSS = `
  /* Comments, Markdown Prose, Dual-Mode Composer & Comments Tab Context Card */
  .comment-list { margin-top: 0.75rem; padding-top: 0.55rem; border-top: 1px solid var(--tp-border); display: flex; flex-direction: column; gap: 0.35rem; }
  .comment-item { font-size: 0.81rem; line-height: 1.5; color: var(--tp-ink-secondary); background: transparent; padding: 0.28rem 0; border-radius: 0; display: flex; align-items: baseline; justify-content: space-between; gap: 0.65rem; }
  .comment-item:not(.tp-article-comment-item) { flex-wrap: wrap; row-gap: 0.15rem; }
  .comment-prose { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .comment-prose p { margin: 0 0 0.42em; }
  .comment-prose p:last-child,
  .comment-prose ul:last-child,
  .comment-prose ol:last-child,
  .comment-prose blockquote:last-child,
  .comment-prose pre:last-child,
  .comment-prose h3:last-child,
  .comment-prose h4:last-child { margin-bottom: 0; }
  .comment-prose h3.comment-md-h { margin: 0.25em 0 0.35em; font-size: 1.04rem; font-weight: 700; line-height: 1.38; color: var(--tp-ink); }
  .comment-prose h4.comment-md-h { margin: 0.25em 0 0.3em; font-size: 0.95rem; font-weight: 700; line-height: 1.4; color: var(--tp-ink); }
  .comment-prose blockquote { margin: 0.35em 0 0.45em; padding: 0.18rem 0 0.18rem 0.72rem; border-left: 2px solid var(--tp-accent); color: var(--tp-ink-secondary); }
  .comment-prose ul,
  .comment-prose ol { margin: 0.3em 0 0.45em; padding-left: 1.25rem; }
  .comment-prose li { margin: 0.14em 0; }
  .comment-prose code { font-family: var(--tp-font-mono); font-size: 0.84em; padding: 0.08rem 0.34rem; border-radius: 4px; background: var(--tp-bg-inset); color: var(--tp-ink); }
  .comment-prose pre { margin: 0.4em 0 0.5em; padding: 0.58rem 0.76rem; border-radius: 8px; background: var(--tp-bg-inset); border: 1px solid var(--tp-border); overflow-x: auto; }
  .comment-prose pre code { padding: 0; background: transparent; font-size: 0.8rem; line-height: 1.55; }
  .comment-prose a { color: var(--tp-accent); text-decoration: underline; text-underline-offset: 2px; }
  html[data-theme="light"] .comment-prose a { color: #1D4ED8; }
  .comment-prose del { opacity: 0.72; }
  .comment-author-link { color: var(--tp-ink); text-decoration: none; }
  .comment-author-link:hover { color: var(--tp-accent); }
  .comment-meta { display: inline-flex; align-items: center; gap: 0.45rem; font-size: 0.73rem; color: var(--tp-ink-muted); white-space: nowrap; flex-shrink: 0; margin-left: auto; }
  .comment-quiet-note { font-size: 0.74rem; color: var(--tp-ink-muted); }
  details.reply-drawer > summary { cursor: pointer; font-size: 0.76rem; color: var(--tp-ink-muted); list-style: none; user-select: none; display: inline-flex; align-items: center; gap: 0.3rem; }
  details.reply-drawer > summary::-webkit-details-marker { display: none; }
  details.reply-drawer > summary:hover { color: var(--tp-ink); }
  details.reply-drawer[open] > summary { display: none; }
  details.comment-more-drawer { margin: 0.15rem 0; }
  details.comment-more-drawer > summary.comment-more-summary { cursor: pointer; font-size: 0.75rem; font-weight: 600; color: var(--tp-accent); list-style: none; user-select: none; display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.15rem 0; }
  details.comment-more-drawer > summary.comment-more-summary::-webkit-details-marker { display: none; }
  details.comment-more-drawer:not(.tp-child-more-drawer)[open] > summary.comment-more-summary { display: none; }
  details.tp-child-more-drawer { margin: 0; }
  details.tp-child-more-drawer > summary.comment-more-summary { width: 100%; padding: 0.42rem 0 0.14rem; border: none; background: transparent; color: var(--tp-accent); font-size: 0.77rem; font-weight: 600; display: inline-flex; align-items: center; gap: 0.35rem; transition: color 0.14s ease; }
  details.tp-child-more-drawer:not([open]) > summary.comment-more-summary { padding-bottom: 0.08rem; }
  details.tp-child-more-drawer > summary.comment-more-summary:hover { color: var(--tp-ink); }
  details.tp-child-more-drawer:not([open]) .tp-replies-collapse-label { display: none; }
  details.tp-child-more-drawer[open] .tp-replies-expand-label { display: none; }
  details.tp-child-more-drawer[open] .tp-replies-chevron { transform: rotate(180deg); }
  details.tp-child-more-drawer[open] > .comment-more-items { margin-top: 0.18rem; padding-top: 0.12rem; border-top: 1px solid var(--tp-border); gap: 0; }
  .tp-replies-chevron { transition: transform 0.18s ease; flex-shrink: 0; }
  .comment-more-items { display: flex; flex-direction: column; gap: 0.35rem; }
  .comment-colon { margin-right: 0.35rem; color: var(--tp-ink-muted); }
  .comment-reply-form { display: flex; align-items: center; gap: 0.45rem; margin-top: 0.35rem; }
  .comment-reply-input { flex: 1; height: 34px; padding: 0 0.78rem; font-size: 0.8rem; line-height: 1; box-sizing: border-box; border: 1px solid var(--tp-border-strong); border-radius: 999px; background: var(--tp-bg-inset); color: var(--tp-ink); }
  .comment-reply-btn { height: 34px; padding: 0 0.88rem; font-size: 0.8rem; font-weight: 600; line-height: 1; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; border-radius: 999px; border: 1px solid var(--tp-border-strong); background: var(--tp-bg-elevated); color: var(--tp-ink); cursor: pointer; flex-shrink: 0; }
  .tp-article-comments-section { margin-top: 2.25rem; padding-top: 1.75rem; border-top: 1px solid var(--tp-border); gap: 1rem; }
  [data-np-tab-panel="comments"] .tp-article-comments-section { margin-top: 0.25rem; padding-top: 0; border-top: none; }
  .tp-article-comments-head { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
  .tp-comment-sort-bar { overflow: hidden; flex-shrink: 0; }
  .tp-comment-sort-bar .tp-seg-btn { height: 100%; padding: 0 0.62rem; font-size: 0.74rem; display: inline-flex; align-items: center; }
  .tp-article-reply-form { flex-direction: column; align-items: stretch; gap: 0.45rem; margin-top: 0; width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box; }
  .tp-article-reply-form.is-inline-mounted { margin: 0.48rem 0 0.2rem; padding: 0; border-radius: 0; background: transparent; border: none; }
  .tp-comment-composer-box { display: flex; flex-direction: column; width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box; background: var(--tp-bg-elevated); border: 1px solid var(--tp-border); border-radius: 12px; overflow: hidden; transition: border-color 0.16s ease, box-shadow 0.16s ease; }
  .tp-comment-composer-box:focus-within { border-color: var(--tp-accent); box-shadow: 0 0 0 3px var(--tp-accent-soft); }
  .tp-comment-composer-tools { display: flex; align-items: center; gap: 0.35rem; padding: 0.3rem 0.52rem; border-bottom: 1px solid var(--tp-border); min-width: 0; max-width: 100%; box-sizing: border-box; }
  .tp-comment-md-toolbar { display: flex; flex-wrap: nowrap; align-items: center; gap: 0.1rem; padding: 0; min-width: 0; flex: 1 1 0; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
  .tp-comment-md-toolbar::-webkit-scrollbar { display: none; }
  .tp-comment-md-toolbar button { box-sizing: border-box; width: var(--tp-ctrl-sm); height: var(--tp-ctrl-sm); border-radius: 6px; border: none; background: transparent; color: var(--tp-ink-muted); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-weight: 700; font-size: 0.85rem; flex-shrink: 0; transition: background 0.14s ease, color 0.14s ease; }
  .tp-comment-md-toolbar button:hover { background: var(--tp-bg-inset); color: var(--tp-ink); }
  .tp-comment-md-toolbar button:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: -2px; }
  .tp-comment-md-toolbar button.is-active,
  .tp-comment-md-toolbar button[aria-pressed="true"],
  .tp-comment-md-toolbar button.is-open { background: var(--tp-accent-soft); color: var(--tp-accent); }
  html[data-theme="light"] .tp-comment-md-toolbar button.is-active,
  html[data-theme="light"] .tp-comment-md-toolbar button[aria-pressed="true"],
  html[data-theme="light"] .tp-comment-md-toolbar button.is-open { background: rgba(59, 130, 246, 0.14); color: #1D4ED8; }
  .tp-comment-mode-switch { height: var(--tp-ctrl-sm); align-self: center; flex-shrink: 0; overflow: hidden; padding: 2px; border-radius: 8px; }
  .tp-comment-mode-switch .tp-seg-btn { height: 100%; padding: 0 0.56rem; font-size: 0.73rem; font-weight: 600; border-radius: 6px; line-height: 1; }
  html[data-theme="light"] .tp-comment-mode-switch { background: rgba(238, 241, 246, 0.92); border-color: rgba(15, 23, 42, 0.09); }
  html[data-theme="light"] .tp-comment-mode-switch .tp-seg-btn.is-active { background: #FFFFFF; color: var(--tp-ink); box-shadow: 0 1px 2px rgba(15, 23, 42, 0.12); }
  .tp-comment-link-bar { display: flex; align-items: center; gap: 0.28rem; padding: 0.34rem 0.52rem; border-bottom: 1px solid var(--tp-border); background: color-mix(in srgb, var(--tp-bg-inset) 56%, transparent); min-width: 0; box-sizing: border-box; }
  html[data-theme="light"] .tp-comment-link-bar { background: rgba(241, 245, 249, 0.78); }
  .tp-comment-link-bar[hidden] { display: none !important; }
  .tp-comment-link-input { flex: 1 1 0; min-width: 0; box-sizing: border-box; height: var(--tp-ctrl-xs); padding: 0 0.58rem; border: 1px solid var(--tp-border); border-radius: 7px; background: var(--tp-bg-elevated); color: var(--tp-ink); font-family: inherit; font-size: 0.78rem; line-height: 1; outline: none; transition: border-color 0.14s ease; }
  .tp-comment-link-input:focus { border-color: var(--tp-accent); }
  .tp-comment-link-input.is-invalid { border-color: var(--tp-rose-ink); }
  html[data-theme="light"] .tp-comment-link-input { background: #FFFFFF; border-color: rgba(15, 23, 42, 0.14); color: var(--tp-ink); }
  .tp-comment-link-action { box-sizing: border-box; width: var(--tp-ctrl-xs); height: var(--tp-ctrl-xs); min-width: var(--tp-ctrl-xs); padding: 0; border-radius: 7px; border: none; background: transparent; color: var(--tp-ink-secondary); display: inline-flex; align-items: center; justify-content: center; line-height: 1; cursor: pointer; flex-shrink: 0; transition: background 0.14s ease, color 0.14s ease; }
  .tp-comment-link-action[hidden] { display: none !important; }
  .tp-comment-link-action:hover { background: var(--tp-bg-hover); color: var(--tp-ink); }
  .tp-comment-link-action:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: -2px; }
  .tp-comment-link-action.is-apply { background: var(--tp-accent-soft); color: var(--tp-accent); }
  .tp-comment-link-action.is-apply:hover { background: var(--tp-accent-border); color: var(--tp-ink); }
  html[data-theme="light"] .tp-comment-link-action.is-apply { background: rgba(59, 130, 246, 0.14); color: #1D4ED8; }
  html[data-theme="light"] .tp-comment-link-action.is-apply:hover { background: rgba(59, 130, 246, 0.22); color: #1E40AF; }
  .tp-comment-link-action.is-remove:hover { color: var(--tp-rose-ink); background: var(--tp-rose-bg); }
  .tp-comment-live-stage,
  .tp-comment-composer-box .tp-comment-live-stage.comment-prose,
  .tp-article-comment-item .tp-comment-composer-box .tp-comment-live-stage.comment-prose { width: 100%; min-height: 68px; max-height: 280px; overflow-y: auto; box-sizing: border-box; margin: 0; padding: 0.72rem 0.88rem 0.35rem; font-size: 0.88rem; line-height: 1.6; color: var(--tp-ink); cursor: text; }
  .tp-comment-live-stage[hidden] { display: none !important; }
  .tp-article-reply-form.is-live-editor .tp-article-reply-textarea { display: none !important; }
  .tp-comment-live-stage .ProseMirror { outline: none; min-height: 46px; font-size: 0.88rem; line-height: 1.6; color: var(--tp-ink); caret-color: var(--tp-accent); word-break: break-word; overflow-wrap: anywhere; }
  .tp-comment-live-stage .ProseMirror > p { margin: 0 0 0.42em; }
  .tp-comment-live-stage .ProseMirror > p:last-child,
  .tp-comment-live-stage .ProseMirror > ul:last-child,
  .tp-comment-live-stage .ProseMirror > ol:last-child,
  .tp-comment-live-stage .ProseMirror > blockquote:last-child,
  .tp-comment-live-stage .ProseMirror > pre:last-child,
  .tp-comment-live-stage .ProseMirror > h3:last-child,
  .tp-comment-live-stage .ProseMirror > h4:last-child { margin-bottom: 0; }
  .tp-comment-live-stage .ProseMirror > h3 { margin: 0.25em 0 0.35em; font-size: 1.04rem; font-weight: 700; line-height: 1.38; color: var(--tp-ink); }
  .tp-comment-live-stage .ProseMirror > h4 { margin: 0.25em 0 0.3em; font-size: 0.95rem; font-weight: 700; line-height: 1.4; color: var(--tp-ink); }
  .tp-comment-live-stage .ProseMirror > blockquote { margin: 0.35em 0 0.45em; padding: 0.18rem 0 0.18rem 0.72rem; border-left: 2px solid var(--tp-accent); color: var(--tp-ink-secondary); font-size: inherit; }
  .tp-comment-live-stage .ProseMirror > blockquote p { margin: 0; }
  .tp-comment-live-stage .ProseMirror ul,
  .tp-comment-live-stage .ProseMirror ol { margin: 0.3em 0 0.45em; padding-left: 1.25rem; }
  .tp-comment-live-stage .ProseMirror li { margin: 0.14em 0; }
  .tp-comment-live-stage .ProseMirror li > p { margin: 0; }
  .tp-comment-live-stage .ProseMirror pre { margin: 0.4em 0 0.5em; padding: 0.58rem 0.76rem; border-radius: 8px; background: var(--tp-bg-inset); border: 1px solid var(--tp-border); overflow-x: auto; font-family: var(--tp-font-mono); font-size: 0.8rem; line-height: 1.55; }
  .tp-comment-live-stage .ProseMirror code { font-family: var(--tp-font-mono); font-size: 0.84em; padding: 0.08rem 0.34rem; border-radius: 4px; background: var(--tp-bg-inset); color: var(--tp-ink); }
  .tp-comment-live-stage .ProseMirror pre code { padding: 0; background: transparent; font-size: inherit; }
  .tp-comment-live-stage .ProseMirror a { color: var(--tp-accent); text-decoration: underline; text-underline-offset: 2px; }
  html[data-theme="light"] .tp-comment-live-stage .ProseMirror a { color: #1D4ED8; }
  .tp-comment-live-stage .ProseMirror p.is-editor-empty:first-child::before { content: attr(data-placeholder); color: var(--tp-ink-muted); float: left; height: 0; pointer-events: none; }
  .tp-comment-composer-box .tp-article-reply-textarea { width: 100%; height: auto !important; min-height: 68px; max-height: 280px; border: none !important; background: transparent !important; box-shadow: none !important; outline: none !important; resize: none !important; border-radius: 0 !important; padding: 0.72rem 0.88rem 0.35rem !important; font-size: 0.88rem !important; line-height: 1.6; color: var(--tp-ink); overflow-y: auto; }
  .tp-comment-composer-box .tp-article-reply-textarea:focus { border: none !important; box-shadow: none !important; outline: none !important; }
  .tp-article-reply-bar { display: flex; align-items: center; gap: 0.55rem; padding: 0.42rem 0.62rem 0.5rem; min-width: 0; box-sizing: border-box; }
  .tp-comment-char-count { font-size: 0.73rem; color: var(--tp-ink-muted); font-variant-numeric: tabular-nums; opacity: 0; transition: opacity 0.16s ease, color 0.16s ease; user-select: none; white-space: nowrap; }
  .tp-comment-composer-box.has-content .tp-comment-char-count { opacity: 0.72; }
  .tp-comment-composer-box.is-near-limit .tp-comment-char-count { opacity: 1; color: var(--tp-amber); font-weight: 600; }
  .tp-comment-composer-box.is-over-limit .tp-comment-char-count { opacity: 1; color: var(--tp-rose-ink); font-weight: 600; }
  .tp-comment-submit-group { display: inline-flex; align-items: center; gap: 0.4rem; margin-left: auto; flex-shrink: 0; }
  .tp-article-reply-form:not(.is-inline-mounted) .tp-comment-cancel-btn { display: none; }
  .tp-article-comments-items { display: flex; flex-direction: column; gap: 0; padding-bottom: 1.5rem; }
  .tp-article-comment-item { position: relative; z-index: 0; display: block; padding: 0.9rem 0; border-bottom: 1px solid var(--tp-border); font-size: 0.88rem; scroll-margin-top: 84px; }
  .tp-article-comment-item:last-child { border-bottom: none; }
  .comment-item.is-comment-highlighted,
  .tp-article-comment-item.is-comment-highlighted {
    position: relative;
    z-index: 0;
  }
  .comment-item.is-comment-highlighted::before,
  .tp-article-comment-item.is-comment-highlighted::before {
    content: "";
    position: absolute;
    inset: 0.14rem -0.5rem;
    border-radius: 10px;
    background: color-mix(in srgb, var(--tp-accent) 13%, transparent);
    box-shadow: inset 3px 0 0 var(--tp-accent);
    z-index: -1;
    pointer-events: none;
    transition: opacity 0.45s ease;
  }
  .tp-article-comment-item.is-child-comment.is-comment-highlighted::before {
    inset: 0.1rem -0.42rem;
  }
  html[data-theme="light"] .comment-item.is-comment-highlighted::before,
  html[data-theme="light"] .tp-article-comment-item.is-comment-highlighted::before {
    background: rgba(59, 130, 246, 0.11);
  }
  .tp-comment-row { display: flex; gap: 0.65rem; align-items: flex-start; width: 100%; min-width: 0; }
  .tp-comment-avatar { width: 28px; height: 28px; min-width: 28px; flex: 0 0 28px; font-size: 0.74rem; font-weight: 700; margin: 1px 0 0; color: #FFFFFF; background: linear-gradient(135deg, #3B82F6, #6366F1); border: 1px solid rgba(255, 255, 255, 0.22); box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3); flex-shrink: 0; }
  html[data-theme="light"] .tp-comment-avatar { box-shadow: 0 2px 6px rgba(15, 23, 42, 0.18); }
  .tp-comment-avatar[data-avatar-hue="1"] { background: linear-gradient(135deg, #F43F5E, #EC4899); }
  .tp-comment-avatar[data-avatar-hue="2"] { background: linear-gradient(135deg, #10B981, #0891B2); }
  .tp-comment-avatar[data-avatar-hue="3"] { background: linear-gradient(135deg, #8B5CF6, #D946EF); }
  .tp-comment-avatar[data-avatar-hue="4"] { background: linear-gradient(135deg, #F59E0B, #EA580C); }
  .tp-comment-avatar:has(img),
  .tp-comment-avatar.has-avatar-img { background: transparent; border: 1px solid var(--tp-border); box-shadow: none; }
  .tp-comment-avatar.is-deleted-user,
  html[data-theme="light"] .tp-comment-avatar.is-deleted-user { background: var(--tp-bg-inset); color: var(--tp-ink-muted); border: 1px solid var(--tp-border); box-shadow: none; }
  .tp-comment-body { display: flex; flex-direction: column; gap: 0; flex: 1; min-width: 0; }
  .tp-comment-head { display: flex; align-items: baseline; justify-content: space-between; gap: 0.5rem; min-height: 22px; }
  .tp-comment-author-meta { display: inline-flex; align-items: baseline; gap: 0.42rem; flex-wrap: wrap; min-width: 0; line-height: 1.35; }
  .tp-comment-author-name { font-size: 0.86rem; font-weight: 700; color: var(--tp-ink); }
  .tp-comment-author-deleted { color: var(--tp-ink-muted); font-weight: 600; }
  .tp-comment-floor { font-family: var(--tp-font-mono); font-size: 0.72rem; font-weight: 500; color: var(--tp-ink-muted); opacity: 0.72; padding: 0; border-radius: 0; background: transparent; flex-shrink: 0; margin-left: auto; font-variant-numeric: tabular-nums; }
  .tp-comment-reply-to { font-size: 0.74rem; font-weight: 500; color: var(--tp-ink-muted); background: transparent; padding: 0; border-radius: 0; white-space: nowrap; }
  .tp-comment-time { font-size: 0.73rem; color: var(--tp-ink-muted); font-weight: 400; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .tp-article-comment-item .comment-prose { width: 100%; font-size: 0.9rem; line-height: 1.65; color: var(--tp-ink); margin: 0.22rem 0 0.35rem; padding: 0; }
  .tp-comment-actions-row { display: flex; align-items: center; justify-content: flex-start; gap: 0.22rem; margin: 0 0 0 -0.45rem; padding: 0; width: calc(100% + 0.45rem); box-sizing: border-box; }
  .tp-comment-actions-row .comment-action-btn { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 0.28rem; height: var(--tp-ctrl-xs); min-height: var(--tp-ctrl-xs); padding: 0 0.45rem; border-radius: 7px; background: transparent; border: none; color: var(--tp-ink-muted); font-family: inherit; font-size: 0.75rem; font-weight: 500; line-height: 1; white-space: nowrap; cursor: pointer; transition: background 0.14s ease, color 0.14s ease, opacity 0.14s ease; }
  .tp-comment-actions-row .comment-action-btn:hover { background: rgba(255, 255, 255, 0.07); color: var(--tp-ink); }
  html[data-theme="light"] .tp-comment-actions-row .comment-action-btn:hover { background: rgba(15, 23, 42, 0.06); color: var(--tp-ink); }
  .tp-comment-actions-row .comment-like-btn [data-like-count]:empty { display: none; }
  .tp-comment-actions-row .comment-like-btn.is-liked,
  .tp-comment-actions-row .comment-reply-trigger.is-active { color: var(--tp-accent) !important; background: var(--tp-accent-soft) !important; }
  .tp-comment-actions-row .comment-report-btn,
  .tp-comment-actions-row .comment-delete-btn { margin-left: auto; width: var(--tp-ctrl-xs); min-width: var(--tp-ctrl-xs); height: var(--tp-ctrl-xs); padding: 0; justify-content: center; opacity: 0.6; }
  .tp-comment-actions-row .comment-report-btn svg,
  .tp-comment-actions-row .comment-delete-btn svg { display: block; flex-shrink: 0; }
  .tp-comment-actions-row .comment-report-btn:last-child,
  .tp-comment-actions-row .comment-delete-btn:last-child:not([data-confirming="true"]) { margin-right: calc((13px - var(--tp-ctrl-xs, 28px)) / 2); }
  .tp-comment-actions-row .comment-report-btn + .comment-delete-btn { margin-left: 0; }
  .tp-comment-actions-row .comment-report-btn:hover,
  .tp-comment-actions-row .comment-report-btn:focus-visible { opacity: 1; }
  .tp-comment-actions-row .comment-delete-btn:hover,
  .tp-comment-actions-row .comment-delete-btn:focus-visible { opacity: 1; color: #E11D48; background: rgba(225, 29, 72, 0.1); }
  .tp-comment-actions-row .comment-delete-btn[data-confirming="true"] { width: auto; justify-content: flex-end; padding: 0 0.45rem; margin-right: 0; opacity: 1; }
  .tp-comment-children { display: flex; flex-direction: column; gap: 0.25rem; margin-top: 0.5rem; margin-left: calc(28px + 0.65rem); padding: 0.65rem 0.75rem; border-radius: 12px; background: rgba(255, 255, 255, 0.04); border: none; }
  html[data-theme="light"] .tp-comment-children { background: rgba(15, 23, 42, 0.035); }
  .tp-comment-children:empty { display: none; }
  .tp-article-comment-item.is-child-comment { padding: 0.65rem 0; border-bottom: 1px solid var(--tp-border); font-size: 0.86rem; }
  .tp-article-comment-item.is-child-comment:first-child { padding-top: 0.52rem; }
  .tp-article-comment-item.is-child-comment:last-child { padding-bottom: 0.1rem; border-bottom: none; }
  .tp-article-comment-item.is-child-comment .tp-comment-avatar { width: 22px; height: 22px; min-width: 22px; flex: 0 0 22px; font-size: 0.66rem; }
  .tp-article-comment-item.is-child-comment .tp-comment-author-name { font-size: 0.83rem; }
  .tp-article-comment-item.is-child-comment .comment-prose { font-size: 0.86rem; line-height: 1.6; }
  .comment-like-btn { display: inline-flex; align-items: center; gap: 0.22rem; }
  .comment-like-btn.is-liked { color: var(--tp-accent) !important; }
  .comment-mention { color: var(--tp-accent); font-weight: 600; background: var(--tp-accent-soft); padding: 0.05rem 0.35rem; border-radius: 5px; }
  .comment-count-link { display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.75rem; color: var(--tp-ink-muted); text-decoration: none; transition: color 0.15s ease; }
  .comment-count-link:hover { color: var(--tp-accent); }
  .comment-replying-bar { display: inline-flex; align-items: center; gap: 0.3rem; height: 26px; padding: 0 0.55rem; border-radius: 999px; background: var(--tp-accent-soft); color: var(--tp-accent); font-size: 0.74rem; font-weight: 600; flex-shrink: 0; align-self: flex-start; }
  .comment-reply-form:not(.tp-article-reply-form) .comment-replying-bar { align-self: center; }
  .comment-replying-bar[hidden] { display: none !important; }
  .comment-replying-cancel { border: none; background: transparent; color: inherit; cursor: pointer; padding: 0 0.1rem; font-size: 0.86rem; line-height: 1; opacity: 0.8; }
  .comment-replying-cancel:hover { opacity: 1; }
  .comment-action-btn { border: none; background: transparent; color: var(--tp-ink-muted); font-size: 0.73rem; font-weight: 600; padding: 0.2rem 0.45rem; min-height: 26px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; border-radius: 5px; transition: color 0.14s ease, background 0.14s ease; }
  .comment-action-btn:hover { color: var(--tp-ink); background: var(--tp-bg-inset); }
  .comment-delete-btn { margin-left: 0.2rem; min-width: 26px; font-size: 0.85rem; line-height: 1; }
  .comment-delete-btn:hover { color: #E11D48; background: rgba(225, 29, 72, 0.1); }
  .comment-delete-btn[data-confirming="true"] { color: #FB7185 !important; background: rgba(225, 29, 72, 0.16) !important; padding: 0.15rem 0.42rem; font-size: 0.72rem; font-weight: 700; }

  /* Comments Tab Context Card */
  .tp-comments-context-card {
    background: var(--tp-bg-card); border: 1px solid var(--tp-border);
    border-radius: 16px; padding: 1rem 1.2rem; margin-bottom: 1.25rem;
    box-shadow: var(--tp-shadow); display: flex; flex-direction: column; gap: 0.65rem;
  }
  .tp-comments-ctx-top {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.65rem;
  }
  .tp-comments-ctx-author { display: inline-flex; align-items: center; gap: 0.6rem; min-width: 0; }
  .tp-comments-ctx-meta { display: flex; flex-direction: column; gap: 0.1rem; min-width: 0; }
  .tp-comments-ctx-name {
    color: var(--tp-ink); font-size: 0.88rem; text-decoration: none;
    display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 0.35rem;
  }
  .tp-comments-ctx-date { font-size: 0.74rem; color: var(--tp-ink-muted); }
  .tp-comments-ctx-back { height: 30px; padding: 0 0.75rem; font-size: 0.78rem; white-space: nowrap; }
  .tp-comments-ctx-title { font-size: 1.08rem; line-height: 1.38; margin: 0; }
  .tp-comments-ctx-title a { color: var(--tp-ink); text-decoration: none; }
  .tp-comments-ctx-title a:hover { color: var(--tp-accent); }
  .tp-comments-ctx-excerpt {
    margin: 0; font-size: 0.86rem; line-height: 1.62; color: var(--tp-ink-secondary);
  }
  .tp-comments-ctx-works { margin-top: 0.1rem; }

  .tp-article-reply-form,
  .tp-comment-composer-box,
  .tp-comment-live-stage,
  .tp-comment-composer-box .tp-article-reply-textarea { scroll-margin-bottom: 5.5rem; }
  @media (max-width: 768px) {
    .tp-article-reply-form,
    .tp-comment-composer-box,
    .tp-comment-live-stage,
    .tp-comment-composer-box .tp-article-reply-textarea,
    textarea,
    input[type="text"],
    input[type="email"],
    input[type="url"],
    input[type="search"] { scroll-margin-bottom: 6.5rem; }
    .tp-comment-row { gap: 0.5rem; min-width: 0; max-width: 100%; }
    .tp-article-comment-item { min-width: 0; max-width: 100%; }
    .tp-comment-children { margin-left: 2.1rem; padding: 0.55rem 0.65rem; min-width: 0; max-width: 100%; box-sizing: border-box; }
    .tp-article-comment-item .comment-meta { flex-wrap: wrap; gap: 0.2rem; }
    .tp-comment-composer-tools { padding: 0.24rem 0.28rem; gap: 0; overflow: visible; }
    .tp-comment-md-toolbar { justify-content: space-between; gap: 0; width: 100%; padding-right: 0; overflow-x: visible; }
    .tp-comment-md-toolbar button { flex: 1 1 0; width: auto; min-width: 0; max-width: 32px; height: var(--tp-ctrl-sm); padding: 0; }
    .tp-article-reply-bar { flex-wrap: nowrap; gap: 0.32rem; padding: 0.36rem 0.44rem 0.44rem; }
    .tp-comment-composer-box:not(.has-content) .tp-comment-char-count,
    .tp-article-reply-form.is-inline-mounted .tp-comment-composer-box:not(.is-near-limit):not(.is-over-limit) .tp-comment-char-count { display: none; }
    .tp-comment-char-count { font-size: 0.68rem; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .tp-comment-mode-switch { height: var(--tp-ctrl-sm); }
    .tp-comment-mode-switch .tp-seg-btn { padding: 0 0.44rem; font-size: 0.71rem; }
    .tp-comment-submit-group { gap: 0.28rem; }
    .tp-article-reply-bar .tp-btn-sm { height: var(--tp-ctrl-sm); padding: 0 0.62rem; font-size: 0.76rem; }
    .tp-article-reply-form.is-inline-mounted .tp-article-reply-bar { gap: 0.24rem; padding: 0.34rem 0.36rem 0.4rem; }
    .tp-article-reply-form.is-inline-mounted .tp-comment-mode-switch .tp-seg-btn { padding: 0 0.36rem; font-size: 0.69rem; }
    .tp-article-reply-form.is-inline-mounted .tp-comment-submit-group { gap: 0.22rem; }
    .tp-article-reply-form.is-inline-mounted .tp-article-reply-bar .tp-btn-sm { padding: 0 0.48rem; font-size: 0.73rem; }
    .tp-comment-link-bar { padding: 0.28rem 0.4rem; gap: 0.22rem; }
    .tp-comment-sort-bar .tp-seg-btn { padding: 0 0.52rem; font-size: 0.72rem; }
  }
`;
