import { useCallback, useEffect, useRef, useState } from 'react'
import { COLUMNS, type BoardData, type CardData, type ColumnId } from '../types'
import { supabase } from '../lib/supabase'
import { fetchBoard, renameBoard } from '../lib/boardsApi'
import { fetchCards, fromRow, insertCards, moveCardTo, removeCard, updateCard, type CardRow } from '../lib/cardsApi'
import { Button, Navbar, SearchInput, SubNavbar, Tag } from '../components/ui'
import { endPosition, positionBetween, sortCards } from '../lib/order'
import { matchesQuery } from '../lib/filterCards'
import { collectLabels, matchesLabels } from '../lib/labels'
import Column from '../components/Column'
import CardModal, { type CardFormValues } from '../components/CardModal'
import ConfirmDialog from '../components/ConfirmDialog'
import ToastStack, { type ToastItem } from '../components/ToastStack'
import './pages.css'

type ModalState = { mode: 'new'; column: ColumnId; title: string } | { mode: 'edit'; card: CardData } | null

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
  const [loadError, setLoadError] = useState('')
  const [modal, setModal] = useState<ModalState>(null)
  const [pendingDelete, setPendingDelete] = useState<CardData | null>(null)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [query, setQuery] = useState('')
  const [selectedLabels, setSelectedLabels] = useState<string[]>([])
  const deletedRef = useRef(new Map<string, CardData>())

  const dismissToast = useCallback((id: string) => {
    setToasts((ts) => ts.filter((t) => t.id !== id))
    deletedRef.current.delete(id)
  }, [])

  const showError = useCallback((message: string, retry?: () => void) => {
    setToasts((ts) => [
      ...ts,
      { id: crypto.randomUUID(), message, kind: 'error', action: retry && { label: 'Retry', run: retry } },
    ])
  }, [])

  /** Re-fetch cards (used after a failed write to drop optimistic changes). */
  const reload = useCallback(async () => {
    try {
      setCards(await fetchCards(boardId))
    } catch (e) {
      showError(`Couldn’t refresh the board. ${(e as Error).message}`)
    }
  }, [boardId, showError])

  /** Initial load of the board and its cards, with an inline Retry if it fails. */
  const loadAll = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const [b, cs] = await Promise.all([fetchBoard(boardId), fetchCards(boardId)])
      if (b) setBoard(b)
      else setMissing(true)
      setCards(cs)
    } catch (e) {
      setLoadError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [boardId])

  useEffect(() => {
    void loadAll()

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
      supabase.removeChannel(channel)
    }
  }, [boardId, loadAll])

  /** Runs a write; on failure shows an error toast (with Retry) and re-syncs from the server. */
  const run = async (op: () => Promise<void>, retry?: () => void) => {
    try {
      await op()
    } catch (e) {
      showError((e as Error).message, retry)
      await reload()
    }
  }

  const placeCard = (id: string, column: ColumnId, position: number) => {
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, column, position } : c)))
    void run(() => moveCardTo(id, column, position), () => placeCard(id, column, position))
  }

  /** Drop at `index` among the cards currently shown in `column` (the dragged card may be among them). */
  const dropCard = (id: string, column: ColumnId, index: number) => {
    const list = visibleCards.filter((c) => c.column === column)
    const cur = list.findIndex((c) => c.id === id)
    if (cur !== -1 && (index === cur || index === cur + 1)) return // dropped back where it was
    const rest = list.filter((c) => c.id !== id)
    const at = cur !== -1 && index > cur ? index - 1 : index
    placeCard(id, column, positionBetween(rest[at - 1]?.position, rest[at]?.position))
  }

  const moveToColumn = (card: CardData, column: ColumnId) =>
    placeCard(card.id, column, endPosition(cards.filter((c) => c.column === column && c.id !== card.id)))

  const addCard = (card: CardData) => {
    setCards((cs) => (cs.some((c) => c.id === card.id) ? cs : [...cs, card]))
    void run(() => insertCards([card]), () => addCard(card))
  }

  const newCard = (values: CardFormValues): CardData => ({
    ...values,
    id: crypto.randomUUID(),
    boardId,
    createdAt: new Date().toISOString(),
    position: endPosition(cards.filter((c) => c.column === values.column)),
  })

  const quickAdd = (column: ColumnId, title: string) =>
    addCard(newCard({ title, description: '', priority: 'Medium', dueDate: '', labels: [], column }))

  const deleteCard = (id: string) => {
    setCards((cs) => cs.filter((c) => c.id !== id))
    void run(() => removeCard(id))
  }

  const confirmDelete = () => {
    if (pendingDelete) {
      const card = pendingDelete
      deleteCard(card.id)
      deletedRef.current.set(card.id, card)
      setToasts((ts) => [
        ...ts,
        { id: card.id, message: `Deleted "${card.title}"`, action: { label: 'Undo', run: () => undoDelete(card.id) } },
      ])
    }
    setPendingDelete(null)
  }

  const undoDelete = (id: string) => {
    const card = deletedRef.current.get(id)
    dismissToast(id)
    if (!card) return
    setCards((cs) => (cs.some((c) => c.id === id) ? cs : [...cs, card]))
    void run(() => insertCards([card]))
  }

  /** Saves from the card form. Throws on failure so the modal stays open with the user's input. */
  const save = async (values: CardFormValues) => {
    if (!modal) return
    if (modal.mode === 'new') {
      const card = newCard(values)
      await insertCards([card])
      setCards((cs) => (cs.some((c) => c.id === card.id) ? cs : [...cs, card]))
    } else {
      const prev = modal.card
      const position =
        values.column === prev.column
          ? prev.position
          : endPosition(cards.filter((c) => c.column === values.column && c.id !== prev.id))
      const card: CardData = { ...prev, ...values, position }
      await updateCard(card)
      setCards((cs) => cs.map((c) => (c.id === card.id ? card : c)))
    }
    setModal(null)
  }

  const renameThisBoard = (name: string) => {
    const prev = board
    setBoard((b) => (b ? { ...b, name } : b))
    renameBoard(boardId, name).catch((e: Error) => {
      setBoard(prev)
      showError(`Couldn’t rename the board. ${e.message}`, () => renameThisBoard(name))
    })
  }

  const boardLabels = collectLabels(cards)
  // Ignore selected labels that no longer exist on the board (e.g. after a card was edited or deleted).
  const activeLabels = selectedLabels.filter((l) => boardLabels.includes(l))
  const filtering = query.trim() !== '' || activeLabels.length > 0
  const sortedCards = sortCards(cards)
  const visibleCards = filtering
    ? sortedCards.filter((c) => matchesQuery(c, query) && matchesLabels(c, activeLabels))
    : sortedCards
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
      <SubNavbar title={board?.name ?? '…'} meta={`${COLUMNS.length} columns`} onRename={board ? renameThisBoard : undefined} />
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
        {loading ? (
          <p className="status">Loading board…</p>
        ) : loadError ? (
          <div className="status status-error" role="alert">
            <p>Couldn’t load this board. {loadError}</p>
            <Button variant="ghost" onClick={() => void loadAll()}>Retry</Button>
          </div>
        ) : (
          <div className="board-columns">
            {COLUMNS.map((col) => (
              <Column
                key={col.id}
                id={col.id}
                label={col.label}
                cards={visibleCards.filter((c) => c.column === col.id)}
                filtering={filtering}
                onDropCard={dropCard}
                onAdd={(column, title) => setModal({ mode: 'new', column, title })}
                onQuickAdd={quickAdd}
                onOpen={(card) => setModal({ mode: 'edit', card })}
                onMove={moveToColumn}
              />
            ))}
          </div>
        )}
      </main>
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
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
          initial={
            modal.mode === 'edit'
              ? modal.card
              : modal.title
                ? { title: modal.title, description: '', priority: 'Medium', dueDate: '', labels: [], column: modal.column }
                : null
          }
          defaultColumn={modal.mode === 'new' ? modal.column : undefined}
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
