import { reloadsForAnotherPageOrRetry } from '../../utils'
import { productLoader } from './productLoader'
import { ProductPage } from './ProductPage'

/** The product route without its path: what `routes.tsx` loads lazily. */
export const productRoute = {
  Component: ProductPage,
  loader: productLoader,
  shouldRevalidate: reloadsForAnotherPageOrRetry,
}
