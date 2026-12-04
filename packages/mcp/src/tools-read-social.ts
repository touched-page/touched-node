import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  isTouchedPublicNodeV1,
  TOUCHED_PROTOCOL_VERSION,
  type TouchedPublicNodeV1,
} from '@touched/shared/protocol';
import { z } from 'zod';
import { TouchedApiClient, TouchedApiError } from './client.js';
import { fetchPublicNodeJson } from './ssrf.js';
import { errTool, formatTopicSummary, okJson } from './tools-read.js';
import type { SpaceArticle } from './types.js';

function formatPostSummary(article: SpaceArticle, client: TouchedApiClient) {
  const pubId = article.slug || article.id;
  const linked = [...new Set([...(article.workIds ?? []), ...(article.workId ? [article.workId] : [])].filter(Boolean))];
  return {
    postId: pubId,
    title: article.title,
    ...(article.summary ? { summary: article.summary } : {}),
    visibility: article.visibility ?? 'public',
    ...(article.isNsfw ? { contentWarning: 'nsfw' } : {}),
    ...(linked.length ? { workIds: linked } : {}),
    publishedAt: article.publishedAt,
    url: client.postUrl(pubId),
  };
}

export function registerSocialAndProtocolReadTools(server: McpServer, client: TouchedApiClient): void {
  server.registerTool(
    'get_following_feed',
    {
      title: 'Get Following or Recommended Feed',
      description: 'Read personalized recommended or following feed items (reviews and posts) with white-box recommendation reasons.',
      inputSchema: {
        tab: z.enum(['recommended', 'following']).optional().describe('Feed stream (default following).'),
        type: z.enum(['all', 'reviews', 'posts']).optional().describe('Content type filter (default all).'),
        limit: z.number().int().min(1).max(20).optional().describe('Max feed items (default 15, max 20).'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ tab = 'following', type = 'all', limit = 15 }) => {
      try {
        const res = await client.getFeed({ tab, kind: type, limit });
        const items = (res.items ?? []).slice(0, limit).map(entry => {
          const kind = String(entry.kind || '');
          if (kind === 'review') {
            const rev = (entry.review ?? {}) as Record<string, unknown>;
            const wid = String(rev.workId || '');
            return {
              kind: 'review',
              authorHandle: String(rev.userHandle || ''),
              authorName: String(rev.userName || ''),
              workId: wid,
              workTitle: String(rev.workTitle || ''),
              rating: rev.rating ?? null,
              note: String(rev.content || rev.summaryNote || '').slice(0, 600),
              ...(entry.reason ? { reason: entry.reason } : {}),
              timestamp: String(entry.timestamp || rev.createdAt || ''),
              ...(wid ? { url: client.workUrl(wid) } : {}),
            };
          }
          if (kind === 'post') {
            const art = (entry.article ?? {}) as Record<string, unknown>;
            const pid = String(art.slug || art.id || '');
            return {
              kind: 'post',
              authorHandle: String(art.authorHandle || ''),
              authorName: String(art.authorName || ''),
              postId: pid,
              title: String(art.title || ''),
              summary: String(art.summary || '').slice(0, 400),
              ...(entry.reason ? { reason: entry.reason } : {}),
              timestamp: String(entry.timestamp || art.publishedAt || ''),
              ...(pid ? { url: client.postUrl(pid) } : {}),
            };
          }
          if (kind === 'batch_ratings') {
            const batchItems = Array.isArray(entry.items) ? entry.items : [];
            return {
              kind: 'batch_ratings',
              authorHandle: String(entry.userHandle || ''),
              authorName: String(entry.userName || ''),
              timestamp: String(entry.timestamp || ''),
              items: batchItems.slice(0, 12).map((it: Record<string, unknown>) => ({
                workId: String(it.workId || ''),
                workTitle: String(it.workTitle || ''),
                rating: it.rating ?? null,
              })),
            };
          }
          return { kind, timestamp: String(entry.timestamp || '') };
        });
        return okJson({
          feedMode: res.feedMode ?? tab,
          personalized: Boolean(res.personalized),
          hasMore: Boolean(res.hasMore),
          items,
        });
      } catch (error) {
        return errTool(error);
      }
    },
  );

  server.registerTool(
    'list_my_topics',
    {
      title: 'List My Topics',
      description: 'List the authenticated user theme lists (topics) with visibility, item counts, and /t/:publicId share URLs.',
      inputSchema: {
        visibility: z.enum(['all', 'public', 'unlisted', 'private']).optional().describe('Optional visibility filter (default all).'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ visibility = 'all' }) => {
      try {
        const space = await client.getMySpace();
        const workTitleById = new Map<string, string>();
        for (const w of space.works) {
          workTitleById.set(w.id, w.workTitle);
          if (w.slug) workTitleById.set(w.slug, w.workTitle);
        }
        const topics = space.topics
          .filter(tp => visibility === 'all' || (tp.visibility ?? 'public') === visibility)
          .map(tp => ({
            ...formatTopicSummary(tp, client),
            items: tp.items.map(it => ({
              workId: it.workId,
              title: it.workTitle || workTitleById.get(it.workId) || '',
              ...(it.topicScore ? { topicScore: it.topicScore } : {}),
              ...(it.contextNote ? { contextNote: it.contextNote } : {}),
            })),
          }));
        return okJson({ count: topics.length, topics });
      } catch (error) {
        return errTool(error);
      }
    },
  );

  server.registerTool(
    'list_posts',
    {
      title: 'List Posts',
      description: 'List the authenticated user posts/essays (including private drafts when authenticated).',
      inputSchema: {
        visibility: z.enum(['all', 'public', 'private']).optional().describe('Filter by visibility (default all).'),
        workId: z.string().trim().min(1).max(200).optional().describe('Filter posts linked to a specific workId.'),
        q: z.string().trim().max(200).optional().describe('Substring search in title or summary.'),
        limit: z.number().int().min(1).max(100).optional().describe('Max posts to return (default 25).'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ visibility = 'all', workId, q, limit = 25 }) => {
      try {
        const space = await client.getMySpace();
        const workIdSet = new Set<string>();
        if (workId) {
          workIdSet.add(workId);
          const matchedWork = space.works.find(w => w.id === workId || w.slug === workId);
          if (matchedWork) {
            workIdSet.add(matchedWork.id);
            if (matchedWork.slug) workIdSet.add(matchedWork.slug);
          }
        }
        const query = (q ?? '').trim().toLowerCase();
        const filtered = space.articles.filter(art => {
          if (visibility !== 'all' && (art.visibility ?? 'public') !== visibility) return false;
          if (workId) {
            const linked = [...(art.workIds ?? []), ...(art.workId ? [art.workId] : [])];
            if (!linked.some(id => workIdSet.has(id))) return false;
          }
          if (query) {
            const hay = `${art.title} ${art.summary ?? ''}`.toLowerCase();
            if (!hay.includes(query)) return false;
          }
          return true;
        });
        const items = filtered.slice(0, limit).map(art => formatPostSummary(art, client));
        return okJson({ totalMatched: filtered.length, returned: items.length, posts: items });
      } catch (error) {
        return errTool(error);
      }
    },
  );

  server.registerTool(
    'get_post',
    {
      title: 'Get Post',
      description: 'Read a post/essay full Markdown content by postId (slug or UUID). Own private drafts are readable when authenticated.',
      inputSchema: {
        postId: z.string().trim().min(1).max(200).describe('Post slug or UUID.'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ postId }) => {
      try {
        if (client.hasApiKey) {
          try {
            const space = await client.getMySpace();
            const own = space.articles.find(a => a.slug === postId || a.id === postId);
            if (own) {
              return okJson({
                ...formatPostSummary(own, client),
                contentMarkdown: own.contentMarkdown ?? own.body ?? '',
                displayMode: own.displayMode ?? 'full_text',
                allowComments: own.allowComments !== false,
                ...(own.readingMinutes ? { readingMinutes: own.readingMinutes } : {}),
              });
            }
          } catch (error) {
            if (error instanceof TouchedApiError && error.status === 401) throw error;
          }
        }
        const detail = await client.getArticle(postId);
        const art = detail.article;
        return okJson({
          ...formatPostSummary(art, client),
          ...(art.author?.handle ? { authorHandle: art.author.handle, authorName: art.author.displayName } : {}),
          contentMarkdown: art.contentMarkdown ?? art.body ?? '',
          displayMode: art.displayMode ?? 'full_text',
          allowComments: art.allowComments !== false,
          ...(art.readingMinutes ? { readingMinutes: art.readingMinutes } : {}),
        });
      } catch (error) {
        return errTool(error);
      }
    },
  );

  server.registerTool(
    'read_public_node',
    {
      title: 'Read Public Node (touched.json)',
      description:
        'Fetch and summarize any public https://.../touched.json open-protocol node with strict SSRF protection (https only, public IPs only, 5s timeout, 512 KB cap).',
      inputSchema: {
        url: z.string().trim().min(8).max(2048).describe('Public https:// URL to a touched.json endpoint or profile.'),
        limit: z.number().int().min(1).max(50).optional().describe('Max recent reviews/posts to summarize (default 20, max 50).'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ url, limit = 20 }) => {
      try {
        const { finalUrl, payload } = await fetchPublicNodeJson(url, {
          fetchImpl: client.publicFetchImpl,
          dnsLookup: client.dnsLookup,
        });
        const typedV1: TouchedPublicNodeV1 | null = isTouchedPublicNodeV1(payload) ? payload : null;
        const profile = (typedV1 ? typedV1.profile : (payload.profile ?? payload.user ?? {})) as Record<string, unknown>;
        const rawReviews = typedV1
          ? (typedV1.reviews as unknown as Array<Record<string, unknown>>)
          : Array.isArray(payload.reviews)
            ? (payload.reviews as Array<Record<string, unknown>>)
            : [];
        const rawPosts = typedV1
          ? (typedV1.posts as unknown as Array<Record<string, unknown>>)
          : Array.isArray(payload.posts)
            ? (payload.posts as Array<Record<string, unknown>>)
            : [];

        const reviews = rawReviews.slice(0, limit).map(rev => {
          const work = (rev.work ?? {}) as Record<string, unknown>;
          const isNsfw = rev.contentWarning === 'nsfw' || work.contentWarning === 'nsfw' || rev.isNsfw === true;
          return {
            workId: String(work.publicId || work.id || ''),
            title: String(work.title || ''),
            category: String(work.category || 'other'),
            rating: rev.rating ?? null,
            ...(rev.statusText ? { statusText: String(rev.statusText) } : {}),
            note: String(rev.note || '').slice(0, 500),
            ...(isNsfw ? { contentWarning: 'nsfw' } : {}),
            updatedAt: String(rev.updatedAt || ''),
          };
        });

        const posts = rawPosts.slice(0, limit).map(post => {
          const isNsfw = post.contentWarning === 'nsfw' || post.isNsfw === true;
          return {
            slug: String(post.slug || post.id || ''),
            title: String(post.title || ''),
            ...(post.summary ? { summary: String(post.summary).slice(0, 300) } : {}),
            ...(isNsfw ? { contentWarning: 'nsfw' } : {}),
            publishedAt: String(post.publishedAt || ''),
            ...(post.url ? { url: String(post.url) } : {}),
          };
        });

        return okJson({
          sourceUrl: finalUrl,
          protocolVersion: typedV1 ? typedV1.protocol : String(payload.version || payload.protocol || TOUCHED_PROTOCOL_VERSION),
          profile: {
            handle: String(profile.handle || ''),
            displayName: String(profile.displayName || ''),
            ...(profile.bio ? { bio: String(profile.bio) } : {}),
            ...(profile.tierLabels && typeof profile.tierLabels === 'object' ? { tierLabels: profile.tierLabels } : {}),
          },
          counts: { totalReviews: rawReviews.length, totalPosts: rawPosts.length },
          reviews,
          posts,
        });
      } catch (error) {
        return errTool(error);
      }
    },
  );
}
