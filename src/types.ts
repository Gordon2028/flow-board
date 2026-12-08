export type ColumnId = 'backlog' | 'in-progress' | 'review' | 'done'
export type Priority = 'High' | 'Medium' | 'Low'

export interface CardData {
  id: string
  boardId: string
  title: string
  description: string
  /** Who is responsible for the card; empty when unassigned. */
  assignee: string
  priority: Priority
  dueDate: string
  column: ColumnId
  labels: string[]
  /** Sort key within a column (ascending). */
  position: number
  createdAt?: string
}

export interface BoardData {
  id: string
  name: string
  createdAt: string
  createdBy: string | null
}

export const COLUMNS: { id: ColumnId; label: string }[] = [
  { id: 'backlog', label: 'Backlog' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'review', label: 'In Review' },
  { id: 'done', label: 'Done' },
]

export const PRIORITIES: Priority[] = ['High', 'Medium', 'Low']
