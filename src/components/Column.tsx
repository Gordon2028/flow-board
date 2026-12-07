import { useId, useRef, useState, type FormEvent } from 'react'
import { Button, Icon, Input } from './ui'
import type { CardData, ColumnId } from '../types'
import Card, { type Reorder } from './Card'
import './Column.css'

interface Props {
  id: ColumnId
  label: string
  cards: CardData[]
  /** `index` is the drop slot among the cards currently shown in this column. */
  onDropCard: (cardId: string, column: ColumnId, index: number) => void
  /** Open the full card form, optionally pre-filled with a title typed in the quick-add box. */
  onAdd: (column: ColumnId, title: string) => void
  onQuickAdd: (column: ColumnId, title: string) => void
  onOpen: (card: CardData) => void
  onMove: (card: CardData, column: ColumnId) => void
  onReorder: (card: CardData, direction: Reorder) => void
  /** True while a search is active, so the empty state says "no matches". */
  filtering?: boolean
}

export default function Column({
  id,
  label,
  cards,
  onDropCard,
  onAdd,
  onQuickAdd,
  onOpen,
  onMove,
  onReorder,
  filtering = false,
}: Props) {
  const [over, setOver] = useState(false)
  const [dropIndex, setDropIndex] = useState<number | null>(null)
  const [draft, setDraft] = useState('')
  const listRef = useRef<HTMLUListElement>(null)
  const headingId = useId()

  const indexFromPointer = (y: number) => {
    const els = listRef.current?.querySelectorAll<HTMLElement>('.task-card') ?? []
    let i = 0
    for (; i < els.length; i++) {
      const el = els[i]
      if (!el) break
      const r = el.getBoundingClientRect()
      if (y < r.top + r.height / 2) break
    }
    return i
  }

  const submitQuick = (e: FormEvent) => {
    e.preventDefault()
    const title = draft.trim()
    if (!title) return
    onQuickAdd(id, title)
    setDraft('')
  }

  return (
    <section
      className={`status-column${over ? ' is-over' : ''}`}
      data-testid={`column-${id}`}
      aria-labelledby={headingId}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        setOver(true)
        setDropIndex(indexFromPointer(e.clientY))
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setOver(false)
          setDropIndex(null)
        }
      }}
      onDrop={(e) => {
        e.preventDefault()
        const index = indexFromPointer(e.clientY)
        setOver(false)
        setDropIndex(null)
        const cardId = e.dataTransfer.getData('text/plain')
        if (cardId) onDropCard(cardId, id, index)
      }}
    >
      <header className="status-column-header">
        <h2 id={headingId}>{label}</h2>
        <span className="status-column-count">
          <span aria-hidden="true">{cards.length}</span>
          <span className="sr-only">
            {cards.length} {cards.length === 1 ? 'card' : 'cards'}
          </span>
        </span>
      </header>
      {cards.length === 0 ? (
        <div className="status-column-empty">
          <Icon name="upload" />
          <p>{filtering ? 'No matching cards' : 'Drop a card here or add one below'}</p>
        </div>
      ) : (
        <ul className="status-column-cards" ref={listRef}>
          {cards.map((c, i) => (
            <li key={c.id} className="status-column-slot">
              {dropIndex === i && <div className="drop-indicator" />}
              <Card card={c} index={i} count={cards.length} onOpen={onOpen} onMove={onMove} onReorder={onReorder} />
              {dropIndex === cards.length && i === cards.length - 1 && <div className="drop-indicator" />}
            </li>
          ))}
        </ul>
      )}
      <form className="status-column-quick" onSubmit={submitQuick}>
        <Input
          aria-label={`Add a card to ${label}`}
          placeholder="+ Add a card, press Enter"
          value={draft}
          maxLength={200}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && draft) {
              e.stopPropagation()
              setDraft('')
            }
          }}
        />
        <Button
          variant="text-muted"
          icon={<Icon name="plus-muted" />}
          className="status-column-add"
          onClick={() => {
            onAdd(id, draft.trim())
            setDraft('')
          }}
        >
          Add with details…
        </Button>
      </form>
    </section>
  )
}
