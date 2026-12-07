import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { Identity } from '@dsh-karval/identity'
import type { WebContribution } from './compositions.ts'
import { requestHeaders } from './identity-routes.ts'

export async function resolveActor(identity: Identity, request: FastifyRequest, spaceId: string) {
  const user = await identity.user(requestHeaders(request))
  if (!user) throw Object.assign(new Error('authentication required'), { statusCode: 401 })
  const actor = { userId: user.id, spaceId }
  if (!await identity.space(actor)) throw Object.assign(new Error('space not found'), { statusCode: 404 })
  return actor
}

export function registerCompositionRoutes(api: FastifyInstance, identity: Identity, contributions: readonly WebContribution[]) {
  api.get<{ Params: { spaceId: string } }>('/api/spaces/:spaceId/composition', async request => {
    await resolveActor(identity, request, request.params.spaceId)
    return { contributions }
  })
}
