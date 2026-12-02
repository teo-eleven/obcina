import { ACCOUNT_CART_SAVE_DELAY_MS, CART_OWNER_STORAGE_KEY, CART_SYNC_LOCK } from '../constants'
import type { Cart, Product } from '../types'
import { maskSecrets, mergeCarts, reconcileCart } from '../utils'
import { accountStore, type AccountStore } from './accountStore'
import { cartStore, type CartStore } from './cartStore'

// Keeps the cart on this device and the cart saved with the account in step (PLAN 5.4). No React.
//
// On sign-in, what the device holds decides what happens:
// - an anonymous cart (no owner noted): it is merged into the account's cart, quantities added;
// - this account's own copy (the session came back after a reload): the account's cart wins, so
//   nothing is ever added twice;
// - another account's copy: it is dropped for the signed-in account's cart.
// The result is capped by stock (reconcileCart) and goes in with one `replace`. While signed in,
// every change is saved to the account. On sign-out the device cart is emptied (Teodor's choice:
// a shared computer must not show the previous shopper's cart).

/** The part of services/ this uses; tests pass a fake. */
export interface CartSyncService {
  currentAccountId(): string | null
  fetchAccountCart(): Promise<Cart | null>
  saveAccountCart(cart: Cart): Promise<void>
  fetchProductsBySlugs(slugs: readonly string[]): Promise<Product[]>
}

type OwnerStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
type RunLocked = (work: () => Promise<void>) => Promise<void>

interface CartSyncOptions {
  readonly account: AccountStore
  readonly cart: CartStore
  readonly load: () => Promise<CartSyncService>
  readonly storage: OwnerStorage | undefined
  readonly runLocked: RunLocked
}

export interface CartSync {
  /** Starts following the account. Safe to call again. */
  start(): void
  /** Finishes a running sync and saves a change still waiting; called before signing out. Never throws. */
  flush(): Promise<void>
}

export function createCartSync({ account, cart, load, storage, runLocked }: CartSyncOptions) {
  let isStarted = false
  let syncedFor: string | null = null
  let stopSaving: (() => void) | null = null
  let flushPending: (() => Promise<void>) | null = null
  // Sign-ins and sign-outs are handled one after the other, in the order they happened.
  let queue: Promise<void> = Promise.resolve()

  function readOwner(): string | null {
    try {
      return storage?.getItem(CART_OWNER_STORAGE_KEY) ?? null
    } catch {
      return null
    }
  }

  function writeOwner(uid: string | null): void {
    try {
      if (uid) storage?.setItem(CART_OWNER_STORAGE_KEY, uid)
      else storage?.removeItem(CART_OWNER_STORAGE_KEY)
    } catch {
      // Storage refused: the cart lives in memory and so does its owner.
    }
  }

  /** What the device should hold once `uid` is signed in, given what it holds now. */
  function startingCart(uid: string, saved: Cart | null): Cart {
    const owner = readOwner()
    if (owner === null) return mergeCarts(saved ?? [], cart.getSnapshot())
    if (owner === uid) return saved ?? cart.getSnapshot()
    return saved ?? []
  }

  /** Caps the cart by stock; if the catalogue can't be read, the cart page corrects it later. */
  async function withinStock(service: CartSyncService, next: Cart): Promise<Cart> {
    if (next.length === 0) return next
    try {
      const products = await service.fetchProductsBySlugs(next.map((line) => line.productId))
      return reconcileCart(next, products).cart
    } catch (error) {
      console.warn('Could not check the merged cart against the stock:', maskSecrets(error))
      return next
    }
  }

  function saveWhileSignedIn(service: CartSyncService): void {
    let timer: ReturnType<typeof setTimeout> | undefined
    const save = () =>
      service.saveAccountCart(cart.getSnapshot()).catch((error: unknown) => {
        // Kept on the device; the next change tries again.
        console.warn('Could not save the cart to the account:', maskSecrets(error))
      })
    const unsubscribe = cart.subscribe(() => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        timer = undefined
        void save()
      }, ACCOUNT_CART_SAVE_DELAY_MS)
    })
    flushPending = async () => {
      if (timer === undefined) return
      clearTimeout(timer)
      timer = undefined
      await save()
    }
    stopSaving = () => {
      clearTimeout(timer)
      unsubscribe()
      flushPending = null
    }
  }

  async function signedIn(): Promise<void> {
    const service = await load()
    const uid = service.currentAccountId()
    if (!uid || uid === syncedFor) return
    stopSaving?.()
    stopSaving = null
    await runLocked(async () => {
      const saved = await service.fetchAccountCart()
      const next = await withinStock(service, startingCart(uid, saved))
      cart.replace(next)
      writeOwner(uid)
      await service.saveAccountCart(cart.getSnapshot())
    })
    syncedFor = uid
    saveWhileSignedIn(service)
  }

  function signedOut(): void {
    // Saving stops first: the emptied cart must never be written to the account.
    stopSaving?.()
    stopSaving = null
    syncedFor = null
    if (readOwner() === null) return
    writeOwner(null)
    cart.clear()
  }

  function enqueue(work: () => Promise<void> | void): void {
    queue = queue.then(work).catch((error: unknown) => {
      // The device keeps its cart; the next sign-in or reload tries again.
      console.warn('Could not sync the cart with the account:', maskSecrets(error))
    })
  }

  function onAccountChange(): void {
    const { status } = account.getSnapshot()
    if (status === 'signedIn') enqueue(signedIn)
    else if (status === 'signedOut') enqueue(signedOut)
  }

  return {
    flush: async () => {
      // A sign-in sync still running goes first (it may be reading or saving the account cart),
      // then any change waiting for its delay.
      await queue
      await flushPending?.()
    },
    start() {
      if (isStarted) return
      isStarted = true
      account.subscribe(onAccountChange)
      onAccountChange()
    },
  } satisfies CartSync
}

function browserStorage(): OwnerStorage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}

/** Web Locks where the browser has them (two tabs then merge one after the other), else direct. */
const runLocked: RunLocked = (work) =>
  typeof navigator !== 'undefined' && 'locks' in navigator
    ? navigator.locks.request(CART_SYNC_LOCK, work)
    : work()

/** The app's one cart sync; services/ (Firebase) loads only once someone signs in. */
export const cartSync: CartSync = createCartSync({
  account: accountStore,
  cart: cartStore,
  load: () => import('../services'),
  storage: browserStorage(),
  runLocked,
})
