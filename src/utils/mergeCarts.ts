import { MAX_LINE_QUANTITY } from '../constants'
import type { Cart, CartLine } from '../types'

/**
 * The account's cart with the anonymous one added in, for the moment a shopper signs in: the same
 * product's quantities are summed (capped at MAX_LINE_QUANTITY), the account's lines keep their
 * order and new products follow. Stock is applied afterwards (reconcileCart), like anywhere else.
 */
export function mergeCarts(account: Cart, anonymous: Cart): Cart {
  const totals = new Map<string, number>()
  for (const line of [...account, ...anonymous]) {
    totals.set(line.productId, (totals.get(line.productId) ?? 0) + line.quantity)
  }
  return [...totals].map(([productId, quantity]): CartLine => ({
    productId,
    quantity: Math.min(quantity, MAX_LINE_QUANTITY),
  }))
}
