import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import BoardsPage from './BoardsPage'
import { boardRow, cardRow, fake, USER_ID } from '../test/fakeSupabase'

async function renderBoards(boards = [boardRow({ id: 'b1', name: 'Website Relaunch' }), boardRow({ id: 'b2', name: 'Hiring', created_by: 'someone-else' })], cards: Record<string, unknown>[] = []) {
  fake.reset({ boards, cards })
  const user = userEvent.setup()
  render(<BoardsPage email="a@example.com" userId={USER_ID} onSignOut={vi.fn()} />)
  await screen.findByRole('heading', { level: 1, name: 'My Boards' })
  return user
}

describe('boards page', () => {
  it('lists boards as links and sets the page title', async () => {
    await renderBoards()
    expect(await screen.findByRole('link', { name: /Website Relaunch/ })).toHaveAttribute('href', '#/boards/b1')
    expect(screen.getByRole('link', { name: /Hiring/ })).toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('My Boards – FlowBoard'))
  })

  it('has a main landmark and marks Boards as the current page', async () => {
    await renderBoards()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Boards' })).toHaveAttribute('aria-current', 'page')
  })

  it('invites you to create a first board when there are none', async () => {
    await renderBoards([])
    expect(await screen.findByText(/No boards yet/)).toBeInTheDocument()
  })

  it('creates a board and opens it', async () => {
    const user = await renderBoards()
    await user.click(screen.getByRole('button', { name: 'New Board' }))
    const dialog = await screen.findByRole('dialog', { name: 'Create board' })
    await user.type(within(dialog).getByLabelText(/^Board name/), 'Product Roadmap')
    await user.click(within(dialog).getByRole('button', { name: 'Create' }))
    await waitFor(() => expect(fake.db.boards.some((b) => b.name === 'Product Roadmap')).toBe(true))
    const created = fake.db.boards.find((b) => b.name === 'Product Roadmap')
    expect(created?.created_by).toBe(USER_ID)
    await waitFor(() => expect(window.location.hash).toBe(`#/boards/${created?.id as string}`))
  })

  it('refuses an empty board name and shows the error on the field', async () => {
    const user = await renderBoards()
    await user.click(screen.getByRole('button', { name: 'New Board' }))
    await user.click(await screen.findByRole('button', { name: 'Create' }))
    const input = screen.getByLabelText(/^Board name/)
    expect(await screen.findByText('Enter a board name.')).toBeInTheDocument()
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveFocus()
    expect(fake.callsFor('boards', 'insert')).toHaveLength(0)
  })

  it('shows a create error and lets you try again', async () => {
    const user = await renderBoards()
    await user.click(screen.getByRole('button', { name: 'New Board' }))
    await user.type(await screen.findByLabelText(/^Board name/), 'Oops')
    fake.failNext('insert', 'Network error')
    await user.click(screen.getByRole('button', { name: 'Create' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Network error')
    expect(screen.getByRole('button', { name: 'Create' })).toBeEnabled()
  })

  it('renames a board, saving only the name', async () => {
    const user = await renderBoards()
    await user.click(screen.getByRole('button', { name: 'Rename Website Relaunch' }))
    const dialog = await screen.findByRole('dialog', { name: 'Rename board' })
    const input = within(dialog).getByLabelText(/^Board name/)
    expect(input).toHaveValue('Website Relaunch')
    await user.clear(input)
    await user.type(input, 'Relaunch 2027')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(fake.db.boards.find((b) => b.id === 'b1')?.name).toBe('Relaunch 2027'))
    expect(Object.keys(fake.callsFor('boards', 'update')[0]?.payload as object)).toEqual(['name'])
    expect(await screen.findByRole('link', { name: /Relaunch 2027/ })).toBeInTheDocument()
  })

  it('offers Delete only on boards you created', async () => {
    await renderBoards()
    expect(screen.getByRole('button', { name: 'Delete Website Relaunch' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete Hiring' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Rename Hiring' })).toBeInTheDocument()
  })

  it('warns how many cards will be lost, then deletes the board and its cards', async () => {
    const user = await renderBoards(undefined, [cardRow({ board_id: 'b1' }), cardRow({ board_id: 'b1' }), cardRow({ board_id: 'b2' })])
    await user.click(screen.getByRole('button', { name: 'Delete Website Relaunch' }))
    const confirm = await screen.findByRole('alertdialog', { name: 'Delete board?' })
    expect(confirm).toHaveTextContent('its 2 cards')
    await user.click(within(confirm).getByRole('button', { name: 'Delete board' }))
    await waitFor(() => expect(fake.db.boards.map((b) => b.id)).toEqual(['b2']))
    expect(fake.db.cards).toHaveLength(1)
    expect(screen.queryByRole('link', { name: /Website Relaunch/ })).toBeNull()
  })

  it('keeps the board when deletion is cancelled', async () => {
    const user = await renderBoards()
    await user.click(screen.getByRole('button', { name: 'Delete Website Relaunch' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancel' }))
    expect(fake.db.boards).toHaveLength(2)
  })

  it('shows an inline error with Retry when boards cannot be loaded, without the empty message', async () => {
    fake.reset({ boards: [boardRow({ id: 'b1' })] })
    fake.failNext('select', 'Network error')
    const user = userEvent.setup()
    render(<BoardsPage email="a@example.com" userId={USER_ID} onSignOut={vi.fn()} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Network error')
    expect(screen.queryByText(/No boards yet/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('link', { name: /Website Relaunch/ })).toBeInTheDocument()
  })
})
