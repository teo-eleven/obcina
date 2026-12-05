import { useState } from 'react'
import { fetchProductsBySlugs } from '../services'
import type { Cart, Product } from '../types'
import { useRemoteData, type RemoteData } from './useRemoteData'

/**
 * Like RemoteData, but a new read keeps the products already read on screen (`isRefreshing`):
 * a product added in another tab no longer turns the open cart into its loading message. While
 * refreshing, a line without its product is simply not read yet, never "missing from the catalogue".
 */
export type CartProducts =
  | Exclude<RemoteData<readonly Product[]>, { status: 'ready' }>
  | { readonly status: 'ready'; readonly data: readonly Product[]; readonly isRefreshing: boolean }

/**
 * The catalogue entries for the products in the cart. Read again only when a product appears that
 * wasn't read yet: removing a line or changing a quantity needs no new request.
 */
export function useCartProducts(cart: Cart): CartProducts {
  const slugs = cart.map((line) => line.productId)
  // Adjusted during render (no effect): a new product in the cart widens what we ask for.
  const [requested, setRequested] = useState(slugs)
  if (!slugs.every((slug) => requested.includes(slug))) setRequested(slugs)
  const state = useRemoteData(`the cart products ${requested.join(',')}`, () =>
    fetchProductsBySlugs(requested),
  )
  // The last products read, kept on screen while a wider read is on its way.
  const [shown, setShown] = useState<readonly Product[] | null>(null)
  if (state.status === 'ready' && state.data !== shown) setShown(state.data)

  if (state.status === 'ready') return { status: 'ready', data: state.data, isRefreshing: false }
  if (state.status === 'loading' && shown) {
    return { status: 'ready', data: shown, isRefreshing: true }
  }
  return state
}
