import {
  CATEGORIES,
  DEFAULT_SORT,
  IN_STOCK_VALUE,
  LIST_PARAMS,
  PRICE_BANDS,
  SEARCH_MAX_LENGTH,
  toSortId,
  type SortId,
} from '../constants'
import type { CategorySlug, PriceBand, ProductFilters } from '../types'

/** What a product list shows: its filters and its order. */
export interface ListState {
  readonly filters: ProductFilters
  readonly sortId: SortId
}

const OWN_PARAMS = Object.values(LIST_PARAMS)

// Each known slug once, in the URL's order; typed by the lookup, not by a cast.
function knownCategories(values: readonly string[]): CategorySlug[] {
  return [...new Set(values)].flatMap(
    (value) => CATEGORIES.find((category) => category.slug === value)?.slug ?? [],
  )
}

/** The list state a URL describes; anything the URL holds that the list does not know is dropped. */
export function readListState(params: URLSearchParams): ListState {
  const priceBandId = params.get(LIST_PARAMS.price)
  return {
    filters: {
      text: (params.get(LIST_PARAMS.text) ?? '').slice(0, SEARCH_MAX_LENGTH),
      categories: knownCategories(params.getAll(LIST_PARAMS.category)),
      priceBandId: PRICE_BANDS.find((band) => band.id === priceBandId)?.id ?? null,
      isInStockOnly: params.get(LIST_PARAMS.inStock) === IN_STOCK_VALUE,
    },
    sortId: toSortId(params.get(LIST_PARAMS.sort) ?? ''),
  }
}

/**
 * New URL parameters for `state`: the list's own ones are rewritten (left out at their default),
 * every other one (such as the search query) is kept as it was.
 */
export function writeListState(params: URLSearchParams, state: ListState): URLSearchParams {
  const { filters, sortId } = state
  const next = new URLSearchParams(
    [...params].filter(([name]) => !OWN_PARAMS.some((own) => own === name)),
  )
  if (filters.text !== '') next.set(LIST_PARAMS.text, filters.text)
  filters.categories.forEach((slug) => next.append(LIST_PARAMS.category, slug))
  if (filters.priceBandId !== null) next.set(LIST_PARAMS.price, filters.priceBandId)
  if (filters.isInStockOnly) next.set(LIST_PARAMS.inStock, IN_STOCK_VALUE)
  if (sortId !== DEFAULT_SORT) next.set(LIST_PARAMS.sort, sortId)
  return next
}

/**
 * The filters without the categories and price band the list does not offer: a shared link or an
 * old URL must not keep a filter on that no control on the page can turn off.
 */
export function keepOffered(
  filters: ProductFilters,
  offered: {
    readonly categories: readonly CategorySlug[]
    readonly priceBands: readonly PriceBand[]
  },
): ProductFilters {
  return {
    ...filters,
    categories: filters.categories.filter((slug) => offered.categories.includes(slug)),
    priceBandId: offered.priceBands.some((band) => band.id === filters.priceBandId)
      ? filters.priceBandId
      : null,
  }
}
