import type { TextareaHTMLAttributes } from 'react'
import './Field.css'

export default function Textarea({ className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`ui-control ${className}`.trim()} {...rest} />
}
