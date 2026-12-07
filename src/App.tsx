import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { useRoute } from './lib/useRoute'
import LoginPage from './pages/LoginPage'
import BoardsPage from './pages/BoardsPage'
import BoardView from './pages/BoardView'
import DesignSystemPage from './pages/DesignSystemPage'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const route = useRoute()

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
      .finally(() => setReady(true))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (route.name === 'design-system') return <DesignSystemPage />
  if (!ready) return <p className="status">Loading…</p>
  if (!session) return <LoginPage />

  const email = session.user.email ?? ''
  const signOut = () => void supabase.auth.signOut()

  if (route.name === 'board') {
    return <BoardView key={route.id} boardId={route.id} email={email} onSignOut={signOut} />
  }
  return <BoardsPage email={email} userId={session.user.id} onSignOut={signOut} />
}
