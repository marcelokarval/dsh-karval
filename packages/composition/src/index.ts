import type { Context, Fiber } from '@deepseek-ai/cordis'
import type { CompositionProfile, ModuleManifest } from '@dsh-karval/contracts'

export { Context } from '@deepseek-ai/cordis'

type Dispose = () => void | Promise<void>

export interface CompositionModule extends ModuleManifest {
  mount?(ctx: Context): void | Dispose | Promise<void | Dispose>
}

const profileCapabilities = {
  cordis: ['cordis'],
  'agent-worker': ['cordis', 'dsh-sdk'],
  'web-starter': ['cordis', 'dsh-sdk', 'product-api', 'web-shell'],
} as const satisfies Record<CompositionProfile, readonly string[]>

const reservedIds = new Set<string>(Object.values(profileCapabilities).flat())
const resolvedComposition = Symbol('resolvedComposition')

export interface ResolvedComposition {
  readonly [resolvedComposition]: true
  readonly profile: CompositionProfile
  readonly capabilities: readonly string[]
  readonly modules: readonly CompositionModule[]
}

export function resolveComposition(
  profile: CompositionProfile,
  selectedModules: readonly CompositionModule[],
): ResolvedComposition {
  if (!Object.hasOwn(profileCapabilities, profile)) throw new Error(`Unknown profile: ${profile}`)
  const core = new Set<string>(profileCapabilities[profile])
  const selected = new Map<string, CompositionModule>()
  for (const module of selectedModules) {
    if (!/^[a-z][a-z0-9-]*$/.test(module.id)) throw new Error(`Invalid module ID: ${module.id}`)
    if (reservedIds.has(module.id)) throw new Error(`Reserved module ID: ${module.id}`)
    if (selected.has(module.id)) throw new Error(`Duplicate module ID: ${module.id}`)
    selected.set(module.id, Object.freeze({
      id: module.id,
      requires: Object.freeze([...(module.requires ?? [])].sort()),
      mount: module.mount?.bind(module),
    }))
  }

  const ordered: CompositionModule[] = []
  const visited = new Set<string>()
  const visiting = new Set<string>()

  function visit(id: string): void {
    if (core.has(id) || visited.has(id)) return
    if (visiting.has(id)) throw new Error(`Dependency cycle: ${[...visiting, id].join(' → ')}`)
    const module = selected.get(id)
    if (!module) throw new Error(`Module ${[...visiting].at(-1)} requires unselected dependency ${id}`)
    visiting.add(id)
    for (const dependency of module.requires ?? []) visit(dependency)
    visiting.delete(id)
    visited.add(id)
    ordered.push(module)
  }

  for (const id of [...selected.keys()].sort()) visit(id)
  return Object.freeze({
    [resolvedComposition]: true as const,
    profile,
    capabilities: Object.freeze([...core, ...ordered.map(module => module.id)]),
    modules: Object.freeze(ordered),
  })
}

export async function mountComposition(ctx: Context, resolved: ResolvedComposition): Promise<() => Promise<void>> {
  if (resolved[resolvedComposition] !== true) throw new Error('Resolve the composition before mounting it')
  const fibers: Fiber[] = []

  async function disposeModules(): Promise<void> {
    const errors: unknown[] = []
    for (const fiber of fibers.reverse()) {
      try {
        await fiber.dispose()
      } catch (error) {
        errors.push(error)
      }
    }
    if (errors.length) throw new AggregateError(errors, 'Could not dispose the composition')
  }

  try {
    for (const module of resolved.modules) {
      const { mount } = module
      if (!mount) continue
      const fiber = ctx.plugin({
        name: module.id,
        async apply(scope: Context) {
          const dispose = await mount(scope)
          if (dispose) scope.effect(() => dispose)
        },
      })
      fibers.push(fiber)
      await fiber
    }
  } catch (error) {
    try {
      await disposeModules()
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Could not mount or dispose the composition')
    }
    throw error
  }

  let disposed: Promise<void> | undefined
  return () => (disposed ??= disposeModules())
}
