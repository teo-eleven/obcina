import type { CategorySlug } from './category'

/** A price band offered as a filter: from `minBani` (inclusive) up to `maxBani` (exclusive). */
export interface PriceBand {
  readonly id: string
  readonly minBani: number
  readonly maxBani: number | null
}

/** What the visitor narrowed a product list to. Empty `categories` means every category. */
export interface ProductFilters {
  readonly text: string
  readonly categories: readonly CategorySlug[]
  readonly priceBandId: string | null
  readonly isInStockOnly: boolean
}
