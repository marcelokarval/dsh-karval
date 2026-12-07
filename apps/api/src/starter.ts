import { Context, mountComposition, resolveComposition } from '@dsh-karval/composition'
import { createWorker, type WorkerConfig } from '@dsh-karval/agent-runtime'
import { createIdentity, type IdentityConfig } from '@dsh-karval/identity'
import { migrate, openDatabase, type Database } from '@dsh-karval/persistence'
import { registerAgentRoutes } from './agent-routes.ts'
import { registerCompositionRoutes } from './composition-routes.ts'
import { starterModules, type StarterModule } from './compositions.ts'
import { createProductApi } from './index.ts'

export const baseMigrations = [
  new URL('../../../packages/identity/migrations/001_identity.sql', import.meta.url),
  new URL('../../../packages/agent-runtime/migrations/001_session_binding.sql', import.meta.url),
  new URL('../../../packages/agent-runtime/migrations/002_session_history.sql', import.meta.url),
] as const

interface StarterOptions {
  db: Database
  identity: IdentityConfig
  modules?: readonly StarterModule[]
  worker?: WorkerConfig
  tools?: Pick<Parameters<typeof registerAgentRoutes>[2], 'commands' | 'tools' | 'readers'>
}

export async function createStarterApi(options: StarterOptions) {
  const modules = options.modules ?? starterModules
  const resolved = resolveComposition('web-starter', modules)
  const byId = new Map(modules.map(module => [module.id, module]))
  const worker = options.worker && createWorker(options.db, options.worker)
  const ctx = new Context()
  const dispose = await mountComposition(ctx, resolved)
  try {
    const api = createProductApi(options.db, options.identity, (app, identity) => {
      const contributions = resolved.modules.flatMap(({ id }) => {
        const view = byId.get(id)?.view
        return view ? [{ id, ...view }] : []
      })
      registerCompositionRoutes(app, identity, contributions)
      registerAgentRoutes(app, identity, {
        worker, ...options.tools, tools: options.tools?.tools ?? [],
        internalEndpoint() {
          const address = app.server.address()
          if (!address || typeof address === 'string' || address.address !== '127.0.0.1') throw new Error('API must listen on loopback')
          return `http://127.0.0.1:${address.port}/internal/agent-command`
        },
      })
      for (const { id } of resolved.modules) byId.get(id)?.register?.(app, identity)
    })
    api.addHook('onClose', async () => {
      try { await dispose() } finally { await ctx.fiber.dispose() }
    })
    return api
  } catch (error) {
    try { await dispose() } finally { await ctx.fiber.dispose() }
    throw error
  }
}

async function main() {
  const { DATABASE_URL, KARVAL_WEB_ORIGIN, KARVAL_AUTH_SECRET, KARVAL_API_PORT, DSH_KARVAL_STATE,
    DEEPSEEK_API_KEY, DSH_MODEL, KARVAL_SEED_EMAIL, KARVAL_SEED_PASSWORD } = process.env
  if (!DATABASE_URL || !KARVAL_WEB_ORIGIN || !KARVAL_AUTH_SECRET) {
    throw new Error('Set DATABASE_URL, KARVAL_WEB_ORIGIN and KARVAL_AUTH_SECRET')
  }
  const db = openDatabase({ connectionString: DATABASE_URL })
  const identity = { origin: KARVAL_WEB_ORIGIN, secret: KARVAL_AUTH_SECRET }
  try {
    await migrate(db, baseMigrations)
    if (process.argv.includes('--seed')) {
      if (!KARVAL_SEED_EMAIL || !KARVAL_SEED_PASSWORD) throw new Error('Set credentials for the local seed account')
      if (new URL(KARVAL_WEB_ORIGIN).hostname !== '127.0.0.1') throw new Error('Seed is supported only for the local starter')
      const { id } = await createIdentity(db, identity).createAccount({ name: 'Conta local', email: KARVAL_SEED_EMAIL, password: KARVAL_SEED_PASSWORD })
      await db.query(`WITH created AS (INSERT INTO product_space (name) VALUES ('Meu espaço') RETURNING id)
        INSERT INTO product_membership (space_id, user_id) SELECT id, $1 FROM created`, [id])
      return
    }
    const worker = DSH_KARVAL_STATE ? { stateDirectory: DSH_KARVAL_STATE,
      ...(DEEPSEEK_API_KEY && DSH_MODEL ? { provider: 'deepseek-official', model: DSH_MODEL, deepseekKey: DEEPSEEK_API_KEY } : {}),
    } : undefined
    const api = await createStarterApi({ db, identity, worker })
    const close = async () => { try { await api.close() } finally { await db.end() } }
    process.once('SIGINT', () => { void close() })
    process.once('SIGTERM', () => { void close() })
    try {
      const address = await api.listen({ host: '127.0.0.1', port: Number(KARVAL_API_PORT ?? 4100) })
      console.log(`API dsh-karval: ${address}`)
    } catch (error) {
      await api.close()
      throw error
    }
  } catch (error) {
    await db.end()
    throw error
  } finally {
    if (process.argv.includes('--seed')) await db.end().catch(() => undefined)
  }
}

if (import.meta.main) await main()
