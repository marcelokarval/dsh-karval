import { afterAll, beforeAll, expect, test } from 'vitest'
import { productTestDatabase } from '../../../tooling/test-postgres.ts'
import { createNotifications } from '../src/index.ts'

let fixture: Awaited<ReturnType<typeof productTestDatabase>>
beforeAll(async () => { fixture = await productTestDatabase(new URL('../migrations/001_notifications.sql', import.meta.url)) }, 30_000)
afterAll(async () => { await fixture?.close() }, 20_000)

test('projects only confirmed events for members and deduplicates source identities', async () => {
  const notifications = createNotifications(fixture.db)
  const event = { id: 'confirmed-1', spaceId: fixture.member.spaceId, title: 'Recebido' }
  await notifications.consume({ ...event, state: 'unconfirmed' })
  expect(await notifications.list(fixture.member)).toEqual([])
  await notifications.consume({ ...event, state: 'confirmed' })
  await notifications.consume({ ...event, state: 'confirmed' })
  expect(await notifications.list(fixture.member)).toEqual([{ id: 'confirmed-1', title: 'Recebido' }])
  expect(await notifications.list(fixture.outsider)).toEqual([])
})
