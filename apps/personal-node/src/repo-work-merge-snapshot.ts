import { randomUUID } from 'node:crypto';
import type { QueryRunner } from './db.js';
import type { ArticleWorkRow, SourceRefRow, TopicItemRow, WorkRow, WorkStateRow } from './repo-types.js';

interface RedirectRow extends Record<string, unknown> { alias_key: string; work_id: string }
type Rows = {
  works: WorkRow[];
  source_refs: SourceRefRow[];
  work_states: WorkStateRow[];
  topic_items: TopicItemRow[];
  article_works: ArticleWorkRow[];
  work_merge_redirects: RedirectRow[];
};

export async function readMergeSnapshot(tx: QueryRunner, ids: string[]): Promise<Rows> {
  const works = await tx.queryAll<WorkRow>(`SELECT * FROM works WHERE id = ANY($1::text[]) ORDER BY id`, [ids]);
  const byWork = <Row extends Record<string, unknown>>(table: Exclude<keyof Rows, 'works'>, order: string) =>
    tx.queryAll<Row>(`SELECT * FROM ${table} WHERE work_id = ANY($1::text[]) ORDER BY ${order}`, [ids]);
  return {
    works,
    source_refs: await byWork<SourceRefRow>('source_refs', 'created_at, id'),
    work_states: await byWork<WorkStateRow>('work_states', 'id'),
    topic_items: await byWork<TopicItemRow>('topic_items', 'id'),
    article_works: await byWork<ArticleWorkRow>('article_works', 'article_id, work_id'),
    work_merge_redirects: await byWork<RedirectRow>('work_merge_redirects', 'alias_key'),
  };
}

export async function insertSnapshotRows<K extends keyof Rows>(tx: QueryRunner, table: K, rows: Rows[K]) {
  if (rows.length) {
    await tx.query(`INSERT INTO ${table} SELECT * FROM jsonb_populate_recordset(NULL::${table}, $1::jsonb)`, [JSON.stringify(rows)]);
  }
}

export async function recordMergeRevision(
  tx: QueryRunner, handle: string, requestId: string, ids: [string, string], action: 'merge' | 'split', before: Rows,
) {
  const id = randomUUID();
  await tx.query(
    `INSERT INTO work_revisions
       (id, actor_handle, request_public_id, primary_work_id, secondary_work_id, action, before_json, after_json, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9)`,
    [id, handle, requestId, ...ids, action, JSON.stringify(before), JSON.stringify(await readMergeSnapshot(tx, ids)), new Date().toISOString()],
  );
  return id;
}

export interface MergeRevision extends Record<string, unknown> {
  request_public_id: string;
  primary_work_id: string;
  secondary_work_id: string;
  before_json: Rows;
  after_json: Rows;
  reverted_at: string | null;
}

export async function restoreMergeSnapshot(tx: QueryRunner, revision: MergeRevision) {
  const ids = [revision.primary_work_id, revision.secondary_work_id];
  const before = revision.before_json;
  const primary = before.works.find(w => w.id === ids[0])!;
  await insertSnapshotRows(tx, 'works', before.works.filter(w => w.id === ids[1]));
  await tx.query(`UPDATE works SET titles_i18n_json = $2, is_nsfw = $3, updated_at = $4 WHERE id = $1`,
    [primary.id, primary.titles_i18n_json, primary.is_nsfw, primary.updated_at]);
  await tx.query(
    `UPDATE source_refs sr SET work_id = original.work_id
     FROM jsonb_populate_recordset(NULL::source_refs, $1::jsonb) original WHERE original.id = sr.id`,
    [JSON.stringify(before.source_refs)],
  );
  for (const table of ['work_states', 'topic_items', 'article_works', 'work_merge_redirects'] as const) {
    await tx.query(`DELETE FROM ${table} WHERE work_id = ANY($1::text[])`, [ids]);
    await insertSnapshotRows(tx, table, before[table]);
  }
}
