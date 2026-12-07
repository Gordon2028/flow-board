import { useEffect, useState } from 'react'
import './ToastStack.css'

export interface ToastItem {
  id: string
  message: string
  kind?: 'info' | 'error'
  /** Optional action button, e.g. Undo or Retry. */
  action?: { label: string; run: () => void }
}

const DISMISS_MS = 5000
const ERROR_DISMISS_MS = 10000

function Toast({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: string) => void }) {
  const [hover, setHover] = useState(false)
  const duration = toast.kind === 'error' ? ERROR_DISMISS_MS : DISMISS_MS

  // Hovering pauses the countdown; leaving restarts it in full.
  useEffect(() => {
    if (hover) return
    const t = setTimeout(() => onDismiss(toast.id), duration)
    return () => clearTimeout(t)
  }, [toast.id, onDismiss, hover, duration])

  return (
    <div
      className={`toast${toast.kind === 'error' ? ' toast-error' : ''}`}
      role={toast.kind === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <span className="toast-msg">{toast.message}</span>
      {toast.action && (
        <button
          className="toast-action"
          onClick={() => {
            toast.action?.run()
            onDismiss(toast.id)
          }}
        >
          {toast.action.label}
        </button>
      )}
      <button className="toast-close" aria-label="Dismiss" onClick={() => onDismiss(toast.id)}>×</button>
      <span
        key={hover ? 'paused' : 'running'}
        className="toast-bar"
        style={{ animationDuration: `${duration}ms`, animationPlayState: hover ? 'paused' : 'running' }}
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
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  )
}
