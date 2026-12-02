import { escapeHtml } from '@touched/widgets';
import { makeEditorialCoverDataUri, type DemoUserState, type DemoUserStudy, type DemoWork } from '../data.js';
import {
  cleanWorkTitle,
  workImageUrl,
  getCategoryBadgeLabel,
  getRatingSemanticLabel,
  getSystemList,
  localizedCreator,
  localizedWorkTitle,
  t,
  withDisplayContext,
} from '../i18n.js';
import { buildNsfwCoverPresentation, isWorkNsfw } from '../utils/nsfw.js';
import { renderPageLayout, type CustomSpaceTabItem, type RenderDisplayContext } from '../layout.js';
import { sanitizeEditorialStatus } from '../utils/format-editorial.js';
import {
  formatReviewCounter,
  REVIEW_NOTE_MAX_WEIGHT,
  REVIEW_QUOTE_MAX_WEIGHT,
  SORT_TITLE_MAX,
  STATUS_TEXT_MAX,
  TOPIC_CONTEXT_NOTE_MAX,
  URL_MAX,
  WORK_TITLE_MAX,
} from '../utils/limits.js';
import { formatAliasLocaleBadge } from '../utils/work-titles.js';
import { renderSourcePillHtml } from './space-library.view.js';
import { renderWorkEditSourcesSection, type WorkEditSourceFeedback } from './work-edit-sources.js';

export type WorkEditTab = 'general' | 'curation' | 'media';

const VALID_EDIT_TABS: readonly WorkEditTab[] = ['general', 'curation', 'media'];

export function renderEditConfirmDialog(): string {
  return `
      <dialog class="pn-modal-dialog pn-confirm-dialog" id="pn-edit-confirm-dialog" data-edit-confirm-dialog
        data-unsaved-title="${escapeHtml(t('workEdit.unsavedTabTitle'))}"
        data-unsaved-desc="${escapeHtml(t('workEdit.unsavedTabDesc'))}"
        data-discard-label="${escapeHtml(t('workEdit.discardAndSwitch'))}"
        data-save-switch-label="${escapeHtml(t('workEdit.saveAndSwitch'))}"
        data-del-title="${escapeHtml(t('workEdit.confirmDeleteTitle'))}"
        data-del-fp-desc="${escapeHtml(t('workEdit.confirmDeleteFootprintDesc'))}"
        data-del-topic-desc="${escapeHtml(t('workEdit.confirmDeleteTopicDesc'))}"
        data-del-work-desc="${escapeHtml(t('workEdit.confirmDeleteWorkDesc'))}"
        data-del-key-desc="${escapeHtml(t('settings.confirmRevokeKey'))}"
        data-revoke-label="${escapeHtml(t('revoke'))}"
        data-del-btn="${escapeHtml(t('workEdit.confirmDeleteBtn'))}"
        data-restore-title="${escapeHtml(t('library.moveToMainLib'))}"
        data-restore-desc="${escapeHtml(t('library.confirmMoveToMainLibDesc'))}"
        data-restore-btn="${escapeHtml(t('library.moveToMainLib'))}"
        data-cancel-label="${escapeHtml(t('common.cancel'))}">
        <div class="pn-modal-head">
          <h3 class="serif-heading pn-modal-title" data-confirm-title>${t('workEdit.unsavedTabTitle')}</h3>
          <button type="button" class="pn-modal-close tp-close-btn tp-ctrl-xs" data-confirm-cancel aria-label="${t('common.close')}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
        <div class="pn-modal-body">
          <p class="pn-confirm-desc" data-confirm-desc>${t('workEdit.unsavedTabDesc')}</p>
          <div class="pn-confirm-actions">
            <button type="button" class="tp-btn-outline pn-btn-danger" data-confirm-discard>${t('workEdit.discardAndSwitch')}</button>
            <button type="button" class="tp-btn-solid" data-confirm-primary>${t('workEdit.saveAndSwitch')}</button>
          </div>
        </div>
      </dialog>`;
}

export interface WorkEditViewModel {
  display: RenderDisplayContext;
  handle: string;
  study: DemoUserStudy;
  work: DemoWork;
  activeTab?: string;
  fromPage?: string;
  saved?: boolean;
  sourceFeedback?: WorkEditSourceFeedback;
  workEditGuard?: {
    isSharedWork: boolean;
    canManageGlobalMeta: boolean;
  };
}

export function renderWorkEditPage(vm: WorkEditViewModel): string {
  return withDisplayContext(vm.display, () => {
    const { handle, study, work, activeTab = 'general', fromPage = 'library', saved = false } = vm;
    const canManageGlobalMeta = vm.workEditGuard?.canManageGlobalMeta ?? true;
    const isSharedWork = Boolean(vm.workEditGuard?.isSharedWork);
    const workNsfw = isWorkNsfw(work);
    const nc = buildNsfwCoverPresentation(workNsfw, { revealLabel: t('nsfw.veilRevealAria'), hideLabel: t('nsfw.veilHideAria') });
    const normalizedTab: WorkEditTab = (VALID_EDIT_TABS as readonly string[]).includes(activeTab)
      ? (activeTab as WorkEditTab)
      : 'general';

    const existingState = study?.states.find((st) => st.workId === work.id);
  const userState: DemoUserState = existingState ?? {
    id: `st-preview-${work.id}`,
    workId: work.id,
    workTitle: work.primaryTitle,
    category: work.category,
    subtype: work.subtype,
    systemList: 'ready',
    status: '',
    statusText: '',
    summaryNote: '',
    tags: [],
    visibility: vm.display.viewer?.defaultWorkVisibility === 'private' ? 'private' : 'public',
    allowComments: true,
    workUrl: work.sourceRefs[0]?.canonicalUrl || `/works/${work.id}`,
    discussUrl: `/works/${work.id}`,
    reconsumeCount: 0,
    updatedAt: '2026-11-06',
  };

  const backHref =
    fromPage === 'work'
      ? `/works/${encodeURIComponent(work.id)}`
      : `/@${encodeURIComponent(handle)}?tab=library&work=${encodeURIComponent(work.id)}`;

  const fullTitle = localizedWorkTitle(work) || work.primaryTitle;
  const cleanTitle = cleanWorkTitle(fullTitle);
  const sysTier = getSystemList(userState);
  const getStudyTierLabel = (r: number) =>
    study?.tierLabels?.[String(r) as '5'] || getRatingSemanticLabel(r)!;
  const ratingChoiceVal = userState.rating ? String(userState.rating) : 'ready';
  const tierLabel = userState.rating
    ? (getStudyTierLabel(userState.rating) ?? t('saved'))
    : t('saved');
  const statusVal = sanitizeEditorialStatus(userState.statusText) || sanitizeEditorialStatus(userState.partContext);
  const noteCounter = formatReviewCounter(userState.summaryNote || '', vm.display.locale || 'zh-CN');
  const coverSrc =
    userState.customCoverUrl ||
    work.coverUrl ||
    makeEditorialCoverDataUri(cleanTitle, work.category.toUpperCase());
  const defaultSortTitle = cleanTitle;
  const customSortTitle = (userState.sortTitle || '').trim();
  const displaySidebarTitle = customSortTitle || defaultSortTitle;
  const sanitizeEditableMediaUrl = (raw?: string | null): string => {
    const trimmed = (raw || '').trim();
    return trimmed && !/^data:image\//i.test(trimmed) ? trimmed : '';
  };
  const defaultCoverUrl = sanitizeEditableMediaUrl(work.coverUrl);
  const customCoverUrl = sanitizeEditableMediaUrl(userState.customCoverUrl);
  const defaultBackdropUrl = sanitizeEditableMediaUrl(work.backdropUrl);
  const customBackdropUrl = sanitizeEditableMediaUrl(userState.customBackdropUrl);
  const existingAliasEntries: Array<{ locale: string; badge: string; title: string }> = [];
  const seenAliasKeys = new Set<string>();
  for (const [loc, titles] of Object.entries(work.titlesI18n ?? {})) {
    if (!Array.isArray(titles)) continue;
    for (const rawTitle of titles) {
      const cleaned = typeof rawTitle === 'string' ? rawTitle.trim() : '';
      if (!cleaned) continue;
      const key = `${loc.toLowerCase()}::${cleaned.toLowerCase()}`;
      if (seenAliasKeys.has(key)) continue;
      seenAliasKeys.add(key);
      existingAliasEntries.push({ locale: loc, badge: formatAliasLocaleBadge(loc), title: cleaned });
    }
  }
  const aliasDeleteAction = `/@${encodeURIComponent(handle)}/works/${encodeURIComponent(work.id)}/aliases/delete`;
  const aliasDeleteIconSvg = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  const existingAliasesHtml = existingAliasEntries.length > 0
    ? `<div class="pn-edit-aliases-list" data-work-existing-aliases data-alias-delete-action="${escapeHtml(aliasDeleteAction)}" data-alias-removed-msg="${escapeHtml(t('workEdit.aliasRemoved'))}" data-alias-failed-msg="${escapeHtml(t('workEdit.aliasRemoveFailed'))}"><span class="pn-edit-aliases-label">${escapeHtml(t('workEdit.existingAliasesLabel'))}</span>${existingAliasEntries.map(entry => {
      const removeAria = t('workEdit.removeAliasAria', { title: entry.title });
      const removeBtn = canManageGlobalMeta
        ? `<button type="button" class="pn-edit-alias-del" data-work-alias-delete data-alias-locale="${escapeHtml(entry.locale)}" data-alias-title="${escapeHtml(entry.title)}" title="${escapeHtml(removeAria)}" aria-label="${escapeHtml(removeAria)}">${aliasDeleteIconSvg}</button>`
        : '';
      return `<span class="pn-edit-alias-chip" data-alias-chip data-alias-locale="${escapeHtml(entry.locale)}"><span class="pn-edit-alias-loc">${escapeHtml(entry.badge)}</span><span>${escapeHtml(entry.title)}</span>${removeBtn}</span>`;
    }).join('')}</div>`
    : '';
  const sharedMetaNoticeHtml = isSharedWork && !canManageGlobalMeta
    ? `<p class="pn-edit-shared-notice" data-work-shared-meta-notice role="note">${escapeHtml(t('workEdit.sharedMetaNotice'))} <a href="/guidelines" class="tp-link-muted" data-work-edit-leave-link>${escapeHtml(t('workEdit.guidelinesLink'))}</a></p>`
    : '';
  const resetIconSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`;

  const allStudyTags = [...new Set((study?.states ?? []).flatMap((st) => st.tags || []))].slice(0, 50);
  const userTags = userState.tags || [];
  const studyTopics = study?.topics ?? [];
  const unifiedThemes: Array<{
    id: string;
    title: string;
    tierLabels?: Partial<Record<'5' | '4' | '3' | '2' | '1', string>>;
    memberItem?: { workId: string; topicScore: number; contextNote: string };
    isAttached: boolean;
  }> = studyTopics.map((tp) => {
    const memberItem = tp.items.find((i) => i.workId === work.id);
    const isAttached = Boolean(memberItem) || userTags.includes(tp.title);
    return {
      id: tp.id,
      title: tp.title,
      tierLabels: tp.tierLabels,
      memberItem: memberItem ?? (isAttached ? { workId: work.id, topicScore: 0, contextNote: '' } : undefined),
      isAttached,
    };
  });
  const seenThemeTitles = new Set(unifiedThemes.map((tItem) => tItem.title));
  for (const tg of [...new Set([...userTags, ...allStudyTags])]) {
    if (!tg || seenThemeTitles.has(tg) || unifiedThemes.length >= 50) continue;
    seenThemeTitles.add(tg);
    const isAttached = userTags.includes(tg);
    unifiedThemes.push({
      id: `tag:${tg}`,
      title: tg,
      memberItem: isAttached ? { workId: work.id, topicScore: 0, contextNote: '' } : undefined,
      isAttached,
    });
  }
  const attachedThemes = unifiedThemes.filter((tItem) => tItem.isAttached);
  const defaultTierMap = {
    '5': getStudyTierLabel(5),
    '4': getStudyTierLabel(4),
    '3': getStudyTierLabel(3),
    '2': getStudyTierLabel(2),
    '1': getStudyTierLabel(1),
  };

  const tierChoices: Array<[string, string]> = [
    ['5', getStudyTierLabel(5)],
    ['4', getStudyTierLabel(4)],
    ['3', getStudyTierLabel(3)],
    ['2', getStudyTierLabel(2)],
    ['1', getStudyTierLabel(1)],
    ['ready', t('saved')],
  ];

  const baseEditHref = `/@${encodeURIComponent(handle)}/works/${encodeURIComponent(work.id)}/edit`;
  const fromQs = fromPage && fromPage !== 'library' ? `&from=${encodeURIComponent(fromPage)}` : '';
  const customSpaceTabs: CustomSpaceTabItem[] = [
    {
      id: 'general',
      label: t('workEdit.pillReview'),
      href: `${baseEditHref}?tab=general${fromQs}`,
      active: normalizedTab === 'general',
      role: 'tab',
      ariaSelected: normalizedTab === 'general',
      attrs: 'data-work-edit-tab="general"',
    },
    {
      id: 'curation',
      label: t('workEdit.pillThemes'),
      href: `${baseEditHref}?tab=curation${fromQs}`,
      active: normalizedTab === 'curation',
      role: 'tab',
      ariaSelected: normalizedTab === 'curation',
      attrs: 'data-work-edit-tab="curation"',
    },
    {
      id: 'media',
      label: t('workEdit.pillMedia'),
      href: `${baseEditHref}?tab=media${fromQs}`,
      active: normalizedTab === 'media',
      role: 'tab',
      ariaSelected: normalizedTab === 'media',
      attrs: 'data-work-edit-tab="media"',
    },
  ];

  const workMetaParts = [
    getCategoryBadgeLabel(work.category, work.subtype).trim(),
    localizedCreator(work).trim(),
    work.releaseYear && work.releaseYear > 0 ? String(work.releaseYear) : '',
  ].filter(Boolean);

  const bodyHtml = `
    <div class="pn-edit-shell">
      <header class="pn-edit-topbar">
        <div class="pn-edit-topbar-left">
          <a href="${escapeHtml(backHref)}" class="pill pn-edit-back" data-work-edit-leave-link>← ${t('workEdit.back')}</a>
          ${saved ? `<span class="pn-edit-saved-toast" role="status" data-work-edit-saved>✓ ${t('workEdit.savedToast')}</span>` : ''}
        </div>
        <div class="pn-edit-topbar-right">
          <span class="pn-edit-dirty-hint" role="status" data-work-edit-dirty-hint hidden>${t('workEdit.unsavedHint')}</span>
          <button type="submit" form="pn-work-edit-form" class="tp-btn-solid tp-btn-sm pn-edit-save-btn" data-work-edit-save-btn><span class="pn-save-dirty-dot" data-work-edit-dirty-dot aria-hidden="true" hidden></span><span>${t('save')}</span></button>
        </div>
      </header>

      <form id="pn-work-edit-form" method="POST" action="/@${escapeHtml(handle)}/works/${escapeHtml(work.id)}/edit" class="pn-edit-layout" data-work-edit-form data-work-is-nsfw="${workNsfw}">
        <input type="hidden" name="returnTo" value="${escapeHtml(backHref)}" />
        <input type="hidden" name="from" value="${escapeHtml(fromPage)}" />
        <input type="hidden" name="activeTab" value="${escapeHtml(normalizedTab)}" data-work-edit-active-tab />
        <input type="hidden" name="switchToTab" value="" data-work-edit-switch-tab />

        <aside class="pn-edit-sidebar">
          <a href="/works/${escapeHtml(work.id)}" class="pn-edit-poster-wrap pn-edit-work-link${nc.wrapClass}"${nc.wrapAttrs} data-work-edit-leave-link${nc.blurred ? '' : ` title="${escapeHtml(t('library.openWorkPage'))}"`}>
            <img referrerpolicy="no-referrer" id="pn-edit-cover-preview" src="${escapeHtml(workImageUrl(coverSrc, workNsfw))}" alt="${escapeHtml(fullTitle)}"${nc.imgAttrs} />${nc.veilHtml}
          </a>
          <div class="pn-edit-sidebar-info">
            <h2 class="serif-heading pn-edit-work-title" data-edit-title-preview><a href="/works/${escapeHtml(work.id)}" class="pn-edit-title-link" data-work-edit-leave-link title="${escapeHtml(t('library.openWorkPage'))}"><span data-edit-title-text>${escapeHtml(displaySidebarTitle)}</span>${displaySidebarTitle !== fullTitle ? `<span class="sr-only"> ${escapeHtml(fullTitle)}</span>` : ''}<svg class="pn-edit-title-ext-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg></a></h2>
            ${workMetaParts.length ? `<div class="pn-edit-work-sub">${escapeHtml(workMetaParts.join(' · '))}</div>` : ''}
            <div class="pn-edit-live-badges">
              <span id="pn-edit-tier-preview" class="np-ruby-badge" data-tier="${escapeHtml(ratingChoiceVal)}">${escapeHtml(tierLabel)}</span>
              <span id="pn-edit-placement-preview" class="pn-meta-pill"${sysTier === 'archive' ? '' : ' hidden'}>${t('archive')}</span>
              <span id="pn-edit-status-preview" class="pn-meta-pill"${statusVal ? '' : ' hidden'}>${escapeHtml(statusVal)}</span>
            </div>
            <div class="pn-edit-sidebar-sources" data-edit-sidebar-sources>
              ${work.sourceRefs.map((sr) => renderSourcePillHtml(sr)).join('')}
              <button type="button" class="pn-sidebar-source-add-btn" data-work-edit-tab="media" data-focus-source-input title="${escapeHtml(t('sources.manageSources'))}" aria-label="${escapeHtml(t('sources.manageSources'))}"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg><span class="sr-only">${escapeHtml(t('sources.manageSources'))}</span></button>
            </div>
          </div>
        </aside>

        <div class="pn-edit-main">
          <section class="pn-edit-panel" data-work-edit-panel="general"${normalizedTab === 'general' ? '' : ' hidden'}>
            <div class="pn-edit-meta-cluster">
              <div class="pn-edit-field">
                <span class="pn-edit-label">${t('rating')}</span>
                <div class="pn-tier-radio-grid" role="radiogroup" aria-label="${t('rating')}">
                  ${tierChoices
                    .map(
                      ([val, label]) =>
                        `<label class="pn-tier-choice ${ratingChoiceVal === val ? 'is-selected' : ''}" data-tier="${val}"><input type="radio" name="rating" value="${val}" ${ratingChoiceVal === val ? 'checked' : ''} /><span>${escapeHtml(label)}</span></label>`,
                    )
                    .join('')}
                </div>
              </div>

              <div class="pn-edit-status-placement-row">
                <label class="pn-edit-field pn-edit-status-col">
                  <span class="pn-edit-label">${t('library.currentStatus')}</span>
                  <input type="text" name="statusText" maxlength="${STATUS_TEXT_MAX}" value="${escapeHtml(statusVal)}" class="pn-edit-input" data-edit-status-input />
                </label>

                <div class="pn-edit-field pn-edit-placement-col">
                  <span class="pn-edit-label">${t('workEdit.placementLabel')}</span>
                  <div class="pn-placement-grid" role="radiogroup" aria-label="${t('workEdit.placementLabel')}">
                    <label class="pn-tier-choice ${sysTier !== 'archive' ? 'is-selected' : ''}" data-placement="library"><input type="radio" name="placement" value="library" ${sysTier !== 'archive' ? 'checked' : ''} /><span>${t('workEdit.placeInLibrary')}</span></label>
                    <label class="pn-tier-choice ${sysTier === 'archive' ? 'is-selected' : ''}" data-placement="inbox"><input type="radio" name="placement" value="inbox" ${sysTier === 'archive' ? 'checked' : ''} /><span>${t('workEdit.placeInHistory')}</span></label>
                  </div>
                </div>
              </div>
            </div>

            <div class="pn-edit-writing-sec">
              <div class="pn-edit-sec-head">
                <div class="pn-edit-sec-label-group">
                  <label class="pn-edit-label" for="pn-edit-review-note">${t('thoughts')}</label>
                  <span class="tp-review-char-count${noteCounter.over ? ' is-over' : noteCounter.quoteOver ? ' is-quote-over' : ''}" data-review-char-count data-for-input="pn-edit-review-note" aria-live="polite">${noteCounter.text}</span>
                </div>
                <a href="/@${escapeHtml(handle)}/blog/new?workId=${encodeURIComponent(work.id)}" class="tp-link-muted tp-write-post-bridge" data-work-edit-leave-link>${t('workEdit.writeLongEssay')}</a>
              </div>
              <textarea id="pn-edit-review-note" name="note" rows="5" maxlength="${REVIEW_NOTE_MAX_WEIGHT}" data-review-note-input="${REVIEW_NOTE_MAX_WEIGHT}" data-review-quote-max="${REVIEW_QUOTE_MAX_WEIGHT}" data-review-note-locale="${escapeHtml(vm.display.locale || 'zh-CN')}" data-review-note-err="${escapeHtml(t('limits.reviewNoteTooLong'))}" placeholder="${t('writeYourThoughts')}" class="pn-edit-textarea pn-edit-note-canvas">${escapeHtml(userState.summaryNote || '')}</textarea>
              <p class="tp-review-quote-hint" data-review-quote-hint-el data-for-input="pn-edit-review-note" role="status"${noteCounter.quoteOver && !noteCounter.over ? '' : ' hidden'}>${escapeHtml(t('limits.reviewQuoteTruncateHint'))}</p>
            </div>

            <div class="pn-edit-visibility-row" data-work-edit-visibility>
              <span class="pn-edit-label">${t('visibility')}</span>
              <div class="pn-visibility-grid" role="radiogroup" aria-label="${escapeHtml(t('visibility'))}">
                <label class="pn-tier-choice ${userState.visibility !== 'private' ? 'is-selected' : ''}" data-visibility="public"><input type="radio" name="visibility" value="public" ${userState.visibility !== 'private' ? 'checked' : ''} /><span>${t('public')}</span></label>
                <label class="pn-tier-choice ${userState.visibility === 'private' ? 'is-selected' : ''}" data-visibility="private"><input type="radio" name="visibility" value="private" ${userState.visibility === 'private' ? 'checked' : ''} /><span>${t('private')}</span></label>
              </div>
            </div>
          </section>

          <section class="pn-edit-panel" data-work-edit-panel="curation"${normalizedTab === 'curation' ? '' : ' hidden'}>
            <div class="pn-edit-tag-cluster">
              <div class="pn-edit-sec-head">
                <label class="pn-edit-label" for="pn-edit-tag-draft">${t('topicEdit.titleLabel')}</label>
                <a href="/@${escapeHtml(handle)}/topics/new?workId=${encodeURIComponent(work.id)}" class="tp-link-muted" data-work-edit-leave-link>${t('topicEdit.newBtn')}</a>
              </div>
              <input id="pn-edit-tags-input" type="hidden" name="tags" value="${escapeHtml(attachedThemes.map((item) => item.title).join(', '))}" data-tags-hidden-input />
              <div class="pn-tag-composer-row">
                <input id="pn-edit-tag-draft" type="text" class="pn-edit-input" data-tag-draft-input placeholder="${t('workEdit.tagInputPlaceholder')}" list="pn-edit-tags-datalist" />
                <button type="button" class="tp-btn-outline" data-add-tag-btn>+ ${t('workEdit.addTagBtn')}</button>
              </div>
              <datalist id="pn-edit-tags-datalist">${unifiedThemes.map((tp) => `<option value="${escapeHtml(tp.title)}"></option>`).join('')}</datalist>
              ${unifiedThemes.length > 0 ? `<div class="pn-tag-suggestions" data-tag-suggestions${unifiedThemes.every((tp) => tp.isAttached) ? ' hidden' : ''}><span class="pn-tag-sug-label">${t('workEdit.existingTagsHint')}</span>${unifiedThemes.map((tp) => `<button type="button" class="pn-tag-sug-pill ${tp.isAttached ? 'is-active' : ''}" data-toggle-tag-sug="${escapeHtml(tp.title)}" data-sug-topic-id="${escapeHtml(tp.id)}" data-sug-tier-labels="${escapeHtml(JSON.stringify(tp.tierLabels || {}))}"${tp.isAttached ? ' hidden style="display:none;"' : ''}>+ ${escapeHtml(tp.title)}</button>`).join('')}</div>` : ''}
              <div class="pn-topic-edit-list" data-active-topics-list
                data-opt-unrated="${escapeHtml(t('library.themeRatingOptional'))}"
                data-default-tiers="${escapeHtml(JSON.stringify(defaultTierMap))}"
                data-rating-aria="${escapeHtml(t('library.themeRating'))}"
                data-note-placeholder="${escapeHtml(t('library.themeNote'))}"
                data-remove-aria="${escapeHtml(t('common.close'))}">
                ${attachedThemes
                  .map(
                    (tp) => `<div class="pn-topic-edit-row" data-topic-edit-row data-active-topic-row="${escapeHtml(tp.title)}" data-topic-key="${escapeHtml(tp.id)}">
                      <div class="pn-topic-row-badge">
                        <input type="hidden" name="topicIds" value="${escapeHtml(tp.id)}" />
                        <span class="badge-mono badge-topic">#${escapeHtml(tp.title)}</span>
                      </div>
                      <select name="topicScore_${escapeHtml(tp.id)}" class="pn-edit-select" aria-label="${escapeHtml(tp.title)} ${t('library.themeRating')}">
                        <option value="">${t('library.themeRatingOptional')}</option>
                        ${[5, 4, 3, 2, 1]
                          .map(
                            (r) =>
                              `<option value="${r}" ${tp.memberItem?.topicScore === r ? 'selected' : ''}>${escapeHtml(tp.tierLabels?.[String(r) as '5'] || getStudyTierLabel(r))}</option>`,
                          )
                          .join('')}
                      </select>
                      <input type="text" name="topicNote_${escapeHtml(tp.id)}" maxlength="${TOPIC_CONTEXT_NOTE_MAX}" value="${escapeHtml(tp.memberItem?.contextNote || '')}" placeholder="${t('library.themeNote')}" class="pn-edit-input" />
                      <button type="button" class="pn-fp-action-btn is-danger pn-topic-remove-btn" data-remove-work-topic="${escapeHtml(tp.title)}" aria-label="${t('common.close')}">×</button>
                    </div>`,
                  )
                  .join('')}
              </div>
            </div>
          </section>

          <section class="pn-edit-panel" data-work-edit-panel="media"${normalizedTab === 'media' ? '' : ' hidden'}>
            <div class="pn-edit-meta-cluster">
              <div class="pn-edit-field">
                <span class="pn-edit-label">${t('workEdit.sortTitle')}</span>
                <div class="pn-edit-input-with-reset">
                  <input type="text" name="sortTitle" maxlength="${SORT_TITLE_MAX}" value="${escapeHtml(customSortTitle)}" data-default-value="${escapeHtml(defaultSortTitle)}" placeholder="${escapeHtml(defaultSortTitle)}" class="pn-edit-input" />
                  <button type="button" class="pn-input-reset-btn" data-reset-field-btn title="${escapeHtml(t('library.reset'))}" aria-label="${escapeHtml(t('library.reset'))}">${resetIconSvg}</button>
                </div>
              </div>

              <div class="pn-edit-field" data-work-alias-field>
                <label class="pn-edit-label" for="pn-edit-alias-title">${t('workEdit.aliasTitle')}</label>
                <input type="text" id="pn-edit-alias-title" name="aliasTitle" maxlength="${WORK_TITLE_MAX}" value="" placeholder="${escapeHtml(t('workEdit.aliasTitlePlaceholder'))}" class="pn-edit-input" data-edit-alias-input />
                ${existingAliasesHtml}
              </div>

              <div class="pn-edit-media-url-grid">
                <div class="pn-edit-field">
                  <span class="pn-edit-label">${t('workEdit.customCoverUrl')}</span>
                  <div class="pn-edit-input-with-reset">
                    <input type="url" name="customCoverUrl" maxlength="${URL_MAX}" value="${escapeHtml(customCoverUrl)}" data-default-value="${escapeHtml(defaultCoverUrl)}" data-preview-fallback="${escapeHtml(workNsfw ? workImageUrl(coverSrc, true) : coverSrc)}" placeholder="${escapeHtml(defaultCoverUrl || 'https://...')}" class="pn-edit-input" data-edit-cover-input />
                    <button type="button" class="pn-input-reset-btn" data-reset-field-btn title="${escapeHtml(t('library.reset'))}" aria-label="${escapeHtml(t('library.reset'))}">${resetIconSvg}</button>
                  </div>
                </div>

                <div class="pn-edit-field">
                  <span class="pn-edit-label">${t('workEdit.customBackdropUrl')}</span>
                  <div class="pn-edit-input-with-reset">
                    <input type="url" name="customBackdropUrl" maxlength="${URL_MAX}" value="${escapeHtml(customBackdropUrl)}" data-default-value="${escapeHtml(defaultBackdropUrl)}" data-official-backdrop="${escapeHtml(defaultBackdropUrl)}" placeholder="${escapeHtml(defaultBackdropUrl || 'https://...')}" class="pn-edit-input" />
                    <button type="button" class="pn-input-reset-btn" data-reset-field-btn title="${escapeHtml(t('library.reset'))}" aria-label="${escapeHtml(t('library.reset'))}">${resetIconSvg}</button>
                  </div>
                </div>
              </div>
              <div class="pn-edit-field tp-nsfw-editor-toggle" data-work-nsfw-field>
                <input type="hidden" name="isNsfwPresent" value="1" />
                <label class="tp-nsfw-check-label">
                  <input type="checkbox" name="isNsfw" value="true"${workNsfw ? ' checked' : ''}${workNsfw && !canManageGlobalMeta ? ' disabled' : ''} data-edit-is-nsfw />
                  ${workNsfw && !canManageGlobalMeta ? '<input type="hidden" name="isNsfw" value="true" />' : ''}
                  <span>${escapeHtml(t('nsfw.workToggleLabel'))}</span>
                </label>
                <p class="tp-nsfw-editor-hint">${escapeHtml(t('nsfw.workToggleHint'))}</p>
                ${sharedMetaNoticeHtml}
              </div>
            </div>

            ${renderWorkEditSourcesSection({ handle, work, feedback: vm.sourceFeedback })}
          </section>

          ${existingState ? `<footer class="pn-edit-footer" data-work-edit-footer>
            <button type="submit" formaction="/@${escapeHtml(handle)}/works/${escapeHtml(work.id)}/delete" formnovalidate class="tp-btn-outline pn-btn-danger pn-delete-work-btn" data-delete-work-btn>${t('workEdit.deleteWorkBtn')}</button>
          </footer>` : ''}
        </div>
      </form>
      ${renderEditConfirmDialog()}
    </div>
  `;

    return renderPageLayout({
      title: `${t('workEdit.pageTitle')} · ${fullTitle}`,
      activeNav: 'work',
      customSpaceTabs,
      customSpaceTabsLabel: t('workEdit.pageTitle'),
      bodyHtml,
      locale: vm.display.locale,
      currentUser: vm.display.viewer,
      tierLabels: vm.display.tierLabels,
      avatars: vm.display.avatars,
      hideFooter: true,
    });
  });
}
