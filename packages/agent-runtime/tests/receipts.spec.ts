import { afterAll, beforeAll, expect, test } from 'vitest'
import { productTestDatabase } from '../../../tooling/test-postgres.ts'
import { createCommandService } from '../src/index.ts'

let fixture: Awaited<ReturnType<typeof productTestDatabase>>
beforeAll(async () => {
  fixture = await productTestDatabase(new URL('../migrations/001_session_binding.sql', import.meta.url))
  await fixture.db.query('CREATE TABLE fixture_revision (id text PRIMARY KEY, revision integer NOT NULL, value text NOT NULL)')
  await fixture.db.query("INSERT INTO fixture_revision VALUES ('sample', 0, 'initial')")
}, 30_000)
afterAll(async () => { await fixture?.close() }, 20_000)

test('stores exactly one confirmed result, rejects stale input and reconciles replay by receipt', async () => {
  const commands = createCommandService(fixture.db, async (db, _actor, command) => {
    const { rows: [row] } = await db.query(`UPDATE fixture_revision SET revision = revision + 1, value = $3
      WHERE id = $1 AND revision = $2 RETURNING revision, value`, [command.objectId, command.expectedRevision, command.value])
    return row ?? null
  })
  const input = { key: 'command-1', objectId: 'sample', expectedRevision: 0, value: 'confirmed' }
  expect(await commands.receipt(fixture.member, input.key)).toBeNull()
  const [first, second] = await Promise.all([commands.apply(fixture.member, input), commands.apply(fixture.member, input)])
  expect(first).toEqual(second)
  expect(first).toMatchObject({ revision: 1, value: 'confirmed' })
  expect(await commands.receipt(fixture.member, input.key)).toEqual(first)
  expect(await commands.receipt(fixture.outsider, input.key)).toBeNull()
  await expect(commands.apply(fixture.member, { ...input, value: 'different' })).rejects.toMatchObject({ statusCode: 409 })
  await expect(commands.apply(fixture.member, { ...input, key: 'stale' })).rejects.toMatchObject({ statusCode: 409 })
  await expect(commands.apply(fixture.outsider, { ...input, key: 'outsider', expectedRevision: 1 })).rejects.toMatchObject({ statusCode: 404 })
  expect(await commands.receipt(fixture.member, 'stale')).toBeNull()
  expect((await fixture.db.query('SELECT revision FROM fixture_revision')).rows[0].revision).toBe(1)
})
