type Listener = (message: string) => void

let listener: Listener | null = null

/** Registered by the <Announcer/> live region. */
export function setAnnouncer(l: Listener | null) {
  listener = l
}

/** Politely announce a status change to screen-reader users (e.g. "Moved Fix bug to Done"). */
export function announce(message: string) {
  listener?.(message)
}
