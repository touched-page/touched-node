export const TOPIC_PAGE_CSS = `
/* ── Playlist-Style Shareable Topic Page (/t/:topicId) & 3-State Visibility Controls ── */
.tp-topic-page {
  width: 100%; max-width: 960px; margin: 0 auto; padding-bottom: 2.75rem;
  display: flex; flex-direction: column; gap: 1.25rem;
}

.tp-topic-hero {
  display: grid; grid-template-columns: 128px minmax(0, 1fr); gap: 1.5rem; align-items: start;
  padding: 1.5rem 1.75rem; border-radius: 18px;
  background: var(--tp-bg-card); border: 1px solid var(--tp-border); box-shadow: var(--tp-shadow);
  backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
}
html[data-theme="light"] .tp-topic-hero {
  background: var(--tp-bg-elevated); border-color: var(--tp-border-strong); box-shadow: var(--tp-shadow);
}

.tp-topic-mosaic {
  width: 128px; height: 128px; border-radius: 14px; overflow: hidden; flex-shrink: 0; isolation: isolate;
  border: 1px solid var(--tp-border-strong); background: var(--tp-border-strong);
  box-shadow: 0 10px 24px -8px rgba(0, 0, 0, 0.45); display: grid; gap: 1px;
}
html[data-theme="light"] .tp-topic-mosaic { box-shadow: 0 8px 20px -8px rgba(15, 23, 42, 0.16); }
.tp-topic-mosaic.is-count-4,
.tp-topic-mosaic.is-count-3 { grid-template-columns: repeat(2, 1fr); grid-template-rows: repeat(2, 1fr); }
.tp-topic-mosaic.is-count-3 .tp-topic-mosaic-cell:first-child { grid-row: span 2; }
.tp-topic-mosaic.is-count-2 { grid-template-columns: 1fr 1fr; grid-template-rows: 1fr; }
.tp-topic-mosaic.is-count-1,
.tp-topic-mosaic.is-count-0 { grid-template-columns: 1fr; grid-template-rows: 1fr; }
.tp-topic-mosaic-cell { width: 100%; height: 100%; overflow: hidden; background: var(--tp-bg-inset); }
.tp-topic-mosaic-cell img { width: 100%; height: 100%; object-fit: cover; object-position: center 22%; display: block; }
.tp-topic-mosaic-empty {
  width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
  background: linear-gradient(145deg, #202027 0%, #131317 100%); color: var(--tp-accent);
}
html[data-theme="light"] .tp-topic-mosaic-empty {
  background: linear-gradient(145deg, #EEF2FF 0%, #E2E8F0 100%); color: #2563EB;
}

.tp-topic-hero-body { display: flex; flex-direction: column; gap: 0.68rem; min-width: 0; }
.tp-topic-title-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.55rem; min-width: 0; }
.tp-topic-title {
  margin: 0; font-size: 1.5rem; line-height: 1.25; letter-spacing: -0.02em;
  color: var(--tp-ink); overflow-wrap: anywhere;
}
.tp-topic-vis-badge {
  display: inline-flex; align-items: center; gap: 0.28rem; height: 22px; padding: 0 0.55rem;
  border-radius: 999px; border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset);
  color: var(--tp-ink-secondary); font-size: 0.72rem; font-weight: 600; line-height: 1; white-space: nowrap;
}
.tp-topic-vis-badge.tp-note-private-badge {
  width: 22px; height: 22px; padding: 0; justify-content: center; gap: 0;
  color: var(--tp-ink-muted);
}
html[data-theme="light"] .tp-topic-vis-badge.tp-note-private-badge {
  color: var(--tp-ink-secondary);
}
.tp-topic-desc { margin: 0; font-size: 0.9rem; line-height: 1.6; color: var(--tp-ink-secondary); overflow-wrap: anywhere; }

.tp-topic-meta-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem 0.9rem; min-width: 0; }
.tp-topic-author-cluster { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.55rem; min-width: 0; }
.tp-topic-author-link {
  box-sizing: border-box;
  display: inline-flex; align-items: center; gap: 0.42rem; height: var(--tp-ctrl-xs, 28px); line-height: 1;
  color: var(--tp-ink); text-decoration: none; min-width: 0;
}
.tp-topic-author-link:hover .tp-topic-author-name { color: var(--tp-accent); }
.tp-topic-author-avatar { width: 24px !important; height: 24px !important; font-size: 0.72rem !important; flex-shrink: 0; }
.tp-topic-author-name { font-size: 0.86rem; font-weight: 700; color: var(--tp-ink); transition: color 0.14s ease; }
.tp-topic-author-handle { font-family: var(--tp-font-mono); font-size: 0.76rem; color: var(--tp-ink-muted); }
.tp-topic-follow-form { display: inline-flex; margin: 0; }
.tp-topic-follow-btn.pill {
  height: var(--tp-ctrl-xs, 28px); padding: 0 0.68rem; border-radius: 999px; font-size: 0.74rem; font-weight: 650;
}
.tp-topic-follow-btn.pill.is-active {
  background: var(--tp-accent-soft); border-color: rgba(59, 130, 246, 0.36); color: var(--tp-accent);
}
html[data-theme="light"] .tp-topic-follow-btn.pill.is-active {
  background: rgba(37, 99, 235, 0.1); border-color: rgba(37, 99, 235, 0.28); color: #1D4ED8;
}
.tp-topic-follow-btn.pill.is-following {
  background: transparent; border-color: var(--tp-border-strong); color: var(--tp-ink-secondary);
}
.tp-topic-count-strip { font-size: 0.8rem; color: var(--tp-ink-muted); font-variant-numeric: tabular-nums; }

.tp-topic-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; padding-top: 0.2rem; }
.tp-topic-actions > *,
.tp-topic-actions .tp-btn-solid,
.tp-topic-actions .tp-btn-outline,
.tp-topic-actions .tp-segmented-control,
.tp-topic-actions .tp-icon-btn { height: var(--tp-ctrl-sm, 32px); box-sizing: border-box; }
.tp-topic-copy-btn.is-copied { border-color: rgba(16, 185, 129, 0.45) !important; background: var(--tp-emerald-soft) !important; color: var(--tp-emerald) !important; }
html[data-theme="light"] .tp-topic-copy-btn.is-copied { color: #047857 !important; }
.tp-topic-view-switch { align-self: center; }
.tp-topic-lib-link { margin-left: auto; }

.tp-topic-private-notice {
  margin: 0; padding: 0.62rem 0.9rem; border-radius: 10px; border: 1px solid var(--tp-border);
  background: var(--tp-bg-inset); color: var(--tp-ink-secondary); font-size: 0.8rem; line-height: 1.5;
  display: flex; align-items: center; gap: 0.48rem;
}
.tp-topic-private-notice svg { flex-shrink: 0; color: var(--tp-ink-muted); }
.tp-topic-panel[hidden] { display: none !important; }
.tp-topic-empty {
  padding: 2.5rem 1.25rem; text-align: center; font-size: 0.88rem;
  color: var(--tp-ink-muted); border-top: 1px solid var(--tp-border);
}

/* ── View 1: Tracklist ── */
.tp-track-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.tp-track-row {
  display: flex; align-items: flex-start; gap: 0.95rem; padding: 1rem 0.35rem;
  border-top: 1px solid var(--tp-border); min-width: 0; transition: background 0.14s ease;
}
.tp-track-row:last-child { border-bottom: 1px solid var(--tp-border); }
.tp-track-num {
  width: 26px; flex-shrink: 0; padding-top: 0; font-family: var(--tp-font-mono);
  font-variant-numeric: tabular-nums; font-size: 0.82rem; font-weight: 700; line-height: 22px;
  color: var(--tp-ink-muted); text-align: right; user-select: none;
}
.tp-track-poster {
  display: block; width: 80px; height: 120px; flex-shrink: 0; border-radius: 8px; overflow: hidden;
  border: 1px solid var(--tp-poster-hairline); background: var(--tp-bg-inset); position: relative; isolation: isolate;
}
.tp-track-poster > img { width: 100%; height: 100%; object-fit: cover; display: block; }
.tp-track-main { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 0.42rem; }
.tp-track-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.65rem; min-width: 0; }
.tp-track-title-wrap { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem; min-width: 0; flex: 1 1 0; }
.tp-track-title { font-size: 1rem; font-weight: 700; line-height: 22px; color: var(--tp-ink); text-decoration: none; overflow-wrap: anywhere; }
.tp-track-title:hover { color: var(--tp-accent); }
.tp-track-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; min-width: 0; }
.tp-track-tier { font-size: 0.72rem; padding: 0.12rem 0.52rem; }
.tp-track-meta-text { font-size: 0.78rem; color: var(--tp-ink-muted); overflow-wrap: anywhere; }
.tp-track-note {
  margin: 0.1rem 0 0; font-size: 0.86rem; line-height: 1.62; color: var(--tp-ink-secondary);
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere;
}
.tp-track-action { flex-shrink: 0; display: inline-flex; align-items: center; margin-top: -3px; }
.tp-track-collected-tag {
  box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
  height: var(--tp-ctrl-xs, 28px); padding: 0 0.62rem; border-radius: 7px;
  border: 1px solid rgba(16, 185, 129, 0.3); background: var(--tp-emerald-soft);
  color: var(--tp-emerald); font-size: 0.74rem; font-weight: 650; line-height: 1; white-space: nowrap;
}

/* ── View 2: Read-Only Gallery Pill Tier Wall (Desktop: 96px left pill lane + 88×132px posters) ── */
.tp-topic-tier-board {
  display: flex; flex-direction: column; gap: 0;
  padding: 0; border-radius: 18px; overflow: hidden;
  border: 1px solid var(--tp-border); background: var(--tp-bg-card); box-shadow: var(--tp-shadow);
  backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
}
html[data-theme="light"] .tp-topic-tier-board {
  background: var(--tp-bg-elevated); border-color: var(--tp-border-strong); box-shadow: var(--tp-shadow);
}
.tp-topic-tier-row {
  display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 0; padding: 0;
  border: none; border-radius: 0; background: transparent; overflow: visible;
}
.tp-topic-tier-row + .tp-topic-tier-row { border-top: 1px solid var(--tp-border); }
html[data-theme="light"] .tp-topic-tier-row { background: transparent; border-color: var(--tp-border); }
.tp-topic-tier-row .tm-label { cursor: default; }
.tp-topic-tier-track {
  display: grid; grid-template-columns: repeat(auto-fill, 88px);
  gap: 0.72rem 0.68rem; padding: 12px 16px; align-items: start;
}
.tp-topic-tier-card { display: flex; flex-direction: column; gap: 0.36rem; min-width: 0; }
.tp-topic-tier-poster {
  position: relative; display: block; width: 100%; aspect-ratio: 2 / 3; border-radius: 8px; overflow: hidden;
  border: 1px solid var(--tp-poster-hairline); background: var(--tp-bg-inset); isolation: isolate;
}
.tp-topic-tier-poster > img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.2s ease; }
.tp-topic-tier-card:hover .tp-topic-tier-poster:not(.is-nsfw-blurred) > img { transform: scale(1.03); }
.tp-topic-tier-lock {
  position: absolute; top: 5px; right: 5px; z-index: 3; width: 20px; height: 20px; border-radius: 6px;
  display: inline-flex; align-items: center; justify-content: center;
  background: rgba(9, 9, 11, 0.82); color: #E4E4E7; border: 1px solid rgba(255, 255, 255, 0.16);
}
.tp-topic-tier-title {
  font-size: 0.75rem; font-weight: 600; line-height: 1.3; color: var(--tp-ink); text-decoration: none;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere;
}
.tp-topic-tier-title:hover { color: var(--tp-accent); }

/* ── Topic Editor 3-State Visibility Selector & Topbar/Sidebar Share Controls ── */
.tp-topic-vis-group { display: flex; flex-direction: column; gap: 0.42rem; }
.tp-topic-vis-option {
  position: relative; display: flex; align-items: flex-start; gap: 0.55rem; padding: 0.52rem 0.65rem;
  border-radius: 10px; border: 1px solid var(--tp-border); background: var(--tp-bg-inset); cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;
}
.tp-topic-vis-option:hover { border-color: var(--tp-border-strong); }
.tp-topic-vis-option:has(input:checked) { border-color: var(--tp-accent); background: var(--tp-accent-soft); }
.tp-topic-vis-option input[type="radio"] { margin: 0.18rem 0 0; accent-color: var(--tp-accent); flex-shrink: 0; }
.tp-topic-vis-copy { display: flex; flex-direction: column; gap: 0.12rem; min-width: 0; }
.tp-topic-vis-title { font-size: 0.8rem; font-weight: 700; color: var(--tp-ink); line-height: 1.3; }
.tp-topic-vis-hint { font-size: 0.72rem; color: var(--tp-ink-muted); line-height: 1.38; }
.pn-topic-edit-actions-bar { display: inline-flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; }
.pn-topic-share-btn {
  width: 22px; height: 22px; padding: 0; border-radius: 5px; display: inline-flex; align-items: center;
  justify-content: center; flex-shrink: 0; color: var(--tp-ink-secondary); background: var(--tp-bg-inset);
  border: 1px solid var(--tp-border); cursor: pointer; transition: all 0.14s ease;
}
.pn-topic-share-btn:hover,
.pn-topic-share-btn.is-copied { color: var(--tp-accent); border-color: var(--tp-accent); background: var(--tp-accent-soft); }
.tp-bio-topic-link { text-decoration: none; transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease; }
.tp-bio-topic-link:hover { border-color: var(--tp-accent); color: var(--tp-accent); }

/* ── Unified Manage Topics Modal (#tp-manage-topics-dialog, Dark & Light Blue-Glass, Zero Box-in-Box) ── */
.tp-manage-topics-dialog {
  width: min(500px, calc(100vw - 24px)); max-width: calc(100vw - 24px); max-height: min(82vh, 620px);
  padding: 0; border-radius: 18px; border: 1px solid var(--tp-border-strong);
  background: var(--tp-surface-popover); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  color: var(--tp-ink); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 24px 56px -12px rgba(0, 0, 0, 0.72);
  overflow: hidden; box-sizing: border-box;
}
.tp-manage-topics-dialog[open] { display: flex; flex-direction: column; }
.tp-manage-topics-dialog:focus { outline: none; }
.tp-manage-topics-dialog::backdrop {
  background: rgba(0, 0, 0, 0.64); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
}
html[data-theme="light"] .tp-manage-topics-dialog {
  background: rgba(255, 255, 255, 0.96); border-color: var(--tp-border-strong);
  box-shadow: 0 20px 48px -12px rgba(15, 23, 42, 0.2);
}
html[data-theme="light"] .tp-manage-topics-dialog::backdrop { background: rgba(15, 23, 42, 0.28); }
.tp-manage-topics-shell {
  display: flex; flex-direction: column; min-height: 0; max-height: min(82vh, 620px);
  width: 100%; box-sizing: border-box;
}
.tp-manage-topics-head {
  display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
  padding: 0.95rem 1.15rem 0.85rem; border-bottom: 1px solid var(--tp-border);
  flex-shrink: 0; min-width: 0;
}
.tp-manage-topics-heading {
  display: inline-flex; align-items: baseline; gap: 0.36rem; min-width: 0; flex: 1 1 auto;
}
.tp-manage-topics-title {
  margin: 0; font-size: 1.04rem; line-height: 1.3; color: var(--tp-ink);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.tp-manage-topics-count {
  font-family: var(--tp-font-mono); font-size: 0.78rem; font-weight: 600;
  font-variant-numeric: tabular-nums; color: var(--tp-ink-muted); flex-shrink: 0;
}
.tp-manage-topics-head-actions {
  display: inline-flex; align-items: center; gap: 0.42rem; flex-shrink: 0;
}
.tp-manage-topics-head-actions .tp-manage-topics-new-btn,
.tp-manage-topics-head-actions .tp-manage-topics-close {
  height: var(--tp-ctrl-sm); box-sizing: border-box; line-height: 1;
}
.tp-manage-topics-body {
  flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
  padding: 0.15rem 1.15rem 0.85rem;
}
.tp-manage-topics-list {
  list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column;
}
.tp-manage-topic-row {
  display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
  padding: 0.72rem 0.1rem; min-width: 0;
}
.tp-manage-topic-row + .tp-manage-topic-row { border-top: 1px solid var(--tp-border); }
.tp-manage-topic-main {
  flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 0.24rem;
}
.tp-manage-topic-title {
  display: block; font-size: 0.9rem; font-weight: 650; line-height: 1.36; color: var(--tp-ink);
  text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  transition: color 0.14s ease;
}
.tp-manage-topic-title:hover,
.tp-manage-topic-title:focus-visible { color: var(--tp-accent); outline: none; }
.tp-manage-topic-meta {
  display: flex; align-items: center; flex-wrap: wrap; gap: 0.36rem;
  font-size: 0.74rem; line-height: 1.25; color: var(--tp-ink-secondary); min-width: 0;
}
.tp-manage-topic-count { font-variant-numeric: tabular-nums; white-space: nowrap; }
.tp-manage-topic-sep { opacity: 0.55; user-select: none; }
.tp-manage-topic-vis {
  display: inline-flex; align-items: center; gap: 0.22rem; height: 19px; padding: 0 0.44rem;
  border-radius: 999px; border: 1px solid var(--tp-border); background: var(--tp-bg-inset);
  color: var(--tp-ink-secondary); font-size: 0.68rem; font-weight: 600; line-height: 1; white-space: nowrap;
}
.tp-manage-topic-vis[data-topic-visibility="default"] {
  border-color: rgba(255, 255, 255, 0.18); background: rgba(255, 255, 255, 0.08); color: rgba(226, 232, 240, 0.9);
}
html[data-theme="light"] .tp-manage-topic-vis[data-topic-visibility="default"] {
  border-color: rgba(15, 23, 42, 0.14); background: rgba(15, 23, 42, 0.045); color: #475569;
}
.tp-manage-topic-vis[data-topic-visibility="public"] {
  border-color: var(--tp-accent-border); background: var(--tp-accent-soft); color: var(--tp-accent);
}
html[data-theme="light"] .tp-manage-topic-vis[data-topic-visibility="public"] {
  border-color: rgba(37, 99, 235, 0.22); background: rgba(37, 99, 235, 0.08); color: #1D4ED8;
}
.tp-manage-topic-vis[data-topic-visibility="unlisted"] {
  border-color: rgba(255, 255, 255, 0.18); background: rgba(255, 255, 255, 0.07); color: rgba(226, 232, 240, 0.88);
}
html[data-theme="light"] .tp-manage-topic-vis[data-topic-visibility="unlisted"] {
  border-color: rgba(15, 23, 42, 0.14); background: rgba(15, 23, 42, 0.045); color: #475569;
}
.tp-manage-topic-vis[data-topic-visibility="private"] {
  border-color: rgba(255, 255, 255, 0.15); background: rgba(255, 255, 255, 0.05); color: var(--tp-ink-secondary);
}
html[data-theme="light"] .tp-manage-topic-vis[data-topic-visibility="private"] {
  border-color: rgba(15, 23, 42, 0.12); background: rgba(15, 23, 42, 0.035); color: #64748B;
}
.tp-manage-topic-actions {
  display: inline-flex; align-items: center; gap: 0.36rem; flex-shrink: 0;
}
.tp-manage-topic-btn.tp-icon-btn {
  width: var(--tp-ctrl-sm); height: var(--tp-ctrl-sm); min-width: var(--tp-ctrl-sm);
  border-radius: 8px; border: 1px solid var(--tp-border-strong); background: transparent;
  color: var(--tp-ink-secondary);
  transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
}
.tp-manage-topic-btn.tp-icon-btn:hover,
.tp-manage-topic-btn.tp-icon-btn:focus-visible {
  border-color: var(--tp-accent); background: var(--tp-accent-soft); color: var(--tp-accent); outline: none;
}
.tp-manage-topic-btn.tp-icon-btn.is-copied {
  border-color: rgba(16, 185, 129, 0.45); background: var(--tp-emerald-soft); color: var(--tp-emerald);
}
html[data-theme="light"] .tp-manage-topic-btn.tp-icon-btn.is-copied { color: #047857; }
.tp-manage-topics-empty {
  padding: 1.45rem 0.75rem 1.35rem; text-align: center;
  display: flex; flex-direction: column; align-items: center; gap: 0.85rem;
}
.tp-manage-topics-list + .tp-manage-topics-empty {
  border-top: 1px solid var(--tp-border);
}
.tp-manage-topics-empty-text {
  margin: 0; font-size: 0.85rem; line-height: 1.55; color: var(--tp-ink-secondary);
}

@media (max-width: 768px) {
  .tp-topic-page { padding-bottom: 5.25rem; }
  .tp-topic-hero { grid-template-columns: 1fr; gap: 1rem; padding: 1.15rem; border-radius: 16px; }
  .tp-topic-mosaic { width: 96px; height: 96px; border-radius: 12px; }
  .tp-topic-title { font-size: 1.28rem; }
  .tp-topic-actions { gap: 0.42rem; }
  .tp-topic-lib-link { margin-left: auto; }
  .tp-track-row { gap: 0.65rem; padding: 0.85rem 0.1rem; }
  .tp-track-num { width: 20px; font-size: 0.74rem; }
  .tp-track-head { gap: 0.45rem; }
  .tp-track-title { font-size: 0.94rem; line-height: 22px; }
  .tp-topic-tier-board { padding: 0.25rem 0.95rem; border-radius: 16px; overflow: visible; }
  .tp-topic-tier-row { display: flex; flex-direction: column; gap: 0.7rem; padding: 0.95rem 0; }
  .tp-topic-tier-row .tm-label {
    flex-direction: row; align-items: center; justify-content: space-between;
    padding: 0; background: transparent; border-right: none; text-align: left;
  }
  html[data-theme="light"] .tp-topic-tier-row .tm-label {
    background: transparent; border-right: none;
  }
  .tp-topic-tier-track { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.65rem 0.55rem; padding: 0; }
  .tp-topic-tier-poster { border-radius: 8px; }
  .tp-topic-tier-title { font-size: 0.72rem; }
  .tp-manage-topics-dialog { width: calc(100vw - 24px); max-width: calc(100vw - 24px); border-radius: 16px; }
  .tp-manage-topics-head { padding: 0.85rem 0.95rem 0.78rem; gap: 0.5rem; }
  .tp-manage-topics-body { padding: 0.1rem 0.95rem 0.75rem; }
  .tp-manage-topic-row { gap: 0.55rem; padding: 0.68rem 0; }
  .pn-topic-edit-actions-bar { flex-wrap: nowrap; gap: 0.38rem; flex-shrink: 0; }
  .pn-topic-edit-actions-bar > .pill { height: var(--tp-ctrl-sm, 32px); padding: 0 0.68rem; font-size: 0.78rem; }
  .pn-topic-edit-actions-bar > .tp-icon-btn { width: var(--tp-ctrl-sm, 32px); height: var(--tp-ctrl-sm, 32px); min-width: var(--tp-ctrl-sm, 32px); padding: 0 !important; }
  .pn-topic-tiermaker-link { display: none !important; }
}
`;
