import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DeepSeekHarness, type RunResult } from '@deepseek-ai/dsh-sdk-client'
import { expect, test } from 'vitest'

const require = createRequire(import.meta.url)
const launcher = require.resolve('@deepseek-ai/dsh/lib/bin.js')
const overlay = fileURLToPath(new URL('./cordis.patch.yml', import.meta.url))

async function runQualification(extraTool = false): Promise<RunResult> {
  const home = await mkdtemp(join(tmpdir(), 'dsh-karval-qualification-'))
  try {
    const patches = [overlay]
    if (extraTool) {
      const negative = join(home, 'unexpected-tool.yml')
      await writeFile(negative, '- id: karval-qualification\n  config:\n    extraTool: true\n')
      patches.push(negative)
    }
    await using harness = new DeepSeekHarness({
      dshBin: launcher,
      profile: 'sdk-minimal',
      patches,
      provider: 'karval-qualification',
      model: 'fixture',
      dshHome: home,
      cwd: home,
      processCwd: home,
      env: { HOME: home, TMPDIR: home, DSH_TELEMETRY_DISABLED: '1' },
      initializeTimeoutMs: 12_000,
      requestTimeoutMs: 8_000,
    })
    await harness.start()
    return await harness.run('Run the qualification tool.')
  } finally {
    await rm(home, { recursive: true, force: true })
  }
}

test('starts the pinned launcher and runs the selected tool through the SDK', async () => {
  expect(execFileSync(process.execPath, [launcher, '--version'], { encoding: 'utf8' }).trim())
    .toBe('0.2.3-alpha.3')
  expect(require('@deepseek-ai/dsh-sdk-client/package.json').version).toBe('0.2.3-alpha.3')
  expect(createRequire(launcher)('@deepseek-ai/cordis/package.json').version).toBe('4.2.0-alpha.2')
  const result = await runQualification()
  const calls = result.events.filter(event => event.type === 'tool/call')
  expect(calls.map(event => event.data.name)).toEqual(['karval_qualification_probe'])
  expect(result.events.filter(event => event.type === 'tool/result').map(event => event.data.message))
    .toMatchObject([{
      toolCallId: calls[0]?.data.callId,
      content: [{ type: 'text', text: 'dsh-karval/qualified:nonce-19' }],
    }])
  expect(result.finalResponse).toBe('dsh-karval/qualified:nonce-19')
}, 20_000)

test('does not qualify or call any tool when the runtime advertises an extra tool', async () => {
  const result = await runQualification(true)
  expect(result.events.some(event => event.type === 'tool/call')).toBe(false)
  expect(result.finalResponse).toBe('dsh-karval/qualification-refused:tool-inventory')
}, 20_000)
