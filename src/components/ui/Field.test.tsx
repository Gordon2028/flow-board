import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Field from './Field'
import Input from './Input'
import Select from './Select'

describe('Field', () => {
  it('labels its control', () => {
    render(
      <Field label="Name">
        <Input />
      </Field>,
    )
    expect(screen.getByLabelText('Name')).toBeInTheDocument()
  })

  it('marks required fields visually without changing the accessible name', () => {
    render(
      <Field label="Name" required>
        <Input required />
      </Field>,
    )
    expect(screen.getByRole('textbox', { name: 'Name' })).toBeRequired()
    expect(document.querySelector('.ui-field-required')).toHaveAttribute('aria-hidden', 'true')
  })

  it('reads a hint as the control’s description', () => {
    render(
      <Field label="Password" hint="At least 8 characters.">
        <Input />
      </Field>,
    )
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('At least 8 characters.')
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid')
  })

  it('ties an error to the control and marks it invalid', () => {
    render(
      <Field label="Name" error="Enter a card name.">
        <Input />
      </Field>,
    )
    const input = screen.getByRole('textbox')
    expect(input).toBeInvalid()
    expect(input).toHaveAccessibleDescription('Enter a card name.')
  })

  it('reads both the error and the hint', () => {
    render(
      <Field label="Password" hint="At least 8 characters." error="Too short.">
        <Input />
      </Field>,
    )
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Too short. At least 8 characters.')
  })

  it('works with dropdowns too', () => {
    render(
      <Field label="Priority" error="Pick one.">
        <Select>
          <option>High</option>
        </Select>
      </Field>,
    )
    expect(screen.getByRole('combobox', { name: 'Priority' })).toBeInvalid()
  })
})
