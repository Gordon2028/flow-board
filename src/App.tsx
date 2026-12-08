import { lazy, Suspense, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { useRoute } from './lib/useRoute'
import Announcer from './components/Announcer'
import LoginPage from './pages/LoginPage'
import LandingPage from './pages/LandingPage'

// Signed-in screens load on demand, so the public sign-in page ships less JavaScript.
const BoardsPage = lazy(() => import('./pages/BoardsPage'))
const BoardView = lazy(() => import('./pages/BoardView'))

// The design-system showcase is a development tool; it is not shipped to or reachable in production builds.
const DesignSystemPage = import.meta.env.DEV ? lazy(() => import('./pages/DesignSystemPage')) : null

function SkipLink() {
  return (
    <a
      href="#main-content"
      className="skip-link"
      onClick={(e) => {
        // Hash routing owns the URL hash, so move focus manually instead of navigating.
        e.preventDefault()
        document.getElementById('main-content')?.focus()
      }}
    >
      Skip to main content
    </a>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const route = useRoute()

  useEffect(() => {
    let active = true
    supabase.auth
      .getSession()
      .then(({ data }) => active && setSession(data.session))
      .catch(() => active && setSession(null))
      .finally(() => active && setReady(true))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const signOut = () => {
    supabase.auth.signOut().catch((e: unknown) => console.error('Sign out failed', e))
  }

  let page
  if (DesignSystemPage && route.name === 'design-system') {
    page = (
      <Suspense fallback={<p className="status" role="status">Loading…</p>}>
        <DesignSystemPage />
      </Suspense>
    )
  } else if (!ready) {
    page = (
      <main id="main-content" tabIndex={-1}>
        <p className="status" role="status">Loading…</p>
      </main>
    )
  } else if (!session) {
    // Visitors land on the marketing page; the sign-in form is one click away, and a link straight to a
    // board goes to sign-in so they come back to that board afterwards.
    page = route.name === 'boards' ? <LandingPage /> : <LoginPage />
  } else {
    const email = session.user.email ?? ''
    page = (
      <Suspense
        fallback={
          <main id="main-content" tabIndex={-1}>
            <p className="status" role="status">Loading…</p>
          </main>
        }
      >
        {route.name === 'board' ? (
          <BoardView key={route.id} boardId={route.id} email={email} onSignOut={signOut} />
        ) : (
          <BoardsPage email={email} userId={session.user.id} onSignOut={signOut} />
        )}
      </Suspense>
    )
  }

  return (
    <>
      <SkipLink />
      {page}
      <Announcer />
    </>
  )
}
