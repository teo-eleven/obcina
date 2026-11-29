import { PRICE_BANDS } from '../constants'
import type { PriceBand, Product, ProductFilters } from '../types'
import { nameHoldsEveryWord, normalizeForSearch } from './search'

/**
 * Whether a product can be bought now. A gift basket has no stock of its own yet (it becomes the
 * lowest of its components' in PLAN 8.1), so it counts as in stock until then.
 */
export function isInStock(product: Product): boolean {
  return product.kind === 'gift-basket' || product.stock > 0
}

function isInBand(product: Product, band: PriceBand): boolean {
  return (
    product.priceBani >= band.minBani && (band.maxBani === null || product.priceBani < band.maxBani)
  )
}

/** The products that pass every chosen filter, in their original order. */
export function applyFilters(products: readonly Product[], filters: ProductFilters): Product[] {
  const text = normalizeForSearch(filters.text)
  // An id that matches no band (an edited link) filters nothing rather than everything.
  const band = PRICE_BANDS.find((candidate) => candidate.id === filters.priceBandId)
  return products.filter(
    (product) =>
      (text === '' || nameHoldsEveryWord(normalizeForSearch(product.name), text)) &&
      (filters.categories.length === 0 || filters.categories.includes(product.category)) &&
      (!band || isInBand(product, band)) &&
      (!filters.isInStockOnly || isInStock(product)),
  )
}

/** The price bands worth offering for a list: those that hold at least one of its products. */
export function availablePriceBands(products: readonly Product[]): PriceBand[] {
  return PRICE_BANDS.filter((band) => products.some((product) => isInBand(product, band)))
}

/** How many filters are on, for the "Filtre (n)" button: each kind counts once. */
export function activeFilterCount(filters: ProductFilters): number {
  return [
    normalizeForSearch(filters.text) !== '',
    filters.categories.length > 0,
    filters.priceBandId !== null,
    filters.isInStockOnly,
  ].filter(Boolean).length
}
