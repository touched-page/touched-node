import { randomUUID } from 'node:crypto';
import {
  generateShortId,
  getSystemList,
  parseSourceAlias,
  type DemoArticle,
  type DemoFootprint,
  type DemoTopic,
  type DemoUserState,
  type DemoUserStudy,
  type DemoWork,
} from '@touched/web';
import type { PersonalNodeDb, QueryRunner } from './db.js';
import {
  buildOwnerStudy,
  canonicalUrlForSource,
  mapArticle,
  mapOwnerConfig,
  mapTopic,
  mapUserState,
  mapWork,
  stateToFootprint,
  type ArticleRow,
  type ArticleWorkRow,
  type NodeConfigRow,
  type OwnerConfig,
  type SourceRefRow,
  type TopicItemRow,
  type TopicRow,
  type WorkRow,
  type WorkStateRow,
} from './repo-types.js';

export interface LoadedNodeSnapshot {
  owner: OwnerConfig;
  workRows: WorkRow[];
  refRows: SourceRefRow[];
  stateRows: WorkStateRow[];
  topicRows: TopicRow[];
  topicItemRows: TopicItemRow[];
  articleRows: ArticleRow[];
  articleWorkRows: ArticleWorkRow[];
  refsByWorkId: Map<string, SourceRefRow[]>;
  workRowByInternalId: Map<string, WorkRow>;
  workRowByPublicId: Map<string, WorkRow>;
  workByInternalId: Map<string, DemoWork>;
  worksMap: Record<string, DemoWork>;
  stateByInternalWorkId: Map<string, DemoUserState>;
  stateByPublicWorkId: Map<string, DemoUserState>;
  topics: DemoTopic[];
  articles: DemoArticle[];
  study: DemoUserStudy;
}

export async function loadOwnerConfig(runner: QueryRunner): Promise<OwnerConfig> {
  const res = await runner.query<NodeConfigRow>(`SELECT * FROM node_config WHERE id = 'owner' LIMIT 1`);
  const row = res.rows[0];
  if (!row) throw new Error('Personal Node owner config row is missing');
  return mapOwnerConfig(row);
}

export async function generateUniqueWorkPublicId(runner: QueryRunner): Promise<string> {
  for (let i = 0; i < 16; i++) {
    const candidate = generateShortId();
    const existing = await runner.query<{ id: string }>(
      `SELECT id FROM works WHERE public_id = $1 OR id = $1
       UNION ALL SELECT work_id FROM work_merge_redirects WHERE alias_key = $1 LIMIT 1`,
      [candidate],
    );
    if (existing.rows.length === 0) return candidate;
  }
  return randomUUID().slice(0, 12);
}

export async function generateUniqueSlug(
  runner: QueryRunner,
  table: 'articles' | 'topics',
): Promise<string> {
  for (let i = 0; i < 16; i++) {
    const candidate = generateShortId();
    const existing = await runner.query<{ id: string }>(
      `SELECT id FROM ${table} WHERE slug = $1 OR id = $1 LIMIT 1`,
      [candidate],
    );
    if (existing.rows.length === 0) return candidate;
  }
  return randomUUID().slice(0, 12);
}

export async function findWorkRowByAnyKey(
  runner: QueryRunner,
  rawKey: string,
): Promise<{ row: WorkRow; matchedVia: 'canonical' | 'alias' | 'merged' } | null> {
  let decoded = (rawKey || '').trim();
  if (!decoded) return null;
  if (decoded.includes('%')) {
    try {
      decoded = decodeURIComponent(decoded).trim();
    } catch (error) {
      console.warn('[personal-node] Malformed work key encoding:', error);
    }
  }
  if (!decoded) return null;

  const direct = await runner.query<WorkRow>(
    `SELECT * FROM works WHERE public_id = $1 OR id = $1 LIMIT 1`,
    [decoded],
  );
  if (direct.rows[0]) {
    const row = direct.rows[0];
    return { row, matchedVia: row.public_id === decoded ? 'canonical' : 'alias' };
  }

  const redirect = await runner.query<WorkRow>(
    `SELECT w.* FROM work_merge_redirects r JOIN works w ON w.id = r.work_id WHERE r.alias_key = $1`,
    [decoded],
  );
  if (redirect.rows[0]) return { row: redirect.rows[0], matchedVia: 'merged' };

  const cloud = await runner.query<WorkRow>(`SELECT * FROM works WHERE cloud_public_id = $1 LIMIT 1`, [decoded]);
  if (cloud.rows[0]) return { row: cloud.rows[0], matchedVia: 'alias' };

  const alias = parseSourceAlias(decoded);
  if (alias) {
    const byRef = await runner.query<WorkRow>(
      `SELECT w.* FROM works w
       INNER JOIN source_refs sr ON sr.work_id = w.id
       WHERE LOWER(sr.namespace) = LOWER($1) AND sr.external_id = $2
       LIMIT 1`,
      [alias.namespace, alias.externalId],
    );
    if (byRef.rows[0]) {
      return { row: byRef.rows[0], matchedVia: 'alias' };
    }
  }
  return null;
}

export async function ensurePrimarySourceRef(runner: QueryRunner, workRow: WorkRow): Promise<SourceRefRow> {
  const existing = await runner.query<SourceRefRow>(
    `SELECT * FROM source_refs WHERE work_id = $1 ORDER BY created_at ASC LIMIT 1`,
    [workRow.id],
  );
  if (existing.rows[0]) return existing.rows[0];
  const now = new Date().toISOString();
  const id = `sr-${randomUUID().slice(0, 12)}`;
  const url = canonicalUrlForSource('web', workRow.public_id, workRow.public_id);
  const inserted = await runner.query<SourceRefRow>(
    `INSERT INTO source_refs (id, work_id, namespace, external_id, canonical_url, label, extracted_title, created_at)
     VALUES ($1, $2, 'web', $3, $4, 'web', $5, $6)
     ON CONFLICT (namespace, external_id) DO UPDATE SET extracted_title = EXCLUDED.extracted_title
     RETURNING *`,
    [id, workRow.id, workRow.public_id, url, workRow.primary_title, now],
  );
  return inserted.rows[0];
}

export async function loadFullSnapshot(db: PersonalNodeDb): Promise<LoadedNodeSnapshot> {
  const [owner, worksRes, refsRes, statesRes, topicsRes, topicItemsRes, articlesRes, artWorksRes] =
    await Promise.all([
      loadOwnerConfig(db),
      db.query<WorkRow>(`SELECT * FROM works ORDER BY updated_at DESC`),
      db.query<SourceRefRow>(`SELECT * FROM source_refs ORDER BY created_at ASC`),
      db.query<WorkStateRow>(`SELECT * FROM work_states ORDER BY tier_order ASC, updated_at DESC`),
      db.query<TopicRow>(`SELECT * FROM topics ORDER BY sort_order ASC, created_at ASC`),
      db.query<TopicItemRow>(`SELECT * FROM topic_items ORDER BY position ASC, created_at ASC`),
      db.query<ArticleRow>(`SELECT * FROM articles ORDER BY published_at DESC`),
      db.query<ArticleWorkRow>(`SELECT * FROM article_works ORDER BY position ASC`),
    ]);

  const workRows = worksRes.rows;
  const refRows = refsRes.rows;
  const stateRows = statesRes.rows;
  const topicRows = topicsRes.rows;
  const topicItemRows = topicItemsRes.rows;
  const articleRows = articlesRes.rows;
  const articleWorkRows = artWorksRes.rows;

  const refsByWorkId = new Map<string, SourceRefRow[]>();
  const refById = new Map<string, SourceRefRow>();
  for (const ref of refRows) {
    refById.set(ref.id, ref);
    const list = refsByWorkId.get(ref.work_id) ?? [];
    list.push(ref);
    refsByWorkId.set(ref.work_id, list);
  }

  const stateRowByWorkId = new Map<string, WorkStateRow>();
  for (const st of stateRows) stateRowByWorkId.set(st.work_id, st);

  const workRowByInternalId = new Map<string, WorkRow>();
  const workRowByPublicId = new Map<string, WorkRow>();
  const workByInternalId = new Map<string, DemoWork>();
  const worksMap: Record<string, DemoWork> = {};

  for (const row of workRows) {
    workRowByInternalId.set(row.id, row);
    workRowByPublicId.set(row.public_id, row);
    const mapped = mapWork(row, refsByWorkId.get(row.id) ?? [], stateRowByWorkId.get(row.id));
    workByInternalId.set(row.id, mapped);
    worksMap[mapped.id] = mapped;
  }

  const artWorkIdsByArticleId = new Map<string, string[]>();
  for (const link of articleWorkRows) {
    const list = artWorkIdsByArticleId.get(link.article_id) ?? [];
    list.push(link.work_id);
    artWorkIdsByArticleId.set(link.article_id, list);
  }

  const articles: DemoArticle[] = articleRows.map(row => {
    const linked = (artWorkIdsByArticleId.get(row.id) ?? [])
      .map(wid => workByInternalId.get(wid))
      .filter((w): w is DemoWork => Boolean(w));
    const mapped = mapArticle(row, owner, linked);
    for (const w of linked) {
      w.articles.push(mapped);
    }
    return mapped;
  });

  const stateByInternalWorkId = new Map<string, DemoUserState>();
  const stateByPublicWorkId = new Map<string, DemoUserState>();
  const states: DemoUserState[] = [];
  const footprints: DemoFootprint[] = [];

  for (const row of stateRows) {
    const work = workByInternalId.get(row.work_id);
    if (!work) continue;
    const primaryRefRow = row.primary_source_ref_id ? refById.get(row.primary_source_ref_id) : undefined;
    const primaryRef = primaryRefRow
      ? work.sourceRefs.find(r => r.id === primaryRefRow.id) ?? work.sourceRefs[0]
      : work.sourceRefs[0];
    const mapped = mapUserState(row, work, primaryRef);
    stateByInternalWorkId.set(row.work_id, mapped);
    stateByPublicWorkId.set(work.id, mapped);
    states.push(mapped);
    const sys = getSystemList(mapped);
    if (
      sys !== 'ready' &&
      sys !== 'archive' &&
      typeof mapped.rating === 'number' &&
      mapped.rating >= 1 &&
      mapped.rating <= 5
    ) {
      const fp = stateToFootprint(mapped, owner, work);
      footprints.push(fp);
      if (mapped.visibility !== 'private') {
        work.impressions.push(fp);
      }
    }
  }

  const itemsByTopicId = new Map<string, TopicItemRow[]>();
  for (const item of topicItemRows) {
    const list = itemsByTopicId.get(item.topic_id) ?? [];
    list.push(item);
    itemsByTopicId.set(item.topic_id, list);
  }

  const topics: DemoTopic[] = topicRows.map(row =>
    mapTopic(row, itemsByTopicId.get(row.id) ?? [], workByInternalId, stateByInternalWorkId),
  );

  const study = buildOwnerStudy({ owner, states, footprints, topics, articles });

  return {
    owner,
    workRows,
    refRows,
    stateRows,
    topicRows,
    topicItemRows,
    articleRows,
    articleWorkRows,
    refsByWorkId,
    workRowByInternalId,
    workRowByPublicId,
    workByInternalId,
    worksMap,
    stateByInternalWorkId,
    stateByPublicWorkId,
    topics,
    articles,
    study,
  };
}
