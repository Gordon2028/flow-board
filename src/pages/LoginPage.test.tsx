import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import LoginPage from './LoginPage'
import { fake } from '../test/fakeSupabase'

const setup = () => {
  const user = userEvent.setup()
  render(<LoginPage />)
  return user
}
const submitButton = () => screen.getAllByRole('button', { name: /^(Sign in|Sign up|Please wait…)$/ }).find((b) => b.getAttribute('type') === 'submit') as HTMLElement

describe('login page', () => {
  it('has a main landmark, a heading and a descriptive page title', async () => {
    setup()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'FlowBoard' })).toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('Simple Kanban boards for tasks and projects – FlowBoard'))
  })

  it('offers sign in and sign up as a labelled group of toggle buttons', async () => {
    const user = setup()
    const group = screen.getByRole('group', { name: 'Sign in or sign up' })
    expect(group).toBeInTheDocument()
    const signIn = screen.getAllByRole('button', { name: 'Sign in' }).find((b) => b.hasAttribute('aria-pressed')) as HTMLElement
    const signUp = screen.getByRole('button', { name: 'Sign up', pressed: false })
    expect(signIn).toHaveAttribute('aria-pressed', 'true')
    await user.click(signUp)
    expect(signUp).toHaveAttribute('aria-pressed', 'true')
    expect(signIn).toHaveAttribute('aria-pressed', 'false')
  })

  it('tells the browser what each field is for', async () => {
    const user = setup()
    expect(screen.getByLabelText(/^Email Address/)).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText(/^Password/)).toHaveAttribute('autocomplete', 'current-password')
    await user.click(screen.getByRole('button', { name: 'Sign up' }))
    expect(screen.getByLabelText(/^Password/)).toHaveAttribute('autocomplete', 'new-password')
  })

  it('states the password rule up front when signing up and requires 8 characters', async () => {
    const user = setup()
    expect(screen.queryByText('At least 8 characters.')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Sign up' }))
    const password = screen.getByLabelText(/^Password/)
    expect(screen.getByText('At least 8 characters.')).toBeInTheDocument()
    expect(password).toHaveAttribute('minlength', '8')
    expect(password.getAttribute('aria-describedby')).toBeTruthy()
  })

  it('signs in with the email and password', async () => {
    const user = setup()
    await user.type(screen.getByLabelText(/^Email Address/), 'a@example.com')
    await user.type(screen.getByLabelText(/^Password/), 'correct-horse{Enter}')
    await waitFor(() => expect(fake.client.auth.signInWithPassword).toHaveBeenCalledWith({ email: 'a@example.com', password: 'correct-horse' }))
  })

  it('shows a sign-in error next to the password field', async () => {
    fake.client.auth.signInWithPassword.mockResolvedValue({ data: {}, error: { message: 'Invalid login credentials' } })
    const user = setup()
    await user.type(screen.getByLabelText(/^Email Address/), 'a@example.com')
    await user.type(screen.getByLabelText(/^Password/), 'wrong-password{Enter}')
    const error = await screen.findByText('Invalid login credentials')
    const password = screen.getByLabelText(/^Password/)
    expect(password).toHaveAttribute('aria-invalid', 'true')
    expect(password.getAttribute('aria-describedby')).toContain(error.id)
  })

  // Regression: a network failure used to leave the button stuck on "busy" forever.
  it('recovers from a network failure instead of hanging', async () => {
    fake.client.auth.signInWithPassword.mockRejectedValue(new Error('Failed to fetch'))
    const user = setup()
    await user.type(screen.getByLabelText(/^Email Address/), 'a@example.com')
    await user.type(screen.getByLabelText(/^Password/), 'correct-horse{Enter}')
    expect(await screen.findByText('Failed to fetch')).toBeInTheDocument()
    await waitFor(() => expect(submitButton()).toBeEnabled())
    expect(submitButton()).toHaveTextContent('Sign in')
  })

  it('disables the button and says so while signing in', async () => {
    let finish: (v: unknown) => void = () => {}
    fake.client.auth.signInWithPassword.mockReturnValue(new Promise((r) => (finish = r)))
    const user = setup()
    await user.type(screen.getByLabelText(/^Email Address/), 'a@example.com')
    await user.type(screen.getByLabelText(/^Password/), 'correct-horse{Enter}')
    await waitFor(() => expect(submitButton()).toBeDisabled())
    expect(submitButton()).toHaveTextContent('Please wait…')
    finish({ data: {}, error: null })
    await waitFor(() => expect(submitButton()).toBeEnabled())
  })

  it('announces the confirm-your-email notice as a status message', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Sign up' }))
    await user.type(screen.getByLabelText(/^Email Address/), 'new@example.com')
    await user.type(screen.getByLabelText(/^Password/), 'long-enough-1{Enter}')
    expect(await screen.findByRole('status')).toHaveTextContent('Check your email to confirm your account')
    expect(fake.client.auth.signUp).toHaveBeenCalledWith({ email: 'new@example.com', password: 'long-enough-1' })
  })

  it('clears messages when switching between sign in and sign up', async () => {
    fake.client.auth.signInWithPassword.mockResolvedValue({ data: {}, error: { message: 'Invalid login credentials' } })
    const user = setup()
    await user.type(screen.getByLabelText(/^Email Address/), 'a@example.com')
    await user.type(screen.getByLabelText(/^Password/), 'wrong-password{Enter}')
    await screen.findByText('Invalid login credentials')
    await user.click(screen.getByRole('button', { name: 'Sign up' }))
    expect(screen.queryByText('Invalid login credentials')).toBeNull()
  })
})
