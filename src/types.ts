export type ColumnId = 'todo' | 'in-progress' | 'done'
export type Priority = 'High' | 'Medium' | 'Low'

export interface CardData {
  id: string
  boardId: string
  title: string
  description: string
  priority: Priority
  dueDate: string
  column: ColumnId
  labels: string[]
  createdAt?: string
}

export interface BoardData {
  id: string
  name: string
  createdAt: string
}

export const COLUMNS: { id: ColumnId; label: string }[] = [
  { id: 'todo', label: 'To Do' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'done', label: 'Done' },
]

export const PRIORITIES: Priority[] = ['High', 'Medium', 'Low']
