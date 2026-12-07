import type { Principal } from '@dsh-karval/identity'
import { inTransaction, type Database, type Transaction } from '@dsh-karval/persistence'

interface Proposal {
  id: string
  objectId: string
  objectRevision: number
  revision: number
  payload: Record<string, unknown>
  receipt: { id: string; revision: number } | null
}

const fields = 'id, object_id AS "objectId", object_revision AS "objectRevision", revision, payload, receipt'

export function createReview(
  db: Database,
  apply: (tx: Transaction, actor: Principal, proposal: Proposal) => Promise<Proposal['receipt']>,
) {
  return {
    async propose(actor: Principal, objectId: string, objectRevision: number, payload: Proposal['payload']) {
      const { rows: [proposal] } = await db.query<Proposal>(`INSERT INTO review_proposal (space_id, author_id, object_id, object_revision, payload)
        SELECT space_id, user_id, $3, $4, $5 FROM product_membership WHERE space_id::text = $1 AND user_id = $2
        RETURNING ${fields}`, [actor.spaceId, actor.userId, objectId, objectRevision, payload])
      if (!proposal) throw Object.assign(new Error('space not found'), { statusCode: 404 })
      return proposal
    },
    approve(actor: Principal, id: string, expectedRevision: number) {
      return inTransaction(db, async client => {
        const { rows: [proposal] } = await client.query<Proposal>(`SELECT ${fields} FROM review_proposal
          WHERE id::text = $1 AND space_id::text = $2 AND EXISTS (
            SELECT FROM product_membership WHERE space_id = review_proposal.space_id AND user_id = $3
          ) FOR UPDATE`, [id, actor.spaceId, actor.userId])
        if (!proposal) return { state: 'not-found' } as const
        if (proposal.revision !== expectedRevision || proposal.receipt) return { state: 'conflict' } as const
        const receipt = await apply(client, actor, proposal)
        if (!receipt) return { state: 'conflict' } as const
        await client.query(`UPDATE review_proposal SET revision = revision + 1,
          approved_by = $2, approved_at = now(), receipt = $3 WHERE id = $1`, [id, actor.userId, receipt])
        return { state: 'approved', receipt } as const
      })
    },
  }
}
