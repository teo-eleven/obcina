import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'

function decodeHashId(hash: string): string | null {
  try {
    return decodeURIComponent(hash.slice(1))
  } catch {
    return null // malformed escape such as "#%E0" — nothing to scroll to
  }
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Where each history entry was last scrolled to, by its location key (kept for this tab's visit).
 * Exported only so a test can check it does not grow with every filter change.
 */
export const savedPositions = new Map<string, number>()

// React Router scrolls neither to `#section` nor to the top of a new page on in-app navigation, so
// this hook does both, after the new page has rendered:
// - Back/Forward to an entry seen before: return to where it was scrolled. Shelves and search
//   results are read by route loaders, so the page is already full height when this runs;
// - `#section`: scroll to it, smoothly unless the visitor asked for reduced motion;
// - a new page: start at the top. Instant on purpose; a global smooth scroll-behavior animated this
//   jump and a reflow (content arriving) could cut it short halfway down the page.
// Not React Router's <ScrollRestoration>: it jumps to a #section before paint, so the second click
// of a double-click landed on whatever card was now under the pointer.
export function useScrollOnNavigation() {
  const { pathname, hash, key } = useLocation()
  const navigationType = useNavigationType()
  const isRestored = useRef(false)

  // Before paint, so a restored page never flashes at the top first.
  useLayoutEffect(() => {
    const saved = navigationType === 'POP' ? savedPositions.get(key) : undefined
    isRestored.current = saved !== undefined
    if (saved !== undefined) window.scrollTo(0, saved)
  }, [key, navigationType])

  // Bound in a layout effect: the old entry stops listening before the new page's first scroll
  // event (a shorter page clamps the position), so that event is never saved under the old key.
  // Saved right away as well: a filter change rewrites the URL in place under a new key, without
  // scrolling, and Back must still find that entry's place.
  // An entry rewritten in place (a filter change) can never be returned to: its position goes.
  useLayoutEffect(() => {
    const save = () => savedPositions.set(key, window.scrollY)
    save()
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [key])
  const previousKey = useRef(key)
  useLayoutEffect(() => {
    if (navigationType === 'REPLACE' && previousKey.current !== key) {
      savedPositions.delete(previousKey.current)
    }
    previousKey.current = key
  }, [key, navigationType])

  useEffect(() => {
    if (isRestored.current) return
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }
    const id = decodeHashId(hash)
    const behavior = prefersReducedMotion() ? 'auto' : 'smooth'
    if (id) document.getElementById(id)?.scrollIntoView({ behavior })
  }, [pathname, hash])
}
