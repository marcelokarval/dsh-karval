import { afterAll, beforeAll, expect, test } from 'vitest'
import { productTestDatabase } from '../../../tooling/test-postgres.ts'
import { createPrivateFiles } from '../src/index.ts'

let fixture: Awaited<ReturnType<typeof productTestDatabase>>
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a41sAAAAASUVORK5CYII=', 'base64')
beforeAll(async () => { fixture = await productTestDatabase(new URL('../migrations/001_files.sql', import.meta.url)) }, 30_000)
afterAll(async () => { await fixture?.close() }, 20_000)

test('reads back the private attachment only as the authorized member', async () => {
  const files = createPrivateFiles(fixture.db)
  const reference = await files.admit(fixture.member, png, 'image/png')
  const download = await files.download(fixture.member, reference.id)
  expect(download?.bytes).toEqual(png)
  expect(download?.headers).toMatchObject({
    'content-type': 'application/octet-stream', 'cache-control': 'private, no-store',
    'x-content-type-options': 'nosniff',
  })
  expect(download?.headers['content-disposition']).toMatch(/^attachment;/)
  expect(await files.download(fixture.outsider, reference.id)).toBeUndefined()
})

test('rejects invalid, mismatched, oversized and unauthorized uploads before making a reference', async () => {
  const files = createPrivateFiles(fixture.db)
  const before = await fixture.db.query('SELECT id FROM private_file ORDER BY id')
  await expect(files.admit(fixture.member, Buffer.from('not a PNG'), 'image/png')).rejects.toMatchObject({ statusCode: 415 })
  await expect(files.admit(fixture.member, png, 'image/jpeg')).rejects.toMatchObject({ statusCode: 415 })
  await expect(files.admit(fixture.member, Buffer.alloc(10 * 1024 * 1024 + 1), 'image/png')).rejects.toMatchObject({ statusCode: 413 })
  await expect(files.admit(fixture.outsider, png, 'image/png')).rejects.toMatchObject({ statusCode: 404 })
  expect((await fixture.db.query('SELECT id FROM private_file ORDER BY id')).rows).toEqual(before.rows)
})
