import { mkdirSync } from 'node:fs';
import { PGlite, type PGliteInterface, type Transaction as PGliteTransaction } from '@electric-sql/pglite';
import pg from 'pg';
import { applySchema } from './schema.js';
import { acquirePooledPersonalNodePGlite } from './db-test-pool.js';

export type StorageKind = 'pglite' | 'postgres';
export type DatabaseKind = StorageKind;

export interface OpenDatabaseOptions {
  dataDir?: string;
  databaseUrl?: string;
}

export interface DbQueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number;
}

export interface QueryRunner {
  readonly kind: StorageKind;
  query<T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<DbQueryResult<T>>;
  queryOne<T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<T | null>;
  queryAll<T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<number>;
  transaction<T>(callback: (tx: QueryRunner) => Promise<T>): Promise<T>;
}

export type PersonalNodeSqlClient = QueryRunner;

export interface PersonalNodeDb extends QueryRunner {
  exec(sql: string): Promise<void>;
  close(): Promise<void>;
}

export type PersonalNodeDatabase = PersonalNodeDb;

function normalizeParams(params?: unknown[]): unknown[] | undefined {
  if (!params || params.length === 0) return undefined;
  return params.map(value => (value === undefined ? null : value));
}

function isPostgresUrl(value?: string): value is string {
  return Boolean(value && /^postgres(?:ql)?:\/\//i.test(value.trim()));
}

function resolveDatabaseTarget(options?: OpenDatabaseOptions):
  | { kind: 'postgres'; databaseUrl: string }
  | { kind: 'pglite'; dataDir: string | undefined } {
  const explicitUrl = options?.databaseUrl?.trim();
  if (explicitUrl) {
    if (!isPostgresUrl(explicitUrl)) {
      throw new Error('databaseUrl must start with postgres:// or postgresql://');
    }
    return { kind: 'postgres', databaseUrl: explicitUrl };
  }

  if (options?.dataDir !== undefined) {
    const trimmed = options.dataDir.trim();
    const isMemory = !trimmed || trimmed === ':memory:' || trimmed === 'memory://';
    return { kind: 'pglite', dataDir: isMemory ? undefined : trimmed };
  }

  const envUrl = process.env.DATABASE_URL?.trim();
  if (envUrl && process.env.VITEST !== 'true' && isPostgresUrl(envUrl)) {
    return { kind: 'postgres', databaseUrl: envUrl };
  }

  const envDir = process.env.PGLITE_DATA_DIR?.trim();
  const fallbackDir = process.env.VITEST === 'true' || process.env.NODE_ENV === 'test' ? ':memory:' : './data/pglite';
  const chosenDir = envDir || fallbackDir;
  const isMemory = !chosenDir || chosenDir === ':memory:' || chosenDir === 'memory://';
  return { kind: 'pglite', dataDir: isMemory ? undefined : chosenDir };
}

function createRunner(
  kind: StorageKind,
  rawQuery: <T extends Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<DbQueryResult<T>>,
  depth: number,
): QueryRunner {
  let savepointSeq = 0;
  return {
    kind,
    query: rawQuery,
    async queryOne<T extends Record<string, unknown> = Record<string, unknown>>(
      sql: string,
      params?: unknown[],
    ): Promise<T | null> {
      const res = await rawQuery<T>(sql, params);
      return res.rows[0] ?? null;
    },
    async queryAll<T extends Record<string, unknown> = Record<string, unknown>>(
      sql: string,
      params?: unknown[],
    ): Promise<T[]> {
      const res = await rawQuery<T>(sql, params);
      return res.rows;
    },
    async execute(sql: string, params?: unknown[]): Promise<number> {
      const res = await rawQuery(sql, params);
      return res.rowCount;
    },
    async transaction<T>(callback: (tx: QueryRunner) => Promise<T>): Promise<T> {
      savepointSeq += 1;
      const savepoint = `sp_${depth}_${savepointSeq}`;
      await rawQuery(`SAVEPOINT ${savepoint}`);
      try {
        const nested = createRunner(kind, rawQuery, depth + 1);
        const result = await callback(nested);
        await rawQuery(`RELEASE SAVEPOINT ${savepoint}`);
        return result;
      } catch (error) {
        await rawQuery(`ROLLBACK TO SAVEPOINT ${savepoint}`).catch(rbErr => {
          console.warn('[personal-node] Savepoint rollback failed:', rbErr);
        });
        throw error;
      }
    },
  };
}

function createPgliteAdapter(
  client: PGliteInterface,
  onClose?: () => Promise<void>,
): PersonalNodeDb {
  let closed = false;

  const queryPglite = async <T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<DbQueryResult<T>> => {
    const normalized = normalizeParams(params);
    const res = normalized ? await client.query<T>(sql, normalized) : await client.query<T>(sql);
    return {
      rows: res.rows,
      rowCount: res.affectedRows ?? res.rows.length,
    };
  };

  return {
    kind: 'pglite',
    query: queryPglite,
    async queryOne<T extends Record<string, unknown> = Record<string, unknown>>(
      sql: string,
      params?: unknown[],
    ): Promise<T | null> {
      const res = await queryPglite<T>(sql, params);
      return res.rows[0] ?? null;
    },
    async queryAll<T extends Record<string, unknown> = Record<string, unknown>>(
      sql: string,
      params?: unknown[],
    ): Promise<T[]> {
      const res = await queryPglite<T>(sql, params);
      return res.rows;
    },
    async execute(sql: string, params?: unknown[]): Promise<number> {
      const res = await queryPglite(sql, params);
      return res.rowCount;
    },
    async exec(sql: string): Promise<void> {
      await client.exec(sql);
    },
    async transaction<T>(callback: (tx: QueryRunner) => Promise<T>): Promise<T> {
      return client.transaction(async (pgTx: PGliteTransaction) => {
        const txQuery = async <R extends Record<string, unknown> = Record<string, unknown>>(
          sql: string,
          params?: unknown[],
        ): Promise<DbQueryResult<R>> => {
          const normalized = normalizeParams(params);
          const res = normalized ? await pgTx.query<R>(sql, normalized) : await pgTx.query<R>(sql);
          return {
            rows: res.rows,
            rowCount: res.affectedRows ?? res.rows.length,
          };
        };
        return callback(createRunner('pglite', txQuery, 1));
      });
    },
    async close(): Promise<void> {
      if (closed) return;
      closed = true;
      if (onClose) {
        await onClose();
      } else {
        await client.close();
      }
    },
  };
}

function createPostgresAdapter(pool: pg.Pool): PersonalNodeDb {
  let closed = false;

  const queryPool = async <T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<DbQueryResult<T>> => {
    const normalized = normalizeParams(params);
    const res = normalized ? await pool.query(sql, normalized) : await pool.query(sql);
    return {
      rows: res.rows as T[],
      rowCount: res.rowCount ?? res.rows.length,
    };
  };

  return {
    kind: 'postgres',
    query: queryPool,
    async queryOne<T extends Record<string, unknown> = Record<string, unknown>>(
      sql: string,
      params?: unknown[],
    ): Promise<T | null> {
      const res = await queryPool<T>(sql, params);
      return res.rows[0] ?? null;
    },
    async queryAll<T extends Record<string, unknown> = Record<string, unknown>>(
      sql: string,
      params?: unknown[],
    ): Promise<T[]> {
      const res = await queryPool<T>(sql, params);
      return res.rows;
    },
    async execute(sql: string, params?: unknown[]): Promise<number> {
      const res = await queryPool(sql, params);
      return res.rowCount;
    },
    async exec(sql: string): Promise<void> {
      await pool.query(sql);
    },
    async transaction<T>(callback: (tx: QueryRunner) => Promise<T>): Promise<T> {
      const conn = await pool.connect();
      const txQuery = async <R extends Record<string, unknown> = Record<string, unknown>>(
        sql: string,
        params?: unknown[],
      ): Promise<DbQueryResult<R>> => {
        const normalized = normalizeParams(params);
        const res = normalized ? await conn.query(sql, normalized) : await conn.query(sql);
        return {
          rows: res.rows as R[],
          rowCount: res.rowCount ?? res.rows.length,
        };
      };

      try {
        await conn.query('BEGIN');
        const result = await callback(createRunner('postgres', txQuery, 1));
        await conn.query('COMMIT');
        return result;
      } catch (error) {
        await conn.query('ROLLBACK').catch(rbErr => {
          console.warn('[personal-node] Postgres rollback failed:', rbErr);
        });
        throw error;
      } finally {
        conn.release();
      }
    },
    async close(): Promise<void> {
      if (closed) return;
      closed = true;
      await pool.end();
    },
  };
}

export async function openDatabase(options?: OpenDatabaseOptions): Promise<PersonalNodeDb> {
  const target = resolveDatabaseTarget(options);

  if (target.kind === 'postgres') {
    const pool = new pg.Pool({ connectionString: target.databaseUrl });
    const db = createPostgresAdapter(pool);
    try {
      await applySchema(db);
      return db;
    } catch (error) {
      await db.close();
      throw error;
    }
  }

  if (!target.dataDir && process.env.VITEST === 'true') {
    const leased = await acquirePooledPersonalNodePGlite(async client => {
      await applySchema(createPgliteAdapter(client));
    });
    return createPgliteAdapter(leased.client, leased.release);
  }

  if (target.dataDir) {
    mkdirSync(target.dataDir, { recursive: true });
  }
  const client = target.dataDir ? new PGlite(target.dataDir) : new PGlite();
  const db = createPgliteAdapter(client);
  try {
    await applySchema(db);
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}
