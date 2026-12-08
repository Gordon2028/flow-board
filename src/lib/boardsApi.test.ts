import { describe, expect, it } from 'vitest'
import { fake, boardRow, cardRow, UPDATABLE_COLUMNS, USER_ID } from '../test/fakeSupabase'
import { createBoard, deleteBoard, fetchBoard, fetchBoards, renameBoard } from './boardsApi'

describe('boardsApi', () => {
  it('lists boards newest first', async () => {
    fake.reset({
      boards: [
        boardRow({ id: 'old', created_at: '2026-01-01T00:00:00Z' }),
        boardRow({ id: 'new', created_at: '2026-06-01T00:00:00Z' }),
      ],
    })
    expect((await fetchBoards()).map((b) => b.id)).toEqual(['new', 'old'])
  })

  it('fetches one board, or null when it does not exist', async () => {
    fake.reset({ boards: [boardRow({ id: 'b1', name: 'Roadmap' })] })
    expect(await fetchBoard('b1')).toMatchObject({ id: 'b1', name: 'Roadmap', createdBy: USER_ID })
    expect(await fetchBoard('missing')).toBeNull()
  })

  it('creates a board', async () => {
    const board = await createBoard('Product Roadmap')
    expect(board.name).toBe('Product Roadmap')
    expect(fake.db.boards).toHaveLength(1)
  })

  it('renames a board', async () => {
    fake.reset({ boards: [boardRow({ id: 'b1', name: 'Old' })] })
    await renameBoard('b1', 'New')
    expect(fake.db.boards[0]?.name).toBe('New')
  })

  // Regression: signed-in users must only be able to change a board's name (they could once
  // rewrite `created_by` and take ownership).
  it('only updates the name when renaming', async () => {
    fake.reset({ boards: [boardRow({ id: 'b1' })] })
    await renameBoard('b1', 'New')
    const payload = fake.callsFor('boards', 'update')[0]?.payload as Record<string, unknown>
    expect(Object.keys(payload)).toEqual(UPDATABLE_COLUMNS.boards)
  })

  it('deletes a board you created, together with its cards', async () => {
    fake.reset({ boards: [boardRow({ id: 'b1' })], cards: [cardRow({ board_id: 'b1' }), cardRow({ board_id: 'b2' })] })
    await deleteBoard('b1')
    expect(fake.db.boards).toHaveLength(0)
    expect(fake.db.cards).toHaveLength(1)
  })

  it('refuses to delete someone else’s board and says why', async () => {
    fake.reset({ boards: [boardRow({ id: 'b1', created_by: 'someone-else' })] })
    await expect(deleteBoard('b1')).rejects.toThrow(/only the board.s creator/i)
    expect(fake.db.boards).toHaveLength(1)
  })
})
