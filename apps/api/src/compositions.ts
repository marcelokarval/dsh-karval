import type { FastifyInstance } from 'fastify'
import type { Identity } from '@dsh-karval/identity'
import type { CompositionModule } from '@dsh-karval/composition'

export interface WebContribution {
  id: string
  label: string
  kind: 'revision-editor'
}

export interface StarterModule extends CompositionModule {
  view?: Omit<WebContribution, 'id'>
  register?(api: FastifyInstance, identity: Identity): void
}

export const starterModules: readonly StarterModule[] = Object.freeze([])
