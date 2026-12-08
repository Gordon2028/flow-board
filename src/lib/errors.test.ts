import { describe, expect, it } from 'vitest'
import { getErrorMessage } from './errors'

describe('getErrorMessage', () => {
  it('reads Error instances, plain strings and Supabase-style error objects', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('boom')
    expect(getErrorMessage('plain')).toBe('plain')
    expect(getErrorMessage({ message: 'permission denied for table cards' })).toBe('permission denied for table cards')
  })

  it('falls back for anything else', () => {
    expect(getErrorMessage(undefined)).toBe('Something went wrong.')
    expect(getErrorMessage(null, 'custom')).toBe('custom')
    expect(getErrorMessage({ message: '' })).toBe('Something went wrong.')
  })
})
