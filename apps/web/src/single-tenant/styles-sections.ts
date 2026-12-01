export const SECTIONS_CSS = `
  /* Profile (Me) */
  .profile-header {
    display: grid; grid-template-columns: minmax(276px, 340px) minmax(0, 1fr); gap: 0; align-items: stretch;
    padding: 1.5rem 1.75rem; margin-bottom: 2.25rem;
    background: var(--tp-bg-elevated); border: 1px solid var(--tp-border); border-radius: 18px;
  }
  .identity-col {
    display: flex; flex-direction: column; justify-content: flex-start; gap: 0.85rem;
    padding-right: 1.55rem; border-right: 1px solid var(--tp-border); min-width: 0;
  }
  .identity-row { display: flex; align-items: center; gap: 0.9rem; min-width: 0; }
  .avatar-ring {
    width: 58px; height: 58px; flex-shrink: 0; border-radius: 50%; overflow: hidden;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border-strong);
  }
  .avatar { width: 100%; height: 100%; display: block; object-fit: cover; border-radius: 50%; }
  .avatar.avatar-fallback {
    display: flex; align-items: center; justify-content: center;
    background: #232833; color: #F2F4F7; font-size: 1.25rem; font-weight: 700;
  }
  html[data-theme="light"] .avatar.avatar-fallback { background: #242933; color: #FFFFFF; }
  .identity-copy { min-width: 0; flex: 1; }
  .identity-name-line { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.45rem; }
  .identity-name-line h1 { font-size: 1.56rem; font-weight: 700; letter-spacing: -0.025em; line-height: 1.25; }
  .handle { font-family: var(--tp-font-mono); font-size: 0.78rem; color: var(--tp-ink-muted); }
  .profile-blog-link {
    display: inline-flex; align-items: center; gap: 0.3rem; margin-top: 0.22rem;
    font-size: 0.79rem; font-weight: 500; color: var(--tp-accent); max-width: 100%;
  }
  .profile-blog-link span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .profile-blog-link:hover { color: var(--tp-accent-hover); }
  .profile-bio { font-size: 0.86rem; line-height: 1.62; color: var(--tp-ink-secondary); }
  .identity-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; margin-top: auto; }
  .activity-pill {
    display: inline-flex; align-items: center; gap: 0.38rem; padding: 0.24rem 0.65rem; border-radius: 999px;
    font-size: 0.74rem; font-weight: 600; background: var(--tp-bg-inset);
    border: 1px solid var(--tp-border); color: var(--tp-ink-secondary);
  }
  .activity-pill svg { color: var(--tp-emerald); flex-shrink: 0; }

  .about-col {
    display: flex; flex-direction: column; justify-content: flex-start; gap: 0.78rem;
    padding-left: 1.55rem; min-width: 0; background: transparent; border: none;
  }
  .about-meta-row {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.5rem; min-height: 30px;
  }
  .about-stats {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.38rem;
    font-size: 0.78rem; color: var(--tp-ink-muted); font-variant-numeric: tabular-nums;
  }
  .about-stats strong { color: var(--tp-ink); font-weight: 650; }
  .about-prose { font-size: 0.91rem; line-height: 1.74; color: var(--tp-ink-secondary); }
  .about-prose p + p { margin-top: 0.75rem; }
  .about-topics { display: flex; flex-wrap: wrap; align-items: center; gap: 0.42rem; margin-top: auto; padding-top: 0.2rem; }
  .topic-chip {
    display: inline-flex; align-items: center; padding: 0.18rem 0.6rem; border-radius: 7px;
    font-size: 0.74rem; font-weight: 500; color: var(--tp-ink-secondary);
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border);
    transition: color 0.14s ease, border-color 0.14s ease, background 0.14s ease;
  }
  .topic-chip:hover { color: var(--tp-ink); border-color: var(--tp-border-strong); background: var(--tp-bg); }

  /* Signature Showcase & 3:7 Home Split */
  .signature-section { margin: 0 0 2.5rem; }
  .posters { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 1.15rem; }
  .poster-card { margin: 0; min-width: 0; display: flex; flex-direction: column; }
  .poster-frame {
    display: block; position: relative; aspect-ratio: 2 / 3; border-radius: 10px; overflow: hidden;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border);
    transition: border-color 0.18s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .poster-card:hover .poster-frame { border-color: var(--tp-border-strong); transform: translateY(-2px); }
  .poster-img { width: 100%; height: 100%; display: block; object-fit: cover; }
  .poster-meta { margin-top: 0.52rem; display: flex; flex-direction: column; gap: 0.2rem; min-width: 0; }
  .poster-title {
    font-size: 0.85rem; font-weight: 600; line-height: 1.38; color: var(--tp-ink);
    overflow-wrap: anywhere; transition: color 0.14s ease;
  }
  a.poster-title:hover { color: var(--tp-accent); }
  .poster-note {
    font-size: 0.75rem; line-height: 1.48; color: var(--tp-ink-secondary);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }

  .recent-split { display: grid; grid-template-columns: 3fr 7fr; gap: 2.5rem; align-items: start; }
  .footprints-col, .articles-col { min-width: 0; }
  .timeline-rail {
    position: relative; margin-left: 0.35rem; padding-left: 1.25rem;
    border-left: 1px solid var(--tp-border-strong); display: flex; flex-direction: column; gap: 1.25rem;
  }
  .timeline-entry { position: relative; padding: 0.05rem 0 0.15rem; }
  .timeline-entry::before {
    content: ""; position: absolute; left: -1.53rem; top: 0.34rem; width: 8px; height: 8px;
    border-radius: 50%; background: var(--tp-ink-muted); border: 2px solid var(--tp-bg);
  }
  .timeline-entry:first-child::before { background: var(--tp-accent); }
  .timeline-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 0.42rem; font-size: 0.74rem; color: var(--tp-ink-muted); margin-bottom: 0.22rem; }
  .timeline-status { font-size: 0.74rem; color: var(--tp-ink-secondary); }
  .timeline-work { display: inline-block; font-size: 0.9rem; font-weight: 650; color: var(--tp-ink); margin-bottom: 0.2rem; transition: color 0.14s ease; }
  .timeline-work:hover { color: var(--tp-accent); }
  .timeline-note {
    font-size: 0.84rem; line-height: 1.58; color: var(--tp-ink-secondary);
    display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
  }

  .editorial-article-list { display: flex; flex-direction: column; }
  .editorial-row { display: block; padding: 1.05rem 0; border-bottom: 1px solid var(--tp-border); }
  .editorial-row:first-child { padding-top: 0.2rem; }
  .editorial-row:last-child { border-bottom: none; }
  .editorial-row.has-cover { display: grid; grid-template-columns: minmax(0, 1fr) 56px; gap: 1.1rem; align-items: start; }
  .editorial-row-body { min-width: 0; display: flex; flex-direction: column; gap: 0.34rem; }
  .editorial-row-title { font-size: 0.98rem; font-weight: 650; line-height: 1.42; letter-spacing: -0.015em; }
  .editorial-row-title a { color: var(--tp-ink); }
  .editorial-row-title a:hover { color: var(--tp-accent); }
  .editorial-row-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; font-size: 0.75rem; color: var(--tp-ink-muted); }
  .editorial-work-tag { color: var(--tp-ink-secondary); font-weight: 500; }
  .editorial-row-excerpt {
    font-size: 0.86rem; line-height: 1.62; color: var(--tp-ink-secondary);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .editorial-mini-cover {
    display: block; width: 56px; aspect-ratio: 2 / 3; border-radius: 7px; overflow: hidden;
    border: 1px solid var(--tp-border); background: var(--tp-bg-inset); flex-shrink: 0;
  }
  .editorial-mini-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }

  /* Library */
  .library-head {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.9rem 1.25rem; padding-bottom: 1.15rem; margin-bottom: 1.85rem; border-bottom: 1px solid var(--tp-border);
  }
  .library-title-group { display: inline-flex; align-items: baseline; gap: 0.6rem; }
  .library-title-group h1 { font-size: 1.6rem; font-weight: 700; letter-spacing: -0.03em; }
  .category-filter-bar {
    display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.22rem;
    padding: 3px; border-radius: 10px; background: var(--tp-bg-inset); border: 1px solid var(--tp-border);
  }
  .filter-pill {
    height: 30px; padding: 0 0.78rem; border: 1px solid transparent; border-radius: 7px;
    background: transparent; color: var(--tp-ink-secondary); font-size: 0.8rem; font-weight: 500;
    transition: color 0.14s ease, background 0.14s ease, border-color 0.14s ease;
  }
  .filter-pill:hover { color: var(--tp-ink); }
  .filter-pill.is-active, .filter-pill[aria-pressed="true"] {
    background: #232833; color: var(--tp-ink); border-color: var(--tp-border-strong); font-weight: 650;
  }
  html[data-theme="light"] .filter-pill.is-active,
  html[data-theme="light"] .filter-pill[aria-pressed="true"] {
    background: #FFFFFF; color: var(--tp-ink); border-color: rgba(18, 20, 24, 0.12);
    box-shadow: 0 1px 2px rgba(18, 20, 24, 0.06);
  }

  .library-group { margin-bottom: 2.5rem; }
  .library-group[hidden], .tp-work-card[hidden], .library-filter-empty[hidden], .theme-work-item[hidden], .theme-list-block[hidden], [data-theme-lists][hidden], .tag-group[hidden], [data-work-tags][hidden] { display: none !important; }
  .library-group-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; padding-bottom: 0.55rem; border-bottom: 1px solid var(--tp-border); }
  .library-group-title-wrap { display: inline-flex; align-items: center; gap: 0.55rem; }
  .library-group-title-wrap h2 { font-size: 1.04rem; font-weight: 700; letter-spacing: -0.015em; }
  .tier-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--tp-ink-muted); flex-shrink: 0; }
  .tier-dot[data-tier="5"] { background: var(--tp-rose-ink); }
  .tier-dot[data-tier="4"] { background: var(--tp-amber); }
  .tier-dot[data-tier="3"] { background: var(--tp-emerald); }
  .tier-dot[data-tier="ready"] { background: var(--tp-accent); }

  .library-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.5rem 1.2rem; }
  touched-work-card.tp-work-card { display: flex; flex-direction: column; gap: 0.58rem; min-width: 0; background: transparent; border: none; padding: 0; margin: 0; }
  .wc-cover-wrap {
    display: block; width: 100%; aspect-ratio: 2 / 3; border-radius: 10px; overflow: hidden;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border); flex-shrink: 0;
    transition: border-color 0.18s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .tp-work-card:not(.is-horizontal):hover .wc-cover-wrap { border-color: var(--tp-border-strong); transform: translateY(-2px); }
  .wc-cover { width: 100%; height: 100%; display: block; object-fit: cover; }
  .wc-body { display: flex; flex-direction: column; gap: 0.32rem; min-width: 0; }
  .wc-title { font-size: 0.91rem; font-weight: 650; line-height: 1.38; color: var(--tp-ink); overflow-wrap: anywhere; }
  .wc-title-link { color: var(--tp-ink); }
  .wc-title-link:hover { color: var(--tp-accent); }
  .wc-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 0.32rem 0.5rem; font-size: 0.74rem; color: var(--tp-ink-muted); }
  .wc-status { color: var(--tp-ink-secondary); }
  .wc-date { white-space: nowrap; color: var(--tp-ink-muted); }
  .wc-note {
    font-size: 0.78rem; line-height: 1.52; color: var(--tp-ink-secondary);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }

  touched-work-card.tp-work-card.is-horizontal {
    display: grid; grid-template-columns: 60px minmax(0, 1fr); gap: 0.95rem; align-items: start;
    padding: 0.85rem 0.95rem; border-radius: 12px; background: var(--tp-bg-inset);
    border: 1px solid var(--tp-border); transition: border-color 0.16s ease;
  }
  touched-work-card.tp-work-card.is-horizontal:hover { border-color: var(--tp-border-strong); }
  .tp-work-card.is-horizontal .wc-cover-wrap { width: 60px; border-radius: 7px; }
  .tp-work-card.is-horizontal .wc-title { font-size: 0.94rem; }

  /* Theme Lists, Tags & Archive */
  .library-block { margin-top: 3rem; }
  .library-block:empty { display: none; margin: 0; }
  .theme-lists-stack { display: flex; flex-direction: column; gap: 2rem; }
  .theme-list-block { padding-bottom: 1.85rem; border-bottom: 1px solid var(--tp-border); }
  .theme-list-block:last-child { border-bottom: none; padding-bottom: 0; }
  .theme-list-head { margin-bottom: 1rem; }
  .theme-list-title-row { display: flex; align-items: center; gap: 0.55rem; }
  .theme-list-title-row h3 { font-size: 1.04rem; font-weight: 700; color: var(--tp-ink); letter-spacing: -0.015em; }
  .theme-list-desc { margin-top: 0.35rem; font-size: 0.86rem; line-height: 1.6; color: var(--tp-ink-secondary); }
  .theme-items-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.95rem; }
  .theme-work-item { display: flex; flex-direction: column; gap: 0.45rem; min-width: 0; }
  .theme-item-foot { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.5rem; padding: 0 0.25rem; }
  .theme-context-note { font-size: 0.82rem; line-height: 1.55; color: var(--tp-ink-secondary); flex: 1; min-width: 140px; }

  .tag-groups-stack { display: flex; flex-direction: column; }
  .tag-group { border-bottom: 1px solid var(--tp-border); }
  .tag-group-summary {
    display: flex; align-items: center; gap: 0.5rem; padding: 0.85rem 0.25rem;
    cursor: pointer; list-style: none; user-select: none; color: var(--tp-ink); font-weight: 600; font-size: 0.92rem;
  }
  .tag-group-summary::-webkit-details-marker { display: none; }
  .tag-chevron { color: var(--tp-ink-muted); transition: transform 0.16s ease; flex-shrink: 0; }
  .tag-group[open] > .tag-group-summary .tag-chevron { transform: rotate(90deg); color: var(--tp-ink); }
  .tag-group-body { padding: 0.45rem 0 1.35rem; }

  [data-inbox-group] { margin-top: 3rem; border-top: 1px solid var(--tp-border); }
  [data-inbox-group] > summary {
    display: inline-flex; align-items: center; gap: 0.45rem; padding: 1rem 0;
    cursor: pointer; color: var(--tp-ink-muted); font-size: 0.86rem; font-weight: 600; transition: color 0.14s ease;
  }
  [data-inbox-group] > summary:hover { color: var(--tp-ink); }
  .archive-body { padding-bottom: 1.5rem; }

  /* Blog Stream */
  .blog-head-row {
    display: flex; align-items: center; justify-content: space-between; gap: 1rem;
    padding-bottom: 1.15rem; margin-bottom: 1.65rem; border-bottom: 1px solid var(--tp-border);
  }
  .blog-title-group { display: inline-flex; align-items: baseline; gap: 0.6rem; }
  .blog-title-group h1 { font-size: 1.6rem; font-weight: 700; letter-spacing: -0.03em; }
  .blog-layout { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 2.5rem; align-items: start; }
  .blog-time-rail {
    position: sticky; top: 82px; display: flex; flex-direction: column; gap: 0.2rem;
    padding: 0.75rem; border-radius: 14px; background: var(--tp-bg-elevated); border: 1px solid var(--tp-border);
  }
  .time-year-group { margin-top: 0.2rem; }
  .time-months-list {
    display: flex; flex-direction: column; gap: 0.1rem;
    margin-left: 0.65rem; padding-left: 0.55rem; border-left: 1px solid var(--tp-border);
  }
  .time-link {
    display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
    padding: 0.36rem 0.55rem; border-radius: 8px; font-size: 0.82rem; color: var(--tp-ink-secondary);
    transition: background 0.14s ease, color 0.14s ease;
  }
  .time-link:hover, .time-link.is-active { background: var(--tp-bg-inset); color: var(--tp-ink); }
  .time-link.is-active { font-weight: 650; }
  .blog-main-col { min-width: 0; }

  .blog-search-bar {
    display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1.25rem;
    padding: 0.32rem 0.38rem 0.32rem 0.85rem; border-radius: 11px;
    background: var(--tp-bg-elevated); border: 1px solid var(--tp-border);
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .blog-search-bar:focus-within { border-color: var(--tp-border-strong); box-shadow: 0 0 0 3px var(--tp-accent-soft); }
  .blog-search-icon { display: inline-flex; align-items: center; color: var(--tp-ink-muted); flex-shrink: 0; }
  .blog-search-bar input[type="search"] { flex: 1; min-width: 0; height: 34px; border: none; background: transparent; color: var(--tp-ink); font-size: 0.88rem; outline: none; }
  .blog-search-bar input[type="search"]::placeholder { color: var(--tp-ink-muted); }
  .blog-search-clear { width: 28px; height: 28px; border-radius: 7px; display: inline-flex; align-items: center; justify-content: center; color: var(--tp-ink-muted); flex-shrink: 0; }
  .blog-search-clear:hover { color: var(--tp-ink); background: var(--tp-bg-inset); }
  .blog-search-submit {
    height: 32px; padding: 0 0.85rem; border-radius: 8px; border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset); color: var(--tp-ink-secondary); font-size: 0.8rem; font-weight: 600; flex-shrink: 0;
    transition: color 0.14s ease, border-color 0.14s ease, background 0.14s ease;
  }
  .blog-search-submit:hover { color: var(--tp-ink); border-color: var(--tp-border-strong); background: var(--tp-bg); }

  .blog-stream-list { display: flex; flex-direction: column; }
  .blog-stream-item { padding: 1.45rem 0; border-bottom: 1px solid var(--tp-border); }
  .blog-stream-item:first-child { padding-top: 0.4rem; }
  .stream-item-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 0.42rem; font-size: 0.76rem; color: var(--tp-ink-muted); margin-bottom: 0.45rem; }
  .stream-work-chip {
    font-size: 0.72rem; font-weight: 500; padding: 0.08rem 0.46rem; border-radius: 5px;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border); color: var(--tp-ink-secondary);
  }
  .stream-item-title { font-size: 1.24rem; font-weight: 700; line-height: 1.38; letter-spacing: -0.02em; margin-bottom: 0.6rem; }
  .stream-item-title a { color: var(--tp-ink); }
  .stream-item-title a:hover { color: var(--tp-accent); }
  .stream-prose { font-size: 0.93rem; line-height: 1.76; color: var(--tp-ink-secondary); overflow-wrap: anywhere; }
  .stream-prose p { margin: 0.8em 0; }
  .stream-prose p:first-child { margin-top: 0; }
  .stream-prose h2 { font-size: 1.04rem; font-weight: 700; line-height: 1.45; color: var(--tp-ink); margin: 1.25rem 0 0.5rem; }
  .stream-prose h3 { font-size: 0.96rem; font-weight: 650; line-height: 1.45; color: var(--tp-ink); margin: 1.05rem 0 0.4rem; }
  .stream-prose blockquote { margin: 1.05rem 0; padding: 0.25rem 0 0.25rem 1.05rem; border-left: 1px solid var(--tp-accent); color: var(--tp-ink-secondary); }
  .stream-prose ul, .stream-prose ol { margin: 0.85rem 0; padding-left: 1.35rem; }
  .stream-prose li { margin: 0.28rem 0; }
  .stream-prose code { font-family: var(--tp-font-mono); font-size: 0.86em; padding: 0.1rem 0.34rem; border-radius: 5px; background: var(--tp-bg-inset); border: 1px solid var(--tp-border); }
  .stream-linked-works { display: flex; flex-direction: column; gap: 0.75rem; margin-top: 1rem; }
  .blog-empty-state { padding: 3rem 1rem; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 0.75rem; }
  .reset-filter-link {
    display: inline-flex; align-items: center; height: 34px; padding: 0 0.9rem; border-radius: 8px;
    border: 1px solid var(--tp-border-strong); background: var(--tp-bg-elevated); color: var(--tp-ink); font-size: 0.82rem; font-weight: 600;
  }

  .blog-pagination {
    display: flex; align-items: center; justify-content: space-between; gap: 0.85rem; flex-wrap: wrap;
    margin-top: 1.5rem; padding-top: 1.1rem; font-size: 0.8rem; color: var(--tp-ink-muted);
  }
  .blog-page-links { display: flex; align-items: center; gap: 0.3rem; flex-wrap: wrap; }
  .blog-page-links a {
    display: inline-flex; align-items: center; justify-content: center; min-width: 32px; height: 32px;
    padding: 0 0.55rem; border-radius: 8px; border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset); color: var(--tp-ink-secondary); font-weight: 600; font-variant-numeric: tabular-nums;
  }
  .blog-page-links a:hover, .blog-page-links a[aria-current="page"] { border-color: var(--tp-border-strong); color: var(--tp-ink); background: var(--tp-bg-elevated); }

  /* Post Reader & Comments */
  .post-reader-shell { max-width: 1020px; margin: 0 auto; }
  .post-back-bar { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.65rem; }
  .post-reader-layout { display: grid; grid-template-columns: minmax(0, 740px) 220px; gap: 2.75rem; align-items: start; justify-content: space-between; }
  .post-article { min-width: 0; }
  .post-header { padding-bottom: 1.5rem; margin-bottom: 2rem; border-bottom: 1px solid var(--tp-border); }
  .post-title { font-size: 1.95rem; font-weight: 750; line-height: 1.3; letter-spacing: -0.03em; margin-bottom: 0.85rem; }
  .post-byline { display: flex; flex-wrap: wrap; align-items: center; gap: 0.48rem; font-size: 0.82rem; color: var(--tp-ink-muted); }
  .post-author { color: var(--tp-ink-secondary); font-weight: 600; }

  .post-prose { font-size: 1.03rem; line-height: 1.9; color: var(--tp-ink); overflow-wrap: anywhere; }
  .post-prose p { margin: 1.3em 0; }
  .post-prose p:first-child { margin-top: 0; }
  .post-prose h2 { font-size: 1.35rem; font-weight: 700; line-height: 1.45; letter-spacing: -0.02em; margin: 2.35rem 0 0.85rem; }
  .post-prose h3 { font-size: 1.12rem; font-weight: 700; line-height: 1.5; margin: 1.85rem 0 0.65rem; }
  .post-prose blockquote { margin: 1.75rem 0; padding: 0.35rem 0 0.35rem 1.25rem; border-left: 1px solid var(--tp-accent); color: var(--tp-ink-secondary); font-size: 1.02rem; }
  .post-prose blockquote p { margin: 0.5em 0; }
  .post-prose ul, .post-prose ol { margin: 1.2rem 0; padding-left: 1.45rem; }
  .post-prose li { margin: 0.38rem 0; }
  .post-prose code { font-family: var(--tp-font-mono); font-size: 0.87em; padding: 0.14rem 0.38rem; border-radius: 5px; background: var(--tp-bg-inset); border: 1px solid var(--tp-border); }
  .post-prose pre { margin: 1.5rem 0; padding: 1rem 1.15rem; border-radius: 12px; overflow-x: auto; background: var(--tp-bg-inset); border: 1px solid var(--tp-border); font-family: var(--tp-font-mono); font-size: 0.86rem; line-height: 1.7; }
  .post-prose pre code { padding: 0; border: none; background: transparent; font-size: inherit; }
  .post-prose hr { border: 0; border-top: 1px solid var(--tp-border); margin: 2.2rem 0; }
  .post-prose img { max-width: 100%; height: auto; border-radius: 10px; border: 1px solid var(--tp-border); }
  .post-prose a { text-decoration: underline; text-decoration-color: var(--tp-border-strong); text-underline-offset: 0.22em; }
  .post-prose a:hover { text-decoration-color: var(--tp-accent); }
  .essay-work-card { margin: 1.5rem 0; }
  .post-linked-works { display: flex; flex-direction: column; gap: 0.85rem; margin-top: 2rem; }
  .post-toc-anchor { display: block; height: 0; scroll-margin-top: 84px; pointer-events: none; }

  .post-toc {
    position: sticky; top: 82px; padding: 0.95rem 1rem; border-radius: 14px;
    background: var(--tp-bg-elevated); border: 1px solid var(--tp-border); max-height: calc(100vh - 110px); overflow-y: auto;
  }
  .post-toc-head { padding-bottom: 0.55rem; margin-bottom: 0.65rem; border-bottom: 1px solid var(--tp-border); }
  .post-toc-toggle { display: none; }
  .post-toc-title { display: inline-flex; align-items: center; gap: 0.42rem; font-size: 0.78rem; font-weight: 700; color: var(--tp-ink-secondary); }
  .post-toc-list { list-style: none; margin: 0; padding: 0 0 0 0.55rem; border-left: 1px solid var(--tp-border); display: flex; flex-direction: column; gap: 0.22rem; }
  .post-toc-item.is-level-3 { padding-left: 0.65rem; }
  .post-toc-link { display: block; padding: 0.24rem 0.5rem; border-radius: 7px; font-size: 0.8rem; line-height: 1.45; color: var(--tp-ink-secondary); overflow-wrap: anywhere; transition: color 0.14s ease, background 0.14s ease; }
  .post-toc-link:hover { color: var(--tp-ink); background: var(--tp-bg-inset); }
  .post-toc-link.is-active { color: var(--tp-accent); background: var(--tp-accent-soft); font-weight: 600; }

  .post-comments { margin-top: 2.75rem; padding-top: 2rem; border-top: 1px solid var(--tp-border); }
  .comments-head { margin-bottom: 1rem; }
  .post-comments h3 { font-size: 1.04rem; font-weight: 700; color: var(--tp-ink); }
  .post-comments h3 > span { color: var(--tp-ink-muted); font-size: 0.86rem; font-weight: 500; margin-left: 0.2rem; }
  .comment-quiet-note { font-size: 0.84rem; color: var(--tp-ink-muted); }
  .comments-list { display: flex; flex-direction: column; }
  .comment-item { padding: 1rem 0; border-bottom: 1px solid var(--tp-border); }
  .comment-item:last-child { border-bottom: none; }
  .comment-meta { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; font-size: 0.82rem; margin-bottom: 0.45rem; }
  .comment-author-wrap { display: inline-flex; align-items: center; gap: 0.55rem; }
  .comment-avatar {
    width: 28px; height: 28px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
    background: #2C3545; color: #F2F4F7; font-size: 0.74rem; font-weight: 700; flex-shrink: 0;
  }
  html[data-theme="light"] .comment-avatar { background: #242933; color: #FFFFFF; }
  .comment-meta a { color: var(--tp-ink); }
  .comment-meta a:hover { color: var(--tp-accent); }
  .comment-prose { font-size: 0.91rem; line-height: 1.68; color: var(--tp-ink); padding-left: 2.3rem; overflow-wrap: anywhere; }
  .comment-prose code { font-family: var(--tp-font-mono); font-size: 0.88em; padding: 0.1rem 0.35rem; border-radius: 4px; background: var(--tp-bg-inset); border: 1px solid var(--tp-border); }
  .comment-mention { color: var(--tp-accent); font-weight: 600; background: var(--tp-accent-soft); padding: 0.04rem 0.32rem; border-radius: 5px; }
  .comment-reply-form { display: flex; flex-direction: column; gap: 0.75rem; margin-top: 1.35rem; }
  .comment-reply-form textarea {
    width: 100%; min-height: 92px; resize: vertical; padding: 0.8rem 0.95rem;
    border-radius: 12px; border: 1px solid var(--tp-border-strong); background: var(--tp-bg-elevated);
    color: var(--tp-ink); font-size: 0.88rem; line-height: 1.65;
  }
  .comment-reply-form textarea::placeholder { color: var(--tp-ink-muted); }
  .comment-reply-form textarea:focus-visible { outline: none; border-color: var(--tp-accent); box-shadow: 0 0 0 3px var(--tp-accent-soft); }
  .comment-form-foot { display: flex; justify-content: flex-end; }

  /* Responsive */
  @media (max-width: 1024px) {
    .posters { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .library-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }
  @media (max-width: 960px) {
    .profile-header { grid-template-columns: minmax(0, 1fr); gap: 1.15rem; padding: 1.25rem; }
    .identity-col { padding-right: 0; border-right: none; border-bottom: 1px solid var(--tp-border); padding-bottom: 1rem; }
    .about-col { padding-left: 0; }
    .recent-split { grid-template-columns: minmax(0, 1fr); gap: 2rem; }
    .post-reader-layout { grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
    .post-toc { position: static; order: -1; max-height: none; padding: 0; overflow: hidden; }
    .post-toc-head { display: none; }
    .post-toc-toggle {
      width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
      padding: 0.68rem 0.9rem; border: none; background: transparent; color: var(--tp-ink); text-align: left;
    }
    .post-toc.is-open .post-toc-toggle .tag-chevron { transform: rotate(90deg); color: var(--tp-ink); }
    .post-toc-list {
      display: none; flex-direction: column; gap: 0.22rem;
      margin: 0 0.9rem 0.8rem; padding: 0.55rem 0 0 0.6rem;
      border-top: 1px solid var(--tp-border); border-left: 1px solid var(--tp-border);
    }
    .post-toc.is-open .post-toc-list { display: flex; }
    .post-toc-item.is-level-3 { padding-left: 0.65rem; }
    .post-toc-link { white-space: normal; overflow-wrap: anywhere; padding: 0.3rem 0.5rem; }
    .theme-items-grid { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 768px) {
    .profile-header { padding: 1.05rem 1.1rem; gap: 0.9rem; margin-bottom: 1.65rem; border-radius: 16px; }
    .avatar-ring { width: 48px; height: 48px; }
    .identity-name-line h1 { font-size: 1.42rem; }
    .signature-section { margin-bottom: 1.85rem; }
    .posters { display: flex; flex-wrap: nowrap; overflow-x: auto; gap: 0.8rem; padding-bottom: 0.35rem; scroll-snap-type: x mandatory; scrollbar-width: none; }
    .posters::-webkit-scrollbar { display: none; }
    .posters > .poster-card { flex: 0 0 124px; width: 124px; scroll-snap-align: start; }
    .poster-title { font-size: 0.8rem; }
    .poster-note { font-size: 0.72rem; }

    .library-head { flex-direction: column; align-items: stretch; gap: 0.75rem; margin-bottom: 1.35rem; }
    .category-filter-bar { width: 100%; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); }
    .filter-pill { padding: 0 0.25rem; font-size: 0.78rem; text-align: center; }
    .library-grid { display: flex; flex-direction: column; gap: 0; }
    .library-grid > touched-work-card.tp-work-card {
      display: grid; grid-template-columns: 54px minmax(0, 1fr); gap: 0.85rem; align-items: start;
      padding: 0.88rem 0; border-bottom: 1px solid var(--tp-border); border-radius: 0;
    }
    .library-grid > touched-work-card.tp-work-card:last-child { border-bottom: none; }
    .library-grid .wc-cover-wrap { width: 54px; border-radius: 6px; }
    .library-grid .wc-title { font-size: 0.96rem; line-height: 1.38; }
    .library-grid .wc-meta { gap: 0.32rem 0.5rem; }
    .library-grid .wc-note, .theme-work-item .wc-note {
      font-size: 0.82rem; display: block; -webkit-line-clamp: unset; overflow: visible;
    }
    .theme-work-item > touched-work-card.tp-work-card.is-horizontal { background: transparent; border: none; border-radius: 0; padding: 0.8rem 0 0.3rem; }
    .theme-work-item { padding-bottom: 0.8rem; border-bottom: 1px solid var(--tp-border); }
    .theme-work-item:last-child { border-bottom: none; }

    .blog-layout { grid-template-columns: minmax(0, 1fr); gap: 1.15rem; }
    .blog-time-rail { position: static; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 0.3rem; padding: 0.5rem; }
    .time-year-group { display: contents; }
    .time-months-list { display: contents; margin: 0; padding: 0; border: none; }
    .time-link { white-space: nowrap; flex-shrink: 0; }
    .post-title { font-size: 1.52rem; }
    .post-prose { font-size: 0.98rem; line-height: 1.85; }
    .comment-prose { padding-left: 0; }
  }
`;
