import { useEffect, useState } from 'react'

export type Route =
  | { name: 'boards' }
  | { name: 'board'; id: string }
  | { name: 'design-system' }

function parse(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/'
  const board = path.match(/^\/boards\/([^/]+)$/)
  const boardId = board?.[1]
  if (boardId) return { name: 'board', id: decodeURIComponent(boardId) }
  if (path === '/design-system') return { name: 'design-system' }
  return { name: 'boards' }
}

export const boardPath = (id: string) => `#/boards/${encodeURIComponent(id)}`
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
