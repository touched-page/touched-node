import { escapeHtml, type WorkCategory } from '@touched/widgets';
import type { DemoUserState, DemoWork } from '../data.js';
import {
  cleanWorkTitle,
  getCategoryBadgeLabel,
  getSubtypeLabel,
  localizedCreator,
  localizedWorkTitle,
  t,
} from '../i18n.js';
import { SORT_TITLE_MAX, URL_MAX } from '../utils/limits.js';
import {
  CATEGORY_SUBTYPE_PRESETS,
  CUSTOM_CREATOR_MAX,
  CUSTOM_SUBTYPE_MAX,
  parseCustomCreator,
  parseCustomReleaseYear,
  parseCustomSubtype,
  resolvePersonalCategory,
  resolvePersonalCreator,
  resolvePersonalReleaseYear,
  resolvePersonalSubtype,
} from '../utils/personal-overlay.js';

export interface WorkEditMetaPreviewData {
  effectiveCategory: WorkCategory;
  effectiveSubtype?: string;
  effectiveCreator: string;
  effectiveReleaseYear?: number;
  defaultCategoryLabel: string;
  metaHtml: string;
}

export function buildWorkEditMetaPreview(work: DemoWork, userState: DemoUserState): WorkEditMetaPreviewData {
  const effectiveCategory = resolvePersonalCategory(userState, work);
  const effectiveSubtype = resolvePersonalSubtype(userState, work);
  const defaultCreator = localizedCreator(work).trim();
  const effectiveCreator = (resolvePersonalCreator(userState, work, defaultCreator) || '').trim();
  const effectiveReleaseYear = resolvePersonalReleaseYear(userState, work);
  const defaultCategoryLabel = getCategoryBadgeLabel(work.category, work.subtype).trim() || t('wave2.mediaTypeOther');
  const effectiveCatLabel = getCategoryBadgeLabel(effectiveCategory, effectiveSubtype).trim();
  const parts = [
    effectiveCatLabel
      ? `<span data-edit-cat-text data-default-cat="${escapeHtml(defaultCategoryLabel)}">${escapeHtml(effectiveCatLabel)}</span>`
      : '',
    effectiveCreator ? `<span data-edit-creator-text>${escapeHtml(effectiveCreator)}</span>` : '',
    effectiveReleaseYear ? `<span data-edit-year-text>${escapeHtml(String(effectiveReleaseYear))}</span>` : '',
  ].filter(Boolean);
  return {
    effectiveCategory,
    effectiveSubtype,
    effectiveCreator,
    effectiveReleaseYear,
    defaultCategoryLabel,
    metaHtml: parts.join(' · '),
  };
}

export interface RenderWorkEditMediaOverlayOptions {
  work: DemoWork;
  userState: DemoUserState;
  resetIconSvg: string;
  defaultCoverUrl: string;
  customCoverUrl: string;
  previewFallbackUrl: string;
  coverPlaceholder: string;
  defaultBackdropUrl: string;
  customBackdropUrl: string;
  backdropPlaceholder: string;
  coverPickerHtml: string;
  customNsfwVal: string;
  defaultNsfwLabel: string;
  oppositeNsfwVal: string;
  oppositeNsfwLabel: string;
  sharedMetaNoticeHtml: string;
}

export function renderWorkEditMediaOverlayCluster(opts: RenderWorkEditMediaOverlayOptions): string {
  const { work, userState, resetIconSvg } = opts;
  const fullTitle = localizedWorkTitle(work) || work.primaryTitle;
  const cleanTitle = cleanWorkTitle(fullTitle);
  const customTitleValue = (userState.customTitle || userState.sortTitle || '').trim();
  const customCategoryVal = userState.customCategory || '';
  const effectiveCategory = resolvePersonalCategory(userState, work);
  const defaultCategoryLabel = getCategoryBadgeLabel(work.category, work.subtype).trim() || t('wave2.mediaTypeOther');

  const presets = CATEGORY_SUBTYPE_PRESETS[effectiveCategory] ?? [];
  const savedCustomSubtype = parseCustomSubtype(userState.customSubtype) || '';
  const isPresetSubtype = Boolean(savedCustomSubtype && presets.includes(savedCustomSubtype));
  const isCustomSubtype = Boolean(savedCustomSubtype && !isPresetSubtype);
  const baseSubtype = work.subtype?.trim() || '';
  const baseSubtypeDisplay = baseSubtype ? (getSubtypeLabel(baseSubtype) || baseSubtype) : '';
  const followDefaultSubtypeLabel =
    effectiveCategory === work.category && baseSubtypeDisplay
      ? t('workEdit.followDefaultPrefix', { value: baseSubtypeDisplay })
      : t('workEdit.followDefaultSimple');

  const defaultCreator = localizedCreator(work).trim();
  const customCreatorVal = parseCustomCreator(userState.customCreator) || '';
  const creatorPlaceholder = defaultCreator
    ? t('workEdit.followDefaultPrefix', { value: defaultCreator })
    : t('workEdit.customCreatorEmptyPlaceholder');

  const defaultYear = work.releaseYear && work.releaseYear > 0 ? String(work.releaseYear) : '';
  const customYearNum = parseCustomReleaseYear(userState.customReleaseYear);
  const customYearVal = customYearNum !== null ? String(customYearNum) : '';
  const yearPlaceholder = defaultYear
    ? t('workEdit.followDefaultPrefix', { value: defaultYear })
    : t('workEdit.customReleaseYearEmptyPlaceholder');

  const allPresetKeys = [...new Set(Object.values(CATEGORY_SUBTYPE_PRESETS).flat())];
  const subtypeLabels: Record<string, string> = {};
  for (const key of allPresetKeys) {
    subtypeLabels[key] = getSubtypeLabel(key) || key;
  }
  if (baseSubtype && !subtypeLabels[baseSubtype.toLowerCase()]) {
    subtypeLabels[baseSubtype.toLowerCase()] = baseSubtypeDisplay;
  }

  const metaConfig = {
    baseCategory: work.category,
    baseSubtype,
    baseCreator: defaultCreator,
    baseYear: defaultYear,
    initialSubtype: savedCustomSubtype,
    catLabels: {
      game: getCategoryBadgeLabel('game'),
      screen: getCategoryBadgeLabel('screen'),
      book: getCategoryBadgeLabel('book'),
      audio: getCategoryBadgeLabel('audio'),
      other: getCategoryBadgeLabel('other'),
    },
    subtypeLabels,
    presets: CATEGORY_SUBTYPE_PRESETS,
    followDefaultSimple: t('workEdit.followDefaultSimple'),
    followDefaultPrefix: t('workEdit.followDefaultPrefix', { value: '{value}' }),
    customOptionLabel: t('workEdit.customSubtypeCustomOption'),
  };

  const resetAria = escapeHtml(t('library.reset'));

  return `            <div class="pn-edit-meta-cluster" data-edit-meta-config="${escapeHtml(JSON.stringify(metaConfig))}">
              <p class="pn-edit-overlay-hint">${escapeHtml(t('workEdit.overlayScopeHint'))}</p>

              <div class="pn-edit-field">
                <label class="pn-edit-label" for="pn-edit-custom-title">${escapeHtml(t('workEdit.customTitleLabel'))}</label>
                <div class="pn-edit-input-with-reset">
                  <input id="pn-edit-custom-title" type="text" name="customTitle" maxlength="${SORT_TITLE_MAX}" value="${escapeHtml(customTitleValue)}" data-default-value="" data-fallback-title="${escapeHtml(cleanTitle)}" placeholder="${escapeHtml(t('workEdit.followDefaultPrefix', { value: cleanTitle }))}" class="pn-edit-input" data-edit-custom-title-input />
                  <button type="button" class="pn-input-reset-btn" data-reset-field-btn title="${resetAria}" aria-label="${resetAria}">${resetIconSvg}</button>
                </div>
              </div>

              <div class="pn-edit-overlay-grid">
                <div class="pn-edit-field">
                  <label class="pn-edit-label" for="pn-edit-custom-category">${escapeHtml(t('workEdit.customCategoryLabel'))}</label>
                  <select id="pn-edit-custom-category" name="customCategory" class="pn-edit-select" data-tp-select data-edit-custom-category aria-label="${escapeHtml(t('workEdit.customCategoryLabel'))}">
                    <option value=""${!customCategoryVal ? ' selected' : ''}>${escapeHtml(t('workEdit.followDefaultPrefix', { value: defaultCategoryLabel }))}</option>
                    <option value="game"${customCategoryVal === 'game' ? ' selected' : ''}>${escapeHtml(t('games'))}</option>
                    <option value="screen"${customCategoryVal === 'screen' ? ' selected' : ''}>${escapeHtml(t('screen'))}</option>
                    <option value="book"${customCategoryVal === 'book' ? ' selected' : ''}>${escapeHtml(t('books'))}</option>
                    <option value="audio"${customCategoryVal === 'audio' ? ' selected' : ''}>${escapeHtml(t('audio'))}</option>
                    <option value="other"${customCategoryVal === 'other' ? ' selected' : ''}>${escapeHtml(t('wave2.mediaTypeOther'))}</option>
                  </select>
                </div>

                <div class="pn-edit-field">
                  <label class="pn-edit-label" for="pn-edit-custom-subtype">${escapeHtml(t('workEdit.customSubtypeLabel'))}</label>
                  <select id="pn-edit-custom-subtype" name="customSubtype" class="pn-edit-select" data-tp-select data-edit-custom-subtype-select aria-label="${escapeHtml(t('workEdit.customSubtypeLabel'))}">
                    <option value="" data-subtype-default-opt${!savedCustomSubtype ? ' selected' : ''}>${escapeHtml(followDefaultSubtypeLabel)}</option>
                    ${presets
                      .map(
                        key =>
                          `<option value="${escapeHtml(key)}" data-subtype-preset-opt${isPresetSubtype && savedCustomSubtype === key ? ' selected' : ''}>${escapeHtml(subtypeLabels[key] || key)}</option>`,
                      )
                      .join('')}
                    <option value="__custom__" data-subtype-custom-opt${isCustomSubtype ? ' selected' : ''}>${escapeHtml(t('workEdit.customSubtypeCustomOption'))}</option>
                  </select>
                  <div class="pn-edit-input-with-reset pn-edit-subtype-custom-wrap" data-edit-subtype-custom-wrap${isCustomSubtype ? '' : ' hidden'}>
                    <input id="pn-edit-custom-subtype-input" type="text" name="customSubtypeCustom" maxlength="${CUSTOM_SUBTYPE_MAX}" value="${escapeHtml(isCustomSubtype ? savedCustomSubtype : '')}" placeholder="${escapeHtml(t('workEdit.customSubtypePlaceholder'))}" class="pn-edit-input" data-edit-custom-subtype-input />
                    <button type="button" class="pn-input-reset-btn" data-reset-subtype-btn title="${resetAria}" aria-label="${resetAria}">${resetIconSvg}</button>
                  </div>
                </div>
              </div>

              <div class="pn-edit-overlay-grid">
                <div class="pn-edit-field">
                  <label class="pn-edit-label" for="pn-edit-custom-creator">${escapeHtml(t('workEdit.customCreatorLabel'))}</label>
                  <div class="pn-edit-input-with-reset">
                    <input id="pn-edit-custom-creator" type="text" name="customCreator" maxlength="${CUSTOM_CREATOR_MAX}" value="${escapeHtml(customCreatorVal)}" data-default-value="" placeholder="${escapeHtml(creatorPlaceholder)}" class="pn-edit-input" data-edit-custom-creator-input />
                    <button type="button" class="pn-input-reset-btn" data-reset-field-btn title="${resetAria}" aria-label="${resetAria}">${resetIconSvg}</button>
                  </div>
                </div>

                <div class="pn-edit-field">
                  <label class="pn-edit-label" for="pn-edit-custom-release-year">${escapeHtml(t('workEdit.customReleaseYearLabel'))}</label>
                  <div class="pn-edit-input-with-reset">
                    <input id="pn-edit-custom-release-year" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" name="customReleaseYear" value="${escapeHtml(customYearVal)}" data-default-value="" placeholder="${escapeHtml(yearPlaceholder)}" class="pn-edit-input" data-edit-custom-year-input />
                    <button type="button" class="pn-input-reset-btn" data-reset-field-btn title="${resetAria}" aria-label="${resetAria}">${resetIconSvg}</button>
                  </div>
                </div>
              </div>

              <div class="pn-edit-media-url-grid">
                <div class="pn-edit-field">
                  <label class="pn-edit-label" for="pn-edit-custom-cover">${t('workEdit.customCoverUrl')}</label>
                  <div class="pn-edit-input-with-reset">
                    <input id="pn-edit-custom-cover" type="url" name="customCoverUrl" maxlength="${URL_MAX}" value="${escapeHtml(opts.customCoverUrl)}" data-default-value="${escapeHtml(opts.defaultCoverUrl)}" data-preview-fallback="${escapeHtml(opts.previewFallbackUrl)}" placeholder="${escapeHtml(opts.coverPlaceholder)}" class="pn-edit-input" data-edit-cover-input />
                    <button type="button" class="pn-input-reset-btn" data-reset-field-btn title="${resetAria}" aria-label="${resetAria}">${resetIconSvg}</button>
                  </div>
                  ${opts.coverPickerHtml}
                </div>

                <div class="pn-edit-field">
                  <label class="pn-edit-label" for="pn-edit-custom-backdrop">${t('workEdit.customBackdropUrl')}</label>
                  <div class="pn-edit-input-with-reset">
                    <input id="pn-edit-custom-backdrop" type="url" name="customBackdropUrl" maxlength="${URL_MAX}" value="${escapeHtml(opts.customBackdropUrl)}" data-default-value="${escapeHtml(opts.defaultBackdropUrl)}" data-official-backdrop="${escapeHtml(opts.defaultBackdropUrl)}" placeholder="${escapeHtml(opts.backdropPlaceholder)}" class="pn-edit-input" />
                    <button type="button" class="pn-input-reset-btn" data-reset-field-btn title="${resetAria}" aria-label="${resetAria}">${resetIconSvg}</button>
                  </div>
                </div>
              </div>

              <div class="pn-edit-field pn-edit-nsfw-field" data-work-nsfw-field>
                <label class="pn-edit-label" for="pn-edit-custom-nsfw">${escapeHtml(t('workEdit.customNsfwLabel'))}</label>
                <select id="pn-edit-custom-nsfw" name="customNsfw" class="pn-edit-select" data-tp-select data-edit-custom-nsfw aria-label="${escapeHtml(t('workEdit.customNsfwLabel'))}">
                  <option value=""${opts.customNsfwVal === '' ? ' selected' : ''}>${escapeHtml(opts.defaultNsfwLabel)}</option>
                  <option value="${opts.oppositeNsfwVal}"${opts.customNsfwVal === opts.oppositeNsfwVal ? ' selected' : ''}>${escapeHtml(opts.oppositeNsfwLabel)}</option>
                </select>
                ${opts.sharedMetaNoticeHtml}
              </div>
            </div>`;
}
