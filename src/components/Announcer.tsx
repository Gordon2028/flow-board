import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { setAnnouncer } from '../lib/announce'

/** Visually hidden live region; lives in <body> so it keeps working while a modal makes #root inert. */
export default function Announcer() {
  const [message, setMessage] = useState('')

  useEffect(() => {
    setAnnouncer((m) => {
      setMessage('') // clear first so repeating the same text is announced again
      requestAnimationFrame(() => setMessage(m))
    })
    return () => setAnnouncer(null)
  }, [])

  return createPortal(
    <div className="sr-only" data-announcer role="status" aria-live="polite" aria-atomic="true">
      {message}
    </div>,
    document.body,
  )
}
