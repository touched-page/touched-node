import { escapeHtml } from '@touched/widgets';
import type { DemoUserStudy, DemoWork } from '../data.js';
import {
  cleanWorkTitle,
  getCategoryBadgeLabel,
  localizedWorkTitle,
  t,
  withDisplayContext,
} from '../i18n.js';
import { renderPageLayout, type CustomSpaceTabItem, type RenderDisplayContext } from '../layout.js';
import { currentPersonalNodeState } from '../utils/auth-path.js';
import { isWorkNsfw, renderNsfwBadgeHtml } from '../utils/nsfw.js';
import { renderWorkCoverBox } from './work-cover.js';
import { resolveWorksSearchReturnContext } from '../utils/return-context.js';
import { filterPublicSourceRefs, groupSourceRefsByNamespace, renderSourceBadgeSvg } from '../utils/verified-sources.js';
import {
  CATALOG_GLOBE_ICON,
  renderCatalogMediaPills,
  renderCatalogSkeletonRows,
  type CatalogMediaFilter,
} from './library-add-work.js';
import { renderWorkEditorWorkspace } from './work-editor-workspace.js';

export type WorksSearchStudioTab = 'search' | 'create';

export interface WorksSearchPageInput {
  display: RenderDisplayContext;
  query: string;
  media: CatalogMediaFilter;
  works: DemoWork[];
  inLibraryIds: Set<string>;
  loginPath: string;
  tab?: WorksSearchStudioTab;
  from?: string;
  referer?: string;
  requestOrigin?: string;
  viewerHandle?: string | null;
  study?: DemoUserStudy | null;
  initialSourceUrl?: string;
  catalogEdgeUrl?: string;
  catalogEdgeToken?: string;
  catalogEdgeTokenExp?: number;
  tierLabels?: Partial<Record<'5' | '4' | '3' | '2' | '1', string>>;
}

const SEARCH_ICON_SVG =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';

const CLEAR_ICON_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

const EXTERNAL_ARROW_ICON_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>';

const STEAM_MONO_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z"/></svg>';

function renderLocalWorkRow(work: DemoWork, inLibrary: boolean, isSignedIn: boolean): string {
  const displayTitle = work.personalTitle?.trim() || localizedWorkTitle(work) || work.primaryTitle;
  const cleanTitle = cleanWorkTitle(displayTitle);
  const workHref = `/works/${encodeURIComponent(work.id)}`;
  const nsfw = isWorkNsfw(work);
  const coverNoProxy = Boolean(work.globalIsNsfw || nsfw);
  const categoryLabel = getCategoryBadgeLabel(work.category, work.subtype);
  const squareCls = work.category === 'audio' ? ' is-square-artwork' : '';
  const thumbHtml = renderWorkCoverBox({
    tag: 'a', href: workHref, blurredTag: 'div', wrapClass: `tp-ws-thumb-wrap${squareCls}`,
    coverUrl: work.coverUrl, fallbackTitle: cleanTitle, fallbackCategory: work.category,
    alt: cleanTitle, className: 'tp-ws-thumb', loading: 'lazy', isNsfw: nsfw, noProxy: coverNoProxy, compact: true, blurOnlyWithArtwork: true,
    attrs: `data-catalog-cover="1" data-cover-nsfw="${nsfw ? '1' : '0'}" data-cover-sub="${escapeHtml(categoryLabel)}"`,
  });

  const publicSourceGroups = groupSourceRefsByNamespace(
    filterPublicSourceRefs(work.sourceRefs, { includePending: inLibrary }),
  ).slice(0, 3);
  const badgesHtml = publicSourceGroups.length
    ? `<span class="tp-catalog-badge-strip" aria-hidden="true">${publicSourceGroups
        .map(g => renderSourceBadgeSvg(g.badge, { size: 18, className: 'tp-catalog-source-svg' }))
        .join('')}</span>`
    : '';

  const yearStr = work.releaseYear > 0 ? String(work.releaseYear) : '';
  const subParts = [categoryLabel, yearStr, work.creatorText || ''].filter(Boolean);
  const aliasSet = new Set<string>();
  if (work.primaryTitle && work.primaryTitle.trim()) aliasSet.add(cleanWorkTitle(work.primaryTitle));
  if (work.titlesI18n && typeof work.titlesI18n === 'object') {
    for (const list of Object.values(work.titlesI18n)) {
      if (!Array.isArray(list)) continue;
      for (const entry of list) {
        const cleaned = typeof entry === 'string' ? cleanWorkTitle(entry) : '';
        if (cleaned) aliasSet.add(cleaned);
        if (aliasSet.size >= 10) break;
      }
      if (aliasSet.size >= 10) break;
    }
  }
  const aliasesAttr = Array.from(aliasSet).join(' | ');

  const actionHtml = !isSignedIn
    ? ''
    : inLibrary
      ? `<div class="tp-ws-action"><a href="${escapeHtml(workHref)}" class="tp-add-work-added-tag tp-catalog-added-link" data-added="true">${escapeHtml(t('catalog.addedBadge'))}</a></div>`
      : `<div class="tp-ws-action"><button type="button" class="tp-btn-outline tp-btn-sm tp-ws-collect-btn" data-ws-local-collect="${escapeHtml(work.id)}">${escapeHtml(t('catalog.addBtn'))}</button></div>`;

  return `<article class="tp-ws-row" role="listitem" data-ws-work-id="${escapeHtml(work.id)}" data-ws-work-title="${escapeHtml(cleanTitle)}" data-ws-work-aliases="${escapeHtml(aliasesAttr)}" data-ws-work-category="${escapeHtml(work.category)}" data-ws-work-year="${escapeHtml(yearStr)}" data-ws-work-cat="${escapeHtml(categoryLabel)}" data-ws-in-lib="${inLibrary ? '1' : '0'}">
    ${thumbHtml}
    <div class="tp-ws-meta">
      <div class="tp-catalog-item-title-row">
        <a href="${escapeHtml(workHref)}" class="tp-ws-item-title">${escapeHtml(cleanTitle)}</a>${renderNsfwBadgeHtml(nsfw)}
      </div>
      ${badgesHtml || subParts.length ? `<div class="tp-ws-item-sub">${badgesHtml}${subParts.length ? `<span class="tp-catalog-sub-text">${escapeHtml(subParts.join(' · '))}</span>` : ''}</div>` : ''}
    </div>
    ${actionHtml}
  </article>`;
}

export function renderWorksSearchPage(input: WorksSearchPageInput): string {
  const { display, query, media, works, inLibraryIds, loginPath } = input;
  const isSignedIn = Boolean(display.viewer);
  const activeTab: WorksSearchStudioTab = isSignedIn && input.tab === 'create' ? 'create' : 'search';
  const from = (input.from || '').trim();
  const viewerHandle = input.viewerHandle || display.viewer?.handle || '';
  const isPersonalNode = Boolean(currentPersonalNodeState());
  const effectiveTierLabels = input.tierLabels ?? display.tierLabels;

  let customSpaceTabs: CustomSpaceTabItem[] = [];
  let pageTitle = '';
  let customSpaceTabsLabel: string | undefined;

  const bodyHtml = withDisplayContext(display, () => {
    const returnCtx = isSignedIn
      ? resolveWorksSearchReturnContext({
          from,
          referer: input.referer,
          requestOrigin: input.requestOrigin,
          viewerHandle,
          isPersonalNode,
        })
      : null;
    const effectiveFrom = returnCtx?.kind || from;
    const buildTabHref = (targetTab: WorksSearchStudioTab): string => {
      const p = new URLSearchParams();
      p.set('tab', targetTab);
      if (effectiveFrom) p.set('from', effectiveFrom);
      if (query) p.set('q', query);
      if (media && media !== 'all') p.set('media', media);
      return `/works/search?${p.toString()}`;
    };

    const headingText = isSignedIn ? t('catalog.studioTitle') : t('catalog.pageTitle');
    pageTitle = headingText;
    if (isSignedIn && returnCtx) {
      customSpaceTabsLabel = t('catalog.studioTitle');
      customSpaceTabs = [
        {
          id: 'return',
          label: returnCtx.label,
          href: returnCtx.href,
          active: false,
          attrs: `data-pill-return-link="works-search" data-return-kind="${escapeHtml(returnCtx.kind)}"`,
        },
        {
          id: 'search',
          label: t('catalog.tabSearch'),
          href: buildTabHref('search'),
          active: activeTab === 'search',
          role: 'tab',
          ariaSelected: activeTab === 'search',
          attrs: 'data-ws-studio-tab="search" data-no-soft-nav',
        },
        {
          id: 'create',
          label: t('catalog.tabCreate'),
          href: buildTabHref('create'),
          active: activeTab === 'create',
          role: 'tab',
          ariaSelected: activeTab === 'create',
          attrs: 'data-ws-studio-tab="create" data-no-soft-nav',
        },
      ];
    }

    const loginHref = `${loginPath}?returnTo=/works/search`;
    const searchPlaceholder = isSignedIn ? t('catalog.searchInputPlaceholder') : t('wave2.searchWorksPlaceholder');
    const rowsHtml = works.map(w => renderLocalWorkRow(w, inLibraryIds.has(w.id), isSignedIn)).join('');
    const submitBtnHtml = isSignedIn
      ? `<button type="submit" class="tp-btn-solid tp-catalog-search-btn tp-ws-submit-btn" data-ws-external-btn>${CATALOG_GLOBE_ICON}<span data-catalog-btn-label>${escapeHtml(t('catalog.searchExternalBtn'))}</span></button>`
      : `<button type="submit" class="tp-btn-solid tp-catalog-search-btn tp-ws-submit-btn" data-ws-local-submit-btn>${SEARCH_ICON_SVG}<span>${escapeHtml(t('catalog.searchSubmitBtn'))}</span></button>`;

    const searchPanelHtml = `<div class="tp-ws-panel tp-ws-search-panel" data-ws-panel="search"${activeTab === 'create' ? ' hidden' : ''}>
      <form class="tp-ws-search-form" method="GET" action="/works/search" data-works-search-form>
        ${isSignedIn && effectiveFrom ? `<input type="hidden" name="from" value="${escapeHtml(effectiveFrom)}" />` : ''}
        <input type="hidden" name="media" value="${escapeHtml(media)}" data-ws-media-input />
        <div class="tp-catalog-search-row tp-ws-search-row">
          <div class="pn-search-box tp-ws-search-box">
            ${SEARCH_ICON_SVG}
            <input type="search" name="q" value="${escapeHtml(query)}" data-ws-search-input placeholder="${escapeHtml(searchPlaceholder)}" aria-label="${escapeHtml(searchPlaceholder)}" autocomplete="off" />
            <button type="button" class="tp-ws-search-clear" data-ws-search-clear aria-label="${escapeHtml(t('common.close'))}"${query ? '' : ' hidden'}>${CLEAR_ICON_SVG}</button>
          </div>
          ${submitBtnHtml}
        </div>
        <div class="tp-ws-filter-bar">
          ${renderCatalogMediaPills(media, 'data-ws-media-pill')}
          <div class="tp-ws-filter-actions">
            ${
              isSignedIn
                ? `<button type="button" class="tp-btn-outline tp-btn-sm tp-ws-steam-trigger" data-ws-steam-trigger hidden>${STEAM_MONO_ICON_SVG}<span>${escapeHtml(t('steamScan.triggerBtn'))}</span></button>`
                : ''
            }
            <a href="/docs/guide/supported-sites" target="_blank" rel="noopener noreferrer" class="tp-ws-supported-sites-link" data-supported-sites-link>
              <span>${escapeHtml(t('catalog.supportedSitesLink'))}</span>${EXTERNAL_ARROW_ICON_SVG}
            </a>
          </div>
        </div>
      </form>
      ${
        isSignedIn
          ? '<p class="tp-catalog-inline-hint" data-ws-hint role="status" hidden></p>'
          : `<p class="tp-ws-guest-hint" data-ws-guest-hint${/^https?:\/\//i.test(query) ? ' data-ws-guest-url-hint="1"' : ''}><span data-ws-guest-hint-text>${escapeHtml(/^https?:\/\//i.test(query) ? t('catalog.guestUrlExtractHint') : t('catalog.guestExternalHint'))}</span><a href="${escapeHtml(loginHref)}" class="tp-inline-link">${escapeHtml(t('signIn'))}</a></p>`
      }
      ${
        isSignedIn
          ? `<section class="tp-ws-section tp-ws-steam-section" data-ws-steam-section aria-live="polite" hidden>
        <script type="application/json" data-ws-steam-i18n>${JSON.stringify({
            triggerBtn: t('steamScan.triggerBtn'),
            sectionTitle: t('steamScan.sectionTitle'),
            scanning: t('steamScan.scanning'),
            rescanBtn: t('steamScan.rescanBtn'),
            pickFolderBtn: t('steamScan.pickFolderBtn'),
            closeAria: t('steamScan.closeAria'),
            tabUnimported: t('steamScan.tabUnimported'),
            tabInLibrary: t('steamScan.tabInLibrary'),
            importAllBtn: t('steamScan.importAllBtn'),
            stopImportBtn: t('steamScan.stopImportBtn'),
            progressTpl: t('steamScan.progressTpl'),
            lastPlayedTpl: t('steamScan.lastPlayedTpl'),
            emptyNotFound: t('steamScan.emptyNotFound'),
            emptyAllImported: t('steamScan.emptyAllImported'),
            emptyNoneInLibrary: t('steamScan.emptyNoneInLibrary'),
            viewInLibraryBtn: t('steamScan.viewInLibraryBtn'),
            scanFailed: t('steamScan.scanFailed'),
            metaRootsTpl: t('steamScan.metaRootsTpl'),
            metaTruncatedTpl: t('steamScan.metaTruncatedTpl'),
            batchDoneToast: t('steamScan.batchDoneToast'),
            batchStoppedToast: t('steamScan.batchStoppedToast'),
            batchQuotaToast: t('steamScan.batchQuotaToast'),
            batchRateLimitToast: t('steamScan.batchRateLimitToast'),
            batchPartialErrorToast: t('steamScan.batchPartialErrorToast'),
          }).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')}</script>
        <div class="tp-ws-steam-head">
          <div class="tp-ws-steam-head-left">
            <div class="tp-ws-steam-title-row">
              <h2 class="tp-ws-steam-title">${escapeHtml(t('steamScan.sectionTitle'))}</h2>
            </div>
            <p class="tp-ws-steam-meta" data-ws-steam-meta hidden></p>
          </div>
          <div class="tp-ws-steam-actions">
            <button type="button" class="tp-btn-outline tp-btn-sm" data-ws-steam-pick-dir hidden>${escapeHtml(t('steamScan.pickFolderBtn'))}</button>
            <button type="button" class="tp-btn-outline tp-btn-sm" data-ws-steam-rescan>${escapeHtml(t('steamScan.rescanBtn'))}</button>
            <button type="button" class="tp-btn-solid tp-btn-sm" data-ws-steam-import-all hidden>${escapeHtml(t('steamScan.importAllBtn'))}</button>
            <button type="button" class="tp-btn-outline tp-btn-sm tp-icon-btn" data-ws-steam-close title="${escapeHtml(t('steamScan.closeAria'))}" aria-label="${escapeHtml(t('steamScan.closeAria'))}">${CLEAR_ICON_SVG}<span class="sr-only">${escapeHtml(t('steamScan.closeAria'))}</span></button>
          </div>
        </div>
        <div class="tp-ws-steam-tabs" data-ws-steam-tabs role="group" aria-label="${escapeHtml(t('steamScan.sectionTitle'))}" hidden>
          <button type="button" class="tp-ws-steam-tab is-active" data-ws-steam-tab="unimported" aria-pressed="true">${escapeHtml(t('steamScan.tabUnimported', { count: 0 }))}</button>
          <button type="button" class="tp-ws-steam-tab" data-ws-steam-tab="in_library" aria-pressed="false">${escapeHtml(t('steamScan.tabInLibrary', { count: 0 }))}</button>
        </div>
        <div class="tp-ws-steam-progress" data-ws-steam-progress role="status" hidden>
          <span class="tp-ws-steam-progress-label" data-ws-steam-progress-label></span>
          <div class="tp-ws-steam-progress-track" aria-hidden="true"><div class="tp-ws-steam-progress-fill" data-ws-steam-progress-fill></div></div>
        </div>
        <div class="tp-catalog-skeleton-list" data-ws-steam-loading aria-hidden="true" hidden>
          ${renderCatalogSkeletonRows(3)}
        </div>
        <div class="tp-ws-results tp-catalog-results" data-ws-steam-results role="list"></div>
        <div class="tp-ws-steam-empty" data-ws-steam-empty hidden>
          <p data-ws-steam-empty-text>${escapeHtml(t('steamScan.emptyNotFound'))}</p>
          <button type="button" class="tp-btn-outline tp-btn-sm" data-ws-steam-pick-dir data-ws-steam-empty-pick hidden>${escapeHtml(t('steamScan.pickFolderBtn'))}</button>
          <button type="button" class="tp-btn-outline tp-btn-sm" data-ws-steam-view-in-lib hidden>${escapeHtml(t('steamScan.viewInLibraryBtn'))}</button>
        </div>
      </section>`
          : ''
      }
      <section class="tp-ws-section" data-ws-local-section>
        <div class="tp-catalog-sec-head">
          <h2 class="tp-catalog-sec-title">${escapeHtml(t('catalog.localSectionTitle'))}</h2>
          <span class="tp-catalog-sec-count" data-ws-local-count>${works.length}</span>
        </div>
        <div class="tp-ws-results" data-ws-local-results role="list">${rowsHtml}</div>
        <div class="tp-ws-empty" data-ws-local-empty${works.length > 0 ? ' hidden' : ''}>
          <p>${escapeHtml(t('catalog.localEmpty'))}</p>
        </div>
      </section>
      ${
        isSignedIn
          ? `<section class="tp-ws-section tp-catalog-ext-section" data-ws-external-section aria-live="polite" hidden>
        <div class="tp-catalog-sec-head tp-catalog-ext-head">
          <div class="tp-catalog-sec-head-main">
            <h2 class="tp-catalog-sec-title" data-ws-external-title>${escapeHtml(t('catalog.externalSectionTitle'))}</h2>
            <div class="tp-catalog-source-chips" data-ws-external-chips data-catalog-source-chips role="group" aria-label="${escapeHtml(t('catalog.sourceChipsAria'))}" hidden></div>
          </div>
          <span class="tp-catalog-sec-note" data-ws-external-note hidden></span>
        </div>
        <div class="tp-catalog-skeleton-list" data-ws-external-loading aria-hidden="true" hidden>
          ${renderCatalogSkeletonRows(3)}
        </div>
        <div class="tp-ws-results tp-catalog-results" data-ws-external-results role="list"></div>
        <p class="tp-catalog-status" data-ws-external-status hidden></p>
      </section>
      <div class="tp-ws-manual-footer">
        <button type="button" class="tp-ws-switch-create-link" data-ws-switch-create><span>${escapeHtml(t('catalog.manualCreateHint'))}</span><span aria-hidden="true">→</span></button>
      </div>`
          : ''
      }
    </div>`;

    const createPanelHtml = isSignedIn
      ? `<div class="tp-ws-panel tp-ws-create-panel" data-ws-panel="create"${activeTab === 'create' ? '' : ' hidden'}>
          ${renderWorkEditorWorkspace({
            mode: 'create',
            display,
            handle: viewerHandle,
            study: input.study,
            tierLabels: effectiveTierLabels,
            initialQuery: query,
            initialSourceUrl: input.initialSourceUrl,
          })}
          <div class="tp-ws-ext-tip tp-desktop-only-ext">
            <span>${escapeHtml(t('wave2.extensionQuickTip'))}</span>
            <a href="/extension.zip" download="touched-page-extension.zip" class="tp-inline-link">${escapeHtml(t('wave2.extensionQuickLink'))}</a>
          </div>
        </div>`
      : '';

    const edgeAttr = isSignedIn && input.catalogEdgeUrl
      ? ` data-catalog-edge-url="${escapeHtml(input.catalogEdgeUrl)}"`
        + (input.catalogEdgeToken ? ` data-catalog-edge-token="${escapeHtml(input.catalogEdgeToken)}"` : '')
        + (input.catalogEdgeTokenExp ? ` data-catalog-edge-token-exp="${escapeHtml(String(input.catalogEdgeTokenExp))}"` : '')
        + ' data-catalog-token-endpoint="/works/catalog-token"'
      : '';
    const headingHtml = isSignedIn
      ? `<h1 class="sr-only">${escapeHtml(headingText)}</h1>`
      : `<header class="tp-ws-head"><h1 class="serif-heading tp-ws-title">${escapeHtml(headingText)}</h1></header>`;
    return `<section class="tp-works-search-page" data-works-search-page data-ws-signed-in="${isSignedIn ? 'true' : 'false'}" data-ws-active-tab="${escapeHtml(activeTab)}" data-ws-media="${escapeHtml(media)}" data-ws-ext-active="0"${edgeAttr}>
      ${headingHtml}
      ${searchPanelHtml}
      ${createPanelHtml}
    </section>`;
  });

  return renderPageLayout({
    title: pageTitle,
    activeNav: isSignedIn ? 'work' : 'discover',
    customSpaceTabs,
    customSpaceTabsLabel,
    locale: display.locale,
    currentUser: display.viewer,
    tierLabels: effectiveTierLabels,
    avatars: display.avatars,
    hideFooter: isSignedIn,
    bodyHtml,
  });
}
