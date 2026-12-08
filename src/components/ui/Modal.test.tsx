import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import Modal from './Modal'
import Announcer from '../Announcer'
import { announce } from '../../lib/announce'

function Harness({ onClose = () => {} }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      {open && (
        <Modal
          title="Hello"
          onClose={() => {
            onClose()
            setOpen(false)
          }}
        >
          <input aria-label="first" />
          <button>last</button>
        </Modal>
      )}
    </>
  )
}

describe('Modal accessibility', () => {
  it('is a labelled, modal dialog', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    const dialog = screen.getByRole('dialog', { name: 'Hello' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
  })

  it('moves focus into the dialog when it opens', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement)
  })

  it('keeps Tab and Shift+Tab inside the dialog', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    const close = screen.getByRole('button', { name: 'Close' })
    const last = screen.getByRole('button', { name: 'last' })
    last.focus()
    await user.tab()
    expect(close).toHaveFocus() // wrapped forward
    await user.tab({ shift: true })
    expect(last).toHaveFocus() // wrapped backward
  })

  it('closes on Escape and returns focus to what opened it', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(<Harness onClose={onClose} />)
    const opener = screen.getByRole('button', { name: 'Open' })
    await user.click(opener)
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('makes the page behind it inert while open and restores it on close', async () => {
    const user = userEvent.setup()
    const { container } = render(<Harness />)
    expect(container.inert).toBeFalsy()
    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(container.inert).toBe(true)
    await user.keyboard('{Escape}')
    expect(container.inert).toBe(false)
  })

  it('closes when the backdrop is clicked, but not when the dialog itself is', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(<Harness onClose={onClose} />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    fireEvent.mouseDown(screen.getByRole('dialog'))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.mouseDown(screen.getByRole('dialog').parentElement as HTMLElement)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  // Regression: Escape used to close every open dialog at once.
  it('lets only the top-most dialog handle Escape', () => {
    const outer = vi.fn()
    const inner = vi.fn()
    render(
      <>
        <Modal title="Outer" onClose={outer}>
          <p>outer body</p>
        </Modal>
        <Modal title="Inner" onClose={inner}>
          <p>inner body</p>
        </Modal>
      </>,
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(inner).toHaveBeenCalledTimes(1)
    expect(outer).not.toHaveBeenCalled()
  })

  it('describes an alert dialog by its message', () => {
    render(
      <Modal title="Delete?" role="alertdialog" describedBy="why" onClose={() => {}}>
        <p id="why">This cannot be undone.</p>
      </Modal>,
    )
    expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription('This cannot be undone.')
  })

  it('does not block the live region that announces status changes', () => {
    const { container } = render(
      <>
        <Announcer />
        <Modal title="Hello" onClose={() => {}}>
          <p>body</p>
        </Modal>
      </>,
    )
    expect(container.inert).toBe(true)
    const live = document.querySelector('[data-announcer]') as HTMLElement
    expect(live.inert).toBeFalsy()
  })
})

describe('Announcer', () => {
  it('announces messages politely, and announces a repeated message again', async () => {
    render(<Announcer />)
    const live = document.querySelector('[data-announcer]') as HTMLElement
    expect(live).toHaveAttribute('role', 'status')
    expect(live).toHaveAttribute('aria-live', 'polite')
    act(() => announce('Moved it'))
    await screen.findByText('Moved it')
    act(() => announce('Moved it'))
    await vi.waitFor(() => expect(live).toHaveTextContent('Moved it'))
  })
})
