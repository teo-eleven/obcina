import { describe, expect, it } from 'vitest'
import { SEED_PRODUCTS } from '../constants/seedProducts'
import type { Product } from '../types'
import { sortProducts } from './sort'

const [base] = SEED_PRODUCTS
if (!base) throw new Error('Empty seed')
const make = (slug: string, name: string, priceBani: number, createdAt: string): Product => ({
  ...base,
  slug,
  name,
  priceBani,
  createdAt,
})
const products = [
  make('b', 'Ceai de mentă', 2200, '2026-09-10'),
  make('a', 'Afine', 3200, '2026-10-01'),
  make('c', 'Brânză', 2200, '2026-08-20'),
  make('d', 'Șuncă', 4000, '2026-10-01'),
]
const order = (sortId: string) => sortProducts(products, sortId).map((p) => p.slug)

describe('sortProducts', () => {
  it('keeps the given order for "recommended" and for an unknown sort', () => {
    expect(order('recomandat')).toEqual(['b', 'a', 'c', 'd'])
    expect(order('dupa-culoare')).toEqual(['b', 'a', 'c', 'd'])
  })

  it('sorts by price both ways, equal prices by name', () => {
    expect(order('pret-crescator')).toEqual(['c', 'b', 'a', 'd'])
    expect(order('pret-descrescator')).toEqual(['d', 'a', 'c', 'b'])
  })

  it('sorts by name the Romanian way (Ș after S, not at the end)', () => {
    expect(order('nume')).toEqual(['a', 'c', 'b', 'd'])
  })

  it('puts the newest first, same day by name', () => {
    expect(order('noi')).toEqual(['a', 'd', 'b', 'c'])
  })

  it('returns a new array and leaves the input untouched', () => {
    const before = products.map((p) => p.slug)
    const sorted = sortProducts(products, 'nume')
    expect(sorted).not.toBe(products)
    expect(products.map((p) => p.slug)).toEqual(before)
  })

  it('orders the seed catalogue newest first with a fixed date on every product', () => {
    const dates = sortProducts(SEED_PRODUCTS, 'noi').map((p) => p.createdAt)
    expect(dates).toEqual(dates.toSorted().toReversed())
  })

  it('breaks a tie on the same name by slug, so the order never depends on the input', () => {
    const twins = [make('z', 'Afine', 3200, '2026-10-01'), make('y', 'Afine', 3200, '2026-10-01')]
    expect(sortProducts(twins, 'nume').map((p) => p.slug)).toEqual(['y', 'z'])
    expect(sortProducts(twins.toReversed(), 'noi').map((p) => p.slug)).toEqual(['y', 'z'])
  })
})
