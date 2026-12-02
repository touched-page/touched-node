export const NSFW_CSS = `
/* ── NSFW Content Rating: Quiet Muted Text Marker, Blur Veil & Controls (Dark + Light) ── */
.tp-nsfw-tag {
  display: inline-flex;
  align-items: center;
  font-family: var(--tp-font-mono);
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  line-height: 1;
  white-space: nowrap;
  flex-shrink: 0;
  vertical-align: baseline;
  margin-left: 0.35rem;
  color: var(--tp-ink-muted);
  background: transparent;
  border: none;
  padding: 0;
}
html[data-theme="light"] .tp-nsfw-tag {
  color: var(--tp-ink-muted);
}

.tp-nsfw-cover {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  cursor: pointer;
}
.tp-nsfw-cover:focus-visible {
  outline: 2px solid var(--tp-accent);
  outline-offset: 3px;
}
.tp-nsfw-cover.is-nsfw-revealed:focus-visible .tp-nsfw-reblur-chip {
  opacity: 1;
}
.tp-nsfw-cover > img {
  transition: filter 0.24s ease, transform 0.24s ease;
}
.tp-nsfw-cover.is-nsfw-blurred > img,
.poster-card:hover .tp-nsfw-cover.is-nsfw-blurred > img,
.tp-discover-sparse-cover.tp-nsfw-cover.is-nsfw-blurred:hover > img {
  filter: blur(16px) saturate(0.75) brightness(0.78);
  transform: scale(1.18);
}
.tp-nsfw-cover.is-nsfw-revealed > img {
  filter: none;
  transform: scale(1);
}
.tp-nsfw-cover.is-nsfw-blurred .poster-hover-quote {
  opacity: 0 !important;
  pointer-events: none;
}

.tp-nsfw-veil {
  position: absolute;
  inset: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.35rem;
  background: rgba(11, 17, 32, 0.26);
  transition: opacity 0.2s ease, background 0.2s ease;
  pointer-events: none;
}
.tp-nsfw-cover.is-nsfw-blurred:hover .tp-nsfw-veil {
  background: rgba(11, 17, 32, 0.18);
}
.tp-nsfw-cover.is-nsfw-revealed .tp-nsfw-veil {
  opacity: 0;
  pointer-events: none;
}
html[data-theme="light"] .tp-nsfw-veil {
  background: rgba(241, 245, 249, 0.32);
}
html[data-theme="light"] .tp-nsfw-cover.is-nsfw-blurred:hover .tp-nsfw-veil {
  background: rgba(241, 245, 249, 0.2);
}

.tp-nsfw-veil-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.28rem;
  padding: 0.26rem 0.56rem;
  border-radius: 999px;
  font-family: var(--tp-font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  line-height: 1;
  white-space: nowrap;
  color: #F8FAFC;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.24);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.28);
}
html[data-theme="light"] .tp-nsfw-veil-pill {
  color: #0F172A;
  background: rgba(255, 255, 255, 0.86);
  border-color: rgba(15, 23, 42, 0.18);
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.12);
}

.tp-nsfw-reblur-chip {
  position: absolute;
  left: 6px;
  bottom: 6px;
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: 0.22rem;
  padding: 0.18rem 0.42rem;
  border-radius: 999px;
  font-family: var(--tp-font-mono);
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  line-height: 1;
  color: #E2E8F0;
  background: rgba(15, 23, 42, 0.76);
  border: 1px solid rgba(255, 255, 255, 0.2);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.18s ease;
}
.tp-nsfw-cover.is-nsfw-revealed .tp-nsfw-reblur-chip {
  opacity: 0.88;
}
html[data-theme="light"] .tp-nsfw-reblur-chip {
  color: #0F172A;
  background: rgba(255, 255, 255, 0.88);
  border-color: rgba(15, 23, 42, 0.18);
}

.tp-nsfw-cover.is-nsfw-compact .tp-nsfw-veil-pill {
  padding: 0.2rem 0.42rem;
  font-size: 0.58rem;
  gap: 0.2rem;
  max-width: calc(100% - 10px);
}
.tp-nsfw-cover.is-nsfw-compact .tp-nsfw-veil-pill .tp-nsfw-eye-icon {
  width: 10px;
  height: 10px;
}
.tp-nsfw-cover.is-nsfw-compact .tp-nsfw-reblur-chip {
  left: 5px;
  bottom: 5px;
  width: 22px;
  height: 22px;
  padding: 0;
  gap: 0;
  justify-content: center;
}
.tp-nsfw-cover.is-nsfw-compact .tp-nsfw-reblur-chip > span {
  display: none;
}
.tp-nsfw-cover.is-nsfw-compact .tp-nsfw-reblur-chip .tp-nsfw-eye-icon {
  width: 11px;
  height: 11px;
}
@media (max-width: 640px) {
  .feed-mini-poster.tp-nsfw-cover .tp-nsfw-veil-pill,
  .essay-feed-cover.tp-nsfw-cover .tp-nsfw-veil-pill,
  .tp-blog-compact-card .pn-mob-cover.tp-nsfw-cover .tp-nsfw-veil-pill {
    padding: 0.14rem 0.28rem;
    font-size: 0.5rem;
    gap: 0.14rem;
    max-width: calc(100% - 8px);
  }
  .feed-mini-poster.tp-nsfw-cover .tp-nsfw-veil-pill .tp-nsfw-eye-icon,
  .essay-feed-cover.tp-nsfw-cover .tp-nsfw-veil-pill .tp-nsfw-eye-icon,
  .tp-blog-compact-card .pn-mob-cover.tp-nsfw-cover .tp-nsfw-veil-pill .tp-nsfw-eye-icon {
    width: 9px;
    height: 9px;
  }
}
.tp-micro-poster.tp-nsfw-cover .tp-nsfw-veil-pill,
.tp-share-candidate-thumb-wrap.tp-nsfw-cover .tp-nsfw-veil-pill,
.tp-batch-poster-img-wrap.tp-nsfw-cover .tp-nsfw-veil-pill,
.tm-board .poster-art-wrap.tp-nsfw-cover .tp-nsfw-veil-pill {
  width: 24px;
  height: 24px;
  padding: 0;
  gap: 0;
}
.tp-micro-poster.tp-nsfw-cover .tp-nsfw-veil-pill > span,
.tp-share-candidate-thumb-wrap.tp-nsfw-cover .tp-nsfw-veil-pill > span,
.tp-batch-poster-img-wrap.tp-nsfw-cover .tp-nsfw-veil-pill > span,
.tm-board .poster-art-wrap.tp-nsfw-cover .tp-nsfw-veil-pill > span,
.tp-micro-poster.tp-nsfw-cover .tp-nsfw-reblur-chip > span,
.tp-share-candidate-thumb-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip > span,
.tp-batch-poster-img-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip > span,
.tm-board .poster-art-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip > span {
  display: none;
}
@media (max-width: 768px) {
  .pn-edit-poster-wrap.tp-nsfw-cover .tp-nsfw-veil-pill {
    width: 24px;
    height: 24px;
    padding: 0;
    gap: 0;
  }
  .pn-edit-poster-wrap.tp-nsfw-cover .tp-nsfw-veil-pill > span,
  .pn-edit-poster-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip > span {
    display: none;
  }
  .pn-edit-poster-wrap.tp-nsfw-cover .tp-nsfw-reblur-chip {
    left: 4px;
    bottom: 4px;
    width: 20px;
    height: 20px;
    padding: 0;
    justify-content: center;
  }
}

/* Micro-thumbnails (<= 28px, e.g. 20x20 sidebar tree rows): crisp frosted slate tile, zero unclipped blur bleed */
.tp-nsfw-mini-thumb {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 4px;
  overflow: hidden;
  flex-shrink: 0;
  box-sizing: border-box;
  background: linear-gradient(145deg, rgba(51, 65, 85, 0.72) 0%, rgba(15, 23, 42, 0.88) 100%);
  border: 1px solid rgba(148, 163, 184, 0.34);
  color: #94A3B8;
}
html[data-theme="light"] .tp-nsfw-mini-thumb {
  background: linear-gradient(145deg, #E2E8F0 0%, #CBD5E1 100%);
  border-color: rgba(15, 23, 42, 0.16);
  color: #475569;
}
.pn-list-item.is-active .tp-nsfw-mini-thumb {
  border-color: rgba(147, 197, 253, 0.45);
  color: #E2E8F0;
}
html[data-theme="light"] .pn-list-item.is-active .tp-nsfw-mini-thumb {
  background: linear-gradient(145deg, #DBEAFE 0%, #E2E8F0 100%);
  border-color: rgba(37, 99, 235, 0.3);
  color: #1D4ED8;
}
.tp-nsfw-mini-eye {
  display: block;
  width: 11px;
  height: 11px;
  flex-shrink: 0;
}

/* Clipped medium thumbnails (>= 32px): ALWAYS blurred inside an overflow:hidden rounded wrapper */
.tp-add-work-thumb-wrap.is-nsfw-thumb-blurred > img,
.tp-work-picker-thumb-wrap.is-nsfw-thumb-blurred > img,
.pn-topic-collage-slot > img.is-nsfw-thumb-blur,
.pn-topic-work-thumb > img.is-nsfw-thumb-blur {
  filter: blur(8px) saturate(0.75) brightness(0.8);
  transform: scale(1.2);
}

.emby-ambient-bg.is-nsfw-backdrop-blurred,
.pn-hero-bg.is-nsfw-backdrop-blurred {
  filter: blur(28px) saturate(0.62) brightness(0.6) !important;
  transform: scale(1.24);
}
html[data-theme="light"] .emby-ambient-bg.is-nsfw-backdrop-blurred,
html[data-theme="light"] .pn-hero-bg.is-nsfw-backdrop-blurred {
  filter: blur(28px) saturate(0.55) brightness(0.92) !important;
}

.pn-hero-boxart-wrap {
  position: relative;
  z-index: 2;
  display: inline-flex;
  flex-shrink: 0;
  border-radius: 10px;
  overflow: hidden;
  isolation: isolate;
  margin-bottom: -10px;
  box-shadow: 0 20px 44px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.2);
}
html[data-theme="light"] .pn-hero-banner .pn-hero-boxart-wrap {
  box-shadow: 0 16px 36px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(15, 23, 42, 0.1);
}
.pn-hero-boxart-wrap > .pn-hero-boxart {
  display: block;
  margin-bottom: 0;
  border-radius: 0;
  box-shadow: none !important;
}
@media (max-width: 768px) {
  .pn-hero-boxart-wrap {
    margin-bottom: 0;
  }
}
.tp-share-poster-wrap {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  border-radius: 8px;
  overflow: hidden;
  isolation: isolate;
  border: 1px solid var(--tp-border-strong);
  background: var(--tp-bg-solid);
}
.tp-share-candidate-thumb-wrap {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  border-radius: 6px;
  overflow: hidden;
  isolation: isolate;
  border: 1px solid var(--tp-border);
  background: var(--tp-bg-inset);
}
.tp-share-poster-wrap > .tp-share-poster,
.tp-share-candidate-thumb-wrap > .tp-share-candidate-thumb {
  display: block;
  border: none;
  border-radius: 0;
}

/* ── Settings & Poster Studio NSFW Segmented Controls ── */
.tp-nsfw-segmented {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  width: fit-content;
  max-width: 100%;
  flex-wrap: wrap;
  gap: 3px;
  padding: 3px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.52);
  border: 1px solid var(--tp-border);
}
html[data-theme="light"] .tp-nsfw-segmented {
  background: rgba(15, 23, 42, 0.05);
  border-color: rgba(15, 23, 42, 0.12);
}

.tp-nsfw-seg-btn {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: var(--tp-ctrl-sm, 32px);
  padding: 0 0.78rem;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--tp-ink-secondary);
  font-family: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}
.tp-nsfw-seg-btn:hover {
  color: var(--tp-ink);
  background: rgba(148, 163, 184, 0.12);
}
.tp-nsfw-seg-btn.is-active {
  color: #F8FAFC;
  background: rgba(59, 130, 246, 0.26);
  border-color: rgba(96, 165, 250, 0.45);
}
html[data-theme="light"] .tp-nsfw-seg-btn {
  color: #475569;
}
html[data-theme="light"] .tp-nsfw-seg-btn:hover {
  color: #0F172A;
  background: rgba(15, 23, 42, 0.06);
}
html[data-theme="light"] .tp-nsfw-seg-btn.is-active {
  color: #1D4ED8;
  background: #FFFFFF;
  border-color: rgba(37, 99, 235, 0.34);
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
}

/* ── Work Editor & Post Editor NSFW Toggle Switch ── */
.tp-nsfw-editor-toggle {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.tp-nsfw-check-label {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  cursor: pointer;
  font-size: 0.86rem;
  font-weight: 600;
  color: var(--tp-ink);
  user-select: none;
}
.tp-nsfw-check-label input[type="checkbox"] {
  width: 16px;
  height: 16px;
  accent-color: var(--tp-accent, #3B82F6);
  cursor: pointer;
  margin: 0;
}
.tp-nsfw-editor-hint {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.45;
  color: var(--tp-ink-secondary);
}
.tp-nsfw-auto-suggest {
  margin: 0.25rem 0 0;
  font-size: 0.76rem;
  color: var(--tp-accent-text, #60A5FA);
}
html[data-theme="light"] .tp-nsfw-auto-suggest {
  color: #1D4ED8;
}

/* ── Poster Studio NSFW Control Bar & Preview Blur ── */
.tp-poster-nsfw-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  padding-top: 0.65rem;
  border-top: 1px solid var(--tp-border);
}
@media (max-width: 768px) {
  .tp-poster-nsfw-bar {
    flex-direction: column;
    align-items: stretch;
    gap: 0.42rem;
  }
  .tp-poster-nsfw-bar .tp-nsfw-segmented {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    width: 100%;
    box-sizing: border-box;
    flex-wrap: nowrap;
  }
  .tp-poster-nsfw-bar .tp-nsfw-seg-btn {
    width: 100%;
    min-width: 0;
    padding: 0 0.36rem;
    font-size: 0.76rem;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
.np-share-item-thumb-wrap {
  position: relative;
  display: block;
  width: 100%;
  border-radius: 7px;
  overflow: hidden;
  isolation: isolate;
  border: 1px solid var(--tp-poster-hairline);
  background: var(--tp-bg-inset);
}
.np-share-item-thumb-wrap > img.np-share-thumb {
  width: 100%;
  border: none;
  border-radius: 0;
}
.np-share-item-thumb-wrap.is-poster-nsfw-blur > img.np-share-thumb {
  filter: blur(14px) saturate(0.75) brightness(0.78);
  transform: scale(1.18);
}
.np-share-item-thumb-wrap .tp-nsfw-veil {
  pointer-events: none;
}
`;
