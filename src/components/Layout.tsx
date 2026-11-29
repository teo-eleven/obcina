import { COMMON_TEXT } from '../constants'
import { Outlet, useNavigation } from 'react-router'
import { useScrollOnNavigation } from '../hooks'
import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'

export function Layout() {
  useScrollOnNavigation()
  // A lazy page or its data can take a moment to arrive; say so instead of looking frozen.
  const isNavigating = useNavigation().state !== 'idle'

  return (
    <>
      <a
        href="#continut"
        className="bg-brad-700 text-crema-50 sr-only z-20 rounded-md focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-4 focus:py-2"
      >
        {COMMON_TEXT.skipToContent}
      </a>
      {isNavigating && (
        <div
          aria-hidden="true"
          className="bg-afina-500 fixed inset-x-0 top-0 z-30 h-1 animate-pulse"
        />
      )}
      {/* Always in the page, so screen readers hear the text when it appears (a shelf or the search
        catalogue is read before the page shows, and a slow read would otherwise pass in silence). */}
      <output className="sr-only">{isNavigating ? COMMON_TEXT.pageLoading : ''}</output>
      <SiteHeader />
      <main id="continut" tabIndex={-1} aria-busy={isNavigating} className="outline-none">
        <Outlet />
      </main>
      <SiteFooter />
    </>
  )
}
