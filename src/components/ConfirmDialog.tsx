import { useId } from 'react'
import { Button, Modal } from './ui'

interface Props {
  title: string
  message: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }: Props) {
  const messageId = useId()
  return (
    <Modal
      title={title}
      role="alertdialog"
      describedBy={messageId}
      width={420}
      onClose={onCancel}
      footer={
        <div className="ui-modal-footer-actions">
          <Button variant="ghost" autoFocus onClick={onCancel}>Cancel</Button>
          <Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      }
    >
      <p id={messageId} style={{ wordBreak: 'break-word' }}>{message}</p>
    </Modal>
  )
}
