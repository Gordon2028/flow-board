import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  boardFromRow,
  createBoard,
  deleteBoard,
  fetchBoards,
  renameBoard,
  type BoardRow,
} from '../lib/boardsApi'
import { countCards } from '../lib/cardsApi'
import { boardPath, navigate } from '../lib/useRoute'
import { Button, Icon, Navbar } from '../components/ui'
import CreateBoardModal from '../components/CreateBoardModal'
import ConfirmDialog from '../components/ConfirmDialog'
import ToastStack, { type ToastItem } from '../components/ToastStack'
import type { BoardData } from '../types'
import './pages.css'

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

interface Props {
  email: string
  userId: string
  onSignOut: () => void
}

export default function BoardsPage({ email, userId, onSignOut }: Props) {
  const [boards, setBoards] = useState<BoardData[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [creating, setCreating] = useState(false)
  const [renaming, setRenaming] = useState<BoardData | null>(null)
  const [deleting, setDeleting] = useState<{ board: BoardData; cards: number } | null>(null)
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismissToast = useCallback((id: string) => setToasts((ts) => ts.filter((t) => t.id !== id)), [])
  const showError = (message: string, retry?: () => void) =>
    setToasts((ts) => [
      ...ts,
      { id: crypto.randomUUID(), message, kind: 'error', action: retry && { label: 'Retry', run: retry } },
    ])

  const load = useCallback(() => {
    setLoading(true)
    setLoadError('')
    return fetchBoards()
      .then(setBoards)
      .catch((e: Error) => setLoadError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    void load()

    const channel = supabase
      .channel('boards-shared')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'boards' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          const id = (payload.old as { id?: string }).id
          if (id) setBoards((bs) => bs.filter((b) => b.id !== id))
          return
        }
        const board = boardFromRow(payload.new as BoardRow)
        setBoards((bs) =>
          bs.some((b) => b.id === board.id)
            ? bs.map((b) => (b.id === board.id ? board : b))
            : [board, ...bs],
        )
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [load])

  const create = async (name: string) => {
    const board = await createBoard(name)
    setCreating(false)
    navigate(boardPath(board.id))
  }

  const rename = async (name: string) => {
    if (!renaming) return
    await renameBoard(renaming.id, name)
    setBoards((bs) => bs.map((b) => (b.id === renaming.id ? { ...b, name } : b)))
    setRenaming(null)
  }

  const askDelete = async (board: BoardData) => {
    try {
      setDeleting({ board, cards: await countCards(board.id) })
    } catch (e) {
      showError((e as Error).message, () => void askDelete(board))
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    const { board } = deleting
    setDeleting(null)
    try {
      await deleteBoard(board.id)
      setBoards((bs) => bs.filter((b) => b.id !== board.id))
    } catch (e) {
      showError((e as Error).message)
    }
  }

  return (
    <div className="page">
      <Navbar email={email} onSignOut={onSignOut} />
      <main className="boards">
        <div className="boards-header">
          <h1>My Boards</h1>
          <Button variant="accent" icon={<Icon name="plus-white" />} onClick={() => setCreating(true)}>
            New Board
          </Button>
        </div>
        {loading ? (
          <p className="status">Loading boards…</p>
        ) : loadError ? (
          <div className="status status-error" role="alert">
            <p>Couldn’t load your boards. {loadError}</p>
            <Button variant="ghost" onClick={() => void load()}>Retry</Button>
          </div>
        ) : boards.length === 0 ? (
          <p className="status">No boards yet. Create your first one.</p>
        ) : (
          <div className="boards-grid">
            {boards.map((b) => (
              <div key={b.id} className="board-tile-wrap">
                <a className="board-tile" href={boardPath(b.id)}>
                  <span className="board-tile-title">{b.name}</span>
                  <span className="board-tile-date">{formatDate(b.createdAt)}</span>
                </a>
                <div className="board-tile-actions">
                  <button type="button" aria-label={`Rename ${b.name}`} title="Rename" onClick={() => setRenaming(b)}>
                    Rename
                  </button>
                  {b.createdBy === userId && (
                    <button
                      type="button"
                      className="is-danger"
                      aria-label={`Delete ${b.name}`}
                      title="Delete"
                      onClick={() => void askDelete(b)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      {creating && <CreateBoardModal onCreate={create} onClose={() => setCreating(false)} />}
      {renaming && (
        <CreateBoardModal
          title="Rename board"
          submitLabel="Save"
          initialName={renaming.name}
          onCreate={rename}
          onClose={() => setRenaming(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete board?"
          message={`“${deleting.board.name}” and ${
            deleting.cards === 0 ? 'its' : `its ${deleting.cards}`
          } ${deleting.cards === 1 ? 'card' : 'cards'} will be permanently deleted. This can’t be undone.`}
          confirmLabel="Delete board"
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  )
}
