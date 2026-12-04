import { SECTIONS_CSS } from './styles-sections.js';

const BASE_STYLES = `
  :root {
    --tp-bg: #0D0F12;
    --tp-bg-elevated: #15181E;
    --tp-bg-solid: #15181E;
    --tp-bg-inset: #111419;
    --tp-surface-popover: rgba(24, 28, 36, 0.96);
    --tp-surface-glass: rgba(16, 19, 24, 0.84);
    --tp-ink: #F2F4F7;
    --tp-ink-secondary: #B4BDCB;
    --tp-ink-muted: #8692A6;
    --tp-accent: #7DA6E8;
    --tp-accent-hover: #A3C1F2;
    --tp-accent-soft: rgba(125, 166, 232, 0.12);
    --tp-rose-bg: rgba(212, 92, 114, 0.14);
    --tp-rose-ink: #E58A9B;
    --tp-amber: #D9A760;
    --tp-amber-soft: rgba(217, 167, 96, 0.14);
    --tp-emerald: #67B894;
    --tp-emerald-soft: rgba(103, 184, 148, 0.14);
    --tp-border: rgba(255, 255, 255, 0.08);
    --tp-border-strong: rgba(255, 255, 255, 0.14);
    --tp-shadow: none;
    --tp-shadow-overlay: 0 16px 40px -10px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.06);
    --tp-width: 1180px;
    --tp-font-sans: "PingFang SC", "PingFang TC", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Pretendard", "Apple SD Gothic Neo", "Noto Sans SC", "Noto Sans TC", "Noto Sans JP", "Noto Sans KR", -apple-system, BlinkMacSystemFont, "Yu Gothic", "Malgun Gothic", "Microsoft YaHei", sans-serif;
    --tp-font-mono: "JetBrains Mono", "SFMono-Regular", Consolas, monospace;
    color-scheme: dark;
  }

  html[data-theme="light"] {
    --tp-bg: #FAF9F6;
    --tp-bg-elevated: #FFFFFF;
    --tp-bg-solid: #FFFFFF;
    --tp-bg-inset: #F2F0EC;
    --tp-surface-popover: #FFFFFF;
    --tp-surface-glass: rgba(250, 249, 246, 0.88);
    --tp-ink: #16181D;
    --tp-ink-secondary: #4B5260;
    --tp-ink-muted: #6C7484;
    --tp-accent: #2D5A9E;
    --tp-accent-hover: #20447B;
    --tp-accent-soft: rgba(45, 90, 158, 0.09);
    --tp-rose-bg: rgba(168, 52, 74, 0.09);
    --tp-rose-ink: #A8344A;
    --tp-amber: #9E6822;
    --tp-amber-soft: rgba(158, 104, 34, 0.1);
    --tp-emerald: #267857;
    --tp-emerald-soft: rgba(38, 120, 87, 0.1);
    --tp-border: rgba(18, 20, 24, 0.09);
    --tp-border-strong: rgba(18, 20, 24, 0.16);
    --tp-shadow: none;
    --tp-shadow-overlay: 0 14px 36px -10px rgba(18, 20, 24, 0.14), 0 2px 8px rgba(18, 20, 24, 0.05);
    color-scheme: only light;
  }

  *, *::before, *::after { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  ::selection { background: var(--tp-accent-soft); color: var(--tp-ink); }
  body {
    margin: 0; background-color: var(--tp-bg); color: var(--tp-ink);
    font-family: var(--tp-font-sans); font-size: 15px; line-height: 1.65;
    font-variant-numeric: tabular-nums; text-rendering: optimizeLegibility;
    -webkit-font-smoothing: antialiased; caret-color: var(--tp-accent);
    min-height: 100vh; display: flex; flex-direction: column;
    transition: background-color 0.2s ease, color 0.2s ease;
  }

  *::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  *::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--tp-ink-muted) 32%, transparent); border-radius: 999px; }
  *::-webkit-scrollbar-thumb:hover { background: color-mix(in srgb, var(--tp-ink-secondary) 56%, transparent); }
  @supports not selector(::-webkit-scrollbar) {
    * { scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--tp-ink-muted) 32%, transparent) transparent; }
  }

  :lang(ko) { word-break: keep-all; overflow-wrap: break-word; }
  :lang(ja), :lang(zh) { line-break: strict; font-feature-settings: "palt" 1; }
  a { color: var(--tp-accent); text-decoration: none; text-underline-offset: 0.22em; transition: color 0.15s ease; }
  a:hover { color: var(--tp-accent-hover); }
  button, input, textarea { font: inherit; color: inherit; }
  button { cursor: pointer; }
  input[type="search"]::-webkit-search-cancel-button,
  input[type="search"]::-webkit-search-decoration,
  input[type="search"]::-webkit-search-results-button,
  input[type="search"]::-webkit-search-results-decoration { -webkit-appearance: none; appearance: none; display: none; }
  :focus-visible { outline: 2px solid var(--tp-accent); outline-offset: 2px; }

  h1, h2, h3, p { margin: 0; }
  h1, h2, h3 { line-height: 1.35; overflow-wrap: anywhere; text-wrap: balance; }
  p { overflow-wrap: anywhere; }
  time { font-size: 0.76rem; color: var(--tp-ink-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }

  .sr-only {
    position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
    overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
  }
  .meta-sep { color: var(--tp-border-strong); user-select: none; }
  .quiet-empty { font-size: 0.86rem; color: var(--tp-ink-muted); line-height: 1.6; }

  /* Shared Headings, Badges & Utility Buttons */
  .section-head {
    display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
    margin-bottom: 1rem;
  }
  .section-head-left { display: inline-flex; align-items: baseline; gap: 0.5rem; min-width: 0; }
  .section-head h2 { font-size: 1.15rem; font-weight: 700; letter-spacing: -0.02em; color: var(--tp-ink); }
  .section-count { font-family: var(--tp-font-mono); font-size: 0.76rem; color: var(--tp-ink-muted); }
  .section-more-link { font-size: 0.8rem; font-weight: 550; color: var(--tp-ink-muted); white-space: nowrap; }
  .section-more-link:hover { color: var(--tp-ink); }
  .sub-head {
    display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
    margin-bottom: 1rem; padding-bottom: 0.55rem; border-bottom: 1px solid var(--tp-border);
  }
  .sub-head h2 { font-size: 1.12rem; font-weight: 700; letter-spacing: -0.02em; color: var(--tp-ink); }

  .count-pill {
    display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 20px;
    padding: 0 0.42rem; border-radius: 999px; font-family: var(--tp-font-mono); font-size: 0.72rem;
    font-weight: 500; color: var(--tp-ink-muted); background: var(--tp-bg-inset); border: 1px solid var(--tp-border);
  }

  .tier-pill {
    display: inline-flex; align-items: center; justify-content: center; min-width: 1.85rem; padding: 0.12rem 0.52rem; border-radius: 6px;
    font-size: 0.72rem; font-weight: 700; line-height: 1.45; white-space: nowrap;
    background: var(--tp-bg-inset); color: var(--tp-ink-secondary); border: 1px solid var(--tp-border);
  }
  .tier-pill.is-compact { min-width: 1.55rem; padding: 0.06rem 0.42rem; font-size: 0.69rem; }
  .tier-pill[data-tier="5"] { background: var(--tp-rose-bg); color: var(--tp-rose-ink); border-color: color-mix(in srgb, var(--tp-rose-ink) 26%, transparent); }
  .tier-pill[data-tier="4"] { background: var(--tp-amber-soft); color: var(--tp-amber); border-color: color-mix(in srgb, var(--tp-amber) 26%, transparent); }
  .tier-pill[data-tier="3"] { background: var(--tp-emerald-soft); color: var(--tp-emerald); border-color: color-mix(in srgb, var(--tp-emerald) 26%, transparent); }
  .tier-pill[data-tier="2"] { background: var(--tp-bg-inset); color: var(--tp-ink-secondary); border-color: var(--tp-border-strong); }
  .tier-pill[data-tier="1"], .tier-pill[data-tier="archive"] { background: var(--tp-bg-inset); color: var(--tp-ink-muted); border-color: var(--tp-border); }

  .tp-icon-btn {
    display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px;
    min-width: 32px; padding: 0; border-radius: 9px; flex-shrink: 0;
    border: 1px solid var(--tp-border); background: transparent; color: var(--tp-ink-secondary);
    transition: color 0.14s ease, border-color 0.14s ease, background 0.14s ease;
  }
  .tp-icon-btn:hover { color: var(--tp-ink); border-color: var(--tp-border-strong); background: var(--tp-bg-inset); }
  .theme-icon-moon { display: none; }
  html[data-theme="light"] .theme-icon-sun { display: none; }
  html[data-theme="light"] .theme-icon-moon { display: block; }

  .btn-primary {
    display: inline-flex; align-items: center; justify-content: center; height: 36px; padding: 0 1.1rem;
    border-radius: 9px; border: 1px solid transparent; background: var(--tp-ink); color: var(--tp-bg);
    font-size: 0.84rem; font-weight: 650; transition: opacity 0.15s ease;
  }
  .btn-primary:hover { opacity: 0.88; color: var(--tp-bg); }

  /* Sticky Matte Header & Capsule Navigation */
  .site-header {
    position: sticky; top: 0; z-index: 120; height: 60px; padding: 0 1.75rem;
    display: flex; align-items: center; border-bottom: 1px solid var(--tp-border);
    background: transparent;
  }
  .site-header::before {
    content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
    background: var(--tp-surface-glass);
    backdrop-filter: blur(18px) saturate(140%); -webkit-backdrop-filter: blur(18px) saturate(140%);
  }
  .site-header-inner {
    width: 100%; max-width: var(--tp-width); margin: 0 auto;
    display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 1rem;
  }
  .brand {
    justify-self: start; font-size: 1.12rem; font-weight: 700; letter-spacing: -0.025em;
    color: var(--tp-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;
    transition: opacity 0.15s ease;
  }
  .brand:hover { color: var(--tp-ink); opacity: 0.78; }

  .space-tabs {
    justify-self: center; display: inline-flex; align-items: center; height: 38px; gap: 0.18rem;
    padding: 3px; border-radius: 999px; background: var(--tp-bg-inset); border: 1px solid var(--tp-border);
  }
  .space-tabs a {
    height: 30px; padding: 0 1.08rem; border-radius: 999px; border: 1px solid transparent;
    display: inline-flex; align-items: center; justify-content: center; white-space: nowrap;
    font-size: 0.85rem; font-weight: 500; color: var(--tp-ink-secondary);
    transition: color 0.15s ease, background 0.15s ease, border-color 0.15s ease;
  }
  .space-tabs a:hover { color: var(--tp-ink); }
  .space-tabs a[aria-current="page"] {
    background: #232833; color: var(--tp-ink); border-color: var(--tp-border-strong); font-weight: 650;
  }
  html[data-theme="light"] .space-tabs a[aria-current="page"] {
    background: #FFFFFF; color: var(--tp-ink); border-color: rgba(18, 20, 24, 0.1);
    box-shadow: 0 1px 3px rgba(18, 20, 24, 0.08);
  }

  .user-controls { justify-self: end; display: inline-flex; align-items: center; gap: 0.45rem; min-width: 0; }
  .user-chip {
    display: inline-flex; align-items: center; gap: 0.48rem; height: 32px;
    padding: 2px 0.72rem 2px 3px; border-radius: 999px;
    background: var(--tp-bg-elevated); border: 1px solid var(--tp-border); color: var(--tp-ink);
    font-size: 0.82rem; font-weight: 600; transition: border-color 0.15s ease, background 0.15s ease;
  }
  .user-chip:hover { border-color: var(--tp-border-strong); color: var(--tp-ink); background: var(--tp-bg-inset); }
  .chip-avatar { width: 26px; height: 26px; border-radius: 50%; object-fit: cover; display: block; flex-shrink: 0; }
  .chip-avatar.avatar-fallback {
    display: inline-flex; align-items: center; justify-content: center;
    background: #2C3545; color: #F2F4F7; font-size: 0.73rem; font-weight: 700;
  }
  html[data-theme="light"] .chip-avatar.avatar-fallback { background: #242933; color: #FFFFFF; }
  .chip-name { max-width: 112px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  /* Main & Footer */
  .site-main { width: 100%; max-width: var(--tp-width); margin: 2rem auto 0; padding: 0 1.75rem; flex: 1; }
  .site-footer {
    width: 100%; max-width: var(--tp-width); margin: 4rem auto 0; padding: 1.5rem 1.75rem 2.5rem;
    border-top: 1px solid var(--tp-border);
  }
  .site-footer-inner {
    display: flex; align-items: center; justify-content: space-between; gap: 1rem;
    font-size: 0.8rem; color: var(--tp-ink-muted);
  }
  .footer-note a { color: var(--tp-ink-secondary); font-weight: 550; }
  .footer-note a:hover { color: var(--tp-ink); }

  /* Status / Error Page */
  .status-main { display: flex; align-items: center; justify-content: center; padding-block: 4rem; }
  .status-card {
    width: 100%; max-width: 520px; padding: 2rem 2.15rem; border-radius: 16px;
    background: var(--tp-bg-elevated); border: 1px solid var(--tp-border);
    display: flex; flex-direction: column; gap: 0.9rem;
  }
  .status-card h1 { font-size: 1.38rem; font-weight: 700; letter-spacing: -0.025em; }
  .status-detail { font-size: 0.92rem; line-height: 1.68; color: var(--tp-ink-secondary); }
  .status-hint {
    font-size: 0.84rem; line-height: 1.62; color: var(--tp-ink-muted);
    padding: 0.75rem 0.9rem; border-radius: 10px; background: var(--tp-bg-inset); border: 1px solid var(--tp-border);
  }
  .status-actions {
    display: flex; align-items: center; justify-content: space-between; gap: 1rem;
    flex-wrap: wrap; margin-top: 0.5rem;
  }
  .status-code { font-family: var(--tp-font-mono); font-size: 0.74rem; color: var(--tp-ink-muted); }

  @media (max-width: 960px) {
    .chip-name { display: none; }
    .user-chip { padding: 2px; }
  }

  @media (max-width: 768px) {
    html, body { overflow-x: hidden; }
    .site-header { height: 52px; padding: 0 1rem; }
    .site-header-inner { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
    .brand { font-size: 1.04rem; }
    .user-chip { display: none; }
    .space-tabs {
      position: fixed; left: 50%; transform: translateX(-50%);
      bottom: calc(0.85rem + env(safe-area-inset-bottom, 0px));
      z-index: 200; height: 46px; width: min(312px, calc(100vw - 24px)); padding: 3px;
      background: var(--tp-surface-glass);
      backdrop-filter: blur(18px) saturate(140%); -webkit-backdrop-filter: blur(18px) saturate(140%);
      border: 1px solid var(--tp-border-strong); box-shadow: var(--tp-shadow-overlay);
    }
    .space-tabs a { flex: 1; height: 38px; padding: 0 0.5rem; font-size: 0.84rem; }
    .site-main { margin-top: 1.15rem; padding: 0 1rem; }
    .site-footer {
      margin-top: 2.75rem; padding: 1.25rem 1rem calc(5.6rem + env(safe-area-inset-bottom, 0px));
    }
    body:has(.post-reader-shell) .space-tabs { display: none; }
    body:has(.post-reader-shell) .site-footer { padding-bottom: calc(2rem + env(safe-area-inset-bottom, 0px)); }
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { transition: none !important; animation: none !important; scroll-behavior: auto !important; }
    .poster-card:hover .poster-frame, .tp-work-card:not(.is-horizontal):hover .wc-cover-wrap { transform: none; }
  }
`;

/** Complete matte editorial stylesheet for single-tenant mode. */
export const styles = `${BASE_STYLES}\n${SECTIONS_CSS}`;

/** Zero-FOUC theme initialization executed synchronously in <head>. */
export const themeScript = `try{var m=localStorage.getItem('tp-theme')||'dark';var t=(m==='light'||m==='dark')?m:(window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');var cs=t==='light'?'only light':'dark';document.documentElement.dataset.theme=t;document.documentElement.dataset.themeMode=m;document.documentElement.style.colorScheme=cs;var cm=document.getElementById('tp-color-scheme-meta');if(cm)cm.setAttribute('content',cs);}catch(error){console.warn('[touched.page/single-tenant] Failed to read theme preference:',error);document.documentElement.dataset.theme='dark';}`;

/** Progressive client enhancements: Dark/Light toggle, Library category filtering, and Post TOC sync. */
export const toggleThemeScript = `(() => {
  const toggleBtn = document.querySelector('[data-theme-toggle]');
  if (toggleBtn) {
    const syncPressed = () => toggleBtn.setAttribute('aria-pressed', document.documentElement.dataset.theme === 'light' ? 'true' : 'false');
    syncPressed();
    toggleBtn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      const cs = next === 'light' ? 'only light' : 'dark';
      document.documentElement.dataset.theme = next;
      document.documentElement.dataset.themeMode = next;
      document.documentElement.style.colorScheme = cs;
      const cm = document.getElementById('tp-color-scheme-meta');
      if (cm) cm.setAttribute('content', cs);
      syncPressed();
      try {
        localStorage.setItem('tp-theme', next);
        document.cookie = 'tp_theme=' + next + '; path=/; max-age=31536000; SameSite=Lax';
      } catch (error) {
        console.warn('[touched.page/single-tenant] Failed to persist theme preference:', error);
      }
    });
  }

  const filterBar = document.querySelector('[data-library-filter-bar]');
  if (filterBar) {
    const buttons = Array.from(filterBar.querySelectorAll('[data-category-filter]'));
    const groups = Array.from(document.querySelectorAll('[data-active-lists] [data-system-list]'));
    const emptyEl = document.querySelector('[data-library-filter-empty]');
    const totalCountEl = document.querySelector('[data-library-total-count]');
    const themeListsSection = document.querySelector('[data-theme-lists]');
    const themeBlocks = themeListsSection ? Array.from(themeListsSection.querySelectorAll('.theme-list-block')) : [];
    const themeListsCountEl = themeListsSection ? themeListsSection.querySelector('[data-theme-lists-count]') : null;
    const workTagsSection = document.querySelector('[data-work-tags]');
    const tagGroups = workTagsSection ? Array.from(workTagsSection.querySelectorAll('.tag-group')) : [];
    const workTagsCountEl = workTagsSection ? workTagsSection.querySelector('[data-work-tags-count]') : null;
    const applyFilter = (category) => {
      let totalVisible = 0;
      for (const group of groups) {
        const cards = Array.from(group.querySelectorAll('touched-work-card'));
        let groupVisible = 0;
        for (const card of cards) {
          const match = category === 'all' || card.getAttribute('data-category') === category;
          card.hidden = !match;
          if (match) groupVisible += 1;
        }
        group.hidden = groupVisible === 0;
        const countEl = group.querySelector('[data-group-count]');
        if (countEl) countEl.textContent = String(groupVisible);
        totalVisible += groupVisible;
      }
      if (emptyEl) emptyEl.hidden = totalVisible > 0;
      if (totalCountEl) totalCountEl.textContent = totalVisible + ' 部作品';
      if (themeListsSection && themeBlocks.length > 0) {
        let visibleBlocks = 0;
        for (const block of themeBlocks) {
          const items = Array.from(block.querySelectorAll('.theme-work-item'));
          let blockVisible = 0;
          for (const item of items) {
            const card = item.querySelector('touched-work-card');
            const match = category === 'all' || (card && card.getAttribute('data-category') === category);
            item.hidden = !match;
            if (match) blockVisible += 1;
          }
          block.hidden = blockVisible === 0;
          const topicCountEl = block.querySelector('[data-topic-count]');
          if (topicCountEl) topicCountEl.textContent = String(blockVisible);
          if (blockVisible > 0) visibleBlocks += 1;
        }
        if (themeListsCountEl) themeListsCountEl.textContent = String(visibleBlocks);
        themeListsSection.hidden = visibleBlocks === 0;
      }
      if (workTagsSection && tagGroups.length > 0) {
        let visibleTags = 0;
        for (const tg of tagGroups) {
          const cards = Array.from(tg.querySelectorAll('touched-work-card'));
          let tagVisible = 0;
          for (const card of cards) {
            const match = category === 'all' || card.getAttribute('data-category') === category;
            card.hidden = !match;
            if (match) tagVisible += 1;
          }
          tg.hidden = tagVisible === 0;
          const tagCountEl = tg.querySelector('[data-tag-count]');
          if (tagCountEl) tagCountEl.textContent = String(tagVisible);
          if (tagVisible > 0) visibleTags += 1;
        }
        if (workTagsCountEl) workTagsCountEl.textContent = String(visibleTags);
        workTagsSection.hidden = visibleTags === 0;
      }
    };
    for (const btn of buttons) {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-category-filter') || 'all';
        for (const b of buttons) {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        }
        applyFilter(cat);
      });
    }
  }

  const toc = document.querySelector('[data-post-toc]');
  if (toc) {
    const tocToggle = toc.querySelector('[data-toc-toggle]');
    const links = Array.from(toc.querySelectorAll('[data-toc-link]'));
    const setActiveLink = (activeId) => {
      for (const link of links) {
        link.classList.toggle('is-active', link.getAttribute('data-toc-link') === activeId);
      }
    };
    let manualLockUntil = 0;
    if (tocToggle) {
      const setOpen = (open) => {
        toc.classList.toggle('is-open', open);
        tocToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      tocToggle.addEventListener('click', () => setOpen(!toc.classList.contains('is-open')));
      for (const link of links) {
        link.addEventListener('click', () => setOpen(false));
      }
    }
    for (const link of links) {
      link.addEventListener('click', () => {
        const id = link.getAttribute('data-toc-link');
        if (id) {
          manualLockUntil = Date.now() + 800;
          setActiveLink(id);
        }
      });
    }
    if (typeof IntersectionObserver === 'function') {
      const anchors = links
        .map((link) => ({ link, el: document.getElementById(link.getAttribute('data-toc-link') || '') }))
        .filter((entry) => Boolean(entry.el));
      if (anchors.length > 1) {
        const observer = new IntersectionObserver(
          (entries) => {
            if (Date.now() < manualLockUntil) return;
            const visible = entries.find((e) => e.isIntersecting);
            if (!visible) return;
            setActiveLink(visible.target.id);
          },
          { rootMargin: '-80px 0px -65% 0px', threshold: 0 },
        );
        for (const item of anchors) observer.observe(item.el);
      }
    }
  }
})();`;
