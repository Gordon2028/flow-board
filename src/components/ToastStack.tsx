import { useEffect, useState } from 'react'
import './ToastStack.css'

export interface ToastItem {
  id: string
  message: string
  kind?: 'info' | 'error'
  /** Optional action button, e.g. Undo or Retry. */
  action?: { label: string; run: () => void }
}

/** Plain notices vanish quickly; anything with an action (Undo, Retry) or an error stays long enough to use (WCAG 2.2.1). */
const SHORT_MS = 6000
const LONG_MS = 20000

function Toast({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: string) => void }) {
  const [hover, setHover] = useState(false)
  const [focused, setFocused] = useState(false)
  const paused = hover || focused
  const duration = toast.kind === 'error' || toast.action ? LONG_MS : SHORT_MS

  // Hovering or focusing inside the toast pauses the countdown; leaving restarts it in full.
  useEffect(() => {
    if (paused) return
    const t = setTimeout(() => onDismiss(toast.id), duration)
    return () => clearTimeout(t)
  }, [toast.id, onDismiss, paused, duration])

  return (
    <div
      className={`toast${toast.kind === 'error' ? ' toast-error' : ''}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
    >
      <span className="toast-msg">{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          className="toast-action"
          onClick={() => {
            toast.action?.run()
            onDismiss(toast.id)
          }}
        >
          {toast.action.label}
        </button>
      )}
      <button type="button" className="toast-close" aria-label="Dismiss notification" onClick={() => onDismiss(toast.id)}>
        ×
      </button>
      <span
        key={paused ? 'paused' : 'running'}
        className="toast-bar"
        style={{ animationDuration: `${duration}ms`, animationPlayState: paused ? 'paused' : 'running' }}
      />
    </div>
  )
}

interface Props {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
}

export default function ToastStack({ toasts, onDismiss }: Props) {
  return (
    <div className="toast-stack" role="status" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  )
}
