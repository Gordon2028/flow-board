import { useEffect, useId, useRef, useState } from 'react'
import { Avatar, Badge, Tag } from './ui'
import { COLUMNS, type CardData, type ColumnId } from '../types'
import { formatDue, isOverdue } from '../lib/dueDate'
import './Card.css'

export type Reorder = 'up' | 'down' | 'top'

interface Props {
  card: CardData
  /** Zero-based position of this card in its column as shown, and how many are shown. */
  index: number
  count: number
  onOpen: (card: CardData) => void
  /** Move to the end of another column without dragging. */
  onMove: (card: CardData, column: ColumnId) => void
  /** Move within the column without dragging. */
  onReorder: (card: CardData, direction: Reorder) => void
}

export default function Card({ card, index, count, onOpen, onMove, onReorder }: Props) {
  const overdue = isOverdue(card)
  const [dragging, setDragging] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setMenuOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [menuOpen])

  const choose = (action: () => void) => {
    setMenuOpen(false)
    action()
  }

  return (
    // Mouse users can click anywhere on the card; keyboard and screen-reader users use the title button.
    <article
      className={`task-card${overdue ? ' is-overdue' : ''}${dragging ? ' is-dragging' : ''}`}
      data-overdue={overdue || undefined}
      data-card-id={card.id}
      draggable
      data-testid="card"
      onClick={() => onOpen(card)}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', card.id)
        e.dataTransfer.effectAllowed = 'move'
        setDragging(true)
      }}
      onDragEnd={() => setDragging(false)}
    >
      <div className="task-card-top">
        <button type="button" className="task-card-open">
          {card.title}
        </button>
        <div className="task-card-menu" ref={menuRef} onClick={(e) => e.stopPropagation()}>
          <button
            ref={triggerRef}
            type="button"
            className="task-card-menu-btn"
            aria-label={`Move “${card.title}”`}
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? menuId : undefined}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span aria-hidden="true">⋯</span>
          </button>
          {menuOpen && (
            <div id={menuId} className="task-card-menu-list" role="group" aria-label={`Move “${card.title}”`}>
              {index > 1 && (
                <button type="button" onClick={() => choose(() => onReorder(card, 'top'))}>
                  Move to top
                </button>
              )}
              {index > 0 && (
                <button type="button" onClick={() => choose(() => onReorder(card, 'up'))}>
                  Move up
                </button>
              )}
              {index < count - 1 && (
                <button type="button" onClick={() => choose(() => onReorder(card, 'down'))}>
                  Move down
                </button>
              )}
              {COLUMNS.filter((c) => c.id !== card.column).map((c) => (
                <button key={c.id} type="button" onClick={() => choose(() => onMove(card, c.id))}>
                  Move to {c.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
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
      {card.assignee && (
        <div className="task-card-assignee">
          <Avatar name={card.assignee} />
          <span className="sr-only">Assigned to </span>
          <span className="task-card-assignee-name">{card.assignee}</span>
        </div>
      )}
    </article>
  )
}
