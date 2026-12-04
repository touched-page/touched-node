import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { TOUCHED_SYSTEM_LISTS, TOUCHED_WORK_CATEGORIES } from '@touched/shared/protocol';
import { z } from 'zod';
import { TouchedApiClient, TouchedApiError } from './client.js';
import { registerSocialAndProtocolReadTools } from './tools-read-social.js';
import type { SpaceTopic, SpaceWorkItem } from './types.js';

const DEFAULT_TIER_LABELS: Record<string, string> = {
  '5': 'S / 夯',
  '4': 'A / 顶级',
  '3': 'B / 人上人',
  '2': 'C / NPC',
  '1': 'D / 拉完了',
};

export function okJson(data: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
  };
}

export function errTool(error: unknown) {
  if (error instanceof TouchedApiError) {
    return {
      isError: true as const,
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify({ error: error.code || `http_${error.status}`, status: error.status, message: error.message }),
        },
      ],
    };
  }
  const message = error instanceof Error ? error.message : String(error);
  return {
    isError: true as const,
    content: [{ type: 'text' as const, text: JSON.stringify({ error: 'tool_error', message }) }],
  };
}

function workPublicId(item: SpaceWorkItem): string {
  return item.slug || item.id;
}

function workTier(item: SpaceWorkItem): number | null {
  if (typeof item.rating === 'number' && item.rating >= 1 && item.rating <= 5) return item.rating;
  if (/^[1-5]$/.test(String(item.systemList))) return Number(item.systemList);
  return null;
}

function compactWorkRow(item: SpaceWorkItem, client: TouchedApiClient) {
  const pubId = workPublicId(item);
  const rating = workTier(item);
  return {
    workId: pubId,
    title: item.workTitle,
    category: item.category,
    ...(item.subtype ? { subtype: item.subtype } : {}),
    ...(item.creator ? { creator: item.creator } : {}),
    ...(item.releaseYear ? { releaseYear: item.releaseYear } : {}),
    systemList: item.systemList,
    ...(rating != null ? { rating } : {}),
    ...(item.statusText ? { statusText: item.statusText } : {}),
    ...(item.note ? { summaryNote: item.note.slice(0, 600) } : {}),
    ...(item.tags?.length ? { tags: item.tags } : {}),
    visibility: item.visibility ?? 'public',
    ...(item.isNsfw ? { contentWarning: 'nsfw' } : {}),
    url: client.workUrl(pubId),
    updatedAt: item.updatedAt,
  };
}

function matchesWorkQuery(item: SpaceWorkItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystacks: string[] = [
    item.workTitle,
    item.creator ?? '',
    item.statusText ?? '',
    item.note ?? '',
    item.slug ?? '',
    ...(item.tags ?? []),
    ...Object.values(item.titlesI18n ?? {}).flat(),
  ];
  return haystacks.some(text => text.toLowerCase().includes(q));
}

export function formatTopicSummary(topic: SpaceTopic, client: TouchedApiClient) {
  const pubId = topic.slug || topic.id;
  const visibility = topic.visibility ?? 'public';
  return {
    topicId: pubId,
    title: topic.title,
    ...(topic.description ? { description: topic.description } : {}),
    visibility,
    itemCount: topic.items.length,
    ...(visibility !== 'private' ? { shareUrl: client.topicUrl(pubId) } : {}),
  };
}

export function registerReadTools(server: McpServer, client: TouchedApiClient): void {
  server.registerTool(
    'get_taste_profile',
    {
      title: 'Get Taste Profile',
      description:
        'Return a token-efficient structured taste summary of the authenticated user (tier labels, Tier 5/4/1 signature works across media, category breakdown, and public topics with share URLs) for cross-medium recommendations. Excludes private and archived items.',
      inputSchema: {
        maxPerTier: z.number().int().min(1).max(20).optional().describe('Max signature works to return per tier (default 10).'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ maxPerTier = 10 }) => {
      try {
        const space = await client.getMySpace();
        const activePublic = space.works.filter(
          w => w.systemList !== 'archive' && w.visibility !== 'private',
        );
        const categoryCounts: Record<string, number> = {};
        const tierCounts: Record<string, number> = { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0, ready: 0 };
        const byTier: Record<number, SpaceWorkItem[]> = { 5: [], 4: [], 1: [] };

        for (const item of activePublic) {
          const cat = item.category || 'other';
          categoryCounts[cat] = (categoryCounts[cat] ?? 0) + 1;
          const rating = workTier(item);
          if (rating != null) {
            tierCounts[String(rating)] = (tierCounts[String(rating)] ?? 0) + 1;
            if (byTier[rating]) byTier[rating].push(item);
          } else {
            tierCounts.ready += 1;
          }
        }

        const pickSignature = (items: SpaceWorkItem[]) =>
          items
            .slice()
            .sort((a, b) => (a.tierOrder ?? 0) - (b.tierOrder ?? 0) || b.updatedAt.localeCompare(a.updatedAt))
            .slice(0, maxPerTier)
            .map(w => ({
              workId: workPublicId(w),
              title: w.workTitle,
              category: w.category,
              ...(w.releaseYear ? { releaseYear: w.releaseYear } : {}),
              ...(w.note ? { note: w.note.slice(0, 180) } : {}),
              ...(w.tags?.length ? { tags: w.tags.slice(0, 5) } : {}),
            }));

        const tierLabels = { ...DEFAULT_TIER_LABELS, ...(space.user.tierLabels ?? {}) };
        const publicTopics = space.topics
          .filter(tp => (tp.visibility ?? 'public') === 'public')
          .map(tp => formatTopicSummary(tp, client));

        return okJson({
          user: {
            handle: space.user.handle,
            displayName: space.user.displayName,
            ...(space.user.bio ? { bio: space.user.bio } : {}),
            spaceUrl: `${client.publicOrigin}/@${encodeURIComponent(space.user.handle)}`,
            tierLabels,
          },
          stats: {
            publicLibraryWorks: activePublic.length,
            categoryCounts,
            tierCounts,
            publicTopicCount: publicTopics.length,
          },
          signatureWorks: {
            tier5: pickSignature(byTier[5]),
            tier4: pickSignature(byTier[4]),
            tier1Dislikes: pickSignature(byTier[1]),
          },
          publicTopics,
        });
      } catch (error) {
        return errTool(error);
      }
    },
  );

  server.registerTool(
    'list_my_library',
    {
      title: 'List My Library',
      description:
        'Filter the authenticated user media library by tier (1-5), systemList, category, topicId, tag, or search text. Excludes archived and private entries unless includeArchive or includePrivate is explicitly set to true.',
      inputSchema: {
        tier: z.number().int().min(1).max(5).optional(),
        systemList: z.enum(TOUCHED_SYSTEM_LISTS).optional(),
        category: z.enum(TOUCHED_WORK_CATEGORIES).optional(),
        topicId: z.string().trim().min(1).max(120).optional(),
        tag: z.string().trim().min(1).max(60).optional(),
        q: z.string().trim().max(200).optional(),
        limit: z.number().int().min(1).max(100).optional().describe('Max works to return (default 25, max 100).'),
        includeArchive: z.boolean().optional().describe('Include archived items (default false).'),
        includePrivate: z.boolean().optional().describe('Include private items (default false).'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async args => {
      try {
        const space = await client.getMySpace();
        const allowArchive = args.includeArchive === true || args.systemList === 'archive';
        const allowPrivate = args.includePrivate === true;

        let topicWorkIds: Set<string> | null = null;
        if (args.topicId) {
          const matchedTopic = space.topics.find(
            tp => tp.slug === args.topicId || tp.id === args.topicId || tp.title === args.topicId,
          );
          topicWorkIds = new Set((matchedTopic?.items ?? []).map(i => i.workId));
        }

        const filtered = space.works.filter(item => {
          if (!allowArchive && item.systemList === 'archive') return false;
          if (!allowPrivate && item.visibility === 'private') return false;
          if (args.systemList && item.systemList !== args.systemList) return false;
          if (args.tier !== undefined && workTier(item) !== args.tier) return false;
          if (args.category && item.category !== args.category) return false;
          if (topicWorkIds && !topicWorkIds.has(item.id) && !(item.slug && topicWorkIds.has(item.slug))) return false;
          if (args.tag && !(item.tags ?? []).some(t => t.toLowerCase() === args.tag!.toLowerCase())) return false;
          if (args.q && !matchesWorkQuery(item, args.q)) return false;
          return true;
        });

        const limit = args.limit ?? 25;
        const page = filtered.slice(0, limit).map(item => compactWorkRow(item, client));
        return okJson({
          totalMatched: filtered.length,
          returned: page.length,
          items: page,
        });
      } catch (error) {
        return errTool(error);
      }
    },
  );

  server.registerTool(
    'search_works',
    {
      title: 'Search Works',
      description: 'Search works in WorkDB across multilingual titles, creators, and source keys.',
      inputSchema: {
        q: z.string().trim().min(1).max(200).describe('Search query (title, creator, or namespace:externalId).'),
        category: z.enum(TOUCHED_WORK_CATEGORIES).optional(),
        limit: z.number().int().min(1).max(24).optional().describe('Max results (default 12, max 24).'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ q, category, limit = 12 }) => {
      try {
        const res = await client.searchWorks({ q, category, limit });
        return okJson({
          count: res.works.length,
          works: res.works.map(w => {
            const pubId = w.slug || w.id;
            return {
              workId: pubId,
              title: w.primaryTitle || w.title || '',
              ...(w.titlesI18n && Object.keys(w.titlesI18n).length ? { titlesI18n: w.titlesI18n } : {}),
              category: w.category,
              ...(w.subtype ? { subtype: w.subtype } : {}),
              ...(w.creatorText ? { creator: w.creatorText } : {}),
              ...(w.releaseYear ? { releaseYear: w.releaseYear } : {}),
              ...(w.isNsfw ? { contentWarning: 'nsfw' } : {}),
              ...(w.ratingCount !== undefined ? { ratingCount: w.ratingCount } : {}),
              ...(w.averageRating !== undefined ? { averageRating: w.averageRating } : {}),
              url: client.workUrl(pubId),
            };
          }),
        });
      } catch (error) {
        return errTool(error);
      }
    },
  );

  server.registerTool(
    'get_work_reviews',
    {
      title: 'Get Work Reviews',
      description: 'Read a work metadata and public reviews sorted by taste affinity (taste), newest (latest), or most liked (top).',
      inputSchema: {
        workId: z.string().trim().min(1).max(200).describe('Short public work ID, UUID, or namespace:externalId.'),
        sort: z.enum(['taste', 'latest', 'top']).optional().describe('Review sort order (default taste when authenticated, top otherwise).'),
        tier: z.number().int().min(1).max(5).optional().describe('Optional 1..5 rating tier filter.'),
        limit: z.number().int().min(1).max(50).optional().describe('Max reviews to return (default 20, max 50).'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ workId, sort, tier, limit = 20 }) => {
      try {
        const resolvedSort = sort ?? (client.hasApiKey ? 'taste' : 'top');
        const detail = await client.getWorkReviews({ workId, sort: resolvedSort, tier });
        const pubId = detail.work.slug || detail.work.id;
        const reviews = (detail.impressions ?? [])
          .filter(r => tier === undefined || (r.rating ?? r.ratingAtLog) === tier)
          .slice(0, limit)
          .map(r => ({
            authorHandle: r.userHandle || r.author?.handle || '',
            authorName: r.userName || r.author?.displayName || '',
            rating: r.rating ?? r.ratingAtLog ?? null,
            ...(r.statusAtLog ? { statusText: r.statusAtLog } : {}),
            note: r.content ?? r.text ?? '',
            ...(typeof r.likesCount === 'number' && r.likesCount > 0 ? { likesCount: r.likesCount } : {}),
            updatedAt: r.updatedAt || r.createdAt || '',
          }));
        return okJson({
          work: {
            workId: pubId,
            title: detail.work.primaryTitle,
            ...(detail.work.titlesI18n && Object.keys(detail.work.titlesI18n).length ? { titlesI18n: detail.work.titlesI18n } : {}),
            category: detail.work.category,
            ...(detail.work.subtype ? { subtype: detail.work.subtype } : {}),
            ...(detail.work.creatorText ? { creator: detail.work.creatorText } : {}),
            ...(detail.work.releaseYear ? { releaseYear: detail.work.releaseYear } : {}),
            ...(detail.work.isNsfw ? { contentWarning: 'nsfw' } : {}),
            averageRating: detail.averageRating ?? null,
            url: client.workUrl(pubId),
          },
          sort: resolvedSort,
          ...(detail.tierBreakdown ? { tierBreakdown: detail.tierBreakdown } : {}),
          reviewCount: reviews.length,
          reviews,
          relatedPosts: (detail.articles ?? []).slice(0, 10).map(art => ({
            postId: art.slug || art.id,
            title: art.title,
            ...(art.summary ? { summary: art.summary } : {}),
            ...(art.author?.handle ? { authorHandle: art.author.handle } : {}),
            url: client.postUrl(art.slug || art.id),
          })),
        });
      } catch (error) {
        return errTool(error);
      }
    },
  );

  registerSocialAndProtocolReadTools(server, client);
}
