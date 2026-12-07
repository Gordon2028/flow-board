import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react'
import './Field.css'

interface Props {
  label: string
  /** "small" renders the uppercase 12px label used in the card modal. */
  variant?: 'default' | 'small'
  /** Shows a required marker next to the label (the control itself should also have `required`). */
  required?: boolean
  /** Helper text shown under the control and read with it. */
  hint?: string
  /** Error text shown under the control; also marks the control invalid. */
  error?: string
  children: ReactNode
}

/** Labelled form control. Wires `aria-describedby` and `aria-invalid` onto a single child control. */
export default function Field({ label, variant = 'default', required, hint, error, children }: Props) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined

  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
      })
    : children

  return (
    <div className={`ui-field ui-field-${variant}`}>
      <label className="ui-field-wrap">
        <span className="ui-field-label">
          {label}
          {required && (
            <span className="ui-field-required" aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </span>
        {control}
      </label>
      {hint && (
        <p id={hintId} className="ui-field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="form-error">
          {error}
        </p>
      )}
    </div>
  )
}
