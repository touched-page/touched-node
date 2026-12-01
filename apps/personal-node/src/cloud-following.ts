import {
  sanitizeFollowedDirectNodes,
  type FollowedDirectNode,
  type FollowingJsonPayloadV1,
} from '@touched/web';
import { cloudFetchJson, type CloudFetchResult } from './cloud-client.js';

const FOLLOWING_TIMEOUT_MS = 10_000;
const FOLLOWING_MAX_BYTES = 2 * 1024 * 1024;

export async function fetchCloudFollowingDirectNodes(opts: {
  baseUrl: string;
  apiKey: string;
  fetchImpl?: typeof fetch;
}): Promise<CloudFetchResult<FollowedDirectNode[]>> {
  const res = await cloudFetchJson<FollowingJsonPayloadV1>({
    baseUrl: opts.baseUrl,
    path: '/api/me/following.json',
    method: 'GET',
    apiKey: opts.apiKey,
    timeoutMs: FOLLOWING_TIMEOUT_MS,
    maxBytes: FOLLOWING_MAX_BYTES,
    fetchImpl: opts.fetchImpl,
  });
  if (!res.ok) return res;
  const list = Array.isArray(res.data?.following) ? res.data.following : [];
  const peers = sanitizeFollowedDirectNodes(
    list
      .filter(item => Boolean(item && typeof item.nodeUrl === 'string' && item.nodeUrl.trim()))
      .map(item => ({
        handle: item.handle,
        displayName: item.displayName,
        nodeUrl: item.nodeUrl,
      })),
  );
  return { ok: true, status: res.status, data: peers };
}
