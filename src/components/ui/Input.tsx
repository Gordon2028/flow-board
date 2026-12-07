import type { ComponentProps } from 'react'
import './Field.css'

export default function Input({ className = '', ...rest }: ComponentProps<'input'>) {
  return <input className={`ui-control ${className}`.trim()} {...rest} />
}
