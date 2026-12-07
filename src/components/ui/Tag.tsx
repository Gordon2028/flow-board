import { labelTone } from '../../lib/labels'
import './Tag.css'

interface Props {
  label: string
  /** Makes the tag a toggle button (used by the filter bar). */
  onClick?: () => void
  selected?: boolean
  /** Adds an × button (used inside the tag input). */
  onRemove?: () => void
}

export default function Tag({ label, onClick, selected, onRemove }: Props) {
  const tone = labelTone(label)
  if (onClick) {
    return (
      <button
        type="button"
        className={`ui-tag ui-tag-button${selected ? ' is-selected' : ''}`}
        data-tone={tone}
        aria-pressed={selected}
        onClick={onClick}
      >
        {label}
      </button>
    )
  }
  return (
    <span className="ui-tag" data-tone={tone}>
      {label}
      {onRemove && (
        <button type="button" className="ui-tag-remove" aria-label={`Remove ${label}`} onClick={onRemove}>
          ×
        </button>
      )}
    </span>
  )
}
