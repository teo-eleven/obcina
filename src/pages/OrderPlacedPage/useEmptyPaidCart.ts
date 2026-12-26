import { useEffect } from 'react'
import { EMPTY_CART_WITHIN_MS } from '../../constants'
import { cartStore, cartSync } from '../../stores'
import type { Cart, OrderDetails } from '../../types'
import { hasEmptiedCart, noteEmptiedCart } from './emptiedOrders'

/**
 * Whether everything in the cart was bought with this order. The cart may hold less than the order:
 * paying lowers the stock, and the sync then lowers the cart to it.
 */
function isAllBought(cart: Cart, { lines }: OrderDetails): boolean {
  const bought = new Map(lines.map((line) => [line.productId, line.quantity]))
  return cart.every((line) => line.quantity <= (bought.get(line.productId) ?? 0))
}

async function emptyCart(order: OrderDetails): Promise<void> {
  // The account's cart arrives first, or it would bring everything back. If it couldn't be read, the
  // cart stays: the next visit to this page tries again.
  await cartSync.flush()
  if (!cartSync.isSyncedFor(order.uid) || hasEmptiedCart(order.id)) return
  if (!isAllBought(cartStore.getSnapshot(), order)) return
  noteEmptiedCart(order.id)
  cartStore.clear()
  // Saved to the account now, not after the usual delay: the buyer may close the page.
  await cartSync.flush()
}

/** Empties the cart once its order is paid, one time, and only if nothing new is in it. */
export function useEmptyPaidCart(order: OrderDetails | null): void {
  const paid = order?.status === 'paid' ? order : null
  useEffect(() => {
    if (!paid || Date.now() - Date.parse(paid.createdAt) > EMPTY_CART_WITHIN_MS) return
    void emptyCart(paid)
  }, [paid])
}
