import { describe, expect, it } from 'vitest'
import { fake, cardRow, UPDATABLE_COLUMNS } from '../test/fakeSupabase'
import { countCards, fetchCards, fromRow, insertCards, moveCardTo, removeCard, updateCard } from './cardsApi'
import type { CardData } from '../types'

const newCard = (over: Partial<CardData> = {}): CardData => ({
  id: 'c-new',
  boardId: 'b1',
  title: 'Write tests',
  description: 'Cover core behavior',
  assignee: 'Maria Lopez',
  priority: 'High',
  dueDate: '2026-12-18',
  column: 'backlog',
  labels: ['design'],
  position: 4000,
  createdAt: '2026-12-07T10:00:00.000Z',
  ...over,
})

describe('cardsApi', () => {
  it('maps database rows to cards, defaulting missing values', () => {
    const card = fromRow({
      id: '1',
      board_id: 'b1',
      title: 'T',
      description: '',
      assignee: null,
      priority: 'Low',
      due_date: null,
      column: 'done',
      labels: null,
      position: 2000,
      created_at: 'x',
    })
    expect(card).toMatchObject({ boardId: 'b1', assignee: '', dueDate: '', labels: [], column: 'done', position: 2000 })
  })

  it('fetches only the board’s cards, ordered by position', async () => {
    fake.reset({
      cards: [
        cardRow({ id: 'a', board_id: 'b1', position: 3000 }),
        cardRow({ id: 'b', board_id: 'b1', position: 1000 }),
        cardRow({ id: 'other', board_id: 'b2', position: 500 }),
      ],
    })
    const cards = await fetchCards('b1')
    expect(cards.map((c) => c.id)).toEqual(['b', 'a'])
  })

  it('creates a card with every field, including assignee and position', async () => {
    await insertCards([newCard()])
    expect(fake.db.cards).toHaveLength(1)
    expect(fake.db.cards[0]).toMatchObject({
      id: 'c-new',
      board_id: 'b1',
      title: 'Write tests',
      assignee: 'Maria Lopez',
      due_date: '2026-12-18',
      column: 'backlog',
      position: 4000,
    })
  })

  it('stores an empty due date as null', async () => {
    await insertCards([newCard({ dueDate: '' })])
    expect(fake.db.cards[0]?.due_date).toBeNull()
  })

  it('edits a card', async () => {
    fake.reset({ cards: [cardRow({ id: 'c1', title: 'Old', assignee: '' })] })
    await updateCard(newCard({ id: 'c1', title: 'New title', assignee: 'Sam' }))
    expect(fake.db.cards[0]).toMatchObject({ title: 'New title', assignee: 'Sam', priority: 'High' })
  })

  it('moves a card to another column and position', async () => {
    fake.reset({ cards: [cardRow({ id: 'c1', column: 'backlog', position: 1000 })] })
    await moveCardTo('c1', 'done', 2500)
    expect(fake.db.cards[0]).toMatchObject({ column: 'done', position: 2500 })
  })

  it('deletes a card', async () => {
    fake.reset({ cards: [cardRow({ id: 'c1' }), cardRow({ id: 'c2' })] })
    await removeCard('c1')
    expect(fake.db.cards.map((c) => c.id)).toEqual(['c2'])
  })

  it('counts a board’s cards', async () => {
    fake.reset({ cards: [cardRow({ board_id: 'b1' }), cardRow({ board_id: 'b1' }), cardRow({ board_id: 'b2' })] })
    expect(await countCards('b1')).toBe(2)
  })

  it('throws the database error so callers can show it', async () => {
    fake.failNext('insert', 'new row violates check constraint')
    await expect(insertCards([newCard()])).rejects.toMatchObject({ message: 'new row violates check constraint' })
  })

  // Regression: the database only allows updates to specific columns (a missing grant on
  // `position` once caused "permission denied for table cards"). Lock the client to those columns.
  it('only ever updates columns the database permits', async () => {
    fake.reset({ cards: [cardRow({ id: 'c1' })] })
    await updateCard(newCard({ id: 'c1' }))
    await moveCardTo('c1', 'in-progress', 1500)
    const updates = fake.callsFor('cards', 'update')
    expect(updates).toHaveLength(2)
    for (const call of updates) {
      for (const key of Object.keys(call.payload as object)) {
        expect(UPDATABLE_COLUMNS.cards).toContain(key)
      }
    }
  })

  it('never sends ownership or board columns on update', async () => {
    fake.reset({ cards: [cardRow({ id: 'c1' })] })
    await updateCard(newCard({ id: 'c1' }))
    const payload = fake.callsFor('cards', 'update')[0]?.payload as Record<string, unknown>
    expect(payload).not.toHaveProperty('board_id')
    expect(payload).not.toHaveProperty('user_id')
    expect(payload).not.toHaveProperty('id')
    expect(payload).not.toHaveProperty('created_at')
  })
})
