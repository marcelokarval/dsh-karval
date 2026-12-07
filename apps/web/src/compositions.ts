export interface Contribution { id: string; label: string; kind: 'revision-editor' }
export interface Revision { objectId: string; revision: number; value: string }
export interface Receipt extends Revision { id: string }

export class RequestError extends Error {
  constructor(readonly statusCode: number) {
    super(`Request failed (${statusCode})`)
  }
}

export async function readJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  if (!response.ok) throw new RequestError(response.status)
  return response.json() as Promise<T>
}

export function sendJson<T>(url: string, payload: unknown): Promise<T> {
  return readJson<T>(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
}

export function readReceipt(scope: string, key: string): Promise<Receipt> {
  return readJson(`${scope}/receipts/${encodeURIComponent(key)}`)
}
