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

/** Where a product list keeps its filters and order in the URL, so a copied link reopens them. */
export const LIST_PARAMS = {
  text: 'text',
  category: 'categorie',
  price: 'pret',
  inStock: 'stoc',
  sort: 'ordine',
} as const

/** The value of `stoc` when only what is in stock is shown. */
export const IN_STOCK_VALUE = 'da'

/** How long typing in a list's text filter pauses before the text is written to the URL. */
export const TEXT_SAVE_DELAY_MS = 300
