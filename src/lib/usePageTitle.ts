import { useEffect } from 'react'

/** Sets the document title ("<title> – FlowBoard") for the current screen (WCAG 2.4.2). */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} – FlowBoard`
  }, [title])
}
