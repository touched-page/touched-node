export const WORK_EDIT_COVER_PICKER_CSS = `  /* Work Editor Tab 3 Multi-Source Cover Quick-Picker */
  .pn-edit-media-url-grid {
    align-items: start;
  }
  .pn-cover-picker {
    display: flex; flex-direction: column; gap: 0.32rem;
    margin-top: 0.28rem; min-width: 0;
  }
  .pn-cover-picker[hidden] {
    display: none !important;
  }
  .pn-cover-picker-label {
    font-size: 0.72rem; font-weight: 600; line-height: 1.3;
    color: var(--tp-ink-muted); letter-spacing: 0.01em;
  }
  .pn-cover-picker-row {
    display: flex; flex-wrap: nowrap; align-items: center; gap: 0.5rem;
    overflow-x: auto; overflow-y: visible; overscroll-behavior-x: contain;
    padding: 3px 3px 5px; margin: 0 -3px;
    scrollbar-width: thin; scrollbar-color: rgba(161, 161, 170, 0.28) transparent;
    -webkit-overflow-scrolling: touch;
  }
  @media (hover: none), (pointer: coarse) {
    .pn-cover-picker-row {
      scrollbar-width: none;
    }
    .pn-cover-picker-row::-webkit-scrollbar {
      display: none;
    }
  }
  .pn-cover-pick-card {
    box-sizing: border-box; position: relative;
    flex: 0 0 48px; width: 48px; height: 72px; padding: 0;
    border-radius: 7px; border: 1px solid rgba(255, 255, 255, 0.14);
    background: var(--tp-bg-inset);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.34);
    cursor: pointer; display: block; overflow: visible;
    appearance: none; -webkit-appearance: none;
    -webkit-tap-highlight-color: transparent;
    transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
  }
  .pn-backdrop-pick-card {
    flex: 0 0 96px; width: 96px; height: 54px;
  }
  .pn-cover-pick-card:hover {
    border-color: rgba(96, 165, 250, 0.65);
    transform: translateY(-1px);
    box-shadow: 0 5px 12px rgba(0, 0, 0, 0.44);
  }
  .pn-cover-pick-card:active {
    transform: scale(0.97);
  }
  .pn-cover-pick-card.is-selected,
  .pn-cover-pick-card[aria-pressed="true"] {
    border-color: var(--tp-accent, #60A5FA);
    box-shadow: 0 0 0 2px var(--tp-accent, #60A5FA), 0 4px 12px rgba(0, 0, 0, 0.46);
  }
  .pn-cover-pick-card:focus-visible {
    outline: 2px solid var(--tp-accent, #60A5FA);
    outline-offset: 2px;
  }
  .pn-cover-pick-thumb {
    position: relative; display: block; width: 100%; height: 100%;
    border-radius: 6px; overflow: hidden; background: var(--tp-bg-inset);
  }
  .pn-cover-pick-thumb > img {
    width: 100%; height: 100%; object-fit: cover; display: block;
    transition: filter 0.2s ease, transform 0.2s ease;
  }
  .pn-cover-pick-thumb.is-nsfw-blurred > img {
    filter: blur(10px) saturate(0.75) brightness(0.8);
    transform: scale(1.18);
  }
  .pn-edit-poster-wrap.is-source-nsfw-blurred > img {
    filter: blur(16px) saturate(0.75) brightness(0.78);
    transform: scale(1.18);
  }
  .pn-cover-pick-badge {
    position: absolute; right: 3px; bottom: 3px; z-index: 2;
    width: 16px; height: 16px; border-radius: 999px;
    display: inline-flex; align-items: center; justify-content: center;
    pointer-events: none;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.55), 0 0 0 1.5px rgba(9, 9, 11, 0.85);
  }
  .pn-cover-pick-badge-svg {
    width: 16px; height: 16px; display: block; border-radius: 999px;
  }
  html[data-theme="light"] .pn-cover-picker-row {
    scrollbar-color: rgba(100, 116, 139, 0.3) transparent;
  }
  html[data-theme="light"] .pn-cover-pick-card {
    border-color: rgba(15, 23, 42, 0.14);
    background: #E2E8F0;
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
  }
  html[data-theme="light"] .pn-cover-pick-card:hover {
    border-color: rgba(37, 99, 235, 0.52);
    box-shadow: 0 5px 12px rgba(15, 23, 42, 0.14);
  }
  html[data-theme="light"] .pn-cover-pick-card.is-selected,
  html[data-theme="light"] .pn-cover-pick-card[aria-pressed="true"] {
    border-color: #2563EB;
    box-shadow: 0 0 0 2px #2563EB, 0 4px 10px rgba(37, 99, 235, 0.18);
  }
  html[data-theme="light"] .pn-cover-pick-badge {
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.22), 0 0 0 1.5px rgba(255, 255, 255, 0.92);
  }
  @media (prefers-reduced-motion: reduce) {
    .pn-cover-pick-card,
    .pn-cover-pick-thumb > img {
      transition: none;
    }
    .pn-cover-pick-card:hover,
    .pn-cover-pick-card:active {
      transform: none;
    }
  }
`;
