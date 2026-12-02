import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore/lite'
import { ACCOUNT_CART_COLLECTION, ACCOUNT_CART_DOC, USERS_COLLECTION } from '../constants'
import type { Cart } from '../types'
import { parseCart } from '../utils'
import { currentAccountId } from './auth'
import { getDb } from './firebase'

// The cart kept with the shopper's account (5.4), `users/{uid}/cart/current`, so it follows them
// to another device. Only product ids and quantities: prices are computed on the server at checkout.

/**
 * The cart of `uid`, who must still be the signed-in shopper: a cart read or kept for one account
 * is never written to another that signed in meanwhile (the rules would allow it: it is theirs).
 */
function accountCartRef(uid: string) {
  if (currentAccountId() !== uid) throw new Error('The signed-in account changed.')
  return doc(getDb(), USERS_COLLECTION, uid, ACCOUNT_CART_COLLECTION, ACCOUNT_CART_DOC)
}

/** The account's saved cart, or null when it never saved one. Validated like a stored cart. */
export async function fetchAccountCart(uid: string): Promise<Cart | null> {
  const snapshot = await getDoc(accountCartRef(uid))
  if (!snapshot.exists()) return null
  const data: unknown = snapshot.data()
  const lines = typeof data === 'object' && data !== null && 'lines' in data ? data.lines : null
  return parseCart(lines)
}

/** Saves the cart with the account; the time is the server's (the rules require it). */
export async function saveAccountCart(uid: string, cart: Cart): Promise<void> {
  await setDoc(accountCartRef(uid), {
    lines: cart.map(({ productId, quantity }) => ({ productId, quantity })),
    updatedAt: serverTimestamp(),
  })
}
