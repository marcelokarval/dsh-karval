import { randomUUID } from 'node:crypto'
import { migrate } from '../../../packages/persistence/src/index.ts'
import { createPrivateFiles, maxUploadBytes } from '../../../packages/private-files/src/index.ts'
import { createJobs } from '../../../packages/jobs/src/index.ts'
import { createReview } from '../../../packages/review/src/index.ts'
import { createNotifications } from '../../../packages/notifications/src/index.ts'
import { resolveActor } from '../../../apps/api/src/composition-routes.ts'
import { applyNeutralRevision, neutralEditor, type ConfigureModules } from './starter-probe.ts'

type Scope = { spaceId: string }

export const configureRecords: ConfigureModules = async (db, space) => {
  const selected = await neutralEditor(db, 'fixture-records', 'Registros', space)
  await migrate(db, [
    new URL('../../../packages/private-files/migrations/001_files.sql', import.meta.url),
    new URL('../../../packages/jobs/migrations/001_jobs.sql', import.meta.url),
    new URL('../../../packages/review/migrations/001_review.sql', import.meta.url),
    new URL('../../../packages/notifications/migrations/001_notifications.sql', import.meta.url),
  ])
  const files = createPrivateFiles(db)
  const jobs = createJobs(db)
  const notices = createNotifications(db)
  const review = createReview(db, async (tx, actor, proposal) => {
    if (typeof proposal.payload.value !== 'string') return null
    const result = await applyNeutralRevision(tx, actor, 'fixture-records', {
      objectId: proposal.objectId, expectedRevision: proposal.objectRevision, value: proposal.payload.value,
    })
    return result ? { id: randomUUID(), revision: result.revision } : null
  })
  selected.modules.push(
    { id: 'jobs' },
    { id: 'notifications', register(app, identity) {
      app.get<{ Params: Scope }>('/api/spaces/:spaceId/notifications', async request =>
        notices.list(await resolveActor(identity, request, request.params.spaceId)))
    } },
    { id: 'private-files', requires: ['jobs', 'notifications'], register(app, identity) {
      void app.register(async routes => {
        routes.addContentTypeParser(['image/png', 'image/jpeg', 'application/pdf'], { parseAs: 'buffer', bodyLimit: maxUploadBytes }, (_request, body, done) => done(null, body))
        routes.post<{ Params: Scope; Body: unknown }>('/api/spaces/:spaceId/files', { bodyLimit: maxUploadBytes }, async (request, reply) => {
          const actor = await resolveActor(identity, request, request.params.spaceId)
          if (!Buffer.isBuffer(request.body)) return reply.code(415).send({ error: 'file required' })
          const file = await files.admit(actor, request.body, request.headers['content-type'] ?? '')
          const job = await jobs.enqueue(actor, `file:${file.id}`)
          await notices.consume({ id: file.id, spaceId: actor.spaceId, title: 'Arquivo recebido', state: 'confirmed' })
          return reply.code(201).send({ file, job })
        })
        routes.get<{ Params: Scope & { id: string } }>('/api/spaces/:spaceId/files/:id', async (request, reply) => {
          const actor = await resolveActor(identity, request, request.params.spaceId)
          const file = await files.download(actor, request.params.id)
          if (!file) return reply.code(404).send({ error: 'file not found' })
          return reply.headers(file.headers).send(file.bytes)
        })
      })
    } },
    { id: 'review', requires: ['fixture-records'], register(app, identity) {
      app.post<{ Params: Scope; Body: { objectRevision?: unknown; value?: unknown } }>('/api/spaces/:spaceId/reviews', async (request, reply) => {
        const actor = await resolveActor(identity, request, request.params.spaceId)
        const { objectRevision, value } = request.body ?? {}
        if (typeof objectRevision !== 'number' || !Number.isSafeInteger(objectRevision) || objectRevision < 0 || typeof value !== 'string' || value.length > 4096) {
          return reply.code(400).send({ error: 'invalid proposal' })
        }
        return reply.code(201).send(await review.propose(actor, 'neutral', objectRevision, { value }))
      })
      app.post<{ Params: Scope & { id: string }; Body: { revision?: unknown } }>('/api/spaces/:spaceId/reviews/:id/approve', async (request, reply) => {
        const actor = await resolveActor(identity, request, request.params.spaceId)
        if (typeof request.body?.revision !== 'number') return reply.code(400).send({ error: 'invalid revision' })
        const result = await review.approve(actor, request.params.id, request.body.revision)
        return reply.code(result.state === 'approved' ? 200 : result.state === 'not-found' ? 404 : 409).send(result)
      })
    } },
  )
  return selected
}
