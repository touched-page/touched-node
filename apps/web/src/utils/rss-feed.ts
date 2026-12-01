import { escapeHtml } from '@touched/widgets';
import type { RssFeedData, RssMarkItem } from '../data/repository.js';
import { cleanWorkTitle, getRatingSemanticLabel, t, withDisplayContext } from '../i18n.js';
import { resolveRssArticleTitle } from './article-text.js';
import { sanitizeEditorialStatus } from './format-editorial.js';

export type RssScope = 'all' | 'posts' | 'reviews';

export function parseRssScope(raw?: string | null): RssScope {
  const val = (raw ?? '').trim().toLowerCase();
  if (val === 'posts' || val === 'essays') return 'posts';
  if (val === 'reviews' || val === 'marks') return 'reviews';
  return 'all';
}

function cdata(text: string): string {
  return `<![CDATA[${text.replace(/\]\]>/g, ']]]]><![CDATA[>')}]]>`;
}

function parseRssTimestamp(raw: string): number {
  const trimmed = (raw || '').trim();
  if (!trimmed) return Number.NaN;
  const direct = Date.parse(trimmed);
  if (!Number.isNaN(direct)) return direct;
  const datePrefix = /^(\d{4}-\d{2}-\d{2})\b/.exec(trimmed);
  if (datePrefix) {
    const fallback = Date.parse(`${datePrefix[1]}T23:59:59.000Z`);
    if (!Number.isNaN(fallback)) return fallback;
  }
  return Number.NaN;
}

function parseSortTime(raw: string): number {
  const ts = parseRssTimestamp(raw);
  return Number.isNaN(ts) ? -Infinity : ts;
}

function isQualifyingRssMark(mark: RssMarkItem): boolean {
  const hasRating = typeof mark.rating === 'number' && mark.rating >= 1 && mark.rating <= 5;
  const hasNote = Boolean((mark.note || '').trim());
  return hasRating || hasNote;
}

export function renderRssFeedXml(
  data: RssFeedData,
  opts: { origin: string; scope: RssScope },
): string {
  return withDisplayContext({ tierLabels: data.tierLabels }, () => {
    const origin = opts.origin.replace(/\/$/, '');
    const authorUrl = `${origin}/@${encodeURIComponent(data.handle)}`;
    const includeArticles = opts.scope === 'all' || opts.scope === 'posts';
    const includeMarks = opts.scope === 'all' || opts.scope === 'reviews';

    const items: Array<{ sortTime: number; sortIso: string; xml: string }> = [];

    if (includeArticles) {
      for (const article of data.articles) {
        if (article.visibility === 'private') continue;
        const articleUrl = `${origin}/articles/${encodeURIComponent(article.id)}`;
        const timestamp = parseRssTimestamp(article.publishedAt);
        const itemTitle = resolveRssArticleTitle(article, t('notes.tab'));
        const xml = `<item><title>${escapeHtml(itemTitle)}</title><link>${escapeHtml(articleUrl)}</link><guid isPermaLink="true">${escapeHtml(articleUrl)}</guid>${Number.isNaN(timestamp) ? '' : `<pubDate>${new Date(timestamp).toUTCString()}</pubDate>`}<description>${cdata(article.contentMarkdown || article.summary)}</description></item>`;
        items.push({ sortTime: parseSortTime(article.publishedAt), sortIso: article.publishedAt || '', xml });
      }
    }

    if (includeMarks) {
      for (const mark of data.marks) {
        if (!isQualifyingRssMark(mark)) continue;
        const cleanTitle = cleanWorkTitle(mark.workTitle);
        const tierLabel = mark.rating
          ? (data.tierLabels?.[String(mark.rating) as '5'] || getRatingSemanticLabel(mark.rating))
          : undefined;
        const cleanStatus = sanitizeEditorialStatus(mark.statusText);
        const badgePrefix = tierLabel || cleanStatus || t('saved');
        const itemTitle = `[${badgePrefix}] 《${cleanTitle}》`;
        const workUrl = `${origin}/works/${encodeURIComponent(mark.workId)}`;
        const guid = mark.kind === 'log'
          ? `touched:mark:log:${mark.id}`
          : `touched:mark:state:${data.handle}:${mark.workId}`;
        const timestamp = parseRssTimestamp(mark.createdAt);
        const statusLine = cleanStatus && cleanStatus !== badgePrefix ? cleanStatus : '';
        const noteText = (mark.note || '').trim();
        const descParts = [statusLine, noteText].filter(Boolean);
        const description = descParts.length > 0 ? descParts.join('\n\n') : `${badgePrefix} · 《${cleanTitle}》`;
        const xml = `<item><title>${escapeHtml(itemTitle)}</title><link>${escapeHtml(workUrl)}</link><guid isPermaLink="false">${escapeHtml(guid)}</guid>${Number.isNaN(timestamp) ? '' : `<pubDate>${new Date(timestamp).toUTCString()}</pubDate>`}<description>${cdata(description)}</description></item>`;
        items.push({ sortTime: parseSortTime(mark.createdAt), sortIso: mark.createdAt || '', xml });
      }
    }

    items.sort((a, b) => {
      if (a.sortTime !== b.sortTime) return b.sortTime - a.sortTime;
      return b.sortIso.localeCompare(a.sortIso);
    });

    const channelTitle = `${t('authorStudy', { name: escapeHtml(data.displayName) })} — touched.page`;
    const channelDesc = escapeHtml(data.bio || t('authorBlog', { name: data.displayName }));
    return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${channelTitle}</title><link>${escapeHtml(authorUrl)}?tab=blog</link><description>${channelDesc}</description><language>${escapeHtml(data.preferredLanguage)}</language>${items.map(item => item.xml).join('')}</channel></rss>`;
  });
}
