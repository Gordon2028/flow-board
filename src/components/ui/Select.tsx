import type { SelectHTMLAttributes } from 'react'
import './Field.css'

export default function Select({ className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`ui-control ${className}`.trim()} {...rest}>
      {children}
    </select>
  )
}
