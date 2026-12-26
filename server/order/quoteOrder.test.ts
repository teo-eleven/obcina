// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { FREE_SHIPPING_THRESHOLD_BANI, SHIPPING_COST_BANI } from '../../src/constants'
import type { GiftBasket, Product, SingleProduct } from '../../src/types'
import { quoteOrder } from './quoteOrder'

const jar = (slug: string, priceBani: number, stock: number): SingleProduct => ({
  slug,
  name: `Borcan ${slug}`,
  description: 'Un borcan de test, destul de lung.',
  priceBani,
  createdAt: '2026-11-01',
  image: { src: `/images/products/${slug}.webp`, alt: 'Un borcan' },
  kind: 'product',
  category: 'miere',
  weightGrams: 500,
  ingredients: ['miere'],
  stock,
})
const honey = jar('miere', 4200, 5)
const jam = jar('gem', 2900, 3)
const basket: GiftBasket = {
  slug: 'cos',
  name: 'Coș cadou',
  description: 'Un coș de test, destul de lung.',
  // Its own price, not the sum of its jars (which would be 11300).
  priceBani: 9900,
  createdAt: '2026-11-01',
  image: { src: '/images/products/cos.webp', alt: 'Un coș' },
  kind: 'gift-basket',
  category: 'cosuri-cadou',
  components: [
    { slug: 'miere', quantity: 2 },
    { slug: 'gem', quantity: 1 },
  ],
}
const catalogue = (...products: Product[]) => new Map(products.map((p) => [p.slug, p]))
const all = catalogue(honey, jam, basket)

describe('quoteOrder', () => {
  it('prices every line from the catalogue and adds delivery', () => {
    const quote = quoteOrder(
      [
        { productId: 'miere', quantity: 2 },
        { productId: 'gem', quantity: 1 },
      ],
      all,
    )

    expect(quote.lines).toEqual([
      { productId: 'miere', name: 'Borcan miere', priceBani: 4200, quantity: 2 },
      { productId: 'gem', name: 'Borcan gem', priceBani: 2900, quantity: 1 },
    ])
    expect(quote.subtotalBani).toBe(11300)
    expect(quote.shippingBani).toBe(SHIPPING_COST_BANI)
    expect(quote.totalBani).toBe(11300 + SHIPPING_COST_BANI)
  })

  it('delivers free from the threshold, not one ban below it', () => {
    const at = quoteOrder(
      [{ productId: 'x', quantity: 1 }],
      catalogue(jar('x', FREE_SHIPPING_THRESHOLD_BANI, 1)),
    )
    const below = quoteOrder(
      [{ productId: 'x', quantity: 1 }],
      catalogue(jar('x', FREE_SHIPPING_THRESHOLD_BANI - 1, 1)),
    )

    expect(at.shippingBani).toBe(0)
    expect(below.shippingBani).toBe(SHIPPING_COST_BANI)
  })

  it('charges a gift basket its own price and takes its jars from stock', () => {
    const quote = quoteOrder([{ productId: 'cos', quantity: 2 }], all)

    expect(quote.subtotalBani).toBe(19800)
    expect(quote.stockNeeded).toEqual([
      { productId: 'miere', quantity: 4 },
      { productId: 'gem', quantity: 2 },
    ])
  })

  it('refuses a jar and a basket that fit alone but not together', () => {
    // 5 in stock: 4 for the two baskets leaves 1, and 2 are asked for on their own.
    const lines = [
      { productId: 'miere', quantity: 2 },
      { productId: 'cos', quantity: 2 },
    ]

    expect(() => quoteOrder(lines, all)).toThrow(
      expect.objectContaining({
        code: 'insufficient-stock',
        status: 409,
        productIds: ['miere', 'cos'],
      }),
    )
  })

  it.each([
    ['sold out', [{ productId: 'gem', quantity: 1 }], catalogue({ ...jam, stock: 0 })],
    ['more than the stock', [{ productId: 'gem', quantity: 4 }], all],
  ])('refuses a product that is %s', (_label, lines, products) => {
    expect(() => quoteOrder(lines, products)).toThrow(
      expect.objectContaining({ code: 'insufficient-stock', productIds: ['gem'] }),
    )
  })

  it('keeps the ids out of the message, which may be logged', () => {
    const lines = [{ productId: 'strada-secreta-12', quantity: 1 }]

    expect(() => quoteOrder(lines, all)).toThrow(/^Order refused: unknown-product$/)
  })

  it('names every product that is not in the catalogue', () => {
    const lines = [
      { productId: 'miere', quantity: 1 },
      { productId: 'disparut', quantity: 1 },
      { productId: 'altul', quantity: 1 },
    ]

    expect(() => quoteOrder(lines, all)).toThrow(
      expect.objectContaining({
        code: 'unknown-product',
        status: 409,
        productIds: ['disparut', 'altul'],
      }),
    )
  })

  it.each([
    ['is gone', catalogue(basket, honey)],
    ['is itself a basket', catalogue(basket, honey, { ...basket, slug: 'gem' })],
  ])('refuses a basket when one of its jars %s', (_label, products) => {
    expect(() => quoteOrder([{ productId: 'cos', quantity: 1 }], products)).toThrow(
      expect.objectContaining({ code: 'unknown-product', productIds: ['cos'] }),
    )
  })
})
