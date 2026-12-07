import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { boardFromRow, createBoard, fetchBoards, type BoardRow } from '../lib/boardsApi'
import { boardPath, navigate } from '../lib/useRoute'
import { Button, Icon, Navbar } from '../components/ui'
import CreateBoardModal from '../components/CreateBoardModal'
import type { BoardData } from '../types'
import './pages.css'

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

interface Props {
  email: string
  onSignOut: () => void
}

export default function BoardsPage({ email, onSignOut }: Props) {
  const [boards, setBoards] = useState<BoardData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let active = true
    fetchBoards()
      .then((b) => active && setBoards(b))
      .catch((e: Error) => active && setError(e.message))
      .finally(() => active && setLoading(false))

    const channel = supabase
      .channel('boards-shared')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'boards' }, (payload) => {
        const board = boardFromRow(payload.new as BoardRow)
        setBoards((bs) =>
          bs.some((b) => b.id === board.id)
            ? bs.map((b) => (b.id === board.id ? board : b))
            : [board, ...bs],
        )
      })
      .subscribe()

    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [])

  const create = async (name: string) => {
    const board = await createBoard(name)
    setCreating(false)
    navigate(boardPath(board.id))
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
        {error && <p className="form-error" role="alert">{error}</p>}
        {loading ? (
          <p className="status">Loading boards…</p>
        ) : boards.length === 0 ? (
          <p className="status">No boards yet. Create your first one.</p>
        ) : (
          <div className="boards-grid">
            {boards.map((b) => (
              <a key={b.id} className="board-tile" href={boardPath(b.id)}>
                <span className="board-tile-title">{b.name}</span>
                <span className="board-tile-date">{formatDate(b.createdAt)}</span>
              </a>
            ))}
          </div>
        )}
      </main>
      {creating && <CreateBoardModal onCreate={create} onClose={() => setCreating(false)} />}
    </div>
  )
}
