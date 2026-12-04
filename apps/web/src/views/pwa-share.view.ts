import { escapeHtml } from '@touched/widgets';
import { makeEditorialCoverDataUri, type DemoUserState, type DemoWork } from '../data.js';
import {
  cleanWorkTitle,
  getCategoryBadgeLabel,
  getRatingSemanticLabel,
  localizedCreator,
  localizedWorkTitle,
  workImageUrl,
  t,
  withDisplayContext,
} from '../i18n.js';
import { buildNsfwCoverPresentation, isWorkNsfw } from '../utils/nsfw.js';
import { renderPageLayout, type RenderDisplayContext } from '../layout.js';
import { sanitizeEditorialStatus } from '../utils/format-editorial.js';
import { httpUrl } from '../data/memory-repository.js';
import {
  formatReviewCounter,
  REVIEW_NOTE_MAX_WEIGHT,
  REVIEW_QUOTE_MAX_WEIGHT,
  STATUS_TEXT_MAX,
  URL_MAX,
  WORK_TITLE_MAX,
} from '../utils/limits.js';

export interface ShareCaptureCandidate {
  work: DemoWork;
  inLibrary: boolean;
}

export interface ShareCaptureViewModel {
  display: RenderDisplayContext;
  handle: string;
  extractedUrl: string;
  initialTitle: string;
  initialMediaType: string;
  initialIsNsfw?: boolean;
  matchedWork: DemoWork | null;
  existingState: DemoUserState | null;
  candidates: ShareCaptureCandidate[];
  selectedViaCandidate?: boolean;
  errorMessage?: string;
  catalogEdgeUrl?: string;
  catalogEdgeToken?: string;
  catalogEdgeTokenExp?: number;
}

function workMetaSummary(work: DemoWork): string {
  return [
    getCategoryBadgeLabel(work.category, work.subtype).trim(),
    localizedCreator(work).trim(),
    work.releaseYear && work.releaseYear > 0 ? String(work.releaseYear) : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

export function renderShareCapturePage(vm: ShareCaptureViewModel): string {
  return withDisplayContext(vm.display, () => {
    const {
      display,
      handle,
      extractedUrl,
      initialTitle,
      initialMediaType,
      initialIsNsfw = false,
      matchedWork,
      existingState,
      candidates,
      selectedViaCandidate = false,
      errorMessage = '',
    } = vm;
    const locale = display.locale || 'zh-CN';
    const tierLabel = (tier: 5 | 4 | 3 | 2 | 1) =>
      display.tierLabels?.[String(tier) as '5'] || getRatingSemanticLabel(tier) || String(tier);
    const selectedTier = existingState?.systemList === 'archive'
      ? 'archive'
      : existingState?.rating ? String(existingState.rating) : 'ready';
    const statusVal = existingState
      ? sanitizeEditorialStatus(existingState.statusText) || sanitizeEditorialStatus(existingState.partContext)
      : '';
    const noteVal = existingState?.summaryNote || '';
    const visibilityVal = existingState
      ? existingState.visibility === 'private'
        ? 'private'
        : 'public'
      : display.viewer?.defaultWorkVisibility === 'private'
        ? 'private'
        : 'public';
    const noteCounter = formatReviewCounter(noteVal, locale);
    const backHref = `/@${encodeURIComponent(handle)}?tab=library`;

    const tierChoices: Array<[string, string]> = [
      ['5', tierLabel(5)],
      ['4', tierLabel(4)],
      ['3', tierLabel(3)],
      ['2', tierLabel(2)],
      ['1', tierLabel(1)],
      ['ready', t('library.collectShort')],
      ...(selectedTier === 'archive' ? [['archive', t('archive')] as [string, string]] : []),
    ];

    const matchedCardHtml = matchedWork
      ? (() => {
          const fullTitle = localizedWorkTitle(matchedWork) || matchedWork.primaryTitle;
          const cleanTitle = cleanWorkTitle(fullTitle);
          const nsfw = isWorkNsfw(matchedWork);
          const nc = buildNsfwCoverPresentation(nsfw, { compact: true, revealLabel: t('nsfw.veilRevealAria'), hideLabel: t('nsfw.veilHideAria') });
          const cover = httpUrl(existingState?.customCoverUrl || matchedWork.coverUrl)
            || makeEditorialCoverDataUri(cleanTitle, matchedWork.category.toUpperCase());
          const poster = `<img class="tp-share-poster" referrerpolicy="no-referrer" src="${escapeHtml(workImageUrl(cover, nsfw))}" alt="${escapeHtml(cleanTitle)}"${nc.imgAttrs} />`;
          const sources = matchedWork.sourceRefs.flatMap(ref => {
            const url = httpUrl(ref.canonicalUrl);
            return url ? [`<a href="${escapeHtml(url)}" class="tp-link-muted" target="_blank" rel="noopener noreferrer">${escapeHtml(ref.label)}</a>`] : [];
          });
          const meta = workMetaSummary(matchedWork);
          const newModeParams = new URLSearchParams();
          if (initialTitle) newModeParams.set('title', initialTitle);
          if (extractedUrl) newModeParams.set('url', extractedUrl);
          newModeParams.set('mode', 'new');
          return `<div class="tp-share-matched-card" data-pwa-share-matched-card>
            ${nc.blurred ? `<span class="tp-share-poster-wrap${nc.wrapClass}"${nc.wrapAttrs}>${poster}${nc.veilHtml}</span>` : poster}
            <div class="tp-share-matched-info">
              <div class="tp-share-badges">
                <span class="tp-meta-status is-ok">${escapeHtml(t('pwa.shareMatchedBadge'))}</span>
                ${existingState ? `<span class="tp-meta-status">${escapeHtml(t('pwa.shareInLibBadge'))}</span>` : ''}
              </div>
              <h2 class="tp-share-work-title">${escapeHtml(cleanTitle)}</h2>
              ${meta ? `<p class="tp-share-work-meta">${escapeHtml(meta)}</p>` : ''}
              <div class="tp-share-matched-links">
                <a href="/works/${encodeURIComponent(matchedWork.id)}" class="tp-link-muted">${escapeHtml(t('pwa.shareOpenWork'))} ↗</a>
                ${selectedViaCandidate ? `<span class="tp-sep">·</span><a href="/share?${escapeHtml(newModeParams.toString())}" class="tp-link-muted">${escapeHtml(t('pwa.shareSwitchNew'))}</a>` : ''}
                ${sources.join('')}
              </div>
            </div>
          </div>`;
        })()
      : '';

    const candidatesHtml =
      !matchedWork && candidates.length > 0
        ? `<section class="tp-share-candidates" data-pwa-share-candidates aria-label="${escapeHtml(t('pwa.shareCandidatesLabel'))}">
            <div class="tp-share-section-label">${escapeHtml(t('pwa.shareCandidatesLabel'))}</div>
            <div class="tp-share-candidate-list">
              ${candidates
                .map(({ work, inLibrary }) => {
                  const cleanTitle = cleanWorkTitle(localizedWorkTitle(work) || work.primaryTitle);
                  const nsfw = isWorkNsfw(work);
                  const nc = buildNsfwCoverPresentation(nsfw, { compact: true, revealLabel: t('nsfw.veilRevealAria'), hideLabel: t('nsfw.veilHideAria') });
                  const cover = httpUrl(work.coverUrl)
                    || makeEditorialCoverDataUri(cleanTitle, work.category.toUpperCase());
                  const meta = workMetaSummary(work);
                  const pickParams = new URLSearchParams({ workId: work.id });
                  if (extractedUrl) pickParams.set('url', extractedUrl);
                  if (initialTitle) pickParams.set('title', initialTitle);
                   const thumb = `<img class="tp-share-candidate-thumb" referrerpolicy="no-referrer" src="${escapeHtml(workImageUrl(cover, nsfw))}" alt=""${nc.imgAttrs} />`;
                   return `<a class="tp-share-candidate-chip" href="/share?${escapeHtml(pickParams.toString())}" data-pwa-share-candidate="${escapeHtml(work.id)}">
                     ${nc.blurred ? `<span class="tp-share-candidate-thumb-wrap${nc.wrapClass}"${nc.wrapAttrs}>${thumb}${nc.veilHtml}</span>` : thumb}
                    <div class="tp-share-candidate-meta">
                       <span class="tp-share-candidate-title">${escapeHtml(cleanTitle)}</span>
                      ${meta ? `<span class="tp-share-candidate-sub">${escapeHtml(meta)}</span>` : ''}
                    </div>
                    <span class="tp-share-candidate-action">${escapeHtml(inLibrary ? t('pwa.shareInLibBadge') : t('pwa.shareUseCandidate'))}</span>
                  </a>`;
                })
                .join('')}
            </div>
          </section>`
        : '';

    const mediaLabelMap: Record<string, string> = {
      game: t('wave2.mediaTypeGame'),
      anime: t('wave2.mediaTypeAnime'),
      book: t('wave2.mediaTypeBook'),
      movie: t('wave2.mediaTypeMovie'),
      music: t('wave2.mediaTypeMusic'),
      other: t('wave2.mediaTypeOther'),
    };
    const sourceNamesMap: Record<string, string> = {
      steam: t('source.steam'),
      douban: t('source.douban'),
      bangumi: t('source.bangumi'),
      vndb: t('source.vndb'),
      erogamescape: t('source.erogamescape'),
      goodreads: t('source.goodreads'),
      imdb: t('source.imdb'),
      letterboxd: t('source.letterboxd'),
      mal: t('source.mal'),
      howlongtobeat: t('source.howlongtobeat'),
      taptap: t('source.taptap'),
      igdb: t('source.igdb'),
      qidian: t('source.qidian'),
      tmdb: t('source.tmdb'),
      bilibili: t('source.bilibili'),
      weread: t('source.weread'),
      rym: t('source.rym'),
      musicbrainz: t('source.musicbrainz'),
      naverseries: t('source.naverseries'),
      novelpia: t('source.novelpia'),
      bookwalker: t('source.bookwalker'),
      ranobedb: t('source.ranobedb'),
      openlibrary: t('source.openlibrary'),
      syosetsu: t('source.syosetsu'),
      gog: t('source.gog'),
      anilist: t('source.anilist'),
      applepodcasts: t('source.applepodcasts'),
    };
    const previewNsfwVeil = buildNsfwCoverPresentation(true, {
      compact: true,
      modeOverride: 'blur',
      revealLabel: t('nsfw.veilRevealAria'),
      hideLabel: t('nsfw.veilHideAria'),
    }).veilHtml
      .replace('data-nsfw-veil', 'data-nsfw-veil hidden')
      .replace('data-nsfw-reblur-chip', 'data-nsfw-reblur-chip hidden');

    const newWorkFieldsHtml = matchedWork
      ? `<input type="hidden" name="existingWorkId" value="${escapeHtml(matchedWork.id)}" />
         ${selectedViaCandidate && extractedUrl ? `<input type="hidden" name="sourceUrl" value="${escapeHtml(extractedUrl)}" />
          <div class="tp-share-field-group">
            <span class="pn-edit-label">${escapeHtml(t('pwa.shareSourceUrlLabel'))}</span>
            <a class="tp-link-muted tp-share-source-url" href="${escapeHtml(extractedUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(extractedUrl)}</a>
          </div>` : ''}`
      : `<div class="tp-share-enrich-preview" data-pwa-share-preview hidden>
            <span class="tp-share-poster-wrap" data-pwa-share-preview-poster-wrap hidden>
              <img class="tp-share-poster" referrerpolicy="no-referrer" src="" alt="" data-pwa-share-preview-img hidden />
              ${previewNsfwVeil}
            </span>
            <div class="tp-share-matched-info">
              <div class="tp-share-badges" data-pwa-share-preview-badges>
                <span class="tp-meta-status is-ok" data-pwa-share-platform-badge hidden></span>
                <span class="tp-meta-status" data-pwa-share-enrich-badge hidden></span>
                <span class="tp-nsfw-tag" data-pwa-share-nsfw-badge hidden>NSFW</span>
              </div>
              <div class="tp-share-work-title" data-pwa-share-preview-title></div>
              <div class="tp-share-work-meta" data-pwa-share-preview-meta></div>
            </div>
          </div>
          <p class="tp-share-enrich-status" data-pwa-share-enrich-status role="status" aria-live="polite" hidden></p>
          <input type="hidden" name="coverUrl" value="" data-pwa-share-cover-input />
          <input type="hidden" name="originalTitle" value="" data-pwa-share-orig-title-input />
          <input type="hidden" name="releaseYear" value="" data-pwa-share-year-input />
          <input type="hidden" name="creatorText" value="" data-pwa-share-creator-input />
          <input type="hidden" name="subtype" value="" data-pwa-share-subtype-input />
          <label class="tp-field-compact">
            <span>${escapeHtml(t('wave2.workTitleLabel'))}</span>
            <input type="text" name="title" required maxlength="${WORK_TITLE_MAX}" value="${escapeHtml(initialTitle)}" class="tp-input" data-pwa-share-title-input placeholder="${escapeHtml(t('wave2.workTitlePlaceholder'))}" />
          </label>
          <div class="tp-control-grid-2">
            <label class="tp-field-compact">
              <span>${escapeHtml(t('wave2.mediaTypeLabel'))}</span>
              <select name="mediaType" class="tp-input tp-add-work-select" data-tp-select data-pwa-share-media-select>
                ${(['game', 'anime', 'book', 'movie', 'music', 'other'] as const)
                  .map(val => `<option value="${val}" ${initialMediaType === val ? 'selected' : ''}>${escapeHtml(mediaLabelMap[val])}</option>`)
                  .join('')}
              </select>
            </label>
            <label class="tp-field-compact">
              <span>${escapeHtml(t('pwa.shareSourceUrlLabel'))}</span>
              <input type="url" name="sourceUrl" maxlength="${URL_MAX}" value="${escapeHtml(extractedUrl)}" class="tp-input" data-pwa-share-url-input placeholder="https://..." />
            </label>
          </div>
          <div class="tp-share-nsfw-row">
            <label class="tp-nsfw-check-label">
              <input type="checkbox" name="isNsfw" value="true"${initialIsNsfw ? ' checked' : ''} data-pwa-share-nsfw-input />
              <span>${escapeHtml(t('nsfw.workToggleLabel'))}</span>
            </label>
          </div>
          ${!extractedUrl && !initialTitle ? `<p class="tp-meta-text" style="margin:0;">${escapeHtml(t('pwa.shareNoUrlHint'))}</p>` : ''}`;

    const bodyHtml = `
    <div class="tp-share-shell">
      <header class="tp-share-header">
        <div class="tp-share-header-left">
          <h1 class="serif-heading tp-share-heading">${escapeHtml(t('pwa.shareTitle'))}</h1>
        </div>
        <a href="${escapeHtml(backHref)}" class="tp-link-muted">${escapeHtml(t('pwa.shareBackToLibrary'))}</a>
      </header>

      ${errorMessage ? `<p role="alert" class="tp-settings-toast is-error">${escapeHtml(errorMessage)}</p>` : ''}
      ${candidatesHtml}

      <form
        method="POST"
        action="/share"
        class="tp-share-card"
        data-pwa-share-form
        data-already-matched="${matchedWork ? 'true' : 'false'}"
        data-share-url="${escapeHtml(extractedUrl)}"
        ${vm.catalogEdgeUrl ? `data-catalog-edge-url="${escapeHtml(vm.catalogEdgeUrl)}"` : ''}
        ${vm.catalogEdgeUrl && vm.catalogEdgeToken ? `data-catalog-edge-token="${escapeHtml(vm.catalogEdgeToken)}"` : ''}
        ${vm.catalogEdgeUrl && vm.catalogEdgeTokenExp ? `data-catalog-edge-token-exp="${escapeHtml(String(vm.catalogEdgeTokenExp))}"` : ''}
        ${vm.catalogEdgeUrl ? 'data-catalog-token-endpoint="/works/catalog-token"' : ''}
        data-enriching-label="${escapeHtml(t('pwa.shareEnriching'))}"
        data-native-enriching-label="${escapeHtml(t('pwa.shareNativeEnriching'))}"
        data-native-fallback-label="${escapeHtml(t('pwa.shareNativeFallback'))}"
        data-enriched-tpl="${escapeHtml(t('pwa.shareEnrichedFrom'))}"
        data-nsfw-reveal-label="${escapeHtml(t('nsfw.veilRevealAria'))}"
        data-nsfw-hide-label="${escapeHtml(t('nsfw.veilHideAria'))}"
        data-source-names="${escapeHtml(JSON.stringify(sourceNamesMap))}"
        data-media-labels="${escapeHtml(JSON.stringify(mediaLabelMap))}"
      >
        ${matchedCardHtml}
        ${newWorkFieldsHtml}

        <div class="tp-share-field-group">
          <span class="pn-edit-label">${escapeHtml(t('rating'))}</span>
          <div class="pn-tier-radio-grid" role="radiogroup" aria-label="${escapeHtml(t('rating'))}" data-pwa-share-tier-grid>
            ${tierChoices
              .map(
                ([val, label]) =>
                  `<label class="pn-tier-choice ${selectedTier === val ? 'is-selected' : ''}" data-tier="${val}"><input type="radio" name="rating" value="${val}" ${selectedTier === val ? 'checked' : ''} /><span>${escapeHtml(label)}</span></label>`,
              )
              .join('')}
          </div>
        </div>

        <label class="tp-field-compact">
          <span>${escapeHtml(t('pwa.shareStatusLabel'))}</span>
          <input type="text" name="statusText" maxlength="${STATUS_TEXT_MAX}" value="${escapeHtml(statusVal)}" class="tp-input" placeholder="${escapeHtml(t('pwa.shareStatusPlaceholder'))}" />
        </label>

        <div class="tp-field-compact">
          <div class="tp-field-label-row">
            <label for="tp-share-note">${escapeHtml(t('wave2.initialNoteLabel'))}</label>
            <span class="tp-review-char-count${noteCounter.over ? ' is-over' : noteCounter.quoteOver ? ' is-quote-over' : ''}" data-review-char-count data-for-input="tp-share-note" aria-live="polite">${noteCounter.text}</span>
          </div>
          <textarea id="tp-share-note" name="note" rows="3" maxlength="${REVIEW_NOTE_MAX_WEIGHT}" data-review-note-input="${REVIEW_NOTE_MAX_WEIGHT}" data-review-quote-max="${REVIEW_QUOTE_MAX_WEIGHT}" data-review-note-locale="${escapeHtml(locale)}" data-review-note-err="${escapeHtml(t('limits.reviewNoteTooLong'))}" class="tp-textarea" placeholder="${escapeHtml(t('wave2.initialNotePlaceholder'))}">${escapeHtml(noteVal)}</textarea>
          <p class="tp-review-quote-hint" data-review-quote-hint-el data-for-input="tp-share-note" role="status"${noteCounter.quoteOver && !noteCounter.over ? '' : ' hidden'}>${escapeHtml(t('limits.reviewQuoteTruncateHint'))}</p>
        </div>

        <div class="tp-share-visibility-row">
          <span class="pn-edit-label">${escapeHtml(t('pwa.shareVisibilityLabel'))}</span>
          <div class="pn-visibility-grid" role="radiogroup" aria-label="${escapeHtml(t('pwa.shareVisibilityLabel'))}" data-pwa-share-vis-grid>
            <label class="pn-tier-choice ${visibilityVal !== 'private' ? 'is-selected' : ''}" data-visibility="public"><input type="radio" name="visibility" value="public" ${visibilityVal !== 'private' ? 'checked' : ''} /><span>${escapeHtml(t('public'))}</span></label>
            <label class="pn-tier-choice ${visibilityVal === 'private' ? 'is-selected' : ''}" data-visibility="private"><input type="radio" name="visibility" value="private" ${visibilityVal === 'private' ? 'checked' : ''} /><span>${escapeHtml(t('private'))}</span></label>
          </div>
        </div>

        <div class="tp-share-actions">
          <a href="${escapeHtml(backHref)}" class="tp-btn-outline">${escapeHtml(t('common.cancel'))}</a>
          <button type="submit" class="tp-btn-solid" data-pwa-share-submit>${escapeHtml(existingState ? t('pwa.shareUpdateBtn') : t('pwa.shareSaveBtn'))}</button>
        </div>
      </form>
    </div>
    <script type="module" src="/pwa-share-native.js"></script>`;

    return renderPageLayout({
      title: t('pwa.shareTitle'),
      bodyHtml,
      locale: display.locale,
      currentUser: display.viewer,
      tierLabels: display.tierLabels,
      avatars: display.avatars,
      hideFooter: true,
    });
  });
}
