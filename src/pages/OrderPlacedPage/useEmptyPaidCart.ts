import { useEffect } from 'react'
import { EMPTY_CART_WITHIN_MS } from '../../constants'
import { cartStore, cartSync } from '../../stores'
import type { Cart, OrderDetails } from '../../types'

const contents = (lines: Cart) =>
  lines
    .map(({ productId, quantity }) => `${productId}:${quantity}`)
    .toSorted()
    .join()

/**
 * Empties the cart once its order is paid, and only if it still holds exactly that order: a cart
 * filled since then is a new one. The account's cart arrives first, or it would bring it all back.
 */
export function useEmptyPaidCart(order: OrderDetails | null): void {
  const paid = order?.status === 'paid' ? order : null
  useEffect(() => {
    if (!paid || Date.now() - Date.parse(paid.createdAt) > EMPTY_CART_WITHIN_MS) return
    void cartSync.flush().then(() => {
      if (contents(cartStore.getSnapshot()) === contents(paid.lines)) cartStore.clear()
    })
  }, [paid])
}
