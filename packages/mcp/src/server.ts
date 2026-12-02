import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { TouchedApiClient } from './client.js';
import { registerReadTools } from './tools-read.js';
import { registerWriteTools } from './tools-write.js';
import type { TouchedClientConfig } from './types.js';

export const TOUCHED_MCP_NAME = 'touched-page';
export const TOUCHED_MCP_VERSION = '0.1.0';

export interface McpToolCatalogItem {
  name: string;
  access: 'read' | 'write';
  summary: string;
}

export const TOUCHED_MCP_TOOLS: readonly McpToolCatalogItem[] = [
  { name: 'get_taste_profile', access: 'read', summary: 'Token-efficient cross-medium taste profile (tier labels, Tier 5/4/1 signature works, public topics)' },
  { name: 'list_my_library', access: 'read', summary: 'Filter your library by tier, systemList, category, topic, tag, or search text' },
  { name: 'search_works', access: 'read', summary: 'Search WorkDB across multilingual titles, creators, and source keys' },
  { name: 'get_work_reviews', access: 'read', summary: 'Read work metadata and public reviews sorted by taste, latest, or top' },
  { name: 'get_following_feed', access: 'read', summary: 'Read recommended or following feed items with white-box reasons' },
  { name: 'list_my_topics', access: 'read', summary: 'List theme lists (topics) with visibility, item counts, and /t/:id share URLs' },
  { name: 'list_posts', access: 'read', summary: 'List your posts and private drafts' },
  { name: 'get_post', access: 'read', summary: 'Read full Markdown content of a post or own draft' },
  { name: 'read_public_node', access: 'read', summary: 'Fetch and summarize any public https://.../touched.json open-protocol node (SSRF-hardened)' },
  { name: 'save_work_review', access: 'write', summary: 'Rate, review, tag, or update visibility/topics for a work' },
  { name: 'manage_topic', access: 'write', summary: 'Create or update a theme list (topic) and attach/score/remove works' },
  { name: 'draft_post', access: 'write', summary: 'Create a private Markdown post draft for human review before publishing' },
] as const;

export function createTouchedMcpServer(config: TouchedClientConfig): McpServer {
  const client = new TouchedApiClient(config);
  const server = new McpServer({
    name: TOUCHED_MCP_NAME,
    version: TOUCHED_MCP_VERSION,
  });
  registerReadTools(server, client);
  registerWriteTools(server, client);
  return server;
}

export function buildMcpDiscoveryPayload(
  origin: string,
  opts: { mode?: 'platform' | 'personal-node' } = {},
) {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const mode = opts.mode ?? 'platform';
  return {
    name: TOUCHED_MCP_NAME,
    version: TOUCHED_MCP_VERSION,
    mode,
    protocol: 'model-context-protocol',
    transport: 'streamable-http',
    stateless: true,
    endpoint: `${cleanOrigin}/mcp`,
    auth: {
      type: 'bearer',
      header: 'Authorization: Bearer <token>',
      tokenHint: mode === 'personal-node' ? 'OWNER_KEY' : 'tp_live_...',
    },
    tools: TOUCHED_MCP_TOOLS,
    docsUrl: 'https://touched-page.github.io/guide/mcp',
    repoUrl: 'https://github.com/touched-page/mcp',
  };
}
