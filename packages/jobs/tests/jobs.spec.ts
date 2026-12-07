import { afterAll, beforeAll, expect, test } from 'vitest'
import { productTestDatabase } from '../../../tooling/test-postgres.ts'
import { createJobs } from '../src/index.ts'

let fixture: Awaited<ReturnType<typeof productTestDatabase>>
beforeAll(async () => {
  fixture = await productTestDatabase(new URL('../migrations/001_jobs.sql', import.meta.url))
  await fixture.db.query('CREATE TABLE fixture_effect (operation_key text PRIMARY KEY, receipt text NOT NULL)')
}, 30_000)
afterAll(async () => { await fixture?.close() }, 20_000)

test('completes an interrupted job by reconciling the original domain receipt', async () => {
  const jobs = createJobs(fixture.db)
  const job = await jobs.enqueue(fixture.member, 'import-a')
  await jobs.begin(fixture.member, job.id)
  await fixture.db.query("INSERT INTO fixture_effect VALUES ('import-a', 'receipt-a')")
  const receipt = await jobs.reconcile(fixture.member, job.id, async (client, current) =>
    (await client.query('SELECT receipt FROM fixture_effect WHERE operation_key = $1', [current.operationKey])).rows[0]?.receipt)
  expect(receipt).toMatchObject({ state: 'confirmed', operationKey: 'import-a', receipt: 'receipt-a', attempts: 1 })
  expect((await jobs.enqueue(fixture.member, 'import-a')).id).toBe(job.id)
  expect(await jobs.begin(fixture.member, job.id)).toBeNull()
  expect((await fixture.db.query('SELECT * FROM fixture_effect')).rowCount).toBe(1)
})

test('requires reconciliation before a retry and preserves the operation key without a receipt', async () => {
  const jobs = createJobs(fixture.db)
  const job = await jobs.enqueue(fixture.member, 'import-b')
  await jobs.begin(fixture.member, job.id)
  expect(await jobs.begin(fixture.member, job.id)).toBeNull()
  expect(await jobs.reconcile(fixture.outsider, job.id, async () => 'foreign')).toBeNull()
  expect(await jobs.reconcile(fixture.member, job.id, async () => undefined)).toMatchObject({
    operationKey: 'import-b', state: 'recoverable', receipt: null, attempts: 1,
  })
  expect(await jobs.begin(fixture.member, job.id)).toMatchObject({ operationKey: 'import-b', attempts: 2 })
})
