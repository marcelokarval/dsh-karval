import { Context } from '@deepseek-ai/cordis'
import { expect, test } from 'vitest'
import { mountComposition, resolveComposition } from '../src/index.ts'

test('resolves the three base profiles without selecting business modules', () => {
  expect(resolveComposition('cordis', []).capabilities).toEqual(['cordis'])
  expect(resolveComposition('agent-worker', []).capabilities).toEqual(['cordis', 'dsh-sdk'])
  expect(resolveComposition('web-starter', []).capabilities).toEqual([
    'cordis', 'dsh-sdk', 'product-api', 'web-shell',
  ])
})

test('rejects a missing selected dependency without mounting anything', () => {
  let mounted = false
  expect(() => resolveComposition('cordis', [{
    id: 'consumer', requires: ['omitted'], mount: () => { mounted = true },
  }])).toThrow(/consumer.*omitted/)
  expect(mounted).toBe(false)
})

test('rejects duplicate IDs, including built-ins, and cycles', () => {
  expect(() => resolveComposition('cordis', [{ id: 'x' }, { id: 'x' }])).toThrow(/duplicate.*x/i)
  expect(() => resolveComposition('cordis', [{ id: 'dsh-sdk' }])).toThrow(/reserved.*dsh-sdk/i)
  expect(() => resolveComposition('cordis', [
    { id: 'a', requires: ['b'] }, { id: 'b', requires: ['a'] },
  ])).toThrow(/cycle.*a.*b/i)
})

test('mounts scoped Cordis services and detaches in reverse order without deleting data', async () => {
  const ctx = new Context()
  const stored = new Map<string, number>()
  const lifecycle: string[] = []
  const store = {
    id: 'store',
    mount(scope: Context) {
      scope.provide('fixtureStore', stored)
      lifecycle.push('mount store')
      return () => { lifecycle.push('dispose store') }
    },
  }
  const consumer = {
    id: 'consumer', requires: ['store'],
    mount(scope: Context) {
      const persistence: Map<string, number> = scope.get('fixtureStore')
      persistence.set('draft', 7)
      lifecycle.push('mount consumer')
      return () => {
        expect(scope.get('fixtureStore')).toBe(persistence)
        lifecycle.push('dispose consumer')
      }
    },
  }
  try {
    const resolved = resolveComposition('cordis', [consumer, store])
    expect(resolved.modules.map(module => module.id)).toEqual(['store', 'consumer'])
    const dispose = await mountComposition(ctx, resolved)
    expect(ctx.get('fixtureStore')).toBe(stored)
    await Promise.all([dispose(), dispose()])
    expect(ctx.get('fixtureStore')).toBeUndefined()
    expect(stored.get('draft')).toBe(7)
    expect(lifecycle).toEqual(['mount store', 'mount consumer', 'dispose consumer', 'dispose store'])
    const disposeRemount = await mountComposition(ctx, resolveComposition('cordis', [store]))
    expect(ctx.get('fixtureStore').get('draft')).toBe(7)
    await disposeRemount()
  } finally {
    await ctx.fiber.dispose()
  }
})

test('rolls back successfully started modules if a later module fails', async () => {
  const ctx = new Context()
  try {
    const resolved = resolveComposition('cordis', [
      { id: 'first', mount(scope) { scope.provide('fixtureService', true) } },
      { id: 'broken', requires: ['first'], mount() { throw new Error('fixture startup failed') } },
    ])
    await expect(mountComposition(ctx, resolved)).rejects.toThrow('fixture startup failed')
    expect(ctx.get('fixtureService')).toBeUndefined()
  } finally {
    await ctx.fiber.dispose()
  }
})
