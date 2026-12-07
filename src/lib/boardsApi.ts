import { supabase } from './supabase'
import type { BoardData } from '../types'

export interface BoardRow {
  id: string
  name: string
  created_at: string
  created_by: string | null
}

const BOARD_COLS = 'id,name,created_at,created_by'

export const boardFromRow = (r: BoardRow): BoardData => ({
  id: r.id,
  name: r.name,
  createdAt: r.created_at,
  createdBy: r.created_by,
})

export async function fetchBoards(): Promise<BoardData[]> {
  const { data, error } = await supabase
    .from('boards')
    .select(BOARD_COLS)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as BoardRow[]).map(boardFromRow)
}

export async function fetchBoard(id: string): Promise<BoardData | null> {
  const { data, error } = await supabase.from('boards').select(BOARD_COLS).eq('id', id).maybeSingle()
  if (error) throw error
  return data ? boardFromRow(data as BoardRow) : null
}

export async function createBoard(name: string): Promise<BoardData> {
  const { data, error } = await supabase.from('boards').insert({ name }).select(BOARD_COLS).single()
  if (error) throw error
  return boardFromRow(data as BoardRow)
}

export async function renameBoard(id: string, name: string) {
  const { error } = await supabase.from('boards').update({ name }).eq('id', id)
  if (error) throw error
}

export async function deleteBoard(id: string) {
  // RLS silently matches zero rows for non-creators, so check that something was deleted.
  const { data, error } = await supabase.from('boards').delete().eq('id', id).select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('Only the board’s creator can delete it.')
}
