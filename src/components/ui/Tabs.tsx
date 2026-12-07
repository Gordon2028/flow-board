import './Tabs.css'

interface Props<T extends string> {
  items: { id: T; label: string }[]
  value: T
  onChange: (id: T) => void
  /** Accessible name for the group of options. */
  label: string
}

/** A small segmented switch between modes (a group of toggle buttons, not a tab panel set). */
export default function Tabs<T extends string>({ items, value, onChange, label }: Props<T>) {
  return (
    <div className="ui-tabs" role="group" aria-label={label}>
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          aria-pressed={it.id === value}
          className={`ui-tab${it.id === value ? ' is-active' : ''}`}
          onClick={() => onChange(it.id)}
        >
          {it.label}
        </button>
      ))}
    </div>
  )
}
