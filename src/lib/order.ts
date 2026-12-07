import type { CardData } from '../types'

const STEP = 1000

export const sortCards = (cs: CardData[]) =>
  [...cs].sort(
    (a, b) => a.position - b.position || (a.createdAt ?? '9').localeCompare(b.createdAt ?? '9'),
  )

/** Position that sorts between two neighbours (either may be missing at the ends). */
export function positionBetween(prev?: number, next?: number): number {
  if (prev !== undefined && next !== undefined) return (prev + next) / 2
  if (prev !== undefined) return prev + STEP
  if (next !== undefined) return next - STEP
  return STEP
}

/** Position that places a card after every card currently in the list. */
export const endPosition = (cs: CardData[]) =>
  cs.length ? Math.max(...cs.map((c) => c.position)) + STEP : STEP
