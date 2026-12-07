import { inTransaction, type Database, type Transaction } from '@dsh-karval/persistence'

interface Actor {
  userId: string
  spaceId: string
}

interface Job {
  id: string
  operationKey: string
  state: 'pending' | 'running' | 'recoverable' | 'confirmed'
  attempts: number
  receipt: string | null
}

const jobFields = 'id, operation_key AS "operationKey", state, attempts, receipt'
const scopedJob = `id::text = $1 AND space_id::text = $2 AND actor_id = $3 AND EXISTS (
  SELECT FROM product_membership member WHERE member.space_id = durable_job.space_id AND member.user_id = $3
)`

export function createJobs(db: Database) {
  return {
    async enqueue(actor: Actor, operationKey: string): Promise<Job> {
      const { rows: [job] } = await db.query<Job>(`INSERT INTO durable_job (space_id, actor_id, operation_key)
        SELECT space_id, user_id, $3 FROM product_membership WHERE space_id::text = $1 AND user_id = $2
        ON CONFLICT (space_id, actor_id, operation_key) DO UPDATE SET operation_key = EXCLUDED.operation_key
        RETURNING ${jobFields}`, [actor.spaceId, actor.userId, operationKey])
      if (!job) throw Object.assign(new Error('space not found'), { statusCode: 404 })
      return job
    },
    async begin(actor: Actor, id: string): Promise<Job | null> {
      const { rows: [job] } = await db.query<Job>(`UPDATE durable_job SET state = 'running', attempts = attempts + 1
        WHERE ${scopedJob} AND state IN ('pending', 'recoverable') RETURNING ${jobFields}`, [id, actor.spaceId, actor.userId])
      return job ?? null
    },
    // Call only after the attempt has ended or its worker has been stopped.
    reconcile(actor: Actor, id: string, lookupReceipt: (tx: Transaction, job: Job) => Promise<string | undefined>) {
      return inTransaction(db, async client => {
        const { rows: [job] } = await client.query<Job>(`SELECT ${jobFields} FROM durable_job WHERE ${scopedJob} FOR UPDATE`, [id, actor.spaceId, actor.userId])
        if (!job || job.state === 'pending' || job.state === 'confirmed') return job ?? null
        const receipt = await lookupReceipt(client, job)
        const { rows: [updated] } = await client.query<Job>(`UPDATE durable_job SET state = $2, receipt = $3
          WHERE id = $1 RETURNING ${jobFields}`, [id, receipt ? 'confirmed' : 'recoverable', receipt || null])
        return updated
      })
    },
  }
}
