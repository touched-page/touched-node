import { PGlite } from '@electric-sql/pglite';

const MAX_IDLE_POOL = 3;
const AFTER_ALL_RELEASE_KEY = Symbol.for('touched.vitest.afterAllRelease');

interface PooledPersonalNodePGliteEntry {
  client: PGlite;
  tableNames: string[];
  truncateSql: string;
}

export interface LeasedPersonalNodePGlite {
  client: PGlite;
  release: () => Promise<void>;
}

const idlePool: PooledPersonalNodePGliteEntry[] = [];
const activeReleases = new Set<() => Promise<void>>();

function registerAfterAllReleaser(fn: () => Promise<void>): void {
  const host = globalThis as Record<symbol, Set<() => Promise<void>> | undefined>;
  let set = host[AFTER_ALL_RELEASE_KEY];
  if (!set) {
    set = new Set<() => Promise<void>>();
    host[AFTER_ALL_RELEASE_KEY] = set;
  }
  set.add(fn);
}

function quoteIdent(ident: string): string {
  return `"${ident.replace(/"/g, '""')}"`;
}

async function closeClientSafely(client: PGlite): Promise<void> {
  if (client.closed) return;
  try {
    await client.close();
  } catch (error) {
    console.warn('[personal-node] Failed to close pooled test PGlite:', error);
  }
}

async function createWarmPGlite(
  applySchemaFn: (client: PGlite) => Promise<void>,
): Promise<PooledPersonalNodePGliteEntry> {
  const client = new PGlite();
  try {
    await applySchemaFn(client);
    const result = await client.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`,
    );
    const tableNames = result.rows.map(row => row.tablename);
    const truncateSql = tableNames.length > 0
      ? `TRUNCATE TABLE ${tableNames.map(name => `"public".${quoteIdent(name)}`).join(', ')} RESTART IDENTITY CASCADE`
      : '';
    return { client, tableNames, truncateSql };
  } catch (error) {
    await closeClientSafely(client);
    throw error;
  }
}

async function isSchemaClean(entry: PooledPersonalNodePGliteEntry): Promise<boolean> {
  const res = await entry.client.query<{
    table_count: number;
    matched_count: number;
    extra_schemas: number;
  }>(
    `SELECT
       (SELECT count(*)::int FROM pg_tables WHERE schemaname = 'public') AS table_count,
       (SELECT count(*)::int FROM pg_tables WHERE schemaname = 'public' AND tablename = ANY($1::text[])) AS matched_count,
       (SELECT count(*)::int FROM pg_namespace
        WHERE nspname NOT IN ('public', 'pg_catalog', 'information_schema')
          AND nspname NOT LIKE 'pg_toast%'
          AND nspname NOT LIKE 'pg_temp%') AS extra_schemas`,
    [entry.tableNames],
  );
  const row = res.rows[0];
  if (!row) return false;
  return (
    Number(row.table_count) === entry.tableNames.length &&
    Number(row.matched_count) === entry.tableNames.length &&
    Number(row.extra_schemas) === 0
  );
}

function popLiveIdleEntry(): PooledPersonalNodePGliteEntry | undefined {
  while (idlePool.length > 0) {
    const candidate = idlePool.pop()!;
    if (!candidate.client.closed) return candidate;
  }
  return undefined;
}

export async function acquirePooledPersonalNodePGlite(
  applySchemaFn: (client: PGlite) => Promise<void>,
): Promise<LeasedPersonalNodePGlite> {
  const entry = popLiveIdleEntry() ?? (await createWarmPGlite(applySchemaFn));
  let released = false;

  const release = async (): Promise<void> => {
    if (released) return;
    released = true;
    activeReleases.delete(release);

    if (entry.client.closed) return;
    if (idlePool.length >= MAX_IDLE_POOL) {
      await closeClientSafely(entry.client);
      return;
    }

    try {
      const clean = await isSchemaClean(entry);
      if (!clean) {
        await closeClientSafely(entry.client);
        return;
      }
      if (entry.truncateSql) {
        await entry.client.exec(entry.truncateSql);
      }
      if (entry.client.closed || idlePool.length >= MAX_IDLE_POOL) {
        await closeClientSafely(entry.client);
        return;
      }
      idlePool.push(entry);
    } catch (error) {
      console.warn('[personal-node] Discarding pooled test PGlite after reset failure:', error);
      await closeClientSafely(entry.client);
    }
  };

  activeReleases.add(release);
  return { client: entry.client, release };
}

export async function releaseActivePooledPersonalNodePGlite(): Promise<void> {
  if (activeReleases.size === 0) return;
  const pending = [...activeReleases];
  await Promise.all(pending.map(fn => fn()));
}

registerAfterAllReleaser(releaseActivePooledPersonalNodePGlite);

export async function drainPooledPersonalNodePGlite(): Promise<void> {
  await releaseActivePooledPersonalNodePGlite();
  const entries = idlePool.splice(0, idlePool.length);
  await Promise.all(entries.map(entry => closeClientSafely(entry.client)));
}
