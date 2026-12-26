import {
  ACCOUNT_CART_SAVE_DELAY_MS,
  CART_OWNER_STORAGE_KEY,
  CART_SYNC_LOCK,
  CART_UNSAVED_STORAGE_KEY,
} from '../constants'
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

/** The part of services/ this uses; tests pass a fake. Account calls name the account they mean. */
export interface CartSyncService {
  currentAccountId(): string | null
  fetchAccountCart(uid: string): Promise<Cart | null>
  saveAccountCart(uid: string, cart: Cart): Promise<void>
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
  /** Finishes a running sync and any save waiting or on its way; called before signing out. */
  flush(): Promise<void>
  /** The cart here and the one in the account `uid` are the same cart: a change here is saved there. */
  isSyncedFor(uid: string): boolean
}

const ids = (cart: Cart) => cart.map((line) => line.productId)

/**
 * Caps each line by its product's stock. A line whose product wasn't read (added while the stock
 * was being read) stays as it is: the cart page checks it like any other.
 */
function capToStock(next: Cart, products: readonly Product[] | null): Cart {
  if (!products) return next
  const bySlug = new Map(products.map((product) => [product.slug, product]))
  return next.flatMap((line) => {
    const product = bySlug.get(line.productId)
    return product ? reconcileCart([line], [product]).cart : [line]
  })
}

export function createCartSync({ account, cart, load, storage, runLocked }: CartSyncOptions) {
  let isStarted = false
  let syncedFor: string | null = null
  let stopSaving: (() => void) | null = null
  let flushPending: (() => Promise<void>) | null = null
  let stopRetry: (() => void) | null = null
  // Sign-ins and sign-outs are handled one after the other, in the order they happened.
  let queue: Promise<void> = Promise.resolve()

  function read(key: string): string | null {
    try {
      return storage?.getItem(key) ?? null
    } catch {
      return null
    }
  }

  function write(key: string, value: string | null): void {
    try {
      if (value === null) storage?.removeItem(key)
      else storage?.setItem(key, value)
    } catch {
      // Storage refused: the cart lives in memory, and so does the sync state.
    }
  }

  /**
   * What the device should hold once `uid` is signed in. Read only after the account cart has
   * arrived, so a change made meanwhile is kept.
   */
  function startingCart(uid: string, saved: Cart | null): Cart {
    const owner = read(CART_OWNER_STORAGE_KEY)
    const device = cart.getSnapshot()
    if (owner === null) return mergeCarts(saved ?? [], device)
    if (owner !== uid) return saved ?? []
    // This account's own copy. One not yet saved (a save failed) is newer than the account's.
    if (read(CART_UNSAVED_STORAGE_KEY) !== null) return device
    return saved ?? device
  }

  async function readStock(service: CartSyncService, slugs: readonly string[]) {
    if (slugs.length === 0) return []
    try {
      return await service.fetchProductsBySlugs(slugs)
    } catch (error) {
      // Not capped now; the cart page checks the stock again.
      console.warn('Could not check the merged cart against the stock:', maskSecrets(error))
      return null
    }
  }

  /** Saves this device's cart to `uid`; marked unsaved until the account has it. */
  async function save(service: CartSyncService, uid: string): Promise<void> {
    write(CART_UNSAVED_STORAGE_KEY, '1')
    await service.saveAccountCart(uid, cart.getSnapshot())
    write(CART_UNSAVED_STORAGE_KEY, null)
  }

  function saveWhileSignedIn(service: CartSyncService, uid: string): void {
    let timer: ReturnType<typeof setTimeout> | undefined
    let inFlight: Promise<void> = Promise.resolve()
    const saveNow = () => {
      inFlight = save(service, uid).catch((error: unknown) => {
        // Kept on the device, marked unsaved; the next change tries again.
        console.warn('Could not save the cart to the account:', maskSecrets(error))
      })
      return inFlight
    }
    const unsubscribe = cart.subscribe(() => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        timer = undefined
        void saveNow()
      }, ACCOUNT_CART_SAVE_DELAY_MS)
    })
    flushPending = async () => {
      if (timer !== undefined) {
        clearTimeout(timer)
        timer = undefined
        await saveNow()
      }
      await inFlight
    }
    stopSaving = () => {
      clearTimeout(timer)
      unsubscribe()
      flushPending = null
    }
  }

  /** After a failed sign-in sync, the next change to the cart tries it again. */
  function retryOnNextChange(): void {
    stopRetry?.()
    const unsubscribe = cart.subscribe(() => {
      stopRetry?.()
      enqueue(signedIn)
    })
    stopRetry = () => {
      unsubscribe()
      stopRetry = null
    }
  }

  async function signedIn(): Promise<void> {
    const service = await load()
    const uid = service.currentAccountId()
    if (!uid || uid === syncedFor) return
    // Another account was synced in this tab: its waiting changes can't be saved under this one.
    stopSaving?.()
    stopSaving = null
    stopRetry?.()
    let hasReplaced = false
    try {
      await runLocked(async () => {
        const saved = await service.fetchAccountCart(uid)
        const products = await readStock(service, ids([...(saved ?? []), ...cart.getSnapshot()]))
        cart.replace(capToStock(startingCart(uid, saved), products))
        write(CART_OWNER_STORAGE_KEY, uid)
        hasReplaced = true
        await save(service, uid)
      })
    } catch (error) {
      // Not read: nothing changed here, so the next cart change tries again. Read but not saved:
      // the device holds the result, marked unsaved, and saving goes on from here.
      if (!hasReplaced) {
        retryOnNextChange()
        throw error
      }
      console.warn('Could not save the merged cart to the account:', maskSecrets(error))
    }
    syncedFor = uid
    saveWhileSignedIn(service, uid)
  }

  function signedOut(): void {
    // Saving stops first: the emptied cart must never be written to the account.
    stopSaving?.()
    stopSaving = null
    stopRetry?.()
    // Without storage the owner can't be noted, so a cart synced in this tab counts as owned too.
    const isOwned = read(CART_OWNER_STORAGE_KEY) !== null || syncedFor !== null
    syncedFor = null
    if (!isOwned) return
    write(CART_OWNER_STORAGE_KEY, null)
    write(CART_UNSAVED_STORAGE_KEY, null)
    cart.clear()
  }

  function enqueue(work: () => Promise<void> | void): void {
    queue = queue.then(work).catch((error: unknown) => {
      // The device keeps its cart; a later change, sign-in or reload tries again.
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
      // A sign-in sync still running goes first, then any save waiting or on its way.
      await queue
      await flushPending?.()
    },
    isSyncedFor: (uid) => syncedFor === uid,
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
