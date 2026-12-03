import { escapeHtml } from '@touched/widgets';
import { makeEditorialCoverDataUri, type DemoUserState, type DemoUserStudy, type DemoWork } from '../data.js';
import { workImageUrl, cleanWorkTitle, cleanPersonName, t, localizedPersonName, localizedWorkTitle, getRatingSemanticLabel } from '../i18n.js';
import { buildNsfwCoverPresentation, isWorkNsfw } from '../utils/nsfw.js';
import {
  resolvePersonalBackdropUrl,
  resolvePersonalCategory,
  resolvePersonalCoverUrl,
  resolvePersonalNsfw,
  resolvePersonalTitle,
} from '../utils/personal-overlay.js';
import { renderArticleCard, renderCheckinCalendarHtml } from './cards.view.js';
import { renderCopyDiscourseButton } from '../utils/discourse-markdown.js';
import { renderBlogWorkbench, type BlogQueryOptions } from './blog-index.view.js';
export function resolveStageHeroBackdrop(
  state: Pick<DemoUserState, 'customBackdropUrl' | 'customCoverUrl'>,
  work: Pick<DemoWork, 'backdropUrl' | 'coverUrl'> | undefined,
  coverSrc: string,
  isOwner = true,
): { backdropSrc: string; hasDedicatedBackdrop: boolean } {
  const effectiveCover = resolvePersonalCoverUrl({
    customCoverUrl: state.customCoverUrl,
    globalCoverUrl: work?.coverUrl,
    isOwner,
  });
  const customBackdrop = resolvePersonalBackdropUrl({
    customBackdropUrl: state.customBackdropUrl,
    globalBackdropUrl: '',
    isOwner,
  });
  if (customBackdrop) {
    return { backdropSrc: customBackdrop, hasDedicatedBackdrop: customBackdrop !== effectiveCover };
  }
  const workBackdrop = work?.backdropUrl?.trim() || '';
  if (workBackdrop && workBackdrop !== (work?.coverUrl?.trim() || '') && workBackdrop !== effectiveCover) {
    return { backdropSrc: workBackdrop, hasDedicatedBackdrop: true };
  }
  return { backdropSrc: coverSrc, hasDedicatedBackdrop: false };
}

export type SpaceViewModel = {
  study: DemoUserStudy;
  works: Record<string, DemoWork>;
  viewerHandle: string | null;
  viewerStudy: DemoUserStudy | null;
  checkinDays: string[];
  categoryFilter: string;
  activeProfileTab: string;
  libraryView: string;
  resonanceFilter: string;
  requestedTopicParam: string;
  requestedTagParam?: string;
  stageState: DemoUserState;
  stageWork: DemoWork;
  renderSidebarGroup: (title: string, list: DemoUserState[], open?: boolean, compact?: boolean) => string;
  timeBuckets: Map<string, DemoUserState[]>;
  allStudyTags: string[];
  tier5States: DemoUserState[];
  tier4States: DemoUserState[];
  tier3States: DemoUserState[];
  archivedStates: DemoUserState[];
  archiveStates: DemoUserState[];
  readyPoolStates: DemoUserState[];
  filteredStates: DemoUserState[];
  stageArticles: (id: string) => string;
  tier2Count: number;
  tier1Count: number;
  goldenCount: number;
  blogQuery?: BlogQueryOptions;
  siteOrigin?: string;
};
export function renderSpacePanels(model: SpaceViewModel): string {
  const { study, works, viewerHandle, checkinDays, activeProfileTab, tier5States, tier4States, tier3States, archivedStates, tier2Count, tier1Count } = model;
  const isOwner = viewerHandle === study.handle;
  const stateByWorkId = new Map(study.states.map((st) => [st.workId, st]));
  return `
          <div data-np-tab-panel="calendar" style="${activeProfileTab === 'calendar' ? '' : 'display:none;'}">
            ${renderCheckinCalendarHtml(checkinDays, study.handle, { articles: study.articles, states: study.states })}
          </div>

          <section data-np-tab-panel="blog" style="${activeProfileTab === 'blog' ? '' : 'display:none;'}margin-bottom:1.5rem;">
            ${renderBlogWorkbench({ study, works, viewerHandle, query: model.blogQuery })}
          </section>

          <div class="grid-2" data-np-tab-panel="topics" style="${activeProfileTab === 'topics' ? '' : 'display:none;'}margin-bottom:1.25rem;">
            <section class="study-card" aria-label="${t('themeLists2')}" style="margin-bottom:0;">
              <div class="section-title-row">
                <h2 class="serif-heading" style="font-size:1.12rem;">${t('themeLists2')}</h2>
              </div>
              ${study.topics
                .map(
                  (topic) => `
                  <div style="margin-bottom:0.85rem;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;margin-bottom:0.45rem;">
                      <h3 class="serif-heading" style="font-size:0.96rem;margin:0;"><a href="/t/${encodeURIComponent(topic.id)}" style="color:var(--tp-ink);">「${escapeHtml(topic.title)}」</a></h3>
                      ${renderCopyDiscourseButton(`topic:${topic.id}`, { className: 'pill tp-icon-pill tp-icon-btn tp-copy-md-btn' })}
                    </div>
                    ${topic.items
                      .map(
                        (item) => {
                          const itemFullTitle = localizedWorkTitle(works[item.workId]) || item.workTitle;
                          const itemDisplayTitle = resolvePersonalTitle(stateByWorkId.get(item.workId), cleanWorkTitle(itemFullTitle));
                          return `
                        <div style="padding:0.65rem 0.8rem;background:var(--tp-bg-inset);border:1px solid var(--tp-border);border-radius:10px;margin-top:0.4rem;">
                          <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
                            <strong style="font-size:0.88rem;"><a href="/works/${escapeHtml(item.workId)}" style="color:var(--tp-ink);">${escapeHtml(itemDisplayTitle)}<span class="sr-only"> ${escapeHtml(itemFullTitle)}</span></a></strong>
                            <span class="badge-mono badge-amber" title="${escapeHtml((item.topicScore ? (topic.tierLabels?.[String(item.topicScore) as '5'] || study.tierLabels?.[String(item.topicScore) as '5'] || getRatingSemanticLabel(item.topicScore)) : undefined) || '')}">${escapeHtml((item.topicScore ? (topic.tierLabels?.[String(item.topicScore) as '5'] || study.tierLabels?.[String(item.topicScore) as '5'] || getRatingSemanticLabel(item.topicScore)) : undefined) ?? t('recommended'))}</span>
                          </div>
                          <p style="margin:0.25rem 0 0;font-size:0.82rem;color:var(--tp-ink-secondary);">${escapeHtml(item.contextNote)}</p>
                        </div>`;
                        },
                      )
                      .join('')}
                  </div>`,
                )
                .join('')}
            </section>

            <section class="study-card" aria-label="${t('articlesAndEssays')}" style="margin-bottom:0;">
              <div class="section-title-row">
                <h2 class="serif-heading" style="font-size:1.12rem;">${t('articlesAndEssays')}</h2>
              </div>
              ${study.articles.map(art => renderArticleCard(art, works, { viewerHandle, returnTo: `/@${encodeURIComponent(study.handle)}` })).join('')}
            </section>
          </div>


        </div>
      </div>

      <!-- Viral Share Poster Modal -->
      <div id="np-share-modal" class="np-share-modal" role="dialog" aria-label="${t('shareTastePoster')}">
        <div class="np-share-card">
          <div class="np-share-head">
            <div>
              <div data-share-modal-title style="font-size:1.08rem;font-weight:800;color:var(--tp-ink);">${escapeHtml(cleanPersonName(localizedPersonName(study.displayName, study.handle)))} · ${t('tasteBoard2')}</div>
              <div style="font-size:0.76rem;color:var(--tp-ink-secondary);margin-top:0.15rem;">touched.page/@${escapeHtml(study.handle)} · <span data-share-total-count>${tier5States.length + tier4States.length + tier3States.length + tier2Count + tier1Count}</span> ${t('items')}</div>
            </div>
            <button type="button" class="tp-close-btn" data-close-share-modal aria-label="${escapeHtml(t('common.close'))}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
          </div>
          <div class="np-share-tiers">
            ${[
              { tier: 5, label: study.tierLabels?.['5'] || getRatingSemanticLabel(5)!, bg: 'var(--tp-tier-5-bg)', list: tier5States },
              { tier: 4, label: study.tierLabels?.['4'] || getRatingSemanticLabel(4)!, bg: 'var(--tp-tier-4-bg)', list: tier4States },
              { tier: 3, label: study.tierLabels?.['3'] || getRatingSemanticLabel(3)!, bg: 'var(--tp-tier-3-bg)', list: tier3States },
              { tier: 2, label: study.tierLabels?.['2'] || getRatingSemanticLabel(2)!, bg: 'var(--tp-tier-2-bg)', list: archivedStates.filter(st => st.rating === 2) },
              { tier: 1, label: study.tierLabels?.['1'] || getRatingSemanticLabel(1)!, bg: 'var(--tp-tier-1-bg)', list: archivedStates.filter(st => st.rating === 1) },
            ]
              .map(
                (row) => `
                <div class="np-share-tier-row" data-share-tier="${row.tier}" style="${row.list.length === 0 ? 'display:none;' : ''}">
                  <div class="np-share-tier-head">
                    <span class="np-share-tier-pill" data-share-tier-label style="background:${row.bg};">${escapeHtml(row.label)}</span>
                    <span class="np-share-tier-count" data-share-tier-count>${row.list.length}</span>
                  </div>
                  <div class="np-share-tier-track" data-share-tier-track>
                    ${row.list
                      .map((s) => {
                        const w = works[s.workId];
                        const rawTitle = localizedWorkTitle(w) || s.workTitle;
                        const cleanTitle = resolvePersonalTitle(s, cleanWorkTitle(rawTitle));
                        const effCat = resolvePersonalCategory(s, w);
                        const cov = resolvePersonalCoverUrl({ customCoverUrl: s.customCoverUrl, globalCoverUrl: w?.coverUrl, isOwner }) || makeEditorialCoverDataUri(cleanTitle, effCat.toUpperCase());
                        const globalNsfw = isWorkNsfw(w);
                        const effNsfw = resolvePersonalNsfw({ state: s, work: w, isOwner });
                        const noProxy = globalNsfw || effNsfw;
                        const nc = buildNsfwCoverPresentation(effNsfw, { compact: true, revealLabel: t('nsfw.veilRevealAria'), hideLabel: t('nsfw.veilHideAria') });
                        return `<div class="np-share-item"><span class="np-share-item-thumb-wrap${nc.wrapClass}"${nc.wrapAttrs}><img referrerpolicy="no-referrer" src="${escapeHtml(workImageUrl(cov, noProxy))}" alt="${escapeHtml(cleanTitle)}" title="${escapeHtml(cleanTitle)}" class="np-share-thumb"${nc.imgAttrs}${noProxy && !nc.isNsfw ? ' data-no-proxy="1"' : ''} />${nc.veilHtml}</span><span class="np-share-item-title">${escapeHtml(cleanTitle)}</span></div>`;
                      })
                      .join('')}
                  </div>
                </div>`,
              )
              .join('')}
          </div>
          <div class="np-share-foot">
            <div style="font-size:0.78rem;color:var(--tp-ink-secondary);font-family:var(--tp-font-mono);">touched.page/@${escapeHtml(study.handle)}</div>
            <button type="button" class="pill is-active" data-download-share-png>${t('downloadHighResolutionPng')}</button>
          </div>
        </div>
      </div>
`;
}
