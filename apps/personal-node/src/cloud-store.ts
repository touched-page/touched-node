import {
  normalizeNsfwMode,
  sanitizeFollowedDirectNodes,
  type CustomTierLabels,
  type FollowedDirectNode,
  type NsfwDisplayMode,
} from '@touched/web';
import { DEFAULT_CLOUD_API_URL, maskApiKey } from './cloud-client.js';

export interface CloudQueryRunner {
  query<T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<{ rows: T[] }>;
}

export interface CloudDb extends CloudQueryRunner {
  transaction<T>(fn: (tx: CloudQueryRunner) => Promise<T>): Promise<T>;
}

export interface CloudBridgeRepo {
  db: CloudDb;
  flush?: () => Promise<void>;
}

interface NodeConfigCloudRow extends Record<string, unknown> {
  handle: string;
  display_name: string;
  avatar_url: string | null;
  site_title: string | null;
  tier_labels_json: string | null;
  personalization_enabled: boolean | null;
  nsfw_mode: string | null;
  cloud_api_url: string | null;
  cloud_api_key: string | null;
  cloud_handle: string | null;
  node_url: string | null;
  node_url_public: boolean | null;
  followed_nodes_json: string | null;
  last_synced_at: string | Date | null;
}

export interface NodeCloudState {
  handle: string;
  displayName: string;
  avatarUrl?: string;
  siteTitle: string;
  tierLabels?: CustomTierLabels;
  personalizationEnabled: boolean;
  nsfwMode: NsfwDisplayMode;
  cloudApiUrl: string;
  cloudApiKey: string | null;
  cloudHandle: string | null;
  nodeUrl: string;
  nodeUrlPublic: boolean;
  followedNodes: FollowedDirectNode[];
  lastSyncedAt: string | null;
  linked: boolean;
  maskedKey: string;
}

export interface PublicCloudStatus {
  linked: boolean;
  cloudApiUrl: string;
  cloudHandle: string | null;
  nodeUrl: string;
  nodeUrlPublic: boolean;
  followedNodesCount: number;
  maskedKey: string;
  lastSyncedAt: string | null;
}

function parseTierLabelsJson(raw: unknown): CustomTierLabels | undefined {
  if (!raw) return undefined;
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    try {
      obj = JSON.parse(trimmed);
    } catch (error) {
      console.warn('[personal-node/cloud] Invalid tier_labels_json in node_config:', error);
      return undefined;
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return undefined;
  const out: CustomTierLabels = {};
  for (const key of ['5', '4', '3', '2', '1'] as const) {
    const val = (obj as Record<string, unknown>)[key];
    if (typeof val === 'string' && val.trim()) out[key] = val.trim();
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function normalizeIso(raw: string | Date | null | undefined): string | null {
  if (!raw) return null;
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw.toISOString();
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  const ms = Date.parse(trimmed);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

function parseFollowedNodesJson(raw: unknown): FollowedDirectNode[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return sanitizeFollowedDirectNodes(raw);
  if (typeof raw !== 'string') return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  try {
    return sanitizeFollowedDirectNodes(JSON.parse(trimmed));
  } catch (error) {
    console.warn('[personal-node/cloud] Invalid followed_nodes_json in node_config:', error);
    return [];
  }
}

export async function readNodeCloudState(
  db: CloudQueryRunner,
  defaultCloudApiUrl = DEFAULT_CLOUD_API_URL,
): Promise<NodeCloudState> {
  const res = await db.query<NodeConfigCloudRow>(
    `SELECT handle, display_name, avatar_url, site_title, tier_labels_json,
            personalization_enabled, nsfw_mode, cloud_api_url, cloud_api_key,
            cloud_handle, node_url, node_url_public, followed_nodes_json, last_synced_at
     FROM node_config
     WHERE id = 'owner'
     LIMIT 1`,
  );
  const row = res.rows[0];
  const storedKey = typeof row?.cloud_api_key === 'string' && row.cloud_api_key.trim()
    ? row.cloud_api_key.trim()
    : null;
  const storedUrl = typeof row?.cloud_api_url === 'string' && row.cloud_api_url.trim()
    ? row.cloud_api_url.trim()
    : defaultCloudApiUrl;
  const storedHandle = typeof row?.cloud_handle === 'string' && row.cloud_handle.trim()
    ? row.cloud_handle.trim()
    : null;
  const followedNodes = parseFollowedNodesJson(row?.followed_nodes_json);
  return {
    handle: row?.handle?.trim() || 'owner',
    displayName: row?.display_name?.trim() || row?.handle?.trim() || 'owner',
    avatarUrl: row?.avatar_url?.trim() || undefined,
    siteTitle: row?.site_title?.trim() || '',
    tierLabels: parseTierLabelsJson(row?.tier_labels_json),
    personalizationEnabled: row?.personalization_enabled !== false,
    nsfwMode: normalizeNsfwMode(row?.nsfw_mode),
    cloudApiUrl: storedUrl,
    cloudApiKey: storedKey,
    cloudHandle: storedHandle,
    nodeUrl: typeof row?.node_url === 'string' ? row.node_url.trim() : '',
    nodeUrlPublic: Boolean(row?.node_url_public),
    followedNodes,
    lastSyncedAt: normalizeIso(row?.last_synced_at),
    linked: Boolean(storedKey),
    maskedKey: maskApiKey(storedKey),
  };
}

export function toPublicCloudStatus(state: NodeCloudState): PublicCloudStatus {
  return {
    linked: state.linked,
    cloudApiUrl: state.cloudApiUrl,
    cloudHandle: state.cloudHandle,
    nodeUrl: state.nodeUrl,
    nodeUrlPublic: state.nodeUrlPublic,
    followedNodesCount: state.followedNodes.length,
    maskedKey: state.maskedKey,
    lastSyncedAt: state.lastSyncedAt,
  };
}

export async function saveNodeDirectUrl(
  db: CloudDb,
  input: { nodeUrl: string; nodeUrlPublic: boolean },
): Promise<string> {
  const nowIso = new Date().toISOString();
  await db.query(
    `UPDATE node_config
     SET node_url = $1,
         node_url_public = $2,
         updated_at = $3
     WHERE id = 'owner'`,
    [input.nodeUrl, Boolean(input.nodeUrlPublic), nowIso],
  );
  return nowIso;
}

export async function saveFollowedDirectNodes(
  db: CloudDb,
  nodes: FollowedDirectNode[],
): Promise<number> {
  const sanitized = sanitizeFollowedDirectNodes(nodes);
  await db.query(
    `UPDATE node_config
     SET followed_nodes_json = $1
     WHERE id = 'owner'`,
    [JSON.stringify(sanitized)],
  );
  return sanitized.length;
}

export async function saveCloudConnection(
  db: CloudDb,
  input: { cloudApiUrl: string; cloudApiKey: string; cloudHandle?: string | null },
): Promise<void> {
  const nowIso = new Date().toISOString();
  await db.query(
    `UPDATE node_config
     SET cloud_api_url = $1,
         cloud_api_key = $2,
         cloud_handle = COALESCE($3, cloud_handle),
         updated_at = $4
     WHERE id = 'owner'`,
    [input.cloudApiUrl, input.cloudApiKey, input.cloudHandle?.trim() || null, nowIso],
  );
}

export async function clearCloudConnection(db: CloudDb): Promise<void> {
  const nowIso = new Date().toISOString();
  await db.query(
    `UPDATE node_config
     SET cloud_api_key = NULL,
         cloud_handle = NULL,
         updated_at = $1
     WHERE id = 'owner'`,
    [nowIso],
  );
}

export async function persistSyncMetadata(
  db: CloudDb,
  input: {
    syncedAt: string;
    cloudHandle?: string | null;
    workPublicIds: Record<string, string>;
  },
): Promise<{ mappedWorks: number }> {
  const syncedAtIso = normalizeIso(input.syncedAt) ?? new Date().toISOString();
  const cleanHandle = input.cloudHandle?.trim() || null;

  return db.transaction(async tx => {
    const updatedWorkIds = new Set<string>();
    const entries = Object.entries(input.workPublicIds);
    for (const [rawKey, rawCanonical] of entries) {
      const key = rawKey.trim();
      const canonicalId = typeof rawCanonical === 'string' ? rawCanonical.trim() : '';
      if (!key || !canonicalId || canonicalId.length > 120) continue;

      const colonIdx = key.indexOf(':');
      if (colonIdx > 0) {
        const namespace = key.slice(0, colonIdx).trim();
        const externalId = key.slice(colonIdx + 1).trim();
        if (namespace && externalId) {
          const res = await tx.query<{ id: string }>(
            `UPDATE works
             SET cloud_public_id = $1
             WHERE id IN (
               SELECT work_id FROM source_refs WHERE namespace = $2 AND external_id = $3
             )
             RETURNING id`,
            [canonicalId, namespace, externalId],
          );
          for (const row of res.rows) updatedWorkIds.add(row.id);
        }
        continue;
      }

      const res = await tx.query<{ id: string }>(
        `UPDATE works
         SET cloud_public_id = $1
         WHERE public_id = $2 OR id = $2
         RETURNING id`,
        [canonicalId, key],
      );
      for (const row of res.rows) updatedWorkIds.add(row.id);
    }

    await tx.query(
      `UPDATE node_config
       SET last_synced_at = $1,
           cloud_handle = COALESCE($2, cloud_handle),
           updated_at = $1
       WHERE id = 'owner'`,
      [syncedAtIso, cleanHandle],
    );

    return { mappedWorks: updatedWorkIds.size };
  });
}

export async function readLocalCloudStats(db: CloudQueryRunner): Promise<{
  totalWorks: number;
  syncedWorks: number;
}> {
  const res = await db.query<{ total_works: number | string; synced_works: number | string }>(
    `SELECT COUNT(*) AS total_works,
            COUNT(cloud_public_id) AS synced_works
     FROM works`,
  );
  const row = res.rows[0];
  return {
    totalWorks: Number(row?.total_works ?? 0) || 0,
    syncedWorks: Number(row?.synced_works ?? 0) || 0,
  };
}
