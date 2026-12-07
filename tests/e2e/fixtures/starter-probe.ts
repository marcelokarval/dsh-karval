import { createServer as createTcpServer } from 'node:net'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer as createVite } from '../../../apps/web/vite.config.ts'
import { expect, type Page } from '@playwright/test'
import { createCommandService, type CommandActor } from '../../../packages/agent-runtime/src/index.ts'
import { createIdentity } from '../../../packages/identity/src/index.ts'
import { migrate, openDatabase, type Database, type Transaction } from '../../../packages/persistence/src/index.ts'
import { baseMigrations, createStarterApi } from '../../../apps/api/src/starter.ts'
import { isRevisionInput } from '../../../apps/api/src/agent-routes.ts'
import { resolveActor } from '../../../apps/api/src/composition-routes.ts'
import type { StarterModule } from '../../../apps/api/src/compositions.ts'
import { temporaryPostgres } from '../../../tooling/test-postgres.ts'

export async function fixturePort(): Promise<number> {
  const socket = createTcpServer()
  await new Promise<void>((resolve, reject) => { socket.once('error', reject); socket.listen(0, '127.0.0.1', resolve) })
  const address = socket.address()
  await new Promise<void>((resolve, reject) => socket.close(error => error ? reject(error) : resolve()))
  if (!address || typeof address === 'string') throw new Error('No loopback port assigned')
  return address.port
}

export const fixtureAccount = { name: 'Alice Fixture', email: 'alice@karval.test', password: 'fixture-alice-only' }
export const otherAccount = { name: 'Bob Fixture', email: 'bob@karval.test', password: 'fixture-bob-only' }

type StarterOptions = Parameters<typeof createStarterApi>[0]
export type ConfiguredModule = { modules: StarterModule[]; tools?: StarterOptions['tools'] }
export type ConfigureModules = (db: Database, spaceId: string) => Promise<ConfiguredModule>

export async function applyNeutralRevision(tx: Transaction, actor: CommandActor, id: string, input: {
  objectId: string; expectedRevision: number; value: string
}) {
  const { rows: [record] } = await tx.query<{ value: string; revision: number }>(`UPDATE fixture_record SET revision = revision + 1, value = $5
    WHERE space_id = $1 AND module = $2 AND object_id = $3 AND revision = $4 RETURNING revision, value`,
  [actor.spaceId, id, input.objectId, input.expectedRevision, input.value])
  return record ?? null
}

export async function neutralEditor(db: Database, id: string, label: string, spaceId: string): Promise<ConfiguredModule> {
  await db.query(`CREATE TABLE IF NOT EXISTS fixture_record (
    space_id uuid NOT NULL, module text NOT NULL, object_id text NOT NULL,
    revision integer NOT NULL DEFAULT 0, value text NOT NULL,
    PRIMARY KEY (space_id, module, object_id)
  )`)
  await db.query(`INSERT INTO fixture_record (space_id, module, object_id, value)
    VALUES ($1, $2, 'neutral', 'valor inicial') ON CONFLICT DO NOTHING`, [spaceId, id])
  const commands = createCommandService(db, (tx, actor, command) => applyNeutralRevision(tx, actor, id, command))
  async function read(actor: CommandActor, objectId: string) {
    return (await db.query(`SELECT record.object_id AS "objectId", record.revision, record.value FROM fixture_record record
      JOIN product_membership member ON member.space_id = record.space_id
      WHERE record.space_id = $1 AND record.module = $2 AND record.object_id = $3 AND member.user_id = $4`,
    [actor.spaceId, id, objectId, actor.userId])).rows[0]
  }
  const endpoint = `/api/spaces/:spaceId/modules/${id}`
  const readTool = `read_${id.replaceAll('-', '_')}`
  return {
    tools: { commands, tools: [readTool, `write_${id.replaceAll('-', '_')}`], readers: { [readTool]: read } },
    modules: [{ id, view: { label, kind: 'revision-editor' }, register(app, identity) {
      app.get<{ Params: { spaceId: string } }>(endpoint, async (request, reply) => {
        const actor = await resolveActor(identity, request, request.params.spaceId)
        return await read(actor, 'neutral') ?? reply.code(404).send({ error: 'record not found' })
      })
      app.post<{ Params: { spaceId: string }; Body: unknown }>(`${endpoint}/command`, async (request, reply) => {
        const actor = await resolveActor(identity, request, request.params.spaceId)
        const payload = request.body
        if (!isRevisionInput(payload) || !('key' in payload) || typeof payload.key !== 'string') {
          return reply.code(400).send({ error: 'invalid command' })
        }
        return commands.apply(actor, { ...payload, key: payload.key })
      })
    } }],
  }
}

export async function startScenario(options: {
  variant: 'empty' | 'probe'; agent?: boolean
  configure?: ConfigureModules
}) {
  const pg = await temporaryPostgres()
  const db = openDatabase(pg.connection)
  let scratch: string | undefined
  let api: Awaited<ReturnType<typeof createStarterApi>> | undefined
  let web: Awaited<ReturnType<typeof createVite>> | undefined
  async function close() {
    try { await web?.close() }
    finally {
      try { await api?.close() }
      finally {
        await db.end()
        await pg.close()
        if (scratch) await rm(scratch, { recursive: true, force: true })
      }
    }
  }
  try {
    const directory = await mkdtemp(join(tmpdir(), 'karval-browser-'))
    scratch = directory
    const port = await fixturePort()
    const origin = `http://127.0.0.1:${port}`
    const identity = { origin, secret: 'browser-fixture-only-8Yhdneq45GDxmP3vs' }
    await migrate(db, baseMigrations)
    const seed = createIdentity(db, identity)
    const alice = await seed.createAccount(fixtureAccount)
    const bob = await seed.createAccount(otherAccount)
    const { rows: [space, otherSpace] } = await db.query<{ id: string }>("INSERT INTO product_space (name) VALUES ('Espaço de teste'), ('Outro espaço') RETURNING id")
    await db.query('INSERT INTO product_membership (space_id, user_id) VALUES ($1, $2), ($3, $4)', [space.id, alice.id, otherSpace.id, bob.id])
    const worker = options.agent ? {
      stateDirectory: join(directory, 'sessions'), provider: 'karval-browser-fixture', model: 'probe',
      patches: [fileURLToPath(new URL('./probe-model.yml', import.meta.url))],
    } : undefined
    async function start(configure?: ConfigureModules, apiPort = 0) {
      const selected = configure ? await configure(db, space.id) : undefined
      api = await createStarterApi({ db, identity, ...selected, worker })
      return api.listen({ host: '127.0.0.1', port: apiPort })
    }
    const initial = options.configure ?? (options.variant === 'probe'
      ? (database: Database, id: string) => neutralEditor(database, 'starter-probe', 'Diagnóstico', id)
      : undefined)
    const apiOrigin = await start(initial)
    web = await createVite({
      configFile: false, root: fileURLToPath(new URL('../../../apps/web/', import.meta.url)), cacheDir: join(directory, 'vite'),
      server: { host: '127.0.0.1', port, strictPort: true, watch: null, proxy: { '/api': apiOrigin } },
    })
    await web.listen()
    return { origin, scopeUrl: `${origin}/api/spaces/${space.id}`, db, spaceId: space.id, otherSpaceId: otherSpace.id, close,
      async recompose(configure?: ConfigureModules) {
        await api?.close()
        await start(configure, Number(new URL(apiOrigin).port))
      },
    }
  } catch (error) {
    await close()
    throw error
  }
}

export async function logIn(page: Page, scenario: { origin: string }, account = fixtureAccount) {
  await page.goto(scenario.origin)
  await page.getByRole('textbox', { name: 'E-mail' }).fill(account.email)
  await page.getByLabel('Senha').fill(account.password)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText(account.email)).toBeVisible()
}
