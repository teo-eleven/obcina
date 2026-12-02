import type { MouseEvent } from 'react'
import { Link, useLocation, type LinkProps } from 'react-router'
import { DOUBLE_TAP_WINDOW_MS } from '../constants'

// The last link followed, shared by every OnceLink: after the first tap the card may re-render, so
// the second tap can land on a new instance of the same link.
let lastFollowed: { readonly to: string; readonly at: number } | null = null

/**
 * A Link that never pushes the page you are already on a second time. React Router pushes a new
 * history entry even for the current location, so a double-tap on a card could leave two entries
 * for the same product and Back needed two taps (issue #5). `to` is a plain path: a hash or query
 * would never equal the pathname, so such links aren't guarded (use Link for those).
 * A second click on the same link within DOUBLE_TAP_WINDOW_MS is ignored as well: on WebKit phones
 * it could arrive before anything showed that the first one had landed.
 */
export function OnceLink({ to, onClick, ...props }: LinkProps & { to: string }) {
  const { pathname } = useLocation()

  function guard(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event)
    // A modified or middle click opens a new tab or window; that is never a duplicate.
    const opensElsewhere = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey
    if (opensElsewhere || event.button !== 0) return
    // window.location is read at click time: it is already the new page if the first tap landed.
    const isCurrentPage = window.location.pathname === to || pathname === to
    const now = performance.now()
    const isDoubleTap = lastFollowed?.to === to && now - lastFollowed.at < DOUBLE_TAP_WINDOW_MS
    if (isCurrentPage || isDoubleTap) {
      event.preventDefault()
      return
    }
    lastFollowed = { to, at: now }
  }

  return <Link to={to} onClick={guard} {...props} />
}
