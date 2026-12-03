export const SHARE_CSS = `
  .np-share-modal {
    position: fixed; inset: 0; z-index: 250; background: rgba(0, 0, 0, 0.72);
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); display: none;
    align-items: center; justify-content: center; padding: 1.25rem;
  }
  html[data-theme="light"] .np-share-modal { background: rgba(15, 23, 42, 0.28); }
  .np-share-modal.is-open {
    display: flex;
  }
  .np-share-card {
    width: 100%; max-width: 580px; max-height: min(86vh, 720px); display: flex; flex-direction: column;
    background: var(--tp-bg-card); color: var(--tp-ink); border-radius: 22px;
    border: 1px solid var(--tp-border-strong); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 28px 60px -12px rgba(0, 0, 0, 0.68);
    padding: 1.35rem 1.5rem; overflow: hidden;
  }
  html[data-theme="light"] .np-share-card { background: var(--tp-bg-solid); box-shadow: 0 24px 52px -12px rgba(15, 23, 42, 0.2); }
  .np-share-head {
    display: flex; align-items: flex-start; justify-content: space-between; gap: 0.75rem;
    padding-bottom: 0.85rem; border-bottom: 1px solid var(--tp-border); flex-shrink: 0;
  }
  .np-share-tiers {
    display: flex; flex-direction: column; flex: 1; min-height: 0; overflow-y: auto; padding: 0.15rem 0;
  }
  .np-share-tier-row {
    display: flex; flex-direction: column; gap: 0.55rem; padding: 0.75rem 0;
    border-bottom: 1px solid var(--tp-border);
  }
  .np-share-tier-row:last-child {
    border-bottom: none;
  }
  .np-share-tier-head {
    display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
  }
  .np-share-tier-pill {
    display: inline-flex; align-items: center; justify-content: center; min-width: 2.8rem; height: 24px;
    padding: 0 0.68rem; border-radius: 6px; color: #FFFFFF; font-weight: 800;
    font-size: 0.78rem; letter-spacing: 0.02em; line-height: 1; white-space: nowrap;
  }
  .np-share-tier-count {
    font-family: var(--tp-font-mono); font-size: 0.74rem; color: var(--tp-ink-muted);
  }
  .np-share-tier-track {
    display: flex; align-items: flex-start; gap: 0.65rem; overflow-x: auto; padding-bottom: 0.2rem;
  }
  .np-share-item {
    width: 68px; flex-shrink: 0; display: flex; flex-direction: column; gap: 0.3rem;
  }
  .np-share-thumb {
    width: 68px; height: 102px; object-fit: cover; border-radius: 7px;
    border: 1px solid var(--tp-border-strong); display: block; background: var(--tp-bg-inset);
  }
  .np-share-item-title {
    font-size: 0.74rem; font-weight: 600; line-height: 1.25; color: var(--tp-ink);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
    overflow: hidden; word-break: break-word;
  }
  .np-share-foot {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 0.75rem;
    padding-top: 0.85rem; border-top: 1px solid var(--tp-border); flex-shrink: 0;
  }
  .np-share-foot [data-download-share-png] {
    margin-left: auto; white-space: nowrap;
  }
  @media (max-width: 768px) {
    .np-share-modal {
      padding: 0.75rem; align-items: flex-end;
    }
    .np-share-card {
      padding: 1.05rem 1.1rem; border-radius: 20px; max-height: 86vh;
    }
    .np-share-foot [data-download-share-png] {
      font-size: 0.78rem; padding: 0.42rem 0.8rem;
    }
  }
  .tp-poster-studio {
    display: flex; flex-direction: column; gap: 1.05rem; max-width: 760px; margin: 0 auto; padding-bottom: 2.5rem;
  }
  .tp-poster-topbar,
  .tp-poster-action-bar {
    display: flex; flex-wrap: nowrap; align-items: center; justify-content: flex-end; gap: 0.55rem;
    padding-bottom: 0.72rem; border-bottom: 1px solid var(--tp-border);
  }
  .tp-poster-topbar-actions {
    display: inline-flex; align-items: center; justify-content: flex-end; gap: 0.5rem; flex-wrap: nowrap; margin-left: auto;
  }
  .tp-poster-topbar-actions > .tp-icon-btn,
  .tp-poster-topbar-actions > .pill.tp-icon-pill {
    box-sizing: border-box;
    width: var(--tp-ctrl-sm, 32px); height: var(--tp-ctrl-sm, 32px); min-width: var(--tp-ctrl-sm, 32px);
    padding: 0; border-radius: 8px;
  }
  .tp-poster-topbar-actions > [data-download-share-png] {
    height: var(--tp-ctrl-sm, 32px); min-height: var(--tp-ctrl-sm, 32px); border-radius: 8px;
  }
  .tp-poster-controls {
    display: flex; flex-direction: column; gap: 0.85rem; padding: 0.15rem 0 0.85rem;
    border-bottom: 1px solid var(--tp-border);
  }
  .tp-poster-control-row {
    display: grid; grid-template-columns: minmax(150px, 1fr) minmax(130px, 0.9fr) minmax(200px, 1.4fr);
    gap: 0.75rem; align-items: end;
  }
  .tp-poster-field {
    display: flex; flex-direction: column; gap: 0.32rem; min-width: 0;
  }
  .tp-poster-field .tp-input-sm,
  .tp-poster-field .tp-custom-select-form .tp-select-trigger {
    height: var(--tp-ctrl-md, 36px); border-radius: 10px; font-size: 0.84rem;
  }
  .tp-poster-field-label {
    font-size: 0.74rem; font-weight: 600; color: var(--tp-ink-secondary);
  }
  .tp-poster-tiers-bar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.6rem;
  }
  .tp-poster-tier-toggles {
    display: flex; flex-wrap: wrap; align-items: center; gap: 0.42rem;
  }
  .tp-poster-tier-btn {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; min-width: 3.5rem; height: var(--tp-ctrl-sm, 32px); padding: 0 0.72rem;
    border-radius: 8px; border: 1px solid var(--tp-border-strong); background: var(--tp-bg-inset);
    color: var(--tp-ink-muted); font-size: 0.79rem; font-weight: 700; line-height: 1; cursor: pointer; white-space: nowrap;
    transition: all 0.15s ease; opacity: 0.56;
  }
  .tp-poster-tier-btn .tp-poster-tier-check {
    opacity: 0; width: 0; transition: all 0.15s ease;
  }
  .tp-poster-tier-btn.is-active {
    opacity: 1; color: var(--tp-tier-5-badge-ink); border-color: var(--tp-tier-5-badge-border);
  }
  .tp-poster-tier-btn.is-active .tp-poster-tier-check {
    opacity: 1; width: 12px;
  }
  .tp-poster-tier-btn.is-active[data-tier="5"] { background: var(--tp-tier-5-badge-bg); color: var(--tp-tier-5-badge-ink); border-color: var(--tp-tier-5-badge-border); }
  .tp-poster-tier-btn.is-active[data-tier="4"] { background: var(--tp-tier-4-badge-bg); color: var(--tp-tier-4-badge-ink); border-color: var(--tp-tier-4-badge-border); }
  .tp-poster-tier-btn.is-active[data-tier="3"] { background: var(--tp-tier-3-badge-bg); color: var(--tp-tier-3-badge-ink); border-color: var(--tp-tier-3-badge-border); }
  .tp-poster-tier-btn.is-active[data-tier="2"] { background: var(--tp-tier-2-badge-bg); color: var(--tp-tier-2-badge-ink); border-color: var(--tp-tier-2-badge-border); }
  .tp-poster-tier-btn.is-active[data-tier="1"] { background: var(--tp-tier-1-badge-bg); color: var(--tp-tier-1-badge-ink); border-color: var(--tp-tier-1-badge-border); }
  .tp-poster-tier-btn-count {
    font-family: var(--tp-font-mono); font-size: 0.72rem; opacity: 0.88;
  }
  .tp-poster-presets {
    display: flex; align-items: center; gap: 0.4rem;
  }
  .tp-poster-preset-btn {
    box-sizing: border-box;
    display: inline-flex; align-items: center; justify-content: center;
    height: var(--tp-ctrl-sm, 32px); padding: 0 0.72rem; border-radius: 8px; border: 1px solid var(--tp-border-strong);
    background: var(--tp-bg-elevated); color: var(--tp-ink-secondary); font-size: 0.76rem;
    font-weight: 600; line-height: 1; white-space: nowrap; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease;
  }
  .tp-poster-preset-btn:hover {
    color: var(--tp-ink); border-color: var(--tp-accent);
  }
  .tp-poster-stage {
    display: block;
  }
  .np-share-card.is-stage-card {
    max-width: 100%; max-height: none; overflow: visible; padding: 1.5rem 1.75rem;
  }
  .np-share-card.is-stage-card .np-share-tiers {
    overflow: visible;
  }
  .np-share-card.is-stage-card .np-share-tier-track {
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.9rem; overflow: visible;
  }
  .np-share-card.is-stage-card .np-share-item {
    width: 100%;
  }
  .np-share-card.is-stage-card .np-share-thumb {
    width: 100%; height: auto; aspect-ratio: 2 / 3; border-radius: 10px;
  }
  .np-share-card.is-stage-card .np-share-item-title {
    font-size: 0.82rem; line-height: 1.3;
  }
  @media (max-width: 768px) {
    .tp-poster-studio {
      padding-bottom: 3rem;
    }
    .tp-poster-control-row {
      grid-template-columns: 1fr 1fr;
    }
    .tp-poster-field-wide {
      grid-column: 1 / -1;
    }
    .np-share-card.is-stage-card {
      padding: 1.1rem 1.15rem; max-height: none;
    }
    .np-share-card.is-stage-card .np-share-tier-track {
      grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.65rem;
    }
    .np-share-card.is-stage-card .np-share-item-title {
      font-size: 0.76rem;
    }
  }
`;
