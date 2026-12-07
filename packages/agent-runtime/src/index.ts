import { basename, dirname, isAbsolute, join } from 'node:path'
import { mkdir, mkdtemp, readFile, rm, watch } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { DeepSeekHarness, JsonRpcResponseError } from '@deepseek-ai/dsh-sdk-client'
import { inTransaction, type Database, type Transaction } from '@dsh-karval/persistence'

export interface CommandActor { userId: string; spaceId: string }
export interface RevisionCommand { key: string; objectId: string; expectedRevision: number; value: string }
export interface CommandResult { revision: number; value: string }
export interface CommandReceipt extends CommandResult { id: string; objectId: string }

const launcher = createRequire(import.meta.url).resolve('@deepseek-ai/dsh/lib/bin.js')
const productPatch = fileURLToPath(new URL('../cordis.patch.yml', import.meta.url))

function failure(statusCode: number, message: string): never {
  throw Object.assign(new Error(message), { statusCode })
}

const scope = 'space_id::text = $1 AND user_id = $2'
async function requireMembership(client: Database | Transaction, actor: CommandActor) {
  const membership = await client.query(`SELECT 1 FROM product_membership WHERE ${scope} FOR KEY SHARE`, [actor.spaceId, actor.userId])
  if (!membership.rowCount) failure(404, 'space not found')
}

export function createCommandService(
  db: Database,
  applyDomain: (tx: Transaction, actor: CommandActor, command: RevisionCommand) => Promise<CommandResult | null>,
) {
  return {
    async receipt(actor: CommandActor, key: string): Promise<CommandReceipt | null> {
      const { rows: [found] } = await db.query<{ id: string; result: Omit<CommandReceipt, 'id'> }>(`SELECT receipt.id, receipt.result
        FROM domain_receipt receipt JOIN product_membership member ON member.space_id = receipt.space_id AND member.user_id = receipt.actor_id
        WHERE receipt.space_id::text = $1 AND receipt.actor_id = $2 AND receipt.operation_key = $3`, [actor.spaceId, actor.userId, key])
      return found ? { id: found.id, ...found.result } : null
    },
    apply(actor: CommandActor, command: RevisionCommand) {
      const { key, objectId, expectedRevision, value } = command
      if (!key || key.length > 200 || !objectId || objectId.length > 128 ||
          !Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || typeof value !== 'string' || value.length > 4096) {
        failure(400, 'invalid revision command')
      }
      const payload = JSON.stringify({ objectId, expectedRevision, value })
      return inTransaction(db, async client => {
        await requireMembership(client, actor)
        await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [JSON.stringify([actor.spaceId, actor.userId, key])])
        const { rows: [previous] } = await client.query<{ id: string; matches: boolean; result: Omit<CommandReceipt, 'id'> }>(`SELECT id, command = $4::jsonb AS matches, result
          FROM domain_receipt WHERE space_id = $1 AND actor_id = $2 AND operation_key = $3`, [actor.spaceId, actor.userId, key, payload])
        if (previous) {
          if (!previous.matches) failure(409, 'operation key already used for different input')
          return { id: previous.id, ...previous.result }
        }
        const result = await applyDomain(client, actor, { key, objectId, expectedRevision, value })
        if (!result) failure(409, 'domain did not confirm the requested revision')
        const confirmed = { objectId, revision: result.revision, value: result.value }
        const { rows: [created] } = await client.query<{ id: string }>(`INSERT INTO domain_receipt
          (space_id, actor_id, operation_key, command, result) VALUES ($1, $2, $3, $4, $5) RETURNING id`, [actor.spaceId, actor.userId, key, payload, confirmed])
        return { id: created.id, ...confirmed }
      })
    },
  }
}

export interface WorkerConfig {
  readonly stateDirectory: string
  readonly provider?: string
  readonly model?: string
  readonly deepseekKey?: string
  readonly patches?: readonly string[]
  readonly maxConcurrent?: number
}

export interface ToolBinding {
  readonly endpoint: string
  readonly token: string
  readonly tools: readonly string[]
  readonly readTools?: readonly string[]
}

async function readInventory(directory: string, inventory: string): Promise<unknown> {
  const stop = new AbortController()
  const events = watch(directory, { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(5_000)]) })
  const ready = (async () => {
    for await (const event of events) {
      if (event.filename === basename(inventory)) return readFile(inventory, 'utf8')
    }
    throw new Error('Tool inventory was not published')
  })()
  void ready.catch(() => undefined)
  try {
    let content: string
    try {
      content = await readFile(inventory, 'utf8')
    } catch (error) {
      if (!(error instanceof Error) || !('code' in error) || error.code !== 'ENOENT') throw error
      content = await ready
    }
    return JSON.parse(content)
  } finally {
    stop.abort()
    await ready.catch(() => undefined)
  }
}

export function createWorker(db: Database, config: WorkerConfig) {
  if (!isAbsolute(config.stateDirectory)) throw new Error('Worker state directory must be absolute')
  const maxConcurrent = config.maxConcurrent ?? 2
  if (!Number.isSafeInteger(maxConcurrent) || maxConcurrent < 1 || maxConcurrent > 16) throw new Error('Invalid worker concurrency')
  let active = 0

  return {
    async newSession(actor: CommandActor) {
      const { rows: [session] } = await db.query<{ id: string }>(`INSERT INTO agent_session (space_id, user_id)
        SELECT space_id, user_id FROM product_membership WHERE ${scope} RETURNING id`, [actor.spaceId, actor.userId])
      if (!session) failure(404, 'space not found')
      return session.id
    },
    async run(actor: CommandActor, sessionId: string, input: string, binding?: ToolBinding) {
      const text = input.trim()
      if (!text || text.length > 12_000 || text.startsWith('/')) failure(400, 'invalid prompt')
      if (active >= maxConcurrent) failure(503, 'agent capacity reached')
      const tools = [...(binding?.tools ?? [])].sort()
      const readTools = new Set(binding?.readTools)
      if (tools.some(name => !/^[a-z][a-z0-9_]{0,63}$/.test(name)) || new Set(tools).size !== tools.length) throw new Error('Invalid tool binding')
      if ([...readTools].some(name => !tools.includes(name))) throw new Error('Invalid read-only tool binding')
      if (binding) {
        const { origin, pathname } = new URL(binding.endpoint)
        if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin) || pathname !== '/internal/agent-command' ||
            binding.endpoint !== `${origin}${pathname}`) throw new Error('Agent commands require the internal loopback endpoint')
      }
      active++
      let client: Transaction | undefined
      let lock: string | undefined
      let releaseError: Error | undefined
      let scratch: string | undefined
      try {
        client = await db.connect()
        const { rows: [session] } = await client.query<{ id: string; started: boolean }>(`SELECT id, started FROM agent_session
          WHERE ${scope} AND id::text = $3 AND EXISTS (
            SELECT FROM product_membership WHERE space_id = agent_session.space_id AND user_id = agent_session.user_id
          )`, [actor.spaceId, actor.userId, sessionId])
        if (!session) failure(404, 'session not found')
        const { rows: [locked] } = await client.query<{ acquired: boolean }>('SELECT pg_try_advisory_lock(hashtextextended($1, 1)) AS acquired', [session.id])
        if (!locked.acquired) failure(409, 'agent session is already running')
        lock = session.id
        const { rows: [state] } = await client.query<{ started: boolean; history_confirmed: boolean }>(
          'SELECT started, history_confirmed FROM agent_session WHERE id = $1', [lock],
        )
        if (!state) failure(404, 'session not found')
        const directory = join(config.stateDirectory, session.id)
        await mkdir(directory, { recursive: true, mode: 0o700 })
        scratch = await mkdtemp(join(directory, 'turn-'))
        const inventory = join(scratch, 'tools.json')
        await using harness = new DeepSeekHarness({
          dshBin: launcher,
          profile: 'sdk-minimal',
          patches: [productPatch, ...(config.patches ?? [])],
          provider: config.provider ?? 'karval-local',
          model: config.model ?? 'unconfigured',
          dshHome: directory, cwd: directory, processCwd: directory,
          env: {
            PATH: dirname(process.execPath), HOME: directory, TMPDIR: scratch, DSH_TELEMETRY_DISABLED: '1',
            DEEPSEEK_API_KEY: config.deepseekKey,
            KARVAL_TOOL_INVENTORY: inventory, KARVAL_TOOL_NAMES: JSON.stringify(tools),
            KARVAL_READ_TOOLS: JSON.stringify([...readTools]),
            KARVAL_TOOL_ENDPOINT: binding?.endpoint, KARVAL_TOOL_TOKEN: binding?.token,
          },
          initializeTimeoutMs: 15_000, requestTimeoutMs: 8_000,
        })
        await harness.start()
        const observed = await readInventory(scratch, inventory)
        if (JSON.stringify(observed) !== JSON.stringify(tools)) throw new Error('Unexpected tool inventory')
        const sessionHandle = harness.session(session.id)
        let resumed = false
        if (state.started) {
          try {
            await harness.resumeSession(session.id)
            resumed = true
            if (!state.history_confirmed) {
              await client.query('UPDATE agent_session SET history_confirmed = true WHERE id = $1', [session.id])
            }
          } catch (error) {
            // This pinned SDK flattens the persistence not-found error into this JSON-RPC response.
            if (!(error instanceof JsonRpcResponseError && error.code === -32603 && error.message === `session "${session.id}" not found`)) throw error
            if (state.history_confirmed) failure(503, 'saved agent history unavailable')
          }
        } else {
          await client.query('UPDATE agent_session SET started = true WHERE id = $1', [session.id])
        }
        const deadline = setTimeout(() => { void harness.close().catch(() => undefined) }, 30_000)
        let result: Awaited<ReturnType<typeof sessionHandle.run>>
        try {
          result = await sessionHandle.run([{ type: 'text', text }])
        } finally {
          clearTimeout(deadline)
        }
        if (result.finishReason === 'error') failure(503, 'agent did not complete the request')
        await harness.close()
        if (!state.history_confirmed && !resumed) {
          await client.query('UPDATE agent_session SET history_confirmed = true WHERE id = $1', [session.id])
        }
        const receiptExpected = result.events.some(event => event.type === 'tool/call' &&
          tools.includes(event.data.name) && !readTools.has(event.data.name))
        return { sessionId: session.id, resumed, tools, response: result.finalResponse, receiptExpected }
      } finally {
        try {
          if (lock) await client?.query('SELECT pg_advisory_unlock(hashtextextended($1, 1))', [lock])
        } catch {
          releaseError = new Error('Agent session lock could not be released')
        } finally {
          client?.release(releaseError)
          active--
          if (scratch) await rm(scratch, { recursive: true, force: true })
        }
      }
    },
  }
}
