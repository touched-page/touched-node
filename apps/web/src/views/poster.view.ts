import { escapeHtml } from '@touched/widgets';
import { makeEditorialCoverDataUri, type DemoUserStudy, type DemoWork } from '../data.js';
import {
  cleanPersonName,
  cleanWorkTitle,
  getRatingSemanticLabel,
  getSystemList,
  localizedPersonName,
  localizedWorkTitle,
  workImageUrl,
  t,
  withDisplayContext,
} from '../i18n.js';
import { buildNsfwCoverPresentation, isWorkNsfw } from '../utils/nsfw.js';
import {
  resolvePersonalCategory,
  resolvePersonalCoverUrl,
  resolvePersonalNsfw,
  resolvePersonalTitle,
} from '../utils/personal-overlay.js';
import { renderPageLayout, type CustomSpaceTabItem, type RenderDisplayContext } from '../layout.js';
import { currentPersonalNodeState } from '../utils/auth-path.js';
import { buildDiscourseExportPayload, renderCopyDiscourseButton } from '../utils/discourse-markdown.js';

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

export function renderPosterStudioPage(vm: PosterStudioViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { study, works } = vm;
    const options = vm.options ?? {};
  const activeTopic = options.topicId
    ? study.topics.find((tp) => tp.id === options.topicId || tp.title === options.topicId)
    : undefined;
  const activeCategory = ['game', 'screen', 'book', 'audio'].includes(options.category || '')
    ? options.category!
    : 'all';

  const parsedTiers =
    options.tiersParam === 'top2'
      ? [5, 4]
      : (options.tiersParam || '')
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((n) => [5, 4, 3, 2, 1].includes(n));
  const activeTiers = new Set<number>(parsedTiers.length ? parsedTiers : [5, 4, 3, 2, 1]);

  const ownerName = cleanPersonName(localizedPersonName(study.displayName, study.handle));
  const defaultSuffix = t('tasteBoard2');
  const defaultTitle = `${ownerName} · ${activeTopic ? activeTopic.title : defaultSuffix}`;

  const isOwner = Boolean(vm.display.viewer?.handle && vm.display.viewer.handle === study.handle);
  const visibleStates = [...study.states]
    .filter((st) => getSystemList(st) !== 'archive')
    .sort((a, b) => (a.tierOrder ?? 0) - (b.tierOrder ?? 0));

  const posterWorks = visibleStates.map((st) => {
    const w = works[st.workId];
    const globalNsfw = isWorkNsfw(w);
    const itemNsfw = resolvePersonalNsfw({ state: st, work: w, isOwner });
    const noProxy = globalNsfw || itemNsfw;
    const rawTitle = localizedWorkTitle(w) || st.workTitle;
    const cleanTitle = resolvePersonalTitle(st, cleanWorkTitle(rawTitle));
    const effCat = resolvePersonalCategory(st, w);
    const cov =
      resolvePersonalCoverUrl({ customCoverUrl: st.customCoverUrl, globalCoverUrl: w?.coverUrl, isOwner }) ||
      makeEditorialCoverDataUri(cleanTitle, effCat.toUpperCase());
    const topicsMap: Record<string, number> = {};
    for (const tp of study.topics) {
      const item = tp.items.find((i) => i.workId === st.workId);
      if (item) {
        topicsMap[tp.id] =
          item.topicScore && item.topicScore >= 1 && item.topicScore <= 5
            ? item.topicScore
            : st.rating && st.rating >= 1 && st.rating <= 5
              ? st.rating
              : 5;
      }
    }
    return {
      workId: st.workId,
      cleanTitle,
      category: effCat,
      coverUrl: workImageUrl(cov, noProxy),
      isNsfw: itemNsfw,
      noProxy,
      isPrivate: st.visibility === 'private',
      globalTier: st.rating && [5, 4, 3, 2, 1].includes(st.rating) ? st.rating : 0,
      topics: topicsMap,
    };
  });
  const hasPrivateWorks = isOwner && posterWorks.some((w) => w.isPrivate);

  const globalLabels: Record<string, string> = {
    '5': study.tierLabels?.['5'] || getRatingSemanticLabel(5)!,
    '4': study.tierLabels?.['4'] || getRatingSemanticLabel(4)!,
    '3': study.tierLabels?.['3'] || getRatingSemanticLabel(3)!,
    '2': study.tierLabels?.['2'] || getRatingSemanticLabel(2)!,
    '1': study.tierLabels?.['1'] || getRatingSemanticLabel(1)!,
  };

  const tierMeta = ([5, 4, 3, 2, 1] as const).map((tier) => {
    const key = String(tier) as '5' | '4' | '3' | '2' | '1';
    const label = activeTopic?.tierLabels?.[key] || globalLabels[key];
    const bg = `var(--tp-tier-${tier}-bg)`;
    const items = posterWorks.filter((w) => {
      if (w.isPrivate) return false;
      if (activeCategory !== 'all' && w.category !== activeCategory) return false;
      const wTier = activeTopic ? (w.topics[activeTopic.id] ?? 0) : w.globalTier;
      return wTier === tier;
    });
    return { tier, label, bg, items, enabled: activeTiers.has(tier) };
  });

  const totalVisibleItems = tierMeta
    .filter((r) => r.enabled)
    .reduce((sum, r) => sum + r.items.length, 0);
  const rankedCountTplPlural = t('poster.rankedCount', { count: '{count}' });
  const rankedCountTplSingular = t('poster.rankedCountOne', { count: '{count}' });
  const renderRankedCountHtml = (count: number) => {
    const tpl = count === 1 ? rankedCountTplSingular : rankedCountTplPlural;
    const parts = tpl.split('{count}');
    return `${escapeHtml(parts[0] ?? '')}<span data-share-total-count>${count}</span>${escapeHtml(parts.slice(1).join('{count}'))}`;
  };
  const topicEligibleCount = (topicId: string) =>
    posterWorks.filter((w) => !w.isPrivate && (w.topics[topicId] ?? 0) >= 1).length;

  const topicsPayload = study.topics.map((tp) => ({
    id: tp.id,
    title: tp.title,
    tierLabels: tp.tierLabels || {},
  }));
  const discoursePayload = buildDiscourseExportPayload({ study, works, origin: vm.siteOrigin || 'https://touched.page' });
  const hasPublicExport = discoursePayload.items.length > 0;
  const posterNsfwOptions = [
    ['blur', t('nsfw.posterBlur')],
    ['exclude', t('nsfw.posterExclude')],
    ['show', t('nsfw.posterShow')],
  ] as const;
  const renderShareItem = (item: (typeof posterWorks)[number]) => {
    const nc = buildNsfwCoverPresentation(item.isNsfw, { modeOverride: 'blur', compact: false });
    return `<div class="np-share-item" data-share-item-nsfw="${item.isNsfw}"><span class="np-share-item-thumb-wrap${item.isNsfw ? ' is-poster-nsfw-blur' : ''}"><img referrerpolicy="no-referrer" src="${escapeHtml(item.coverUrl)}" alt="${escapeHtml(item.cleanTitle)}" title="${escapeHtml(item.cleanTitle)}" class="np-share-thumb"${nc.imgAttrs}${item.noProxy && !nc.isNsfw ? ' data-no-proxy="1"' : ''} />${item.isNsfw ? nc.veilHtml : ''}</span><span class="np-share-item-title">${escapeHtml(item.cleanTitle)}</span></div>`;
  };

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

  const bodyHtml = `
    <div class="tp-poster-studio"
      data-poster-studio
      data-poster-nsfw-active="blur"
      data-discourse-export="${escapeHtml(JSON.stringify(discoursePayload))}"
      data-poster-handle="${escapeHtml(study.handle)}"
      data-poster-owner-name="${escapeHtml(ownerName)}"
      data-poster-default-suffix="${escapeHtml(defaultSuffix)}"
      data-poster-global-labels="${escapeHtml(JSON.stringify(globalLabels))}"
      data-poster-topics="${escapeHtml(JSON.stringify(topicsPayload))}"
      data-poster-works="${escapeHtml(JSON.stringify(posterWorks))}">
      <h1 class="sr-only">${t('shareTastePoster')}</h1>
      <header class="tp-poster-topbar tp-poster-action-bar tp-mobile-smart-sticky" data-poster-action-bar data-mobile-smart-sticky>
        <div class="tp-poster-topbar-actions">
          <span role="status" class="sr-only" data-copy-md-status aria-live="polite"></span>
          ${hasPublicExport ? renderCopyDiscourseButton('poster', { className: 'pill tp-icon-pill tp-icon-btn tp-copy-md-btn' }) : ''}
          <button type="button" class="tp-btn-solid tp-btn-sm" data-download-share-png>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            <span>${t('downloadHighResolutionPng')}</span>
          </button>
        </div>
      </header>

      <section class="tp-poster-controls" aria-label="Poster curation controls">
        <div class="tp-poster-control-row">
          <label class="tp-poster-field">
            <span class="tp-poster-field-label">${t('poster.scope')}</span>
            <select name="topic" data-poster-scope data-tp-select class="tp-input tp-input-sm">
              <option value="" ${!activeTopic ? 'selected' : ''}>${t('library.globalRankings')}</option>
              ${study.topics
                .map(
                  (tp) =>
                    `<option value="${escapeHtml(tp.id)}" ${activeTopic?.id === tp.id ? 'selected' : ''}>${escapeHtml(tp.title)} (${topicEligibleCount(tp.id)})</option>`,
                )
                .join('')}
            </select>
          </label>

          <label class="tp-poster-field">
            <span class="tp-poster-field-label">${t('sidebar.filterType')}</span>
            <select name="cat" data-poster-cat data-tp-select class="tp-input tp-input-sm">
              <option value="all" ${activeCategory === 'all' ? 'selected' : ''}>${t('library.allTypes')}</option>
              <option value="game" ${activeCategory === 'game' ? 'selected' : ''}>${t('library.games')}</option>
              <option value="screen" ${activeCategory === 'screen' ? 'selected' : ''}>${t('library.screen')}</option>
              <option value="book" ${activeCategory === 'book' ? 'selected' : ''}>${t('library.books')}</option>
              <option value="audio" ${activeCategory === 'audio' ? 'selected' : ''}>${t('library.audio')}</option>
            </select>
          </label>

          <label class="tp-poster-field tp-poster-field-wide">
            <span class="tp-poster-field-label">${t('poster.boardTitle')}</span>
            <input type="text" data-poster-title-input class="tp-input tp-input-sm" value="${escapeHtml(defaultTitle)}" aria-label="${t('poster.boardTitle')}" />
          </label>
        </div>

        <div class="tp-poster-tiers-bar">
          <div class="tp-poster-tier-toggles" role="group" aria-label="Included rating tiers">
            ${tierMeta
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
            ${posterNsfwOptions.map(([mode, label]) => `<button type="button" class="tp-nsfw-seg-btn${mode === 'blur' ? ' is-active' : ''}" data-poster-nsfw-mode="${mode}" aria-pressed="${mode === 'blur'}">${escapeHtml(label)}</button>`).join('')}
          </div>
          ${hasPrivateWorks ? `<label class="tp-nsfw-check-label tp-poster-private-toggle"><input type="checkbox" data-poster-include-private /><span>${escapeHtml(t('poster.includePrivate'))}</span></label>` : ''}
        </div>
      </section>

      <div id="np-share-modal" class="tp-poster-stage" role="region" aria-label="${t('shareTastePoster')}">
        <div class="np-share-card is-stage-card">
          <div class="np-share-head">
            <div>
              <div data-share-modal-title style="font-size:1.18rem;font-weight:800;color:var(--tp-ink);">${escapeHtml(defaultTitle)}</div>
              <div style="font-size:0.78rem;color:var(--tp-ink-secondary);margin-top:0.2rem;font-variant-numeric:tabular-nums;">touched.page/@${escapeHtml(study.handle)} · <span data-share-total-label data-tpl-plural="${escapeHtml(rankedCountTplPlural)}" data-tpl-singular="${escapeHtml(rankedCountTplSingular)}">${renderRankedCountHtml(totalVisibleItems)}</span></div>
            </div>
          </div>
          <div class="np-share-tiers">
            ${tierMeta
              .map(
                (r) => `
                <div class="np-share-tier-row" data-share-tier="${r.tier}" data-tier-enabled="${r.enabled ? 'true' : 'false'}" style="${!r.enabled || r.items.length === 0 ? 'display:none;' : ''}">
                  <div class="np-share-tier-head">
                    <span class="np-share-tier-pill" data-share-tier-label style="background:${r.bg};">${escapeHtml(r.label)}</span>
                    <span class="np-share-tier-count" data-share-tier-count>${r.items.length}</span>
                  </div>
                  <div class="np-share-tier-track" data-share-tier-track>
                    ${r.items.map(renderShareItem).join('')}
                  </div>
                </div>`,
              )
              .join('')}
          </div>
          <div class="np-share-foot">
            <div style="font-size:0.78rem;color:var(--tp-ink-secondary);font-family:var(--tp-font-mono);">touched.page/@${escapeHtml(study.handle)}</div>
          </div>
        </div>
      </div>
    </div>
  `;

    return renderPageLayout({
      title: `${defaultTitle} · ${t('shareTastePoster')}`,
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
