import { useCallback, useState } from 'react'
import type { ToastItem } from '../components/ToastStack'

/** Toast queue shared by pages: info toasts with an optional action, and error toasts with optional Retry. */
export function useToasts() {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: string) => setToasts((ts) => ts.filter((t) => t.id !== id)), [])

  const push = useCallback((toast: ToastItem) => setToasts((ts) => [...ts, toast]), [])

  const showError = useCallback((message: string, retry?: () => void) => {
    setToasts((ts) => [
      ...ts,
      { id: crypto.randomUUID(), message, kind: 'error', action: retry && { label: 'Retry', run: retry } },
    ])
  }, [])

  return { toasts, push, dismiss, showError }
}
