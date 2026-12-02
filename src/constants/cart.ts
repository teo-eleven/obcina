import type { Cart } from '../types'

// Sanity cap per line, so a stored or typed value can never grow without bound. Stock limits come
// on top of it (step 3.4).
export const MAX_LINE_QUANTITY = 99

export const EMPTY_CART: Cart = Object.freeze([])

// A saved cart is untrusted input: past this many distinct products, the rest is dropped. The
// catalogue has about 20 products, so a real cart never gets near it.
export const MAX_CART_LINES = 50

// parseCart looks at no more entries than this, so a huge saved array can't stall the page.
export const MAX_SCANNED_CART_ENTRIES = MAX_CART_LINES * 10

// A full 50-line cart is about 3 KB of JSON; anything longer is not ours and is not parsed at all.
export const MAX_SAVED_CART_CHARS = 8192

// Versioned, so a future change of shape can ignore (or migrate) carts saved by an older version.
export const CART_STORAGE_KEY = 'obcina.cart.v1'

/** The account's cart: `users/{uid}/cart/current` (5.4). The rules allow only this one id. */
export const ACCOUNT_CART_COLLECTION = 'cart'
export const ACCOUNT_CART_DOC = 'current'
/** Which account the cart on this device mirrors; absent for an anonymous cart. */
export const CART_OWNER_STORAGE_KEY = 'obcina.cart.owner.v1'
/** Set while this device holds cart changes the account hasn't saved yet (a save failed). */
export const CART_UNSAVED_STORAGE_KEY = 'obcina.cart.unsaved.v1'
/** A change is saved to the account this long after the last one, so a burst of taps is one write. */
export const ACCOUNT_CART_SAVE_DELAY_MS = 800
/** Web Locks name: two tabs signing in at once merge one after the other, never twice. */
export const CART_SYNC_LOCK = 'obcina-cart-sync'
