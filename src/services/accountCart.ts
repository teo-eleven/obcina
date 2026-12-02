import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore/lite'
import { ACCOUNT_CART_COLLECTION, ACCOUNT_CART_DOC, USERS_COLLECTION } from '../constants'
import type { Cart } from '../types'
import { parseCart } from '../utils'
import { currentAccountId } from './auth'
import { getDb } from './firebase'

// The cart kept with the shopper's account (5.4), `users/{uid}/cart/current`, so it follows them
// to another device. Only product ids and quantities: prices are computed on the server at checkout.

function accountCartRef() {
  const uid = currentAccountId()
  if (!uid) throw new Error('The account cart needs a signed-in shopper.')
  return doc(getDb(), USERS_COLLECTION, uid, ACCOUNT_CART_COLLECTION, ACCOUNT_CART_DOC)
}

/** The account's saved cart, or null when it never saved one. Validated like a stored cart. */
export async function fetchAccountCart(): Promise<Cart | null> {
  const snapshot = await getDoc(accountCartRef())
  if (!snapshot.exists()) return null
  const data: unknown = snapshot.data()
  const lines = typeof data === 'object' && data !== null && 'lines' in data ? data.lines : null
  return parseCart(lines)
}

/** Saves the cart with the account; the time is the server's (the rules require it). */
export async function saveAccountCart(cart: Cart): Promise<void> {
  await setDoc(accountCartRef(), {
    lines: cart.map(({ productId, quantity }) => ({ productId, quantity })),
    updatedAt: serverTimestamp(),
  })
}
