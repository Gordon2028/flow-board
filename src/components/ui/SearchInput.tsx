import type { InputHTMLAttributes } from 'react'
import Icon from './Icon'
import './SearchInput.css'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: string
  onChange: (value: string) => void
}

export default function SearchInput({ value, onChange, className = '', placeholder = 'Search…', ...rest }: Props) {
  return (
    <div className={`ui-search ${className}`.trim()}>
      <span className="ui-search-icon"><Icon name="search" /></span>
      <input
        {...rest}
        type="search"
        className="ui-control ui-search-input"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.preventDefault()
            onChange('')
          }
        }}
      />
      {value && (
        <button type="button" className="ui-search-clear" aria-label="Clear search" onClick={() => onChange('')}>
          <Icon name="close" />
        </button>
      )}
    </div>
  )
}
