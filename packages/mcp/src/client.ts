import type {
  ArticleDetailPayload,
  DraftPostInput,
  FeedResponsePayload,
  ManageTopicInput,
  SaveWorkReviewInput,
  SpaceSnapshot,
  TouchedClientConfig,
  WorkDetailPayload,
  WorkReviewSort,
  WorkSearchItem,
} from './types.js';

export class TouchedApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'TouchedApiError';
  }
}

function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return 'https://touched.page';
  return trimmed;
}

export class TouchedApiClient {
  readonly baseUrl: string;
  readonly publicOrigin: string;
  readonly hasApiKey: boolean;
  private readonly apiKey?: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  readonly publicFetchImpl?: typeof fetch;
  readonly dnsLookup?: (hostname: string) => Promise<Array<{ address: string }>>;

  constructor(config: TouchedClientConfig) {
    this.baseUrl = normalizeBaseUrl(config.baseUrl);
    this.publicOrigin = normalizeBaseUrl(config.publicOrigin || config.baseUrl);
    this.apiKey = config.apiKey?.trim() || undefined;
    this.hasApiKey = Boolean(this.apiKey);
    this.fetchImpl = config.fetchImpl ?? globalThis.fetch;
    this.timeoutMs = config.timeoutMs ?? 10_000;
    this.publicFetchImpl = config.publicFetchImpl;
    this.dnsLookup = config.dnsLookup;
  }

  workUrl(workId: string): string {
    return `${this.publicOrigin}/works/${encodeURIComponent(workId)}`;
  }

  topicUrl(topicId: string): string {
    return `${this.publicOrigin}/t/${encodeURIComponent(topicId)}`;
  }

  postUrl(postId: string): string {
    return `${this.publicOrigin}/articles/${encodeURIComponent(postId)}`;
  }

  private async requestJson<T>(
    path: string,
    opts: { method?: string; body?: unknown; requireAuth?: boolean } = {},
  ): Promise<T> {
    if (opts.requireAuth && !this.apiKey) {
      throw new TouchedApiError(401, 'TOUCHED_API_KEY is required for this tool');
    }
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`;
    }
    let bodyStr: string | undefined;
    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      bodyStr = JSON.stringify(opts.body);
    }

    const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: bodyStr,
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    const rawText = await res.text();
    let parsed: Record<string, unknown> | null = null;
    if (rawText) {
      try {
        const json: unknown = JSON.parse(rawText);
        if (json && typeof json === 'object' && !Array.isArray(json)) {
          parsed = json as Record<string, unknown>;
        }
      } catch (error) {
        if (res.ok) {
          throw new TouchedApiError(res.status, `Invalid JSON response from ${path}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    }

    if (!res.ok) {
      const msg = String(parsed?.errmsg || parsed?.message || parsed?.error || `HTTP ${res.status}`);
      const code = typeof parsed?.error === 'string' ? parsed.error : undefined;
      throw new TouchedApiError(res.status, msg, code);
    }

    return (parsed ?? {}) as T;
  }

  async getMySpace(): Promise<SpaceSnapshot> {
    return this.requestJson<SpaceSnapshot>('/api/me/space', { requireAuth: true });
  }

  async searchWorks(params: { q: string; category?: string; limit?: number }): Promise<{ works: WorkSearchItem[] }> {
    const qs = new URLSearchParams();
    qs.set('q', params.q);
    if (params.category) qs.set('category', params.category);
    if (params.limit) qs.set('limit', String(params.limit));
    return this.requestJson<{ works: WorkSearchItem[] }>(`/api/works/search?${qs.toString()}`);
  }

  async getWorkReviews(params: {
    workId: string;
    sort?: WorkReviewSort;
    tier?: number;
  }): Promise<WorkDetailPayload> {
    const qs = new URLSearchParams();
    qs.set('langs', 'all');
    if (params.sort) qs.set('sort', params.sort);
    if (params.tier !== undefined) qs.set('tier', String(params.tier));
    return this.requestJson<WorkDetailPayload>(
      `/api/works/${encodeURIComponent(params.workId)}?${qs.toString()}`,
    );
  }

  async getFeed(params: {
    tab?: 'recommended' | 'following';
    kind?: 'all' | 'reviews' | 'posts';
    limit?: number;
  }): Promise<FeedResponsePayload> {
    const qs = new URLSearchParams();
    if (params.tab) qs.set('tab', params.tab);
    if (params.kind) qs.set('kind', params.kind);
    if (params.limit) qs.set('limit', String(params.limit));
    return this.requestJson<FeedResponsePayload>(`/api/discover/feed?${qs.toString()}`);
  }

  async getArticle(idOrSlug: string): Promise<ArticleDetailPayload> {
    return this.requestJson<ArticleDetailPayload>(`/api/articles/${encodeURIComponent(idOrSlug)}`);
  }

  async saveWorkReview(input: SaveWorkReviewInput): Promise<Record<string, unknown>> {
    const payload: Record<string, unknown> = {
      workId: input.workId,
    };
    if (input.rating !== undefined) payload.rating = input.rating;
    if (input.systemList !== undefined) payload.systemList = input.systemList;
    if (input.statusText !== undefined) payload.statusText = input.statusText;
    if (input.summaryNote !== undefined) payload.note = input.summaryNote;
    if (input.tags !== undefined) payload.tags = input.tags;
    if (input.topicIds !== undefined) payload.topicIds = input.topicIds;
    if (input.visibility !== undefined) payload.visibility = input.visibility;

    return this.requestJson<Record<string, unknown>>('/api/marks', {
      method: 'POST',
      body: payload,
      requireAuth: true,
    });
  }

  async manageTopic(input: ManageTopicInput): Promise<Record<string, unknown>> {
    let topicResult: Record<string, unknown> | undefined;
    let targetTopicId = input.topicId?.trim();

    if (!targetTopicId) {
      if (!input.title?.trim()) {
        throw new TouchedApiError(400, 'title is required when creating a new topic');
      }
      topicResult = await this.requestJson<Record<string, unknown>>('/api/topics', {
        method: 'POST',
        body: {
          title: input.title.trim(),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
        },
        requireAuth: true,
      });
      const created = topicResult.topic as Record<string, unknown> | undefined;
      targetTopicId = String(created?.slug || created?.id || '');
    } else if (input.title !== undefined || input.description !== undefined || input.visibility !== undefined) {
      topicResult = await this.requestJson<Record<string, unknown>>(
        `/api/topics/${encodeURIComponent(targetTopicId)}`,
        {
          method: 'PATCH',
          body: {
            ...(input.title !== undefined ? { title: input.title.trim() } : {}),
            ...(input.description !== undefined ? { description: input.description } : {}),
            ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
          },
          requireAuth: true,
        },
      );
    }

    let itemResult: Record<string, unknown> | undefined;
    if (targetTopicId && input.workId?.trim()) {
      if (input.removeWork) {
        itemResult = await this.requestJson<Record<string, unknown>>(
          `/api/topics/${encodeURIComponent(targetTopicId)}/items/${encodeURIComponent(input.workId.trim())}`,
          { method: 'DELETE', requireAuth: true },
        );
      } else {
        itemResult = await this.requestJson<Record<string, unknown>>(
          `/api/topics/${encodeURIComponent(targetTopicId)}/items`,
          {
            method: 'POST',
            body: {
              workId: input.workId.trim(),
              ...(input.topicScore !== undefined ? { topicScore: input.topicScore } : {}),
              ...(input.contextNote !== undefined ? { contextNote: input.contextNote } : {}),
            },
            requireAuth: true,
          },
        );
      }
    }

    return {
      topicId: targetTopicId,
      ...(topicResult ? { topic: topicResult.topic ?? topicResult } : {}),
      ...(itemResult ? { item: itemResult.item ?? itemResult } : {}),
    };
  }

  async createDraftPost(input: DraftPostInput): Promise<Record<string, unknown>> {
    return this.requestJson<Record<string, unknown>>('/api/articles', {
      method: 'POST',
      body: {
        title: input.title.trim(),
        contentMarkdown: input.contentMarkdown,
        ...(input.summary !== undefined ? { summary: input.summary } : {}),
        ...(input.workIds?.length ? { workIds: input.workIds } : {}),
        displayMode: input.displayMode ?? 'full_text',
        allowComments: input.allowComments ?? true,
        isNsfw: input.isNsfw === true,
        ...(input.language ? { language: input.language } : {}),
        // Hard safety invariant: MCP drafts are ALWAYS created private for human review.
        visibility: 'private',
      },
      requireAuth: true,
    });
  }
}
