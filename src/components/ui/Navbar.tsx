import { useRef, useState, type ReactNode } from 'react'
import Logo from './Logo'
import Avatar from './Avatar'
import Button from './Button'
import './Navbar.css'

interface PrimaryProps {
  email: string
  onSignOut: () => void
}

export function Navbar({ email, onSignOut }: PrimaryProps) {
  return (
    <header className="ui-navbar">
      <div className="ui-navbar-left">
        <a className="ui-navbar-brand" href="#/">
          <Logo />
          <span>FlowBoard</span>
        </a>
        <a href="#/" className="ui-navbar-link">Boards</a>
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
}

export function SubNavbar({ title, meta, onRename }: SecondaryProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(title)
  const cancelled = useRef(false)

  const finish = () => {
    setEditing(false)
    const name = draft.trim()
    if (!cancelled.current && name && name !== title) onRename?.(name)
  }

  return (
    <div className="ui-subnav">
      <a href="#/" className="ui-subnav-crumb">Boards</a>
      <span className="ui-subnav-sep">/</span>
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
            type="button"
            className="ui-subnav-title"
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
    </div>
  )
}
