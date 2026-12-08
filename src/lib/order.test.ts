import { describe, expect, it } from 'vitest'
import { endPosition, positionBetween, sortCards } from './order'
import type { CardData } from '../types'

const card = (over: Partial<CardData>): CardData => ({
  id: 'x',
  boardId: 'b',
  title: 't',
  description: '',
  assignee: '',
  priority: 'Medium',
  dueDate: '',
  column: 'backlog',
  labels: [],
  position: 0,
  ...over,
})

describe('card ordering', () => {
  it('sorts by position, then by creation time', () => {
    const sorted = sortCards([
      card({ id: 'c', position: 3000 }),
      card({ id: 'b2', position: 1000, createdAt: '2026-01-02' }),
      card({ id: 'b1', position: 1000, createdAt: '2026-01-01' }),
    ])
    expect(sorted.map((c) => c.id)).toEqual(['b1', 'b2', 'c'])
  })

  it('does not mutate the input array', () => {
    const input = [card({ id: 'b', position: 2 }), card({ id: 'a', position: 1 })]
    sortCards(input)
    expect(input.map((c) => c.id)).toEqual(['b', 'a'])
  })

  it('positions a card between two neighbours', () => {
    expect(positionBetween(1000, 2000)).toBe(1500)
  })

  it('positions a card before the first or after the last', () => {
    expect(positionBetween(undefined, 1000)).toBeLessThan(1000)
    expect(positionBetween(2000, undefined)).toBeGreaterThan(2000)
    expect(positionBetween()).toBeGreaterThan(0)
  })

  it('places new cards after every existing card', () => {
    expect(endPosition([])).toBeGreaterThan(0)
    expect(endPosition([card({ position: 1000 }), card({ position: 5000 })])).toBeGreaterThan(5000)
  })
})
