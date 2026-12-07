export type CompositionProfile = 'cordis' | 'agent-worker' | 'web-starter'

export interface ModuleManifest {
  readonly id: string
  readonly requires?: readonly string[]
}
