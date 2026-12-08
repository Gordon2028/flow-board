import { render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import LandingPage from './LandingPage'
import App from '../App'
import { fake } from '../test/fakeSupabase'

describe('landing page', () => {
  it('has a banner, one main landmark and a single h1', () => {
    render(<LandingPage />)
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'A shared kanban board for your team' })).toBeInTheDocument()
  })

  it('has a keyword page title', async () => {
    render(<LandingPage />)
    await waitFor(() => expect(document.title).toBe('Simple Kanban boards for tasks and projects – FlowBoard'))
  })

  it('links the header and the call to action to the sign-in page', () => {
    render(<LandingPage />)
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '#/sign-in')
    expect(screen.getByRole('link', { name: 'Open FlowBoard' })).toHaveAttribute('href', '#/sign-in')
  })

  it('describes the four columns and shows a preview with a text alternative', () => {
    render(<LandingPage />)
    expect(screen.getByText(/four columns: Backlog, In Progress, In Review and Done/)).toBeInTheDocument()
    const preview = screen.getByRole('img', { name: /Example FlowBoard board called Website Launch with 7 cards/ })
    expect(preview).toBeInTheDocument()
  })

  it('covers features, how it works and common questions', () => {
    render(<LandingPage />)
    expect(screen.getByRole('heading', { level: 2, name: 'Features' })).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Features' })).getAllByRole('listitem')).toHaveLength(4)
    expect(within(screen.getByRole('region', { name: 'How it works' })).getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByRole('heading', { level: 3, name: 'Who can see my boards?' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Can I move cards without dragging?' })).toBeInTheDocument()
  })
})

describe('signed-out routing', () => {
  it('shows the landing page at the root and the sign-in form at #/sign-in', async () => {
    window.location.hash = ''
    const { unmount } = render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'A shared kanban board for your team' })).toBeInTheDocument()
    unmount()

    window.location.hash = '#/sign-in'
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'FlowBoard' })).toBeInTheDocument()
    expect(screen.getByLabelText(/^Email Address/)).toBeInTheDocument()
  })

  it('sends a signed-out visitor with a board link to sign-in, not the landing page', async () => {
    window.location.hash = '#/boards/b1'
    render(<App />)
    expect(await screen.findByLabelText(/^Email Address/)).toBeInTheDocument()
    expect(fake.client.auth.getSession).toHaveBeenCalled()
  })
})
