import type { CardData } from '../types'

/** Every whitespace-separated term must appear in the title, description, assignee, priority or labels (case-insensitive). */
export function matchesQuery(card: CardData, query: string): boolean {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (terms.length === 0) return true
  const haystack = `${card.title} ${card.description} ${card.assignee} ${card.priority} ${card.labels.join(' ')}`.toLowerCase()
  return terms.every((t) => haystack.includes(t))
}
