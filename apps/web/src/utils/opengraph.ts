import { escapeHtml } from '@touched/widgets';
import type { DemoArticle, DemoFootprint, DemoTopic, DemoUserState, DemoUserStudy, DemoWork } from '../data.js';
import type { TopicPageItemData } from '../data/topic-page-types.js';
import {
  cleanPersonName,
  cleanWorkTitle,
  getCategoryBadgeLabel,
  getRatingSemanticLabel,
  getSystemList,
  localizedCreator,
  localizedPersonName,
  localizedWorkTitle,
  proxyImageUrl,
  resolveUserAvatarUrl,
  t,
} from '../i18n.js';
import { deriveNoteExcerpt, isTitlelessArticle, stripArticlePlainText } from './article-text.js';
import { isArticleNsfw, isWorkNsfw } from './nsfw.js';
import { resolvePersonalCoverUrl, resolvePersonalTitle } from './personal-overlay.js';
import { resolveConfiguredPublicOrigin } from './self-host.js';

export interface PageOpenGraphMeta {
  title: string;
  description: string;
  url: string;
  image: string;
  type: 'website' | 'article' | 'profile';
  twitterCard?: 'summary_large_image' | 'summary';
  siteName?: string;
}

function truncateText(raw: string, maxChars: number): string {
  const normalized = raw.replace(/\s+/g, ' ').trim();
  if (!normalized) return '';
  const chars = Array.from(normalized);
  return chars.length > maxChars ? `${chars.slice(0, maxChars).join('').trimEnd()}…` : normalized;
}

export function normalizeOrigin(raw: string): string {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin.replace(/\/+$/, '');
    }
  } catch (error) {
    console.warn('[touched.page] Invalid origin fallback:', error);
  }
  return 'https://touched.page';
}

export function resolvePublicOrigin(c: {
  req: { url: string; header: (name: string) => string | undefined };
}): string {
  const configured = resolveConfiguredPublicOrigin();
  if (configured) return configured;
  const url = new URL(c.req.url);
  const fHost = (c.req.header('x-forwarded-host') || c.req.header('host') || '').split(',')[0].trim();
  const fProto = (c.req.header('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  const host = fHost || url.host;
  const hostOnly = host.startsWith('[') ? host.slice(1, host.indexOf(']')) : host.split(':')[0];
  const proto =
    fProto === 'https' || fProto === 'http'
      ? `${fProto}:`
      : /^(?:[a-z0-9-]+\.)?touched\.page$/i.test(hostOnly)
        ? 'https:'
        : url.protocol;
  try {
    return new URL(`${proto}//${host}`).origin.replace(/\/+$/, '');
  } catch (error) {
    console.warn('[touched.page] Invalid forwarded host fallback:', error);
    return url.origin.replace(/\/+$/, '');
  }
}

export function resolveAbsoluteOgImageUrl(origin: string, rawUrl?: string | null): string {
  const cleanOrigin = normalizeOrigin(origin);
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || /^data:/i.test(trimmed)) {
    return `${cleanOrigin}/og-default.png`;
  }
  const proxied = proxyImageUrl(trimmed);
  if (proxied.startsWith('/')) {
    return `${cleanOrigin}${proxied}`;
  }
  if (/^https?:\/\//i.test(proxied)) {
    return proxied;
  }
  return `${cleanOrigin}/og-default.png`;
}

export function buildWorkOpenGraph(input: {
  origin: string;
  work: DemoWork;
  impressions: DemoFootprint[];
}): PageOpenGraphMeta {
  const origin = normalizeOrigin(input.origin);
  const { work, impressions } = input;
  const primaryTitle = localizedWorkTitle(work) || work.primaryTitle;
  const topReview = impressions.find(fp => fp.visibility !== 'private' && fp.content.trim())?.content || '';
  const summaryParts = [
    getCategoryBadgeLabel(work.category, work.subtype),
    work.creatorText ? localizedCreator(work) : '',
    work.releaseYear ? String(work.releaseYear) : '',
    work.topicTags.slice(0, 3).map(tag => `#${tag}`).join(' '),
  ].filter(Boolean);
  const description = truncateText(topReview || summaryParts.join(' · ') || t('og.siteDescription'), 180);
  const workNsfw = isWorkNsfw(work);
  const image = resolveAbsoluteOgImageUrl(origin, workNsfw ? null : work.coverUrl);
  return {
    type: 'website',
    title: `《${primaryTitle}》 · touched.page`,
    description,
    url: `${origin}/works/${encodeURIComponent(work.id)}`,
    image,
    twitterCard: workNsfw ? 'summary' : 'summary_large_image',
    siteName: 'touched.page',
  };
}

export function buildArticleOpenGraph(input: {
  origin: string;
  article: DemoArticle;
  primaryWork: DemoWork | null;
  author?: { handle: string; displayName: string; avatarUrl?: string } | null;
}): PageOpenGraphMeta {
  const origin = normalizeOrigin(input.origin);
  const { article, primaryWork, author } = input;
  const titleless = isTitlelessArticle(article);
  const headline = titleless
    ? deriveNoteExcerpt(article, 48) || t('notes.tab')
    : article.title.trim();
  const excerptSource =
    article.displayMode === 'title_only'
      ? `${headline} · ${t('og.siteDescription')}`
      : article.displayMode === 'summary'
        ? stripArticlePlainText(article.summary || '') || t('og.siteDescription')
        : stripArticlePlainText(article.summary || '') ||
          deriveNoteExcerpt(article, 160) ||
          t('og.siteDescription');
  const description = truncateText(excerptSource, 180);
  const avatarUrl = resolveUserAvatarUrl(article.userHandle, author?.avatarUrl);
  const artNsfw = isArticleNsfw(article);
  const safeWorkCover = primaryWork && !isWorkNsfw(primaryWork) ? primaryWork.coverUrl : '';
  const rawImage = artNsfw ? '' : (safeWorkCover || avatarUrl || '');
  const image = resolveAbsoluteOgImageUrl(origin, rawImage);
  return {
    type: 'article',
    title: `${headline} · touched.page`,
    description,
    url: `${origin}/articles/${encodeURIComponent(article.id)}`,
    image,
    twitterCard: !artNsfw && safeWorkCover ? 'summary_large_image' : 'summary',
    siteName: 'touched.page',
  };
}

export function buildProfileOpenGraph(input: {
  origin: string;
  study: DemoUserStudy;
  works: Record<string, DemoWork>;
}): PageOpenGraphMeta {
  const origin = normalizeOrigin(input.origin);
  const { study, works } = input;
  const displayName = cleanPersonName(localizedPersonName(study.displayName, study.handle));
  const publicTier5 = study.states.filter(
    st => st.visibility !== 'private' && getSystemList(st) === '5',
  );
  const tier5Titles = publicTier5
    .slice(0, 4)
    .map(st => {
      const w = works[st.workId];
      const title = cleanWorkTitle(st.sortTitle || localizedWorkTitle(w) || st.workTitle);
      return title ? `《${title}》` : '';
    })
    .filter(Boolean);
  const tier5Label = study.tierLabels?.['5'] || getRatingSemanticLabel(5) || '';
  const bio = (study.bio || study.aboutMe || '').trim();
  const descParts: string[] = [];
  if (bio) descParts.push(bio);
  if (tier5Titles.length > 0) {
    descParts.push(`${tier5Label}：${tier5Titles.join('、')}`);
  }
  const description = truncateText(descParts.join(' · ') || t('og.siteDescription'), 180);
  const firstTier5Cover = publicTier5
    .filter(st => !isWorkNsfw(works[st.workId]) && st.customNsfw !== true)
    .map(st =>
      resolvePersonalCoverUrl({
        customCoverUrl: st.customCoverUrl,
        globalCoverUrl: works[st.workId]?.coverUrl,
        isOwner: false,
      }),
    )
    .find(url => Boolean(url && !/^data:/i.test(url)));
  const avatarUrl = resolveUserAvatarUrl(study.handle, study.avatarUrl);
  const image = resolveAbsoluteOgImageUrl(origin, firstTier5Cover || avatarUrl);
  return {
    type: 'profile',
    title: `${displayName} (@${study.handle}) · touched.page`,
    description,
    url: `${origin}/@${encodeURIComponent(study.handle)}`,
    image,
    twitterCard: firstTier5Cover ? 'summary_large_image' : 'summary',
    siteName: 'touched.page',
  };
}

export function buildTopicOpenGraph(input: {
  origin: string;
  topic: Pick<DemoTopic, 'id' | 'title' | 'description'>;
  owner: { handle: string; displayName: string };
  items: ReadonlyArray<TopicPageItemData>;
}): PageOpenGraphMeta {
  const origin = normalizeOrigin(input.origin);
  const { topic, owner, items } = input;
  const ownerName = cleanPersonName(localizedPersonName(owner.displayName, owner.handle));
  const publicItems = items.filter(it => it.ownerState?.visibility !== 'private');
  const safeCover = publicItems
    .filter(it => !isWorkNsfw(it.work) && it.ownerState?.customNsfw !== true)
    .map(it =>
      resolvePersonalCoverUrl({
        customCoverUrl: it.ownerState?.customCoverUrl,
        globalCoverUrl: it.work.coverUrl,
        isOwner: false,
      }),
    )
    .find(url => Boolean(url && !/^data:/i.test(url)));
  const titleTrimmed = topic.title.trim();
  const descTrimmed = (topic.description || '').trim();
  const sampleTitles = publicItems
    .slice(0, 3)
    .map(it => {
      const clean = resolvePersonalTitle(
        it.ownerState,
        cleanWorkTitle(localizedWorkTitle(it.work) || it.work.primaryTitle),
      );
      return clean ? `《${clean}》` : '';
    })
    .filter(Boolean);
  const countLabel = publicItems.length === 1
    ? t('topicPage.worksCountOne')
    : t('topicPage.worksCount', { count: publicItems.length });
  const descParts: string[] = [];
  if (descTrimmed && descTrimmed !== titleTrimmed) descParts.push(descTrimmed);
  descParts.push(countLabel);
  if (sampleTitles.length > 0) descParts.push(sampleTitles.join('、'));
  const description = truncateText(descParts.join(' · ') || t('og.siteDescription'), 180);
  return {
    type: 'website',
    title: `${titleTrimmed} · ${ownerName} · touched.page`,
    description,
    url: `${origin}/t/${encodeURIComponent(topic.id)}`,
    image: resolveAbsoluteOgImageUrl(origin, safeCover || null),
    twitterCard: 'summary_large_image',
    siteName: 'touched.page',
  };
}

export function buildDiscoverOpenGraph(input: {
  origin: string;
  wallPosters: DemoUserState[];
  works: Record<string, DemoWork>;
}): PageOpenGraphMeta {
  const origin = normalizeOrigin(input.origin);
  const topCover = input.wallPosters
    .filter(st => st.visibility !== 'private' && getSystemList(st) !== 'archive' && !isWorkNsfw(input.works[st.workId]))
    .map(st => input.works[st.workId]?.coverUrl || '')
    .find(url => Boolean(url && !/^data:/i.test(url)));
  return {
    type: 'website',
    title: `touched.page · ${t('meetThroughWorksAndWords')}`,
    description: t('og.siteDescription'),
    url: `${origin}/`,
    image: resolveAbsoluteOgImageUrl(origin, topCover),
    twitterCard: 'summary_large_image',
    siteName: 'touched.page',
  };
}

export function renderOpenGraphHeadTags(meta?: PageOpenGraphMeta): string {
  if (!meta) return '';
  const siteName = meta.siteName || 'touched.page';
  const twitterCard = meta.twitterCard || 'summary_large_image';
  return [
    `<link rel="canonical" href="${escapeHtml(meta.url)}" />`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:site_name" content="${escapeHtml(siteName)}" />`,
    `<meta property="og:type" content="${escapeHtml(meta.type)}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:image" content="${escapeHtml(meta.image)}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.url)}" />`,
    `<meta name="twitter:card" content="${escapeHtml(twitterCard)}" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(meta.image)}" />`,
  ].join('\n  ');
}
