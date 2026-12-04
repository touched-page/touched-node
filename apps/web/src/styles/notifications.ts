export const NOTIFICATIONS_CSS = `
  /* Wave 15 / 18 — Calm Dot-Only Notifications (Unified User Capsule Bell, Mobile Avatar Dot, /notifications Page) */
  .tp-notif-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
  }
  .header-user-capsule > .tp-notif-wrap {
    position: static;
    flex-shrink: 0;
  }
  .header-user-capsule > .tp-notif-wrap::before {
    content: "";
    width: 1px;
    height: 14px;
    margin: 0 3px 0 2px;
    background: var(--tp-border);
    border-radius: 1px;
    flex-shrink: 0;
    pointer-events: none;
  }
  .tp-notif-btn {
    box-sizing: border-box;
    position: relative;
    width: var(--tp-ctrl-xs, 28px);
    height: var(--tp-ctrl-xs, 28px);
    padding: 0;
    margin: 0 2px 0 0;
    border-radius: 999px;
    border: none;
    background: transparent;
    box-shadow: none;
    color: var(--tp-ink-secondary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: background 0.15s ease, color 0.15s ease;
  }
  .tp-notif-btn svg {
    display: block;
    flex-shrink: 0;
  }
  .tp-notif-btn:focus-visible {
    outline-offset: 1px;
  }
  .tp-notif-btn:hover {
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
  }
  .tp-notif-btn.is-open {
    background: var(--tp-accent-soft);
    color: var(--tp-accent);
  }
  html[data-theme="light"] .tp-notif-btn {
    background: transparent;
    border: none;
    box-shadow: none;
    color: var(--tp-ink-secondary);
  }
  html[data-theme="light"] .tp-notif-btn:hover {
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
  }
  html[data-theme="light"] .tp-notif-btn.is-open {
    background: rgba(59, 130, 246, 0.12);
    color: #1D4ED8;
  }
  .tp-notif-dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: var(--tp-accent);
    flex-shrink: 0;
    pointer-events: none;
  }
  .tp-notif-dot[hidden] {
    display: none !important;
  }
  .tp-notif-btn-dot {
    position: absolute;
    top: 4px;
    right: 5px;
    box-shadow: 0 0 0 2px var(--tp-bg-elevated);
  }
  .tp-notif-btn:hover .tp-notif-btn-dot {
    box-shadow: 0 0 0 2px var(--tp-bg-inset);
  }
  .tp-notif-btn.is-open .tp-notif-btn-dot {
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--tp-accent) 12%, var(--tp-bg-elevated));
  }
  html[data-theme="light"] .tp-notif-btn-dot {
    box-shadow: 0 0 0 2px #FFFFFF;
  }
  html[data-theme="light"] .tp-notif-btn:hover .tp-notif-btn-dot {
    box-shadow: 0 0 0 2px #F1F4F8;
  }
  html[data-theme="light"] .tp-notif-btn.is-open .tp-notif-btn-dot {
    box-shadow: 0 0 0 2px color-mix(in srgb, #3B82F6 12%, #FFFFFF);
  }
  .tp-mob-avatar-notif-dot {
    display: none;
  }
  .tp-dropdown-item-right {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    flex-shrink: 0;
  }

  /* Desktop Glass Notification Popover */
  .tp-notif-popover {
    position: absolute;
    right: 0;
    top: calc(100% + 10px);
    width: 368px;
    max-width: calc(100vw - 24px);
    border-radius: 16px;
    border: 1px solid var(--tp-border-strong);
    background: var(--tp-surface-popover);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 22px 52px -12px rgba(0, 0, 0, 0.72);
    z-index: 265;
    overflow: hidden;
    display: none;
    flex-direction: column;
  }
  .tp-notif-popover[hidden] {
    display: none !important;
  }
  .tp-notif-popover.is-open {
    display: flex;
    animation: dropdownPop 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  }
  html[data-theme="light"] .tp-notif-popover {
    background: rgba(255, 255, 255, 0.96);
    backdrop-filter: blur(28px) saturate(190%);
    -webkit-backdrop-filter: blur(28px) saturate(190%);
    border-color: rgba(15, 23, 42, 0.12);
    box-shadow: 0 20px 48px -12px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(15, 23, 42, 0.06);
  }
  .tp-notif-popover-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.72rem 0.95rem 0.66rem;
    border-bottom: 1px solid var(--tp-border);
    flex-shrink: 0;
  }
  .tp-notif-popover-title {
    font-size: 0.88rem;
    font-weight: 700;
    color: var(--tp-ink);
    letter-spacing: -0.01em;
  }
  .tp-notif-mark-all-btn {
    border: none;
    background: transparent;
    padding: 0.22rem 0.45rem;
    margin: -0.22rem -0.45rem;
    border-radius: 7px;
    font-family: var(--tp-font-sans);
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--tp-accent);
    cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease, opacity 0.14s ease;
  }
  .tp-notif-mark-all-btn:hover:not(:disabled) {
    background: var(--tp-accent-soft);
  }
  .tp-notif-mark-all-btn:disabled {
    color: var(--tp-ink-muted);
    opacity: 0.52;
    cursor: default;
  }
  .tp-notif-popover-body {
    max-height: min(420px, 60vh);
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    scrollbar-width: thin;
    scrollbar-color: rgba(255, 255, 255, 0.24) transparent;
  }
  html[data-theme="light"] .tp-notif-popover-body {
    scrollbar-color: rgba(15, 23, 42, 0.24) transparent;
  }
  .tp-notif-popover-body.has-scroll-more {
    -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 26px), transparent 100%);
    mask-image: linear-gradient(to bottom, #000 calc(100% - 26px), transparent 100%);
  }
  .tp-notif-popover-foot {
    border-top: 1px solid var(--tp-border);
    padding: 0.56rem 0.95rem;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .tp-notif-view-all {
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--tp-ink-secondary);
    text-decoration: none;
    padding: 0.18rem 0.6rem;
    border-radius: 7px;
    transition: color 0.14s ease, background 0.14s ease;
  }
  .tp-notif-view-all:hover {
    color: var(--tp-accent);
    background: var(--tp-accent-soft);
  }

  /* Shared Notification Row (Popover & /notifications Page) */
  .tp-notif-item {
    display: flex;
    align-items: flex-start;
    gap: 0.72rem;
    padding: 0.76rem 0.95rem;
    text-decoration: none;
    color: var(--tp-ink);
    border-bottom: 1px solid var(--tp-border);
    transition: background 0.14s ease;
    position: relative;
  }
  .tp-notif-item:last-child {
    border-bottom: none;
  }
  .tp-notif-item:hover {
    background: var(--tp-bg-inset);
    color: var(--tp-ink);
  }
  .tp-notif-item:focus-visible {
    outline: 2px solid var(--tp-accent);
    outline-offset: -2px;
  }
  .tp-notif-item.is-unread {
    background: color-mix(in srgb, var(--tp-accent) 7%, transparent);
  }
  .tp-notif-item.is-unread:hover {
    background: color-mix(in srgb, var(--tp-accent) 12%, transparent);
  }
  html[data-theme="light"] .tp-notif-item.is-unread {
    background: rgba(59, 130, 246, 0.055);
  }
  html[data-theme="light"] .tp-notif-item.is-unread:hover {
    background: rgba(59, 130, 246, 0.1);
  }
  .tp-notif-avatar {
    width: 30px;
    height: 30px;
    min-width: 30px;
    flex: 0 0 30px;
    font-size: 0.76rem;
    font-weight: 700;
    margin-top: 2px;
  }
  .tp-notif-avatar[data-avatar-hue="1"] { background: linear-gradient(135deg, #F43F5E, #EC4899); }
  .tp-notif-avatar[data-avatar-hue="2"] { background: linear-gradient(135deg, #10B981, #0891B2); }
  .tp-notif-avatar[data-avatar-hue="3"] { background: linear-gradient(135deg, #8B5CF6, #D946EF); }
  .tp-notif-avatar[data-avatar-hue="4"] { background: linear-gradient(135deg, #F59E0B, #EA580C); }
  .tp-notif-avatar:has(img),
  .tp-notif-avatar.has-avatar-img { background: transparent; border: 1px solid var(--tp-border); }
  .tp-notif-item-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.22rem;
  }
  .tp-notif-item-line {
    font-size: 0.84rem;
    line-height: 1.44;
    color: var(--tp-ink);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    word-break: break-word;
  }
  .tp-notif-actor {
    font-weight: 700;
    color: var(--tp-ink);
  }
  .tp-notif-action {
    color: color-mix(in srgb, var(--tp-ink) 82%, transparent);
    font-weight: 500;
  }
  .tp-notif-item-excerpt {
    margin: 0;
    font-size: 0.8rem;
    line-height: 1.45;
    color: var(--tp-ink-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tp-notif-item-time {
    font-size: 0.72rem;
    color: #8E8E98;
    font-variant-numeric: tabular-nums;
  }
  html[data-theme="light"] .tp-notif-item-time {
    color: var(--tp-ink-muted);
  }
  .tp-notif-row-dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: var(--tp-accent);
    flex-shrink: 0;
    margin-top: 0.42rem;
    opacity: 0;
    transition: opacity 0.16s ease;
  }
  .tp-notif-item.is-unread .tp-notif-row-dot {
    opacity: 1;
  }

  /* Skeleton, Empty & Error States */
  .tp-notif-skeleton-list {
    display: flex;
    flex-direction: column;
  }
  .tp-notif-skeleton-row {
    display: flex;
    align-items: center;
    gap: 0.72rem;
    padding: 0.78rem 0.95rem;
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-notif-skeleton-row:last-child {
    border-bottom: none;
  }
  .tp-notif-skeleton-lines {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.42rem;
  }
  .tp-notif-empty,
  .tp-notif-error {
    padding: 2.2rem 1.25rem;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.45rem;
  }
  .tp-notif-empty-icon {
    color: var(--tp-ink-muted);
    opacity: 0.55;
    margin-bottom: 0.15rem;
  }
  .tp-notif-empty-title {
    margin: 0;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--tp-ink);
  }
  .tp-notif-error p {
    margin: 0;
    font-size: 0.82rem;
    color: var(--tp-ink-secondary);
  }

  /* Dedicated /notifications Page */
  .tp-notif-page-shell {
    max-width: 720px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .tp-notif-page-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }
  .tp-notif-page-title {
    margin: 0;
    font-size: 1.38rem;
    line-height: 1.25;
    color: var(--tp-ink);
  }
  .tp-notif-page-card {
    background: var(--tp-bg-card);
    border: 1px solid var(--tp-border);
    border-radius: 16px;
    box-shadow: var(--tp-shadow);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .tp-notif-page-card .tp-notif-item {
    padding: 0.95rem 1.15rem;
  }
  .tp-notif-page-card .tp-notif-empty {
    padding: 3.4rem 1.5rem;
  }
  .tp-notif-page-more {
    display: flex;
    justify-content: center;
    padding-top: 0.25rem;
  }
  .tp-notif-page-more[hidden] {
    display: none !important;
  }

  /* Mobile (<= 768px): Zero Bottom-Dock Clutter + Avatar Dot + Borderless Editorial List */
  @media (max-width: 768px) {
    .tp-notif-wrap {
      display: none !important;
    }
    .header-dropdown-trigger {
      position: relative;
    }
    .tp-mob-avatar-notif-dot {
      display: block;
      position: absolute;
      top: 6px;
      right: 6px;
      width: 7px;
      height: 7px;
      box-shadow: 0 0 0 2px var(--tp-bg);
    }
    html[data-theme="light"] .tp-mob-avatar-notif-dot {
      box-shadow: 0 0 0 2px #FFFFFF;
    }
    .tp-notif-page-shell {
      gap: 0;
    }
    .tp-notif-page-head {
      padding: 0.15rem 0 0.65rem;
      border-bottom: 1px solid var(--tp-border);
    }
    .tp-notif-page-title {
      font-size: 1.18rem;
    }
    .tp-notif-page-card {
      background: transparent;
      border: none;
      border-radius: 0;
      box-shadow: none;
      overflow: visible;
    }
    .tp-notif-page-card .tp-notif-item {
      margin-inline: -0.75rem;
      padding: 0.85rem 0.75rem;
      border-radius: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .tp-notif-popover.is-open {
      animation: none !important;
    }
  }
`;
