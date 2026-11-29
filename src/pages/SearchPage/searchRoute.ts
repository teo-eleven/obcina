import { reloadsForAnotherPageOrRetry } from '../../utils'
import { catalogueLoader } from './catalogueLoader'
import { SearchPage } from './SearchPage'

/** The search route without its path: what `routes.tsx` loads lazily. */
export const searchRoute = {
  Component: SearchPage,
  loader: catalogueLoader,
  // A new query matches the catalogue already read; only a retry reads it again.
  shouldRevalidate: reloadsForAnotherPageOrRetry,
}
