import { Badge, Tag } from './ui'
import type { CardData } from '../types'
import { formatDue, isOverdue } from '../lib/dueDate'
import './Card.css'

interface Props {
  card: CardData
  onOpen: (card: CardData) => void
}

export default function Card({ card, onOpen }: Props) {
  const overdue = isOverdue(card)
  return (
    <article
      className={`task-card${overdue ? ' is-overdue' : ''}`}
      data-overdue={overdue || undefined}
      draggable
      tabIndex={0}
      data-testid="card"
      onClick={() => onOpen(card)}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(card)}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', card.id)
        e.dataTransfer.effectAllowed = 'move'
      }}
    >
      <p className="task-card-title">{card.title}</p>
      <div className="task-card-meta">
        <Badge tone={card.priority.toLowerCase() as 'high' | 'medium' | 'low'}>{card.priority}</Badge>
        {card.dueDate && (
          <span className="task-card-due">
            {overdue ? `Overdue · ${formatDue(card.dueDate)}` : `Due ${formatDue(card.dueDate)}`}
          </span>
        )}
      </div>
      {card.labels.length > 0 && (
        <div className="task-card-labels">
          {card.labels.map((l) => (
            <Tag key={l} label={l} />
          ))}
        </div>
      )}
    </article>
  )
}
