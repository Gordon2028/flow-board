import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import ErrorBoundary from './components/ErrorBoundary'
import './styles/tokens.css'
import './styles/base.css'
import './components/ui/Button.css'

const container = document.getElementById('root')
if (!container) throw new Error('Missing #root element')
const root = createRoot(container)

if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
  // Show a readable message instead of a blank page when the app isn't configured.
  root.render(
    <main className="fatal" id="main-content">
      <h1>FlowBoard isn’t configured</h1>
      <p>
        Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to <code>.env.local</code>{' '}
        (see <code>.env.example</code>), then restart the dev server.
      </p>
    </main>,
  )
} else {
  void import('./App').then(({ default: App }) => {
    root.render(
      <StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </StrictMode>,
    )
  })
}
