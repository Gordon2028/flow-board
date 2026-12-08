import { describe, expect, it } from 'vitest'
import { matchesQuery } from './filterCards'
import type { CardData } from '../types'

const card: CardData = {
  id: '1',
  boardId: 'b',
  title: 'Draft homepage copy',
  description: 'Write the hero text',
  assignee: 'Maria Lopez',
  priority: 'High',
  dueDate: '',
  column: 'backlog',
  labels: ['design'],
  position: 1,
}

describe('matchesQuery', () => {
  it('matches everything when the query is empty', () => {
    expect(matchesQuery(card, '')).toBe(true)
    expect(matchesQuery(card, '   ')).toBe(true)
  })

  it('matches title, description, priority and labels, ignoring case', () => {
    for (const q of ['HOMEPAGE', 'hero', 'high', 'Design']) expect(matchesQuery(card, q)).toBe(true)
  })

  it('matches the assignee', () => {
    expect(matchesQuery(card, 'maria')).toBe(true)
  })

  it('requires every term to match', () => {
    expect(matchesQuery(card, 'homepage maria')).toBe(true)
    expect(matchesQuery(card, 'homepage nobody')).toBe(false)
  })
})
