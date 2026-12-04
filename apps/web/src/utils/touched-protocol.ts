import type { CustomTierLabels } from '../i18n.js';
import type { PublicBinding } from '../data/types.js';
import { sanitizeEditorialStatus } from './format-editorial.js';
import { normalizeExternalNodeUrl } from './node-url.js';
import { isAdultNamespace } from './nsfw.js';
import { normalizeKnownHdCoverUrl } from './verified-image-hosts.js';
import { filterPublicSourceRefs } from './verified-sources.js';

export const TOUCHED_PROTOCOL_V1 = 'touched.page/v1' as const;
export const TOUCHED_FOLLOWING_V1 = 'touched.page/following/v1' as const;
export const TOUCHED_BACKUP_V1 = 'touched.page/backup/v1' as const;

export interface TouchedProtocolSource {
  namespace: string;
  externalId: string;
  canonicalUrl: string;
  label: string;
}

export interface TouchedProtocolReviewSource {
  id: string;
  rating: number | null;
  statusText: string;
  note: string;
  updatedAt: string;
  isNsfw?: boolean;
  work: {
    publicId: string;
    title: string;
    titlesI18n: Record<string, string[]>;
    category: string;
    subtype: string | null;
    creator: string | null;
    releaseYear: number | null;
    coverUrl: string | null;
    isNsfw?: boolean;
    sources: TouchedProtocolSource[];
  };
}

export interface TouchedProtocolPostSource {
  id: string;
  slug: string | null;
  title: string;
  summary: string;
  publishedAt: string;
  updatedAt: string;
  isNsfw?: boolean;
  workPublicIds: string[];
  workSources: Array<TouchedProtocolSource & { workPublicId: string }>;
}

export interface TouchedProtocolData {
  handle: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  blogUrl: string | null;
  blogUrlPublic: boolean;
  publicBindings?: PublicBinding[];
  preferredLanguage: string;
  tierLabels?: CustomTierLabels;
  reviews: TouchedProtocolReviewSource[];
  posts: TouchedProtocolPostSource[];
}

export interface TouchedProtocolPayloadV1 {
  protocol: typeof TOUCHED_PROTOCOL_V1;
  generatedAt: string;
  profile: {
    handle: string;
    displayName: string;
    bio: string;
    avatarUrl: string | null;
    spaceUrl: string;
    rssUrl: string;
    touchedJsonUrl: string;
    blogUrl?: string;
    publicBindings?: PublicBinding[];
    tierLabels: Record<'5' | '4' | '3' | '2' | '1', string>;
  };
  reviews: Array<{
    id: string;
    rating: number | null;
    tierLabel: string | null;
    statusText: string;
    note: string;
    updatedAt: string;
    contentWarning?: 'nsfw';
    work: {
      publicId: string;
      title: string;
      titlesI18n: Record<string, string[]>;
      category: string;
      subtype: string | null;
      creator: string | null;
      releaseYear: number | null;
      coverUrl: string | null;
      workUrl: string;
      sources: TouchedProtocolSource[];
    };
  }>;
  posts: Array<{
    id: string;
    slug: string | null;
    title: string;
    summary: string;
    url: string;
    publishedAt: string;
    updatedAt: string;
    contentWarning?: 'nsfw';
    workPublicIds: string[];
    workSources: Array<TouchedProtocolSource & { workPublicId: string }>;
  }>;
}

export interface FollowingExportItem {
  handle: string;
  displayName: string;
  followedAt: string;
  nodeUrl?: string | null;
}

export interface FollowingJsonPayloadV1 {
  protocol: typeof TOUCHED_FOLLOWING_V1;
  generatedAt: string;
  ownerHandle: string;
  following: Array<{
    handle: string;
    displayName: string;
    spaceUrl: string;
    touchedJsonUrl: string;
    nodeUrl?: string;
    rssUrl: string;
    followedAt: string;
  }>;
}

const DEFAULT_TIERS_ZH_CN: Record<'5' | '4' | '3' | '2' | '1', string> = {
  '5': '夯',
  '4': '顶级',
  '3': '人上人',
  '2': 'NPC',
  '1': '拉完了',
};

const DEFAULT_TIERS_ZH_TW: Record<'5' | '4' | '3' | '2' | '1', string> = {
  '5': '夯',
  '4': '頂級',
  '3': '人上人',
  '2': 'NPC',
  '1': '拉完了',
};

const DEFAULT_TIERS_LATIN: Record<'5' | '4' | '3' | '2' | '1', string> = {
  '5': 'S',
  '4': 'A',
  '3': 'B',
  '2': 'C',
  '1': 'D',
};

export function resolveFullTierLabels(
  custom: CustomTierLabels | Record<string, string> | null | undefined,
  preferredLanguage = 'zh',
): Record<'5' | '4' | '3' | '2' | '1', string> {
  const lang = (preferredLanguage || 'zh').toLowerCase();
  const base =
    lang === 'zh-tw' || lang === 'zh-hk' || lang === 'zh-hant'
      ? DEFAULT_TIERS_ZH_TW
      : lang.startsWith('zh')
        ? DEFAULT_TIERS_ZH_CN
        : DEFAULT_TIERS_LATIN;
  return {
    '5': custom?.['5']?.trim() || base['5'],
    '4': custom?.['4']?.trim() || base['4'],
    '3': custom?.['3']?.trim() || base['3'],
    '2': custom?.['2']?.trim() || base['2'],
    '1': custom?.['1']?.trim() || base['1'],
  };
}

export function normalizeIsoTimestamp(raw: string | Date | null | undefined): string {
  if (raw instanceof Date) {
    return Number.isNaN(raw.getTime()) ? new Date(0).toISOString() : raw.toISOString();
  }
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return new Date(0).toISOString();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return `${trimmed}T00:00:00.000Z`;
  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? new Date(0).toISOString() : new Date(parsed).toISOString();
}

export function buildTouchedProtocolPayload(
  data: TouchedProtocolData,
  opts: { origin: string; generatedAt?: string },
): TouchedProtocolPayloadV1 {
  const origin = opts.origin.replace(/\/+$/, '');
  const encodedHandle = encodeURIComponent(data.handle);
  const tierLabels = resolveFullTierLabels(data.tierLabels, data.preferredLanguage);
  const publicBlogUrl = data.blogUrlPublic && data.blogUrl?.trim() ? data.blogUrl.trim() : undefined;
  const publicBindings = (data.publicBindings ?? []).filter(
    item => Boolean(item && item.provider && item.username && item.profileUrl),
  );

  return {
    protocol: TOUCHED_PROTOCOL_V1,
    generatedAt: opts.generatedAt ?? new Date().toISOString(),
    profile: {
      handle: data.handle,
      displayName: data.displayName,
      bio: data.bio ?? '',
      avatarUrl: data.avatarUrl?.trim() || null,
      spaceUrl: `${origin}/@${encodedHandle}`,
      rssUrl: `${origin}/@${encodedHandle}/rss.xml`,
      touchedJsonUrl: `${origin}/@${encodedHandle}/touched.json`,
      ...(publicBlogUrl ? { blogUrl: publicBlogUrl } : {}),
      ...(publicBindings.length > 0 ? { publicBindings } : {}),
      tierLabels,
    },
    reviews: data.reviews.flatMap(review => {
      const rating =
        typeof review.rating === 'number' && review.rating >= 1 && review.rating <= 5
          ? review.rating
          : null;
      if (rating === null) return [];
      const tierLabel = tierLabels[String(rating) as '5' | '4' | '3' | '2' | '1'] ?? null;
      const isNsfw =
        typeof review.isNsfw === 'boolean'
          ? review.isNsfw
          : typeof review.work.isNsfw === 'boolean'
            ? review.work.isNsfw
            : review.work.sources.some(src => isAdultNamespace(src.namespace));
      return [{
        id: review.id,
        rating,
        tierLabel,
        statusText: sanitizeEditorialStatus(review.statusText),
        note: review.note.trim(),
        updatedAt: normalizeIsoTimestamp(review.updatedAt),
        ...(isNsfw ? { contentWarning: 'nsfw' as const } : {}),
        work: {
          publicId: review.work.publicId,
          title: review.work.title,
          titlesI18n: review.work.titlesI18n ?? {},
          category: review.work.category,
          subtype: review.work.subtype?.trim() || null,
          creator: review.work.creator?.trim() || null,
          releaseYear:
            typeof review.work.releaseYear === 'number' && review.work.releaseYear > 0
              ? review.work.releaseYear
              : null,
          coverUrl: normalizeKnownHdCoverUrl(review.work.coverUrl) || null,
          workUrl: `${origin}/works/${encodeURIComponent(review.work.publicId)}`,
          sources: filterPublicSourceRefs(review.work.sources).map(src => ({
            namespace: src.namespace,
            externalId: src.externalId,
            canonicalUrl: src.canonicalUrl,
            label: src.label || src.namespace,
          })),
        },
      }];
    }),
    posts: data.posts.map(post => {
      const routeKey = post.slug?.trim() || post.id;
      const isNsfw =
        typeof post.isNsfw === 'boolean'
          ? post.isNsfw
          : post.workSources.some(src => isAdultNamespace(src.namespace));
      return {
        id: post.id,
        slug: post.slug?.trim() || null,
        title: post.title,
        summary: post.summary,
        url: `${origin}/articles/${encodeURIComponent(routeKey)}`,
        publishedAt: normalizeIsoTimestamp(post.publishedAt),
        updatedAt: normalizeIsoTimestamp(post.updatedAt),
        ...(isNsfw ? { contentWarning: 'nsfw' as const } : {}),
        workPublicIds: [...new Set(post.workPublicIds.filter(Boolean))],
        workSources: filterPublicSourceRefs(post.workSources).map(src => ({
          workPublicId: src.workPublicId,
          namespace: src.namespace,
          externalId: src.externalId,
          canonicalUrl: src.canonicalUrl,
          label: src.label || src.namespace,
        })),
      };
    }),
  };
}

export function buildFollowingJsonPayload(input: {
  ownerHandle: string;
  origin: string;
  items: FollowingExportItem[];
  generatedAt?: string;
}): FollowingJsonPayloadV1 {
  const origin = input.origin.replace(/\/+$/, '');
  return {
    protocol: TOUCHED_FOLLOWING_V1,
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    ownerHandle: input.ownerHandle,
    following: input.items.map(item => {
      const encoded = encodeURIComponent(item.handle);
      const validNodeUrl = item.nodeUrl ? normalizeExternalNodeUrl(item.nodeUrl) : null;
      return {
        handle: item.handle,
        displayName: item.displayName,
        spaceUrl: `${origin}/@${encoded}`,
        touchedJsonUrl: `${origin}/@${encoded}/touched.json`,
        ...(validNodeUrl ? { nodeUrl: validNodeUrl } : {}),
        rssUrl: `${origin}/@${encoded}/rss.xml`,
        followedAt: normalizeIsoTimestamp(item.followedAt),
      };
    }),
  };
}

export function xmlEscape(value: string): string {
  // Strip XML 1.0 forbidden control characters before escaping reserved entities.
  const clean = String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  return clean
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function renderFollowingOpmlXml(input: {
  ownerHandle: string;
  origin: string;
  items: FollowingExportItem[];
  generatedAt?: string;
}): string {
  const origin = input.origin.replace(/\/+$/, '');
  const dateCreated = new Date(input.generatedAt ?? Date.now()).toUTCString();
  const title = `touched.page Following (@${input.ownerHandle})`;
  const outlines = input.items
    .map(item => {
      const encoded = encodeURIComponent(item.handle);
      const label = item.displayName?.trim()
        ? `${item.displayName.trim()} (@${item.handle})`
        : `@${item.handle}`;
      const xmlUrl = `${origin}/@${encoded}/rss.xml`;
      const htmlUrl = `${origin}/@${encoded}`;
      const validNodeUrl = item.nodeUrl ? normalizeExternalNodeUrl(item.nodeUrl) : null;
      const nodeAttr = validNodeUrl ? ` nodeUrl="${xmlEscape(validNodeUrl)}"` : '';
      return `    <outline text="${xmlEscape(label)}" title="${xmlEscape(label)}" type="rss" xmlUrl="${xmlEscape(xmlUrl)}" htmlUrl="${xmlEscape(htmlUrl)}"${nodeAttr} />`;
    })
    .join('\n');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<opml version="2.0">',
    '  <head>',
    `    <title>${xmlEscape(title)}</title>`,
    `    <dateCreated>${xmlEscape(dateCreated)}</dateCreated>`,
    '  </head>',
    '  <body>',
    ...(outlines ? [outlines] : []),
    '  </body>',
    '</opml>',
    '',
  ].join('\n');
}

export function sanitizeBackupFilenameHandle(handle: string): string {
  const safe = String(handle ?? '').replace(/[^a-zA-Z0-9_-]/g, '');
  return safe || 'user';
}
