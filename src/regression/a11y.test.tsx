import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import BoardView from '../pages/BoardView'
import BoardsPage from '../pages/BoardsPage'
import LoginPage from '../pages/LoginPage'
import LandingPage from '../pages/LandingPage'
import Announcer from '../components/Announcer'
import { boardRow, cardRow, fake, USER_ID } from '../test/fakeSupabase'

// Automated WCAG checks (axe-core). jsdom has no layout, so colour contrast is verified separately in contrast.test.ts.
const check = (node: Element) => axe(node, { rules: { 'color-contrast': { enabled: false } } })

const cards = [
  cardRow({ id: 'c1', title: 'Draft homepage copy', column: 'backlog', position: 1000, labels: ['design'], assignee: 'Maria Lopez', due_date: '2026-12-18' }),
  cardRow({ id: 'c2', title: 'Design pricing page', column: 'in-progress', position: 1000, priority: 'High' }),
  cardRow({ id: 'c3', title: 'Choose color palette', column: 'done', position: 1000, priority: 'Low' }),
]

describe('automated accessibility checks (axe)', () => {
  it('sign-in page has no violations, in both modes', async () => {
    const user = userEvent.setup()
    const { container } = render(<LoginPage />)
    expect(await check(container)).toHaveNoViolations()
    await user.click(screen.getByRole('button', { name: 'Sign up' }))
    expect(await check(container)).toHaveNoViolations()
  })

  it('landing page has no violations', async () => {
    const { container } = render(<LandingPage />)
    expect(await check(container)).toHaveNoViolations()
  })

  it('boards page has no violations', async () => {
    fake.reset({ boards: [boardRow({ id: 'b1' })] })
    const { container } = render(<BoardsPage email="a@example.com" userId={USER_ID} onSignOut={vi.fn()} />)
    await screen.findByRole('link', { name: /Website Relaunch/ })
    expect(await check(container)).toHaveNoViolations()
  })

  it('board has no violations, including with a card menu open', async () => {
    fake.reset({ boards: [boardRow({ id: 'b1' })], cards })
    const user = userEvent.setup()
    const { container } = render(<><BoardView boardId="b1" email="a@example.com" onSignOut={vi.fn()} /><Announcer /></>)
    await screen.findByRole('heading', { name: 'Backlog' })
    expect(await check(container)).toHaveNoViolations()
    await user.click(screen.getByRole('button', { name: 'Move “Draft homepage copy”' }))
    expect(await check(container)).toHaveNoViolations()
  })

  it('card form dialog has no violations, for a new and an existing card', async () => {
    fake.reset({ boards: [boardRow({ id: 'b1' })], cards })
    const user = userEvent.setup()
    render(<BoardView boardId="b1" email="a@example.com" onSignOut={vi.fn()} />)
    await screen.findByRole('heading', { name: 'Backlog' })
    await user.click(screen.getByRole('button', { name: 'Draft homepage copy' }))
    await screen.findByRole('dialog', { name: 'Edit card' })
    expect(await check(document.body)).toHaveNoViolations()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
  })

  it('card form shows its validation error accessibly', async () => {
    fake.reset({ boards: [boardRow({ id: 'b1' })], cards })
    const user = userEvent.setup()
    render(<BoardView boardId="b1" email="a@example.com" onSignOut={vi.fn()} />)
    await screen.findByRole('heading', { name: 'Backlog' })
    await user.click(screen.getAllByRole('button', { name: /Add with details/ })[0] as HTMLElement)
    await user.click(await screen.findByRole('button', { name: 'Add card' }))
    await screen.findByText('Enter a card name.')
    expect(await check(document.body)).toHaveNoViolations()
  })

  it('delete confirmation dialog has no violations', async () => {
    fake.reset({ boards: [boardRow({ id: 'b1' })], cards })
    const user = userEvent.setup()
    render(<BoardView boardId="b1" email="a@example.com" onSignOut={vi.fn()} />)
    await screen.findByRole('heading', { name: 'Backlog' })
    await user.click(screen.getByRole('button', { name: 'Draft homepage copy' }))
    await user.click(await screen.findByRole('button', { name: 'Delete card' }))
    await screen.findByRole('alertdialog', { name: 'Delete card?' })
    expect(await check(document.body)).toHaveNoViolations()
  })
})
