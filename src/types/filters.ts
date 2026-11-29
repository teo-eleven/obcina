import type { CategorySlug } from './category'

/** The price bands the filter offers (see PRICE_BANDS). */
export type PriceBandId = 'pana-la-25' | '25-50' | '50-100' | 'peste-100'

/** A price band offered as a filter: from `minBani` (inclusive) up to `maxBani` (exclusive). */
export interface PriceBand {
  readonly id: PriceBandId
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
