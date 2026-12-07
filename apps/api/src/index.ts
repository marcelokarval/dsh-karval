import Fastify, { type FastifyInstance } from 'fastify'
import { canonicalOrigin, createIdentity, type Identity, type IdentityConfig } from '@dsh-karval/identity'
import type { Database } from '@dsh-karval/persistence'
import { registerIdentityRoutes } from './identity-routes.ts'

export function createProductApi(
  db: Database,
  config: IdentityConfig,
  register?: (api: FastifyInstance, identity: Identity) => void,
) {
  const origin = canonicalOrigin(config.origin)
  const identity = createIdentity(db, config)
  const api = Fastify({ bodyLimit: 64 * 1024, requestTimeout: 15_000 })
  api.addHook('onRequest', async (request, reply) => {
    reply.header('cache-control', 'no-store')
    if (request.method === 'GET' || request.method === 'HEAD') return
    if (request.headers.origin !== origin && request.routeOptions.url !== '/internal/agent-command') {
      return reply.code(403).send({ error: 'origin not allowed' })
    }
  })
  api.setErrorHandler((error, _request, reply) => {
    const status = error instanceof Error && 'statusCode' in error && typeof error.statusCode === 'number' ? error.statusCode : 500
    return reply.code(status >= 400 && status <= 599 ? status : 500).send({
      error: status >= 400 && status < 500 && error instanceof Error ? error.message : 'request unavailable',
    })
  })
  registerIdentityRoutes(api, identity, origin)
  register?.(api, identity)
  return api
}
