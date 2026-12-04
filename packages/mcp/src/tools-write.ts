import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { TOUCHED_SYSTEM_LISTS } from '@touched/shared/protocol';
import { z } from 'zod';
import { TouchedApiClient } from './client.js';
import { errTool, okJson } from './tools-read.js';

export function registerWriteTools(server: McpServer, client: TouchedApiClient): void {
  server.registerTool(
    'save_work_review',
    {
      title: 'Save Work Review',
      description:
        'Rate, review, tag, or update the system list / visibility of an existing work in the authenticated user library. Requires write scope (mark:write) or OWNER_KEY.',
      inputSchema: {
        workId: z.string().trim().min(1).max(200).describe('Short public work ID, UUID, or namespace:externalId.'),
        rating: z.number().int().min(1).max(5).nullable().optional().describe('Subjective 1..5 tier rating (null to clear).'),
        systemList: z.enum(TOUCHED_SYSTEM_LISTS).optional(),
        statusText: z.string().max(120).optional().describe('Free-form progress/status text (max 120 chars).'),
        summaryNote: z.string().max(2000).optional().describe('Review text (max 1,000 CJK / 2,000 ASCII visual width).'),
        tags: z.array(z.string().trim().min(1).max(40)).max(50).optional(),
        topicIds: z.array(z.string().trim().min(1).max(120)).max(50).optional().describe('Optional list of topic slugs or UUIDs to assign.'),
        visibility: z.enum(['public', 'private']).optional(),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async args => {
      try {
        const res = await client.saveWorkReview(args);
        const work = (res.work ?? {}) as Record<string, unknown>;
        const state = (res.state ?? {}) as Record<string, unknown>;
        const pubId = String(work.slug || work.id || args.workId);
        return okJson({
          saved: true,
          workId: pubId,
          title: String(work.primaryTitle || work.workTitle || ''),
          systemList: state.systemList ?? args.systemList ?? null,
          rating: state.rating ?? null,
          statusText: state.statusText ?? '',
          summaryNote: state.summaryNote ?? '',
          visibility: state.visibility ?? 'public',
          url: client.workUrl(pubId),
        });
      } catch (error) {
        return errTool(error);
      }
    },
  );

  server.registerTool(
    'manage_topic',
    {
      title: 'Manage Topic (Theme List)',
      description:
        'Create or update a custom theme list (topic), set visibility (public | unlisted | private), and optionally attach, score (1..5), annotate, or remove a work. Requires topics:write scope or OWNER_KEY.',
      inputSchema: {
        topicId: z.string().trim().min(1).max(120).optional().describe('Existing topic slug or UUID to update. Omit to create a new topic.'),
        title: z.string().trim().min(1).max(60).optional().describe('Topic title (required when creating a new topic).'),
        description: z.string().max(300).optional(),
        visibility: z.enum(['public', 'unlisted', 'private']).optional(),
        workId: z.string().trim().min(1).max(200).optional().describe('Optional workId (slug, UUID, or namespace:externalId) to add, update, or remove.'),
        topicScore: z.number().int().min(1).max(5).nullable().optional().describe('Optional 1..5 score within this topic.'),
        contextNote: z.string().max(200).optional().describe('Optional note explaining why this work belongs in the topic.'),
        removeWork: z.boolean().optional().describe('Set true together with workId to remove the work from this topic.'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async args => {
      try {
        const res = await client.manageTopic(args);
        const topic = (res.topic ?? {}) as Record<string, unknown>;
        const pubId = String(topic.slug || topic.id || res.topicId || args.topicId || '');
        const vis = String(topic.visibility || args.visibility || 'public');
        return okJson({
          saved: true,
          topicId: pubId,
          ...(topic.title ? { title: String(topic.title) } : {}),
          visibility: vis,
          ...(pubId && vis !== 'private' ? { shareUrl: client.topicUrl(pubId) } : {}),
          ...(res.item ? { item: res.item } : {}),
        });
      } catch (error) {
        return errTool(error);
      }
    },
  );

  server.registerTool(
    'draft_post',
    {
      title: 'Create Private Post Draft',
      description:
        'Create a new post/essay draft in Markdown linked to 0-N works. HARD SAFETY INVARIANT: Always creates with visibility="private" so AI never publishes public essays without human review in the web editor. Requires articles:write scope or OWNER_KEY.',
      inputSchema: {
        title: z.string().trim().min(1).max(200).describe('Required post title.'),
        contentMarkdown: z.string().min(1).max(50000).describe('Post body in Markdown.'),
        summary: z.string().max(300).optional(),
        workIds: z.array(z.string().trim().min(1).max(200)).max(50).optional().describe('Optional work IDs (short IDs or UUIDs) linked to this essay.'),
        displayMode: z.enum(['full_text', 'summary', 'title_only']).optional(),
        allowComments: z.boolean().optional(),
        isNsfw: z.boolean().optional(),
        language: z.string().min(2).max(20).optional(),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async args => {
      try {
        const res = await client.createDraftPost(args);
        const article = (res.article ?? res) as Record<string, unknown>;
        const pubId = String(article.slug || article.id || '');
        return okJson({
          created: true,
          postId: pubId,
          title: String(article.title || args.title),
          visibility: 'private',
          draftNotice: 'Saved as a private draft. Review and publish manually in the web editor when ready.',
          url: pubId ? client.postUrl(pubId) : undefined,
        });
      } catch (error) {
        return errTool(error);
      }
    },
  );
}
