import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { Identity } from '@dsh-karval/identity'

export function requestHeaders(request: FastifyRequest): Headers {
  const headers = new Headers()
  for (const [name, value] of Object.entries(request.headers)) {
    for (const entry of Array.isArray(value) ? value : [value]) {
      if (entry !== undefined) headers.append(name, entry)
    }
  }
  return headers
}

export function registerIdentityRoutes(api: FastifyInstance, identity: Identity, origin: string) {
  for (const path of ['/api/auth/sign-in/email', '/api/auth/sign-out']) {
    api.post(path, async (request, reply) => {
      const headers = requestHeaders(request)
      headers.delete('content-length')
      headers.delete('transfer-encoding')
      headers.set('content-type', 'application/json')
      const response = await identity.authRequest(new Request(new URL(path, origin), {
        method: 'POST', headers,
        body: request.body === undefined ? undefined : JSON.stringify(request.body),
      }))
      const cookies = response.headers.getSetCookie()
      if (cookies.length) reply.header('set-cookie', cookies)
      reply.header('cache-control', 'no-store')
      const type = response.headers.get('content-type')
      if (type) reply.type(type)
      return reply.code(response.status).send(await response.text())
    })
  }

  api.get('/api/profile', async (request, reply) => {
    const user = await identity.user(requestHeaders(request))
    if (!user) return reply.code(401).send({ error: 'authentication required' })
    return { user, spaces: await identity.spaces(user.id) }
  })

  api.get<{ Params: { spaceId: string } }>('/api/spaces/:spaceId', async (request, reply) => {
    const user = await identity.user(requestHeaders(request))
    if (!user) return reply.code(401).send({ error: 'authentication required' })
    const space = await identity.space({ userId: user.id, spaceId: request.params.spaceId })
    if (!space) return reply.code(404).send({ error: 'space not found' })
    return { space }
  })
}
