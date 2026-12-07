import type { Principal } from '@dsh-karval/identity'
import type { Database } from '@dsh-karval/persistence'

interface SourceEvent {
  id: string
  spaceId: string
  title: string
  state: 'confirmed' | 'unconfirmed'
}

export function createNotifications(db: Database) {
  return {
    async consume(event: SourceEvent) {
      if (event.state !== 'confirmed') return
      await db.query(`INSERT INTO product_notification (space_id, id, title) VALUES ($1, $2, $3)
        ON CONFLICT (space_id, id) DO NOTHING`, [event.spaceId, event.id, event.title])
    },
    async list(principal: Principal) {
      const { rows } = await db.query<{ id: string; title: string }>(`SELECT notification.id, notification.title
        FROM product_notification notification JOIN product_membership member ON member.space_id = notification.space_id
        WHERE notification.space_id::text = $1 AND member.user_id = $2
        ORDER BY notification.created_at DESC, notification.id LIMIT 100`, [principal.spaceId, principal.userId])
      return rows
    },
  }
}
