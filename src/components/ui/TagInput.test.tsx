import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import TagInput from './TagInput'
import Announcer from '../Announcer'

function Harness({ initial = [] as string[], suggestions = ['design', 'bug'] }) {
  const [labels, setLabels] = useState(initial)
  return (
    <>
      <TagInput value={labels} onChange={setLabels} suggestions={suggestions} />
      <output data-testid="value">{labels.join('|')}</output>
      <Announcer />
    </>
  )
}
const value = () => screen.getByTestId('value').textContent

describe('TagInput', () => {
  it('adds a label on Enter, lower-cased', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.type(screen.getByRole('textbox', { name: 'Add labels' }), 'Front End{Enter}')
    expect(value()).toBe('front end')
  })

  it('adds several labels separated by commas', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.type(screen.getByRole('textbox', { name: 'Add labels' }), 'a,b,{Enter}')
    expect(value()).toBe('a|b')
  })

  it('ignores duplicates and stops at five labels', async () => {
    const user = userEvent.setup()
    render(<Harness initial={['a', 'b', 'c', 'd']} />)
    const input = screen.getByRole('textbox', { name: 'Add labels' })
    await user.type(input, 'a{Enter}')
    expect(value()).toBe('a|b|c|d')
    await user.type(input, 'e{Enter}')
    expect(value()).toBe('a|b|c|d|e')
    expect(screen.getByRole('textbox', { name: 'Add labels' })).toBeDisabled()
  })

  it('removes a label with its button, or the last one with Backspace', async () => {
    const user = userEvent.setup()
    render(<Harness initial={['a', 'b', 'c']} />)
    await user.click(screen.getByRole('button', { name: 'Remove b' }))
    expect(value()).toBe('a|c')
    await user.click(screen.getByRole('textbox', { name: 'Add labels' }))
    await user.keyboard('{Backspace}')
    expect(value()).toBe('a')
  })

  it('adds a suggested label with one click and hides it once used', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const group = screen.getByRole('group', { name: 'Suggested labels' })
    await user.click(screen.getByRole('button', { name: 'design' }))
    expect(value()).toBe('design')
    expect(group).not.toHaveTextContent('design')
    expect(group).toHaveTextContent('bug')
  })

  it('announces added and removed labels to screen readers', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.type(screen.getByRole('textbox', { name: 'Add labels' }), 'urgent{Enter}')
    expect(await screen.findByText('Added label urgent')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remove urgent' }))
    expect(await screen.findByText('Removed label urgent')).toBeInTheDocument()
  })
})
