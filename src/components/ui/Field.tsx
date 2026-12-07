import type { ReactNode } from 'react'
import './Field.css'

interface Props {
  label: string
  /** "small" renders the uppercase 12px label used in the card modal. */
  variant?: 'default' | 'small'
  children: ReactNode
}

export default function Field({ label, variant = 'default', children }: Props) {
  return (
    <label className={`ui-field ui-field-${variant}`}>
      <span className="ui-field-label">{label}</span>
      {children}
    </label>
  )
}
