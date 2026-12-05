export const WORKBENCH_STAGE_CSS = `  @media (max-width: 768px) {
    .pn-workbench:not(.is-mobile-stage-open) > .pn-sidebar,
    .pn-workbench:not(.is-mobile-stage-open) > .pn-stage {
      display: none !important;
    }
    .pn-mobile-stream {
      display: flex; flex-direction: column; gap: 0; min-width: 0; padding: 0; margin: 0;
    }
    .pn-mobile-cards {
      display: flex; flex-direction: column; gap: 1rem; padding: 0.5rem 0 0.25rem;
    }
    .pn-mobile-card {
      display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 0.9rem;
      background: transparent; border: none; border-bottom: none;
      border-radius: 0; padding: 0.08rem 0.1rem; align-items: start;
    }
    .pn-mobile-card .pn-mob-cover {
      box-sizing: border-box; width: 64px; height: 96px; border-radius: 7px; overflow: hidden;
      border: 1px solid var(--tp-poster-hairline, var(--tp-border)); display: block; flex-shrink: 0;
      box-shadow: 0 4px 12px -4px rgba(0, 0, 0, 0.42);
    }
    html[data-theme="light"] .pn-mobile-card .pn-mob-cover {
      box-shadow: 0 4px 12px -4px rgba(15, 23, 42, 0.16);
    }
    .pn-mobile-card .pn-mob-cover img {
      width: 100%; height: 100%; object-fit: cover; display: block;
    }
    .pn-mobile-card > .pn-mob-body {
      display: flex; flex-direction: column; justify-content: center;
      min-height: 96px; gap: 0.34rem; min-width: 0; padding: 0.04rem 0;
    }
    .pn-mobile-card .pn-mob-head {
      display: flex; align-items: flex-start; justify-content: space-between; gap: 0.5rem; min-width: 0;
    }
    .pn-mobile-card .pn-mob-title {
      font-size: 0.96rem; font-weight: 700; line-height: 1.36; letter-spacing: -0.012em; color: var(--tp-ink);
      text-decoration: none; flex: 1; min-width: 0; overflow-wrap: anywhere; word-break: break-word;
    }
    .pn-mobile-card .pn-mob-submeta {
      display: flex; flex-wrap: nowrap; align-items: center; gap: 0.42rem; min-width: 0;
    }
    .pn-mobile-card .pn-mob-meta-text {
      font-size: 0.74rem; font-weight: 500; line-height: 1.3; color: var(--tp-ink-secondary);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0;
      font-variant-numeric: tabular-nums;
    }
    .pn-mob-edit-trigger {
      box-sizing: border-box;
      margin-left: auto; margin-top: -2px; flex-shrink: 0; width: 26px; height: 26px; border-radius: 6px;
      border: 1px solid var(--tp-border); background: transparent; color: var(--tp-ink-secondary);
      display: inline-flex; align-items: center; justify-content: center; line-height: 1; cursor: pointer;
    }
    .pn-mob-collect-btn {
      box-sizing: border-box;
      margin-left: auto; margin-top: -2px; flex-shrink: 0; height: 26px; padding: 0 0.55rem; border-radius: 999px;
      display: inline-flex; align-items: center; justify-content: center; line-height: 1;
      border: 1px solid var(--tp-border-strong); background: transparent; color: var(--tp-ink-secondary);
      font-family: var(--tp-font-sans); font-size: 0.68rem; font-weight: 600; cursor: pointer; white-space: nowrap;
      transition: color 0.15s ease, border-color 0.15s ease, background 0.15s ease;
    }
    .pn-mob-collect-btn:hover, .pn-mob-collect-btn:active {
      border-color: var(--tp-accent); background: var(--tp-accent-soft); color: var(--tp-accent);
    }
    .pn-mob-collected-tag {
      box-sizing: border-box;
      margin-left: auto; margin-top: -2px; flex-shrink: 0; height: 26px; padding: 0 0.52rem; border-radius: 999px;
      display: inline-flex; align-items: center; justify-content: center; line-height: 1;
      border: 1px solid rgba(16, 185, 129, 0.35); background: rgba(5, 150, 105, 0.14); color: #10B981;
      font-family: var(--tp-font-sans); font-size: 0.68rem; font-weight: 700; white-space: nowrap;
    }
    html[data-theme="light"] .pn-mob-collected-tag {
      color: #047857; border-color: rgba(4, 120, 87, 0.36); background: rgba(16, 185, 129, 0.12);
    }
    .pn-sheet-grabber {
      width: 38px; height: 4px; border-radius: 999px; background: var(--tp-border-strong);
      margin: 0 auto 0.75rem;
    }
    .pn-mob-dialog-head {
      display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
      margin-bottom: 0.85rem; padding-bottom: 0.5rem; border-bottom: 1px solid var(--tp-border);
    }
    .pn-mob-dialog-close {
      border: none; background: transparent; color: var(--tp-ink-secondary);
      font-size: 0.95rem; cursor: pointer; padding: 0.2rem 0.4rem;
    }
    .pn-mob-dialog-form {
      display: flex; flex-direction: column; gap: 0.65rem;
    }
    .pn-mob-dialog-form .comment-reply-input {
      width: 100%;
    }
    .pn-mob-dialog-actions {
      display: flex; align-items: center; justify-content: flex-end; gap: 0.5rem; margin-top: 0.25rem;
    }
    .pn-mob-tier-badge {
      box-sizing: border-box;
      display: inline-flex; align-items: center; justify-content: center; min-width: 1.85rem; flex-shrink: 0;
      height: var(--tp-badge-h, 22px); padding: 0 0.48rem; border-radius: 5px;
      font-size: 0.68rem; font-weight: 700; line-height: 1; white-space: nowrap; color: var(--tp-tier-5-badge-ink);
      background: var(--tp-tier-5-badge-bg); border: 1px solid var(--tp-tier-5-badge-border);
    }
    .pn-mob-tier-badge[data-tier="4"] { background: var(--tp-tier-4-badge-bg); color: var(--tp-tier-4-badge-ink); border-color: var(--tp-tier-4-badge-border); }
    .pn-mob-tier-badge[data-tier="3"] { background: var(--tp-tier-3-badge-bg); color: var(--tp-tier-3-badge-ink); border-color: var(--tp-tier-3-badge-border); }
    .pn-mob-tier-badge[data-tier="2"] { background: var(--tp-tier-2-badge-bg); color: var(--tp-tier-2-badge-ink); border-color: var(--tp-tier-2-badge-border); }
    .pn-mob-tier-badge[data-tier="1"] { background: var(--tp-tier-1-badge-bg); color: var(--tp-tier-1-badge-ink); border-color: var(--tp-tier-1-badge-border); }
    .pn-mob-tier-badge[data-tier="ready"] { background: var(--tp-accent-soft); color: var(--tp-accent); border-color: var(--tp-accent-border); }
    .pn-mob-tier-badge.is-topic-unrated { background: var(--tp-bg-inset); color: var(--tp-ink-muted); border: 1px solid var(--tp-border); }
    .pn-mobile-card .pn-mob-note {
      margin: 0.04rem 0 0; font-size: 0.78rem; line-height: 1.48; color: var(--tp-ink-muted);
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
      overflow-wrap: anywhere;
    }
    .pn-mobile-card .pn-mob-note:empty {
      display: none;
    }
    .pn-hero-banner {
      height: 250px; padding: 1.15rem;
    }
    .pn-hero-boxart {
      width: 96px; height: 142px; margin-bottom: -8px;
    }
  }

  /* Editorial Right Stage (.pn-stage) */
  .pn-stage {
    background: var(--tp-bg-card); color: var(--tp-ink); border-radius: 20px; overflow: hidden;
    border: 1px solid var(--tp-border); box-shadow: var(--tp-shadow); display: flex; flex-direction: column;
  }
  .pn-stage-content {
    display: flex; flex-direction: column;
  }
  .pn-stage-content[hidden],
  .pn-filter-empty-state[hidden],
  .pn-filter-empty-state [hidden],
  .pn-meta-text[hidden],
  .pn-meta-dot[hidden] {
    display: none !important;
  }
  .pn-mobile-cards .pn-filter-empty-state {
    min-height: 200px; padding: 2.5rem 1.25rem;
  }
  .pn-stage.is-stage-switching {
    animation: pnStageFadeIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .pn-hero-banner {
    position: relative; overflow: hidden; min-height: 310px; background-color: #09090B;
    display: flex; align-items: flex-end; justify-content: space-between; padding: 2rem 2.25rem 1.75rem;
    color: #FFFFFF; gap: 1.5rem;
  }
  .pn-hero-bg {
    position: absolute; inset: 0; z-index: 0;
    background-size: cover; background-position: center 22%;
    pointer-events: none; transition: opacity 0.28s ease, filter 0.28s ease, transform 0.28s ease;
  }
  .pn-hero-banner[data-backdrop-mode="ambient"] .pn-hero-bg {
    background-position: center 22%; filter: blur(14px) saturate(1.3); transform: scale(1.08); opacity: 0.52;
  }
  .pn-hero-shade {
    position: absolute; inset: 0; z-index: 1;
    background: linear-gradient(180deg, rgba(9, 9, 11, 0.18) 0%, rgba(9, 9, 11, 0.78) 66%, rgba(18, 18, 22, 0.96) 100%),
                linear-gradient(90deg, rgba(9, 9, 11, 0.85) 0%, transparent 68%);
    pointer-events: none;
  }
  .pn-hero-banner[data-backdrop-mode="ambient"] .pn-hero-shade {
    background: linear-gradient(180deg, rgba(9, 9, 11, 0.14) 0%, rgba(9, 9, 11, 0.52) 64%, rgba(18, 18, 22, 0.9) 100%),
                linear-gradient(90deg, rgba(9, 9, 11, 0.64) 0%, rgba(9, 9, 11, 0.2) 58%, transparent 100%);
  }
  html[data-theme="light"] .pn-hero-banner {
    background-color: #EEF2F8; color: var(--tp-ink); border-bottom: 1px solid var(--tp-border);
  }
  html[data-theme="light"] .pn-hero-banner .pn-hero-bg { opacity: 0.44; }
  html[data-theme="light"] .pn-hero-banner[data-backdrop-mode="ambient"] .pn-hero-bg {
    filter: blur(14px) saturate(1.4); transform: scale(1.08); opacity: 0.42;
  }
  html[data-theme="light"] .pn-hero-banner .pn-hero-shade {
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.7) 62%, rgba(255, 255, 255, 0.95) 100%),
                linear-gradient(90deg, rgba(255, 255, 255, 0.86) 0%, rgba(255, 255, 255, 0.3) 56%, transparent 100%);
  }
  html[data-theme="light"] .pn-hero-banner #pn-stage-title,
  html[data-theme="light"] .pn-hero-banner .pn-stage-title {
    color: var(--tp-ink) !important; text-shadow: 0 1px 14px rgba(255, 255, 255, 0.72);
  }
  html[data-theme="light"] .pn-hero-banner .pn-hero-meta-ribbon,
  html[data-theme="light"] .pn-hero-banner .pn-meta-text {
    color: var(--tp-ink-secondary);
  }
  html[data-theme="light"] .pn-hero-banner .pn-meta-dot {
    color: var(--tp-ink-muted);
  }
  html[data-theme="light"] .pn-hero-banner .pn-meta-pill {
    background: rgba(255, 255, 255, 0.78); border-color: var(--tp-border-strong); color: var(--tp-ink);
  }
  html[data-theme="light"] .pn-hero-banner .pn-btn-glass {
    background: rgba(255, 255, 255, 0.8); border-color: var(--tp-border-strong); color: var(--tp-ink);
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
  }
  html[data-theme="light"] .pn-hero-banner .pn-btn-glass:hover {
    background: #FFFFFF; border-color: var(--tp-accent); color: var(--tp-ink);
  }
  html[data-theme="light"] .pn-hero-banner .pn-stage-collect-btn[data-collected="true"] {
    background: rgba(16, 185, 129, 0.14); border-color: rgba(5, 150, 105, 0.38); color: #047857;
  }
  html[data-theme="light"] .pn-hero-banner .pn-hero-boxart {
    box-shadow: 0 16px 36px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(15, 23, 42, 0.1);
  }
  .pn-hero-left {
    position: relative; z-index: 2; max-width: 72%; display: flex; flex-direction: column; gap: 0.65rem;
  }
  #pn-stage-title,
  .pn-hero-banner .pn-stage-title {
    font-size: 2rem; line-height: 1.2; color: #FFFFFF !important; margin: 0;
    text-shadow: 0 4px 18px rgba(0, 0, 0, 0.75); letter-spacing: -0.02em;
  }
  .pn-hero-meta-ribbon {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem;
    font-size: 0.8rem; color: rgba(244, 244, 245, 0.88);
  }
  .pn-meta-pill {
    padding: 0.14rem 0.58rem; border-radius: 999px; background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.18); color: #F4F4F5; font-size: 0.74rem; font-weight: 600;
  }
  .pn-meta-pill[hidden],
  .pn-meta-pill:empty {
    display: none !important;
  }
  .pn-meta-text {
    color: rgba(228, 228, 231, 0.9); font-weight: 500;
  }
  .pn-meta-dot {
    color: rgba(161, 161, 170, 0.65); user-select: none;
  }
  .pn-hero-actions {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-top: 0.25rem;
  }
  .pn-btn-primary {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.38rem;
    height: var(--tp-ctrl-md); padding: 0 1.05rem;
    border-radius: 999px; background: var(--tp-btn-solid-bg); border: 1px solid rgba(255, 255, 255, 0.16); color: #FFFFFF;
    font-family: inherit; font-size: 0.82rem; font-weight: 600; line-height: 1; white-space: nowrap;
    text-decoration: none; cursor: pointer; flex-shrink: 0;
    transition: all 0.16s ease; box-shadow: var(--tp-btn-solid-shadow);
  }
  .pn-btn-primary:hover {
    background: var(--tp-btn-solid-hover); color: #FFFFFF; transform: translateY(-1px);
  }
  html[data-theme="light"] .pn-btn-primary { background: #3B82F6; border-color: #60A5FA; box-shadow: 0 4px 14px rgba(59, 130, 246, 0.32); }
  html[data-theme="light"] .pn-btn-primary:hover { background: #2563EB; }
  .pn-btn-glass {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.38rem;
    height: var(--tp-ctrl-md); padding: 0 0.92rem;
    border-radius: 999px; background: rgba(20, 20, 25, 0.72); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
    border: 1px solid rgba(255, 255, 255, 0.16); color: #F4F4F5; font-family: inherit;
    font-size: 0.8rem; font-weight: 600; line-height: 1; white-space: nowrap;
    cursor: pointer; flex-shrink: 0; transition: all 0.16s ease;
  }
  .pn-btn-glass:hover {
    background: rgba(32, 32, 39, 0.88); border-color: rgba(255, 255, 255, 0.28); color: #FFFFFF; transform: translateY(-1px);
  }
  .pn-hero-actions .pn-btn-glass.tp-icon-btn {
    width: var(--tp-ctrl-md); height: var(--tp-ctrl-md); min-width: var(--tp-ctrl-md);
    border-radius: 999px !important;
  }
  .pn-hero-sources {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.45rem;
  }
  .pn-hero-sources[hidden],
  .pn-hero-sources:empty {
    display: none !important;
  }
  .pn-hero-actions .pn-source-pill {
    width: var(--tp-ctrl-md); height: var(--tp-ctrl-md);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.26), 0 0 0 1px rgba(255, 255, 255, 0.18);
  }
  .pn-hero-boxart {
    position: relative; z-index: 2; width: 138px; height: 206px; flex-shrink: 0;
    border-radius: 10px; object-fit: cover; box-shadow: 0 20px 44px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.2); margin-bottom: -10px;
  }

  /* Editorial Lead & Curation Strip */
  .pn-editorial-lead {
    padding: 1.45rem 2.25rem 0.5rem; border-bottom: none;
    display: flex; flex-direction: column; gap: 0.75rem;
  }
  .pn-editorial-lead:not(:has(.pn-editorial-quote:not(:empty), .pn-topic-note-row, .pn-tag-chip)) {
    display: none;
  }
  .pn-editorial-quote {
    position: relative;
    margin: 0.1rem 0 0.55rem;
    padding: 0.18rem 0 0.18rem 2rem;
    border: none;
    background: transparent;
    font-family: "Noto Serif SC", "Songti SC", "Source Han Serif SC", Georgia, serif;
    font-size: 1.32rem;
    font-weight: 600;
    line-height: 1.65;
    letter-spacing: 0.01em;
    color: var(--tp-ink);
  }
  .pn-editorial-quote::before {
    content: "“";
    position: absolute;
    top: 0.18rem;
    left: 0;
    font-family: Georgia, "Times New Roman", serif;
    font-size: 2.55rem;
    line-height: 1;
    color: var(--tp-accent);
    opacity: 0.45;
    pointer-events: none;
  }
  .pn-editorial-quote:empty {
    display: none;
  }
  .pn-editorial-review {
    display: flex; flex-direction: column;
  }
  .pn-editorial-review:has(.pn-editorial-body-wrap:not([hidden])) .pn-editorial-quote {
    margin-bottom: 0.45rem;
  }
  .pn-editorial-body-wrap {
    padding-left: 2.1rem; margin: 0 0 0.85rem;
    display: flex; flex-direction: column; align-items: flex-start; gap: 0.35rem;
  }
  .pn-editorial-body-wrap[hidden] {
    display: none !important;
  }
  .pn-editorial-body {
    margin: 0; max-width: 64ch;
    font-family: var(--tp-font-sans); font-size: 0.95rem; line-height: 1.72;
    color: var(--tp-ink-secondary); overflow-wrap: anywhere;
  }
  .pn-editorial-body.is-clamped {
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden;
  }
  .pn-editorial-body-wrap.is-truncated-lead:not(.is-expanded) .pn-editorial-body {
    display: none;
  }
  .tp-review-p {
    margin: 0; white-space: pre-wrap;
  }
  .tp-review-p + .tp-review-p {
    margin-top: 0.65em;
  }
  .pn-source-pill,
  .emby-pill-btn.pn-source-pill {
    display: inline-flex; align-items: center; justify-content: center;
    padding: 0; width: 30px; height: 30px; border-radius: 50% !important;
    text-decoration: none; background: transparent !important;
    border: none !important; overflow: hidden;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
    transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease; flex-shrink: 0;
  }
  .pn-source-pill:hover,
  .emby-pill-btn.pn-source-pill:hover {
    transform: translateY(-1px) scale(1.06);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
    filter: brightness(1.06);
  }
  .pn-source-icon {
    width: 100%; height: 100%; display: block; flex-shrink: 0;
  }
  .pn-curation-strip {
    display: flex; flex-direction: column; gap: 0.75rem;
  }
  .pn-curation-topics {
    display: flex; flex-direction: column; gap: 0.45rem;
  }
  .pn-topic-note-row {
    display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.45rem;
    border-left: 2px solid var(--tp-border-strong); padding: 0.2rem 0 0.2rem 0.75rem;
    font-size: 0.85rem; line-height: 1.55; color: var(--tp-ink-secondary);
  }
  .pn-topic-inline-link {
    display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 0.32rem;
    border: none; background: none; padding: 0; font: inherit; color: inherit;
    cursor: pointer; text-align: left;
  }
  .pn-topic-inline-link:hover .pn-topic-inline-title {
    color: var(--tp-accent);
  }
  .pn-topic-inline-prefix {
    font-size: 0.78rem; color: var(--tp-ink-muted);
  }
  .pn-topic-inline-title {
    color: var(--tp-ink); font-weight: 600; transition: color 0.15s ease;
  }
  .pn-topic-inline-tier {
    color: var(--tp-tier-5-ink); font-weight: 600; font-size: 0.78rem; background: none; border: none; padding: 0;
  }
  .pn-topic-inline-tier[data-tier="4"] { color: var(--tp-tier-4-ink); }
  .pn-topic-inline-tier[data-tier="3"] { color: var(--tp-tier-3-ink); }
  .pn-topic-inline-tier[data-tier="2"] { color: var(--tp-tier-2-ink); }
  .pn-topic-inline-tier[data-tier="1"] { color: var(--tp-tier-1-ink); }
  .pn-topic-inline-sep {
    color: var(--tp-ink-muted); user-select: none;
  }
  .pn-topic-inline-note {
    color: var(--tp-ink-secondary);
  }
  .pn-empty-hint {
    margin: 0; font-size: 0.78rem; color: var(--tp-ink-muted);
  }
  #pn-stage-topics:not(:has(.pn-topic-note-row)),
  #pn-stage-tags:not(:has(.pn-tag-chip)),
  .pn-curation-strip:not(:has(.pn-topic-note-row, .pn-tag-chip)) {
    display: none;
  }
  .pn-stage .timeline-list:not(:has(.timeline-node)) {
    border-left: none !important;
    padding-left: 0 !important;
  }
  .pn-editorial-grid {
    display: grid; grid-template-columns: 1fr; gap: 1.35rem;
    padding: 1.1rem 2.25rem 2rem;
  }
  .pn-editorial-sec {
    display: flex; flex-direction: column; min-width: 0;
  }
  .pn-sec-heading-row {
    display: flex; align-items: baseline; justify-content: space-between; gap: 0.75rem;
    margin: 0 0 0.65rem; padding-bottom: 0.45rem; border-bottom: 1px solid var(--tp-border);
  }
  .pn-sec-heading-row .pn-sec-heading {
    margin: 0; padding: 0; border-bottom: none;
  }
  .pn-sec-heading {
    font-family: var(--tp-font-serif); font-size: 0.94rem; font-weight: 700;
    color: var(--tp-ink-secondary); margin: 0 0 0.65rem; padding-bottom: 0.45rem;
    border-bottom: 1px solid var(--tp-border); letter-spacing: 0.02em;
  }
  .pn-stage .study-card,
  .pn-stage .timeline-node {
    background: transparent !important; border: none !important; border-bottom: 1px solid var(--tp-border) !important;
    border-radius: 0 !important; box-shadow: none !important; padding: 0.75rem 0 !important; margin-bottom: 0.5rem !important;
  }
  #pn-stage-articles {
    display: flex; flex-direction: column; gap: 0.25rem;
  }
  .pn-stage-essay-card {
    position: relative; padding: 0.75rem 0.9rem; margin: 0 -0.9rem; border-radius: 12px;
    border: 1px solid transparent; display: flex; flex-direction: column; gap: 0.32rem;
    transition: background 0.16s ease, border-color 0.16s ease;
  }
  .pn-stage-essay-card:hover {
    background: rgba(59, 130, 246, 0.06); border-color: var(--tp-border);
  }
  html[data-theme="light"] .pn-stage-essay-card:hover {
    background: rgba(15, 23, 42, 0.035); border-color: var(--tp-border);
  }
  .pn-stage-essay-head {
    display: flex; align-items: baseline; justify-content: space-between; gap: 0.85rem; min-width: 0;
  }
  .pn-stage-essay-meta {
    display: inline-flex; align-items: center; gap: 0.35rem; flex-shrink: 0; white-space: nowrap;
    font-family: var(--tp-font-mono); font-size: 0.72rem; font-variant-numeric: tabular-nums; color: var(--tp-ink-muted);
  }
  .pn-stage-essay-title {
    margin: 0; font-size: 0.96rem; font-weight: 700; line-height: 1.42; min-width: 0; flex: 1;
  }
  .pn-stage-essay-title a {
    color: var(--tp-ink); text-decoration: none; transition: color 0.15s ease;
  }
  .pn-stage-essay-title a::after {
    content: ""; position: absolute; inset: 0; border-radius: inherit;
  }
  .pn-stage-essay-card:hover .pn-stage-essay-title a {
    color: var(--tp-accent);
  }
  .pn-stage-essay-summary {
    margin: 0; font-size: 0.84rem; line-height: 1.58; color: var(--tp-ink-secondary);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .pn-stage-essay-ext {
    position: relative; z-index: 2; align-self: flex-start; margin-top: 0.1rem;
    font-size: 0.76rem; font-weight: 600; color: var(--tp-ink-muted); text-decoration: none;
  }
  .pn-stage-essay-ext:hover {
    color: var(--tp-accent);
  }
`;
