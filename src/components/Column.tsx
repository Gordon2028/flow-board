import { useState } from 'react'
import { Button, Icon } from './ui'
import type { CardData, ColumnId } from '../types'
import Card from './Card'
import './Column.css'

interface Props {
  id: ColumnId
  label: string
  cards: CardData[]
  onDropCard: (cardId: string, column: ColumnId) => void
  onAdd: (column: ColumnId) => void
  onOpen: (card: CardData) => void
  /** True while a search is active, so the empty state says "no matches". */
  filtering?: boolean
}

export default function Column({ id, label, cards, onDropCard, onAdd, onOpen, filtering = false }: Props) {
  const [over, setOver] = useState(false)

  return (
    <section
      className={`status-column${over ? ' is-over' : ''}`}
      data-testid={`column-${id}`}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        setOver(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const cardId = e.dataTransfer.getData('text/plain')
        if (cardId) onDropCard(cardId, id)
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
        <div className="status-column-cards">
          {cards.map((c) => (
            <Card key={c.id} card={c} onOpen={onOpen} />
          ))}
        </div>
      )}
      <Button variant="text-muted" icon={<Icon name="plus-muted" />} className="status-column-add" onClick={() => onAdd(id)}>
        Add card
      </Button>
    </section>
  )
}
