import { useEffect, useState } from 'react'

export type Route =
  | { name: 'boards' }
  | { name: 'board'; id: string }
  | { name: 'design-system' }
  | { name: 'sign-in' }

function parse(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/'
  const board = path.match(/^\/boards\/([^/]+)$/)
  const boardId = board?.[1]
  if (boardId) return { name: 'board', id: decodeURIComponent(boardId) }
  if (path === '/design-system') return { name: 'design-system' }
  if (path === '/sign-in') return { name: 'sign-in' }
  return { name: 'boards' }
}

export const boardPath = (id: string) => `#/boards/${encodeURIComponent(id)}`
export const SIGN_IN_PATH = '#/sign-in'
export const navigate = (hash: string) => {
  window.location.hash = hash
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash))
  useEffect(() => {
    const onChange = () => setRoute(parse(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
