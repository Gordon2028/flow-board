import type { InputHTMLAttributes } from 'react'
import './Field.css'

export default function Input({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`ui-control ${className}`.trim()} {...rest} />
}
