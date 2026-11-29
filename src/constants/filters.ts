import type { PriceBand, ProductFilters } from '../types'

/** The price filter's steps, in bani; each runs from its start up to (not including) its end. */
export const PRICE_BANDS: readonly PriceBand[] = [
  { id: 'pana-la-25', minBani: 0, maxBani: 2500 },
  { id: '25-50', minBani: 2500, maxBani: 5000 },
  { id: '50-100', minBani: 5000, maxBani: 10_000 },
  { id: 'peste-100', minBani: 10_000, maxBani: null },
]

/** A list with nothing narrowed down. */
export const NO_FILTERS: ProductFilters = {
  text: '',
  categories: [],
  priceBandId: null,
  isInStockOnly: false,
}
