import type { SpaceArticle, SpacePayload, SpaceWorkState } from '../types.js';
import {
  approvedComments,
  cleanTitle,
  escapeHtml,
  estimateReadingMinutes,
  formatEditorialDate,
  ICONS,
  normalizeDisplayMode,
  prose,
  publicArticles,
  renderCommentHtml,
  safeUrl,
  stripMarkdownSummary,
  visibleWorks,
  workCard,
} from '../render.js';
import { isTitlelessArticle } from '../../utils/article-text.js';

export interface SingleTenantBlogOptions {
  q?: string;
  time?: string;
  page?: number;
  perPage?: number;
  siteOrigin?: string;
}

function renderComments(article: SpaceArticle, siteOrigin = 'https://touched.page'): string {
  const comments = approvedComments(article.comments);
  if (article.allowComments === false) {
    return `<section class="post-comments" aria-label="回应" data-inline-comments="disabled">
      <p class="comment-quiet-note">已关闭回应</p>
    </section>`;
  }
  return `<section class="post-comments" aria-label="回应" data-inline-comments="enabled">
    <div class="comments-head">
      <h3>回应 <span>(${comments.length})</span></h3>
    </div>
    ${comments.length > 0 ? `<div class="comments-list">${comments.map(c => {
      const authorLabel = cleanTitle(c.authorName || '访客');
      const initial = Array.from(authorLabel)[0] ?? '访';
      const dateText = formatEditorialDate(c.createdAt);
      const authorEl = c.authorHandle
        ? `<a href="${escapeHtml(siteOrigin)}/@${encodeURIComponent(c.authorHandle)}">${escapeHtml(c.authorName)}</a>`
        : escapeHtml(c.authorName);
      return `<div class="comment-item">
        <div class="comment-meta">
          <span class="comment-author-wrap">
            <span class="comment-avatar" aria-hidden="true">${escapeHtml(initial)}</span>
            <strong>${authorEl}</strong>
          </span>
          <time datetime="${escapeHtml(dateText)}">${escapeHtml(dateText)}</time>
        </div>
        <div class="comment-prose">${renderCommentHtml(c.content)}</div>
      </div>`;
    }).join('')}</div>` : '<p class="comment-quiet-note">还没有回应，欢迎写下你的想法。</p>'}
    <form class="comment-reply-form" method="POST" action="${escapeHtml(siteOrigin)}/api/comments">
      <input type="hidden" name="targetType" value="article">
      <input type="hidden" name="targetId" value="${escapeHtml(article.id)}">
      <textarea name="content" rows="3" placeholder="写下一句回应…" aria-label="写下一句回应" required></textarea>
      <div class="comment-form-foot">
        <button type="submit" class="btn-primary">发送回应</button>
      </div>
    </form>
  </section>`;
}

function buildPostProseAndToc(
  body: string,
  title: string,
  works: SpaceWorkState[],
  tierLabels?: Record<string, string> | null,
): { html: string; tocHtml: string } {
  const rawHtml = prose(body, works, tierLabels);
  const tocItems: Array<{ id: string; text: string; level: number }> = [];
  let idx = 0;
  const html = rawHtml.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (match, levelStr: string, inner: string) => {
    const plain = inner.replace(/<[^>]*>/g, '').trim();
    if (!plain) return match;
    idx += 1;
    const id = `section-${idx}`;
    tocItems.push({ id, text: plain, level: Number(levelStr) });
    return `<span id="${id}" class="post-toc-anchor" data-toc-anchor="${id}" aria-hidden="true"></span>${match}`;
  });
  if (tocItems.length === 0) {
    tocItems.push({ id: 'post-top', text: title, level: 2 });
  }
  const tocHtml = `<aside class="post-toc" data-post-toc aria-label="目录">
    <div class="post-toc-head">
      <span class="post-toc-title">${ICONS.toc}<span>目录</span></span>
    </div>
    <button type="button" class="post-toc-toggle" data-toc-toggle aria-expanded="false">
      <span class="post-toc-title">${ICONS.toc}<span>目录 (${tocItems.length})</span></span>
      ${ICONS.chevron}
    </button>
    <ol class="post-toc-list">
      ${tocItems.map((item, i) => `<li class="post-toc-item is-level-${item.level}"><a href="#${escapeHtml(item.id)}" class="post-toc-link${i === 0 ? ' is-active' : ''}" data-toc-link="${escapeHtml(item.id)}">${escapeHtml(item.text)}</a></li>`).join('')}
    </ol>
  </aside>`;
  return { html, tocHtml };
}

export function renderArticle(
  article: SpaceArticle,
  space: SpacePayload,
  full = false,
  siteOrigin = 'https://touched.page',
): string {
  const works = visibleWorks(space);
  const isTitleless = isTitlelessArticle(article);
  const mode = full || isTitleless ? 'full_text' : normalizeDisplayMode(article.displayMode);
  const body = article.body ?? article.contentMarkdown ?? article.summary ?? '';
  const linkedAll = works.filter(work => article.workIds?.includes(work.id));
  const embeddedMatches = Array.from(body.matchAll(/<touched-work-card\b([^>]*)>/gi)).map(m => m[1] ?? '');
  const isEmbeddedIn = (renderedSource: string, work: SpaceWorkState) => {
    if (!renderedSource.includes('<touched-work-card')) return false;
    const clean = cleanTitle(work.workTitle);
    return embeddedMatches.some(attrs =>
      attrs.includes(work.id) || attrs.includes(work.workTitle) || (clean && attrs.includes(clean)),
    );
  };
  const dateText = formatEditorialDate(article.publishedAt);
  const ym = dateText.slice(0, 7);
  const mins = estimateReadingMinutes(article);
  const authorName = cleanTitle(space.user.displayName || space.user.handle);
  const originalHref = safeUrl(article.originalUrl);
  const permalink = `/posts/${encodeURIComponent(article.id)}`;

  if (full) {
    const { html: fullProseHtml, tocHtml } = buildPostProseAndToc(body, article.title, works, space.user.tierLabels);
    const trailingLinked = linkedAll.filter(w => !isEmbeddedIn(body, w));
    return `<div class="post-reader-shell">
      <div class="post-back-bar">
        <a class="tp-icon-btn post-back-btn" href="/?tab=blog" title="返回随笔" aria-label="返回随笔">${ICONS.arrowLeft}<span class="sr-only">返回随笔</span></a>
        ${originalHref ? `<a class="tp-icon-btn" href="${originalHref}" target="_blank" rel="noopener noreferrer" title="查看原文" aria-label="查看原文">${ICONS.external}<span class="sr-only">原文</span></a>` : ''}
      </div>
      <div class="post-reader-layout">
        <article id="post-top" class="post-article" data-article-id="${escapeHtml(article.id)}">
          <header class="post-header">
            ${isTitleless ? '' : `<h1 class="post-title">${escapeHtml(article.title)}</h1>`}
            <div class="post-byline">
              <span class="post-author">${escapeHtml(authorName)}</span>
              ${dateText ? `<span class="meta-sep" aria-hidden="true">·</span><time datetime="${escapeHtml(dateText)}">${escapeHtml(dateText)}</time>` : ''}
              <span class="meta-sep" aria-hidden="true">·</span>
              <span>${mins} 分钟阅读</span>
            </div>
          </header>
          <div class="post-prose">${fullProseHtml}</div>
          ${trailingLinked.length > 0 ? `<div class="post-linked-works">${trailingLinked.map(w => workCard(w, { variant: 'horizontal', tierLabels: space.user.tierLabels })).join('')}</div>` : ''}
          ${renderComments(article, siteOrigin)}
        </article>
        ${isTitleless ? '' : tocHtml}
      </div>
    </div>`;
  }

  const streamSource = mode === 'full_text' ? body : (article.summary?.trim() || stripMarkdownSummary(body, 240));
  const trailingLinked = linkedAll.filter(w => !isEmbeddedIn(streamSource, w));
  const streamContent = mode === 'title_only'
    ? ''
    : `<div class="stream-prose">${prose(streamSource, works, space.user.tierLabels)}</div>${trailingLinked.length > 0 ? `<div class="stream-linked-works">${trailingLinked.map(w => workCard(w, { variant: 'horizontal', tierLabels: space.user.tierLabels })).join('')}</div>` : ''}`;

  return `<article class="blog-stream-item" data-article-id="${escapeHtml(article.id)}" data-blog-item data-blog-date="${escapeHtml(dateText)}" data-blog-ym="${escapeHtml(ym)}">
    <div class="stream-item-meta">
      ${isTitleless ? `<a href="${permalink}">${escapeHtml(dateText || '查看随笔')}</a>` : dateText ? `<time datetime="${escapeHtml(dateText)}">${escapeHtml(dateText)}</time>` : ''}
      <span class="meta-sep" aria-hidden="true">·</span>
      <span>${mins} 分钟阅读</span>
      ${linkedAll.length > 0 ? linkedAll.slice(0, 2).map(w => `<span class="stream-work-chip">《${escapeHtml(cleanTitle(w.workTitle))}》</span>`).join('') : ''}
    </div>
    ${isTitleless ? '' : `<h2 class="stream-item-title"><a href="${permalink}">${escapeHtml(article.title)}</a></h2>`}
    ${streamContent}
  </article>`;
}

export function BlogStream(space: SpacePayload, options: SingleTenantBlogOptions = {}): string {
  const all = publicArticles(space);
  const worksById = new Map(visibleWorks(space).map(w => [w.id, w]));
  const qRaw = (options.q || '').trim();
  const q = qRaw.toLowerCase();
  const activeTime = (options.time || 'all').trim() || 'all';
  const perPage = Math.min(50, Math.max(1, Number(options.perPage) || 10));

  const yearMap = new Map<string, Map<string, number>>();
  for (const art of all) {
    const dateText = formatEditorialDate(art.publishedAt);
    const ym = dateText.slice(0, 7);
    const yr = dateText.slice(0, 4);
    if (!yr || !ym) continue;
    if (!yearMap.has(yr)) yearMap.set(yr, new Map());
    const mMap = yearMap.get(yr)!;
    mMap.set(ym, (mMap.get(ym) || 0) + 1);
  }

  const matched = all.filter(art => {
    const dateText = formatEditorialDate(art.publishedAt);
    const ym = dateText.slice(0, 7);
    const yr = dateText.slice(0, 4);
    const okTime = activeTime === 'all' || activeTime === ym || activeTime === yr;
    const linkedTitles = (art.workIds ?? []).map(id => worksById.get(id)?.workTitle ?? '').join(' ');
    const text = `${art.title} ${art.summary || ''} ${art.body || ''} ${art.contentMarkdown || ''} ${linkedTitles}`.toLowerCase();
    const okQuery = !q || text.includes(q);
    return okTime && okQuery;
  });

  const totalPages = Math.max(1, Math.ceil(matched.length / perPage));
  const currentPage = Math.min(totalPages, Math.max(1, Number(options.page) || 1));
  const start = (currentPage - 1) * perPage;
  const pageItems = matched.slice(start, start + perPage);

  const buildHref = (params: { q?: string; time?: string; page?: number }) => {
    const usp = new URLSearchParams({ tab: 'blog' });
    const nextQ = params.q !== undefined ? params.q : qRaw;
    const nextTime = params.time !== undefined ? params.time : activeTime;
    const nextPage = params.page !== undefined ? params.page : currentPage;
    if (nextQ) usp.set('q', nextQ);
    if (nextTime && nextTime !== 'all') usp.set('time', nextTime);
    if (nextPage > 1) usp.set('page', String(nextPage));
    if (perPage !== 10) usp.set('perPage', String(perPage));
    return `/?${usp.toString()}`;
  };

  return `<section class="blog-page" aria-label="随笔">
    <div class="blog-head-row">
      <div class="blog-title-group">
        <h1>随笔</h1>
        <span class="section-count">${all.length} 篇</span>
      </div>
      <a class="tp-icon-btn rss-icon-btn" href="/rss.xml" title="RSS 订阅" aria-label="RSS 订阅">${ICONS.rss}<span class="sr-only">RSS</span></a>
    </div>
    <div class="blog-layout">
      <aside class="blog-time-rail" data-blog-time-rail aria-label="时间索引">
        <a href="${escapeHtml(buildHref({ time: 'all', page: 1 }))}" class="time-link${activeTime === 'all' ? ' is-active' : ''}" data-blog-time-filter="all"><span>全部时间</span><span class="count-pill">${all.length}</span></a>
        ${Array.from(yearMap.entries()).map(([yr, mMap]) => {
          const yrTotal = Array.from(mMap.values()).reduce((a, b) => a + b, 0);
          return `<div class="time-year-group" data-blog-year-group="${escapeHtml(yr)}">
            <a href="${escapeHtml(buildHref({ time: yr, page: 1 }))}" class="time-link time-year-link${activeTime === yr ? ' is-active' : ''}" data-blog-time-filter="${escapeHtml(yr)}"><strong>${escapeHtml(yr)}</strong><span class="count-pill">${yrTotal}</span></a>
            <div class="time-months-list">
              ${Array.from(mMap.entries()).map(([ym, count]) => `<a href="${escapeHtml(buildHref({ time: ym, page: 1 }))}" class="time-link time-month-link${activeTime === ym ? ' is-active' : ''}" data-blog-time-filter="${escapeHtml(ym)}"><span>${escapeHtml(`${Number(ym.slice(5))} 月`)}</span><span class="count-pill">${count}</span></a>`).join('')}
            </div>
          </div>`;
        }).join('')}
      </aside>
      <div class="blog-main-col">
        <form class="blog-search-bar" method="GET" action="/" role="search">
          <input type="hidden" name="tab" value="blog">
          ${activeTime !== 'all' ? `<input type="hidden" name="time" value="${escapeHtml(activeTime)}">` : ''}
          <label class="blog-search-icon" for="blog-search-input" aria-hidden="true">${ICONS.search}</label>
          <input id="blog-search-input" type="search" name="q" data-blog-search value="${escapeHtml(qRaw)}" placeholder="搜索随笔、正文或作品…" aria-label="搜索随笔">
          ${qRaw ? `<a class="blog-search-clear" href="${escapeHtml(buildHref({ q: '', page: 1 }))}" title="清空搜索" aria-label="清空搜索">${ICONS.close}</a>` : ''}
          <button type="submit" class="blog-search-submit">搜索</button>
        </form>
        <div class="blog-stream-list">
          ${pageItems.length > 0
            ? pageItems.map(article => renderArticle(article, space)).join('')
            : all.length === 0
              ? '<div class="blog-empty-state"><p class="quiet-empty">暂时还没有公开随笔。</p></div>'
              : '<div class="blog-empty-state"><p class="quiet-empty">没有找到匹配的随笔。</p><a class="reset-filter-link" href="/?tab=blog">查看全部随笔</a></div>'}
        </div>
        ${matched.length > 0 ? `<nav class="blog-pagination" data-blog-pagination aria-label="随笔分页索引">
          <span class="blog-page-status" data-blog-page-status>第 ${currentPage} / ${totalPages} 页 · 共 ${matched.length} 篇</span>
          <div class="blog-page-links">
            ${Array.from({ length: totalPages }, (_, i) => i + 1).map(p => `<a href="${escapeHtml(buildHref({ page: p }))}" data-blog-page="${p}"${p === currentPage ? ' aria-current="page"' : ''}>${p}</a>`).join('')}
          </div>
        </nav>` : ''}
      </div>
    </div>
  </section>`;
}
