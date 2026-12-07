import { supabase } from './supabase'
import type { BoardData } from '../types'

export interface BoardRow {
  id: string
  name: string
  created_at: string
}

export const boardFromRow = (r: BoardRow): BoardData => ({ id: r.id, name: r.name, createdAt: r.created_at })

export async function fetchBoards(): Promise<BoardData[]> {
  const { data, error } = await supabase
    .from('boards')
    .select('id,name,created_at')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as BoardRow[]).map(boardFromRow)
}

export async function fetchBoard(id: string): Promise<BoardData | null> {
  const { data, error } = await supabase.from('boards').select('id,name,created_at').eq('id', id).maybeSingle()
  if (error) throw error
  return data ? boardFromRow(data as BoardRow) : null
}

export async function createBoard(name: string): Promise<BoardData> {
  const { data, error } = await supabase.from('boards').insert({ name }).select('id,name,created_at').single()
  if (error) throw error
  return boardFromRow(data as BoardRow)
}
