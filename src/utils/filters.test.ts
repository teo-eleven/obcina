import { describe, expect, it } from 'vitest'
import { NO_FILTERS, PRICE_BANDS } from '../constants'
import { SEED_PRODUCTS } from '../constants/seedProducts'
import type { Product, ProductFilters } from '../types'
import { activeFilterCount, applyFilters, availablePriceBands, isInStock } from './filters'

const filter = (changes: Partial<ProductFilters>) =>
  applyFilters(SEED_PRODUCTS, { ...NO_FILTERS, ...changes })
const slugs = (products: readonly Product[]) => products.map((p) => p.slug)
const band = (id: string) => {
  const found = PRICE_BANDS.find((candidate) => candidate.id === id)
  if (!found) throw new Error(`No price band ${id}`)
  return found
}

describe('applyFilters', () => {
  it('keeps every product, in order, when nothing is chosen', () => {
    expect(slugs(filter({}))).toEqual(slugs(SEED_PRODUCTS))
  })

  it('keeps the chosen categories only', () => {
    const found = filter({ categories: ['miere', 'dulceturi'] })
    expect(found.length).toBeGreaterThan(0)
    expect(found.every((p) => p.category === 'miere' || p.category === 'dulceturi')).toBe(true)
  })

  it('keeps prices from the band start up to, not including, its end', () => {
    const { minBani, maxBani } = band('25-50')
    const found = filter({ priceBandId: '25-50' })
    expect(found.length).toBeGreaterThan(0)
    expect(found.every((p) => p.priceBani >= minBani && p.priceBani < (maxBani ?? Infinity))).toBe(
      true,
    )
  })

  it('drops sold-out products when only those in stock are wanted', () => {
    const soldOut = SEED_PRODUCTS.filter((p) => !isInStock(p))
    expect(soldOut.length).toBeGreaterThan(0)
    expect(slugs(filter({ isInStockOnly: true }))).not.toContain(soldOut[0]?.slug)
  })

  it('matches the text without diacritics and combines every filter', () => {
    const found = filter({ text: 'dulceata', categories: ['dulceturi'], isInStockOnly: true })
    expect(found.length).toBeGreaterThan(0)
    expect(found.every((p) => p.name.startsWith('Dulceață') && isInStock(p))).toBe(true)
    expect(filter({ text: 'dulceata', categories: ['miere'] })).toEqual([])
  })

  it('ignores an unknown price band, as from an edited link', () => {
    expect(slugs(filter({ priceBandId: 'gratis' }))).toEqual(slugs(SEED_PRODUCTS))
  })
})

describe('isInStock', () => {
  it('counts a gift basket as in stock until baskets get their own stock (PLAN 8.1)', () => {
    const basket = SEED_PRODUCTS.find((p) => p.kind === 'gift-basket')
    expect(basket && isInStock(basket)).toBe(true)
  })
})

describe('availablePriceBands', () => {
  it('offers only the bands that hold at least one of the products', () => {
    const cheap = SEED_PRODUCTS.filter((p) => p.priceBani < 2500)
    expect(availablePriceBands(cheap).map((b) => b.id)).toEqual(['pana-la-25'])
    expect(availablePriceBands(SEED_PRODUCTS).length).toBe(PRICE_BANDS.length)
  })
})

describe('activeFilterCount', () => {
  it('counts each chosen filter once, and a blank text as none', () => {
    expect(activeFilterCount(NO_FILTERS)).toBe(0)
    expect(activeFilterCount({ ...NO_FILTERS, text: '  ' })).toBe(0)
    expect(
      activeFilterCount({
        text: 'miere',
        categories: ['miere', 'dulceturi'],
        priceBandId: '25-50',
        isInStockOnly: true,
      }),
    ).toBe(4)
  })
})
