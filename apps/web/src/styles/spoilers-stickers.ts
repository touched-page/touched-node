export const SPOILERS_STICKERS_CSS = `
  /* Unified Site-Wide Spoilers (.tp-spoiler) & Inline Image Stickers (.tp-inline-sticker) */
  .tp-spoiler {
    display: inline;
    background: #3F3F46;
    color: transparent;
    border-radius: 5px;
    padding: 0.04em 0.34em;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
    cursor: pointer;
    user-select: none;
    transition: background 0.16s ease, color 0.16s ease;
  }
  .tp-spoiler * {
    opacity: 0;
    transition: opacity 0.16s ease;
  }
  .tp-spoiler:not(.is-revealed) a {
    pointer-events: none;
  }
  html[data-theme="light"] .tp-spoiler {
    background: #94A3B8;
    color: transparent;
  }
  @media (hover: hover) and (pointer: fine) {
    .tp-spoiler:not(.is-revealed):hover {
      background: rgba(113, 113, 122, 0.38);
      color: rgba(244, 244, 245, 0.82);
    }
    .tp-spoiler:not(.is-revealed):hover * {
      opacity: 0.82;
    }
    html[data-theme="light"] .tp-spoiler:not(.is-revealed):hover {
      background: rgba(148, 163, 184, 0.32);
      color: rgba(15, 23, 42, 0.8);
    }
  }
  .tp-spoiler.is-revealed {
    background: rgba(255, 255, 255, 0.09);
    color: var(--tp-ink);
    user-select: text;
  }
  .tp-spoiler.is-revealed * {
    opacity: 1;
  }
  html[data-theme="light"] .tp-spoiler.is-revealed {
    background: rgba(15, 23, 42, 0.075);
    color: var(--tp-ink);
  }
  .tp-spoiler:focus-visible {
    outline: 2px solid var(--tp-accent);
    outline-offset: 2px;
  }
  .ProseMirror .tp-spoiler,
  .ProseMirror .tp-spoiler:not(.is-revealed):hover,
  .tp-live-canvas .tp-spoiler,
  .tp-live-canvas .tp-spoiler:not(.is-revealed):hover,
  .tp-comment-live-stage .tp-spoiler,
  .tp-comment-live-stage .tp-spoiler:not(.is-revealed):hover {
    background: rgba(255, 255, 255, 0.12);
    color: var(--tp-ink);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.16);
    user-select: text;
    cursor: text;
  }
  .ProseMirror .tp-spoiler *,
  .tp-live-canvas .tp-spoiler *,
  .tp-comment-live-stage .tp-spoiler * {
    opacity: 1;
  }
  html[data-theme="light"] .ProseMirror .tp-spoiler,
  html[data-theme="light"] .ProseMirror .tp-spoiler:not(.is-revealed):hover,
  html[data-theme="light"] .tp-live-canvas .tp-spoiler,
  html[data-theme="light"] .tp-live-canvas .tp-spoiler:not(.is-revealed):hover,
  html[data-theme="light"] .tp-comment-live-stage .tp-spoiler,
  html[data-theme="light"] .tp-comment-live-stage .tp-spoiler:not(.is-revealed):hover {
    background: rgba(15, 23, 42, 0.085);
    color: var(--tp-ink);
    box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.14);
    user-select: text;
    cursor: text;
  }
  html[data-theme="light"] .ProseMirror .tp-spoiler *,
  html[data-theme="light"] .tp-live-canvas .tp-spoiler *,
  html[data-theme="light"] .tp-comment-live-stage .tp-spoiler * {
    opacity: 1;
  }

  .tp-inline-sticker {
    display: inline-block;
    height: 2.1em;
    max-height: 44px;
    width: auto;
    max-width: 96px;
    object-fit: contain;
    vertical-align: -0.45em;
    margin: 0 0.12em;
    border-radius: 4px;
  }
  .comment-prose .tp-inline-sticker {
    height: 1.9em;
    max-height: 36px;
    vertical-align: -0.4em;
  }

  /* Portaled Glass Sticker Picker Popover (.tp-sticker-popover) */
  .tp-glass-popover.tp-sticker-popover {
    position: fixed;
    z-index: 445;
    width: min(344px, calc(100vw - 24px));
    max-width: calc(100vw - 24px);
    max-height: min(348px, calc(100dvh - 104px));
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-sizing: border-box;
    border-radius: 14px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-surface-popover);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.09), 0 18px 42px -10px rgba(0, 0, 0, 0.72);
    color: var(--tp-ink);
  }
  .tp-glass-popover.tp-sticker-popover[hidden] { display: none !important; }
  html[data-theme="light"] .tp-glass-popover.tp-sticker-popover {
    background: rgba(255, 255, 255, 0.97);
    border-color: rgba(15, 23, 42, 0.14);
    box-shadow: 0 16px 38px -10px rgba(15, 23, 42, 0.2), 0 0 0 1px rgba(15, 23, 42, 0.04);
  }
  .tp-sticker-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.35rem;
    padding: 0.44rem 0.5rem;
    border-bottom: 1px solid var(--tp-border);
    flex-shrink: 0;
    min-width: 0;
  }
  .tp-sticker-tabs {
    display: flex;
    align-items: center;
    gap: 0.24rem;
    min-width: 0;
    flex: 1 1 0;
    overflow-x: auto;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
  }
  .tp-sticker-tabs::-webkit-scrollbar { display: none; }
  .tp-sticker-tab {
    box-sizing: border-box;
    height: var(--tp-ctrl-xs, 28px);
    padding: 0 0.62rem;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--tp-ink-secondary);
    font-family: var(--tp-font-sans);
    font-size: 0.76rem;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
  }
  .tp-sticker-tab:hover {
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
  }
  .tp-sticker-tab.is-active {
    background: var(--tp-accent-soft);
    color: var(--tp-accent);
    border-color: color-mix(in srgb, var(--tp-accent) 30%, transparent);
  }
  html[data-theme="light"] .tp-sticker-tab.is-active {
    background: rgba(59, 130, 246, 0.12);
    color: #1D4ED8;
    border-color: rgba(59, 130, 246, 0.26);
  }
  .tp-sticker-manage-btn {
    box-sizing: border-box;
    width: var(--tp-ctrl-xs, 28px);
    height: var(--tp-ctrl-xs, 28px);
    padding: 0;
    border-radius: 8px;
    border: 1px solid var(--tp-border);
    background: transparent;
    color: var(--tp-ink-secondary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
  }
  .tp-sticker-manage-btn:hover {
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
    border-color: var(--tp-border-strong);
  }
  .tp-sticker-manage-btn.is-active {
    background: var(--tp-accent-soft);
    color: var(--tp-accent);
    border-color: color-mix(in srgb, var(--tp-accent) 34%, transparent);
  }
  .tp-sticker-body {
    flex: 1 1 auto;
    min-height: 150px;
    max-height: 268px;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0.52rem;
    scrollbar-width: thin;
  }
  .tp-sticker-status {
    margin: 0;
    padding: 1.4rem 0.6rem;
    text-align: center;
    font-size: 0.8rem;
    color: var(--tp-ink-muted);
  }
  .tp-sticker-grid-emoji {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 0.2rem;
  }
  .tp-sticker-emoji-btn {
    box-sizing: border-box;
    height: 38px;
    padding: 0;
    border: 1px solid transparent;
    border-radius: 8px;
    background: transparent;
    font-size: 1.24rem;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.12s ease, transform 0.12s ease;
  }
  .tp-sticker-emoji-btn:hover {
    background: var(--tp-bg-inset);
    transform: scale(1.08);
  }
  .tp-sticker-grid-kaomoji {
    display: flex;
    flex-wrap: wrap;
    gap: 0.34rem;
  }
  .tp-sticker-kaomoji-btn {
    box-sizing: border-box;
    min-height: 32px;
    padding: 0.28rem 0.56rem;
    border-radius: 8px;
    border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
    font-family: var(--tp-font-sans);
    font-size: 0.78rem;
    line-height: 1.2;
    white-space: nowrap;
    cursor: pointer;
    transition: background 0.13s ease, border-color 0.13s ease, color 0.13s ease;
  }
  .tp-sticker-kaomoji-btn:hover {
    background: var(--tp-bg-elevated);
    border-color: var(--tp-border-strong);
    color: var(--tp-accent);
  }
  .tp-sticker-grid-image {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.38rem;
  }
  .tp-sticker-img-btn {
    box-sizing: border-box;
    aspect-ratio: 1;
    padding: 0.32rem;
    border-radius: 10px;
    border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    overflow: hidden;
    transition: border-color 0.13s ease, background 0.13s ease, transform 0.13s ease;
  }
  .tp-sticker-img-btn:hover {
    border-color: var(--tp-border-strong);
    background: var(--tp-bg-elevated);
    transform: translateY(-1px);
  }
  .tp-sticker-img-btn img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  .tp-sticker-manage {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    padding: 0.15rem 0.1rem;
  }
  .tp-sticker-manage-title {
    margin: 0;
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--tp-ink);
  }
  .tp-sticker-add-form {
    display: flex;
    align-items: center;
    gap: 0.38rem;
  }
  .tp-sticker-url-input {
    flex: 1 1 0;
    min-width: 0;
    height: var(--tp-ctrl-sm, 32px);
    padding: 0 0.62rem;
    border-radius: 8px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
    font-family: var(--tp-font-sans);
    font-size: 0.78rem;
    box-sizing: border-box;
  }
  .tp-sticker-url-input:focus {
    outline: none;
    border-color: var(--tp-accent);
  }
  .tp-sticker-add-submit {
    box-sizing: border-box;
    height: var(--tp-ctrl-sm, 32px);
    padding: 0 0.72rem;
    border-radius: 8px;
    font-size: 0.76rem;
    flex-shrink: 0;
  }
  .tp-sticker-manage-msg {
    margin: 0;
    font-size: 0.75rem;
    line-height: 1.4;
    color: var(--tp-ink-secondary);
  }
  .tp-sticker-manage-msg.is-error {
    color: #E11D48;
  }
  .tp-sticker-saved-list {
    display: flex;
    flex-direction: column;
    border-top: 1px solid var(--tp-border);
    padding-top: 0.45rem;
    gap: 0.25rem;
  }
  .tp-sticker-saved-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.32rem 0.2rem;
    font-size: 0.76rem;
    color: var(--tp-ink-secondary);
  }
  .tp-sticker-saved-url {
    min-width: 0;
    flex: 1 1 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--tp-font-mono);
    font-size: 0.72rem;
  }
  .tp-sticker-remove-btn {
    box-sizing: border-box;
    height: 24px;
    padding: 0 0.45rem;
    border-radius: 6px;
    border: 1px solid var(--tp-border);
    background: transparent;
    color: var(--tp-ink-muted);
    font-size: 0.72rem;
    cursor: pointer;
    flex-shrink: 0;
  }
  .tp-sticker-remove-btn:hover {
    color: #E11D48;
    border-color: rgba(225, 29, 72, 0.36);
    background: rgba(225, 29, 72, 0.08);
  }
  .tp-live-cmd-btn[aria-expanded="true"],
  .tp-comment-md-toolbar button[aria-expanded="true"] {
    background: var(--tp-accent-soft);
    color: var(--tp-accent);
  }
  @media (max-width: 400px) {
    .tp-sticker-grid-emoji {
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }
  }
`;
