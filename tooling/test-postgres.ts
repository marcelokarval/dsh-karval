import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { migrate, openDatabase } from '../packages/persistence/src/index.ts'

export async function temporaryPostgres() {
  const bin = execFileSync('pg_config', ['--bindir'], { encoding: 'utf8' }).trim()
  const directory = await mkdtemp(join(tmpdir(), 'karval-pg-'))
  const data = join(directory, 'data')
  const run = (command: string, args: string[]) => execFileSync(join(bin, command), args, { timeout: 18_000 })
  try {
    run('initdb', ['-D', data, '--no-locale', '--encoding=UTF8', '--auth-local=trust', '--auth-host=reject', '-U', 'fixture'])
    run('pg_ctl', ['-D', data, '-l', join(directory, 'postgres.log'), '-w', '-t', '10', '-o',
      `-c listen_addresses='' -c unix_socket_directories='${directory.replaceAll("'", "'\\''")}'`, 'start'])
  } catch (error) {
    await rm(directory, { recursive: true, force: true })
    throw error
  }
  return {
    connection: { host: directory, database: 'postgres', user: 'fixture' },
    async close() {
      run('pg_ctl', ['-D', data, '-w', '-t', '10', '-m', 'smart', 'stop'])
      await rm(directory, { recursive: true, force: true })
    },
  }
}

export async function productTestDatabase(...migrations: URL[]) {
  const pg = await temporaryPostgres()
  const db = openDatabase(pg.connection)
  const close = async () => {
    await db.end()
    await pg.close()
  }
  try {
    await migrate(db, [new URL('../packages/identity/migrations/001_identity.sql', import.meta.url), ...migrations])
    await db.query(`INSERT INTO "user" (id, name, email, "createdAt", "updatedAt") VALUES
      ('alice', 'Alice', 'alice@local.test', now(), now()), ('bob', 'Bob', 'bob@local.test', now(), now())`)
    const { rows: [space] } = await db.query<{ id: string }>("INSERT INTO product_space (name) VALUES ('Fixture') RETURNING id")
    await db.query("INSERT INTO product_membership (space_id, user_id) VALUES ($1, 'alice')", [space.id])
    return { db, member: { userId: 'alice', spaceId: space.id }, outsider: { userId: 'bob', spaceId: space.id }, close }
  } catch (error) {
    await close()
    throw error
  }
}
