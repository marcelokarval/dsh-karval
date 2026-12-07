import { betterAuth } from 'better-auth'
import type { Database, Transaction } from '@dsh-karval/persistence'

export interface IdentityConfig {
  readonly origin: string
  readonly secret: string
}

export interface Principal {
  readonly userId: string
  readonly spaceId: string
}

interface Space {
  id: string
  name: string
}

export function canonicalOrigin(value: string): string {
  const url = new URL(value)
  const loopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]'
  if (value !== url.origin || !(url.protocol === 'https:' || (url.protocol === 'http:' && loopback))) {
    throw new Error('Configure an HTTPS origin or a local HTTP loopback origin')
  }
  return url.origin
}

export async function findSpace(db: Database | Transaction, principal: Principal): Promise<Space | undefined> {
  const result = await db.query<Space>(`SELECT space.id, space.name FROM product_space space
    JOIN product_membership member ON member.space_id = space.id
    WHERE member.user_id = $1 AND space.id::text = $2`, [principal.userId, principal.spaceId])
  return result.rows[0]
}

export function createIdentity(db: Database, config: IdentityConfig) {
  const origin = canonicalOrigin(config.origin)
  if (config.secret.length < 32) throw new Error('Identity secret must have at least 32 characters')
  const auth = betterAuth({
    database: db,
    baseURL: origin,
    secret: config.secret,
    trustedOrigins: [origin],
    emailAndPassword: { enabled: true, autoSignIn: false },
    session: { expiresIn: 8 * 60 * 60, disableSessionRefresh: true },
    advanced: { useSecureCookies: origin.startsWith('https:') },
    telemetry: { enabled: false },
  })

  return {
    authRequest: (request: Request) => auth.handler(request),
    async createAccount(input: { name: string; email: string; password: string }) {
      const { user } = await auth.api.signUpEmail({ body: input })
      return { id: user.id }
    },
    async user(headers: Headers) {
      const result = await auth.api.getSession({ headers })
      if (!result) return null
      const { id, name, email } = result.user
      return { id, name, email }
    },
    async spaces(userId: string) {
      const result = await db.query<Space>(`SELECT space.id, space.name FROM product_space space
        JOIN product_membership member ON member.space_id = space.id
        WHERE member.user_id = $1 ORDER BY space.name, space.id`, [userId])
      return result.rows
    },
    space: (principal: Principal) => findSpace(db, principal),
  }
}

export type Identity = ReturnType<typeof createIdentity>
