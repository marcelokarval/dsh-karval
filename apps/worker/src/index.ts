import { parseArgs } from 'node:util'
import { createWorker } from '@dsh-karval/agent-runtime'
import { resolveComposition } from '@dsh-karval/composition'
import { openDatabase, migrate } from '../../../packages/persistence/src/index.ts'

const { values } = parseArgs({ options: {
  user: { type: 'string' }, space: { type: 'string' }, session: { type: 'string' }, prompt: { type: 'string' },
} })

const { DATABASE_URL, DSH_KARVAL_STATE, DEEPSEEK_API_KEY, DSH_MODEL } = process.env
if (!DATABASE_URL || !DSH_KARVAL_STATE || !values.user || !values.space || !values.prompt) {
  throw new Error('Provide DATABASE_URL, DSH_KARVAL_STATE and --user, --space, --prompt; --session resumes an existing session')
}

const profile = resolveComposition('agent-worker', [])
const db = openDatabase({ connectionString: DATABASE_URL })
try {
  await migrate(db, [
    new URL('../../../packages/identity/migrations/001_identity.sql', import.meta.url),
    new URL('../../../packages/agent-runtime/migrations/001_session_binding.sql', import.meta.url),
    new URL('../../../packages/agent-runtime/migrations/002_session_history.sql', import.meta.url),
  ])
  const worker = createWorker(db, {
    stateDirectory: DSH_KARVAL_STATE,
    ...(DEEPSEEK_API_KEY && DSH_MODEL ? { provider: 'deepseek-official', model: DSH_MODEL, deepseekKey: DEEPSEEK_API_KEY } : {}),
  })
  const actor = { userId: values.user, spaceId: values.space }
  const sessionId = values.session ?? await worker.newSession(actor)
  console.log(JSON.stringify({ profile: profile.profile, ...await worker.run(actor, sessionId, values.prompt) }))
} finally {
  await db.end()
}
