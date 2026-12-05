export const OWNER_CONFIG_ID = 'owner' as const;

export interface SchemaQueryable {
  query<T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<{ rows: T[] }>;
}

/**
 * Single-owner schema for @touched/personal-node.
 * Intentionally excludes all multi-user platform tables.
 */
export const PERSONAL_NODE_DDL_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS node_config (
    id TEXT PRIMARY KEY DEFAULT 'owner' CHECK (id = 'owner'),
    handle TEXT NOT NULL DEFAULT 'owner',
    display_name TEXT NOT NULL DEFAULT 'owner',
    bio TEXT NOT NULL DEFAULT '',
    avatar_url TEXT,
    blog_url TEXT NOT NULL DEFAULT '',
    blog_url_public BOOLEAN NOT NULL DEFAULT FALSE,
    site_title TEXT,
    preferred_language TEXT NOT NULL DEFAULT 'zh',
    tier_labels_json TEXT,
    personalization_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    nsfw_mode TEXT NOT NULL DEFAULT 'blur',
    default_work_visibility TEXT NOT NULL DEFAULT 'public',
    cloud_api_url TEXT,
    cloud_api_key TEXT,
    cloud_handle TEXT,
    node_url TEXT NOT NULL DEFAULT '',
    node_url_public BOOLEAN NOT NULL DEFAULT FALSE,
    followed_nodes_json TEXT NOT NULL DEFAULT '[]',
    last_synced_at TEXT,
    updated_at TEXT NOT NULL DEFAULT '1970-01-01T00:00:00.000Z'
  )`,
  `CREATE TABLE IF NOT EXISTS works (
    id TEXT PRIMARY KEY,
    public_id TEXT NOT NULL UNIQUE,
    primary_title TEXT NOT NULL,
    titles_i18n_json TEXT NOT NULL DEFAULT '{}',
    category TEXT NOT NULL DEFAULT 'other',
    subtype TEXT,
    creator TEXT,
    release_year INTEGER,
    cover_url TEXT,
    backdrop_url TEXT,
    is_nsfw BOOLEAN NOT NULL DEFAULT FALSE,
    cloud_public_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS source_refs (
    id TEXT PRIMARY KEY,
    work_id TEXT NOT NULL REFERENCES works(id) ON DELETE CASCADE,
    namespace TEXT NOT NULL,
    external_id TEXT NOT NULL,
    canonical_url TEXT NOT NULL,
    label TEXT NOT NULL DEFAULT 'web',
    extracted_title TEXT,
    created_at TEXT NOT NULL,
    UNIQUE (namespace, external_id)
  )`,
  `CREATE TABLE IF NOT EXISTS work_states (
    id TEXT PRIMARY KEY,
    work_id TEXT NOT NULL UNIQUE REFERENCES works(id) ON DELETE CASCADE,
    primary_source_ref_id TEXT REFERENCES source_refs(id) ON DELETE SET NULL,
    system_list TEXT NOT NULL DEFAULT 'ready',
    rating INTEGER CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
    status_text TEXT NOT NULL DEFAULT '',
    summary_note TEXT NOT NULL DEFAULT '',
    tags_json TEXT NOT NULL DEFAULT '[]',
    tier_order INTEGER NOT NULL DEFAULT 0,
    sort_title TEXT,
    custom_title TEXT,
    custom_category TEXT,
    custom_subtype TEXT,
    custom_creator TEXT,
    custom_release_year INTEGER,
    custom_nsfw BOOLEAN,
    custom_cover_url TEXT,
    custom_backdrop_url TEXT,
    language TEXT NOT NULL DEFAULT 'zh',
    visibility TEXT NOT NULL DEFAULT 'public',
    allow_comments BOOLEAN NOT NULL DEFAULT TRUE,
    reconsume_count INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS topics (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    tier_labels_json TEXT,
    visibility TEXT NOT NULL DEFAULT 'public',
    allow_comments BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS topic_items (
    id TEXT PRIMARY KEY,
    topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    work_id TEXT NOT NULL REFERENCES works(id) ON DELETE CASCADE,
    context_note TEXT NOT NULL DEFAULT '',
    topic_score INTEGER CHECK (topic_score IS NULL OR (topic_score >= 1 AND topic_score <= 5)),
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    UNIQUE (topic_id, work_id)
  )`,
  `CREATE TABLE IF NOT EXISTS articles (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE,
    title TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    content_markdown TEXT NOT NULL DEFAULT '',
    display_mode TEXT NOT NULL DEFAULT 'full_text',
    language TEXT NOT NULL DEFAULT 'zh',
    visibility TEXT NOT NULL DEFAULT 'public',
    allow_comments BOOLEAN NOT NULL DEFAULT TRUE,
    original_url TEXT,
    is_nsfw BOOLEAN NOT NULL DEFAULT FALSE,
    reading_minutes INTEGER NOT NULL DEFAULT 1,
    published_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS article_works (
    article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    work_id TEXT NOT NULL REFERENCES works(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (article_id, work_id)
  )`,
  `CREATE TABLE IF NOT EXISTS work_merge_redirects (
    alias_key TEXT PRIMARY KEY,
    work_id TEXT NOT NULL REFERENCES works(id) ON DELETE RESTRICT
  )`,
  `CREATE TABLE IF NOT EXISTS work_merge_pairs (
    work_a_id TEXT NOT NULL,
    work_b_id TEXT NOT NULL,
    decision TEXT NOT NULL CHECK (decision IN ('dismissed', 'do_not_merge')),
    PRIMARY KEY (work_a_id, work_b_id),
    CHECK (work_a_id < work_b_id)
  )`,
  `CREATE TABLE IF NOT EXISTS work_source_merge_blocks (
    source_a_id TEXT NOT NULL,
    source_b_id TEXT NOT NULL,
    PRIMARY KEY (source_a_id, source_b_id),
    CHECK (source_a_id < source_b_id)
  )`,
  `CREATE TABLE IF NOT EXISTS work_revisions (
    id TEXT PRIMARY KEY,
    actor_handle TEXT NOT NULL,
    request_public_id TEXT NOT NULL,
    primary_work_id TEXT NOT NULL,
    secondary_work_id TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('merge', 'split')),
    before_json JSONB NOT NULL,
    after_json JSONB NOT NULL,
    created_at TEXT NOT NULL,
    reverted_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS owner_catalog_keys (
    id TEXT PRIMARY KEY DEFAULT 'owner' CHECK (id = 'owner'),
    encrypted_payload TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_work_merge_redirects_work ON work_merge_redirects(work_id)`,
  `CREATE INDEX IF NOT EXISTS idx_work_revisions_primary ON work_revisions(primary_work_id)`,
  `CREATE INDEX IF NOT EXISTS idx_works_cloud_public_id ON works(cloud_public_id)`,
  `CREATE INDEX IF NOT EXISTS idx_source_refs_work_id ON source_refs(work_id)`,
  `CREATE INDEX IF NOT EXISTS idx_work_states_list_updated ON work_states(system_list, updated_at)`,
  `CREATE INDEX IF NOT EXISTS idx_topic_items_topic_pos ON topic_items(topic_id, position)`,
  `CREATE INDEX IF NOT EXISTS idx_article_works_work_id ON article_works(work_id)`,
  `ALTER TABLE node_config ADD COLUMN IF NOT EXISTS node_url TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE node_config ADD COLUMN IF NOT EXISTS node_url_public BOOLEAN NOT NULL DEFAULT FALSE`,
  `ALTER TABLE node_config ADD COLUMN IF NOT EXISTS followed_nodes_json TEXT NOT NULL DEFAULT '[]'`,
  `ALTER TABLE topics ADD COLUMN IF NOT EXISTS visibility TEXT NOT NULL DEFAULT 'public'`,
  `ALTER TABLE node_config ADD COLUMN IF NOT EXISTS default_work_visibility TEXT NOT NULL DEFAULT 'public'`,
  `ALTER TABLE work_states ADD COLUMN IF NOT EXISTS custom_title TEXT`,
  `ALTER TABLE work_states ADD COLUMN IF NOT EXISTS custom_category TEXT`,
  `ALTER TABLE work_states ADD COLUMN IF NOT EXISTS custom_subtype TEXT`,
  `ALTER TABLE work_states ADD COLUMN IF NOT EXISTS custom_creator TEXT`,
  `ALTER TABLE work_states ADD COLUMN IF NOT EXISTS custom_release_year INTEGER`,
  `ALTER TABLE work_states ADD COLUMN IF NOT EXISTS custom_nsfw BOOLEAN`,
  `CREATE INDEX IF NOT EXISTS idx_works_cover_url ON works USING hash (cover_url) WHERE cover_url IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS idx_works_backdrop_url ON works USING hash (backdrop_url) WHERE backdrop_url IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS idx_work_states_custom_cover_url ON work_states USING hash (custom_cover_url) WHERE custom_cover_url IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS idx_work_states_custom_backdrop_url ON work_states USING hash (custom_backdrop_url) WHERE custom_backdrop_url IS NOT NULL`,
];

export const PERSONAL_NODE_SCHEMA_SQL = `${PERSONAL_NODE_DDL_STATEMENTS.join(';\n')};`;

export async function applySchema(db: SchemaQueryable): Promise<void> {
  for (const statement of PERSONAL_NODE_DDL_STATEMENTS) {
    await db.query(statement);
  }
}

export const applyPersonalNodeSchema = applySchema;
