import { describe, expect, it } from 'vitest'
import field from '../components/ui/Field.css?raw'
import toast from '../components/ToastStack.css?raw'
import base from '../styles/base.css?raw'
import modal from '../components/ui/Modal.css?raw'
import tag from '../components/ui/Tag.css?raw'
import button from '../components/ui/Button.css?raw'
import navbar from '../components/ui/Navbar.css?raw'
import avatar from '../components/ui/Avatar.css?raw'
import card from '../components/Card.css?raw'

const rule = (css: string, selector: string) => {
  const start = css.indexOf(`${selector} {`)
  if (start === -1) throw new Error(`rule not found: ${selector}`)
  return css.slice(start, css.indexOf('}', start))
}

describe('dropdowns', () => {
  it('draw their own chevron-down inside the control instead of the native arrow', () => {
    const select = rule(field, 'select.ui-control')
    expect(select).toMatch(/appearance:\s*none/)
    expect(select).toContain('data:image/svg+xml')
    expect(select).toContain("d='m6 9 6 6 6-6'") // chevron-down path
    expect(select).toMatch(/background-position:\s*right 12px center/)
    expect(select).toMatch(/padding:\s*0 36px 0/) // room so text can't run under the chevron
  })

  // Regression: the `background` shorthand on focus wiped the chevron image.
  it('keeps the chevron when focused (focus tint must not use the background shorthand)', () => {
    const focus = rule(field, '.ui-control:focus')
    expect(focus).toMatch(/background-color:/)
    expect(focus).not.toMatch(/(^|[\s;{])background:/)
  })
})

describe('focus and form controls', () => {
  it('shows a visible focus outline on controls', () => {
    expect(rule(field, '.ui-control:focus-visible')).toMatch(/outline:\s*2px solid/)
  })

  it('uses the 3:1 control border token', () => {
    expect(rule(field, '.ui-control')).toContain('var(--color-border-control)')
  })
})

describe('motion, helpers and tokens', () => {
  it('respects prefers-reduced-motion and hides the toast countdown bar', () => {
    expect(base).toMatch(/@media \(prefers-reduced-motion: reduce\)/)
    expect(base).toMatch(/\.toast-bar \{ display: none; \}/)
  })

  it('provides the screen-reader-only and skip-link helpers', () => {
    expect(base).toContain('.sr-only')
    expect(base).toContain('.skip-link')
  })

  it('keeps colours in tokens instead of hard-coding them', () => {
    expect(toast).not.toMatch(/#[0-9a-f]{3,8}\b/i)
    expect(toast).not.toContain('!important')
    expect(avatar).not.toMatch(/#fff\b/i)
  })
})

describe('target sizes (WCAG 2.5.8, at least 24px)', () => {
  it('modal close button is 32px', () => {
    const close = rule(modal, '.ui-modal-close')
    expect(close).toMatch(/width:\s*32px/)
    expect(close).toMatch(/height:\s*32px/)
  })

  it('tag remove button and filter tags are at least 24px', () => {
    expect(rule(tag, '.ui-tag-remove')).toMatch(/width:\s*24px/)
    expect(rule(tag, '.ui-tag-button')).toMatch(/min-height:\s*24px/)
  })

  it('text-style buttons are at least 24px tall', () => {
    const textButtons = button.slice(button.indexOf('.ui-button-text-danger, .ui-button-text-muted {'))
    expect(textButtons).toMatch(/min-height:\s*24px/)
  })

  it('the card menu items are comfortably tall', () => {
    expect(card).toMatch(/\.task-card-menu-list button \{[^}]*min-height:\s*32px/)
  })
})

describe('reflow (WCAG 1.4.10)', () => {
  it('the navbar can grow with larger text instead of having a fixed height', () => {
    const nav = rule(navbar, '.ui-navbar')
    expect(nav).toMatch(/min-height:/)
    expect(nav).not.toMatch(/(^|[\s;{])height:/)
    expect(nav).toMatch(/flex-wrap:\s*wrap/)
  })

  it('tags wrap instead of being cut off', () => {
    const t = rule(tag, '.ui-tag')
    expect(t).toMatch(/white-space:\s*normal/)
    expect(t).not.toMatch(/text-overflow:\s*ellipsis/)
  })
})
