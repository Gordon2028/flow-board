import { useEffect, useRef, useState } from 'react'
import { Badge, Tag } from './ui'
import { COLUMNS, type CardData, type ColumnId } from '../types'
import { formatDue, isOverdue } from '../lib/dueDate'
import './Card.css'

interface Props {
  card: CardData
  onOpen: (card: CardData) => void
  /** Move to the end of another column without dragging. */
  onMove: (card: CardData, column: ColumnId) => void
}

export default function Card({ card, onOpen, onMove }: Props) {
  const overdue = isOverdue(card)
  const [dragging, setDragging] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [menuOpen])

  return (
    <article
      className={`task-card${overdue ? ' is-overdue' : ''}${dragging ? ' is-dragging' : ''}`}
      data-overdue={overdue || undefined}
      draggable
      tabIndex={0}
      data-testid="card"
      onClick={() => onOpen(card)}
      onKeyDown={(e) => e.target === e.currentTarget && e.key === 'Enter' && onOpen(card)}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', card.id)
        e.dataTransfer.effectAllowed = 'move'
        setDragging(true)
      }}
      onDragEnd={() => setDragging(false)}
    >
      <div className="task-card-top">
        <p className="task-card-title">{card.title}</p>
        <div className="task-card-menu" ref={menuRef} onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="task-card-menu-btn"
            aria-label={`Move “${card.title}” to another column`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            ⋯
          </button>
          {menuOpen && (
            <div className="task-card-menu-list" role="menu">
              <span className="task-card-menu-heading">Move to…</span>
              {COLUMNS.filter((c) => c.id !== card.column).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    onMove(card, c.id)
                  }}
                >
                  {c.label}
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
    </article>
  )
}
