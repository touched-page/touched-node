import { escapeHtml } from '@touched/widgets';
import type { DemoUserState, DemoUserStudy, DemoWork } from '../data.js';
import { t } from '../i18n.js';
import { TOPIC_CONTEXT_NOTE_MAX, WORK_TITLE_MAX } from '../utils/limits.js';
import { isWorkNsfw, shouldBlurNsfwCover } from '../utils/nsfw.js';
import { renderSourceBadgeSvg } from '../utils/verified-sources.js';
import {
  getWorkSearchAliases,
  normalizeAliasDedupKey,
  WORK_SEARCH_ALIASES_KEY,
} from '../utils/work-titles.js';
import type { WorkEditTab } from './work-edit.view.js';
import { renderWorkCoverImg } from './work-cover.js';
import {
  collectWorkSourceBackdrops,
  collectWorkSourceCovers,
  sanitizeSourceCoverUrl,
  type SourceRefWithCover,
} from './work-edit-sources.js';

const CLOSE_ICON_SVG =
  '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

export interface RenderWorkEditCurationOptions {
  mode?: 'create' | 'edit';
  handle: string;
  work?: DemoWork | null;
  study?: DemoUserStudy | null;
  userState?: DemoUserState | null;
  normalizedTab: WorkEditTab;
  getStudyTierLabel: (rating: number) => string;
}

export function renderWorkEditCurationPanel(options: RenderWorkEditCurationOptions): string {
  const { mode = 'edit', handle, work, study, userState, normalizedTab, getStudyTierLabel } = options;

  const studyTopics = study?.topics ?? [];
  const topicEntries = studyTopics.map((tp) => {
    const memberItem = work ? tp.items.find((i) => i.workId === work.id) : undefined;
    return {
      id: tp.id,
      title: tp.title,
      tierLabels: tp.tierLabels,
      memberItem,
      isAttached: Boolean(memberItem),
    };
  });
  const attachedTopics = topicEntries.filter((tp) => tp.isAttached);

  const userTags = [...new Set((userState?.tags || []).map((tg) => tg.trim().replace(/^#+/, '').trim()).filter(Boolean))].slice(0, 50);
  const allStudyTags = [
    ...new Set([
      ...userTags,
      ...(study?.states ?? []).flatMap((st) => st.tags || []).map((tg) => tg.trim().replace(/^#+/, '').trim()).filter(Boolean),
    ]),
  ].slice(0, 50);

  const defaultTierMap = {
    '5': getStudyTierLabel(5),
    '4': getStudyTierLabel(4),
    '3': getStudyTierLabel(3),
    '2': getStudyTierLabel(2),
    '1': getStudyTierLabel(1),
  };

  const topicSuggestionsHtml =
    topicEntries.length > 0
      ? `<div class="pn-tag-suggestions" data-tag-suggestions${topicEntries.every((tp) => tp.isAttached) ? ' hidden' : ''}><span class="pn-tag-sug-label">${t('workEdit.existingTagsHint')}</span>${topicEntries
          .map(
            (tp) =>
              `<button type="button" class="pn-tag-sug-pill ${tp.isAttached ? 'is-active' : ''}" data-toggle-tag-sug="${escapeHtml(tp.title)}" data-sug-topic-id="${escapeHtml(tp.id)}" data-sug-tier-labels="${escapeHtml(JSON.stringify(tp.tierLabels || {}))}"${tp.isAttached ? ' hidden style="display:none;"' : ''}>+ ${escapeHtml(tp.title)}</button>`,
          )
          .join('')}</div>`
      : '';

  const attachedTopicRowsHtml = attachedTopics
    .map(
      (tp) => `<div class="pn-topic-edit-row" data-topic-edit-row data-active-topic-row="${escapeHtml(tp.title)}" data-topic-key="${escapeHtml(tp.id)}">
        <div class="pn-topic-row-badge">
          <input type="hidden" name="topicIds" value="${escapeHtml(tp.id)}" />
          <span class="badge-mono badge-topic">${escapeHtml(tp.title)}</span>
        </div>
        <select name="topicScore_${escapeHtml(tp.id)}" class="pn-edit-select" data-tp-select aria-label="${escapeHtml(tp.title)} ${t('library.themeRating')}">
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
    .join('');

  const activePersonalTagChipsHtml = userTags
    .map((tg) => {
      const removeAria = t('workEdit.removePersonalTagAria', { tag: tg });
      return `<span class="pn-personal-tag-chip" data-personal-tag-chip="${escapeHtml(tg)}"><span class="pn-personal-tag-text">#${escapeHtml(tg)}</span><button type="button" class="pn-personal-tag-rm" data-remove-personal-tag="${escapeHtml(tg)}" title="${escapeHtml(removeAria)}" aria-label="${escapeHtml(removeAria)}">${CLOSE_ICON_SVG}</button></span>`;
    })
    .join('');

  const personalTagSuggestionsHtml =
    allStudyTags.length > 0
      ? `<div class="pn-tag-suggestions" data-personal-tag-suggestions${allStudyTags.every((tg) => userTags.includes(tg)) ? ' hidden' : ''}><span class="pn-tag-sug-label">${escapeHtml(t('workEdit.existingPersonalTagsHint'))}</span>${allStudyTags
          .map((tg) => {
            const isAttached = userTags.includes(tg);
            return `<button type="button" class="pn-tag-sug-pill${isAttached ? ' is-active' : ''}" data-toggle-personal-tag-sug="${escapeHtml(tg)}"${isAttached ? ' hidden style="display:none;"' : ''}>#${escapeHtml(tg)}</button>`;
          })
          .join('')}</div>`
      : '';

  const newTopicLinkHtml =
    mode === 'edit' && work && handle
      ? `<a href="/@${escapeHtml(handle)}/topics/new?workId=${encodeURIComponent(work.id)}" class="tp-link-muted" data-work-edit-leave-link>${t('topicEdit.newBtn')}</a>`
      : '';

  return `
          <section class="pn-edit-panel" data-work-edit-panel="curation"${normalizedTab === 'curation' ? '' : ' hidden'}>
            <div class="pn-edit-tag-cluster">
              <input type="hidden" name="topicsPresent" value="1" />
              <div class="pn-edit-sec-head">
                <label class="pn-edit-label" for="pn-edit-tag-draft">${t('sidebar.filterThemes')}</label>
                ${newTopicLinkHtml}
              </div>
              <div class="pn-tag-composer-row">
                <input id="pn-edit-tag-draft" type="text" class="pn-edit-input" data-tag-draft-input placeholder="${t('workEdit.tagInputPlaceholder')}" list="pn-edit-tags-datalist" />
                <button type="button" class="tp-btn-outline" data-add-tag-btn>+ ${t('workEdit.addTagBtn')}</button>
              </div>
              <datalist id="pn-edit-tags-datalist">${topicEntries.map((tp) => `<option value="${escapeHtml(tp.title)}"></option>`).join('')}</datalist>
              ${topicSuggestionsHtml}
              <div class="pn-topic-edit-list" data-active-topics-list
                data-opt-unrated="${escapeHtml(t('library.themeRatingOptional'))}"
                data-default-tiers="${escapeHtml(JSON.stringify(defaultTierMap))}"
                data-rating-aria="${escapeHtml(t('library.themeRating'))}"
                data-note-placeholder="${escapeHtml(t('library.themeNote'))}"
                data-remove-aria="${escapeHtml(t('common.close'))}">
                ${attachedTopicRowsHtml}
              </div>
            </div>

            <div class="pn-edit-personal-tags-sec" data-work-personal-tags-sec>
              <input type="hidden" name="tagsPresent" value="1" />
              <input type="hidden" name="tags" value="${escapeHtml(userTags.join(', '))}" data-personal-tags-hidden />
              <label class="pn-edit-label" for="pn-edit-personal-tag-draft">${escapeHtml(t('workEdit.personalTagsLabel'))}</label>
              <div class="pn-personal-tag-composer-row">
                <input id="pn-edit-personal-tag-draft" type="text" maxlength="40" class="pn-edit-input" data-personal-tag-input placeholder="${escapeHtml(t('workEdit.personalTagsPlaceholder'))}" list="pn-edit-personal-tags-datalist" />
                <button type="button" class="tp-btn-outline" data-add-personal-tag-btn>+ ${escapeHtml(t('workEdit.addTagBtn'))}</button>
              </div>
              <datalist id="pn-edit-personal-tags-datalist">${allStudyTags.map((tg) => `<option value="${escapeHtml(tg)}"></option>`).join('')}</datalist>
              <div class="pn-personal-tags-active" data-personal-tags-active data-remove-aria-tpl="${escapeHtml(t('workEdit.removePersonalTagAria', { tag: '{tag}' }))}"${userTags.length === 0 ? ' hidden' : ''}>${activePersonalTagChipsHtml}</div>
              ${personalTagSuggestionsHtml}
            </div>
          </section>`;
}

export interface RenderWorkEditAliasFieldOptions {
  handle: string;
  work: DemoWork;
  canManageGlobalMeta: boolean;
  ownerSearchAliasKeys?: readonly string[];
  communitySearchAliases?: readonly string[];
}

export function renderWorkEditAliasField(options: RenderWorkEditAliasFieldOptions): string {
  const { handle, work, canManageGlobalMeta, ownerSearchAliasKeys = [], communitySearchAliases = [] } = options;

  const ownerKeySet = new Set(ownerSearchAliasKeys.map(k => k.trim().toLowerCase()).filter(Boolean));
  const savedSearchAliases = getWorkSearchAliases(work.titlesI18n);
  const existingKeys = new Set(savedSearchAliases.map(a => normalizeAliasDedupKey(a)).filter(Boolean));
  const visibleCommunityAliases = communitySearchAliases.filter(alias => {
    const k = normalizeAliasDedupKey(alias);
    return Boolean(k && !existingKeys.has(k) && !ownerKeySet.has(k));
  });

  const aliasAddAction = `/@${encodeURIComponent(handle)}/works/${encodeURIComponent(work.id)}/aliases`;
  const aliasDeleteAction = `/@${encodeURIComponent(handle)}/works/${encodeURIComponent(work.id)}/aliases/delete`;
  const communityBadgeLabel = t('workEdit.communityBadge');

  const communityChipsHtml =
    visibleCommunityAliases.length > 0
      ? `<div class="pn-meta-quick-pick pn-alias-community-pick" data-alias-community-pick role="group" aria-label="${escapeHtml(t('workEdit.quickPickGroupAria'))}">${visibleCommunityAliases
          .map(alias => {
            const ariaLabel = t('workEdit.adoptCommunityAliasAria', { alias });
            return `<button type="button" class="pn-meta-quick-chip is-community" data-community-alias-adopt="${escapeHtml(alias)}" title="${escapeHtml(ariaLabel)}" aria-label="${escapeHtml(ariaLabel)}"><span class="pn-meta-community-badge" aria-hidden="true">${escapeHtml(communityBadgeLabel)}</span><span class="pn-meta-quick-val">${escapeHtml(alias)}</span></button>`;
          })
          .join('')}</div>`
      : '';

  const existingAliasesHtml =
    savedSearchAliases.length > 0
      ? `<div class="pn-edit-aliases-list" data-work-existing-aliases data-alias-delete-action="${escapeHtml(aliasDeleteAction)}" data-alias-removed-msg="${escapeHtml(t('workEdit.aliasRemoved'))}" data-alias-failed-msg="${escapeHtml(t('workEdit.aliasRemoveFailed'))}"><span class="pn-edit-aliases-label">${escapeHtml(t('workEdit.existingAliasesLabel'))}</span>${savedSearchAliases
          .map(title => {
            const key = normalizeAliasDedupKey(title);
            const removable = canManageGlobalMeta || ownerKeySet.has(key);
            const removeAria = t('workEdit.removeAliasAria', { title });
            const removeBtn = removable
              ? `<button type="button" class="pn-edit-alias-del" data-work-alias-delete data-alias-locale="${WORK_SEARCH_ALIASES_KEY}" data-alias-title="${escapeHtml(title)}" title="${escapeHtml(removeAria)}" aria-label="${escapeHtml(removeAria)}">${CLOSE_ICON_SVG}</button>`
              : '';
            return `<span class="pn-edit-alias-chip" data-alias-chip data-alias-locale="${WORK_SEARCH_ALIASES_KEY}"><span>${escapeHtml(title)}</span>${removeBtn}</span>`;
          })
          .join('')}</div>`
      : '';

  return `
              <div class="pn-edit-field" data-work-alias-field
                data-alias-add-action="${escapeHtml(aliasAddAction)}"
                data-alias-delete-action="${escapeHtml(aliasDeleteAction)}"
                data-can-delete-alias="${canManageGlobalMeta ? 'true' : 'false'}"
                data-alias-existing-label="${escapeHtml(t('workEdit.existingAliasesLabel'))}"
                data-alias-added-msg="${escapeHtml(t('workEdit.aliasAdded'))}"
                data-alias-duplicate-msg="${escapeHtml(t('workEdit.aliasDuplicate'))}"
                data-alias-empty-msg="${escapeHtml(t('workEdit.aliasEmpty'))}"
                data-alias-add-failed-msg="${escapeHtml(t('workEdit.aliasAddFailed'))}"
                data-alias-removed-msg="${escapeHtml(t('workEdit.aliasRemoved'))}"
                data-alias-failed-msg="${escapeHtml(t('workEdit.aliasRemoveFailed'))}"
                data-alias-remove-aria-tpl="${escapeHtml(t('workEdit.removeAliasAria', { title: '{title}' }))}">
                <label class="pn-edit-label" for="pn-edit-alias-title">${escapeHtml(t('workEdit.aliasTitle'))}</label>
                <p class="pn-edit-hint">${escapeHtml(t('workEdit.searchAliasesHint'))}</p>
                <div class="pn-alias-composer-row" data-work-alias-composer>
                  <input type="text" id="pn-edit-alias-title" name="aliasTitle" maxlength="${WORK_TITLE_MAX}" value="" placeholder="${escapeHtml(t('workEdit.aliasTitlePlaceholder'))}" class="pn-edit-input" data-edit-alias-input />
                  <button type="button" class="tp-btn-outline pn-alias-add-btn" data-work-alias-add>+ ${escapeHtml(t('workEdit.addTagBtn'))}</button>
                </div>
                ${communityChipsHtml}
                ${existingAliasesHtml}
              </div>`;
}

export interface RenderWorkEditCoverPickerOptions {
  work: DemoWork;
  customCoverUrl?: string | null;
  defaultCoverUrl?: string | null;
  effectiveNsfw?: boolean;
  coverNoProxy?: boolean;
  ownerUserId?: string | null;
}

export function renderWorkEditCoverPicker(options: RenderWorkEditCoverPickerOptions): string {
  const { work, ownerUserId } = options;
  const workNsfw = isWorkNsfw(work);
  const effectiveNsfw = options.effectiveNsfw ?? workNsfw;
  const baseNsfw = Boolean(options.coverNoProxy ?? (workNsfw || effectiveNsfw)) || workNsfw || effectiveNsfw;
  const covers = collectWorkSourceCovers(work.sourceRefs as readonly SourceRefWithCover[], {
    ...(ownerUserId !== undefined ? { ownerUserId } : {}),
    includeNsfwSources: effectiveNsfw,
  });
  const cleanDefault = sanitizeSourceCoverUrl(options.defaultCoverUrl ?? work.coverUrl);
  const hasPendingAlternate = covers.length === 1 && Boolean(covers[0].isPendingConsensus) && covers[0].coverUrl !== cleanDefault;
  if (covers.length < 2 && !hasPendingAlternate) return '';

  const blurWhenNsfw = shouldBlurNsfwCover();
  const cleanCustom = sanitizeSourceCoverUrl(options.customCoverUrl);
  const activeCoverUrl = cleanCustom || cleanDefault;
  const pickerLabel = t('workEdit.sourceCoversLabel');
  const ariaTpl = t('workEdit.useSourceCoverAria', { source: '{source}' });

  const cardsHtml = covers
    .map((item) => {
      const cardNsfw = baseNsfw || item.isNsfwSource;
      const cardBlurred = cardNsfw && blurWhenNsfw;
      const isSelected = Boolean(activeCoverUrl && activeCoverUrl === item.coverUrl);
      const isDefault = Boolean(cleanDefault && cleanDefault === item.coverUrl);
      const ariaLabel = t('workEdit.useSourceCoverAria', { source: item.platformName });
      const badgeSvg = renderSourceBadgeSvg(item.badge, { size: 16, className: 'pn-cover-pick-badge-svg' });
      const thumbImg = renderWorkCoverImg({ coverUrl: item.coverUrl, alt: '', loading: 'lazy', isNsfw: cardNsfw });
      return `<button type="button" class="pn-cover-pick-card${isSelected ? ' is-selected' : ''}" aria-pressed="${isSelected ? 'true' : 'false'}" data-cover-picker-option data-cover-url="${escapeHtml(item.coverUrl)}" data-cover-source-id="${escapeHtml(item.sourceRefId)}" data-cover-source-ns="${escapeHtml(item.namespace)}" data-cover-source-name="${escapeHtml(item.platformName)}" data-cover-adult-ns="${item.isAdultSource ? 'true' : 'false'}" data-cover-source-nsfw="${item.isNsfwSource ? 'true' : 'false'}"${isDefault ? ' data-cover-default="true"' : ''} title="${escapeHtml(ariaLabel)}" aria-label="${escapeHtml(ariaLabel)}"><span class="pn-cover-pick-thumb${cardBlurred ? ' is-nsfw-blurred' : ''}" data-cover-pick-thumb>${thumbImg}</span><span class="pn-cover-pick-badge" aria-hidden="true">${badgeSvg}</span></button>`;
    })
    .join('');

  return `
                  <div class="pn-cover-picker" data-work-cover-picker data-cover-picker-label="${escapeHtml(pickerLabel)}" data-cover-picker-aria-tpl="${escapeHtml(ariaTpl)}" role="group" aria-labelledby="pn-cover-picker-label">
                    <span id="pn-cover-picker-label" class="pn-cover-picker-label">${escapeHtml(pickerLabel)}</span>
                    <div class="pn-cover-picker-row" data-cover-picker-row>${cardsHtml}</div>
                  </div>`;
}

export interface RenderWorkEditBackdropPickerOptions {
  work: DemoWork;
  customBackdropUrl?: string | null;
  defaultBackdropUrl?: string | null;
  effectiveNsfw?: boolean;
  coverNoProxy?: boolean;
  ownerUserId?: string | null;
}

export function renderWorkEditBackdropPicker(options: RenderWorkEditBackdropPickerOptions): string {
  const { work, ownerUserId } = options;
  const workNsfw = isWorkNsfw(work);
  const effectiveNsfw = options.effectiveNsfw ?? workNsfw;
  const baseNsfw = Boolean(options.coverNoProxy ?? (workNsfw || effectiveNsfw)) || workNsfw || effectiveNsfw;
  const backdrops = collectWorkSourceBackdrops(work.sourceRefs as readonly SourceRefWithCover[], {
    ...(ownerUserId !== undefined ? { ownerUserId } : {}),
    includeNsfwSources: effectiveNsfw,
  });
  const cleanDefault = sanitizeSourceCoverUrl(options.defaultBackdropUrl ?? work.backdropUrl);
  const hasPendingAlternate =
    backdrops.length === 1 && Boolean(backdrops[0].isPendingConsensus) && backdrops[0].backdropUrl !== cleanDefault;
  if (backdrops.length < 2 && !hasPendingAlternate) return '';

  const blurWhenNsfw = shouldBlurNsfwCover();
  const cleanCustom = sanitizeSourceCoverUrl(options.customBackdropUrl);
  const activeBackdropUrl = cleanCustom || cleanDefault;
  const pickerLabel = t('workEdit.sourceBackdropsLabel');
  const ariaTpl = t('workEdit.useSourceBackdropAria', { source: '{source}' });

  const cardsHtml = backdrops
    .map(item => {
      const cardNsfw = baseNsfw || item.isNsfwSource;
      const cardBlurred = cardNsfw && blurWhenNsfw;
      const isSelected = Boolean(activeBackdropUrl && activeBackdropUrl === item.backdropUrl);
      const isDefault = Boolean(cleanDefault && cleanDefault === item.backdropUrl);
      const ariaLabel = t('workEdit.useSourceBackdropAria', { source: item.platformName });
      const badgeSvg = renderSourceBadgeSvg(item.badge, { size: 16, className: 'pn-cover-pick-badge-svg' });
      const thumbImg = renderWorkCoverImg({ coverUrl: item.backdropUrl, alt: '', loading: 'lazy', isNsfw: cardNsfw });
      return `<button type="button" class="pn-cover-pick-card pn-backdrop-pick-card${isSelected ? ' is-selected' : ''}" aria-pressed="${isSelected ? 'true' : 'false'}" data-backdrop-picker-option data-backdrop-url="${escapeHtml(item.backdropUrl)}" data-backdrop-source-id="${escapeHtml(item.sourceRefId)}" data-backdrop-source-ns="${escapeHtml(item.namespace)}" data-backdrop-source-name="${escapeHtml(item.platformName)}" data-backdrop-adult-ns="${item.isAdultSource ? 'true' : 'false'}" data-backdrop-source-nsfw="${item.isNsfwSource ? 'true' : 'false'}"${isDefault ? ' data-backdrop-default="true"' : ''} title="${escapeHtml(ariaLabel)}" aria-label="${escapeHtml(ariaLabel)}"><span class="pn-cover-pick-thumb${cardBlurred ? ' is-nsfw-blurred' : ''}" data-backdrop-pick-thumb>${thumbImg}</span><span class="pn-cover-pick-badge" aria-hidden="true">${badgeSvg}</span></button>`;
    })
    .join('');

  return `
                  <div class="pn-cover-picker pn-backdrop-picker" data-work-backdrop-picker data-backdrop-picker-label="${escapeHtml(pickerLabel)}" data-backdrop-picker-aria-tpl="${escapeHtml(ariaTpl)}" role="group" aria-labelledby="pn-backdrop-picker-label">
                    <span id="pn-backdrop-picker-label" class="pn-cover-picker-label">${escapeHtml(pickerLabel)}</span>
                    <div class="pn-cover-picker-row" data-backdrop-picker-row>${cardsHtml}</div>
                  </div>`;
}
