import { fileTypeFromBuffer } from 'file-type'
import { findSpace, type Principal } from '@dsh-karval/identity'
import type { Database } from '@dsh-karval/persistence'

export const maxUploadBytes = 10 * 1024 * 1024
const pngEnd = Buffer.from('0000000049454e44ae426082', 'hex')

function reject(statusCode: number, message: string): never {
  throw Object.assign(new Error(message), { statusCode })
}

function completeFile(bytes: Buffer, mime: string): boolean {
  switch (mime) {
    case 'application/pdf': return /^%PDF-[12]\.\d/.test(bytes.toString('ascii', 0, 8)) &&
      /(?:^|\n)startxref\s+\d+\s+%%EOF\s*$/.test(bytes.subarray(-1024).toString('ascii'))
    case 'image/png': return bytes.subarray(-pngEnd.length).equals(pngEnd)
    case 'image/jpeg': return bytes.length >= 4 && bytes.readUInt16BE(bytes.length - 2) === 0xffd9
    default: return false
  }
}

export function createPrivateFiles(db: Database) {
  return {
    async admit(principal: Principal, bytes: Buffer, declaredMime: string) {
      if (!await findSpace(db, principal)) reject(404, 'space not found')
      if (bytes.length > maxUploadBytes) reject(413, 'file exceeds 10 MiB')
      const content = Buffer.from(bytes)
      const type = await fileTypeFromBuffer(content).catch(() => undefined)
      if (!type || type.mime !== declaredMime || !completeFile(content, type.mime)) reject(415, 'invalid file format')
      const { rows: [file] } = await db.query<{ id: string; mediaType: string }>(`INSERT INTO private_file (space_id, media_type, bytes)
        SELECT space_id, $3, $4 FROM product_membership WHERE space_id = $1 AND user_id = $2
        RETURNING id, media_type AS "mediaType"`, [principal.spaceId, principal.userId, type.mime, content])
      if (!file) reject(404, 'space not found')
      return file
    },
    async download(principal: Principal, id: string) {
      const { rows: [file] } = await db.query<{ id: string; bytes: Buffer; mediaType: string }>(`SELECT file.id, file.bytes, file.media_type AS "mediaType"
        FROM private_file file JOIN product_membership member ON member.space_id = file.space_id
        WHERE file.id::text = $1 AND file.space_id::text = $2 AND member.user_id = $3`, [id, principal.spaceId, principal.userId])
      if (!file) return undefined
      return { ...file, headers: {
        'content-type': 'application/octet-stream',
        'content-disposition': `attachment; filename="${file.id}.${file.mediaType === 'application/pdf' ? 'pdf' : file.mediaType.slice(6)}"`,
        'cache-control': 'private, no-store',
        'x-content-type-options': 'nosniff',
      } }
    },
  }
}
