import { useRef, useState, type ReactNode } from 'react'
import Logo from './Logo'
import Avatar from './Avatar'
import Button from './Button'
import './Navbar.css'

interface PrimaryProps {
  email: string
  onSignOut: () => void
  /** Marks the matching nav link as the current page. */
  current?: 'boards'
}

export function Navbar({ email, onSignOut, current }: PrimaryProps) {
  return (
    <header className="ui-navbar">
      <div className="ui-navbar-left">
        <a className="ui-navbar-brand" href="#/">
          <Logo />
          <span>FlowBoard</span>
        </a>
        <nav aria-label="Main">
          <a href="#/" className="ui-navbar-link" aria-current={current === 'boards' ? 'page' : undefined}>
            Boards
          </a>
        </nav>
      </div>
      <div className="ui-navbar-right">
        <Avatar name={email} />
        <Button variant="ghost" className="ui-navbar-signout" onClick={onSignOut}>Sign out</Button>
      </div>
    </header>
  )
}

interface SecondaryProps {
  title: string
  meta?: ReactNode
  /** When given, clicking the title turns it into an input; Enter/blur saves, Esc cancels. */
  onRename?: (name: string) => void
  /** Page-level actions, shown at the right end of the bar (e.g. "New card"). */
  actions?: ReactNode
}

export function SubNavbar({ title, meta, onRename, actions }: SecondaryProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(title)
  const cancelled = useRef(false)
  const titleButton = useRef<HTMLButtonElement>(null)

  const finish = () => {
    setEditing(false)
    requestAnimationFrame(() => titleButton.current?.focus())
    const name = draft.trim()
    if (!cancelled.current && name && name !== title) onRename?.(name)
  }

  return (
    <section className="ui-subnav" aria-label="Board details">
      <nav aria-label="Breadcrumb" className="ui-subnav-nav">
        <a href="#/" className="ui-subnav-crumb">Boards</a>
        <span className="ui-subnav-sep" aria-hidden="true">/</span>
      </nav>
      {editing ? (
        <input
          className="ui-subnav-edit"
          aria-label="Board name"
          autoFocus
          maxLength={80}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={finish}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              cancelled.current = true
              e.currentTarget.blur()
            }
          }}
        />
      ) : onRename ? (
        <h1>
          <button
            ref={titleButton}
            type="button"
            className="ui-subnav-title"
            aria-label={`Rename board ${title}`}
            title="Click to rename"
            onClick={() => {
              cancelled.current = false
              setDraft(title)
              setEditing(true)
            }}
          >
            {title}
          </button>
        </h1>
      ) : (
        <h1>{title}</h1>
      )}
      {meta && <span className="ui-subnav-meta">{meta}</span>}
      {actions && <div className="ui-subnav-actions">{actions}</div>}
    </section>
  )
}
