import { configureNotes } from './notes.ts'
import { configureRecords } from './records.ts'

export function useFixtures(fixture: 'records' | 'notes') {
  return fixture === 'records' ? configureRecords : configureNotes
}
