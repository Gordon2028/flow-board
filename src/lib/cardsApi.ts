import { supabase } from './supabase'
import type { CardData, ColumnId, Priority } from '../types'

export interface CardRow {
  id: string
  board_id: string
  title: string
  description: string
  priority: Priority
  due_date: string | null
  column: ColumnId
  labels: string[] | null
  created_at: string
}

const COLUMNS_SQL = 'id,board_id,title,description,priority,due_date,column,labels,created_at'

export const fromRow = (r: CardRow): CardData => ({
  id: r.id,
  boardId: r.board_id,
  title: r.title,
  description: r.description,
  priority: r.priority,
  dueDate: r.due_date ?? '',
  column: r.column,
  labels: r.labels ?? [],
  createdAt: r.created_at,
})

const toRow = (c: CardData) => ({
  id: c.id,
  board_id: c.boardId,
  title: c.title,
  description: c.description,
  priority: c.priority,
  due_date: c.dueDate || null,
  column: c.column,
  labels: c.labels,
  ...(c.createdAt ? { created_at: c.createdAt } : {}),
})

export async function fetchCards(boardId: string): Promise<CardData[]> {
  const { data, error } = await supabase
    .from('cards')
    .select(COLUMNS_SQL)
    .eq('board_id', boardId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data as CardRow[]).map(fromRow)
}

export async function insertCards(cards: CardData[]) {
  const { error } = await supabase.from('cards').insert(cards.map(toRow))
  if (error) throw error
}

export async function updateCard(card: CardData) {
  const { title, description, priority, due_date, column, labels } = toRow(card)
  const { error } = await supabase
    .from('cards')
    .update({ title, description, priority, due_date, column, labels })
    .eq('id', card.id)
  if (error) throw error
}

export async function moveCardTo(id: string, column: ColumnId) {
  const { error } = await supabase.from('cards').update({ column }).eq('id', id)
  if (error) throw error
}

export async function removeCard(id: string) {
  const { error } = await supabase.from('cards').delete().eq('id', id)
  if (error) throw error
}
