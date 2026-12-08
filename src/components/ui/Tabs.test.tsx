import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import Tabs from './Tabs'

describe('Tabs (segmented switch)', () => {
  it('is a labelled group of toggle buttons that reports the selected one', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Tabs label="Mode" items={[{ id: 'a', label: 'One' }, { id: 'b', label: 'Two' }]} value="a" onChange={onChange} />)
    expect(screen.getByRole('group', { name: 'Mode' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'One' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Two' })).toHaveAttribute('aria-pressed', 'false')
    await user.click(screen.getByRole('button', { name: 'Two' }))
    expect(onChange).toHaveBeenCalledWith('b')
  })
})
