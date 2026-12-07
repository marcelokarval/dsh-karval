import { afterAll, beforeAll, expect, test } from 'vitest'
import { openDatabase, migrate } from '@dsh-karval/persistence'
import { createIdentity } from '@dsh-karval/identity'
import { temporaryPostgres } from '../../../tooling/test-postgres.ts'
import { createProductApi } from '../src/index.ts'

const origin = 'https://starter.example.test'
const authConfig = { origin, secret: 'fixture-key-for-local-identity-tests-98zxn' }
const alice = { name: 'Alice', email: 'alice@example.test', password: 'fixture-alice-password' }
const bob = { name: 'Bob', email: 'bob@example.test', password: 'fixture-bob-password' }

let pg: Awaited<ReturnType<typeof temporaryPostgres>> | undefined
let pool: ReturnType<typeof openDatabase> | undefined
let app: Awaited<ReturnType<typeof createProductApi>> | undefined
let aliceId: string
const aliceSpace = '2e959410-6cf5-403e-83c3-22290a205575'
const bobSpace = 'b5b5848f-4e70-4ec3-8bde-0fe2921414fe'

beforeAll(async () => {
  pg = await temporaryPostgres()
  pool = openDatabase(pg.connection)
  const migrations = [new URL('../../../packages/identity/migrations/001_identity.sql', import.meta.url)]
  await migrate(pool, migrations)
  await migrate(pool, migrations)
  const seed = createIdentity(pool, authConfig)
  aliceId = (await seed.createAccount(alice)).id
  const bobId = (await seed.createAccount(bob)).id
  await pool.query('INSERT INTO product_space (id, name) VALUES ($1, $2), ($3, $4)', [aliceSpace, 'Espaço Alice', bobSpace, 'Espaço Bob'])
  await pool.query('INSERT INTO product_membership (space_id, user_id) VALUES ($1, $2), ($3, $4)', [aliceSpace, aliceId, bobSpace, bobId])
  app = await createProductApi(pool, authConfig)
}, 30_000)

afterAll(async () => {
  await app?.close()
  await pool?.end()
  await pg?.close()
}, 25_000)

async function signIn() {
  const response = await app!.inject({
    method: 'POST', url: '/api/auth/sign-in/email', headers: { origin },
    payload: { email: alice.email, password: alice.password },
  })
  expect(response.statusCode).toBe(200)
  const cookie = response.cookies.find(item => item.name.endsWith('session_token'))!
  expect(cookie).toMatchObject({ secure: true, httpOnly: true, sameSite: 'Lax' })
  return `${cookie.name}=${cookie.value}`
}

test('returns profile and only the member’s spaces, then invalidates the session on logout', async () => {
  const cookie = await signIn()
  const profile = await app!.inject({ url: '/api/profile', headers: { cookie } })
  expect(profile.json()).toEqual({ user: { id: aliceId, name: 'Alice', email: alice.email }, spaces: [
    { id: aliceSpace, name: 'Espaço Alice' },
  ] })
  expect((await app!.inject({ url: `/api/spaces/${aliceSpace}`, headers: { cookie } })).statusCode).toBe(200)
  const logout = await app!.inject({ method: 'POST', url: '/api/auth/sign-out', headers: { cookie, origin } })
  expect(logout.statusCode).toBe(200)
  expect((await app!.inject({ url: '/api/profile', headers: { cookie } })).statusCode).toBe(401)
})

test('rejects foreign spaces, wrong-origin writes, and public sign-up', async () => {
  const cookie = await signIn()
  const foreign = await app!.inject({ url: `/api/spaces/${bobSpace}`, headers: { cookie } })
  expect(foreign.statusCode).toBe(404)
  expect(foreign.body).not.toContain('Espaço Bob')
  const denied = await app!.inject({ method: 'POST', url: '/api/auth/sign-out', headers: {
    cookie, origin: 'https://other.example.test',
  } })
  expect(denied.statusCode).toBe(403)
  expect((await app!.inject({ url: '/api/profile', headers: { cookie } })).statusCode).toBe(200)
  expect((await app!.inject({ method: 'POST', url: '/api/auth/sign-up/email', headers: { origin }, payload: bob })).statusCode).toBe(404)
})
