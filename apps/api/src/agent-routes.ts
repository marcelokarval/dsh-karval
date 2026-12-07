import { randomBytes } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import type { Identity } from '@dsh-karval/identity'
import type { CommandActor, createCommandService, createWorker, RevisionCommand } from '@dsh-karval/agent-runtime'
import { requestHeaders } from './identity-routes.ts'

type Worker = ReturnType<typeof createWorker>
type Commands = ReturnType<typeof createCommandService>
type Scope = { spaceId: string }
type MutationOutcome = 'uncertain' | 'rejected' | 'confirmed'

interface AgentOptions {
  worker?: Worker
  commands?: Commands
  tools: readonly string[]
  readers?: Readonly<Record<string, (actor: CommandActor, objectId: string) => Promise<unknown>>>
  internalEndpoint: () => string
}

export function isRevisionInput(value: unknown): value is Omit<RevisionCommand, 'key'> {
  if (typeof value !== 'object' || value === null) return false
  if (!('objectId' in value) || !('expectedRevision' in value) || !('value' in value)) return false
  return typeof value.objectId === 'string' && typeof value.expectedRevision === 'number' && typeof value.value === 'string'
}

export function registerAgentRoutes(api: FastifyInstance, identity: Identity, options: AgentOptions) {
  const { worker, commands, tools, readers = {} } = options
  const readTools = Object.keys(readers)
  const turns = new Map<string, {
    actor: CommandActor; key: string; expiresAt: number; mutations: { outcome: MutationOutcome }[]
  }>()

  async function actor(headers: Headers, spaceId: string) {
    const user = await identity.user(headers)
    if (!user) throw Object.assign(new Error('authentication required'), { statusCode: 401 })
    const principal = { userId: user.id, spaceId }
    if (!await identity.space(principal)) throw Object.assign(new Error('space not found'), { statusCode: 404 })
    return principal
  }

  api.get<{ Params: Scope }>('/api/spaces/:spaceId/agent', async request => {
    await actor(requestHeaders(request), request.params.spaceId)
    return { configured: !!worker, tools: worker ? tools : [] }
  })

  api.post<{ Params: Scope }>('/api/spaces/:spaceId/agent/sessions', async (request, reply) => {
    const principal = await actor(requestHeaders(request), request.params.spaceId)
    if (!worker) return reply.code(503).send({ error: 'agent unavailable' })
    const sessionId = await worker.newSession(principal)
    return reply.code(201).send({ sessionId })
  })

  api.post<{ Params: Scope & { sessionId: string }; Body: { input?: unknown; key?: unknown } }>(
    '/api/spaces/:spaceId/agent/sessions/:sessionId/turns', async (request, reply) => {
      const principal = await actor(requestHeaders(request), request.params.spaceId)
      if (!worker) return reply.code(503).send({ error: 'agent unavailable' })
      const { input, key } = request.body ?? {}
      if (typeof input !== 'string' || typeof key !== 'string' || !key || key.length > 200) {
        return reply.code(400).send({ error: 'invalid turn' })
      }
      if (!commands || !tools.length) {
        return { ...await worker.run(principal, request.params.sessionId, input), commandOutcome: 'none' }
      }
      const token = randomBytes(32).toString('base64url')
      const turn = { actor: principal, key, expiresAt: Date.now() + 45_000, mutations: [] as { outcome: MutationOutcome }[] }
      turns.set(token, turn)
      try {
        const result = await worker.run(principal, request.params.sessionId, input, { endpoint: options.internalEndpoint(), token, tools, readTools })
        if (!turn.mutations.length) return { ...result, commandOutcome: result.receiptExpected ? 'reconcile' : 'none' }
        const rejected = turn.mutations.every(attempt => attempt.outcome === 'rejected')
        return { ...result, commandOutcome: rejected ? 'rejected' : 'reconcile' }
      } finally {
        turns.delete(token)
      }
    },
  )

  if (!commands || !tools.length) return
  api.post<{ Body: { tool?: unknown; command?: unknown } }>('/internal/agent-command', async (request, reply) => {
    const match = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.authorization ?? '')
    const turn = match ? turns.get(match[1]) : undefined
    if (!turn || turn.expiresAt <= Date.now()) return reply.code(404).send({ error: 'command binding not found' })
    const { tool, command } = request.body ?? {}
    if (typeof tool !== 'string' || !tools.includes(tool)) {
      return reply.code(400).send({ error: 'invalid command' })
    }
    if (Object.hasOwn(readers, tool)) {
      if (!command || typeof command !== 'object' || !('objectId' in command) || typeof command.objectId !== 'string') {
        return reply.code(400).send({ error: 'invalid read' })
      }
      if (!await identity.space(turn.actor)) return reply.code(404).send({ error: 'space not found' })
      return await readers[tool](turn.actor, command.objectId) ?? reply.code(404).send({ error: 'object not found' })
    }
    const attempt: { outcome: MutationOutcome } = { outcome: 'uncertain' }
    turn.mutations.push(attempt)
    if (!isRevisionInput(command)) {
      attempt.outcome = 'rejected'
      return reply.code(400).send({ error: 'invalid command' })
    }
    try {
      const receipt = await commands.apply(turn.actor, { ...command, key: turn.key })
      attempt.outcome = 'confirmed'
      return receipt
    } catch (error) {
      if (error instanceof Error && 'statusCode' in error &&
          (error.statusCode === 400 || error.statusCode === 404 || error.statusCode === 409)) {
        attempt.outcome = 'rejected'
      }
      throw error
    }
  })
  api.get<{ Params: Scope & { key: string } }>('/api/spaces/:spaceId/receipts/:key', async (request, reply) => {
    const principal = await actor(requestHeaders(request), request.params.spaceId)
    const receipt = await commands.receipt(principal, request.params.key)
    return receipt ?? reply.code(404).send({ error: 'receipt not found' })
  })
}
