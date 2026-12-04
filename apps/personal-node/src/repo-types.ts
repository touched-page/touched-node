import { TOUCHED_SYSTEM_LISTS, type TouchedSystemList } from '@touched/shared/protocol';
import {
  getSystemList,
  isAdultNamespace,
  isQualifyingReviewState,
  normalizeIsoTimestamp,
  normalizeNsfwMode,
  normalizeTopicVisibility,
  parseSourceShorthand,
  sanitizeFollowedDirectNodes,
  type CustomTierLabels,
  type DemoArticle,
  type DemoFootprint,
  type DemoSourceRef,
  type DemoTopic,
  type DemoUserState,
  type DemoUserStudy,
  type DemoWork,
  type FollowedDirectNode,
  type NsfwDisplayMode,
  type WorkCategory,
} from '@touched/web';

export interface NodeConfigRow extends Record<string, unknown> {
  id: string;
  handle: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  blog_url: string;
  blog_url_public: boolean;
  site_title: string | null;
  preferred_language: string;
  tier_labels_json: string | null;
  personalization_enabled: boolean;
  nsfw_mode: string;
  default_work_visibility?: string | null;
  cloud_api_url: string | null;
  cloud_api_key: string | null;
  cloud_handle: string | null;
  node_url?: string | null;
  node_url_public?: boolean | null;
  followed_nodes_json?: string | null;
  last_synced_at: string | null;
  updated_at: string;
}

export interface WorkRow extends Record<string, unknown> {
  id: string;
  public_id: string;
  primary_title: string;
  titles_i18n_json: string;
  category: string;
  subtype: string | null;
  creator: string | null;
  release_year: number | null;
  cover_url: string | null;
  backdrop_url: string | null;
  is_nsfw: boolean;
  cloud_public_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface SourceRefRow extends Record<string, unknown> {
  id: string;
  work_id: string;
  namespace: string;
  external_id: string;
  canonical_url: string;
  label: string;
  extracted_title: string | null;
  created_at: string;
}

export interface WorkStateRow extends Record<string, unknown> {
  id: string;
  work_id: string;
  primary_source_ref_id: string | null;
  system_list: string;
  rating: number | null;
  status_text: string;
  summary_note: string;
  tags_json: string;
  tier_order: number;
  sort_title: string | null;
  custom_title?: string | null;
  custom_category?: string | null;
  custom_subtype?: string | null;
  custom_creator?: string | null;
  custom_release_year?: number | null;
  custom_nsfw?: boolean | null;
  custom_cover_url: string | null;
  custom_backdrop_url: string | null;
  language: string;
  visibility: string;
  allow_comments: boolean;
  reconsume_count: number;
  updated_at: string;
}

export interface TopicRow extends Record<string, unknown> {
  id: string;
  slug: string | null;
  title: string;
  description: string;
  tier_labels_json: string | null;
  visibility: string;
  allow_comments: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TopicItemRow extends Record<string, unknown> {
  id: string;
  topic_id: string;
  work_id: string;
  context_note: string;
  topic_score: number | null;
  position: number;
  created_at: string;
}

export interface ArticleRow extends Record<string, unknown> {
  id: string;
  slug: string | null;
  title: string;
  summary: string;
  content_markdown: string;
  display_mode: string;
  language: string;
  visibility: string;
  allow_comments: boolean;
  original_url: string | null;
  is_nsfw: boolean;
  reading_minutes: number;
  published_at: string;
  updated_at: string;
}

export interface ArticleWorkRow extends Record<string, unknown> {
  article_id: string;
  work_id: string;
  position: number;
}

export interface OwnerConfig {
  handle: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  blogUrl: string;
  blogUrlPublic: boolean;
  siteTitle: string | null;
  preferredLanguage: string;
  tierLabels?: CustomTierLabels;
  personalizationEnabled: boolean;
  nsfwMode: NsfwDisplayMode;
  defaultWorkVisibility: 'public' | 'private';
  cloudApiUrl: string | null;
  cloudApiKey: string | null;
  cloudHandle: string | null;
  nodeUrl: string;
  nodeUrlPublic: boolean;
  followedNodes: FollowedDirectNode[];
  lastSyncedAt: string | null;
  updatedAt: string;
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn('[personal-node] JSON column parse fallback:', error);
    return fallback;
  }
}

export function normalizeCategory(value?: string | null): WorkCategory {
  if (value === 'book' || value === 'screen' || value === 'game' || value === 'audio') return value;
  return 'other';
}

export function normalizeLanguage(value?: string | null): 'zh' | 'ja' | 'ko' | 'en' {
  const lower = (value || 'zh').toLowerCase();
  if (lower.startsWith('ja')) return 'ja';
  if (lower.startsWith('ko')) return 'ko';
  if (lower.startsWith('en')) return 'en';
  return 'zh';
}

const VALID_SYSTEM_LIST_SET = new Set<string>(TOUCHED_SYSTEM_LISTS);

export function normalizeSystemList(value?: string | null): TouchedSystemList {
  if (value && VALID_SYSTEM_LIST_SET.has(value)) {
    return value as TouchedSystemList;
  }
  return 'ready';
}

export function canonicalUrlForSource(namespace: string, externalId: string, workPublicId: string): string {
  const shorthand = parseSourceShorthand(`${namespace}:${externalId}`);
  if (shorthand?.canonicalUrl) return shorthand.canonicalUrl;
  return `https://touched.page/works/${encodeURIComponent(workPublicId)}`;
}

export function mapOwnerConfig(row: NodeConfigRow): OwnerConfig {
  const rawTiers = safeJsonParse<CustomTierLabels | null>(row.tier_labels_json, null);
  return {
    handle: row.handle,
    displayName: row.display_name || row.handle,
    bio: row.bio || '',
    avatarUrl: row.avatar_url || null,
    blogUrl: row.blog_url || '',
    blogUrlPublic: Boolean(row.blog_url_public),
    siteTitle: row.site_title || null,
    preferredLanguage: row.preferred_language || 'zh',
    tierLabels: rawTiers && Object.keys(rawTiers).length > 0 ? rawTiers : undefined,
    personalizationEnabled: row.personalization_enabled !== false,
    nsfwMode: normalizeNsfwMode(row.nsfw_mode),
    defaultWorkVisibility: row.default_work_visibility === 'private' ? 'private' : 'public',
    cloudApiUrl: row.cloud_api_url || null,
    cloudApiKey: row.cloud_api_key || null,
    cloudHandle: row.cloud_handle || null,
    nodeUrl: row.node_url || '',
    nodeUrlPublic: Boolean(row.node_url_public),
    followedNodes: sanitizeFollowedDirectNodes(safeJsonParse<unknown>(row.followed_nodes_json, [])),
    lastSyncedAt: row.last_synced_at || null,
    updatedAt: normalizeIsoTimestamp(row.updated_at),
  };
}

export function mapSourceRef(row: SourceRefRow, workPublicId: string): DemoSourceRef {
  return {
    id: row.id,
    workId: workPublicId,
    namespace: row.namespace as DemoSourceRef['namespace'],
    label: row.label || row.namespace,
    externalId: row.external_id,
    canonicalUrl: row.canonical_url,
    extractedTitle: row.extracted_title || '',
  };
}

export function mapWork(
  row: WorkRow,
  refs: SourceRefRow[],
  state?: WorkStateRow,
  articles: DemoArticle[] = [],
  impressions: DemoFootprint[] = [],
): DemoWork {
  const mappedRefs = refs.map(r => mapSourceRef(r, row.public_id));
  const titlesI18n = safeJsonParse<Record<string, string[]>>(row.titles_i18n_json, {});
  const isNsfw = Boolean(row.is_nsfw) || mappedRefs.some(r => isAdultNamespace(r.namespace));
  const rating = state?.rating && state.rating >= 1 && state.rating <= 5 ? state.rating : undefined;
  return {
    id: row.public_id,
    primaryTitle: row.primary_title,
    titlesI18n,
    category: normalizeCategory(row.category),
    subtype: row.subtype || '',
    releaseYear: row.release_year ?? 0,
    creatorText: row.creator || '',
    coverUrl: row.cover_url || undefined,
    backdropUrl: row.backdrop_url || undefined,
    isNsfw,
    ratingAverage: rating ? String(rating) : '',
    ratingCount: rating ? 1 : 0,
    sourceRefs: mappedRefs,
    topicTags: [],
    impressions,
    articles,
  };
}

export function mapUserState(row: WorkStateRow, work: DemoWork, primaryRef?: DemoSourceRef): DemoUserState {
  const sys = normalizeSystemList(row.system_list);
  const rating =
    sys === 'ready' || sys === 'archive'
      ? undefined
      : row.rating && row.rating >= 1 && row.rating <= 5
        ? row.rating
        : /^[1-5]$/.test(sys)
          ? Number(sys)
          : undefined;
  return {
    id: row.id,
    workId: work.id,
    workTitle: work.primaryTitle,
    category: work.category,
    subtype: work.subtype || undefined,
    systemList: sys,
    rating,
    status: row.status_text || '',
    statusText: row.status_text || '',
    partContext: row.status_text || '',
    summaryNote: row.summary_note || '',
    tags: safeJsonParse<string[]>(row.tags_json, []),
    tierOrder: row.tier_order ?? 0,
    sortTitle: row.sort_title || undefined,
    customTitle: row.custom_title || undefined,
    customCategory: row.custom_category ? normalizeCategory(row.custom_category) : undefined,
    customSubtype: row.custom_subtype || undefined,
    customCreator: row.custom_creator || undefined,
    customReleaseYear: typeof row.custom_release_year === 'number' ? row.custom_release_year : null,
    customNsfw: typeof row.custom_nsfw === 'boolean' ? row.custom_nsfw : null,
    customCoverUrl: row.custom_cover_url || undefined,
    customBackdropUrl: row.custom_backdrop_url || undefined,
    language: normalizeLanguage(row.language),
    visibility: row.visibility === 'private' ? 'private' : 'public',
    allowComments: Boolean(row.allow_comments),
    reconsumeCount: row.reconsume_count ?? 0,
    workUrl: primaryRef?.canonicalUrl || work.sourceRefs[0]?.canonicalUrl || `/works/${work.id}`,
    discussUrl: `/works/${work.id}`,
    updatedAt: normalizeIsoTimestamp(row.updated_at),
    comments: [],
  };
}

export function stateToFootprint(state: DemoUserState, owner: OwnerConfig, work: DemoWork): DemoFootprint {
  const ref: DemoSourceRef = work.sourceRefs[0] ?? {
    id: `sr-${work.id}`,
    workId: work.id,
    namespace: 'web',
    label: 'Web',
    externalId: work.id,
    canonicalUrl: state.workUrl || `/works/${work.id}`,
    extractedTitle: work.primaryTitle,
  };
  return {
    id: state.id,
    workId: work.id,
    workTitle: work.primaryTitle,
    category: work.category,
    userHandle: owner.handle,
    userName: owner.displayName,
    sourceRef: ref,
    statusAtLog: state.statusText || state.status || '',
    ratingAtLog: state.rating,
    content: (state.summaryNote || '').trim(),
    partProgressText: state.statusText || undefined,
    language: state.language || normalizeLanguage(owner.preferredLanguage),
    visibility: state.visibility === 'private' ? 'private' : 'public',
    allowComments: false,
    createdAt: state.updatedAt,
    comments: [],
    likeCount: 0,
    viewerLiked: false,
  };
}

export function mapArticle(
  row: ArticleRow,
  owner: OwnerConfig,
  linkedWorks: DemoWork[],
): DemoArticle {
  const primary = linkedWorks[0];
  const displayMode: DemoArticle['displayMode'] =
    row.display_mode === 'title_only' || row.display_mode === 'summary' || row.display_mode === 'full_text'
      ? row.display_mode
      : 'full_text';
  return {
    id: row.slug || row.id,
    workId: primary?.id || '',
    workIds: linkedWorks.map(w => w.id),
    workTitle: primary?.primaryTitle || '',
    userHandle: owner.handle,
    userName: owner.displayName,
    originalUrl: row.original_url || undefined,
    title: row.title,
    summary: row.summary || '',
    contentMarkdown: row.content_markdown || '',
    readingMinutes: Math.max(1, row.reading_minutes || 1),
    visibility: row.visibility === 'private' ? 'private' : 'public',
    displayMode,
    language: normalizeLanguage(row.language),
    linkSource: 'manual',
    allowComments: Boolean(row.allow_comments),
    publishedAt: normalizeIsoTimestamp(row.published_at),
    comments: [],
    likeCount: 0,
    likedByViewer: false,
    isNsfw: Boolean(row.is_nsfw),
  };
}

export function mapTopic(
  row: TopicRow,
  items: TopicItemRow[],
  workById: Map<string, DemoWork>,
  stateByWorkId: Map<string, DemoUserState>,
): DemoTopic {
  const tierLabels = safeJsonParse<CustomTierLabels | null>(row.tier_labels_json, null);
  return {
    id: row.slug || row.id,
    title: row.title,
    description: row.description || '',
    tierLabels: tierLabels && Object.keys(tierLabels).length > 0 ? tierLabels : undefined,
    visibility: normalizeTopicVisibility(row.visibility),
    items: items
      .slice()
      .sort((a, b) => a.position - b.position)
      .flatMap(item => {
        const work = workById.get(item.work_id);
        if (!work) return [];
        const st = stateByWorkId.get(item.work_id);
        return [
          {
            id: item.id,
            sortOrder: item.position,
            workId: work.id,
            workTitle: work.primaryTitle,
            category: work.category,
            globalRating: st?.rating ?? 0,
            topicScore: item.topic_score ?? 0,
            contextNote: item.context_note || '',
          },
        ];
      }),
  };
}

export function computeActiveDays(states: DemoUserState[], articles: DemoArticle[]): string[] {
  const days = new Set<string>();
  for (const st of states) {
    if (getSystemList(st) === 'archive' || !isQualifyingReviewState(st)) continue;
    const day = (st.updatedAt || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(day)) days.add(day);
  }
  for (const art of articles) {
    const day = (art.publishedAt || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(day)) days.add(day);
  }
  return [...days].sort();
}

export function buildOwnerStudy(params: {
  owner: OwnerConfig;
  states: DemoUserState[];
  footprints: DemoFootprint[];
  topics: DemoTopic[];
  articles: DemoArticle[];
}): DemoUserStudy {
  const { owner, states, footprints, topics, articles } = params;
  return {
    handle: owner.handle,
    displayName: owner.displayName,
    bio: owner.bio,
    avatarUrl: owner.avatarUrl || undefined,
    blogUrl: owner.blogUrlPublic ? owner.blogUrl : '',
    blogUrlPublic: owner.blogUrlPublic,
    publicBindings: [],
    feedUrl: `/@${encodeURIComponent(owner.handle)}/rss.xml`,
    domainVerified: false,
    snapshotGeneratedAt: new Date().toISOString(),
    preferredLanguages: [owner.preferredLanguage],
    followingHandles: [],
    states,
    footprints,
    topics,
    articles,
    tierLabels: owner.tierLabels,
  };
}
