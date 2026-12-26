import type { Cart, CartLine, Product } from '../../src/types'
import { cartSubtotal } from '../../src/utils/cart'
import { orderTotal, shippingCost } from '../../src/utils/shipping'
import { OrderError } from './OrderError'

export interface QuotedLine extends CartLine {
  readonly name: string
  readonly priceBani: number
}

/** An order as the server charges it: names and prices as they are in the catalogue right now. */
export interface OrderQuote {
  readonly lines: readonly QuotedLine[]
  readonly subtotalBani: number
  readonly shippingBani: number
  readonly totalBani: number
  /** What leaves the shelves: single products only, a gift basket counted as its jars. */
  readonly stockNeeded: Cart
}

type Catalogue = ReadonlyMap<string, Product>

/** What one line takes from stock, or null when its product (or a jar in its basket) is gone. */
function jarsOf({ productId, quantity }: CartLine, products: Catalogue): Cart | null {
  const product = products.get(productId)
  if (!product) return null
  if (product.kind === 'product') return [{ productId, quantity }]
  const isComplete = product.components.every((c) => products.get(c.slug)?.kind === 'product')
  if (!isComplete) return null
  return product.components.map((c) => ({ productId: c.slug, quantity: c.quantity * quantity }))
}

function addUp(jars: Cart): Cart {
  const needed = new Map<string, number>()
  for (const { productId, quantity } of jars) {
    needed.set(productId, (needed.get(productId) ?? 0) + quantity)
  }
  return [...needed].map(([productId, quantity]) => ({ productId, quantity }))
}

function isShort({ productId, quantity }: CartLine, products: Catalogue): boolean {
  const product = products.get(productId)
  return product?.kind !== 'product' || product.stock < quantity
}

/**
 * Prices an order from the catalogue and checks its stock, throwing an OrderError when it can't be
 * filled. Stock is added up over the whole order, so a jar bought on its own and inside a gift
 * basket counts twice. The error names the lines to change, as the buyer sees them.
 */
export function quoteOrder(order: Cart, products: Catalogue): OrderQuote {
  const lines = order.map((line) => ({ line, jars: jarsOf(line, products) }))
  const unknown = lines.filter(({ jars }) => !jars).map(({ line }) => line.productId)
  if (unknown.length > 0) throw new OrderError('unknown-product', unknown)

  const stockNeeded = addUp(lines.flatMap(({ jars }) => jars ?? []))
  const short = new Set(
    stockNeeded.filter((jar) => isShort(jar, products)).map((jar) => jar.productId),
  )
  if (short.size > 0) {
    const affected = lines.filter(({ jars }) => jars?.some((jar) => short.has(jar.productId)))
    throw new OrderError(
      'insufficient-stock',
      affected.map(({ line }) => line.productId),
    )
  }

  const subtotalBani = cartSubtotal(order, (productId) => products.get(productId)?.priceBani)
  return {
    lines: order.flatMap((line) => {
      const product = products.get(line.productId)
      return product ? [{ ...line, name: product.name, priceBani: product.priceBani }] : []
    }),
    subtotalBani,
    shippingBani: shippingCost(subtotalBani),
    totalBani: orderTotal(subtotalBani),
    stockNeeded,
  }
}
