import type { ReactNode } from 'react'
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
}

export function SubNavbar({ title, meta }: SecondaryProps) {
  return (
    <div className="ui-subnav">
      <a href="#/" className="ui-subnav-crumb">Boards</a>
      <span className="ui-subnav-sep">/</span>
      <h1>{title}</h1>
      {meta && <span className="ui-subnav-meta">{meta}</span>}
    </div>
  )
}
