import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

function manifest(path: string) {
  return JSON.parse(readFileSync(new URL(`../${path}/package.json`, import.meta.url), 'utf8'))
}

test('defines the executable entry point of each application', () => {
  expect(manifest('apps/api')).toMatchObject({
    name: '@dsh-karval/api', scripts: { 'dev:starter': 'node src/starter.ts' },
  })
  expect(manifest('apps/web')).toMatchObject({ name: '@dsh-karval/web', scripts: { dev: 'vite' } })
  expect(manifest('apps/worker')).toMatchObject({
    name: '@dsh-karval/worker', scripts: { dev: 'node src/index.ts' },
  })
})

test('declares each distinct optional package and keeps the runtime pins', () => {
  for (const name of ['persistence', 'identity', 'agent-runtime', 'web-shell', 'private-files', 'jobs', 'review', 'notifications']) {
    expect(manifest(`packages/${name}`).name).toBe(`@dsh-karval/${name}`)
  }
  expect(manifest('packages/agent-runtime').dependencies).toMatchObject({
    '@deepseek-ai/dsh': '0.2.3-alpha.3', '@deepseek-ai/dsh-sdk-client': '0.2.3-alpha.3',
  })
  expect(manifest('packages/composition').dependencies['@deepseek-ai/cordis']).toBe('4.2.0-alpha.2')
})
