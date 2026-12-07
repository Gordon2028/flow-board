import { useState, type FormEvent } from 'react'
import { Button, Field, Input, Modal } from './ui'

interface Props {
  onCreate: (name: string) => Promise<void>
  onClose: () => void
  /** Reused for renaming: override the heading, button label and starting name. */
  title?: string
  submitLabel?: string
  initialName?: string
}

export default function CreateBoardModal({
  onCreate,
  onClose,
  title = 'Create board',
  submitLabel = 'Create',
  initialName = '',
}: Props) {
  const [name, setName] = useState(initialName)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    setError('')
    try {
      await onCreate(name.trim())
    } catch (err) {
      setError((err as Error).message)
    }
    setBusy(false)
  }

  return (
    <Modal
      title={title}
      width={448}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <div className="ui-modal-footer-actions">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy || !name.trim()}>{busy ? 'Saving…' : submitLabel}</Button>
        </div>
      }
    >
      <Field label="Board name">
        <Input autoFocus required maxLength={80} placeholder="e.g. Product Roadmap" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      {error && <p className="form-error" role="alert">{error}</p>}
    </Modal>
  )
}
