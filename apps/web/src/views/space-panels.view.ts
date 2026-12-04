import { escapeHtml } from '@touched/widgets';
import type { DemoUserState, DemoUserStudy, DemoWork } from '../data.js';
import { cleanWorkTitle, t, localizedWorkTitle, getRatingSemanticLabel } from '../i18n.js';
import {
  resolvePersonalBackdropUrl,
  resolvePersonalCoverUrl,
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
  const { study, works, viewerHandle, checkinDays, activeProfileTab } = model;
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
`;
}
