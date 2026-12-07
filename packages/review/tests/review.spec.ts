import { afterAll, beforeAll, expect, test } from 'vitest'
import { productTestDatabase } from '../../../tooling/test-postgres.ts'
import { createReview } from '../src/index.ts'

let fixture: Awaited<ReturnType<typeof productTestDatabase>>
beforeAll(async () => {
  fixture = await productTestDatabase(new URL('../migrations/001_review.sql', import.meta.url))
  await fixture.db.query('CREATE TABLE fixture_record (id text PRIMARY KEY, revision integer, value text)')
  await fixture.db.query("INSERT INTO fixture_record VALUES ('available', 1, 'old'), ('edited', 2, 'newer')")
}, 30_000)
afterAll(async () => { await fixture?.close() }, 20_000)

function reviews() {
  return createReview(fixture.db, async (client, principal, proposal) => {
    if (principal.userId !== 'alice') return null
    const { rows } = await client.query(`UPDATE fixture_record SET revision = revision + 1, value = $3
      WHERE id = $1 AND revision = $2 RETURNING revision`, [proposal.objectId, proposal.objectRevision, proposal.payload.value])
    return rows[0] ? { id: `receipt-${proposal.objectId}`, revision: rows[0].revision } : null
  })
}

test('applies a current proposal through the domain and persists its receipt', async () => {
  const review = reviews()
  const proposal = await review.propose(fixture.member, 'available', 1, { value: 'approved' })
  expect(await review.approve(fixture.member, proposal.id, proposal.revision)).toMatchObject({
    state: 'approved', receipt: { id: 'receipt-available', revision: 2 },
  })
  expect((await fixture.db.query("SELECT revision, value FROM fixture_record WHERE id = 'available'")).rows[0])
    .toEqual({ revision: 2, value: 'approved' })
})

test('refuses foreign actors, stale proposals and changed objects', async () => {
  const review = reviews()
  const proposal = await review.propose(fixture.member, 'edited', 1, { value: 'overwritten' })
  expect(await review.approve(fixture.outsider, proposal.id, 1)).toEqual({ state: 'not-found' })
  expect(await review.approve(fixture.member, proposal.id, 2)).toEqual({ state: 'conflict' })
  expect(await review.approve(fixture.member, proposal.id, 1)).toEqual({ state: 'conflict' })
  expect((await fixture.db.query("SELECT value FROM fixture_record WHERE id = 'edited'")).rows[0].value).toBe('newer')
})
