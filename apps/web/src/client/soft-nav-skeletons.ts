import type { SoftNavRouteKind } from './soft-nav-routes.js';

function repeatHtml(count: number, renderItem: (index: number) => string): string {
  let out = '';
  for (let i = 0; i < count; i += 1) out += renderItem(i);
  return out;
}

const DISCOVER_SKELETON = `<div class="tp-skel-shell tp-skel-discover" data-soft-nav-skeleton="discover" aria-hidden="true">
  <div class="tp-skel-discover-main">
    <div class="tp-skel-mob-search tp-skel-shimmer"></div>
    <div class="tp-skel-filter-row">
      <div class="tp-skel-pill-group">
        <span class="tp-skel-pill tp-skel-shimmer"></span>
        <span class="tp-skel-pill tp-skel-shimmer"></span>
        <span class="tp-skel-pill tp-skel-shimmer"></span>
      </div>
      <span class="tp-skel-pill is-narrow tp-skel-shimmer"></span>
    </div>
    ${repeatHtml(3, () => `<div class="tp-skel-card tp-skel-feed-card">
      <div class="tp-skel-feed-body">
        <div class="tp-skel-meta-row">
          <span class="tp-skel-avatar tp-skel-shimmer"></span>
          <span class="tp-skel-line is-w35 tp-skel-shimmer"></span>
          <span class="tp-skel-chip tp-skel-shimmer"></span>
        </div>
        <span class="tp-skel-line is-title is-w70 tp-skel-shimmer"></span>
        <span class="tp-skel-line is-w92 tp-skel-shimmer"></span>
        <span class="tp-skel-line is-w64 tp-skel-shimmer"></span>
      </div>
      <span class="tp-skel-poster is-md tp-skel-shimmer"></span>
    </div>`)}
  </div>
  <aside class="tp-skel-discover-rail">
    <div class="tp-skel-search-box tp-skel-shimmer"></div>
    <div class="tp-skel-card tp-skel-rail-card">
      <span class="tp-skel-line is-w48 tp-skel-shimmer"></span>
      <div class="tp-skel-mini-grid">
        ${repeatHtml(4, () => `<span class="tp-skel-poster is-grid tp-skel-shimmer"></span>`)}
      </div>
    </div>
  </aside>
</div>`;

const SPACE_LIBRARY_SKELETON = `<div class="tp-skel-shell tp-skel-library" data-soft-nav-skeleton="space-library" aria-hidden="true">
  <div class="tp-skel-mob-only">
    <div class="tp-skel-mob-toolbar">
      <span class="tp-skel-mob-search-pill tp-skel-shimmer"></span>
      <span class="tp-skel-icon-box tp-skel-shimmer"></span>
      <span class="tp-skel-icon-box tp-skel-shimmer"></span>
      <span class="tp-skel-icon-box tp-skel-shimmer"></span>
    </div>
    <div class="tp-skel-mob-list">
      ${repeatHtml(5, () => `<div class="tp-skel-mob-row">
        <span class="tp-skel-poster is-sm tp-skel-shimmer"></span>
        <div class="tp-skel-mob-row-copy">
          <span class="tp-skel-line is-title is-w72 tp-skel-shimmer"></span>
          <div class="tp-skel-meta-row">
            <span class="tp-skel-chip tp-skel-shimmer"></span>
            <span class="tp-skel-line is-w40 tp-skel-shimmer"></span>
          </div>
          <span class="tp-skel-line is-w86 tp-skel-shimmer"></span>
        </div>
      </div>`)}
    </div>
  </div>
  <div class="tp-skel-desk-only tp-skel-workbench">
    <aside class="tp-skel-sidebar">
      <div class="tp-skel-sidebar-head">
        <span class="tp-skel-line is-title is-w40 tp-skel-shimmer"></span>
        <div class="tp-skel-pill-group">
          <span class="tp-skel-icon-box tp-skel-shimmer"></span>
          <span class="tp-skel-icon-box tp-skel-shimmer"></span>
        </div>
      </div>
      <div class="tp-skel-search-box tp-skel-shimmer"></div>
      <div class="tp-skel-tabs-row">
        <span class="tp-skel-line is-w28 tp-skel-shimmer"></span>
        <span class="tp-skel-line is-w28 tp-skel-shimmer"></span>
        <span class="tp-skel-line is-w28 tp-skel-shimmer"></span>
      </div>
      <div class="tp-skel-tree-list">
        ${repeatHtml(6, () => `<div class="tp-skel-tree-item">
          <span class="tp-skel-poster is-xs tp-skel-shimmer"></span>
          <span class="tp-skel-line is-w72 tp-skel-shimmer"></span>
        </div>`)}
      </div>
    </aside>
    <div class="tp-skel-stage">
      <div class="tp-skel-stage-hero">
        <span class="tp-skel-poster is-hero tp-skel-shimmer"></span>
        <div class="tp-skel-stage-meta">
          <span class="tp-skel-line is-hero-title is-w64 tp-skel-shimmer"></span>
          <div class="tp-skel-meta-row">
            <span class="tp-skel-chip tp-skel-shimmer"></span>
            <span class="tp-skel-line is-w35 tp-skel-shimmer"></span>
          </div>
          <div class="tp-skel-pill-group">
            <span class="tp-skel-pill tp-skel-shimmer"></span>
            <span class="tp-skel-pill tp-skel-shimmer"></span>
          </div>
        </div>
      </div>
      <div class="tp-skel-stage-body">
        <span class="tp-skel-line is-title is-w82 tp-skel-shimmer"></span>
        <span class="tp-skel-line is-w94 tp-skel-shimmer"></span>
        <span class="tp-skel-line is-w70 tp-skel-shimmer"></span>
      </div>
    </div>
  </div>
</div>`;

const SPACE_BLOG_SKELETON = `<div class="tp-skel-shell tp-skel-blog" data-soft-nav-skeleton="space-blog" aria-hidden="true">
  <div class="tp-skel-mob-only">
    <div class="tp-skel-mob-toolbar">
      <span class="tp-skel-mob-search-pill tp-skel-shimmer"></span>
      <span class="tp-skel-icon-box tp-skel-shimmer"></span>
      <span class="tp-skel-icon-box tp-skel-shimmer"></span>
    </div>
  </div>
  <div class="tp-skel-blog-grid">
    <aside class="tp-skel-sidebar tp-skel-desk-only">
      <div class="tp-skel-sidebar-head">
        <span class="tp-skel-line is-title is-w36 tp-skel-shimmer"></span>
        <span class="tp-skel-icon-box tp-skel-shimmer"></span>
      </div>
      <div class="tp-skel-search-box tp-skel-shimmer"></div>
      <div class="tp-skel-tabs-row">
        <span class="tp-skel-line is-w36 tp-skel-shimmer"></span>
        <span class="tp-skel-line is-w36 tp-skel-shimmer"></span>
      </div>
      <div class="tp-skel-tree-list">
        ${repeatHtml(5, () => `<span class="tp-skel-line is-w76 tp-skel-shimmer"></span>`)}
      </div>
    </aside>
    <div class="tp-skel-blog-stream">
      ${repeatHtml(4, () => `<div class="tp-skel-card tp-skel-feed-card">
        <div class="tp-skel-feed-body">
          <span class="tp-skel-line is-title is-w68 tp-skel-shimmer"></span>
          <span class="tp-skel-line is-w92 tp-skel-shimmer"></span>
          <span class="tp-skel-line is-w78 tp-skel-shimmer"></span>
          <span class="tp-skel-line is-w32 tp-skel-shimmer"></span>
        </div>
        <span class="tp-skel-poster is-md tp-skel-shimmer"></span>
      </div>`)}
    </div>
  </div>
</div>`;

const SPACE_PROFILE_SKELETON = `<div class="tp-skel-shell tp-skel-profile" data-soft-nav-skeleton="space-profile" aria-hidden="true">
  <div class="tp-skel-card tp-skel-profile-head">
    <div class="tp-skel-profile-id-col">
      <div class="tp-skel-profile-top">
        <span class="tp-skel-avatar is-lg tp-skel-shimmer"></span>
        <div class="tp-skel-profile-id">
          <span class="tp-skel-line is-hero-title is-w58 tp-skel-shimmer"></span>
          <span class="tp-skel-line is-w36 tp-skel-shimmer"></span>
        </div>
        <span class="tp-skel-pill is-narrow tp-skel-shimmer"></span>
      </div>
      <span class="tp-skel-line is-w84 tp-skel-shimmer"></span>
      <div class="tp-skel-meta-row">
        <span class="tp-skel-line is-w62 tp-skel-shimmer"></span>
      </div>
    </div>
    <div class="tp-skel-profile-about-col">
      <span class="tp-skel-line is-w36 tp-skel-shimmer"></span>
      <span class="tp-skel-line is-w94 tp-skel-shimmer"></span>
      <span class="tp-skel-line is-w76 tp-skel-shimmer"></span>
      <div class="tp-skel-pill-group">
        <span class="tp-skel-chip tp-skel-shimmer"></span>
        <span class="tp-skel-chip tp-skel-shimmer"></span>
        <span class="tp-skel-chip tp-skel-shimmer"></span>
      </div>
    </div>
  </div>
  <div class="tp-skel-strip">
    ${repeatHtml(6, () => `<span class="tp-skel-poster is-strip tp-skel-shimmer"></span>`)}
  </div>
  <div class="tp-skel-profile-split">
    <div class="tp-skel-profile-timeline">
      ${repeatHtml(3, () => `<div class="tp-skel-profile-tl-item">
        <div class="tp-skel-meta-row">
          <span class="tp-skel-chip tp-skel-shimmer"></span>
          <span class="tp-skel-line is-w28 tp-skel-shimmer"></span>
        </div>
        <span class="tp-skel-line is-title is-w68 tp-skel-shimmer"></span>
        <span class="tp-skel-line is-w92 tp-skel-shimmer"></span>
      </div>`)}
    </div>
    <div class="tp-skel-stack">
      ${repeatHtml(2, () => `<div class="tp-skel-card tp-skel-feed-card">
        <div class="tp-skel-feed-body">
          <span class="tp-skel-line is-title is-w60 tp-skel-shimmer"></span>
          <span class="tp-skel-line is-w90 tp-skel-shimmer"></span>
          <span class="tp-skel-line is-w54 tp-skel-shimmer"></span>
        </div>
        <span class="tp-skel-poster is-md tp-skel-shimmer"></span>
      </div>`)}
    </div>
  </div>
</div>`;

const WORK_SKELETON = `<div class="tp-skel-shell tp-skel-work" data-soft-nav-skeleton="work" aria-hidden="true">
  <div class="tp-skel-work-hero">
    <span class="tp-skel-poster is-hero tp-skel-shimmer"></span>
    <div class="tp-skel-work-hero-meta">
      <span class="tp-skel-line is-hero-title is-w68 tp-skel-shimmer"></span>
      <span class="tp-skel-line is-w42 tp-skel-shimmer"></span>
      <div class="tp-skel-pill-group">
        <span class="tp-skel-pill tp-skel-shimmer"></span>
        <span class="tp-skel-pill tp-skel-shimmer"></span>
        <span class="tp-skel-pill is-narrow tp-skel-shimmer"></span>
      </div>
    </div>
  </div>
  <div class="tp-skel-filter-row">
    <div class="tp-skel-pill-group">
      <span class="tp-skel-line is-title is-w22 tp-skel-shimmer"></span>
      <span class="tp-skel-line is-title is-w22 tp-skel-shimmer"></span>
    </div>
    <div class="tp-skel-pill-group">
      <span class="tp-skel-pill tp-skel-shimmer"></span>
      <span class="tp-skel-pill tp-skel-shimmer"></span>
    </div>
  </div>
  <div class="tp-skel-work-grid">
    ${repeatHtml(4, () => `<div class="tp-skel-card tp-skel-review-card">
      <div class="tp-skel-meta-row">
        <span class="tp-skel-avatar tp-skel-shimmer"></span>
        <span class="tp-skel-line is-w36 tp-skel-shimmer"></span>
        <span class="tp-skel-chip tp-skel-shimmer"></span>
      </div>
      <span class="tp-skel-line is-w92 tp-skel-shimmer"></span>
      <span class="tp-skel-line is-w82 tp-skel-shimmer"></span>
      <span class="tp-skel-line is-w54 tp-skel-shimmer"></span>
    </div>`)}
  </div>
</div>`;

const ARTICLE_SKELETON = `<div class="tp-skel-shell tp-skel-article" data-soft-nav-skeleton="article" aria-hidden="true">
  <div class="tp-skel-article-col">
    <span class="tp-skel-line is-hero-title is-w86 tp-skel-shimmer"></span>
    <span class="tp-skel-line is-hero-title is-w52 tp-skel-shimmer"></span>
    <div class="tp-skel-meta-row tp-skel-article-author">
      <span class="tp-skel-avatar tp-skel-shimmer"></span>
      <span class="tp-skel-line is-w32 tp-skel-shimmer"></span>
      <span class="tp-skel-line is-w20 tp-skel-shimmer"></span>
    </div>
    <div class="tp-skel-para">
      <span class="tp-skel-line is-w100 tp-skel-shimmer"></span>
      <span class="tp-skel-line is-w96 tp-skel-shimmer"></span>
      <span class="tp-skel-line is-w92 tp-skel-shimmer"></span>
      <span class="tp-skel-line is-w70 tp-skel-shimmer"></span>
    </div>
    <div class="tp-skel-para">
      <span class="tp-skel-line is-w100 tp-skel-shimmer"></span>
      <span class="tp-skel-line is-w94 tp-skel-shimmer"></span>
      <span class="tp-skel-line is-w88 tp-skel-shimmer"></span>
      <span class="tp-skel-line is-w60 tp-skel-shimmer"></span>
    </div>
  </div>
</div>`;

const TOPIC_SKELETON = `<div class="tp-skel-shell tp-skel-topic" data-soft-nav-skeleton="topic" aria-hidden="true">
  <div class="tp-skel-card tp-skel-topic-head">
    <span class="tp-skel-mosaic tp-skel-shimmer"></span>
    <div class="tp-skel-topic-meta">
      <span class="tp-skel-line is-hero-title is-w62 tp-skel-shimmer"></span>
      <span class="tp-skel-line is-w84 tp-skel-shimmer"></span>
      <div class="tp-skel-pill-group">
        <span class="tp-skel-pill tp-skel-shimmer"></span>
        <span class="tp-skel-pill tp-skel-shimmer"></span>
      </div>
    </div>
  </div>
  <div class="tp-skel-stack">
    ${repeatHtml(4, () => `<div class="tp-skel-card tp-skel-track-row">
      <span class="tp-skel-poster is-md tp-skel-shimmer"></span>
      <div class="tp-skel-feed-body">
        <span class="tp-skel-line is-title is-w58 tp-skel-shimmer"></span>
        <span class="tp-skel-chip tp-skel-shimmer"></span>
        <span class="tp-skel-line is-w86 tp-skel-shimmer"></span>
      </div>
    </div>`)}
  </div>
</div>`;

const SETTINGS_SKELETON = `<div class="tp-skel-shell tp-skel-settings" data-soft-nav-skeleton="settings" aria-hidden="true">
  <div class="tp-skel-settings-mob">
    <div class="tp-skel-card tp-skel-settings-acct">
      <span class="tp-skel-avatar is-lg tp-skel-shimmer"></span>
      <div class="tp-skel-feed-body">
        <span class="tp-skel-line is-title is-w48 tp-skel-shimmer"></span>
        <span class="tp-skel-line is-w32 tp-skel-shimmer"></span>
      </div>
    </div>
    <div class="tp-skel-card tp-skel-settings-group">
      ${repeatHtml(4, () => `<div class="tp-skel-settings-row">
        <span class="tp-skel-icon-box tp-skel-shimmer"></span>
        <div class="tp-skel-feed-body">
          <span class="tp-skel-line is-title is-w44 tp-skel-shimmer"></span>
          <span class="tp-skel-line is-w68 tp-skel-shimmer"></span>
        </div>
      </div>`)}
    </div>
  </div>
  <div class="tp-skel-settings-desk">
    <aside class="tp-skel-settings-rail">
      ${repeatHtml(4, () => `<span class="tp-skel-line is-nav tp-skel-shimmer"></span>`)}
    </aside>
    <div class="tp-skel-card tp-skel-settings-panel">
      <span class="tp-skel-line is-title is-w36 tp-skel-shimmer"></span>
      ${repeatHtml(4, () => `<div class="tp-skel-form-row">
        <span class="tp-skel-line is-w28 tp-skel-shimmer"></span>
        <span class="tp-skel-input tp-skel-shimmer"></span>
      </div>`)}
    </div>
  </div>
</div>`;

export const SOFT_NAV_SKELETON_TEMPLATES: Record<SoftNavRouteKind, string> = {
  discover: DISCOVER_SKELETON,
  'space-library': SPACE_LIBRARY_SKELETON,
  'space-blog': SPACE_BLOG_SKELETON,
  'space-profile': SPACE_PROFILE_SKELETON,
  work: WORK_SKELETON,
  article: ARTICLE_SKELETON,
  topic: TOPIC_SKELETON,
  settings: SETTINGS_SKELETON,
};

export function buildSoftNavSkeletonHtml(kind: SoftNavRouteKind): string {
  return SOFT_NAV_SKELETON_TEMPLATES[kind] || DISCOVER_SKELETON;
}

export function renderSoftNavSkeletonScript(): string {
  return `      const SOFT_NAV_SKELETONS = ${JSON.stringify(SOFT_NAV_SKELETON_TEMPLATES)};
      const renderSoftNavSkeleton = (kind) => SOFT_NAV_SKELETONS[kind] || SOFT_NAV_SKELETONS.discover;
`;
}
