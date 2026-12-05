import { WORK_EDIT_COVER_PICKER_CSS } from './work-edit-cover-picker.js';

export const WORK_OVERLAY_TAGS_CSS = `  /* Community Consensus #tag Pills on /works/:id */
  .emby-meta-ribbon:has(+ .tp-work-community-tags) {
    margin-bottom: 0.52rem;
  }
  .tp-work-community-tags {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.38rem;
    margin: 0 0 0.85rem;
  }
  .tp-work-community-tag {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-badge-h, 22px); padding: 0 0.56rem; border-radius: 999px;
    background: rgba(24, 24, 30, 0.58);
    border: 1px solid rgba(148, 163, 184, 0.24);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
    color: #CBD5E1; font-family: var(--tp-font-sans); font-size: 0.72rem; font-weight: 600;
    line-height: 1; letter-spacing: 0.01em; white-space: nowrap; user-select: none;
    transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
  }
  .tp-work-community-tag:hover {
    background: rgba(59, 130, 246, 0.16);
    border-color: rgba(96, 165, 250, 0.42);
    color: #EFF6FF;
  }
  html[data-theme="light"] .tp-work-community-tag {
    background: rgba(255, 255, 255, 0.84);
    border-color: rgba(15, 23, 42, 0.12);
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    color: #334155;
  }
  html[data-theme="light"] .tp-work-community-tag:hover {
    background: #FFFFFF;
    border-color: rgba(37, 99, 235, 0.34);
    color: #1D4ED8;
  }

  /* Calm Work Editor Tab 3 Personal Overlay Layout */
  .pn-edit-overlay-hint {
    margin: 0 0 0.15rem; font-size: 0.78rem; line-height: 1.5; color: var(--tp-ink-secondary);
  }
  .pn-edit-shared-notice .pn-edit-shared-link {
    display: inline; margin-left: 0.25rem; font-weight: 600; color: var(--tp-accent);
    text-decoration: underline; text-decoration-color: rgba(96, 165, 250, 0.45);
    text-underline-offset: 3px; white-space: nowrap; transition: color 0.14s ease, text-decoration-color 0.14s ease;
  }
  .pn-edit-shared-notice .pn-edit-shared-link:hover,
  .pn-edit-shared-notice .pn-edit-shared-link:focus-visible {
    color: var(--tp-accent-hover); text-decoration-color: currentColor; outline: none;
  }
  html[data-theme="light"] .pn-edit-shared-notice .pn-edit-shared-link {
    color: #2563EB; text-decoration-color: rgba(37, 99, 235, 0.4);
  }
  html[data-theme="light"] .pn-edit-shared-notice .pn-edit-shared-link:hover,
  html[data-theme="light"] .pn-edit-shared-notice .pn-edit-shared-link:focus-visible {
    color: #1D4ED8;
  }
  .pn-edit-overlay-grid {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.9rem; align-items: start;
  }
  .pn-edit-overlay-grid .pn-edit-field,
  .pn-edit-nsfw-field {
    min-width: 0;
  }
  .pn-edit-panel[data-work-edit-panel="media"] .pn-edit-input::placeholder {
    color: #A1A1AA; opacity: 1;
  }
  html[data-theme="light"] .pn-edit-panel[data-work-edit-panel="media"] .pn-edit-input::placeholder {
    color: #64748B; opacity: 1;
  }
  .pn-edit-meta-cluster .pn-edit-input,
  .pn-edit-overlay-grid .pn-edit-input,
  .pn-edit-media-url-grid .pn-edit-input,
  .pn-edit-overlay-grid .tp-custom-select-form .tp-select-trigger,
  .pn-edit-nsfw-field .tp-custom-select-form .tp-select-trigger {
    box-sizing: border-box; height: var(--tp-ctrl-md, 36px); border-radius: 8px; font-size: 0.84rem;
  }
  .pn-edit-overlay-grid .tp-custom-select-form .tp-select-trigger,
  .pn-edit-nsfw-field .tp-custom-select-form .tp-select-trigger {
    padding: 0 0.72rem;
  }
  .pn-edit-nsfw-field .tp-custom-select-form {
    max-width: calc(50% - 0.45rem);
  }
  .pn-edit-subtype-custom-wrap {
    margin-top: 0.42rem;
  }
  .pn-edit-subtype-custom-wrap[hidden] {
    display: none !important;
  }
  .pn-edit-global-meta-sec {
    margin-bottom: 1.1rem; padding-bottom: 1.1rem; border-bottom: 1px solid var(--tp-border);
    display: flex; flex-direction: column; gap: 0.75rem;
  }
  .pn-edit-aliases-sec {
    margin-top: 1.25rem; padding-top: 1.1rem; border-top: 1px solid var(--tp-border);
    display: flex; flex-direction: column; gap: 0.55rem;
  }
  .pn-alias-community-pick {
    margin-top: 0.1rem;
  }
  @media (max-width: 640px) {
    .pn-edit-panel[data-work-edit-panel="media"] {
      padding-top: 0.45rem;
    }
    .pn-edit-panel[data-work-edit-panel="media"] .pn-edit-meta-cluster {
      gap: 0.65rem;
    }
    .pn-edit-overlay-grid,
    .pn-edit-panel[data-work-edit-panel="media"] .pn-edit-media-url-grid {
      grid-template-columns: 1fr; gap: 0.65rem;
    }
    .pn-edit-nsfw-field .tp-custom-select-form {
      max-width: 100%;
    }
    .tp-work-community-tags {
      gap: 0.3rem; margin-bottom: 0.7rem;
    }
  }
${WORK_EDIT_COVER_PICKER_CSS}`;
