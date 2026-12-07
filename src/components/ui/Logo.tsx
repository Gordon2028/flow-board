import Icon from './Icon'
import './Logo.css'

export default function Logo({ size = 32 }: { size?: 32 | 48 }) {
  return (
    <span className={`ui-logo ui-logo-${size}`}>
      <Icon name={size === 48 ? 'logo-24' : 'logo-20'} />
    </span>
  )
}
