import { describe, expect, it } from 'vitest'
import { formatDue, isOverdue, todayISO } from './dueDate'

describe('due dates', () => {
  it('formats today as YYYY-MM-DD in local time', () => {
    expect(todayISO(new Date(2026, 11, 7))).toBe('2026-12-07')
    expect(todayISO(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('treats a past due date as overdue unless the card is done', () => {
    expect(isOverdue({ dueDate: '2026-12-01', column: 'backlog' }, '2026-12-07')).toBe(true)
    expect(isOverdue({ dueDate: '2026-12-01', column: 'in-progress' }, '2026-12-07')).toBe(true)
    expect(isOverdue({ dueDate: '2026-12-01', column: 'done' }, '2026-12-07')).toBe(false)
  })

  it('is not overdue today, in the future, or with no date', () => {
    expect(isOverdue({ dueDate: '2026-12-07', column: 'backlog' }, '2026-12-07')).toBe(false)
    expect(isOverdue({ dueDate: '2026-12-08', column: 'backlog' }, '2026-12-07')).toBe(false)
    expect(isOverdue({ dueDate: '', column: 'backlog' }, '2026-12-07')).toBe(false)
  })

  it('formats a date for display', () => {
    expect(formatDue('2026-12-18')).toMatch(/Dec/)
    expect(formatDue('2026-12-18')).toMatch(/18/)
  })
})
