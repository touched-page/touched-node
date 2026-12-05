import type { SpacePayload } from '../types.js';
import {
  cleanTitle,
  escapeHtml,
  estimateReadingMinutes,
  formatEditorialDate,
  ICONS,
  normalizeDisplayMode,
  poster,
  prose,
  publicArticles,
  publicFootprints,
  publicTopics,
  resolveTierLabel,
  resolveWorkCover,
  safePublicWorkUrl,
  safeUrl,
  sanitizeEditorialStatus,
  stripMarkdownSummary,
  visibleWorks,
} from '../render.js';
import { isTitlelessArticle } from '../../utils/article-text.js';
import { renderPublicBindingIconSvg, isPubliclyDisplayableProvider } from '../../utils/public-bindings.js';

function formatBlogHost(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.host + (parsed.pathname && parsed.pathname !== '/' ? parsed.pathname.replace(/\/$/, '') : '');
  } catch (error) {
    console.warn('[touched.page/single-tenant] Invalid blogUrl display:', error instanceof Error ? error.name : 'invalid_url');
    return url;
  }
}

export function ProfileSection(space: SpacePayload, _options?: { siteOrigin?: string }): string {
  const { user } = space;
  const works = visibleWorks(space);
  const worksById = new Map(works.map(w => [w.id, w]));
  const articles = publicArticles(space);
  const allFootprints = publicFootprints(space);
  const footprints = allFootprints.slice(0, 8);
  const recentArticles = articles.slice(0, 5);
  const topics = publicTopics(space).filter(t => (t.items ?? []).some(i => worksById.has(i.workId)));
  const tier5Works = works.filter(work => work.systemList === '5');
  const cleanHandle = (user.handle || '').replace(/^@+/, '').trim();
  const displayName = cleanTitle((user.displayName || '').trim() || cleanHandle).replace(/^@+/, '').trim() || cleanHandle;
  const avatarInitial = Array.from(displayName)[0] ?? 'T';
  const avatarSrc = safeUrl(user.avatarUrl);
  const blogHref = user.blogUrlPublic === false ? '' : safeUrl(user.blogUrl);
  const publicBindingLinks = (user.publicBindings ?? [])
    .filter(b => isPubliclyDisplayableProvider(b.provider) && Boolean(b.username?.trim()) && Boolean(safeUrl(b.profileUrl)))
    .map(b => {
      const label = b.provider === 'github' ? 'GitHub' : 'Linux.DO';
      const clean = b.username.trim().replace(/^@+/, '');
      return `<a class="profile-blog-link" data-public-binding="${escapeHtml(b.provider)}" href="${safeUrl(b.profileUrl)}" target="_blank" rel="noopener noreferrer">${renderPublicBindingIconSvg(b.provider)}<span>${escapeHtml(label)} @${escapeHtml(clean)}</span></a>`;
    })
    .join('');
  const aboutText = (user.about ?? user.aboutMe ?? user.bio ?? '').trim();
  const activeCount = typeof user.checkinDaysCount === 'number'
    ? user.checkinDaysCount
    : (user.checkinDays?.length ?? 0);
  const activeLabel = (user.checkIn ?? '').trim() || (activeCount > 0 ? `已活跃 ${activeCount} 天` : '');
  const showBio = Boolean(user.bio?.trim()) && user.bio?.trim() !== aboutText;

  return `<section class="profile-page" aria-labelledby="profile-title">
    <div class="profile-header">
      <div class="identity-col">
        <div class="identity-row">
          <div class="avatar-ring">${avatarSrc ? `<img class="avatar" src="${avatarSrc}" alt="${escapeHtml(displayName)}" referrerpolicy="no-referrer">` : `<span class="avatar avatar-fallback" aria-hidden="true">${escapeHtml(avatarInitial)}</span>`}</div>
          <div class="identity-copy">
            <div class="identity-name-line">
              <h1 id="profile-title">${escapeHtml(displayName)}</h1>
              ${cleanHandle && displayName.trim().toLowerCase() !== cleanHandle.toLowerCase() ? `<span class="handle">@${escapeHtml(cleanHandle)}</span>` : ''}
            </div>
            ${blogHref ? `<a class="profile-blog-link" href="${blogHref}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(formatBlogHost(user.blogUrl ?? ''))}</span>${ICONS.external}</a>` : ''}
            ${publicBindingLinks}
          </div>
        </div>
        ${showBio ? `<p class="profile-bio">${escapeHtml(user.bio!.trim())}</p>` : ''}
        ${activeLabel ? `<div class="identity-meta"><span class="activity-pill">${ICONS.activity}<span>${escapeHtml(activeLabel)}</span></span></div>` : ''}
      </div>
      <div class="about-col" aria-label="关于">
        <div class="about-meta-row">
          <div class="about-stats">
            <span><strong>${works.length}</strong> 作品</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span><strong>${articles.length}</strong> 随笔</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span><strong>${allFootprints.length}</strong> 评价</span>
          </div>
          <a class="tp-icon-btn rss-icon-btn" href="/rss.xml" title="RSS 订阅" aria-label="RSS 订阅">${ICONS.rss}<span class="sr-only">RSS</span></a>
        </div>
        <div class="about-prose" data-about>${aboutText ? prose(aboutText, works, user.tierLabels) : '<p class="quiet-empty">尚未留下自我介绍。</p>'}</div>
        ${topics.length > 0 ? `<div class="about-topics">${topics.slice(0, 5).map(topic => `<a class="topic-chip" href="/?tab=library#topic-${encodeURIComponent(topic.id)}">${escapeHtml(topic.title)}</a>`).join('')}</div>` : ''}
      </div>
    </div>

    ${tier5Works.length > 0 ? `<section class="signature-section" aria-labelledby="signature-heading">
      <div class="section-head">
        <div class="section-head-left">
          <h2 id="signature-heading">${escapeHtml(resolveTierLabel('5', user.tierLabels))}</h2>
          <span class="section-count">${tier5Works.length}</span>
        </div>
        <a class="section-more-link" href="/?tab=library">全部作品 →</a>
      </div>
      <div class="posters">${tier5Works.map(poster).join('')}</div>
    </section>` : ''}

    <div class="recent-split">
      <section class="footprints-col" aria-labelledby="recent-footprints-heading">
        <div class="sub-head">
          <h2 id="recent-footprints-heading">最近的评价</h2>
          ${allFootprints.length > 0 ? `<span class="section-count">${allFootprints.length}</span>` : ''}
        </div>
        ${footprints.length > 0 ? `<div class="timeline-rail">${footprints.map(item => {
          const work = item.workId ? worksById.get(item.workId) : undefined;
          const dateLabel = formatEditorialDate(item.createdAt);
          const ratingTier = typeof item.ratingAtLog === 'number' && item.ratingAtLog >= 1 && item.ratingAtLog <= 5
            ? String(item.ratingAtLog) as '1' | '2' | '3' | '4' | '5'
            : undefined;
          const tierLabel = ratingTier ? resolveTierLabel(ratingTier, user.tierLabels) : '';
          const rawStatus = sanitizeEditorialStatus(item.partProgressText) || sanitizeEditorialStatus(item.statusAtLog);
          const statusText = rawStatus && rawStatus !== tierLabel ? rawStatus : '';
          const noteText = (item.text ?? item.content ?? '').trim();
          const verifiedWorkHref = work ? safePublicWorkUrl(work.workUrl) : '';
          const workHref = work ? (verifiedWorkHref || `/?tab=library#work-${encodeURIComponent(work.id)}`) : '';
          const isExternalWork = Boolean(verifiedWorkHref);
          return `<div class="timeline-entry">
            <div class="timeline-meta">
              ${dateLabel ? `<time datetime="${escapeHtml(dateLabel)}">${escapeHtml(dateLabel)}</time>` : ''}
              ${ratingTier && tierLabel ? `<span class="tier-pill is-compact" data-tier="${ratingTier}">${escapeHtml(tierLabel)}</span>` : ''}
              ${statusText ? `<span class="timeline-status">${escapeHtml(statusText)}</span>` : ''}
            </div>
            ${work ? `<a class="timeline-work" href="${workHref}"${isExternalWork ? ' target="_blank" rel="noopener noreferrer"' : ''}>《${escapeHtml(cleanTitle(work.workTitle))}》</a>` : ''}
            ${noteText ? `<p class="timeline-note">${escapeHtml(noteText)}</p>` : ''}
          </div>`;
        }).join('')}</div>` : '<p class="quiet-empty">还没有公开评价。</p>'}
      </section>

      <section class="articles-col" aria-labelledby="recent-articles-heading">
        <div class="sub-head">
          <h2 id="recent-articles-heading">最近的随笔</h2>
          <a class="section-more-link" href="/?tab=blog">全部 →</a>
        </div>
        ${recentArticles.length > 0 ? `<div class="editorial-article-list">${recentArticles.map(article => {
          const isTitleless = isTitlelessArticle(article);
          const dateLabel = formatEditorialDate(article.publishedAt);
          const mins = estimateReadingMinutes(article);
          const mode = isTitleless ? 'full_text' : normalizeDisplayMode(article.displayMode);
          const linkedWork = (article.workIds ?? []).map(id => worksById.get(id)).find(Boolean);
          const excerptSource = isTitleless
            ? (article.body || article.contentMarkdown || article.summary || '')
            : (article.summary || article.body || article.contentMarkdown || '');
          const excerpt = mode === 'title_only' ? '' : stripMarkdownSummary(excerptSource, 140);
          const coverSrc = linkedWork ? resolveWorkCover(linkedWork) : '';
          const href = `/posts/${encodeURIComponent(article.id)}`;
          return `<article class="editorial-row${linkedWork ? ' has-cover' : ''}">
            <div class="editorial-row-body">
              ${isTitleless
                ? `${excerpt ? `<p class="editorial-row-excerpt"><a href="${href}">${escapeHtml(excerpt)}</a></p>` : `<p class="editorial-row-excerpt"><a href="${href}">查看随笔</a></p>`}
              <div class="editorial-row-meta">
                ${dateLabel ? `<a href="${href}"><time datetime="${escapeHtml(dateLabel)}">${escapeHtml(dateLabel)}</time></a>` : `<a href="${href}">查看随笔</a>`}
                <span class="meta-sep" aria-hidden="true">·</span>
                <span>${mins} 分钟阅读</span>
                ${linkedWork ? `<span class="meta-sep" aria-hidden="true">·</span><span class="editorial-work-tag">《${escapeHtml(cleanTitle(linkedWork.workTitle))}》</span>` : ''}
              </div>`
                : `<h3 class="editorial-row-title"><a href="${href}">${escapeHtml(article.title)}</a></h3>
              <div class="editorial-row-meta">
                ${dateLabel ? `<time datetime="${escapeHtml(dateLabel)}">${escapeHtml(dateLabel)}</time>` : ''}
                <span class="meta-sep" aria-hidden="true">·</span>
                <span>${mins} 分钟阅读</span>
                ${linkedWork ? `<span class="meta-sep" aria-hidden="true">·</span><span class="editorial-work-tag">《${escapeHtml(cleanTitle(linkedWork.workTitle))}》</span>` : ''}
              </div>
              ${excerpt ? `<p class="editorial-row-excerpt">${escapeHtml(excerpt)}</p>` : ''}`}
            </div>
            ${linkedWork ? `<a class="editorial-mini-cover" href="${href}" tabindex="-1" aria-hidden="true"><img src="${escapeHtml(coverSrc)}" alt="${escapeHtml(cleanTitle(linkedWork.workTitle))}" loading="lazy" referrerpolicy="no-referrer"></a>` : ''}
          </article>`;
        }).join('')}</div>` : '<p class="quiet-empty">暂时还没有公开随笔。</p>'}
      </section>
    </div>
  </section>`;
}
