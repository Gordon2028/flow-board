import './CardModal.css'
import { useId, useRef, useState, type FormEvent } from 'react'
import { Button, Field, Input, Modal, Select, TagInput, Textarea } from './ui'
import ConfirmDialog from './ConfirmDialog'
import { COLUMNS, PRIORITIES, type CardData, type ColumnId, type Priority } from '../types'
import { PRESET_LABELS } from '../lib/labels'
import { getErrorMessage } from '../lib/errors'

export type CardFormValues = Pick<CardData, 'title' | 'description' | 'assignee' | 'priority' | 'dueDate' | 'labels' | 'column'>

const isPriority = (v: string): v is Priority => PRIORITIES.some((p) => p === v)
const isColumn = (v: string): v is ColumnId => COLUMNS.some((c) => c.id === v)

interface Props {
  initial: CardFormValues | null
  /** Labels already used on this board, offered as one-click suggestions next to the presets. */
  boardLabels?: string[]
  /** Column preselected in the Status field (used when `initial` has none). */
  defaultColumn?: ColumnId
  /** May reject; the modal then stays open, keeps the user's input and shows the error. */
  onSave: (values: CardFormValues) => Promise<void> | void
  onClose: () => void
  /** Only passed when editing an existing card. */
  onDelete?: () => void
}

export default function CardModal({ initial, boardLabels = [], defaultColumn = 'backlog', onSave, onClose, onDelete }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [assignee, setAssignee] = useState(initial?.assignee ?? '')
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? 'Medium')
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? '')
  const [labels, setLabels] = useState<string[]>(initial?.labels ?? [])
  const [column, setColumn] = useState<ColumnId>(initial?.column ?? defaultColumn)
  const [busy, setBusy] = useState(false)
  const [titleError, setTitleError] = useState('')
  const [error, setError] = useState('')
  const [discarding, setDiscarding] = useState(false)
  const titleRef = useRef<HTMLInputElement>(null)
  const labelsId = useId()
  const suggestions = [...new Set([...PRESET_LABELS, ...boardLabels])]
  const editing = Boolean(onDelete)

  const dirty =
    title !== (initial?.title ?? '') ||
    description !== (initial?.description ?? '') ||
    assignee !== (initial?.assignee ?? '') ||
    priority !== (initial?.priority ?? 'Medium') ||
    dueDate !== (initial?.dueDate ?? '') ||
    column !== (initial?.column ?? defaultColumn) ||
    labels.join('\n') !== (initial?.labels ?? []).join('\n')

  /** Closing with unsaved edits asks first, so a stray Escape or click doesn't lose a long description. */
  const requestClose = () => {
    if (busy) return
    if (dirty) setDiscarding(true)
    else onClose()
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!title.trim()) {
      setTitleError('Enter a card name.')
      titleRef.current?.focus()
      return
    }
    setBusy(true)
    setTitleError('')
    setError('')
    try {
      await onSave({ title: title.trim(), description: description.trim(), assignee: assignee.trim(), priority, dueDate, labels, column })
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the card.'))
      setBusy(false)
    }
  }

  return (
    <>
      <Modal
        title={editing ? 'Edit card' : 'New card'}
        onClose={requestClose}
        onSubmit={submit}
        footer={
          <>
            {onDelete && (
              <Button variant="text-danger" disabled={busy} onClick={onDelete}>
                Delete card
              </Button>
            )}
            <div className="ui-modal-footer-actions">
              <Button variant="ghost" disabled={busy} onClick={requestClose}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save' : 'Add card'}</Button>
            </div>
          </>
        }
      >
        <Field label="Name" required error={titleError}>
          <Input
            ref={titleRef}
            autoFocus
            required
            maxLength={200}
            placeholder="Enter card name..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <Field label="Description" variant="small">
          <Textarea maxLength={5000} placeholder="Add a description..." value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Field label="Assignee" variant="small">
          <Input
            maxLength={80}
            autoComplete="off"
            placeholder="Who is responsible?"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
          />
        </Field>
        <div className="ui-field ui-field-small" role="group" aria-labelledby={labelsId}>
          <span id={labelsId} className="ui-field-label">Labels</span>
          <TagInput value={labels} onChange={setLabels} suggestions={suggestions} />
        </div>
        <div className="card-modal-row">
          <Field label="Status" variant="small">
            <Select
              value={column}
              onChange={(e) => {
                if (isColumn(e.target.value)) setColumn(e.target.value)
              }}
            >
              {COLUMNS.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </Select>
          </Field>
          <Field label="Priority" variant="small">
            <Select
              value={priority}
              onChange={(e) => {
                if (isPriority(e.target.value)) setPriority(e.target.value)
              }}
            >
              {PRIORITIES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </Select>
          </Field>
          <Field label="Due Date" variant="small">
            <Input type="date" className="card-modal-date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
        </div>
        {error && <p className="form-error" role="alert">{error} Your changes are still here, so you can try again.</p>}
      </Modal>
      {discarding && (
        <ConfirmDialog
          title="Discard changes?"
          message="You have unsaved changes to this card."
          confirmLabel="Discard"
          onConfirm={onClose}
          onCancel={() => setDiscarding(false)}
        />
      )}
    </>
  )
}
