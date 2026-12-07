import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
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

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) setError(error.message)
      else if (!data.session) setNotice('Check your email to confirm your account, then sign in.')
    }
    setBusy(false)
  }

  return (
    <div className="login">
      <div className="login-brand">
        <Logo size={48} />
        <h1>FlowBoard</h1>
        <p>Sign in to manage your boards</p>
      </div>
      <div className="login-card">
        <Tabs<Mode>
          items={[
            { id: 'signin', label: 'Password' },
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
          <Field label="Email Address">
            <Input type="email" required autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password">
            <Input type="password" required minLength={6} placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="form-notice">{notice}</p>}
          <Button type="submit" full disabled={busy}>
            {mode === 'signin' ? 'Sign in' : 'Sign up'}
          </Button>
        </form>
      </div>
    </div>
  )
}
