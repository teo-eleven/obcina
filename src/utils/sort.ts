import type { Product } from '../types'

const byName = (a: Product, b: Product) => a.name.localeCompare(b.name, 'ro')

const COMPARATORS: Readonly<Record<string, (a: Product, b: Product) => number>> = {
  'pret-crescator': (a, b) => a.priceBani - b.priceBani || byName(a, b),
  'pret-descrescator': (a, b) => b.priceBani - a.priceBani || byName(a, b),
  nume: byName,
  // ISO days compare correctly as text.
  noi: (a, b) => b.createdAt.localeCompare(a.createdAt) || byName(a, b),
}

/**
 * The products in the chosen order, as a new array. "recomandat" (and an unknown id, as from an
 * edited link) keeps the order they came in: by name on a shelf, by relevance in search results.
 */
export function sortProducts(products: readonly Product[], sortId: string): Product[] {
  const compare = COMPARATORS[sortId]
  return compare ? products.toSorted(compare) : [...products]
}
