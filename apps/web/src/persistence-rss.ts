import { randomUUID } from 'node:crypto';
import { parseWorkCards, extractFromHtmlAndUrl } from './site-rules/index.js';
import type { WorkCategory } from '@touched/widgets';
import type { DemoWork } from './data.js';
import type { WebPersistentState, createWebStore } from './persistence.js';
import { fetchWorkHtml } from './persistence-net.js';
import { POST_CONTENT_HTML_MAX, POST_SUMMARY_MAX, POST_TITLE_MAX, truncateCodePoints, URL_MAX } from './utils/limits.js';
const todayIso = () => new Date().toISOString().slice(0, 10);
export const normalizeDateIso = (raw?: string) => {
  const trimmed = (raw || '').trim();
  if (!trimmed) return todayIso();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) return trimmed.slice(0, 10);
  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? trimmed : new Date(parsed).toISOString().slice(0, 10);
};
export const calcReadingMinutes = (text?: string) => {
  const clean = (text || '')
    .replace(/<touched-work-card\b[\s\S]*?<\/touched-work-card\s*>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[#>*`~\-\s]+/g, '');
  return Math.max(1, Math.ceil(clean.length / 400));
};
export const networkErrorText = /getaddrinfo|ENOTFOUND|ECONN|ETIMEDOUT|fetch failed|EAI_AGAIN|TimeoutError|AbortError/i;
const friendlyRssMessage = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error || '');
  if (networkErrorText.test(message)) return '订阅源暂不可达';
  return ['订阅源暂不可用', '订阅源暂不可达', '请先填写有效的 RSS 订阅源地址', '同步失败'].includes(message) ? message : '订阅源暂不可达';
};
export function rssActions(api: Pick<ReturnType<typeof createWebStore>, 'studyFor' | 'profileFor' | 'save' | 'canPublish' | 'resolveOrCreateWork' | 'fetchPublic'>, profiles: () => WebPersistentState['profilesByHandle']) {
  const { studyFor, profileFor, save, canPublish, resolveOrCreateWork } = api;
  async function syncRssFeed(handle: string, feedUrl = profileFor(handle).rssUrl, syncMode?: 'all' | 'cards_only') {
    const study = studyFor(handle);
    if (syncMode === 'all' || syncMode === 'cards_only') profileFor(handle).rssSyncMode = syncMode;
    const effectiveMode = profileFor(handle).rssSyncMode ?? 'all';
    feedUrl = feedUrl.trim();
    if (feedUrl) {
      profileFor(handle).rssUrl = feedUrl;
      study.feedUrl = feedUrl;
      save();
    }
    const log: WebPersistentState['rssSyncLogs'][number] = { id: randomUUID(), syncedAt: new Date().toISOString(), feedUrl, articlesSynced: 0, cardsSynced: 0, status: 'ok', message: '同步完成' };
    try {
      if (!feedUrl || !/^https?:\/\//i.test(feedUrl) || !['http:', 'https:'].includes(new URL(feedUrl).protocol)) throw new Error('请先填写有效的 RSS 订阅源地址');
      const response = await api.fetchPublic(feedUrl);
      if (!response.ok) throw new Error('订阅源暂不可用');
      const xml = await response.text();
      for (const item of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
        const field = (name: string) => (new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i').exec(item[1])?.[1] ?? '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
        const originalUrl = field('link');
        if (study.articles.some(a => a.originalUrl === originalUrl)) continue;
        const description = field('description');
        const contentEncoded = field('content:encoded') || field('content');
        let cards = parseWorkCards(`${description}\n${contentEncoded}`);
        if (cards.length === 0 && !contentEncoded && effectiveMode === 'cards_only' && /^https?:\/\//i.test(originalUrl)) {
          try {
            const pageRes = await api.fetchPublic(originalUrl);
            if (pageRes.ok) cards = parseWorkCards(await pageRes.text());
          } catch (error) { console.warn('[touched.page] RSS article card probe skipped:', error); }
        }
        if (effectiveMode === 'cards_only' && cards.length === 0) continue;
        const bodySource = truncateCodePoints(contentEncoded || description, POST_CONTENT_HTML_MAX);
        let firstWork: DemoWork | undefined = undefined;
        for (const card of cards) {
          if (!card['work-url']) continue;
          const { html } = await fetchWorkHtml(card['work-url']);
          const extracted = await extractFromHtmlAndUrl({ url: card['work-url'], html });
          const { work } = resolveOrCreateWork(extracted, { title: card['work-title'], category: card.category as WorkCategory, coverUrl: card['cover-url'] });
          firstWork ??= work;
          log.cardsSynced++;
        }
        const safeOriginalUrl = originalUrl.length <= URL_MAX ? originalUrl : '';
        const safeTitle = truncateCodePoints(field('title') || 'Untitled', POST_TITLE_MAX) || 'Untitled';
        const rawSummary = description.replace(/<touched-work-card\b[\s\S]*?<\/touched-work-card\s*>/gi, '').replace(/<script\b[^>]*\bsrc=["'][^"']*\/widgets\.js["'][^>]*>\s*<\/script\s*>/gi, '').replace(/<[^>]*>/g, '').trim() || bodySource.replace(/<touched-work-card\b[\s\S]*?<\/touched-work-card\s*>/gi, '').replace(/<script\b[^>]*\bsrc=["'][^"']*\/widgets\.js["'][^>]*>\s*<\/script\s*>/gi, '').replace(/<[^>]*>/g, '').trim().slice(0, 160);
        const article = { id: randomUUID(), workId: firstWork?.id || '', workTitle: firstWork?.primaryTitle || '生活随笔', userHandle: handle, userName: study.displayName,
          blogSiteUrl: study.blogUrlPublic ? study.blogUrl : undefined, originalUrl: safeOriginalUrl, title: safeTitle, summary: truncateCodePoints(rawSummary, POST_SUMMARY_MAX), contentMarkdown: bodySource,
          displayMode: 'summary' as const, language: 'zh' as const, linkSource: 'work_card_embed' as const, visibility: canPublish(handle) ? 'public' as const : 'private' as const, allowComments: true, publishedAt: normalizeDateIso(field('pubDate')), readingMinutes: calcReadingMinutes(bodySource || description), comments: [] };
        study.articles.unshift(article); firstWork?.articles.unshift(article); log.articlesSynced++;
      }
    } catch (error) { log.status = 'error'; log.message = friendlyRssMessage(error); }
    profileFor(handle).rssSyncLogs.unshift(log); save(); return log;
  }
  async function syncAllRssFeeds() {
    const logs: WebPersistentState['rssSyncLogs'] = [];
    for (const [handle, profile] of Object.entries(profiles())) if (profile.rssUrl?.trim()) logs.push(await syncRssFeed(handle, profile.rssUrl.trim()));
    return logs;
  }
  return { syncRssFeed, syncAllRssFeeds };
}
