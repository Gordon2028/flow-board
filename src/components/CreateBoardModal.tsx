import { useRef, useState, type FormEvent } from 'react'
import { Button, Field, Input, Modal } from './ui'
import { getErrorMessage } from '../lib/errors'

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
  const [nameError, setNameError] = useState('')
  const [error, setError] = useState('')
  const nameRef = useRef<HTMLInputElement>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!name.trim()) {
      setNameError('Enter a board name.')
      nameRef.current?.focus()
      return
    }
    setBusy(true)
    setNameError('')
    setError('')
    try {
      await onCreate(name.trim())
    } catch (err) {
      setError(getErrorMessage(err))
    }
    setBusy(false)
  }

  return (
    <Modal
      title={title}
      width={448}
      onClose={busy ? () => {} : onClose}
      onSubmit={submit}
      footer={
        <div className="ui-modal-footer-actions">
          <Button variant="ghost" disabled={busy} onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : submitLabel}</Button>
        </div>
      }
    >
      <Field label="Board name" required error={nameError}>
        <Input
          ref={nameRef}
          autoFocus
          required
          maxLength={80}
          placeholder="e.g. Product Roadmap"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      {error && <p className="form-error" role="alert">{error}</p>}
    </Modal>
  )
}
