import { useCallback, useEffect, useRef, useState } from 'react'
import { COLUMNS, type BoardData, type CardData, type ColumnId } from '../types'
import { supabase } from '../lib/supabase'
import { fetchBoard } from '../lib/boardsApi'
import { fetchCards, fromRow, insertCards, moveCardTo, removeCard, updateCard, type CardRow } from '../lib/cardsApi'
import { Button, Navbar, SearchInput, SubNavbar, Tag } from '../components/ui'
import { matchesQuery } from '../lib/filterCards'
import { collectLabels, matchesLabels } from '../lib/labels'
import Column from '../components/Column'
import CardModal, { type CardFormValues } from '../components/CardModal'
import ConfirmDialog from '../components/ConfirmDialog'
import ToastStack, { type ToastItem } from '../components/ToastStack'
import './pages.css'

const sortByCreated = (cs: CardData[]) =>
  [...cs].sort((a, b) => (a.createdAt ?? '9').localeCompare(b.createdAt ?? '9'))

type ModalState = { mode: 'new'; column: ColumnId } | { mode: 'edit'; card: CardData } | null

interface Props {
  boardId: string
  email: string
  onSignOut: () => void
}

export default function BoardView({ boardId, email, onSignOut }: Props) {
  const [board, setBoard] = useState<BoardData | null>(null)
  const [missing, setMissing] = useState(false)
  const [cards, setCards] = useState<CardData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState<ModalState>(null)
  const [pendingDelete, setPendingDelete] = useState<CardData | null>(null)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [query, setQuery] = useState('')
  const [selectedLabels, setSelectedLabels] = useState<string[]>([])
  const deletedRef = useRef(new Map<string, CardData>())

  const reload = useCallback(async () => {
    try {
      setCards(await fetchCards(boardId))
      setError('')
    } catch (e) {
      setError((e as Error).message)
    }
  }, [boardId])

  useEffect(() => {
    let active = true
    fetchBoard(boardId)
      .then((b) => {
        if (!active) return
        if (b) setBoard(b)
        else setMissing(true)
      })
      .catch((e: Error) => active && setError(e.message))
    reload().finally(() => active && setLoading(false))

    const channel = supabase
      .channel(`cards-${boardId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'cards', filter: `board_id=eq.${boardId}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const id = (payload.old as { id: string }).id
            setCards((cs) => cs.filter((c) => c.id !== id))
          } else {
            const card = fromRow(payload.new as CardRow)
            setCards((cs) =>
              cs.some((c) => c.id === card.id) ? cs.map((c) => (c.id === card.id ? card : c)) : [...cs, card],
            )
          }
        },
      )
      .subscribe()

    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [boardId, reload])

  const run = async (op: () => Promise<void>) => {
    try {
      await op()
    } catch (e) {
      setError((e as Error).message)
      await reload()
    }
  }

  const moveCard = (id: string, column: ColumnId) => {
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, column } : c)))
    void run(() => moveCardTo(id, column))
  }

  const deleteCard = (id: string) => {
    setCards((cs) => cs.filter((c) => c.id !== id))
    void run(() => removeCard(id))
  }

  const dismissToast = useCallback((id: string) => {
    setToasts((ts) => ts.filter((t) => t.id !== id))
    deletedRef.current.delete(id)
  }, [])

  const confirmDelete = () => {
    if (pendingDelete) {
      const card = pendingDelete
      deleteCard(card.id)
      deletedRef.current.set(card.id, card)
      setToasts((ts) => [...ts, { id: card.id, message: `Deleted "${card.title}"` }])
    }
    setPendingDelete(null)
  }

  const undoDelete = (id: string) => {
    const card = deletedRef.current.get(id)
    dismissToast(id)
    if (!card) return
    setCards((cs) => (cs.some((c) => c.id === id) ? cs : sortByCreated([...cs, card])))
    void run(() => insertCards([card]))
  }

  const save = (values: CardFormValues) => {
    if (!modal) return
    if (modal.mode === 'new') {
      const card: CardData = {
        ...values,
        id: crypto.randomUUID(),
        boardId,
        column: modal.column,
        createdAt: new Date().toISOString(),
      }
      setCards((cs) => [...cs, card])
      void run(() => insertCards([card]))
    } else {
      const card: CardData = { ...modal.card, ...values }
      setCards((cs) => cs.map((c) => (c.id === card.id ? card : c)))
      void run(() => updateCard(card))
    }
    setModal(null)
  }

  const boardLabels = collectLabels(cards)
  // Ignore selected labels that no longer exist on the board (e.g. after a card was edited or deleted).
  const activeLabels = selectedLabels.filter((l) => boardLabels.includes(l))
  const filtering = query.trim() !== '' || activeLabels.length > 0
  const visibleCards = filtering
    ? cards.filter((c) => matchesQuery(c, query) && matchesLabels(c, activeLabels))
    : cards
  const visibleCount = visibleCards.length
  const toggleLabel = (l: string) =>
    setSelectedLabels((sel) => (sel.includes(l) ? sel.filter((x) => x !== l) : [...sel, l]))

  if (missing) {
    return (
      <div className="page">
        <Navbar email={email} onSignOut={onSignOut} />
        <p className="status">Board not found. <a href="#/" className="link">Back to boards</a></p>
      </div>
    )
  }

  return (
    <div className="page">
      <Navbar email={email} onSignOut={onSignOut} />
      <SubNavbar title={board?.name ?? '…'} meta={`${COLUMNS.length} columns`} />
      <main className="board-main">
        <div className="board-toolbar">
          <SearchInput
            aria-label="Search cards"
            placeholder="Search cards by keyword…"
            value={query}
            onChange={setQuery}
          />
          {boardLabels.length > 0 && (
            <div className="board-filters" role="group" aria-label="Filter by label">
              {boardLabels.map((l) => (
                <Tag key={l} label={l} selected={activeLabels.includes(l)} onClick={() => toggleLabel(l)} />
              ))}
              {activeLabels.length > 0 && (
                <Button variant="text-muted" className="board-filters-clear" onClick={() => setSelectedLabels([])}>
                  Clear
                </Button>
              )}
            </div>
          )}
          {filtering && (
            <p className="board-toolbar-count" role="status">
              {visibleCount} of {cards.length} {cards.length === 1 ? 'card' : 'cards'}
            </p>
          )}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {loading ? (
          <p className="status">Loading board…</p>
        ) : (
          <div className="board-columns">
            {COLUMNS.map((col) => (
              <Column
                key={col.id}
                id={col.id}
                label={col.label}
                cards={visibleCards.filter((c) => c.column === col.id)}
                filtering={filtering}
                onDropCard={moveCard}
                onAdd={(column) => setModal({ mode: 'new', column })}
                onOpen={(card) => setModal({ mode: 'edit', card })}
              />
            ))}
          </div>
        )}
      </main>
      <ToastStack toasts={toasts} onUndo={undoDelete} onDismiss={dismissToast} />
      {pendingDelete && (
        <ConfirmDialog
          title="Delete card?"
          message={`"${pendingDelete.title}" will be permanently deleted. This can't be undone.`}
          confirmLabel="Delete"
          onConfirm={confirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      )}
      {modal && (
        <CardModal
          initial={modal.mode === 'edit' ? modal.card : null}
          boardLabels={boardLabels}
          onSave={save}
          onClose={() => setModal(null)}
          onDelete={
            modal.mode === 'edit'
              ? () => {
                  setPendingDelete(modal.card)
                  setModal(null)
                }
              : undefined
          }
        />
      )}
    </div>
  )
}
