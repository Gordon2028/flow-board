import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ToastStack, { type ToastItem } from './ToastStack'

function Harness({ initial, onAction }: { initial: ToastItem[]; onAction?: () => void }) {
  const [toasts, setToasts] = useState(initial.map((t) => (t.action ? { ...t, action: { ...t.action, run: onAction ?? t.action.run } } : t)))
  return <ToastStack toasts={toasts} onDismiss={(id) => setToasts((ts) => ts.filter((t) => t.id !== id))} />
}

const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

describe('ToastStack', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('lives in a polite live region so messages are announced', () => {
    render(<Harness initial={[]} />)
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })

  it('dismisses a plain notice after a few seconds', () => {
    render(<Harness initial={[{ id: '1', message: 'Saved' }]} />)
    advance(5000)
    expect(screen.getByText('Saved')).toBeInTheDocument()
    advance(1500)
    expect(screen.queryByText('Saved')).toBeNull()
  })

  // WCAG 2.2.1: enough time to reach and use Undo / Retry.
  it('keeps toasts with an action (Undo, Retry) and errors for 20 seconds', () => {
    render(
      <Harness
        initial={[
          { id: '1', message: 'Deleted "X"', action: { label: 'Undo', run: () => {} } },
          { id: '2', message: 'boom', kind: 'error' },
        ]}
      />,
    )
    advance(19000)
    expect(screen.getByText('Deleted "X"')).toBeInTheDocument()
    expect(screen.getByText('boom')).toBeInTheDocument()
    advance(1500)
    expect(screen.queryByText('Deleted "X"')).toBeNull()
    expect(screen.queryByText('boom')).toBeNull()
  })

  it('pauses while the mouse is over it and restarts afterwards', () => {
    render(<Harness initial={[{ id: '1', message: 'Saved' }]} />)
    const toast = screen.getByText('Saved').parentElement as HTMLElement
    fireEvent.mouseEnter(toast)
    advance(60000)
    expect(screen.getByText('Saved')).toBeInTheDocument()
    fireEvent.mouseLeave(toast)
    advance(6500)
    expect(screen.queryByText('Saved')).toBeNull()
  })

  it('pauses while keyboard focus is inside it', () => {
    render(<Harness initial={[{ id: '1', message: 'Deleted "X"', action: { label: 'Undo', run: () => {} } }]} />)
    const undo = screen.getByRole('button', { name: 'Undo' })
    fireEvent.focus(undo)
    advance(120000)
    expect(screen.getByText('Deleted "X"')).toBeInTheDocument()
    fireEvent.blur(undo)
    advance(21000)
    expect(screen.queryByText('Deleted "X"')).toBeNull()
  })

  it('runs the action and dismisses the toast', () => {
    const run = vi.fn()
    render(<Harness initial={[{ id: '1', message: 'Deleted "X"', action: { label: 'Undo', run } }]} onAction={run} />)
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(run).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Deleted "X"')).toBeNull()
  })

  it('can be dismissed with a labelled button', () => {
    render(<Harness initial={[{ id: '1', message: 'Saved' }]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }))
    expect(screen.queryByText('Saved')).toBeNull()
  })

  it('does not add a second live-region role on each toast (avoids double announcements)', () => {
    render(<Harness initial={[{ id: '1', message: 'boom', kind: 'error' }]} />)
    expect(screen.getAllByRole('status')).toHaveLength(1)
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
