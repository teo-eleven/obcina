import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ACCOUNT_CART_SAVE_DELAY_MS, CART_OWNER_STORAGE_KEY } from '../constants'
import { SEED_PRODUCTS } from '../constants/seedProducts'
import type { AccountState, Cart } from '../types'
import type { AccountStore } from './accountStore'
import { createCartStore } from './cartStore'
import { createCartSync, type CartSyncService } from './cartSync'

const CATINA = 'dulceata-de-catina' // stock 3
const AFINE = 'dulceata-de-afine' // stock 14
const TEI = 'miere-de-tei'

/** An account store that only reports a state; the sync never calls its actions. */
function fakeAccount() {
  let state: AccountState = { status: 'loading' }
  const listeners = new Set<() => void>()
  const store = {
    getSnapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  } as unknown as AccountStore
  const report = (next: AccountState) => {
    state = next
    for (const listener of listeners) listener()
  }
  return { store, report }
}

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

const signedIn = (name = 'Ana'): AccountState => ({
  status: 'signedIn',
  user: { name, email: `${name.toLowerCase()}@exemplu.ro` },
})

function setup({ saved = null as Cart | null, owner = null as string | null } = {}) {
  const account = fakeAccount()
  const storage = memoryStorage()
  if (owner) storage.setItem(CART_OWNER_STORAGE_KEY, owner)
  const cart = createCartStore(storage)
  const service = {
    uid: 'ana' as string | null,
    saved,
    currentAccountId: vi.fn(() => service.uid),
    fetchAccountCart: vi.fn(async () => service.saved),
    saveAccountCart: vi.fn(async (next: Cart) => {
      service.saved = next
    }),
    fetchProductsBySlugs: vi.fn(async (slugs: readonly string[]) =>
      SEED_PRODUCTS.filter((product) => slugs.includes(product.slug)),
    ),
  }
  const sync = createCartSync({
    account: account.store,
    cart,
    load: async () => service satisfies CartSyncService,
    storage,
    runLocked: (work) => work(),
  })
  sync.start()
  return { account, storage, cart, service, sync }
}

/** Lets the queued sign-in or sign-out run to the end. */
const settle = () => vi.waitFor(() => new Promise((resolve) => setTimeout(resolve, 0)))

describe('cartSync', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  describe('signing in', () => {
    it('merges the anonymous cart into the account’s, within stock, and saves it', async () => {
      const { account, cart, storage, service } = setup({
        saved: [
          { productId: AFINE, quantity: 1 },
          { productId: CATINA, quantity: 2 },
        ],
      })
      cart.addItem(CATINA, 2)
      cart.addItem(TEI, 1)

      account.report(signedIn())
      await vi.waitFor(() => expect(service.saveAccountCart).toHaveBeenCalled())

      const expected = [
        { productId: AFINE, quantity: 1 },
        { productId: CATINA, quantity: 3 }, // 2 + 2, but only 3 in stock
        { productId: TEI, quantity: 1 },
      ]
      expect(cart.getSnapshot()).toEqual(expected)
      expect(service.saved).toEqual(expected)
      expect(storage.data.get(CART_OWNER_STORAGE_KEY)).toBe('ana')
    })

    it('never adds the same cart twice when the session comes back after a reload', async () => {
      const mine = [{ productId: AFINE, quantity: 2 }]
      const { account, cart } = setup({ saved: mine, owner: 'ana' })
      cart.replace(mine)

      account.report(signedIn())
      await settle()
      account.report(signedIn()) // the name arrives a moment later: same account
      await settle()

      expect(cart.getSnapshot()).toEqual(mine)
    })

    it('takes the account’s cart over this device’s copy (it was changed on another device)', async () => {
      const { account, cart } = setup({ saved: [{ productId: TEI, quantity: 1 }], owner: 'ana' })
      cart.replace([{ productId: AFINE, quantity: 2 }])

      account.report(signedIn())

      await vi.waitFor(() => expect(cart.getSnapshot()).toEqual([{ productId: TEI, quantity: 1 }]))
    })

    it('drops another account’s leftover cart instead of merging it', async () => {
      const { account, cart } = setup({ saved: [], owner: 'ion' })
      cart.replace([{ productId: AFINE, quantity: 2 }])

      account.report(signedIn())

      await vi.waitFor(() => expect(cart.getSnapshot()).toEqual([]))
    })

    it('keeps the device cart and tries again later when the account cart can’t be read', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { account, cart, service, storage } = setup()
      cart.addItem(AFINE, 2)
      service.fetchAccountCart.mockRejectedValueOnce(new Error('offline ana@exemplu.ro'))

      account.report(signedIn())
      await vi.waitFor(() => expect(warn).toHaveBeenCalled())
      expect(cart.getSnapshot()).toEqual([{ productId: AFINE, quantity: 2 }])
      expect(storage.data.has(CART_OWNER_STORAGE_KEY)).toBe(false)
      expect(JSON.stringify(warn.mock.calls)).not.toContain('ana@exemplu.ro')

      account.report(signedIn())
      await vi.waitFor(() => expect(storage.data.get(CART_OWNER_STORAGE_KEY)).toBe('ana'))
      expect(cart.getSnapshot()).toEqual([{ productId: AFINE, quantity: 2 }])
    })

    it('still merges when the stock can’t be checked; the cart page corrects it later', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { account, cart, service } = setup({ saved: [{ productId: CATINA, quantity: 3 }] })
      cart.addItem(CATINA, 2)
      service.fetchProductsBySlugs.mockRejectedValueOnce(new Error('offline'))

      account.report(signedIn())

      await vi.waitFor(() =>
        expect(cart.getSnapshot()).toEqual([{ productId: CATINA, quantity: 5 }]),
      )
    })
  })

  describe('while signed in', () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
    })

    it('saves a burst of changes to the account as one write', async () => {
      const { account, cart, service } = setup({ saved: [] })
      account.report(signedIn())
      await vi.waitFor(() => expect(service.saveAccountCart).toHaveBeenCalledTimes(1))

      cart.addItem(AFINE)
      cart.addItem(AFINE)
      cart.addItem(TEI)
      vi.advanceTimersByTime(ACCOUNT_CART_SAVE_DELAY_MS)

      await vi.waitFor(() => expect(service.saveAccountCart).toHaveBeenCalledTimes(2))
      expect(service.saved).toEqual([
        { productId: AFINE, quantity: 2 },
        { productId: TEI, quantity: 1 },
      ])
    })
  })

  describe('signing out', () => {
    it('saves a change still waiting, then empties this device’s cart but not the account’s', async () => {
      const { account, cart, service, storage, sync } = setup({ saved: [] })
      account.report(signedIn())
      await vi.waitFor(() => expect(storage.data.get(CART_OWNER_STORAGE_KEY)).toBe('ana'))
      cart.addItem(TEI, 2)

      // What the sign-out button does: flush, then sign out.
      await sync.flush()
      account.report({ status: 'signedOut' })
      await vi.waitFor(() => expect(cart.getSnapshot()).toEqual([]))
      await new Promise((resolve) => setTimeout(resolve, ACCOUNT_CART_SAVE_DELAY_MS + 50))

      expect(service.saved).toEqual([{ productId: TEI, quantity: 2 }])
      expect(storage.data.has(CART_OWNER_STORAGE_KEY)).toBe(false)
    })

    it('lets a sign-in sync still running finish before signing out', async () => {
      const { account, cart, service, sync } = setup()
      cart.addItem(TEI)
      let answer: (saved: Cart | null) => void = () => undefined
      service.fetchAccountCart.mockImplementationOnce(
        () => new Promise<Cart | null>((resolve) => (answer = resolve)),
      )
      account.report(signedIn())
      await vi.waitFor(() => expect(service.fetchAccountCart).toHaveBeenCalled())

      const flushed = sync.flush()
      answer(null)
      await flushed

      expect(service.saved).toEqual([{ productId: TEI, quantity: 1 }])
    })

    it('leaves a visitor’s anonymous cart alone', async () => {
      const { account, cart } = setup()
      cart.addItem(TEI)

      account.report({ status: 'signedOut' })
      await settle()

      expect(cart.getSnapshot()).toEqual([{ productId: TEI, quantity: 1 }])
    })

    it('empties a cart left by a session that expired while away', async () => {
      const { account, cart } = setup({ owner: 'ana' })
      cart.addItem(TEI)

      account.report({ status: 'signedOut' })

      await vi.waitFor(() => expect(cart.getSnapshot()).toEqual([]))
    })
  })
})
