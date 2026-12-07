import type { CardData } from '../types'

/** Today's date as YYYY-MM-DD in the user's local timezone (matches the `date` column's format). */
export function todayISO(now = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Overdue = has a due date before today and isn't finished. ISO dates compare correctly as strings. */
export function isOverdue(card: Pick<CardData, 'dueDate' | 'column'>, today = todayISO()): boolean {
  return card.dueDate !== '' && card.dueDate < today && card.column !== 'done'
}

export const formatDue = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
