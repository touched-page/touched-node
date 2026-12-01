import type { SpacePayload, SystemList } from '../types.js';
import {
  ACTIVE_LISTS,
  archivedPublicWorks,
  CATEGORY_FILTERS,
  escapeHtml,
  ICONS,
  publicTopics,
  resolveTierLabel,
  SYSTEM_LISTS,
  visibleWorks,
  workCard,
} from '../render.js';

export function LibrarySection(space: SpacePayload, _options?: { siteOrigin?: string }): string {
  const { user } = space;
  const works = visibleWorks(space);
  const worksById = new Map(works.map(w => [w.id, w]));
  const archived = archivedPublicWorks(space);
  const topics = publicTopics(space);
  const tags = [...new Set(works.flatMap(work => work.tags ?? []).map(t => t.trim()).filter(Boolean))];

  const activeSections = ACTIVE_LISTS.map(list => {
    const items = works.filter(work => work.systemList === list);
    if (!items.length) return '';
    const label = resolveTierLabel(list, user.tierLabels);
    return `<section class="library-group" data-system-list="${list}">
      <div class="library-group-head">
        <div class="library-group-title-wrap">
          <span class="tier-dot" data-tier="${list}" aria-hidden="true"></span>
          <h2>${escapeHtml(label)}</h2>
          <span class="count-pill" data-group-count>${items.length}</span>
        </div>
      </div>
      <div class="library-grid">${items.map(work => workCard(work, { tierLabels: user.tierLabels, anchorId: true })).join('')}</div>
    </section>`;
  }).join('');

  const topicsHtml = topics.length > 0 ? `<section class="library-block theme-lists-section" data-theme-lists aria-labelledby="theme-lists-heading">
    <div class="section-head">
      <div class="section-head-left">
        <h2 id="theme-lists-heading">主题清单</h2>
        <span class="section-count" data-theme-lists-count>${topics.length}</span>
      </div>
    </div>
    <div class="theme-lists-stack">${topics.map(topic => {
      const visibleItems = (topic.items ?? [])
        .map(item => ({ item, work: worksById.get(item.workId) }))
        .filter((entry): entry is { item: typeof entry.item; work: NonNullable<typeof entry.work> } => Boolean(entry.work));
      return `<section class="theme-list-block" id="topic-${escapeHtml(topic.id)}">
        <div class="theme-list-head">
          <div class="theme-list-title-row">
            <h3>${escapeHtml(topic.title)}</h3>
            <span class="count-pill" data-topic-count>${visibleItems.length}</span>
          </div>
          ${topic.description ? `<p class="theme-list-desc">${escapeHtml(topic.description)}</p>` : ''}
        </div>
        ${visibleItems.length > 0 ? `<div class="theme-items-grid">${visibleItems.map(({ item, work }) => {
          const validScore = item.topicScore && Number.isInteger(item.topicScore) && item.topicScore >= 1 && item.topicScore <= 5
            ? String(item.topicScore) as SystemList
            : null;
          const scoreLabel = validScore ? resolveTierLabel(validScore, topic.tierLabels ?? user.tierLabels) : '';
          return `<div class="theme-work-item">
            ${workCard(work, { variant: 'horizontal', tierLabels: user.tierLabels, hideTier: Boolean(validScore) })}
            ${(validScore || item.contextNote) ? `<div class="theme-item-foot">
              ${validScore && scoreLabel ? `<span class="tier-pill" data-tier="${validScore}" data-topic-score="${validScore}">${escapeHtml(scoreLabel)}</span>` : ''}
              ${item.contextNote ? `<p class="theme-context-note">${escapeHtml(item.contextNote)}</p>` : ''}
            </div>` : ''}
          </div>`;
        }).join('')}</div>` : '<p class="quiet-empty">该主题清单暂无公开作品。</p>'}
      </section>`;
    }).join('')}</div>
  </section>` : '<section class="library-block theme-lists-section" data-theme-lists aria-label="主题清单"></section>';

  const tagsHtml = tags.length > 0 ? `<section class="library-block work-tags-section" data-work-tags aria-labelledby="work-tags-heading">
    <div class="section-head">
      <div class="section-head-left">
        <h2 id="work-tags-heading">标签</h2>
        <span class="section-count" data-work-tags-count>${tags.length}</span>
      </div>
    </div>
    <div class="tag-groups-stack">${tags.map(tag => {
      const matched = works.filter(work => work.tags?.includes(tag));
      return `<details class="tag-group">
        <summary class="tag-group-summary">${ICONS.chevron}<span class="tag-name">#${escapeHtml(tag)}</span><span class="count-pill" data-tag-count>${matched.length}</span></summary>
        <div class="tag-group-body"><div class="library-grid">${matched.map(work => workCard(work, { tierLabels: user.tierLabels })).join('')}</div></div>
      </details>`;
    }).join('')}</div>
  </section>` : '';

  return `<section class="library-page" aria-label="库">
    <div class="library-head">
      <div class="library-title-group">
        <h1>库</h1>
        <span class="section-count" data-library-total-count>${works.length} 部作品</span>
      </div>
      <div class="category-filter-bar" role="group" aria-label="按类型筛选" data-library-filter-bar>
        ${CATEGORY_FILTERS.map((cat, idx) => `<button type="button" class="filter-pill${idx === 0 ? ' is-active' : ''}" data-category-filter="${cat.key}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${cat.label}</button>`).join('')}
      </div>
    </div>

    <div data-active-lists>
      ${activeSections || '<p class="quiet-empty">库中还没有公开作品。</p>'}
      <p class="quiet-empty library-filter-empty" data-library-filter-empty hidden>该类型下暂无公开作品。</p>
    </div>
    ${topicsHtml}
    ${tagsHtml}
    <details data-inbox-group><summary>${SYSTEM_LISTS.archive}</summary><div class="archive-body">${archived.length > 0 ? `<div class="library-grid">${archived.map(work => workCard(work, { tierLabels: user.tierLabels })).join('')}</div>` : '<p class="quiet-empty">暂无归档作品。</p>'}</div></details>
  </section>`;
}
