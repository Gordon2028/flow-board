import './Tabs.css'

interface Props<T extends string> {
  items: { id: T; label: string }[]
  value: T
  onChange: (id: T) => void
}

export default function Tabs<T extends string>({ items, value, onChange }: Props<T>) {
  return (
    <div className="ui-tabs" role="tablist">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          role="tab"
          aria-selected={it.id === value}
          className={`ui-tab${it.id === value ? ' is-active' : ''}`}
          onClick={() => onChange(it.id)}
        >
          {it.label}
        </button>
      ))}
    </div>
  )
}
