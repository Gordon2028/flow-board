import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import BoardView from './BoardView'
import Announcer from '../components/Announcer'
import { boardRow, cardRow, fake } from '../test/fakeSupabase'

const seed = () => [
  cardRow({ id: 'c1', title: 'Draft homepage copy', column: 'backlog', position: 1000 }),
  cardRow({ id: 'c2', title: 'Collect customer quotes', column: 'backlog', position: 2000, assignee: 'maria lopez', labels: ['research'] }),
  cardRow({ id: 'c3', title: 'Design pricing page', column: 'in-progress', position: 1000, priority: 'High' }),
  cardRow({ id: 'c4', title: 'Choose color palette', column: 'done', position: 1000 }),
]

async function renderBoard(cards: Record<string, unknown>[] = seed()) {
  fake.reset({ boards: [boardRow({ id: 'b1', name: 'Website Relaunch' })], cards })
  const user = userEvent.setup()
  const utils = render(
    <>
      <BoardView boardId="b1" email="a@example.com" onSignOut={vi.fn()} />
      <Announcer />
    </>,
  )
  await screen.findByRole('heading', { name: 'Backlog' })
  return { user, ...utils }
}

const column = (id: 'backlog' | 'in-progress' | 'done') => within(screen.getByTestId(`column-${id}`))
const cardButton = (title: string) => screen.getByRole('button', { name: title })
const openMenu = async (user: ReturnType<typeof userEvent.setup>, title: string) =>
  user.click(screen.getByRole('button', { name: `Move “${title}”` }))
const dbCard = (id: string) => fake.db.cards.find((c) => c.id === id)
const todoOrder = () =>
  fake.db.cards
    .filter((c) => c.column === 'backlog')
    .sort((a, b) => (a.position as number) - (b.position as number))
    .map((c) => c.id)

describe('board: viewing', () => {
  it('shows each card in its column, as lists under headings', async () => {
    await renderBoard()
    expect(column('backlog').getAllByRole('listitem')).toHaveLength(2)
    expect(column('in-progress').getAllByRole('listitem')).toHaveLength(1)
    expect(column('done').getByRole('button', { name: 'Choose color palette' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Website Relaunch' })).toBeInTheDocument()
  })

  it('sets the page title to the board name', async () => {
    await renderBoard()
    await waitFor(() => expect(document.title).toBe('Website Relaunch – FlowBoard'))
  })

  it('shows the assignee with an icon holding their first letter', async () => {
    await renderBoard()
    const card = screen.getByText('maria lopez').closest('article')
    expect(card?.querySelector('.ui-avatar')).toHaveTextContent('M')
    expect(within(card as HTMLElement).getByText(/Assigned to/)).toBeInTheDocument()
  })

  it('shows no assignee row on unassigned cards', async () => {
    await renderBoard()
    const card = cardButton('Draft homepage copy').closest('article') as HTMLElement
    expect(card.querySelector('.task-card-assignee')).toBeNull()
  })

  it('says when the board does not exist', async () => {
    fake.reset({ boards: [], cards: [] })
    render(<BoardView boardId="nope" email="a@example.com" onSignOut={vi.fn()} />)
    expect(await screen.findByText(/Board not found/)).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
  })

  it('shows an inline error with Retry when the board cannot be loaded', async () => {
    fake.reset({ boards: [boardRow({ id: 'b1' })], cards: seed() })
    fake.failNext('select', 'Network error', 'cards')
    const user = userEvent.setup()
    render(<BoardView boardId="b1" email="a@example.com" onSignOut={vi.fn()} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Network error')
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('heading', { name: 'Backlog' })).toBeInTheDocument()
  })
})

describe('board: creating cards', () => {
  it('quick-adds a card to the end of a column and saves it', async () => {
    const { user } = await renderBoard()
    await user.type(screen.getByLabelText('Add a card to Backlog'), 'Write tests{Enter}')
    expect(await column('backlog').findByRole('button', { name: 'Write tests' })).toBeInTheDocument()
    await waitFor(() => expect(fake.db.cards.some((c) => c.title === 'Write tests')).toBe(true))
    const row = fake.db.cards.find((c) => c.title === 'Write tests')
    expect(row).toMatchObject({ board_id: 'b1', column: 'backlog', priority: 'Medium', assignee: '' })
    expect(row?.position as number).toBeGreaterThan(2000)
    expect(screen.getByLabelText('Add a card to Backlog')).toHaveValue('')
  })

  it('ignores a blank quick-add', async () => {
    const { user } = await renderBoard()
    await user.type(screen.getByLabelText('Add a card to Backlog'), '   {Enter}')
    expect(fake.callsFor('cards', 'insert')).toHaveLength(0)
  })

  it('creates a card from the full form with assignee, priority and description', async () => {
    const { user } = await renderBoard()
    await user.click(column('backlog').getByRole('button', { name: /Add with details/ }))
    const dialog = await screen.findByRole('dialog', { name: 'New card' })
    await user.type(within(dialog).getByLabelText(/^Name/), 'Plan launch')
    await user.type(within(dialog).getByLabelText('Description'), 'Pick a date')
    await user.type(within(dialog).getByLabelText('Assignee'), 'Sam Rivera')
    await user.selectOptions(within(dialog).getByLabelText('Priority'), 'High')
    await user.click(within(dialog).getByRole('button', { name: 'Add card' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(fake.db.cards.find((c) => c.title === 'Plan launch')).toMatchObject({
      description: 'Pick a date',
      assignee: 'Sam Rivera',
      priority: 'High',
      column: 'backlog',
    })
    const card = (await screen.findByText('Sam Rivera')).closest('article')
    expect(card?.querySelector('.ui-avatar')).toHaveTextContent('S')
  })

  it('has a New card button in the board toolbar that opens a blank form for the first column', async () => {
    const { user } = await renderBoard()
    const toolbar = screen.getByRole('region', { name: 'Board details' })
    await user.click(within(toolbar).getByRole('button', { name: 'New card' }))
    const dialog = await screen.findByRole('dialog', { name: 'New card' })
    expect(within(dialog).getByLabelText(/^Name/)).toHaveValue('')
    expect(within(dialog).getByLabelText('Status')).toHaveValue('backlog')
    await user.type(within(dialog).getByLabelText(/^Name/), 'From the toolbar')
    await user.click(within(dialog).getByRole('button', { name: 'Add card' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(fake.db.cards.find((c) => c.title === 'From the toolbar')).toMatchObject({ column: 'backlog', board_id: 'b1' })
  })

  it('preselects the column the form was opened from', async () => {
    const { user } = await renderBoard()
    await user.click(column('in-progress').getByRole('button', { name: /Add with details/ }))
    expect(await screen.findByLabelText('Status')).toHaveValue('in-progress')
  })

  it('carries a half-typed quick-add title into the full form', async () => {
    const { user } = await renderBoard()
    await user.type(screen.getByLabelText('Add a card to Backlog'), 'Half typed')
    await user.click(column('backlog').getByRole('button', { name: /Add with details/ }))
    expect(await screen.findByLabelText(/^Name/)).toHaveValue('Half typed')
  })

  it('refuses an empty name, shows the error on the field and focuses it', async () => {
    const { user } = await renderBoard()
    await user.click(column('backlog').getByRole('button', { name: /Add with details/ }))
    await user.click(await screen.findByRole('button', { name: 'Add card' }))
    const name = screen.getByLabelText(/^Name/)
    expect(await screen.findByText('Enter a card name.')).toBeInTheDocument()
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(name.getAttribute('aria-describedby')).toBeTruthy()
    expect(name).toHaveFocus()
    expect(fake.callsFor('cards', 'insert')).toHaveLength(0)
  })

  it('keeps the form open with the typed text when saving fails, then succeeds on retry', async () => {
    const { user } = await renderBoard()
    await user.click(column('backlog').getByRole('button', { name: /Add with details/ }))
    await user.type(await screen.findByLabelText(/^Name/), 'Flaky card')
    fake.failNext('insert', 'Network error')
    await user.click(screen.getByRole('button', { name: 'Add card' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Network error')
    expect(screen.getByRole('dialog', { name: 'New card' })).toBeInTheDocument()
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Flaky card')
    await user.click(screen.getByRole('button', { name: 'Add card' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(fake.db.cards.some((c) => c.title === 'Flaky card')).toBe(true)
  })
})

describe('board: editing cards', () => {
  it('opens a card with its saved values, including the assignee', async () => {
    const { user } = await renderBoard()
    await user.click(cardButton('Collect customer quotes'))
    const dialog = await screen.findByRole('dialog', { name: 'Edit card' })
    expect(within(dialog).getByLabelText(/^Name/)).toHaveValue('Collect customer quotes')
    expect(within(dialog).getByLabelText('Assignee')).toHaveValue('maria lopez')
    expect(within(dialog).getByLabelText('Status')).toHaveValue('backlog')
  })

  it('saves edits to the title, assignee and priority', async () => {
    const { user } = await renderBoard()
    await user.click(cardButton('Draft homepage copy'))
    const dialog = await screen.findByRole('dialog', { name: 'Edit card' })
    const name = within(dialog).getByLabelText(/^Name/)
    await user.clear(name)
    await user.type(name, 'Draft landing copy')
    await user.type(within(dialog).getByLabelText('Assignee'), 'Pat Kim')
    await user.selectOptions(within(dialog).getByLabelText('Priority'), 'Low')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(dbCard('c1')).toMatchObject({ title: 'Draft landing copy', assignee: 'Pat Kim', priority: 'Low' })
    expect(await screen.findByRole('button', { name: 'Draft landing copy' })).toBeInTheDocument()
  })

  it('clears an assignee', async () => {
    const { user } = await renderBoard()
    await user.click(cardButton('Collect customer quotes'))
    await user.clear(await screen.findByLabelText('Assignee'))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(dbCard('c2')?.assignee).toBe(''))
  })

  it('moves the card to another column from the Status field, to the end of that column', async () => {
    const { user } = await renderBoard()
    await user.click(cardButton('Draft homepage copy'))
    await user.selectOptions(await screen.findByLabelText('Status'), 'done')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(dbCard('c1')?.column).toBe('done'))
    expect(dbCard('c1')?.position as number).toBeGreaterThan(1000)
  })

  it('asks before discarding unsaved changes, and not when nothing changed', async () => {
    const { user } = await renderBoard()
    await user.click(cardButton('Draft homepage copy'))
    await screen.findByRole('dialog', { name: 'Edit card' })
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).toBeNull() // clean close: no prompt

    await user.click(cardButton('Draft homepage copy'))
    await user.type(await screen.findByLabelText('Assignee'), 'Someone')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(await screen.findByRole('alertdialog', { name: 'Discard changes?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Discard' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(dbCard('c1')?.assignee).toBe('')
  })

  it('closes only the top dialog when Escape is pressed with a confirmation open', async () => {
    const { user } = await renderBoard()
    await user.click(cardButton('Draft homepage copy'))
    await user.type(await screen.findByLabelText('Assignee'), 'Someone')
    await user.keyboard('{Escape}')
    expect(await screen.findByRole('alertdialog', { name: 'Discard changes?' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(screen.getByRole('dialog', { name: 'Edit card' })).toBeInTheDocument()
  })

  it('keeps the edit form open with an error when saving fails', async () => {
    const { user } = await renderBoard()
    await user.click(cardButton('Draft homepage copy'))
    await user.type(await screen.findByLabelText('Assignee'), 'Pat')
    fake.failNext('update', 'permission denied for table cards')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('permission denied')
    expect(screen.getByRole('dialog', { name: 'Edit card' })).toBeInTheDocument()
    expect(screen.getByLabelText('Assignee')).toHaveValue('Pat')
  })
})

describe('board: moving cards', () => {
  it('moves a card to another column from its menu, announces it and keeps focus on it', async () => {
    const { user } = await renderBoard()
    await openMenu(user, 'Draft homepage copy')
    await user.click(screen.getByRole('button', { name: 'Move to Done' }))
    await waitFor(() => expect(dbCard('c1')?.column).toBe('done'))
    expect(await column('done').findByRole('button', { name: 'Draft homepage copy' })).toBeInTheDocument()
    expect(await screen.findByText('Moved “Draft homepage copy” to Done')).toBeInTheDocument()
    await waitFor(() => expect(cardButton('Draft homepage copy')).toHaveFocus())
  })

  it('offers only the other columns in the move menu', async () => {
    const { user } = await renderBoard()
    await openMenu(user, 'Draft homepage copy')
    expect(screen.queryByRole('button', { name: 'Move to Backlog' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Move to In Progress' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Move to Done' })).toBeInTheDocument()
  })

  it('closes the menu with Escape and returns focus to its button', async () => {
    const { user } = await renderBoard()
    await openMenu(user, 'Draft homepage copy')
    const trigger = screen.getByRole('button', { name: 'Move “Draft homepage copy”' })
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('button', { name: 'Move to Done' })).toBeNull()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveFocus()
  })

  it('moves a card down and up within its column without dragging', async () => {
    const { user } = await renderBoard()
    expect(todoOrder()).toEqual(['c1', 'c2'])
    await openMenu(user, 'Draft homepage copy')
    await user.click(screen.getByRole('button', { name: 'Move down' }))
    await waitFor(() => expect(todoOrder()).toEqual(['c2', 'c1']))
    expect(await screen.findByText(/Moved “Draft homepage copy” down\. Position 2 of 2/)).toBeInTheDocument()

    await openMenu(user, 'Draft homepage copy')
    await user.click(screen.getByRole('button', { name: 'Move up' }))
    await waitFor(() => expect(todoOrder()).toEqual(['c1', 'c2']))
  })

  it('hides Move up for the first card and Move down for the last', async () => {
    const { user } = await renderBoard()
    await openMenu(user, 'Draft homepage copy')
    expect(screen.queryByRole('button', { name: 'Move up' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Move down' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await openMenu(user, 'Collect customer quotes')
    expect(screen.getByRole('button', { name: 'Move up' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Move down' })).toBeNull()
  })

  it('moves a card to the top of a longer column', async () => {
    const cards = [
      cardRow({ id: 'a', title: 'A', position: 1000 }),
      cardRow({ id: 'b', title: 'B', position: 2000 }),
      cardRow({ id: 'c', title: 'C', position: 3000 }),
    ]
    const { user } = await renderBoard(cards)
    await openMenu(user, 'C')
    await user.click(screen.getByRole('button', { name: 'Move to top' }))
    await waitFor(() => expect(todoOrder()).toEqual(['c', 'a', 'b']))
  })

  it('moves a card to another column by dragging and dropping', async () => {
    await renderBoard()
    const dataTransfer = { setData: vi.fn(), getData: () => 'c1', effectAllowed: '', dropEffect: '' }
    const done = screen.getByTestId('column-done')
    fireEvent.dragStart(cardButton('Draft homepage copy').closest('article') as HTMLElement, { dataTransfer })
    fireEvent.dragOver(done, { dataTransfer, clientY: 0 })
    fireEvent.drop(done, { dataTransfer, clientY: 0 })
    await waitFor(() => expect(dbCard('c1')?.column).toBe('done'))
    expect(dbCard('c1')?.position as number).toBeGreaterThan(1000) // after the card already in Done
  })

  it('shows an error with Retry when a move fails, and the retry succeeds', async () => {
    const { user } = await renderBoard()
    fake.failNext('update', 'boom')
    await openMenu(user, 'Draft homepage copy')
    await user.click(screen.getByRole('button', { name: 'Move to Done' }))
    expect(await screen.findByText('boom')).toBeInTheDocument()
    expect(dbCard('c1')?.column).toBe('backlog') // the failed write changed nothing
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() => expect(dbCard('c1')?.column).toBe('done'))
  })
})

describe('board: deleting cards', () => {
  const deleteFromModal = async (user: ReturnType<typeof userEvent.setup>, title: string) => {
    await user.click(cardButton(title))
    await user.click(await screen.findByRole('button', { name: 'Delete card' }))
    return screen.findByRole('alertdialog', { name: 'Delete card?' })
  }

  it('asks for confirmation, then deletes the card', async () => {
    const { user } = await renderBoard()
    const confirm = await deleteFromModal(user, 'Draft homepage copy')
    expect(confirm).toHaveTextContent('Draft homepage copy')
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(dbCard('c1')).toBeUndefined())
    expect(screen.queryByRole('button', { name: 'Draft homepage copy' })).toBeNull()
  })

  it('keeps the card when the confirmation is cancelled', async () => {
    const { user } = await renderBoard()
    const confirm = await deleteFromModal(user, 'Draft homepage copy')
    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }))
    expect(dbCard('c1')).toBeDefined()
    expect(cardButton('Draft homepage copy')).toBeInTheDocument()
  })

  it('brings a deleted card back with Undo, with its original position', async () => {
    const { user } = await renderBoard()
    const confirm = await deleteFromModal(user, 'Draft homepage copy')
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(dbCard('c1')).toBeUndefined())
    expect(await screen.findByText('Deleted "Draft homepage copy"')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(dbCard('c1')).toMatchObject({ title: 'Draft homepage copy', position: 1000, column: 'backlog' }))
    expect(await screen.findByRole('button', { name: 'Draft homepage copy' })).toBeInTheDocument()
  })
})

describe('board: search and filters', () => {
  it('filters cards by keyword, including the assignee, and reports the count', async () => {
    const { user } = await renderBoard()
    await user.type(screen.getByRole('searchbox', { name: 'Search cards' }), 'maria')
    expect(screen.getByRole('button', { name: 'Collect customer quotes' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Draft homepage copy' })).toBeNull()
    expect(screen.getByText('1 of 4 cards')).toBeInTheDocument()
  })

  it('filters by label', async () => {
    const { user } = await renderBoard()
    await user.click(screen.getByRole('button', { name: 'research' }))
    expect(screen.getByRole('button', { name: 'Collect customer quotes' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Design pricing page' })).toBeNull()
  })
})

describe('board: renaming', () => {
  it('renames the board from its title and saves only the name', async () => {
    const { user } = await renderBoard()
    await user.click(screen.getByRole('button', { name: 'Rename board Website Relaunch' }))
    const input = screen.getByRole('textbox', { name: 'Board name' })
    await user.clear(input)
    await user.type(input, 'Q1 Roadmap{Enter}')
    await waitFor(() => expect(fake.db.boards[0]?.name).toBe('Q1 Roadmap'))
    expect(await screen.findByRole('heading', { level: 1, name: 'Q1 Roadmap' })).toBeInTheDocument()
    expect(Object.keys(fake.callsFor('boards', 'update')[0]?.payload as object)).toEqual(['name'])
  })

  it('puts focus back on the title after renaming and cancels with Escape', async () => {
    const { user } = await renderBoard()
    await user.click(screen.getByRole('button', { name: 'Rename board Website Relaunch' }))
    await user.type(screen.getByRole('textbox', { name: 'Board name' }), 'x{Escape}')
    const title = await screen.findByRole('button', { name: 'Rename board Website Relaunch' })
    await waitFor(() => expect(title).toHaveFocus())
    expect(fake.callsFor('boards', 'update')).toHaveLength(0)
  })
})
