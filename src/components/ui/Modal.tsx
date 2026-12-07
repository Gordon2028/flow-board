import { useEffect, useId, type ReactNode } from 'react'
import Icon from './Icon'
import './Modal.css'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  role?: 'dialog' | 'alertdialog'
  /** Wrap children + footer in a <form>. */
  onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void
  width?: number
}

export default function Modal({ title, onClose, children, footer, role = 'dialog', onSubmit, width = 512 }: Props) {
  const titleId = useId()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const body = (
    <>
      <div className="ui-modal-body">{children}</div>
      {footer && <div className="ui-modal-footer">{footer}</div>}
    </>
  )

  return (
    <div className="ui-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ui-modal" role={role} aria-modal="true" aria-labelledby={titleId} style={{ maxWidth: width }}>
        <div className="ui-modal-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="ui-modal-close" aria-label="Close" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        {onSubmit ? <form onSubmit={onSubmit} className="ui-modal-form">{body}</form> : body}
      </div>
    </div>
  )
}
