import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { getErrorMessage } from '../lib/errors'
import { usePageTitle } from '../lib/usePageTitle'
import { Button, Field, Input, Logo, Tabs } from '../components/ui'
import './pages.css'

type Mode = 'signin' | 'signup'

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  // The sign-in screen is the public landing page, so its title carries the keywords.
  usePageTitle('Simple Kanban boards for tasks and projects')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) setError(error.message)
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password })
        if (error) setError(error.message)
        else if (!data.session) setNotice('Check your email to confirm your account, then sign in.')
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not reach the server. Check your connection and try again.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login" id="main-content" tabIndex={-1}>
      <div className="login-brand">
        <Logo size={48} />
        <h1>FlowBoard</h1>
        <p>Sign in to manage your boards</p>
      </div>
      <div className="login-card">
        <Tabs<Mode>
          label="Sign in or sign up"
          items={[
            { id: 'signin', label: 'Sign in' },
            { id: 'signup', label: 'Sign up' },
          ]}
          value={mode}
          onChange={(m) => {
            setMode(m)
            setError('')
            setNotice('')
          }}
        />
        <form className="login-form" onSubmit={submit}>
          <Field label="Email Address" required>
            <Input
              type="email"
              required
              autoFocus
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field
            label="Password"
            required
            hint={mode === 'signup' ? 'At least 8 characters.' : undefined}
            error={error}
          >
            <Input
              type="password"
              required
              minLength={8}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {notice && <p className="form-notice" role="status">{notice}</p>}
          <Button type="submit" full disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Sign up'}
          </Button>
        </form>
      </div>
    </main>
  )
}
