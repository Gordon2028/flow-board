import { useEffect } from 'react'
import './ToastStack.css'

export interface ToastItem {
  id: string
  message: string
}

const DISMISS_MS = 5000

function Toast({
  toast,
  onUndo,
  onDismiss,
}: {
  toast: ToastItem
  onUndo: (id: string) => void
  onDismiss: (id: string) => void
}) {
  useEffect(() => {
    const t = setTimeout(() => onDismiss(toast.id), DISMISS_MS)
    return () => clearTimeout(t)
  }, [toast.id, onDismiss])

  return (
    <div className="toast" role="status">
      <span className="toast-msg">{toast.message}</span>
      <button className="toast-undo" onClick={() => onUndo(toast.id)}>Undo</button>
      <button className="toast-close" aria-label="Dismiss" onClick={() => onDismiss(toast.id)}>×</button>
      <span className="toast-bar" style={{ animationDuration: `${DISMISS_MS}ms` }} />
    </div>
  )
}

interface Props {
  toasts: ToastItem[]
  onUndo: (id: string) => void
  onDismiss: (id: string) => void
}

export default function ToastStack({ toasts, onUndo, onDismiss }: Props) {
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} onUndo={onUndo} onDismiss={onDismiss} />
      ))}
    </div>
  )
}
