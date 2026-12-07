import './CardModal.css'
import { useState, type FormEvent } from 'react'
import { Button, Field, Input, Modal, Select, TagInput, Textarea } from './ui'
import { COLUMNS, PRIORITIES, type CardData, type ColumnId, type Priority } from '../types'
import { PRESET_LABELS } from '../lib/labels'

export type CardFormValues = Pick<CardData, 'title' | 'description' | 'priority' | 'dueDate' | 'labels' | 'column'>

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

export default function CardModal({ initial, boardLabels = [], defaultColumn = 'todo', onSave, onClose, onDelete }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? 'Medium')
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? '')
  const [labels, setLabels] = useState<string[]>(initial?.labels ?? [])
  const [column, setColumn] = useState<ColumnId>(initial?.column ?? defaultColumn)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const suggestions = [...new Set([...PRESET_LABELS, ...boardLabels])]

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      await onSave({ title: title.trim(), description: description.trim(), priority, dueDate, labels, column })
    } catch (err) {
      setError((err as Error).message || 'Could not save the card.')
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Card"
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          {onDelete && (
            <Button variant="text-danger" onClick={onDelete}>
              Delete card
            </Button>
          )}
          <div className="ui-modal-footer-actions">
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
          </div>
        </>
      }
    >
      <Field label="Name">
        <Input autoFocus required maxLength={200} placeholder="Enter card name..." value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Description" variant="small">
        <Textarea maxLength={5000} placeholder="Add a description..." value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <div className="ui-field ui-field-small">
        <span className="ui-field-label">Labels</span>
        <TagInput value={labels} onChange={setLabels} suggestions={suggestions} />
      </div>
      <div className="card-modal-row">
        <Field label="Status" variant="small">
          <Select value={column} onChange={(e) => setColumn(e.target.value as ColumnId)}>
            {COLUMNS.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Priority" variant="small">
          <Select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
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
  )
}
