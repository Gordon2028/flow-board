import { useState, type KeyboardEvent } from 'react'
import Tag from './Tag'
import { announce } from '../../lib/announce'
import { MAX_LABELS, normalizeLabel } from '../../lib/labels'
import './TagInput.css'

interface Props {
  value: string[]
  onChange: (labels: string[]) => void
  /** One-click labels shown under the input (already-selected ones are hidden). */
  suggestions?: string[]
  max?: number
}

export default function TagInput({ value, onChange, suggestions = [], max = MAX_LABELS }: Props) {
  const [draft, setDraft] = useState('')
  const full = value.length >= max

  /** Adds one or more labels; commas split the input into separate labels. Respects the max and skips duplicates. */
  const add = (raw: string) => {
    const next = [...value]
    for (const part of raw.split(',')) {
      const label = normalizeLabel(part)
      if (label && next.length < max && !next.includes(label)) next.push(label)
    }
    if (next.length !== value.length) {
      onChange(next)
      announce(`Added label ${next.slice(value.length).join(', ')}`)
    }
  }
  const commit = () => {
    add(draft)
    setDraft('')
  }
  const remove = (label: string) => {
    onChange(value.filter((l) => l !== label))
    announce(`Removed label ${label}`)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      if (draft.trim()) {
        e.preventDefault()
        commit()
      } else if (e.key === ',') {
        e.preventDefault()
      }
    } else if (e.key === 'Backspace' && draft === '' && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  const available = suggestions.filter((s) => !value.includes(s))

  return (
    <div className="ui-taginput">
      <div className="ui-control ui-taginput-box">
        {value.map((l) => (
          <Tag key={l} label={l} onRemove={() => remove(l)} />
        ))}
        <input
          className="ui-taginput-field"
          aria-label="Add labels"
          placeholder={full ? `Up to ${max} labels` : value.length ? '' : 'Add a label…'}
          value={draft}
          disabled={full}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={commit}
        />
      </div>
      {!full && available.length > 0 && (
        <div className="ui-taginput-suggestions" role="group" aria-label="Suggested labels">
          {available.map((s) => (
            <Tag key={s} label={s} onClick={() => add(s)} />
          ))}
        </div>
      )}
    </div>
  )
}
