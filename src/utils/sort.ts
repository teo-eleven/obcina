import type { Product } from '../types'

// Same name (unlikely, but allowed): the slug, which is unique, keeps the order fixed.
const byName = (a: Product, b: Product) =>
  a.name.localeCompare(b.name, 'ro') || a.slug.localeCompare(b.slug)

// ISO days (YYYY-MM-DD) order correctly as plain text, whatever the locale.
const newestFirst = (a: Product, b: Product) =>
  a.createdAt === b.createdAt ? 0 : a.createdAt < b.createdAt ? 1 : -1

const COMPARATORS: Readonly<Record<string, (a: Product, b: Product) => number>> = {
  'pret-crescator': (a, b) => a.priceBani - b.priceBani || byName(a, b),
  'pret-descrescator': (a, b) => b.priceBani - a.priceBani || byName(a, b),
  nume: byName,
  noi: (a, b) => newestFirst(a, b) || byName(a, b),
}

/**
 * The products in the chosen order, as a new array. "recomandat" (and an unknown id, as from an
 * edited link) keeps the order they came in: by name on a shelf, by relevance in search results.
 */
export function sortProducts(products: readonly Product[], sortId: string): Product[] {
  const compare = COMPARATORS[sortId]
  return compare ? products.toSorted(compare) : [...products]
}
