import { useRef, useState, type FormEvent } from 'react'
import { Button, Icon, Input } from './ui'
import type { CardData, ColumnId } from '../types'
import Card from './Card'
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
  filtering = false,
}: Props) {
  const [over, setOver] = useState(false)
  const [dropIndex, setDropIndex] = useState<number | null>(null)
  const [draft, setDraft] = useState('')
  const listRef = useRef<HTMLDivElement>(null)

  const indexFromPointer = (y: number) => {
    const els = listRef.current?.querySelectorAll<HTMLElement>('.task-card') ?? []
    let i = 0
    for (; i < els.length; i++) {
      const r = els[i].getBoundingClientRect()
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
        <h3>{label}</h3>
        <span className="status-column-count">{cards.length}</span>
      </header>
      {cards.length === 0 ? (
        <div className="status-column-empty">
          <Icon name="upload" />
          <p>{filtering ? 'No matching cards' : 'Drop a card here or add one below'}</p>
        </div>
      ) : (
        <div className="status-column-cards" ref={listRef}>
          {cards.map((c, i) => (
            <div key={c.id} className="status-column-slot">
              {dropIndex === i && <div className="drop-indicator" />}
              <Card card={c} onOpen={onOpen} onMove={onMove} />
            </div>
          ))}
          {dropIndex === cards.length && <div className="drop-indicator" />}
        </div>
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
