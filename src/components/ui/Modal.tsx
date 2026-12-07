import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon'
import './Modal.css'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  role?: 'dialog' | 'alertdialog'
  /** Id of the element that describes the dialog (read after the title). */
  describedBy?: string
  /** Wrap children + footer in a <form>. */
  onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void
  width?: number
}

const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Open modals, top-most last. Only the top one handles Escape; everything else on the page is inert. */
const stack: HTMLElement[] = []

function syncInert() {
  const top = stack[stack.length - 1]
  for (const el of Array.from(document.body.children)) {
    if (!(el instanceof HTMLElement) || el.hasAttribute('data-announcer')) continue
    el.inert = top ? el !== top : false
  }
}

export default function Modal({
  title,
  onClose,
  children,
  footer,
  role = 'dialog',
  describedBy,
  onSubmit,
  width = 512,
}: Props) {
  const titleId = useId()
  const overlayRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const overlay = overlayRef.current
    const dialog = dialogRef.current
    if (!overlay || !dialog) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null

    stack.push(overlay)
    syncInert()
    // An `autoFocus` control already took focus; otherwise move focus into the dialog.
    if (!dialog.contains(document.activeElement)) {
      const first = dialog.querySelector<HTMLElement>(TABBABLE)
      ;(first ?? dialog).focus()
    }

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== overlay) return
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
      } else if (e.key === 'Tab') {
        const items = Array.from(dialog.querySelectorAll<HTMLElement>(TABBABLE)).filter((el) => el.offsetParent !== null)
        const first = items[0]
        const last = items[items.length - 1]
        if (!first || !last) {
          e.preventDefault()
          dialog.focus()
        } else if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)

    return () => {
      document.removeEventListener('keydown', onKey)
      stack.splice(stack.indexOf(overlay), 1)
      syncInert()
      if (opener && document.contains(opener)) opener.focus()
    }
  }, [])

  const body = (
    <>
      <div className="ui-modal-body">{children}</div>
      {footer && <div className="ui-modal-footer">{footer}</div>}
    </>
  )

  return createPortal(
    <div ref={overlayRef} className="ui-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={dialogRef}
        className="ui-modal"
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        tabIndex={-1}
        style={{ maxWidth: width }}
      >
        <div className="ui-modal-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="ui-modal-close" aria-label="Close" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        {onSubmit ? (
          <form onSubmit={onSubmit} className="ui-modal-form" noValidate>
            {body}
          </form>
        ) : (
          body
        )}
      </div>
    </div>,
    document.body,
  )
}
