import type {
  DemoWork,
  DiscoverFeedEntry,
  DiscoverFeedKind,
  DiscoverFeedTab,
  DiscoverViewerWorkState,
  NsfwDisplayMode,
} from '@touched/web';

export const DEFAULT_CLOUD_API_URL = 'https://touched.page';

const MAX_URL_LENGTH = 2048;
const MAX_KEY_LENGTH = 256;
const CLOUD_API_KEY_RE = /^tp_live_[A-Za-z0-9_-]{4,248}$/;
const DEFAULT_SYNC_TIMEOUT_MS = 20_000;
const DEFAULT_DISCOVER_TIMEOUT_MS = 12_000;
const DEFAULT_MAX_SYNC_BYTES = 12 * 1024 * 1024;
const DEFAULT_MAX_DISCOVER_BYTES = 3 * 1024 * 1024;

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; code: string; message: string };

export interface InitialCloudConfig {
  cloudApiUrl: string | null;
  cloudApiKey: string | null;
}

export interface CloudSyncPushSummary {
  works: number;
  states: number;
  skippedStates: number;
  topics: number;
  articles: number;
  skippedArticles: number;
  profileUpdated: boolean;
}

export interface CloudSyncPushResponse {
  ok: true;
  syncedAt: string;
  summary: CloudSyncPushSummary;
  workPublicIds: Record<string, string>;
}

export interface CloudSyncPullWork {
  publicId: string;
  primaryTitle: string;
  isNsfw?: boolean;
  titlesI18n?: Record<string, string[]>;
  category: string;
  subtype?: string | null;
  creator?: string | null;
  releaseYear?: number | null;
  coverUrl?: string | null;
  backdropUrl?: string | null;
  sourceRefs?: Array<{
    namespace: string;
    externalId: string;
    canonicalUrl?: string | null;
    extractedTitle?: string | null;
    label?: string | null;
  }>;
}

export interface CloudSyncPullResponse {
  format: string;
  syncedAt: string;
  since: string | null;
  profile?: {
    handle?: string;
    displayName?: string;
    bio?: string | null;
    avatarUrl?: string | null;
    blogUrl?: string | null;
    blogUrlPublic?: boolean;
    tierLabels?: Record<string, unknown> | null;
    personalizationEnabled?: boolean;
    nsfwMode?: NsfwDisplayMode;
    updatedAt?: string | null;
  };
  works: CloudSyncPullWork[];
  states: unknown[];
  topics: unknown[];
  tags: unknown[];
  articles: unknown[];
}

export interface CloudDiscoverResponse {
  items: DiscoverFeedEntry[];
  works: Record<string, DemoWork>;
  avatars: Record<string, string>;
  viewerStatesByWorkId: Record<string, DiscoverViewerWorkState>;
  nextCursor: string | null;
  hasMore: boolean;
  feedMode: 'recommended_personalized' | 'recommended_public' | 'following';
  personalized: boolean;
  nsfwMode: NsfwDisplayMode;
  viewerHandle: string;
}

export interface CloudDiscoverQuery {
  tab?: DiscoverFeedTab;
  kind?: DiscoverFeedKind;
  lang?: string;
  cursor?: string | null;
  exclude?: string[];
  limit?: number;
  personalized?: boolean;
}

export type CloudFetchResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; code: string; message: string; retryAfterSec?: number };

export function normalizeCloudApiUrl(
  raw?: string | null,
  opts: { allowDefault?: boolean } = {},
): ValidationResult<string> {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    if (opts.allowDefault) return { ok: true, value: DEFAULT_CLOUD_API_URL };
    return { ok: false, code: 'invalid_cloud_url', message: '请输入有效的云端服务器地址。' };
  }
  if (trimmed.length > MAX_URL_LENGTH || /[\u0000-\u001F\u007F]/.test(trimmed)) {
    return { ok: false, code: 'invalid_cloud_url', message: '云端地址格式无效。' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch (error) {
    console.warn('[personal-node/cloud] Invalid cloud URL syntax:', error);
    return { ok: false, code: 'invalid_cloud_url', message: '云端地址需以 https:// 或 http:// 开头。' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, code: 'invalid_cloud_url', message: '仅支持 https:// 或 http:// 协议。' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, code: 'invalid_cloud_url', message: '云端地址不能包含内嵌账号或密码。' };
  }
  if (parsed.search || parsed.hash) {
    return { ok: false, code: 'invalid_cloud_url', message: '云端地址不能包含查询参数或锚点。' };
  }
  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  return { ok: true, value: `${parsed.origin}${cleanPath}` };
}

export function validateCloudApiKey(raw?: string | null): ValidationResult<string> {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return { ok: false, code: 'invalid_cloud_key', message: '请输入云端 API 密钥（tp_live_...）。' };
  }
  if (trimmed.length > MAX_KEY_LENGTH || !CLOUD_API_KEY_RE.test(trimmed)) {
    return { ok: false, code: 'invalid_cloud_key', message: 'API 密钥格式应为 tp_live_ 开头的有效密钥。' };
  }
  return { ok: true, value: trimmed };
}

export function resolveInitialCloudConfig(options: {
  cloudApiUrl?: string;
  cloudApiKey?: string;
}): InitialCloudConfig {
  const rawUrl = options.cloudApiUrl?.trim();
  const rawKey = options.cloudApiKey?.trim();
  if (!rawKey) {
    if (!rawUrl) return { cloudApiUrl: null, cloudApiKey: null };
    const checkedUrl = normalizeCloudApiUrl(rawUrl, { allowDefault: false });
    if (!checkedUrl.ok) throw new Error(`CLOUD_API_URL is invalid: ${checkedUrl.code}`);
    return { cloudApiUrl: checkedUrl.value, cloudApiKey: null };
  }
  const checkedKey = validateCloudApiKey(rawKey);
  if (!checkedKey.ok) throw new Error(`CLOUD_API_KEY is invalid: ${checkedKey.code}`);
  const checkedUrl = normalizeCloudApiUrl(rawUrl, { allowDefault: true });
  if (!checkedUrl.ok) throw new Error(`CLOUD_API_URL is invalid: ${checkedUrl.code}`);
  return { cloudApiUrl: checkedUrl.value, cloudApiKey: checkedKey.value };
}

export function maskApiKey(key?: string | null): string {
  const trimmed = (key ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.length >= 14) {
    return `tp_live_••••${trimmed.slice(-4)}`;
  }
  return 'tp_live_••••';
}

export function redactSecret(input: string, secret?: string | null): string {
  if (!input || !secret) return input;
  return input.split(secret).join('[redacted]');
}

async function readResponseTextBounded(res: Response, maxBytes: number): Promise<string | null> {
  const declared = Number(res.headers.get('content-length') || 0);
  if (Number.isFinite(declared) && declared > maxBytes) return null;
  if (!res.body || typeof res.body.getReader !== 'function') {
    const text = await res.text();
    return Buffer.byteLength(text, 'utf8') <= maxBytes ? text : null;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(err => {
          console.warn('[personal-node/cloud] Failed to cancel oversized stream:', err);
        });
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks.map(chunk => Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength))).toString(
    'utf8',
  );
}

export async function cloudFetchJson<T>(opts: {
  baseUrl: string;
  path: string;
  method: 'GET' | 'POST';
  apiKey: string;
  body?: unknown;
  timeoutMs?: number;
  maxBytes?: number;
  fetchImpl?: typeof fetch;
}): Promise<CloudFetchResult<T>> {
  const checkedUrl = normalizeCloudApiUrl(opts.baseUrl, { allowDefault: false });
  if (!checkedUrl.ok) {
    return { ok: false, status: 400, code: checkedUrl.code, message: checkedUrl.message };
  }
  const checkedKey = validateCloudApiKey(opts.apiKey);
  if (!checkedKey.ok) {
    return { ok: false, status: 400, code: checkedKey.code, message: checkedKey.message };
  }
  if (!opts.path.startsWith('/api/')) {
    return { ok: false, status: 400, code: 'invalid_cloud_path', message: '不允许的云端接口路径。' };
  }

  const baseParsed = new URL(checkedUrl.value);
  const fullUrl = `${checkedUrl.value}${opts.path}`;
  let targetParsed: URL;
  try {
    targetParsed = new URL(fullUrl);
  } catch (error) {
    console.warn('[personal-node/cloud] Failed to build cloud URL:', error);
    return { ok: false, status: 400, code: 'invalid_cloud_url', message: '云端地址无效。' };
  }
  if (targetParsed.origin !== baseParsed.origin) {
    return { ok: false, status: 400, code: 'invalid_cloud_origin', message: '云端请求目标与配置源站不一致。' };
  }

  const fetchImpl = opts.fetchImpl ?? fetch;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_DISCOVER_TIMEOUT_MS;
  const maxBytes = opts.maxBytes ?? DEFAULT_MAX_DISCOVER_BYTES;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${checkedKey.value}`,
    Accept: 'application/json',
  };
  let serializedBody: string | undefined;
  if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    serializedBody = JSON.stringify(opts.body);
  }

  let res: Response;
  try {
    res = await fetchImpl(targetParsed.toString(), {
      method: opts.method,
      headers,
      body: serializedBody,
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const safeErr = redactSecret(error instanceof Error ? error.message : String(error), checkedKey.value);
    console.warn('[personal-node/cloud] Upstream fetch failed:', safeErr);
    return {
      ok: false,
      status: 502,
      code: 'cloud_network_error',
      message: '无法连接云端服务器，请检查网络或云端地址。',
    };
  }

  if (res.type === 'opaqueredirect' || (res.status >= 300 && res.status < 400)) {
    return {
      ok: false,
      status: 502,
      code: 'cloud_unexpected_redirect',
      message: '云端返回了意外的重定向，为保护密钥已中止请求。',
    };
  }

  const text = await readResponseTextBounded(res, maxBytes).catch(error => {
    const safeErr = redactSecret(error instanceof Error ? error.message : String(error), checkedKey.value);
    console.warn('[personal-node/cloud] Failed reading upstream response:', safeErr);
    return null;
  });
  if (text === null) {
    return {
      ok: false,
      status: 502,
      code: 'cloud_response_too_large',
      message: '云端响应超出安全大小限制。',
    };
  }

  let parsedBody: unknown = null;
  if (text.trim()) {
    try {
      parsedBody = JSON.parse(text);
    } catch (error) {
      console.warn('[personal-node/cloud] Upstream returned non-JSON payload:', res.status, error);
      return {
        ok: false,
        status: 502,
        code: 'cloud_invalid_response',
        message: '云端返回了无法解析的响应格式。',
      };
    }
  }

  if (!res.ok) {
    const retryHeader = Number(res.headers.get('retry-after') || 0);
    const retryAfterSec = Number.isFinite(retryHeader) && retryHeader > 0 ? Math.ceil(retryHeader) : undefined;
    if (res.status === 401) {
      return { ok: false, status: 401, code: 'cloud_unauthorized', message: '云端 API 密钥无效或已吊销。' };
    }
    if (res.status === 403) {
      return {
        ok: false,
        status: 403,
        code: 'cloud_forbidden',
        message: 'API 密钥权限不足，请确保包含 read:self 与 mark:write 权限。',
      };
    }
    if (res.status === 429) {
      return {
        ok: false,
        status: 429,
        code: 'cloud_rate_limited',
        message: retryAfterSec ? `云端请求过于频繁，请 ${retryAfterSec} 秒后再试。` : '云端请求过于频繁，请稍后再试。',
        retryAfterSec,
      };
    }
    return {
      ok: false,
      status: res.status >= 400 && res.status < 600 ? res.status : 502,
      code: 'cloud_upstream_error',
      message: `云端服务返回错误（HTTP ${res.status}）。`,
    };
  }

  if (!parsedBody || typeof parsedBody !== 'object') {
    return {
      ok: false,
      status: 502,
      code: 'cloud_invalid_response',
      message: '云端返回数据为空或结构异常。',
    };
  }

  return { ok: true, status: res.status, data: parsedBody as T };
}

export async function pushSyncToCloud(opts: {
  baseUrl: string;
  apiKey: string;
  payload: unknown;
  fetchImpl?: typeof fetch;
}): Promise<CloudFetchResult<CloudSyncPushResponse>> {
  const res = await cloudFetchJson<CloudSyncPushResponse>({
    baseUrl: opts.baseUrl,
    path: '/api/me/sync/push',
    method: 'POST',
    apiKey: opts.apiKey,
    body: opts.payload,
    timeoutMs: DEFAULT_SYNC_TIMEOUT_MS,
    maxBytes: DEFAULT_MAX_SYNC_BYTES,
    fetchImpl: opts.fetchImpl,
  });
  if (!res.ok) return res;
  const data = res.data as Partial<CloudSyncPushResponse>;
  if (data.ok !== true || typeof data.syncedAt !== 'string' || !data.summary || typeof data.workPublicIds !== 'object') {
    return {
      ok: false,
      status: 502,
      code: 'cloud_invalid_response',
      message: '云端推送返回格式异常。',
    };
  }
  return { ok: true, status: res.status, data: data as CloudSyncPushResponse };
}

export async function pullSyncFromCloud(opts: {
  baseUrl: string;
  apiKey: string;
  since?: string | null;
  fetchImpl?: typeof fetch;
}): Promise<CloudFetchResult<CloudSyncPullResponse>> {
  const params = new URLSearchParams();
  if (opts.since?.trim()) params.set('since', opts.since.trim());
  const qs = params.toString();
  const res = await cloudFetchJson<CloudSyncPullResponse>({
    baseUrl: opts.baseUrl,
    path: `/api/me/sync/pull${qs ? `?${qs}` : ''}`,
    method: 'GET',
    apiKey: opts.apiKey,
    timeoutMs: DEFAULT_SYNC_TIMEOUT_MS,
    maxBytes: DEFAULT_MAX_SYNC_BYTES,
    fetchImpl: opts.fetchImpl,
  });
  if (!res.ok) return res;
  const data = res.data as Partial<CloudSyncPullResponse>;
  if (typeof data.syncedAt !== 'string' || !Array.isArray(data.works) || !Array.isArray(data.states)) {
    return {
      ok: false,
      status: 502,
      code: 'cloud_invalid_response',
      message: '云端拉取返回格式异常。',
    };
  }
  return { ok: true, status: res.status, data: data as CloudSyncPullResponse };
}

export async function fetchCloudDiscoverFeed(opts: {
  baseUrl: string;
  apiKey: string;
  query?: CloudDiscoverQuery;
  fetchImpl?: typeof fetch;
}): Promise<CloudFetchResult<CloudDiscoverResponse>> {
  const params = new URLSearchParams();
  const q = opts.query ?? {};
  if (q.tab) params.set('tab', q.tab);
  if (q.kind) params.set('kind', q.kind);
  if (q.lang) params.set('lang', q.lang);
  if (q.cursor) params.set('cursor', q.cursor);
  if (q.exclude && q.exclude.length > 0) params.set('exclude', q.exclude.slice(0, 300).join(','));
  if (typeof q.limit === 'number' && Number.isFinite(q.limit)) params.set('limit', String(q.limit));
  if (typeof q.personalized === 'boolean') params.set('personalized', q.personalized ? '1' : '0');
  const qs = params.toString();
  const res = await cloudFetchJson<CloudDiscoverResponse>({
    baseUrl: opts.baseUrl,
    path: `/api/me/cloud-discover${qs ? `?${qs}` : ''}`,
    method: 'GET',
    apiKey: opts.apiKey,
    timeoutMs: DEFAULT_DISCOVER_TIMEOUT_MS,
    maxBytes: DEFAULT_MAX_DISCOVER_BYTES,
    fetchImpl: opts.fetchImpl,
  });
  if (!res.ok) return res;
  const data = res.data as Partial<CloudDiscoverResponse>;
  if (!Array.isArray(data.items) || !data.works || typeof data.works !== 'object') {
    return {
      ok: false,
      status: 502,
      code: 'cloud_invalid_response',
      message: '云端推荐流返回格式异常。',
    };
  }
  return {
    ok: true,
    status: res.status,
    data: {
      items: data.items,
      works: data.works,
      avatars: data.avatars && typeof data.avatars === 'object' ? data.avatars : {},
      viewerStatesByWorkId:
        data.viewerStatesByWorkId && typeof data.viewerStatesByWorkId === 'object' ? data.viewerStatesByWorkId : {},
      nextCursor: typeof data.nextCursor === 'string' && data.nextCursor ? data.nextCursor : null,
      hasMore: Boolean(data.hasMore),
      feedMode:
        data.feedMode === 'following' || data.feedMode === 'recommended_public'
          ? data.feedMode
          : 'recommended_personalized',
      personalized: Boolean(data.personalized),
      nsfwMode: data.nsfwMode === 'hide' || data.nsfwMode === 'show' ? data.nsfwMode : 'blur',
      viewerHandle: typeof data.viewerHandle === 'string' ? data.viewerHandle : '',
    },
  };
}
