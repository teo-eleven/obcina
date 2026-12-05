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
  // The last products read, and for which products: kept on screen only while a wider read is on
  // its way.
  const requestedKey = requested.join(',')
  const [shown, setShown] = useState<{
    readonly key: string
    readonly data: readonly Product[]
  } | null>(null)
  if (state.status === 'ready' && state.data !== shown?.data) {
    setShown({ key: requestedKey, data: state.data })
  }
  // Once the read of these products has failed, a retry is not a refresh: it shows it is loading.
  const [failedKey, setFailedKey] = useState<string | null>(null)
  if (state.status === 'error' && failedKey !== requestedKey) setFailedKey(requestedKey)

  if (state.status === 'ready') return { status: 'ready', data: state.data, isRefreshing: false }
  const isWiderRead = shown !== null && shown.key !== requestedKey && failedKey !== requestedKey
  if (state.status === 'loading' && isWiderRead) {
    return { status: 'ready', data: shown.data, isRefreshing: true }
  }
  return state
}

/** Whether some line's product is still being read: totals would leave it out. */
export function hasUnreadLines(cart: Cart, products: CartProducts): boolean {
  if (products.status !== 'ready' || !products.isRefreshing) return false
  const read = new Set(products.data.map((product) => product.slug))
  return cart.some((line) => !read.has(line.productId))
}
