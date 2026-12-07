import type { ButtonHTMLAttributes, ReactNode } from 'react'
import './Button.css'

export type ButtonVariant = 'primary' | 'accent' | 'danger' | 'ghost' | 'text-danger' | 'text-muted'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  icon?: ReactNode
  full?: boolean
}

export default function Button({ variant = 'primary', icon, full, className = '', children, type = 'button', ...rest }: Props) {
  const cls = ['ui-button', `ui-button-${variant}`, full ? 'ui-button-full' : '', className].filter(Boolean).join(' ')
  return (
    <button type={type} className={cls} {...rest}>
      {icon}
      {children}
    </button>
  )
}
