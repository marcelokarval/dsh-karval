import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { productTestDatabase } from '../../../tooling/test-postgres.ts'
import { createWorker } from '../src/index.ts'

let fixture: Awaited<ReturnType<typeof productTestDatabase>>
let state: string
beforeAll(async () => {
  fixture = await productTestDatabase(
    new URL('../migrations/001_session_binding.sql', import.meta.url),
    new URL('../migrations/002_session_history.sql', import.meta.url),
  )
  state = await mkdtemp(join(tmpdir(), 'karval-worker-'))
}, 30_000)
afterAll(async () => {
  if (state) await rm(state, { recursive: true, force: true })
  await fixture?.close()
}, 25_000)

test('starts the official worker without tools and resumes the same bound session on a new process', async () => {
  const first = createWorker(fixture.db, { stateDirectory: state })
  const id = await first.newSession(fixture.member)
  await expect(first.run(fixture.outsider, id, 'No access')).rejects.toMatchObject({ statusCode: 404 })
  await expect(first.run(fixture.member, id, '/unbound-command')).rejects.toMatchObject({ statusCode: 400 })
  expect(await first.run(fixture.member, id, 'First input')).toMatchObject({
    sessionId: id, tools: [], resumed: false, response: 'Nenhum modelo externo configurado.',
  })
  const restarted = createWorker(fixture.db, { stateDirectory: state })
  expect(await restarted.run(fixture.member, id, 'Second input')).toMatchObject({
    sessionId: id, tools: [], resumed: true, response: 'Nenhum modelo externo configurado.',
  })
}, 60_000)

test('refuses an actual extra tool before issuing any prompt', async () => {
  const patch = join(state, 'extra-tool.yml')
  await writeFile(patch, '- id: tool-fs\n  disabled: false\n')
  const worker = createWorker(fixture.db, { stateDirectory: state, patches: [patch] })
  const id = await worker.newSession(fixture.member)
  await expect(worker.run(fixture.member, id, 'Must not run')).rejects.toThrow(/unexpected tool inventory/i)
  expect((await fixture.db.query('SELECT started FROM agent_session WHERE id = $1', [id])).rows[0].started).toBe(false)
}, 40_000)

test('recovers the unchanged session ID when interruption preceded SDK admission', async () => {
  const worker = createWorker(fixture.db, { stateDirectory: state })
  const id = await worker.newSession(fixture.member)
  // This is the durable state left by an earlier worker that stopped before sending the prompt.
  await fixture.db.query('UPDATE agent_session SET started = true WHERE id = $1', [id])
  expect(await worker.run(fixture.member, id, 'Explicit new input')).toMatchObject({ sessionId: id, resumed: false })
}, 40_000)

test('resumes after the subprocess exits during an admitted turn without resending its input', async () => {
  const patch = join(state, 'interrupt-model.yml')
  const plugin = new URL('./interrupted-model.ts', import.meta.url).href
  await writeFile(patch, `- insert:\n    - id: interrupted-model\n      name: ${JSON.stringify(plugin)}\n`)
  const config = { stateDirectory: state, patches: [patch], provider: 'interrupted-fixture', model: 'fixture' }
  const worker = createWorker(fixture.db, config)
  const id = await worker.newSession(fixture.member)
  await expect(worker.run(fixture.member, id, 'interrupt after admission')).rejects.toThrow(/runtime exited|input closed/i)
  expect((await fixture.db.query('SELECT started, history_confirmed FROM agent_session WHERE id = $1', [id])).rows[0])
    .toEqual({ started: true, history_confirmed: false })
  const restarted = createWorker(fixture.db, config)
  expect(await restarted.run(fixture.member, id, 'explicit second input')).toMatchObject({
    sessionId: id, resumed: true, response: 'interrupt after admission | explicit second input',
  })
  expect((await fixture.db.query('SELECT history_confirmed FROM agent_session WHERE id = $1', [id])).rows[0].history_confirmed).toBe(true)
}, 60_000)

test('does not silently start over when previously confirmed history cannot be found', async () => {
  const worker = createWorker(fixture.db, { stateDirectory: state })
  const id = await worker.newSession(fixture.member)
  await fixture.db.query('UPDATE agent_session SET started = true, history_confirmed = true WHERE id = $1', [id])
  await expect(worker.run(fixture.member, id, 'Do not start over')).rejects.toThrow(/saved agent history unavailable/i)
  expect((await fixture.db.query('SELECT history_confirmed FROM agent_session WHERE id = $1', [id])).rows[0].history_confirmed).toBe(true)
}, 40_000)
