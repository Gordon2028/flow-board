import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import CardModal from '../components/CardModal'
import CreateBoardModal from '../components/CreateBoardModal'
import Column from '../components/Column'
import LoginPage from '../pages/LoginPage'

// The forms enforce the same limits as the database constraints, so users aren't surprised by a rejected save.
describe('input limits match the database', () => {
  it('card form: name 200, description 5000, assignee 80', () => {
    render(<CardModal initial={null} onSave={vi.fn()} onClose={vi.fn()} />)
    expect(screen.getByLabelText(/^Name/)).toHaveAttribute('maxlength', '200')
    expect(screen.getByLabelText('Description')).toHaveAttribute('maxlength', '5000')
    expect(screen.getByLabelText('Assignee')).toHaveAttribute('maxlength', '80')
  })

  it('board form: name 80', () => {
    render(<CreateBoardModal onCreate={vi.fn()} onClose={vi.fn()} />)
    expect(screen.getByLabelText(/^Board name/)).toHaveAttribute('maxlength', '80')
  })

  it('quick-add: title 200', () => {
    render(<Column id="backlog" label="Backlog" cards={[]} onDropCard={vi.fn()} onAdd={vi.fn()} onQuickAdd={vi.fn()} onOpen={vi.fn()} onMove={vi.fn()} onReorder={vi.fn()} />)
    expect(screen.getByLabelText('Add a card to Backlog')).toHaveAttribute('maxlength', '200')
  })

  it('sign-in form: passwords need at least 8 characters', () => {
    render(<LoginPage />)
    expect(screen.getByLabelText(/^Password/)).toHaveAttribute('minlength', '8')
  })
})
