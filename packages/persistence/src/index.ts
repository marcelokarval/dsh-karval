import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import pg from 'pg'
import type { Pool, PoolClient, PoolConfig } from 'pg'

export type Database = Pool
export type Transaction = PoolClient

export function openDatabase(config: PoolConfig): Database {
  return new pg.Pool(config)
}

export async function inTransaction<T>(db: Database, operation: (client: Transaction) => Promise<T>): Promise<T> {
  const client = await db.connect()
  let unusable: Error | undefined
  try {
    await client.query('BEGIN')
    const result = await operation(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    try {
      await client.query('ROLLBACK')
    } catch (cleanup) {
      unusable = new AggregateError([error, cleanup], 'Database transaction and rollback failed')
      throw unusable
    }
    throw error
  } finally {
    client.release(unusable)
  }
}

export async function migrate(db: Database, files: readonly URL[]): Promise<void> {
  await inTransaction(db, async client => {
    await client.query('SELECT pg_advisory_xact_lock(772832193)')
    await client.query(`CREATE TABLE IF NOT EXISTS karval_migration (
      id text PRIMARY KEY, sha256 text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now()
    )`)
    for (const file of files) {
      const [, owner, name] = file.pathname.match(/\/([a-z-]+)\/migrations\/([0-9]+_[a-z_]+\.sql)$/) ?? []
      if (!owner || !name) throw new Error(`Invalid migration path: ${file.pathname}`)
      const id = `${owner}/${name}`
      const sql = await readFile(file, 'utf8')
      const sha256 = createHash('sha256').update(sql).digest('hex')
      const recorded = await client.query<{ sha256: string }>('SELECT sha256 FROM karval_migration WHERE id = $1', [id])
      if (recorded.rows[0]) {
        if (recorded.rows[0].sha256 !== sha256) throw new Error(`Applied migration has changed: ${id}`)
        continue
      }
      await client.query(sql)
      await client.query('INSERT INTO karval_migration (id, sha256) VALUES ($1, $2)', [id, sha256])
    }
  })
}
