import type { ConfigureModules } from './starter-probe.ts'
import { neutralEditor } from './starter-probe.ts'

export const configureNotes: ConfigureModules = (db, spaceId) => neutralEditor(db, 'fixture-notes', 'Notas', spaceId)
