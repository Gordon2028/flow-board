import { Component, type ErrorInfo, type ReactNode } from 'react'

interface State {
  error: Error | null
}

/** Catches render errors so users see a recoverable message instead of a blank page. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="fatal" id="main-content" tabIndex={-1}>
        <h1>Something went wrong</h1>
        <p>FlowBoard hit an unexpected error. Your data is safe. Reload the page to try again.</p>
        <button type="button" className="ui-button ui-button-primary" onClick={() => window.location.reload()}>
          Reload
        </button>
      </main>
    )
  }
}
