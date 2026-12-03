import { WORKBENCH_FULL_PAGE_EDITOR_CSS } from './workbench-full-page-editor';
import { WORK_OVERLAY_TAGS_CSS } from './work-overlay-tags';

export const WORKBENCH_EDITORS_CSS = `  /* Stage Modal Dialogs (#pn-stage-edit-dialog & #pn-stage-log-dialog) */
  .pn-modal-dialog {
    width: min(92vw, 460px); border-radius: 18px; border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-card); color: var(--tp-ink); padding: 1.25rem 1.4rem;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 28px 64px rgba(0, 0, 0, 0.72); margin: auto;
  }
  html[data-theme="light"] .pn-modal-dialog { background: var(--tp-bg-solid); box-shadow: 0 22px 48px -12px rgba(15, 23, 42, 0.22); }
  .pn-modal-dialog::backdrop {
    background: rgba(0, 0, 0, 0.68); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  }
  html[data-theme="light"] .pn-modal-dialog::backdrop { background: rgba(15, 23, 42, 0.28); }
  .pn-modal-head {
    display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
    margin-bottom: 1rem; padding-bottom: 0.6rem; border-bottom: 1px solid var(--tp-border);
  }
  .pn-modal-title {
    margin: 0; font-size: 1.02rem; color: var(--tp-ink);
  }
  .pn-modal-close {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center;
    width: var(--tp-ctrl-xs); height: var(--tp-ctrl-xs); min-width: var(--tp-ctrl-xs);
    border: 1px solid transparent; background: transparent; color: var(--tp-ink-secondary);
    cursor: pointer; padding: 0; border-radius: 7px; line-height: 1; outline: none; flex-shrink: 0;
    transition: background 0.14s ease, color 0.14s ease;
  }
  .pn-modal-close:hover,
  .pn-modal-close:focus-visible {
    color: var(--tp-ink); background: var(--tp-bg-inset);
  }
  .pn-modal-body {
    display: flex; flex-direction: column; gap: 0.75rem;
  }
  .pn-modal-body .comment-reply-input {
    width: 100%;
  }
  .pn-modal-field {
    display: flex; flex-direction: column; gap: 0.35rem;
  }
  .pn-modal-label {
    font-size: 0.76rem; font-weight: 600; color: var(--tp-ink-secondary);
  }
  .pn-modal-actions {
    display: flex; align-items: center; justify-content: flex-end; gap: 0.55rem; margin-top: 0.35rem;
  }

  .pn-inline-tier-select {
    margin: 0; height: 32px; padding: 0 0.75rem; border-radius: 8px;
    border: 1px solid var(--tp-tier-5-badge-border); background: var(--tp-tier-5-badge-bg);
    color: var(--tp-tier-5-badge-ink); font-family: var(--tp-font-sans); font-size: 0.8rem; font-weight: 700;
    cursor: pointer; outline: none; transition: filter 0.15s ease;
  }
  .pn-inline-tier-select[data-tier="4"] { background: var(--tp-tier-4-badge-bg); color: var(--tp-tier-4-badge-ink); border-color: var(--tp-tier-4-badge-border); }
  .pn-inline-tier-select[data-tier="3"] { background: var(--tp-tier-3-badge-bg); color: var(--tp-tier-3-badge-ink); border-color: var(--tp-tier-3-badge-border); }
  .pn-inline-tier-select[data-tier="2"] { background: var(--tp-tier-2-badge-bg); color: var(--tp-tier-2-badge-ink); border-color: var(--tp-tier-2-badge-border); }
  .pn-inline-tier-select[data-tier="1"] { background: var(--tp-tier-1-badge-bg); color: var(--tp-tier-1-badge-ink); border-color: var(--tp-tier-1-badge-border); }
  .pn-inline-tier-select[data-tier="ready"] {
    background: var(--tp-accent-soft); color: var(--tp-accent); border-color: var(--tp-accent);
  }
  .pn-inline-tier-select[data-tier="archive"] {
    background: var(--tp-bg-inset); color: var(--tp-ink-secondary); border-color: var(--tp-border-strong);
  }
  .pn-inline-tier-select option {
    background: var(--tp-bg-solid); color: var(--tp-ink); font-weight: 600;
  }
  .pn-stage-tags-bar {
    gap: 0.38rem; align-items: center;
  }
  .pn-stage-tags-bar .pn-tag-chip {
    background: transparent; border: none; padding: 0; border-radius: 0;
  }
  .pn-tag-chip .badge-topic.pn-stage-tag-link {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center;
    height: 26px; padding: 0 0.65rem; border-radius: 999px;
    background: var(--tp-accent-soft); border: 1px solid rgba(96, 165, 250, 0.3);
    color: var(--tp-accent); font-family: var(--tp-font-sans); font-size: 0.76rem; font-weight: 600;
    line-height: 1; text-decoration: none; white-space: nowrap; cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease, box-shadow 0.14s ease;
  }
  .pn-tag-chip .badge-topic.pn-stage-tag-link:hover,
  .pn-tag-chip .badge-topic.pn-stage-tag-link:focus-visible {
    background: rgba(59, 130, 246, 0.24); border-color: rgba(96, 165, 250, 0.56); color: #EFF6FF;
    outline: none;
  }
  .pn-tag-chip .badge-topic.pn-stage-tag-link:focus-visible {
    box-shadow: 0 0 0 2px rgba(96, 165, 250, 0.38);
  }
  .pn-tag-chip .badge-topic.pn-stage-tag-link.is-active {
    background: rgba(59, 130, 246, 0.32); border-color: #60A5FA; color: #FFFFFF;
    box-shadow: 0 2px 8px -2px rgba(37, 99, 235, 0.42);
  }
  html[data-theme="light"] .pn-tag-chip .badge-topic.pn-stage-tag-link {
    background: rgba(59, 130, 246, 0.1); border-color: rgba(37, 99, 235, 0.26); color: #1D4ED8;
  }
  html[data-theme="light"] .pn-tag-chip .badge-topic.pn-stage-tag-link:hover,
  html[data-theme="light"] .pn-tag-chip .badge-topic.pn-stage-tag-link:focus-visible {
    background: rgba(59, 130, 246, 0.18); border-color: #3B82F6; color: #1E40AF;
  }
  html[data-theme="light"] .pn-tag-chip .badge-topic.pn-stage-tag-link.is-active {
    background: #2563EB; border-color: #1D4ED8; color: #FFFFFF;
    box-shadow: 0 2px 8px -2px rgba(37, 99, 235, 0.32);
  }
  .pn-tag-chip {
    display: inline-flex; align-items: center; gap: 0.15rem;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border); border-radius: 999px;
    padding-right: 0.25rem;
  }
  .pn-tag-chip:not(:has(.pn-tag-remove)):not(:has(.pn-tag-remove-btn)) {
    padding-right: 0;
  }
  .pn-tag-chip .badge-topic {
    border: none; background: transparent; display: inline-flex; align-items: center; gap: 0.22rem;
  }
  [data-edit-tags-chips] .pn-tag-chip {
    border: none; background: transparent; padding: 0;
  }
  [data-edit-tags-chips] .badge-topic {
    border-radius: 999px; padding: 0.18rem 0.35rem 0.18rem 0.65rem;
    border: 1px solid rgba(79, 70, 229, 0.24); background: rgba(79, 70, 229, 0.1);
  }
  html[data-theme="dark"] [data-edit-tags-chips] .badge-topic {
    border-color: rgba(129, 140, 248, 0.35); background: rgba(99, 102, 241, 0.2);
  }
  .pn-tag-remove,
  .pn-tag-remove-btn {
    border: none; background: transparent; color: var(--tp-ink-muted);
    font-size: 0.78rem; line-height: 1; padding: 0 0.22rem; cursor: pointer;
    border-radius: 999px; transition: color 0.12s ease, background 0.12s ease;
  }
  .pn-tag-remove:hover,
  .pn-tag-remove-btn:hover {
    color: #F43F5E; background: rgba(244, 63, 94, 0.14);
  }
  .pn-edit-alias-del {
    display: inline-flex; align-items: center; justify-content: center;
    width: 18px; height: 18px; padding: 0; margin-left: 0.1rem;
    border: none; border-radius: 4px; background: transparent; color: var(--tp-ink-muted);
    cursor: pointer; flex-shrink: 0; transition: color 0.12s ease, background 0.12s ease;
  }
  .pn-edit-alias-del:hover,
  .pn-edit-alias-del:focus-visible {
    color: #F43F5E; background: rgba(244, 63, 94, 0.14); outline: none;
  }
  .pn-edit-alias-del:disabled {
    opacity: 0.45; cursor: progress;
  }
  .pn-edit-shared-notice {
    margin: 0.2rem 0 0; padding: 0; border: none; border-radius: 0; background: transparent;
    font-size: 0.76rem; line-height: 1.5; color: var(--tp-ink-secondary);
  }
  .pn-tag-composer-row {
    display: flex; align-items: center; gap: 0.45rem; max-width: 390px;
  }
  .pn-tag-composer-row > .pn-edit-input {
    box-sizing: border-box; height: var(--tp-ctrl-md, 36px); padding: 0 0.75rem;
    font-size: 0.82rem; line-height: 1; flex: 1 1 auto; min-width: 0;
  }
  .pn-tag-composer-row > [data-add-tag-btn] {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-md, 36px); padding: 0 0.85rem; font-size: 0.8rem; line-height: 1;
    white-space: nowrap; flex-shrink: 0;
  }
  .pn-tag-suggestions {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem; margin-top: 0.1rem;
  }
  .pn-tag-suggestions[hidden],
  .pn-tag-sug-pill[hidden],
  [data-edit-tags-chips]:empty {
    display: none !important;
  }
  .pn-tag-sug-label {
    font-size: 0.74rem; color: var(--tp-ink-muted); margin-right: 0.15rem; line-height: 1.4;
  }
  .pn-tag-sug-pill {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center;
    min-height: 28px; height: auto; padding: 0.25rem 0.68rem; border-radius: 999px;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary); font-family: var(--tp-font-sans); font-size: 0.76rem; font-weight: 500;
    line-height: 1.25; white-space: nowrap;
    cursor: pointer; transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
  }
  .pn-tag-sug-pill:hover,
  .pn-tag-sug-pill:focus-visible {
    border-color: var(--tp-accent); background: var(--tp-accent-soft); color: var(--tp-ink); outline: none;
  }
  .pn-tag-sug-pill.is-active {
    background: var(--tp-accent-soft); border-color: var(--tp-accent); color: var(--tp-accent); font-weight: 700;
  }
  html[data-theme="light"] .pn-tag-sug-pill {
    background: #FFFFFF; border-color: rgba(15, 23, 42, 0.14); color: #334155;
  }
  html[data-theme="light"] .pn-tag-sug-pill:hover,
  html[data-theme="light"] .pn-tag-sug-pill:focus-visible {
    background: rgba(59, 130, 246, 0.1); border-color: #3B82F6; color: #1D4ED8;
  }
  html[data-theme="light"] .pn-tag-sug-pill.is-active {
    background: rgba(59, 130, 246, 0.14); border-color: #2563EB; color: #1D4ED8;
  }

  /* Emby Full-Viewport Ambient Detail View on /works/:id */
  body:has(.emby-ambient-shell) { isolation: isolate; overflow-x: clip; }
  html[data-theme="light"] body:has(.emby-ambient-shell) { background-color: var(--tp-bg, #F4F5F8); }
  .tp-work-page-shell {
    max-width: 960px; margin: 0 auto; width: 100%;
  }
  .emby-ambient-shell {
    position: relative; border-radius: 0; overflow: visible; padding: 0.5rem 0 0.75rem;
    margin-bottom: 1.75rem; background: transparent; color: var(--tp-ink); border: none;
    box-shadow: none;
  }
  .emby-ambient-bg {
    position: fixed; inset: 0; width: 100vw; height: 100vh;
    background-size: cover; background-position: center; filter: blur(48px) brightness(0.24) saturate(125%); transform: scale(1.15);
    z-index: -1; pointer-events: none;
  }
  .emby-ambient-bg::after {
    content: ""; position: absolute; inset: 0;
    background: linear-gradient(180deg, rgba(9, 9, 11, 0.36) 0%, rgba(9, 9, 11, 0.76) 55%, rgba(9, 9, 11, 0.96) 100%);
    pointer-events: none;
  }
  .emby-ambient-bg.is-nsfw-neutral {
    background-image: none !important;
    background: radial-gradient(ellipse 72% 48% at 50% 8%, rgba(255, 255, 255, 0.045) 0%, rgba(24, 24, 28, 0.36) 48%, rgba(9, 9, 11, 0) 100%);
    filter: none !important; transform: none;
  }
  .emby-ambient-bg.is-nsfw-neutral::after {
    display: none;
  }
  html[data-theme="light"] .emby-ambient-bg {
    position: absolute; inset: auto; top: -2.25rem; left: 50%; transform: translateX(-50%);
    width: 100vw; height: calc(100% + 3rem);
    background-position: center 22%;
    filter: blur(42px) brightness(1.06) saturate(120%); opacity: 0.18;
    -webkit-mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.9) 0%, rgba(0, 0, 0, 0.5) 54%, rgba(0, 0, 0, 0.08) 82%, rgba(0, 0, 0, 0) 100%);
    mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.9) 0%, rgba(0, 0, 0, 0.5) 54%, rgba(0, 0, 0, 0.08) 82%, rgba(0, 0, 0, 0) 100%);
    z-index: 0;
  }
  html[data-theme="light"] .emby-ambient-bg::after {
    background: linear-gradient(180deg, rgba(244, 245, 248, 0.12) 0%, rgba(244, 245, 248, 0.65) 65%, rgba(244, 245, 248, 0.96) 100%);
  }
  html[data-theme="light"] .emby-ambient-bg.is-nsfw-neutral {
    background-image: none !important;
    background: radial-gradient(ellipse 72% 52% at 50% 8%, rgba(59, 130, 246, 0.09) 0%, rgba(148, 163, 184, 0.11) 52%, rgba(244, 245, 248, 0) 100%);
    opacity: 1; -webkit-mask-image: none; mask-image: none;
  }
  .emby-hero-stage {
    position: relative; z-index: 2; display: grid; grid-template-columns: 240px minmax(0, 1fr);
    gap: 2.25rem; align-items: start;
  }
  .tp-work-original-subtitle {
    margin: 0 0 0.72rem; font-size: 0.88rem; line-height: 1.4; font-weight: 500;
    color: var(--tp-ink-secondary); opacity: 0.85;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .emby-meta-ribbon {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.38rem 0.68rem;
    margin-bottom: 0.85rem; font-size: 0.86rem; line-height: 1.45; color: var(--tp-ink-secondary);
  }
  .emby-meta-ribbon .np-ruby-badge { margin: 0; font-size: 0.78rem; }
  .emby-meta-dot { color: var(--tp-ink-muted); user-select: none; }
  .emby-meta-part { color: var(--tp-ink-secondary); font-weight: 500; }
  .emby-pov-bar { margin-bottom: 0.9rem; }
  .emby-poster-frame {
    width: 240px; height: 360px; border-radius: 14px; overflow: hidden;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.56), 0 0 0 1px var(--tp-poster-hairline); background: #131317;
  }
  html[data-theme="light"] .emby-poster-frame {
    background: var(--tp-bg-inset); box-shadow: 0 18px 42px rgba(15, 23, 42, 0.16), 0 0 0 1px var(--tp-poster-hairline);
  }
  .emby-poster-frame img {
    width: 100%; height: 100%; object-fit: cover; display: block;
  }
  .emby-action-bar {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.55rem;
    margin: 1rem 0 1.1rem;
  }
  .emby-action-icons {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.55rem;
  }
  .emby-pill-btn {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.42rem;
    height: var(--tp-ctrl-md); padding: 0 0.98rem; line-height: 1; white-space: nowrap;
    border-radius: 999px; background: rgba(20, 20, 25, 0.78); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
    border: 1px solid var(--tp-border-strong); color: #F4F4F5; font-family: inherit; font-size: 0.82rem; font-weight: 600;
    cursor: pointer; text-decoration: none; flex-shrink: 0; transition: all 0.16s ease;
  }
  .emby-action-bar .pn-btn-primary {
    height: var(--tp-ctrl-md); padding: 0 1.1rem; border-radius: 999px;
  }
  .emby-action-bar .emby-pill-btn.pn-source-pill,
  .emby-action-bar .emby-pill-btn.tp-icon-btn {
    padding: 0 !important; width: var(--tp-ctrl-md); height: var(--tp-ctrl-md); min-width: var(--tp-ctrl-md);
    border-radius: 50% !important; justify-content: center;
  }
  @media (max-width: 960px) {
    .emby-pill-btn {
      height: var(--tp-ctrl-md); padding: 0 0.82rem; font-size: 0.8rem;
    }
    .emby-action-bar .emby-pill-btn.pn-source-pill,
    .emby-action-bar .emby-pill-btn.tp-icon-btn {
      width: var(--tp-ctrl-md); height: var(--tp-ctrl-md); min-width: var(--tp-ctrl-md); padding: 0 !important;
    }
  }
  @media (max-width: 768px) {
    .emby-hero-stage {
      grid-template-columns: 1fr; gap: 0.95rem;
    }
    .emby-poster-frame {
      width: 112px; height: 168px; border-radius: 10px;
    }
    .emby-hero-stage h1.serif-heading {
      font-size: 1.35rem !important; line-height: 1.3 !important; margin-bottom: 0.45rem !important;
    }
    .emby-hero-stage h1.serif-heading:has(+ .tp-work-original-subtitle) {
      margin-bottom: 0.2rem !important;
    }
    .tp-work-original-subtitle {
      font-size: 0.82rem; margin-bottom: 0.52rem;
    }
    .emby-action-bar {
      width: 100%; gap: 0.5rem 0.45rem; margin: 0.65rem 0;
    }
    .emby-action-icons {
      gap: 0.45rem; flex-basis: 100%;
    }
    .emby-action-bar .pn-btn-primary,
    .emby-action-bar .emby-pill-btn {
      height: var(--tp-ctrl-sm); padding: 0 0.78rem; font-size: 0.76rem;
    }
    .emby-action-bar .pn-source-pill,
    .emby-action-bar .emby-pill-btn.pn-source-pill,
    .emby-action-bar .emby-pill-btn.tp-icon-btn {
      width: var(--tp-ctrl-sm); height: var(--tp-ctrl-sm); min-width: var(--tp-ctrl-sm); padding: 0 !important;
    }
    .pn-editorial-quote {
      font-size: 1.05rem; padding-left: 1.65rem;
    }
    .pn-editorial-quote::before {
      font-size: 2.05rem; top: 0.08rem;
    }
  }
  .emby-pill-btn:hover {
    background: rgba(255, 255, 255, 0.24); color: #FFFFFF; transform: translateY(-1px);
  }
  html[data-theme="light"] .emby-pill-btn {
    background: rgba(255, 255, 255, 0.78); border-color: var(--tp-border-strong); color: var(--tp-ink); box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
  }
  html[data-theme="light"] .emby-pill-btn:hover {
    background: #FFFFFF; border-color: var(--tp-accent); color: var(--tp-ink);
  }
  .pn-stage-collect-btn[data-collected="true"] {
    background: rgba(5, 150, 105, 0.35); border-color: rgba(16, 185, 129, 0.58); color: #A7F3D0;
  }
  html[data-theme="light"] .pn-stage-collect-btn[data-collected="true"],
  html[data-theme="light"] .pn-hero-banner .pn-stage-collect-btn[data-collected="true"] {
    background: rgba(16, 185, 129, 0.14); border-color: rgba(5, 150, 105, 0.38); color: #047857;
  }
  .emby-count-badge {
    position: absolute; top: 0.5rem; right: 0.5rem; z-index: 3;
    min-width: 24px; height: 24px; padding: 0 6px; border-radius: 999px;
    background: #059669; color: #FFFFFF; font-size: 0.72rem; font-weight: 800;
    display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
  }
  .pn-source-personal-badge {
    display: inline-flex; align-items: center; gap: 0.25rem;
    padding: 0.08rem 0.45rem; border-radius: 999px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-inset);
    color: var(--tp-ink-muted);
    font-size: 0.7rem; font-weight: 500; line-height: 1.4; white-space: nowrap;
  }
  html[data-theme="light"] .pn-source-personal-badge {
    background: rgba(15, 23, 42, 0.04);
    border-color: rgba(15, 23, 42, 0.14);
    color: var(--tp-ink-secondary);
  }

${WORKBENCH_FULL_PAGE_EDITOR_CSS}
${WORK_OVERLAY_TAGS_CSS}
  /* Work Editor Tab 2 Personal #tag Composer & Tab 3 Alias Composer (post-override cascade) */
  .pn-tag-composer-row > .pn-edit-input,
  .pn-personal-tag-composer-row > .pn-edit-input {
    box-sizing: border-box; height: var(--tp-ctrl-md, 36px); padding: 0 0.75rem;
    font-size: 0.82rem; line-height: 1; flex: 1 1 auto; min-width: 0;
  }
  .pn-edit-personal-tags-sec {
    margin-top: 1.35rem; padding-top: 1.15rem; border-top: 1px solid var(--tp-border);
    display: flex; flex-direction: column; gap: 0.52rem;
  }
  .pn-personal-tag-composer-row {
    display: flex; align-items: center; gap: 0.45rem; max-width: 390px;
  }
  .pn-personal-tag-composer-row > [data-add-personal-tag-btn] {
    box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-md, 36px); padding: 0 0.85rem; font-size: 0.8rem; line-height: 1;
    white-space: nowrap; flex-shrink: 0;
  }
  .pn-personal-tags-active {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.38rem; margin-top: 0.1rem;
  }
  .pn-personal-tags-active[hidden] {
    display: none !important;
  }
  .pn-personal-tag-chip {
    box-sizing: border-box;
    display: inline-flex; align-items: center; gap: 0.18rem;
    min-height: 30px; padding: 0.12rem 0.2rem 0.12rem 0.68rem; border-radius: 999px;
    background: var(--tp-accent-soft); border: 1px solid rgba(96, 165, 250, 0.3);
    color: var(--tp-accent); font-family: var(--tp-font-sans); font-size: 0.78rem; font-weight: 600;
    line-height: 1.2; max-width: 100%;
  }
  html[data-theme="light"] .pn-personal-tag-chip {
    color: #1D4ED8; background: rgba(59, 130, 246, 0.1); border-color: rgba(37, 99, 235, 0.26);
  }
  .pn-personal-tag-text {
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 240px;
  }
  .pn-personal-tag-rm {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center;
    width: 26px; height: 26px; padding: 0; border: none; border-radius: 999px;
    background: transparent; color: currentColor; opacity: 0.78; cursor: pointer; flex-shrink: 0;
    transition: background 0.12s ease, color 0.12s ease, opacity 0.12s ease;
  }
  .pn-personal-tag-rm:hover,
  .pn-personal-tag-rm:focus-visible {
    opacity: 1; color: #F43F5E; background: rgba(244, 63, 94, 0.16); outline: none;
  }
  html[data-theme="light"] .pn-personal-tag-rm:hover,
  html[data-theme="light"] .pn-personal-tag-rm:focus-visible {
    color: #BE123C; background: rgba(225, 29, 72, 0.12);
  }
  .pn-edit-shell .pn-alias-composer-row {
    display: flex; align-items: center; gap: 0.45rem; max-width: 540px; width: 100%;
  }
  .pn-edit-shell .pn-alias-composer-row .tp-custom-select-compact {
    flex: 0 0 auto; width: 88px; min-width: 82px;
  }
  .pn-edit-shell .pn-alias-composer-row .tp-select-trigger,
  .pn-edit-shell .pn-alias-composer-row > select.pn-alias-locale-select {
    box-sizing: border-box; height: var(--tp-ctrl-md, 36px); padding: 0 0.6rem;
    border-radius: 8px; font-size: 0.8rem; line-height: 1;
  }
  .pn-edit-shell .pn-alias-composer-row > .pn-edit-input {
    box-sizing: border-box; flex: 1 1 0%; min-width: 0;
    height: var(--tp-ctrl-md, 36px); padding: 0 0.75rem;
    border-radius: 8px; font-size: 0.84rem; line-height: 1;
  }
  .pn-edit-shell .pn-alias-composer-row > .pn-alias-add-btn {
    box-sizing: border-box; flex: 0 0 auto;
    display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-md, 36px); padding: 0 0.85rem;
    border-radius: 8px; font-size: 0.8rem; line-height: 1; white-space: nowrap;
  }
  .pn-edit-shell .pn-alias-composer-row > .pn-alias-add-btn:disabled {
    opacity: 0.6; cursor: progress;
  }
  .tp-custom-select-compact .tp-select-popover {
    min-width: 136px; max-width: 180px;
  }
  html[data-theme="light"] .pn-edit-alias-chip {
    background: #FFFFFF; border-color: rgba(15, 23, 42, 0.12); color: #334155;
  }
  html[data-theme="light"] .pn-edit-alias-loc {
    color: #64748B;
  }
  @media (max-width: 768px) {
    .pn-personal-tag-composer-row, .pn-edit-shell .pn-alias-composer-row { max-width: 100%; }
    .pn-personal-tag-chip { min-height: 32px; padding: 0.12rem 0.18rem 0.12rem 0.72rem; }
    .pn-personal-tag-rm { width: 28px; height: 28px; }
  }
  @media (max-width: 420px) {
    .pn-edit-shell .pn-alias-composer-row {
      gap: 0.35rem;
    }
    .pn-edit-shell .pn-alias-composer-row .tp-custom-select-compact {
      width: 78px; min-width: 74px;
    }
    .pn-edit-shell .pn-alias-composer-row .tp-select-trigger {
      padding: 0 0.48rem; font-size: 0.76rem;
    }
    .pn-edit-shell .pn-alias-composer-row > .pn-alias-add-btn {
      padding: 0 0.68rem; font-size: 0.78rem;
    }
  }
`;
