export const NAV_CSS = `
  /* Top Navbar */
  .site-header {
    position: sticky; top: 0; z-index: 100; height: 62px;
    background: transparent; border-bottom: 1px solid var(--tp-border); padding: 0 2rem; display: flex;
    align-items: center; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
  }
  .site-header a,
  .site-header button,
  .site-header summary {
    user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
  }
  .site-header a:focus:not(:focus-visible),
  .site-header button:focus:not(:focus-visible),
  .site-header summary:focus:not(:focus-visible) {
    outline: none;
  }
  .site-header a:focus-visible,
  .site-header button:focus-visible,
  .site-header summary:focus-visible {
    outline: 2px solid var(--tp-accent); outline-offset: 2px;
  }
  .site-header::before {
    content: ""; position: absolute; inset: 0; background: var(--tp-surface-glass);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); box-shadow: inset 0 -1px 0 rgba(255, 255, 255, 0.06); z-index: -1;
    pointer-events: none;
  }
  html[data-theme="light"] .site-header::before {
    backdrop-filter: blur(26px) saturate(190%); -webkit-backdrop-filter: blur(26px) saturate(190%);
    box-shadow: inset 0 -1px 0 rgba(15, 23, 42, 0.06);
  }
  .site-header-inner {
    width: 100%; max-width: 1380px; margin: 0 auto; display: grid;
    grid-template-columns: 1fr auto 1fr; align-items: center; gap: 1rem;
  }
  .brand-identity {
    display: flex; align-items: center; gap: 0.5rem;
    justify-self: start; min-width: 0;
  }
  .brand-logo {
    display: inline-flex; align-items: center; gap: 0.5rem;
    font-family: var(--tp-font-sans); font-size: 1.24rem; font-weight: 700; color: var(--tp-ink);
    letter-spacing: -0.03em; line-height: 1;
  }
  .brand-logo:hover { color: var(--tp-accent); }
  .brand-logo-icon {
    display: block; width: 24px; height: 24px; border-radius: 50%;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.34); flex-shrink: 0;
  }
  html[data-theme="light"] .brand-logo-icon { box-shadow: 0 1px 3px rgba(15, 23, 42, 0.14); }
  .brand-logo-text {
    display: inline-flex; align-items: baseline;
  }
  .tp-brand-dot-accent {
    color: #F75B47; font-weight: 800;
  }
  .tp-brand-page {
    font-weight: 500; color: var(--tp-ink-muted); transition: color 0.15s ease;
  }
  .brand-logo:hover .tp-brand-page {
    color: var(--tp-ink-secondary);
  }
  .brand-discover-icon,
  .header-mob-avatar-dot {
    display: none;
  }

  .site-nav {
    display: flex; align-items: center; gap: 0.45rem;
  }
  .site-nav.header-space-tabs {
    grid-column: 2; justify-self: center;
  }
  .nav-link {
    position: relative; padding: 0.4rem 1rem; border-radius: 10px; font-size: 0.9rem;
    font-weight: 600; color: var(--tp-ink-secondary); transition: all 0.18s ease;
  }
  .nav-link:hover {
    color: var(--tp-ink); background: var(--tp-bg-inset);
  }
  .nav-link.is-active {
    background: var(--tp-accent-soft); color: var(--tp-accent); font-weight: 700;
  }
  .nav-link.is-active::after {
    content: ""; position: absolute; left: 28%; right: 28%;
    bottom: -10px; height: 2.5px; border-radius: 999px; background: var(--tp-accent);
  }

  .header-actions {
    display: flex; align-items: center; gap: 0.5rem;
    grid-column: 3; justify-self: end;
  }
  .header-user-capsule {
    position: relative;
    box-sizing: border-box;
    display: inline-flex; align-items: center; height: calc(var(--tp-ctrl-sm, 32px) + 6px);
    border-radius: 999px; background: var(--tp-bg-elevated);
    border: 1px solid var(--tp-border-strong); padding: 2px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.24);
    transition: border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
  }
  .header-user-capsule:hover,
  .header-user-capsule:has(.header-dropdown[open], .tp-notif-btn.is-open) {
    border-color: var(--tp-accent);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.32);
  }
  html[data-theme="light"] .header-user-capsule {
    background: #FFFFFF;
    border-color: rgba(15, 23, 42, 0.14);
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
  }
  html[data-theme="light"] .header-user-capsule:hover,
  html[data-theme="light"] .header-user-capsule:has(.header-dropdown[open], .tp-notif-btn.is-open) {
    border-color: var(--tp-accent);
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.09);
  }
  .header-user-chip {
    box-sizing: border-box;
    display: inline-flex; align-items: center; gap: 0.48rem; height: var(--tp-ctrl-sm, 32px); padding: 0 0.42rem 0 0.22rem;
    border-radius: 999px 0 0 999px; background: transparent; border: none; font-size: 0.84rem;
    font-weight: 600; line-height: 1; white-space: nowrap; color: var(--tp-ink); text-decoration: none; transition: background 0.15s ease, color 0.15s ease;
  }
  .header-user-chip:hover {
    background: var(--tp-bg-inset); color: var(--tp-ink);
  }
  .header-user-dot {
    width: 26px; height: 26px; border-radius: 50%; background: linear-gradient(135deg, #3B82F6, #6366F1);
    display: inline-flex; align-items: center; justify-content: center; font-size: 0.76rem;
    font-weight: 800; color: #FFF; box-shadow: none; overflow: hidden; position: relative;
  }
  .header-user-dot:has(img), .header-mob-avatar-dot:has(img) {
    background: transparent;
  }
  .header-user-dot.is-guest,
  .header-mob-avatar-dot.is-guest {
    background: var(--tp-bg-inset);
    color: var(--tp-ink-secondary);
    border: 1px solid var(--tp-border-strong);
  }
  .tp-guest-avatar-icon {
    display: block; flex-shrink: 0;
  }
  .header-dropdown {
    position: static; display: inline-flex; align-items: center;
  }
  .header-dropdown > summary {
    list-style: none;
  }
  .header-dropdown > summary::-webkit-details-marker {
    display: none;
  }
  .header-dropdown-trigger {
    box-sizing: border-box;
    width: 28px; height: var(--tp-ctrl-sm, 32px); padding: 0; border-radius: 0 999px 999px 0; border: none;
    background: transparent; color: var(--tp-ink-secondary); display: inline-flex; align-items: center;
    justify-content: center; cursor: pointer; transition: color 0.15s ease, background 0.15s ease;
  }
  @media (min-width: 769px) {
    .header-user-capsule:has(> .tp-notif-wrap) > .header-user-chip {
      padding: 0 0.5rem 0 0.22rem;
      border-radius: 999px 6px 6px 999px;
    }
    .header-user-capsule:has(> .tp-notif-wrap) .header-dropdown-trigger {
      width: var(--tp-ctrl-xs, 28px);
      height: var(--tp-ctrl-xs, 28px);
      margin-right: 2px;
      border-radius: 999px;
    }
    .header-user-capsule:has(> .tp-notif-wrap) .header-dropdown-trigger:focus-visible {
      outline-offset: 1px;
    }
  }
  .header-dropdown-trigger:hover,
  .header-dropdown[open] > .header-dropdown-trigger {
    color: var(--tp-ink); background: var(--tp-bg-inset);
  }
  .header-dropdown-chevron {
    display: block; flex-shrink: 0; transition: transform 0.18s ease;
  }
  .header-dropdown[open] .header-dropdown-chevron {
    transform: rotate(180deg);
  }
  @keyframes dropdownPop {
    from { opacity: 0; transform: translateY(-6px) scale(0.97); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes dropdownPopMob {
    from { opacity: 0; transform: translateY(6px) scale(0.97); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  .header-dropdown:not([open]) > .header-dropdown-menu {
    display: none;
  }
  .header-dropdown-menu {
    position: absolute; right: 0; top: calc(100% + 10px); width: 244px;
    padding: 0.42rem; display: flex; flex-direction: column; gap: 2px;
    background: var(--tp-surface-popover); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); border: 1px solid var(--tp-border-strong);
    border-radius: 16px; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.075), 0 20px 48px -12px rgba(0, 0, 0, 0.68); z-index: 260; animation: dropdownPop 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  }
  html[data-theme="light"] .header-dropdown-menu {
    background: rgba(255, 255, 255, 0.94); backdrop-filter: blur(28px) saturate(190%); -webkit-backdrop-filter: blur(28px) saturate(190%);
    box-shadow: 0 20px 48px -12px rgba(15, 23, 42, 0.24), 0 0 0 1px rgba(15, 23, 42, 0.08);
  }
  .dropdown-user-header {
    display: flex; align-items: center; gap: 0.65rem; padding: 0.55rem 0.65rem 0.6rem;
    margin-bottom: 0.2rem; border-bottom: 1px solid var(--tp-border);
    text-decoration: none; color: inherit; border-radius: 10px 10px 0 0; transition: background 0.14s ease;
  }
  .header-dropdown-menu .tp-custom-select,
  .header-dropdown-menu .tp-custom-select.tp-custom-select-form {
    width: auto; flex: 0 0 auto; margin-left: auto; display: inline-flex; justify-content: flex-end;
  }
  .header-dropdown-menu .tp-custom-select .tp-select-trigger,
  .header-dropdown-menu .tp-custom-select-form .tp-select-trigger {
    height: 24px; min-height: 24px; width: auto; padding: 0 0.52rem;
    border-radius: 999px; background: var(--tp-bg-inset); border: 1px solid var(--tp-border);
    color: var(--tp-ink-secondary); font-size: 0.74rem; font-weight: 600;
    gap: 0.25rem; box-shadow: none;
  }
  .header-dropdown-menu .tp-custom-select .tp-select-option {
    padding: 0.36rem 0.65rem; font-size: 0.78rem;
  }
  .header-dropdown-menu .tp-select-menu,
  .header-dropdown-menu .tp-custom-select .tp-select-popover,
  .header-dropdown-menu .tp-custom-select-form .tp-select-popover {
    top: calc(100% + 6px); bottom: auto; left: auto; right: 0;
    width: max-content; min-width: 96px; max-width: 180px; max-height: 260px; overflow-y: auto;
  }
  .dropdown-user-header:hover {
    background: var(--tp-bg-inset); color: var(--tp-ink);
  }
  .dropdown-user-meta {
    display: flex; flex-direction: column; min-width: 0; line-height: 1.25;
  }
  .dropdown-user-name {
    font-size: 0.85rem; font-weight: 700; color: var(--tp-ink); white-space: nowrap;
    overflow: hidden; text-overflow: ellipsis;
  }
  .dropdown-user-handle {
    font-family: var(--tp-font-mono); font-size: 0.73rem; color: var(--tp-ink-muted);
  }
  .dropdown-menu-item {
    display: flex; align-items: center; justify-content: space-between; gap: 0.6rem;
    width: 100%; padding: 0.48rem 0.65rem; border-radius: 10px; border: none;
    background: transparent; color: var(--tp-ink); font-family: var(--tp-font-sans); font-size: 0.84rem;
    font-weight: 500; text-decoration: none; cursor: pointer; transition: background 0.14s ease, color 0.14s ease;
  }
  .dropdown-menu-item:hover {
    background: var(--tp-accent-soft); color: var(--tp-ink);
  }
  .header-dropdown-menu .dropdown-menu-item:has(.tp-custom-select.is-open) {
    position: relative; z-index: 30;
  }
  .dropdown-item-left {
    display: inline-flex; align-items: center; gap: 0.52rem; color: inherit;
  }
  .dropdown-item-left svg {
    color: var(--tp-ink-secondary); flex-shrink: 0;
  }
  .dropdown-menu-item:hover .dropdown-item-left svg {
    color: var(--tp-accent);
  }
  .dropdown-item-pill {
    font-size: 0.74rem; font-weight: 600; padding: 0.14rem 0.52rem; border-radius: 999px;
    background: var(--tp-bg-inset); border: 1px solid var(--tp-border); color: var(--tp-ink-secondary);
  }
  .dropdown-item-meta {
    font-family: var(--tp-font-mono); font-size: 0.73rem; color: var(--tp-ink-muted);
  }
  .dropdown-divider {
    height: 1px; background: var(--tp-border); margin: 0.25rem 0.4rem;
  }
  .dropdown-logout-form { margin: 0; width: 100%; }
  .dropdown-menu-danger:hover {
    background: rgba(244, 63, 94, 0.12); color: #F43F5E;
  }
  .dropdown-menu-danger:hover .dropdown-item-left svg { color: #F43F5E; }
  .np-icon-btn {
    width: 34px; height: 34px; border-radius: 9px; border: 1px solid var(--tp-border);
    background: var(--tp-bg-inset); color: var(--tp-ink-secondary); display: inline-flex; align-items: center;
    justify-content: center; font-size: 0.85rem; font-weight: 700; cursor: pointer;
    transition: all 0.15s ease;
  }
  .np-icon-btn:hover,
  .np-icon-btn.is-active {
    border-color: var(--tp-accent); color: var(--tp-accent);
  }

  @media (max-width: 768px) {
    .header-dropdown-menu .tp-select-menu, .header-dropdown-menu .tp-select-popover {
      top: auto !important; bottom: calc(100% + 6px) !important;
      left: auto !important; right: 0 !important;
      max-width: min(180px, calc(100vw - 48px)); max-height: 240px; overflow-y: auto;
    }
    .site-header {
      position: fixed; top: auto; bottom: calc(0.85rem + env(safe-area-inset-bottom, 0px));
      left: 0; right: 0; height: auto; padding: 0 calc(0.75rem + env(safe-area-inset-right, 0px)) 0 calc(0.75rem + env(safe-area-inset-left, 0px));
      background: transparent; border: none; z-index: 250; pointer-events: none;
      transition: opacity 140ms ease, transform 160ms ease;
    }
    .site-header::before,
    html[data-theme="light"] .site-header::before {
      display: block; position: absolute; left: 0; right: 0; top: auto;
      bottom: calc(-0.85rem - env(safe-area-inset-bottom, 0px) - 2px);
      height: calc(4.9rem + env(safe-area-inset-bottom, 0px) + 2px);
      background: linear-gradient(
        to top,
        var(--tp-bg) 0%,
        var(--tp-bg) calc(0.95rem + env(safe-area-inset-bottom, 0px) + 2px),
        color-mix(in srgb, var(--tp-bg) 72%, transparent) calc(1.95rem + env(safe-area-inset-bottom, 0px)),
        color-mix(in srgb, var(--tp-bg) 22%, transparent) calc(3.35rem + env(safe-area-inset-bottom, 0px)),
        transparent 100%
      );
      backdrop-filter: none; -webkit-backdrop-filter: none; box-shadow: none; pointer-events: none; z-index: -1;
      transition: opacity 140ms ease;
    }
    html.tp-kbd-open .site-header,
    body.tp-kbd-open .site-header {
      opacity: 0 !important; pointer-events: none !important; transform: translateY(120%) !important;
    }
    html.tp-kbd-open .site-header .brand-identity,
    html.tp-kbd-open .site-header .header-space-tabs,
    html.tp-kbd-open .site-header .header-actions,
    body.tp-kbd-open .site-header .brand-identity,
    body.tp-kbd-open .site-header .header-space-tabs,
    body.tp-kbd-open .site-header .header-actions {
      pointer-events: none !important;
    }
    html.tp-kbd-open .site-header::before,
    body.tp-kbd-open .site-header::before {
      opacity: 0 !important;
    }
    .site-header-inner {
      width: 100%; max-width: 100%; min-width: 0; margin: 0 auto;
      display: flex; align-items: center; justify-content: center; gap: 0;
      pointer-events: none;
    }
    .brand-identity,
    .header-space-tabs,
    .header-actions {
      pointer-events: auto; grid-column: auto; justify-self: auto;
    }
    .brand-identity {
      order: 1; display: inline-flex; position: relative; flex-shrink: 0;
    }
    .brand-identity::before {
      content: ""; position: absolute; top: 0; left: 0; width: 88px; height: 44px;
      border-radius: 999px; background: var(--tp-surface-glass);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--tp-border-strong);
      box-shadow: var(--tp-liquid-rim), 0 14px 34px rgba(0, 0, 0, 0.52);
      pointer-events: none; z-index: -1;
    }
    html[data-theme="light"] .brand-identity::before {
      backdrop-filter: blur(30px) saturate(220%) brightness(1.08);
      -webkit-backdrop-filter: blur(30px) saturate(220%) brightness(1.08);
      border-color: var(--tp-border-strong);
      box-shadow: var(--tp-liquid-rim), 0 10px 28px rgba(15, 23, 42, 0.14);
    }
    .header-actions {
      order: 2; display: inline-flex; flex-shrink: 0;
    }
    .header-space-tabs {
      order: 3; margin-left: 0.45rem !important; min-width: 0; flex: 0 1 auto;
      max-width: min(calc(100% - 96px), calc(100vw - 118px)); overflow: hidden;
    }
    body:has(#blog-markdown-editor) .site-header,
    body:has(.tp-share-shell) .site-header {
      display: none !important;
    }
    .brand-logo-icon {
      display: none;
    }
    .brand-logo-text {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
    }
    .brand-discover-icon {
      display: block; flex-shrink: 0;
    }
    .brand-logo,
    html[data-theme="light"] .brand-logo {
      width: 44px; height: 44px; padding: 0; gap: 0; border-radius: 999px 0 0 999px;
      display: inline-flex; align-items: center; justify-content: center;
      background: transparent; backdrop-filter: none; -webkit-backdrop-filter: none;
      border: none; box-shadow: none; color: var(--tp-ink-secondary);
    }
    .brand-logo.is-active {
      color: var(--tp-accent);
    }
    .header-user-chip {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
    }
    .header-user-capsule,
    .header-user-capsule:hover,
    .header-user-capsule:has(.header-dropdown[open], .tp-notif-btn.is-open),
    html[data-theme="light"] .header-user-capsule,
    html[data-theme="light"] .header-user-capsule:hover,
    html[data-theme="light"] .header-user-capsule:has(.header-dropdown[open], .tp-notif-btn.is-open) {
      width: auto; height: 44px; border-radius: 0 999px 999px 0; padding: 0;
      background: transparent; backdrop-filter: none; -webkit-backdrop-filter: none;
      border: none; box-shadow: none; justify-content: center;
    }
    .header-dropdown {
      width: 44px; height: 44px; padding: 0; border-radius: 0 999px 999px 0;
      display: inline-flex; align-items: center; justify-content: center;
    }
    .header-dropdown-trigger,
    .header-dropdown-trigger:hover,
    .header-dropdown[open] > .header-dropdown-trigger,
    html[data-theme="light"] .header-dropdown-trigger,
    html[data-theme="light"] .header-dropdown-trigger:hover,
    html[data-theme="light"] .header-dropdown[open] > .header-dropdown-trigger {
      width: 44px; height: 44px; padding: 0; border-radius: 0 999px 999px 0;
      display: inline-flex; align-items: center; justify-content: center;
      background: transparent; backdrop-filter: none; -webkit-backdrop-filter: none;
      border: none; box-shadow: none;
    }
    .header-dropdown-chevron {
      display: none;
    }
    .header-mob-avatar-dot {
      width: 30px; height: 30px; border-radius: 50%;
      background: linear-gradient(135deg, #3B82F6, #6366F1);
      color: #FFFFFF; font-size: 0.8rem; font-weight: 800;
      border: none; box-shadow: none; overflow: hidden; position: relative;
      display: inline-flex; align-items: center; justify-content: center;
    }
    .header-dropdown-menu {
      position: fixed;
      top: auto;
      bottom: calc(4.35rem + env(safe-area-inset-bottom, 0px));
      left: 0;
      right: 0;
      margin: 0 auto;
      width: min(260px, calc(100vw - 24px));
      transform-origin: bottom center;
      animation-name: dropdownPopMob;
    }
  }

  /* Unified Mobile Smart-Sticky Topbars (<= 768px) */
  @media (max-width: 768px) {
    .tp-mobile-smart-sticky {
      position: sticky !important;
      top: var(--tp-safe-top, env(safe-area-inset-top, 0px));
      z-index: 40;
      margin-top: -0.85rem !important;
      margin-inline: -0.75rem !important;
      padding-inline: 0.75rem !important;
      padding-top: 0.45rem !important;
      background: color-mix(in srgb, var(--tp-bg) 94%, transparent);
      backdrop-filter: blur(20px) saturate(165%);
      -webkit-backdrop-filter: blur(20px) saturate(165%);
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease;
      will-change: transform;
    }
    html[data-theme="light"] .tp-mobile-smart-sticky {
      background: rgba(244, 245, 248, 0.95);
    }
    .tp-mobile-smart-sticky.is-sticky-stuck {
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.22);
    }
    html[data-theme="light"] .tp-mobile-smart-sticky.is-sticky-stuck {
      box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08);
    }
    .tp-mobile-smart-sticky.is-sticky-hidden {
      transform: translateY(calc(-100% - 8px));
    }
    .tp-discover-sticky-head.tp-mobile-smart-sticky {
      padding-bottom: 0;
      margin-bottom: 0.78rem;
    }
    .tp-discover-sticky-head.tp-mobile-smart-sticky .tp-discover-filter-bar {
      margin-bottom: 0;
      padding-bottom: 0.58rem;
    }
    .tp-mobile-toolbar.tp-mobile-smart-sticky {
      padding-bottom: 0.58rem !important;
      margin-bottom: 0 !important;
    }
    .tp-poster-action-bar.tp-mobile-smart-sticky {
      padding-top: 0.55rem !important;
      padding-bottom: 0.58rem !important;
      margin-top: -0.85rem !important;
      margin-bottom: 0 !important;
      border-bottom: 1px solid var(--tp-border);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .tp-mobile-smart-sticky,
    .site-header,
    .site-header::before {
      transition: none !important;
    }
  }
`;
