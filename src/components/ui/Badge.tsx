import './Badge.css'

export default function Badge({ tone, children }: { tone: 'high' | 'medium' | 'low'; children: string }) {
  return <span className={`ui-badge ui-badge-${tone}`}>{children}</span>
}
