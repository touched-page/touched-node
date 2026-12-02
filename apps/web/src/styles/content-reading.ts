export const CONTENT_READING_CSS = `
  .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem; align-items: start; }
  .grid-2 > * { min-width: 0; max-width: 100%; }
  @media (max-width: 768px) { .grid-2 { grid-template-columns: minmax(0, 1fr); } }

  .work-header-grid { display: grid; grid-template-columns: 175px minmax(0, 1fr); gap: 1.75rem; align-items: center; }
  @media (max-width: 640px) { .work-header-grid { grid-template-columns: 1fr; } }
  .work-cover-box { width: 175px; height: 262px; border-radius: 14px; box-shadow: 0 12px 28px -8px rgba(0, 0, 0, 0.52); overflow: hidden; position: relative; background: var(--tp-bg-inset); border: 1px solid var(--tp-border); flex-shrink: 0; }
  html[data-theme="light"] .work-cover-box { background: #E2E8F0; box-shadow: 0 12px 28px -8px rgba(15, 23, 42, 0.22); }
  .work-cover-box img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .work-rating-box { display: inline-flex; align-items: center; gap: 0.65rem; padding: 0.42rem 0.9rem; background: var(--tp-bg-inset); border: 1px solid var(--tp-border); border-radius: 10px; }
  .work-rating-score { font-size: 1.05rem; font-weight: 800; color: var(--tp-rose-ink); }

  .author-avatar {
    width: 34px; height: 34px; border-radius: 50%; display: inline-flex;
    align-items: center; justify-content: center; background: linear-gradient(135deg, #3B82F6, #6366F1); color: #FFFFFF;
    font-weight: 700; font-size: 0.84rem; flex-shrink: 0; overflow: hidden; position: relative;
  }
  .author-avatar:has(img),
  .author-avatar.has-avatar-img {
    background: transparent; border: 1px solid var(--tp-border); box-shadow: none;
  }
  .tp-avatar-img { width: 100%; height: 100%; object-fit: cover; border-radius: inherit; display: block; }
  .card-meta-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; margin-bottom: 0.45rem; }
  .card-meta-right { margin-left: auto; font-size: 0.75rem; color: var(--tp-ink-muted); }
  .impression-body { font-size: 0.93rem; line-height: 1.65; margin: 0.4rem 0 0; color: var(--tp-ink); }
  .tp-review-card-content { margin: 0.38rem 0 0; display: flex; flex-direction: column; align-items: flex-start; gap: 0.3rem; }
  .tp-review-lead { margin: 0; font-size: 0.93rem; font-weight: 600; line-height: 1.52; color: var(--tp-ink); overflow-wrap: anywhere; }
  .tp-review-card-body { margin: 0; font-size: 0.88rem; line-height: 1.66; color: var(--tp-ink-secondary); overflow-wrap: anywhere; width: 100%; }
  .tp-review-card-body.is-clamped { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; }
  .tp-review-card-content.is-truncated-lead:not(.is-expanded) .tp-review-card-body,
  .tp-card-expand-wrap.is-truncated-lead:not(.is-expanded) .tp-review-card-body { display: none; }
  .tp-review-card-content.is-truncated-lead.is-expanded .tp-review-lead,
  .tp-card-expand-wrap.is-truncated-lead.is-expanded .tp-review-lead { display: none; }
  .tp-card-expand-wrap { display: block; width: 100%; min-width: 0; }
  .tp-review-expand-btn { border: none; background: transparent; padding: 0.14rem 0; margin: 0; color: var(--tp-accent); font-family: var(--tp-font-sans); font-size: 0.79rem; font-weight: 600; line-height: 1.3; cursor: pointer; display: inline-flex; align-items: center; gap: 0.2rem; transition: color 0.14s ease, opacity 0.14s ease; }
  .tp-review-expand-btn:hover { text-decoration: underline; text-underline-offset: 3px; }
  .tp-review-expand-btn:focus-visible { outline: 2px solid var(--tp-accent); outline-offset: 2px; border-radius: 4px; }
  .tp-review-expand-btn[hidden] { display: none !important; }

  .feed-media-layout { display: grid; grid-template-columns: minmax(0, 1fr) 80px; gap: 0.95rem; align-items: start; }
  .feed-mini-poster { position: relative; display: block; width: 80px; height: 120px; border-radius: 8px; overflow: hidden; border: 1px solid var(--tp-poster-hairline); background: var(--tp-bg-inset); align-self: start; flex-shrink: 0; }
  .feed-mini-poster img { width: 100%; height: 100%; object-fit: cover; display: block; }

  .timeline-list { position: relative; padding-left: 1.25rem; border-left: 2px solid var(--tp-border-strong); display: flex; flex-direction: column; gap: 0.75rem; }
  .timeline-node { position: relative; background: var(--tp-bg-elevated); border: 1px solid var(--tp-border); border-radius: 14px; padding: 0.85rem 1.1rem; box-shadow: var(--tp-shadow); }
  .timeline-node::before { content: ""; position: absolute; left: -1.62rem; top: 1.1rem; width: 9px; height: 9px; border-radius: 50%; background: var(--tp-accent); border: 2px solid var(--tp-bg); }

  .comment-list { margin-top: 0.75rem; padding-top: 0.55rem; border-top: 1px solid var(--tp-border); display: flex; flex-direction: column; gap: 0.35rem; }
  .comment-item { font-size: 0.81rem; line-height: 1.5; color: var(--tp-ink-secondary); background: transparent; padding: 0.28rem 0; border-radius: 0; display: flex; align-items: baseline; justify-content: space-between; gap: 0.65rem; }
  .comment-item:not(.tp-article-comment-item) { flex-wrap: wrap; row-gap: 0.15rem; }
  .comment-prose { flex: 1; min-width: 0; overflow-wrap: anywhere; }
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
  details.tp-child-more-drawer > summary.comment-more-summary { width: 100%; padding: 0.05rem 0 0.28rem; border: none; background: transparent; color: var(--tp-ink-secondary); font-size: 0.77rem; font-weight: 600; display: inline-flex; align-items: center; gap: 0.35rem; transition: color 0.14s ease; }
  details.tp-child-more-drawer:not([open]) > summary.comment-more-summary { padding-bottom: 0.05rem; }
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
  .tp-comment-composer-tools { display: flex; align-items: center; justify-content: space-between; gap: 0.35rem; padding: 0.3rem 0.52rem; border-bottom: 1px solid var(--tp-border); min-width: 0; max-width: 100%; box-sizing: border-box; }
  .tp-comment-md-toolbar { display: flex; flex-wrap: nowrap; align-items: center; gap: 0.1rem; padding: 0; min-width: 0; flex: 1 1 0; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
  .tp-comment-md-toolbar::-webkit-scrollbar { display: none; }
  .tp-comment-md-toolbar button { width: var(--tp-ctrl-xs); height: var(--tp-ctrl-xs); border-radius: 6px; border: none; background: transparent; color: var(--tp-ink-muted); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-weight: 700; font-size: 0.85rem; flex-shrink: 0; transition: background 0.14s ease, color 0.14s ease; }
  .tp-comment-md-toolbar button:hover { background: var(--tp-bg-inset); color: var(--tp-ink); }
  .tp-comment-preview-btn { box-sizing: border-box; height: var(--tp-ctrl-xs); padding: 0 0.56rem; border-radius: 6px; border: none; background: transparent; color: var(--tp-ink-muted); font-family: inherit; font-size: 0.74rem; font-weight: 600; line-height: 1; display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; flex-shrink: 0; cursor: pointer; transition: background 0.14s ease, color 0.14s ease; }
  .tp-comment-preview-btn:hover { background: var(--tp-bg-inset); color: var(--tp-ink); }
  .tp-comment-preview-stage { min-height: 74px; padding: 0.72rem 0.88rem; border: none; border-radius: 0; background: transparent; }
  .tp-comment-preview-stage[hidden] { display: none !important; }
  .tp-article-reply-form.is-previewing .tp-article-reply-textarea { display: none !important; }
  .tp-comment-composer-box .tp-article-reply-textarea { width: 100%; height: auto !important; min-height: 68px; max-height: 280px; border: none !important; background: transparent !important; box-shadow: none !important; outline: none !important; resize: none !important; border-radius: 0 !important; padding: 0.72rem 0.88rem 0.35rem !important; font-size: 0.88rem !important; line-height: 1.6; color: var(--tp-ink); overflow-y: auto; }
  .tp-comment-composer-box .tp-article-reply-textarea:focus { border: none !important; box-shadow: none !important; outline: none !important; }
  .tp-article-reply-bar { display: flex; align-items: center; justify-content: space-between; gap: 0.65rem; padding: 0.38rem 0.62rem 0.5rem 0.88rem; }
  .tp-comment-char-count { font-size: 0.73rem; color: var(--tp-ink-muted); font-variant-numeric: tabular-nums; opacity: 0; transition: opacity 0.16s ease, color 0.16s ease; user-select: none; white-space: nowrap; }
  .tp-comment-composer-box.has-content .tp-comment-char-count { opacity: 0.72; }
  .tp-comment-composer-box.is-near-limit .tp-comment-char-count { opacity: 1; color: var(--tp-amber); font-weight: 600; }
  .tp-comment-submit-group { display: inline-flex; align-items: center; gap: 0.4rem; margin-left: auto; flex-shrink: 0; }
  .tp-article-reply-form:not(.is-inline-mounted) .tp-comment-cancel-btn { display: none; }
  .tp-article-comments-items { display: flex; flex-direction: column; gap: 0; }
  .tp-article-comment-item { display: block; padding: 0.9rem 0; border-bottom: 1px solid var(--tp-border); font-size: 0.88rem; }
  .tp-article-comment-item:last-child { border-bottom: none; }
  .tp-comment-row { display: flex; gap: 0.65rem; align-items: flex-start; width: 100%; min-width: 0; }
  .tp-comment-avatar { width: 28px; height: 28px; min-width: 28px; flex: 0 0 28px; font-size: 0.74rem; font-weight: 700; margin: 1px 0 0; color: #FFFFFF; background: linear-gradient(135deg, #3B82F6, #6366F1); border: 1px solid rgba(255, 255, 255, 0.22); box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3); flex-shrink: 0; }
  html[data-theme="light"] .tp-comment-avatar { box-shadow: 0 2px 6px rgba(15, 23, 42, 0.18); }
  .tp-comment-avatar[data-avatar-hue="1"] { background: linear-gradient(135deg, #F43F5E, #EC4899); }
  .tp-comment-avatar[data-avatar-hue="2"] { background: linear-gradient(135deg, #10B981, #0891B2); }
  .tp-comment-avatar[data-avatar-hue="3"] { background: linear-gradient(135deg, #8B5CF6, #D946EF); }
  .tp-comment-avatar[data-avatar-hue="4"] { background: linear-gradient(135deg, #F59E0B, #EA580C); }
  .tp-comment-avatar:has(img),
  .tp-comment-avatar.has-avatar-img { background: transparent; border: 1px solid var(--tp-border); box-shadow: none; }
  .tp-comment-body { display: flex; flex-direction: column; gap: 0; flex: 1; min-width: 0; }
  .tp-comment-head { display: flex; align-items: baseline; justify-content: space-between; gap: 0.5rem; min-height: 22px; }
  .tp-comment-author-meta { display: inline-flex; align-items: baseline; gap: 0.42rem; flex-wrap: wrap; min-width: 0; line-height: 1.35; }
  .tp-comment-author-name { font-size: 0.86rem; font-weight: 700; color: var(--tp-ink); }
  .tp-comment-floor { font-family: var(--tp-font-mono); font-size: 0.72rem; font-weight: 500; color: var(--tp-ink-muted); opacity: 0.72; padding: 0; border-radius: 0; background: transparent; flex-shrink: 0; margin-left: auto; font-variant-numeric: tabular-nums; }
  .tp-comment-reply-to { font-size: 0.74rem; font-weight: 500; color: var(--tp-ink-muted); background: transparent; padding: 0; border-radius: 0; white-space: nowrap; }
  .tp-comment-time { font-size: 0.73rem; color: var(--tp-ink-muted); font-weight: 400; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .tp-article-comment-item .comment-prose { width: 100%; font-size: 0.9rem; line-height: 1.65; color: var(--tp-ink); margin: 0.22rem 0 0.35rem; padding: 0; }
  .tp-comment-actions-row { display: flex; align-items: center; justify-content: flex-start; gap: 0.22rem; margin: 0 0 0 -0.45rem; padding: 0; }
  .tp-comment-actions-row .comment-action-btn { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 0.28rem; height: var(--tp-ctrl-xs); min-height: var(--tp-ctrl-xs); padding: 0 0.45rem; border-radius: 7px; background: transparent; border: none; color: var(--tp-ink-muted); font-family: inherit; font-size: 0.75rem; font-weight: 500; line-height: 1; white-space: nowrap; cursor: pointer; transition: background 0.14s ease, color 0.14s ease, opacity 0.14s ease; }
  .tp-comment-actions-row .comment-action-btn:hover { background: rgba(255, 255, 255, 0.07); color: var(--tp-ink); }
  html[data-theme="light"] .tp-comment-actions-row .comment-action-btn:hover { background: rgba(15, 23, 42, 0.06); color: var(--tp-ink); }
  .tp-comment-actions-row .comment-like-btn [data-like-count]:empty { display: none; }
  .tp-comment-actions-row .comment-like-btn.is-liked,
  .tp-comment-actions-row .comment-reply-trigger.is-active { color: var(--tp-accent) !important; background: var(--tp-accent-soft) !important; }
  .tp-comment-actions-row .comment-delete-btn { margin-left: auto; width: var(--tp-ctrl-xs); min-width: var(--tp-ctrl-xs); padding: 0; opacity: 0.65; }
  .tp-comment-actions-row .comment-delete-btn:hover { opacity: 1; color: #E11D48; background: rgba(225, 29, 72, 0.1); }
  .tp-comment-actions-row .comment-delete-btn[data-confirming="true"] { width: auto; padding: 0 0.45rem; opacity: 1; }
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
  .comment-spoiler { background: var(--tp-ink-muted); color: transparent; border-radius: 4px; padding: 0 0.25rem; cursor: pointer; transition: color 0.15s ease, background 0.15s ease; }
  .comment-spoiler:hover { background: var(--tp-bg-inset); color: var(--tp-ink); }

  details.quick-mark-drawer > summary { list-style: none; cursor: pointer; user-select: none; display: inline-flex; }
  details.quick-mark-drawer > summary::-webkit-details-marker { display: none; }
  details.quick-mark-drawer[open] > summary { margin-bottom: 0.85rem; }
  form button.pill { align-self: flex-start; justify-content: center; }
  .pn-stage-composer { margin-bottom: 0.75rem; min-width: 0; }
  .pn-stage-composer[open] > form { animation: fadeUp 0.3s cubic-bezier(0.22, 1, 0.36, 1); }
  @supports (interpolate-size: allow-keywords) {
    .pn-stage-composer { interpolate-size: allow-keywords; }
    .pn-stage-composer::details-content {
      block-size: 0; overflow: clip; transition: block-size 0.3s cubic-bezier(0.22, 1, 0.36, 1), content-visibility 0.3s allow-discrete;
    }
    .pn-stage-composer[open]::details-content { block-size: auto; }
  }

  .essay-reader-shell { max-width: 820px; margin: 0 auto; padding: 1.25rem 0 3rem; }
  textarea { scrollbar-width: thin; scrollbar-color: var(--tp-border-strong) transparent; }
  .np-ruby-badge { white-space: nowrap; }
  :lang(ko), [data-lang="ko"] { word-break: keep-all; overflow-wrap: break-word; }
  :lang(ja), [data-lang="ja"], :lang(zh), [data-lang="zh"] { line-break: strict; font-feature-settings: "palt" 1; }
  @media (min-width: 769px) { .pn-sidebar { min-height: 520px; } }
  .hl-selector { appearance: none; -webkit-appearance: none; width: auto; min-width: 0; padding: 0.16rem 1.45rem 0.16rem 0.58rem; border: 1px solid var(--tp-border); border-radius: 999px; background-color: var(--tp-bg-inset); background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='11' height='11' viewBox='0 0 24 24' fill='none' stroke='%23A1A1AA' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 0.45rem center; color: var(--tp-ink-secondary); font: inherit; font-size: 0.74rem; font-weight: 600; cursor: pointer; outline: none; }
  .essay-feed-layout { display: grid; grid-template-columns: minmax(0, 1fr) 80px; gap: 0.95rem; align-items: start; }
  .essay-feed-layout > div { min-width: 0; }
  .essay-feed-layout > .essay-feed-cover { position: relative; display: block; width: 80px; height: 120px; border-radius: 8px; overflow: hidden; border: 1px solid var(--tp-poster-hairline); background: var(--tp-bg-inset); align-self: start; flex-shrink: 0; }
  .essay-feed-cover img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .essay-work-header { position: relative; isolation: isolate; display: grid; grid-template-columns: 86px minmax(0, 1fr); align-items: start; gap: 1.5rem; padding: 2rem 1.5rem; margin-bottom: 2rem; overflow: hidden; border-radius: 18px; background: var(--tp-bg-inset); }
  .essay-header-backdrop { position: absolute; inset: -12%; width: 124%; height: 124%; object-fit: cover; filter: blur(30px); opacity: 0.14; z-index: -1; }
  .essay-header-cover img { display: block; width: 86px; aspect-ratio: 2 / 3; object-fit: cover; border-radius: 10px; box-shadow: var(--tp-shadow); }
  .essay-header-copy { min-width: 0; }
  .essay-header-copy .essay-byline { margin-bottom: 0; }
  .essay-reader-actions { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 2.5rem; font-size: 0.82rem; }
  .essay-reader-actions > a,
  .tp-writer-header-left > a.tp-link-muted {
    box-sizing: border-box; display: inline-flex; align-items: center; height: var(--tp-ctrl-sm, 32px);
    line-height: 1; white-space: nowrap; color: var(--tp-ink-secondary);
  }
  .essay-title { font-size: 2rem; line-height: 1.3; letter-spacing: -0.025em; margin: 0 0 1.5rem; overflow-wrap: anywhere; }
  .essay-byline { color: var(--tp-ink-muted); font-size: 0.8rem; row-gap: 0.65rem; margin-bottom: 2.75rem; }
  .essay-body { color: var(--tp-ink); font-family: var(--tp-font-serif, Georgia, serif); font-size: 1.08rem; line-height: 1.95; overflow-wrap: anywhere; }
  .essay-p, .ProseMirror > p { margin: 1.4em 0; }
  .essay-h2, .ProseMirror > h1, .ProseMirror > h2 { font-size: 1.4rem; line-height: 1.5; margin: 2.5rem 0 1rem; font-weight: 700; }
  .essay-h3, .ProseMirror > h3 { font-size: 1.18rem; line-height: 1.5; margin: 1.9rem 0 0.75rem; font-weight: 700; color: var(--tp-ink); }
  .essay-quote, .ProseMirror > blockquote { margin: 2rem 0; padding: 0.45rem 0 0.45rem 1.4rem; border-left: 1px solid var(--tp-accent); color: var(--tp-ink-secondary); font-size: 1.13rem; }
  .ProseMirror > blockquote p { margin: 0; }
  .essay-body ul, .essay-body ol { margin: 1.25rem 0; padding-left: 1.5rem; }
  .essay-body li { margin: 0.4rem 0; }
  .essay-body pre { margin: 1.5rem 0; padding: 1rem 1.15rem; border-radius: 12px; background: var(--tp-bg-inset); border: 1px solid var(--tp-border); font-family: var(--tp-font-mono, monospace); font-size: 0.88rem; line-height: 1.7; overflow-x: auto; }
  .essay-body code { font-family: var(--tp-font-mono, monospace); font-size: 0.88em; padding: 0.14rem 0.38rem; border-radius: 5px; background: var(--tp-bg-inset); }
  .essay-body pre code { padding: 0; background: transparent; font-size: inherit; }
  .essay-body hr { border: 0; border-top: 1px solid var(--tp-border); margin: 2.25rem 0; }
  .essay-body table { width: 100%; border-collapse: collapse; margin: 1.5rem 0; font-family: var(--tp-font-sans); font-size: 0.9rem; }
  .essay-body th, .essay-body td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tp-border); text-align: left; }
  .essay-body th { font-weight: 700; color: var(--tp-ink); background: var(--tp-bg-inset); }
  .essay-work-card { margin: 2.25rem 0; font-family: var(--tp-font-sans); font-size: 0.95rem; }
  .essay-work-card .work-card { max-width: 100%; }
  .essay-author-card { display: flex; align-items: flex-start; gap: 1rem; border-top: 1px solid var(--tp-border); padding: 2rem 0; margin-top: 3rem; }
  .essay-author-card > div { min-width: 0; }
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
  .np-follow-dialog { width: min(520px, 92vw); max-height: 82vh; padding: 1.25rem 1.45rem 1.4rem; border-radius: 18px; border: 1px solid var(--tp-border-strong); background: var(--tp-surface-popover); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); color: var(--tp-ink); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 24px 56px rgba(0, 0, 0, 0.68); }
  .np-follow-dialog::backdrop { background: rgba(0, 0, 0, 0.64); backdrop-filter: blur(6px); }
  html[data-theme="light"] .np-follow-dialog { border-color: var(--tp-border); box-shadow: var(--tp-shadow); }
  html[data-theme="light"] .np-follow-dialog::backdrop { background: rgba(15, 23, 42, 0.28); }
  .np-follow-dialog-head { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding-bottom: 0.85rem; border-bottom: 1px solid var(--tp-border); margin-bottom: 0.35rem; }
  .np-follow-dialog-head form { display: inline-flex; align-items: center; margin: 0; }
  .np-follow-dialog-tabs { display: inline-flex; align-items: center; gap: 0.35rem; }
  .np-follow-dialog-tabs .pill { height: var(--tp-ctrl-sm); }
  .np-follow-close-btn { width: var(--tp-ctrl-sm); height: var(--tp-ctrl-sm); padding: 0 !important; justify-content: center; border-radius: 8px; }
  .np-follow-list { display: flex; flex-direction: column; max-height: 60vh; overflow-y: auto; }
  .np-follow-user { display: flex; align-items: center; gap: 0.85rem; padding: 0.85rem 0; border-bottom: 1px solid var(--tp-border); }
  .np-follow-user:last-child { border-bottom: none; }
  .np-follow-avatar { width: 38px; height: 38px; font-size: 0.88rem; text-decoration: none; }
  .np-follow-user-copy { flex: 1; min-width: 0; }
  .np-follow-user-head { display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; }
  .np-follow-user-name { color: var(--tp-ink); text-decoration: none; font-size: 0.92rem; display: inline-flex; align-items: baseline; gap: 0.38rem; flex-wrap: wrap; min-width: 0; }
  .np-follow-user-handle { font-size: 0.76rem; color: var(--tp-ink-muted); font-weight: 500; }
  .np-follow-user-name:hover strong { color: var(--tp-accent); }
  .np-follow-user-bio { margin: 0.24rem 0 0; color: var(--tp-ink-secondary); font-size: 0.82rem; line-height: 1.5; }
  .np-follow-empty { margin: 1.5rem 0; text-align: center; color: var(--tp-ink-muted); font-size: 0.85rem; }
  .blog-column { max-width: 820px; margin: 0 auto; }
  .tp-blog-workbench .blog-column { max-width: none; margin: 0; }
  .blog-column .study-card,
  .pn-stage.tp-blog-stage .blog-column .study-card { padding: 1.15rem 0 !important; background: none !important; border: 0 !important; border-bottom: 1px solid var(--tp-border) !important; border-radius: 0 !important; box-shadow: none !important; margin-bottom: 0 !important; }
  .tp-blog-compact-card { display: flex; flex-direction: column; gap: 0.45rem; }
  .tp-post-card-body-row { display: block; width: 100%; min-width: 0; }
  .tp-post-card-body-row.has-work-cover { display: grid; grid-template-columns: minmax(0, 1fr) 80px; gap: 0.95rem; align-items: start; }
  .tp-blog-compact-card .pn-mob-cover { position: relative; width: 80px; height: 120px; border-radius: 8px; overflow: hidden; border: 1px solid var(--tp-poster-hairline); background: var(--tp-bg-inset); align-self: start; display: block; flex-shrink: 0; }
  .tp-blog-compact-card .pn-mob-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .tp-blog-compact-card .pn-mob-body { display: flex; flex-direction: column; gap: 0.3rem; min-width: 0; }
  .tp-blog-compact-card .pn-mob-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.6rem; min-width: 0; }
  .tp-blog-compact-card .pn-mob-title { font-size: 1.08rem !important; font-weight: 650; line-height: 1.38 !important; color: var(--tp-ink); margin: 0 !important; flex: 1; min-width: 0; word-break: break-word; }
  .tp-blog-compact-card .pn-mob-title a:hover { color: var(--tp-accent) !important; }
  .tp-blog-head-actions { display: inline-flex; align-items: center; gap: 0.35rem; margin-left: auto; flex-shrink: 0; }
  .tp-blog-compact-card .pn-mob-edit-trigger { width: 26px; height: 26px; border-radius: 6px; border: 1px solid var(--tp-border); background: transparent; color: var(--tp-ink-secondary); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease; }
  .tp-blog-compact-card .pn-mob-edit-trigger:hover { border-color: var(--tp-border-strong); color: var(--tp-ink); background: var(--tp-bg-inset); }
  .tp-blog-compact-card .pn-mob-edit-trigger.tp-blog-delete-btn:hover { color: #E11D48; border-color: rgba(225, 29, 72, 0.38); background: rgba(225, 29, 72, 0.1); }
  .tp-blog-compact-card .pn-mob-submeta { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; }
  .tp-blog-work-badge { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; height: var(--tp-badge-h, 22px); padding: 0 0.48rem; border-radius: 5px; font-size: 0.7rem; font-weight: 600; background: var(--tp-bg-inset); border: 1px solid var(--tp-border); color: var(--tp-ink-secondary); text-decoration: none; line-height: 1; white-space: nowrap; }
  .tp-blog-work-badge:hover { color: var(--tp-ink); border-color: var(--tp-border-strong); }
  .tp-blog-compact-card .pn-mob-meta-text { font-size: 0.74rem; color: var(--tp-ink-muted); font-variant-numeric: tabular-nums; }
  .tp-blog-compact-card .pn-mob-note { margin: 0.1rem 0 0 !important; font-size: 0.86rem; line-height: 1.56; color: var(--tp-ink-secondary); }
  .tp-blog-compact-card .pn-mob-note:empty { display: none; }
  .tp-blog-stage { padding: 1.35rem 1.75rem 1.45rem; gap: 0.25rem; }
  .tp-blog-stage-head { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; padding-bottom: 0.85rem; border-bottom: 1px solid var(--tp-border); }
  .tp-blog-stage-title-group { display: flex; align-items: center; gap: 0.65rem; flex-wrap: wrap; }
  .tp-blog-stage-actions { display: inline-flex; align-items: center; gap: 0.5rem; margin-left: auto; }
  .tp-blog-all-row { padding-left: 0.65rem !important; margin-bottom: 0.25rem; font-weight: 600; }
  .tp-blog-time-post-link { text-decoration: none; padding-left: 0.65rem !important; }
  .tp-blog-row-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--tp-border-strong); flex-shrink: 0; margin: 0 2px; transition: background 0.14s ease, transform 0.14s ease; }
  .tp-blog-time-post-link:hover .tp-blog-row-dot { background: var(--tp-accent); transform: scale(1.25); }
  .tp-blog-row-date { font-family: var(--tp-font-mono); font-size: 0.7rem; font-variant-numeric: tabular-nums; color: var(--tp-ink-secondary); flex-shrink: 0; margin-left: auto; }
  .tp-blog-year-group { margin-bottom: 4px; }
  .tp-blog-time-rail .pn-group-title { background: transparent; color: var(--tp-ink); font-weight: 650; }
  .tp-blog-time-rail .pn-group-title:hover { background: rgba(255, 255, 255, 0.055); }
  html[data-theme="light"] .tp-blog-time-rail .pn-group-title:hover { background: rgba(15, 23, 42, 0.045); }
  .tp-blog-year-title { font-size: 0.78rem; font-weight: 700; color: var(--tp-ink); background: transparent; }
  .tp-blog-year-months { display: flex; flex-direction: column; gap: 1px; padding: 2px 0 4px 0.55rem; margin-left: 0.52rem; border-left: 1px solid var(--tp-border); }
  .tp-blog-month-title { padding: 0.28rem 0.42rem; font-size: 0.74rem; font-weight: 600; color: var(--tp-ink-secondary); background: transparent; }
  .tp-blog-month-title:hover { color: var(--tp-ink); }
  .tp-blog-expand-rail-btn { display: none; }
  @media (min-width: 769px) {
    .tp-blog-workbench.is-sidebar-collapsed { grid-template-columns: minmax(0, 1fr); gap: 0; }
    .tp-blog-workbench.is-sidebar-collapsed > .tp-blog-time-rail { display: none; }
    .tp-blog-workbench.is-sidebar-collapsed .tp-blog-expand-rail-btn { display: inline-flex; }
    .tp-blog-workbench:not(.is-sidebar-collapsed):not(.is-blog-filtered) .tp-blog-stage-heading { display: none; }
  }
  .tp-blog-time-month.is-active, .tp-blog-time-year.is-active { background: var(--tp-accent-soft); color: var(--tp-accent); border-color: var(--tp-accent); }
  .tp-blog-empty { padding: 2.4rem 1rem; text-align: center; color: var(--tp-ink-secondary); font-size: 0.88rem; display: flex; flex-direction: column; align-items: center; gap: 0.75rem; }
  .tp-blog-empty[hidden] { display: none !important; }
  .tp-blog-pagination { display: flex; align-items: center; justify-content: space-between; gap: 0.85rem; flex-wrap: wrap; padding-top: 1.1rem; margin-top: 0.15rem; }
  .tp-blog-page-controls { display: inline-flex; align-items: center; gap: 0.35rem; }
  .tp-blog-page-numbers { display: inline-flex; align-items: center; gap: 0.28rem; flex-wrap: wrap; }
  .tp-blog-page-ellipsis { display: inline-flex; align-items: center; justify-content: center; min-width: 24px; height: 32px; color: var(--tp-ink-secondary); font-size: 0.8rem; }
  .tp-blog-page-num, .tp-blog-page-btn { min-width: 32px; height: 32px; padding: 0 0.55rem; border-radius: 8px; border: 1px solid var(--tp-border); background: var(--tp-bg-inset); color: var(--tp-ink-secondary); font-size: 0.8rem; font-weight: 600; font-variant-numeric: tabular-nums; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.14s ease; }
  .tp-blog-page-num:hover, .tp-blog-page-btn:hover:not(:disabled) { border-color: var(--tp-border-strong); color: var(--tp-ink); background: var(--tp-bg-elevated); }
  .tp-blog-page-num.is-active { background: var(--tp-accent-soft); border-color: rgba(59, 130, 246, 0.34); color: var(--tp-accent); font-weight: 700; }
  .tp-blog-page-btn:disabled { opacity: 0.42; cursor: not-allowed; }
  .tp-blog-page-jump-group { display: inline-flex; align-items: center; gap: 0.65rem; flex-wrap: wrap; }
  .tp-blog-page-jump { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.78rem; color: var(--tp-ink-secondary); }
  .tp-blog-page-input { width: 54px !important; height: 30px !important; padding: 0 0.4rem !important; text-align: center; font-size: 0.8rem !important; font-variant-numeric: tabular-nums; border-radius: 8px !important; -moz-appearance: textfield; }
  .tp-blog-page-input::-webkit-outer-spin-button, .tp-blog-page-input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
  .tp-blog-per-page-switch .tp-seg-btn { height: 28px; padding: 0 0.58rem; font-size: 0.74rem; font-variant-numeric: tabular-nums; }
  .essay-reader-shell:has([data-np-tab-panel="article"]:not([style*="display:none"])) { max-width: 1060px; }
  .essay-reader-grid { display: grid; grid-template-columns: minmax(0, 740px) 236px; gap: 2.75rem; align-items: start; justify-content: space-between; }
  .essay-reader-grid.is-no-toc { grid-template-columns: minmax(0, 760px); justify-content: center; }
  .essay-reader-main { min-width: 0; }
  .essay-toc-anchor { display: block; height: 0; scroll-margin-top: 5.5rem; pointer-events: none; }
  .essay-toc-sidebar { position: sticky; top: 5.25rem; display: flex; flex-direction: column; gap: 0.75rem; padding: 1rem 1.05rem; border-radius: 16px; border: 1px solid var(--tp-border); background: var(--tp-bg-card); box-shadow: var(--tp-shadow); max-height: calc(100vh - 6.5rem); overflow-y: auto; scrollbar-width: thin; }
  .essay-toc-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid var(--tp-border); }
  .essay-toc-title { display: inline-flex; align-items: center; gap: 0.42rem; font-size: 0.78rem; font-weight: 700; color: var(--tp-ink-secondary); letter-spacing: 0.02em; }
  .essay-toc-progress { font-variant-numeric: tabular-nums; font-size: 0.7rem; }
  .essay-toc-list { list-style: none; margin: 0; padding: 0 0 0 0.55rem; border-left: 1px solid var(--tp-border); display: flex; flex-direction: column; gap: 0.25rem; }
  .essay-toc-item { margin: 0; line-height: 1.4; }
  .essay-toc-item.is-level-3 { padding-left: 0.65rem; }
  .essay-toc-link { display: block; padding: 0.26rem 0.5rem; border-radius: 7px; font-size: 0.8rem; color: var(--tp-ink-secondary); text-decoration: none; transition: color 0.14s ease, background 0.14s ease; overflow-wrap: anywhere; }
  .essay-toc-link:hover { color: var(--tp-ink); background: var(--tp-bg-inset); }
  .essay-toc-link.is-active { color: var(--tp-accent); background: var(--tp-accent-soft); font-weight: 700; }
  .essay-toc-foot { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding-top: 0.55rem; border-top: 1px solid var(--tp-border); font-size: 0.75rem; }
  .essay-toc-top-btn { border: none; background: transparent; color: var(--tp-ink-secondary); font: inherit; font-size: 0.75rem; font-weight: 600; cursor: pointer; padding: 0.15rem 0.3rem; border-radius: 6px; }
  .essay-toc-top-btn:hover { color: var(--tp-ink); background: var(--tp-bg-inset); }
  .essay-toc-comments-link { color: var(--tp-ink-secondary); text-decoration: none; font-weight: 600; }
  .essay-toc-comments-link:hover { color: var(--tp-accent); }
  .essay-toc-mobile { display: none; margin: 1.15rem 0 1.5rem; padding: 0.65rem 0.9rem; border-radius: 12px; border: 1px solid var(--tp-border); background: var(--tp-bg-inset); }
  .essay-toc-mobile-summary { list-style: none; display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; cursor: pointer; user-select: none; }
  .essay-toc-mobile-summary::-webkit-details-marker { display: none; }
  .essay-toc-mobile[open] .essay-toc-nav { margin-top: 0.65rem; padding-top: 0.55rem; border-top: 1px solid var(--tp-border); }
  @media (max-width: 960px) {
    .essay-reader-grid { grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
    .essay-reader-main { display: flex; flex-direction: column; }
    .essay-reader-main > .essay-life-header { order: 0; }
    .essay-reader-main > .essay-toc-mobile { display: block; order: 1; }
    .essay-reader-main > .essay-body { order: 2; }
    .essay-reader-main > .tp-article-reader-reaction { order: 3; }
    .essay-reader-main > .essay-author-card { order: 4; }
    .essay-reader-main > .essay-reader-reply-row { order: 5; }
    .essay-toc-sidebar { display: none; }
  }
  @media (max-width: 768px) {
    .pn-workbench.tp-blog-workbench { display: block !important; padding-bottom: calc(4.75rem + env(safe-area-inset-bottom, 0px)); }
    .pn-workbench.tp-blog-workbench > .pn-sidebar { display: none !important; }
    .pn-workbench.tp-blog-workbench > .pn-stage.tp-blog-stage { display: flex !important; flex-direction: column; background: transparent; border: none; border-radius: 0; overflow: visible; box-shadow: none; padding: 0; gap: 0; }
    .blog-column .study-card,
    .pn-stage.tp-blog-stage .blog-column .study-card { padding: 0.9rem 0.15rem !important; border-bottom: 1px solid rgba(255, 255, 255, 0.07) !important; }
    html[data-theme="light"] .pn-stage.tp-blog-stage .blog-column .study-card { border-bottom-color: var(--tp-border) !important; }
    .tp-blog-compact-card .pn-mob-body { gap: 0.26rem; }
    .tp-blog-compact-card .pn-mob-title { font-size: 0.96rem !important; font-weight: 600; line-height: 1.34 !important; }
    .tp-blog-compact-card .pn-mob-meta-text { font-size: 0.72rem; }
    .tp-blog-compact-card .pn-mob-note { font-size: 0.79rem; line-height: 1.48; margin: 0.1rem 0 0; }
    .tp-blog-work-badge { font-size: 0.66rem; padding: 0.1rem 0.42rem; }
    .tp-blog-stage-head { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
    .tp-blog-pagination { justify-content: center; gap: 0.55rem; padding-top: 0.85rem; }
    .tp-blog-page-jump-group,
    .tp-blog-per-page-switch { display: none !important; }
  }
  .tp-live-writer-shell { max-width: 820px; margin: 0 auto; padding-bottom: 3rem; }
  .tp-writer-header { margin-bottom: 1.5rem; }
  .tp-writer-header-left { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }
  .tp-writer-wordcount { color: var(--tp-ink-muted); font-weight: 500; }
  .tp-writer-status-inline { margin: 0; font-size: 0.78rem; color: var(--tp-ink-muted); }
  .tp-writer-mode-switch { display: inline-flex; align-items: center; }
  .tp-draft-restore-bar { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; padding: 0.65rem 0.95rem; margin-bottom: 1.25rem; border-radius: 10px; background: var(--tp-bg-inset); border: 1px solid var(--tp-border); }
  .tp-draft-restore-bar .tp-btn-solid, .tp-draft-restore-bar .tp-btn-outline { height: 32px; padding: 0 0.85rem; font-size: 0.78rem; border-radius: 8px; }
  .tp-draft-restore-bar[hidden] { display: none !important; }
  .tp-writer-alert { padding: 0.75rem 1rem; border-radius: 10px; background: rgba(225, 29, 72, 0.1); color: #E11D48; font-size: 0.86rem; margin-bottom: 1rem; }
  .tp-live-writer-surface { background: transparent; border: none; border-radius: 0; padding: 0; box-shadow: none; }
  .tp-live-writer-form { display: flex; flex-direction: column; gap: 0; }
  .tp-writer-essay-header { margin-bottom: 1rem; }
  .tp-writer-essay-header.essay-life-header { padding: 0; border-bottom: none; }
  .tp-writer-byline { margin-bottom: 0 !important; align-items: center; }
  .tp-work-picker-dialog { width: min(640px, 94vw); max-height: 82vh; padding: 1.25rem 1.4rem; border-radius: 18px; border: 1px solid var(--tp-border-strong); background: var(--tp-surface-popover); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); color: var(--tp-ink); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 24px 56px -12px rgba(0, 0, 0, 0.72); }
  html[data-theme="light"] .tp-work-picker-dialog { box-shadow: 0 20px 44px -10px rgba(15, 23, 42, 0.2); }
  .tp-work-picker-dialog::backdrop { background: rgba(0, 0, 0, 0.62); backdrop-filter: blur(6px); }
  html[data-theme="light"] .tp-work-picker-dialog::backdrop { background: rgba(15, 23, 42, 0.28); }
  .tp-work-picker-controls { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.65rem; margin: 0.85rem 0; }
  .tp-work-picker-search-wrap { flex: 1 1 220px; padding: 0.42rem 0.8rem; border-radius: 10px; box-shadow: none; }
  .tp-work-picker-cats { flex-shrink: 0; }
  .tp-work-picker-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; max-height: 52vh; overflow-y: auto; padding-right: 0.15rem; }
  .tp-work-picker-item { display: flex; align-items: center; gap: 0.75rem; padding: 0.55rem 0.7rem; border-radius: 12px; border: 1px solid var(--tp-border); background: var(--tp-bg-inset); color: var(--tp-ink); text-align: left; cursor: pointer; transition: border-color 0.14s ease, background 0.14s ease, transform 0.14s ease; min-width: 0; }
  .tp-work-picker-item:hover { border-color: var(--tp-border-strong); background: var(--tp-bg-elevated); transform: translateY(-1px); }
  .tp-work-picker-item.is-selected { border-color: var(--tp-accent); background: var(--tp-accent-soft); }
  .tp-work-picker-thumb-wrap { position: relative; width: 42px; height: 62px; border-radius: 6px; overflow: hidden; flex-shrink: 0; border: 1px solid var(--tp-border); background: var(--tp-bg-inset); display: block; isolation: isolate; }
  .tp-work-picker-thumb { width: 100%; height: 100%; object-fit: cover; display: block; }
  .tp-work-picker-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.22rem; }
  .tp-work-picker-title-row { display: flex; align-items: center; gap: 0.4rem; min-width: 0; }
  .tp-work-picker-title { font-size: 0.86rem; font-weight: 700; color: var(--tp-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tp-work-picker-tier { font-size: 0.66rem; padding: 0.08rem 0.4rem; flex-shrink: 0; }
  .tp-work-picker-sub { font-size: 0.75rem; color: var(--tp-ink-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tp-live-title-input { width: 100%; border: none !important; background: transparent !important; box-shadow: none !important; padding: 0 !important; margin: 0 0 0.9rem !important; font-size: 2rem !important; font-weight: 800; line-height: 1.3; letter-spacing: -0.025em; color: var(--tp-ink); outline: none; }
  .tp-live-title-input::placeholder { color: var(--tp-ink-muted); font-weight: 600; }
  .tp-live-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; padding: 0.65rem 0; border-top: 1px solid var(--tp-border); border-bottom: 1px solid var(--tp-border); position: sticky; top: 0; z-index: 8; background: color-mix(in srgb, var(--tp-bg) 88%, transparent); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); }
  .tp-live-cmd-group { display: flex; align-items: center; gap: 0.25rem; flex-wrap: wrap; }
  .tp-live-cmd-btn { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; border-radius: 8px; border: 1px solid transparent; background: transparent; color: var(--tp-ink-secondary); cursor: pointer; transition: all 0.14s ease; }
  .tp-live-cmd-btn:hover { background: var(--tp-bg-inset); color: var(--tp-ink); border-color: var(--tp-border); }
  .tp-live-cmd-btn.is-active { background: var(--tp-accent-soft); color: var(--tp-accent); border-color: rgba(59, 130, 246, 0.28); }
  .tp-writer-canvas-stage { position: relative; padding: 1.5rem 0 2rem; min-height: 380px; }
  .tp-bubble-menu { position: absolute; z-index: 30; display: inline-flex; align-items: center; gap: 0.2rem; padding: 0.28rem 0.38rem; border-radius: 10px; background: var(--tp-surface-popover); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); border: 1px solid var(--tp-border-strong); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 12px 28px -6px rgba(0, 0, 0, 0.56); }
  .tp-bubble-menu[hidden] { display: none !important; }
  .tp-bubble-sep { width: 1px; height: 16px; background: var(--tp-border); margin: 0 0.15rem; }
  .tp-live-canvas { min-height: 360px; outline: none; caret-color: var(--tp-accent); }
  .tp-live-canvas .ProseMirror { outline: none; min-height: 360px; caret-color: var(--tp-accent); }
  .ProseMirror p.is-editor-empty:first-child::before { content: attr(data-placeholder); color: var(--tp-ink-muted); float: left; height: 0; pointer-events: none; }
  .tp-tiptap-work-card { position: relative; }
  .tp-tiptap-work-card.ProseMirror-selectednode { outline: 2px solid var(--tp-accent); border-radius: 12px; }
  .tp-work-card-remove { position: absolute; top: 0.5rem; right: 0.5rem; width: 26px; height: 26px; border-radius: 999px; border: 1px solid var(--tp-border); background: var(--tp-bg-elevated); color: var(--tp-ink-secondary); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; font-size: 0.9rem; line-height: 1; opacity: 0; transition: opacity 0.15s ease; }
  .tp-tiptap-work-card:hover .tp-work-card-remove, .tp-tiptap-work-card.ProseMirror-selectednode .tp-work-card-remove { opacity: 1; }
  .tp-live-canvas:empty::before { content: attr(aria-label); color: var(--tp-ink-muted); }
  .tp-live-writer-shell.is-live-mode .tp-source-pane { display: none; }
  .tp-live-writer-shell.is-source-mode .tp-live-canvas { display: none; }
  .tp-source-textarea { width: 100%; min-height: 360px; border: none !important; background: var(--tp-bg-inset) !important; border-radius: 12px; padding: 1rem 1.15rem; font-family: var(--tp-font-mono, monospace); font-size: 0.92rem; line-height: 1.8; color: var(--tp-ink); resize: vertical; }
  .tp-slash-menu { position: absolute; left: 0.5rem; top: 3.5rem; z-index: 25; min-width: 220px; padding: 0.4rem; border-radius: 12px; background: var(--tp-surface-popover); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); border: 1px solid var(--tp-border-strong); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 14px 32px -8px rgba(0, 0, 0, 0.58); display: flex; flex-direction: column; gap: 0.15rem; }
  html[data-theme="light"] .tp-slash-menu, html[data-theme="light"] .tp-bubble-menu { background: rgba(255, 255, 255, 0.96); border-color: var(--tp-border-strong); box-shadow: 0 14px 34px -6px rgba(15, 23, 42, 0.14); }
  .tp-slash-menu[hidden] { display: none !important; }
  .tp-slash-item { display: flex; align-items: center; gap: 0.55rem; width: 100%; padding: 0.45rem 0.65rem; border: none; border-radius: 8px; background: transparent; color: var(--tp-ink); font-size: 0.84rem; font-weight: 600; text-align: left; cursor: pointer; }
  .tp-slash-item:hover { background: var(--tp-accent-soft); color: var(--tp-accent); }
  .tp-writer-settings-group { margin-top: 1rem; }
  .tp-writer-footer { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; padding-top: 1.25rem; }
  .blog-writer-card-insert {
    display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; min-width: 0;
  }
  .blog-writer-card-insert > .tp-custom-select {
    width: auto; min-width: 170px; max-width: 220px; flex: 1 1 170px;
  }
  #blog-markdown-editor { tab-size: 2; }
  @media (max-width: 768px) {
    html, body { overflow-x: hidden; }
    .tp-live-writer-surface { padding: 0; }
    .tp-live-title-input { font-size: 1.5rem !important; }
    .tp-work-picker-search-wrap { flex: 1 1 100%; width: 100%; min-width: 0; }
    .tp-work-picker-cats { width: 100%; display: flex; }
    .tp-work-picker-cats .tp-seg-btn { flex: 1; justify-content: center; padding-left: 0.35rem; padding-right: 0.35rem; }
    .tp-work-picker-grid { grid-template-columns: 1fr; }
    .tp-live-toolbar { flex-wrap: nowrap; gap: 0.45rem; }
    .tp-live-cmd-group { flex: 1 1 0; min-width: 0; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
    .tp-live-cmd-group::-webkit-scrollbar { display: none; }
    .blog-writer-card-insert { width: auto; flex-shrink: 0; display: flex; justify-content: flex-end; }
    .essay-reader-shell { padding-top: 0.5rem; padding-bottom: 1.5rem; }
    body:not(:has(> .tp-site-footer)) .essay-reader-shell { padding-bottom: calc(6rem + env(safe-area-inset-bottom, 0px)); }
    [data-np-tab-panel="comments"] { padding-bottom: 0.5rem; }
    .tp-article-comments-section { padding-bottom: 1rem; }
    .essay-work-header { grid-template-columns: 64px minmax(0, 1fr); padding: 1.25rem 0.9rem; gap: 0.8rem; }
    .essay-header-cover img { width: 64px; }
    .essay-title { font-size: 1.5rem; }
    .essay-body { font-size: 0.96rem; }
    .essay-reader-actions { margin-bottom: 1.5rem; }
    .essay-author-card { gap: 0.7rem; }
    .blog-column .study-card { padding: 1.1rem 0; }
    .blog-column .study-card h3,
    .gh-thoughts-col .study-card h3 { font-size: 1.02rem !important; line-height: 1.4 !important; margin: 0.3rem 0 !important; }
    .tp-comment-row { gap: 0.5rem; min-width: 0; max-width: 100%; }
    .tp-article-comment-item { min-width: 0; max-width: 100%; }
    .tp-comment-children { margin-left: 2.1rem; padding: 0.55rem 0.65rem; min-width: 0; max-width: 100%; box-sizing: border-box; }
    .tp-article-comment-item .comment-meta { flex-wrap: wrap; gap: 0.2rem; }
    .tp-comment-composer-tools { padding: 0.26rem 0.4rem; gap: 0.25rem; overflow: hidden; }
    .tp-comment-md-toolbar { gap: 0.04rem; padding-right: 0.2rem; }
    .tp-comment-md-toolbar button { width: 24px; height: var(--tp-ctrl-xs); }
    .tp-comment-preview-btn { padding: 0 0.42rem 0 0.48rem; border-left: 1px solid var(--tp-border); border-radius: 0 6px 6px 0; }
  }
  @media (max-width: 640px) {
    .feed-media-layout,
    .essay-feed-layout,
    .tp-post-card-body-row.has-work-cover { gap: 0.78rem; }
  }
`;
