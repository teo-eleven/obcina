import { reloadsForAnotherPageOrRetry } from '../../utils'
import { CategoryPage } from './CategoryPage'
import { shelfLoader } from './shelfLoader'

/** The shelf route without its path: what `routes.tsx` loads lazily. */
export const categoryRoute = {
  Component: CategoryPage,
  loader: shelfLoader,
  shouldRevalidate: reloadsForAnotherPageOrRetry,
}
