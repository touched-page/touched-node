import { escapeHtml } from '@touched/widgets';
import type { DemoUserStudy, DemoWork } from '../data.js';
import { t, withDisplayContext } from '../i18n.js';
import { renderPageLayout, type CustomSpaceTabItem, type RenderDisplayContext } from '../layout.js';
import { serializeJsonForScriptTag } from '../client/runtime-config.js';
import { currentPersonalNodeState } from '../utils/auth-path.js';
import { buildDiscourseExportPayload, renderCopyDiscourseButton } from '../utils/discourse-markdown.js';
import { buildPosterStudioPayload, filterPosterRows } from '../utils/poster-data.js';

export interface PosterStudioOptions {
  topicId?: string;
  category?: string;
  tiersParam?: string;
}

export interface PosterStudioViewModel {
  display: RenderDisplayContext;
  siteOrigin?: string;
  study: DemoUserStudy;
  works: Record<string, DemoWork>;
  options?: PosterStudioOptions;
}

const POSTER_THEME_TOGGLE_SVG =
  '<svg class="tp-poster-theme-icon is-sun" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>' +
  '<svg class="tp-poster-theme-icon is-moon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

const POSTER_DOWNLOAD_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';

const POSTER_SCREENSHOT_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2"/><path d="M4 16v2a2 2 0 0 0 2 2h2"/><path d="M16 4h2a2 2 0 0 1 2 2v2"/><path d="M16 20h2a2 2 0 0 0 2-2v-2"/><rect x="8" y="8" width="8" height="8" rx="1.5"/></svg>';

const POSTER_BACK_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>';

export function renderPosterStudioPage(vm: PosterStudioViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { study, works } = vm;
    const options = vm.options ?? {};
    const isOwner = Boolean(vm.display.viewer?.handle && vm.display.viewer.handle === study.handle);

    const payload = buildPosterStudioPayload({
      study,
      works,
      isOwner,
      topicId: options.topicId,
      category: options.category,
      tiersParam: options.tiersParam,
    });

    const initialFiltered = filterPosterRows(payload, {
      scopeTopicId: payload.initialScope,
      category: payload.initialCategory,
      nsfwMode: payload.initialNsfwMode,
      includePrivate: false,
      enabledTiers: payload.initialTiers,
    });

    const hasPrivateWorks = isOwner && payload.works.some((w) => w.isPrivate);
    const topicEligibleCount = (topicId: string) =>
      payload.works.filter((w) => !w.isPrivate && (w.topics[topicId] ?? 0) >= 1).length;

    const renderRankedCountHtml = (count: number) => {
      const tpl = count === 1 ? payload.rankedCountTplSingular : payload.rankedCountTplPlural;
      const parts = tpl.split('{count}');
      return `${escapeHtml(parts[0] ?? '')}<span data-share-total-count>${count}</span>${escapeHtml(parts.slice(1).join('{count}'))}`;
    };

    const initialVisibleItems = initialFiltered.visibleRows.flatMap((r) => r.items);
    const initialNsfwCount = initialVisibleItems.filter((w) => w.isNsfw).length;
    const initialWorkIds = initialVisibleItems.map((w) => w.workId).join(',');

    const discoursePayload = buildDiscourseExportPayload({
      study,
      works,
      origin: vm.siteOrigin || 'https://touched.page',
    });
    const hasPublicExport = discoursePayload.items.length > 0;
    const posterNsfwOptions = [
      ['blur', t('nsfw.posterBlur')],
      ['exclude', t('nsfw.posterExclude')],
      ['show', t('nsfw.posterShow')],
    ] as const;

    const isPersonalNode = Boolean(currentPersonalNodeState());
    const libraryHref = isPersonalNode ? '/?tab=library' : `/@${encodeURIComponent(study.handle)}?tab=library`;
    const customSpaceTabs: CustomSpaceTabItem[] = [
      {
        id: 'return',
        label: t('library'),
        href: libraryHref,
        active: false,
        attrs: 'data-pill-return-link="poster" data-return-kind="library"',
      },
      {
        id: 'poster',
        label: t('nav.pillPoster'),
        active: true,
        attrs: 'aria-current="page" data-poster-pill-current',
      },
    ];

    const noscriptRowsHtml = initialFiltered.visibleRows
      .map(
        (r) =>
          `<div class="tp-poster-noscript-row"><strong>${escapeHtml(r.label)} (${r.items.length})</strong><p>${r.items
            .map((item) => escapeHtml(item.cleanTitle))
            .join(' · ')}</p></div>`,
      )
      .join('');

    const bodyHtml = `
    <div class="tp-poster-studio"
      data-poster-studio
      data-poster-nsfw-active="${payload.initialNsfwMode}"
      data-discourse-export="${escapeHtml(JSON.stringify(discoursePayload))}"
      data-poster-handle="${escapeHtml(payload.handle)}">
      <script type="application/json" id="tp-poster-data">${serializeJsonForScriptTag(payload)}</script>
      <h1 class="sr-only">${t('shareTastePoster')}</h1>
      <header class="tp-poster-topbar tp-poster-action-bar tp-mobile-smart-sticky" data-poster-action-bar data-mobile-smart-sticky>
        <button type="button" class="tp-btn-outline tp-btn-sm tp-poster-ss-close-btn" data-poster-screenshot-close hidden>
          ${POSTER_BACK_ICON_SVG}
          <span>${escapeHtml(t('poster.exitScreenshotView'))}</span>
        </button>
        <span class="tp-poster-bar-count" data-share-total-label data-tpl-plural="${escapeHtml(payload.rankedCountTplPlural)}" data-tpl-singular="${escapeHtml(payload.rankedCountTplSingular)}">${renderRankedCountHtml(initialFiltered.totalVisible)}</span>
        <div class="tp-poster-topbar-actions">
          <span role="status" class="sr-only" data-copy-md-status aria-live="polite"></span>
          <button type="button" class="pill tp-icon-pill tp-icon-btn tp-poster-theme-btn"
            data-poster-theme-toggle
            data-label-light="${escapeHtml(t('poster.switchToLight'))}"
            data-label-dark="${escapeHtml(t('poster.switchToDark'))}"
            title="${escapeHtml(t('poster.switchToLight'))}"
            aria-label="${escapeHtml(t('poster.switchToLight'))}">
            ${POSTER_THEME_TOGGLE_SVG}
            <span class="sr-only" data-poster-theme-label>${escapeHtml(t('poster.switchToLight'))}</span>
          </button>
          ${hasPublicExport ? renderCopyDiscourseButton('poster', { className: 'pill tp-icon-pill tp-icon-btn tp-copy-md-btn' }) : ''}
          <button type="button" class="tp-btn-solid tp-btn-sm" data-download-share-png>
            ${POSTER_DOWNLOAD_ICON_SVG}
            <span data-download-label>${t('downloadHighResolutionPng')}</span>
          </button>
        </div>
      </header>

      <section class="tp-poster-controls" aria-label="Poster curation controls">
        <div class="tp-poster-control-row">
          <label class="tp-poster-field">
            <span class="tp-poster-field-label">${t('poster.scope')}</span>
            <select name="topic" data-poster-scope data-tp-select class="tp-input tp-input-sm">
              <option value="" ${!payload.initialScope ? 'selected' : ''}>${t('library.globalRankings')}</option>
              ${payload.topics
                .map(
                  (tp) =>
                    `<option value="${escapeHtml(tp.id)}" ${payload.initialScope === tp.id ? 'selected' : ''}>${escapeHtml(tp.title)} (${topicEligibleCount(tp.id)})</option>`,
                )
                .join('')}
            </select>
          </label>

          <label class="tp-poster-field">
            <span class="tp-poster-field-label">${t('sidebar.filterType')}</span>
            <select name="cat" data-poster-cat data-tp-select class="tp-input tp-input-sm">
              <option value="all" ${payload.initialCategory === 'all' ? 'selected' : ''}>${t('library.allTypes')}</option>
              <option value="game" ${payload.initialCategory === 'game' ? 'selected' : ''}>${t('library.games')}</option>
              <option value="screen" ${payload.initialCategory === 'screen' ? 'selected' : ''}>${t('library.screen')}</option>
              <option value="book" ${payload.initialCategory === 'book' ? 'selected' : ''}>${t('library.books')}</option>
              <option value="audio" ${payload.initialCategory === 'audio' ? 'selected' : ''}>${t('library.audio')}</option>
            </select>
          </label>

          <label class="tp-poster-field tp-poster-field-wide">
            <span class="tp-poster-field-label">${t('poster.boardTitle')}</span>
            <input type="text" data-poster-title-input maxlength="80" class="tp-input tp-input-sm" value="${escapeHtml(payload.defaultTitle)}" aria-label="${t('poster.boardTitle')}" />
          </label>
        </div>

        <div class="tp-poster-tiers-bar">
          <div class="tp-poster-tier-toggles" role="group" aria-label="Included rating tiers">
            ${initialFiltered.allRows
              .map(
                (r) => `
                <button type="button" class="tp-poster-tier-btn ${r.enabled ? 'is-active' : ''}" data-poster-tier-toggle="${r.tier}" data-tier="${r.tier}" aria-pressed="${r.enabled ? 'true' : 'false'}">
                  <svg class="tp-poster-tier-check" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                  <span data-poster-tier-btn-label="${r.tier}">${escapeHtml(r.label)}</span>
                  <span class="tp-poster-tier-btn-count" data-poster-tier-btn-count="${r.tier}">${r.items.length}</span>
                </button>`,
              )
              .join('')}
          </div>
          <div class="tp-poster-presets">
            <button type="button" class="tp-poster-preset-btn" data-poster-tier-preset="top2">${t('poster.top2Only')}</button>
            <button type="button" class="tp-poster-preset-btn" data-poster-tier-preset="all">${t('poster.allTiers')}</button>
          </div>
        </div>

        <div class="tp-poster-nsfw-bar">
          <span class="tp-poster-field-label">${escapeHtml(t('nsfw.posterModeLabel'))}</span>
          <div class="tp-nsfw-segmented" role="group" aria-label="${escapeHtml(t('nsfw.posterModeLabel'))}" data-poster-nsfw-group>
            ${posterNsfwOptions
              .map(
                ([mode, label]) =>
                  `<button type="button" class="tp-nsfw-seg-btn${mode === payload.initialNsfwMode ? ' is-active' : ''}" data-poster-nsfw-mode="${mode}" aria-pressed="${mode === payload.initialNsfwMode}">${escapeHtml(label)}</button>`,
              )
              .join('')}
          </div>
          ${hasPrivateWorks ? `<label class="tp-nsfw-check-label tp-poster-private-toggle"><input type="checkbox" data-poster-include-private /><span>${escapeHtml(t('poster.includePrivate'))}</span></label>` : ''}
        </div>
      </section>

      <div class="tp-poster-cors-notice" data-poster-cors-notice role="note" hidden>
        <p class="tp-poster-cors-notice-text" data-poster-cors-notice-text>${escapeHtml(t('poster.corsNotice'))}</p>
        <div class="tp-poster-cors-notice-actions">
          <button type="button" class="tp-btn-solid tp-btn-sm tp-poster-ss-open-btn" data-poster-screenshot-open>
            ${POSTER_SCREENSHOT_ICON_SVG}
            <span>${escapeHtml(t('poster.screenshotView'))}</span>
          </button>
          <a href="/extension.zip" class="tp-btn-outline tp-btn-sm tp-poster-ext-link" download>${escapeHtml(t('poster.getExtension'))}</a>
        </div>
      </div>

      <section class="tp-poster-stage" data-poster-stage role="region" aria-label="${t('shareTastePoster')}">
        <div class="tp-poster-canvas-frame">
          <canvas
            class="tp-poster-canvas"
            data-poster-canvas
            width="2160"
            height="800"
            aria-label="${escapeHtml(payload.defaultTitle)}"
            data-poster-rendered-count="${initialFiltered.totalVisible}"
            data-poster-rendered-nsfw-count="${initialNsfwCount}"
            data-poster-rendered-nsfw-blurred="${initialNsfwCount}"
            data-poster-rendered-work-ids="${escapeHtml(initialWorkIds)}"></canvas>
          <div class="tp-poster-loading-veil" data-poster-loading hidden aria-live="polite">
            <span class="tp-poster-loading-pill">
              <span class="tp-poster-loading-dot" aria-hidden="true"></span>
              <span>${escapeHtml(payload.loadingLabel)}</span>
            </span>
          </div>
        </div>
        <div class="tp-poster-screenshot-view" data-poster-screenshot-view hidden>
          <div class="tp-poster-ss-frame" data-poster-screenshot-frame data-poster-theme="dark" data-poster-cols="4"></div>
        </div>
        <noscript>
          <div class="tp-poster-noscript">
            <div class="tp-poster-noscript-head">
              <strong>${escapeHtml(payload.defaultTitle)}</strong>
              <span>${escapeHtml(payload.watermark)}</span>
            </div>
            ${noscriptRowsHtml || `<p class="tp-poster-noscript-empty">${escapeHtml(payload.emptyLabel)}</p>`}
          </div>
        </noscript>
      </section>
    </div>
  `;

    return renderPageLayout({
      title: `${payload.defaultTitle} · ${t('shareTastePoster')}`,
      activeNav: 'work',
      customSpaceTabs,
      customSpaceTabsLabel: t('shareTastePoster'),
      bodyHtml,
      locale: vm.display.locale,
      currentUser: vm.display.viewer,
      tierLabels: vm.display.tierLabels,
      avatars: vm.display.avatars,
      hideFooter: true,
    });
  });
}
