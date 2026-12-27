import { deleteApp, initializeApp, type App } from 'firebase-admin/app'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { placeOrder } from '../server/order/placeOrder'
import { markOrderPaid } from '../server/payment/markOrderPaid'
import {
  EMULATOR_HOST,
  EMULATOR_PROJECT_ID,
  FIRESTORE_EMULATOR_PORT,
} from '../src/constants/firebase'
import { SEED_PRODUCTS } from '../src/constants/seedProducts'
import { assertEmulatorOnly } from '../src/services/firebaseConfig'
import type { Cart } from '../src/types/cart'

// A paid order takes its products off the shelves once (7.2), against the emulator.
let app: App
let db: Firestore
const NOW = new Date('2026-12-26T10:00:00.000Z')
// Products of this file only: the other files count on the seeded stock.
const JAM = 'test-gem'
const HONEY = 'test-miere'
const id = (digit: string) => digit.repeat(40)
const pay = (orderId: string, over = {}) =>
  markOrderPaid(db, { orderId, amountBani: 5000, currency: 'ron', paymentId: 'pi_1', ...over }, NOW)
const stockOf = async (slug: string) => (await db.doc(`products/${slug}`).get()).get('stock')
const saved = async (orderId: string) => (await db.doc(`orders/${orderId}`).get()).data()
const place = (orderId: string, stockNeeded: Cart, status = 'pending') =>
  db.doc(`orders/${orderId}`).set({ uid: 'ana', status, totalBani: 5000, stockNeeded })

beforeAll(() => {
  assertEmulatorOnly(process.env, EMULATOR_PROJECT_ID)
  process.env.FIRESTORE_EMULATOR_HOST = `${EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}`
  app = initializeApp({ projectId: EMULATOR_PROJECT_ID }, 'mark-order-paid')
  db = getFirestore(app)
})
beforeEach(async () => {
  await db.doc(`products/${JAM}`).set({ stock: 5, name: 'Gem' })
  await db.doc(`products/${HONEY}`).set({ stock: 1, name: 'Miere' })
})
afterAll(async () => {
  await Promise.all([
    ...[JAM, HONEY].map((slug) => db.doc(`products/${slug}`).delete()),
    ...['1', '2'].map((digit) => db.doc(`orders/${id(digit)}`).delete()),
  ])
  await deleteApp(app)
})

describe('markOrderPaid', () => {
  it('marks the order paid and lowers the stock of each product', async () => {
    await place(id('1'), [
      { productId: JAM, quantity: 2 },
      { productId: HONEY, quantity: 1 },
    ])

    await expect(pay(id('1'))).resolves.toBe('paid')
    expect(await saved(id('1'))).toMatchObject({
      status: 'paid',
      paidAt: NOW.toISOString(),
      paymentId: 'pi_1',
      isOutOfStock: false,
    })
    expect([await stockOf(JAM), await stockOf(HONEY)]).toEqual([3, 0])
  })

  it('lowers the stock once when the event comes again, even at the same moment', async () => {
    await place(id('1'), [{ productId: JAM, quantity: 2 }])
    const outcomes = await Promise.all([pay(id('1')), pay(id('1')), pay(id('1'))])
    outcomes.push(await pay(id('1')))

    expect(outcomes.toSorted()).toEqual(['already-paid', 'already-paid', 'already-paid', 'paid'])
    expect(await stockOf(JAM)).toBe(3)
  })

  it('two buyers pay for the last jar at once: stock 0, one of them marked out of stock', async () => {
    await place(id('1'), [{ productId: HONEY, quantity: 1 }])
    await place(id('2'), [{ productId: HONEY, quantity: 1 }])

    await expect(Promise.all([pay(id('1')), pay(id('2'))])).resolves.toSatisfy(
      (outcomes: string[]) => outcomes.toSorted().join() === 'paid,paid-out-of-stock',
    )
    const orders = [await saved(id('1')), await saved(id('2'))]
    expect(orders.map((order) => order?.status)).toEqual(['paid', 'paid'])
    expect(orders.filter((order) => order?.isOutOfStock)).toHaveLength(1)
    expect(await stockOf(HONEY)).toBe(0)
  })

  it('marks out of stock an order whose product left the catalogue', async () => {
    await db.doc(`products/${HONEY}`).delete()
    await place(id('1'), [
      { productId: HONEY, quantity: 1 },
      { productId: JAM, quantity: 1 },
    ])

    await expect(pay(id('1'))).resolves.toBe('paid-out-of-stock')
    expect(await saved(id('1'))).toMatchObject({ isOutOfStock: true })
    expect(await stockOf(JAM)).toBe(4)
    expect((await db.doc(`products/${HONEY}`).get()).exists).toBe(false)
  })

  it('takes a payment reported after the order expired', async () => {
    await place(id('1'), [{ productId: JAM, quantity: 1 }], 'expired')

    await expect(pay(id('1'))).resolves.toBe('paid')
    expect(await stockOf(JAM)).toBe(4)
  })

  it.each(['shipped', 'delivered'])('never turns back an order already %s', async (status) => {
    await place(id('1'), [{ productId: JAM, quantity: 1 }], status)

    await expect(pay(id('1'))).resolves.toBe('already-paid')
    expect(await saved(id('1'))).toMatchObject({ status })
    expect(await stockOf(JAM)).toBe(5)
  })

  it.each([{ amountBani: 4999 }, { currency: 'eur' }])('refuses a payment of %j', async (over) => {
    await place(id('1'), [{ productId: JAM, quantity: 1 }])

    await expect(pay(id('1'), over)).resolves.toBe('wrong-amount')
    expect(await saved(id('1'))).toMatchObject({ status: 'pending' })
    expect(await stockOf(JAM)).toBe(5)
  })

  it('takes the jars of a gift basket, from an order saved by checkout itself', async () => {
    const basket = SEED_PRODUCTS.find((product) => product.kind === 'gift-basket')
    if (!basket) throw new Error('The seed has no gift basket')
    const slugs = [basket.slug, ...basket.components.map(({ slug }) => slug)]
    const seeded = SEED_PRODUCTS.filter(({ slug }) => slugs.includes(slug))
    await Promise.all(seeded.map((product) => db.doc(`products/${product.slug}`).set(product)))
    await db.doc('users/ana-cos/addresses/1').set({
      name: 'Ana Popescu',
      phone: '0722123456',
      street: 'Strada Mare 1',
      city: 'Suceava',
      county: 'Suceava',
      postalCode: '720001',
      createdAt: NOW,
    })
    const placed = await placeOrder(
      db,
      { uid: 'ana-cos', email: null, origin: 'https://obcina.test' },
      {
        requestId: '3f0c1f5e-6a53-4c0e-9d5b-0a1c2d3e4f50',
        addressId: '1',
        payment: 'card',
        lines: [{ productId: basket.slug, quantity: 1 }],
      },
      NOW,
    )

    await expect(pay(placed.id, { amountBani: placed.totalBani })).resolves.toBe('paid')
    for (const { slug, quantity } of basket.components) {
      const jar = seeded.find((product) => product.slug === slug)
      expect(await stockOf(slug)).toBe((jar?.kind === 'product' ? jar.stock : 0) - quantity)
    }
    // The other files count on the seeded stock.
    await Promise.all(seeded.map((product) => db.doc(`products/${product.slug}`).set(product)))
  })

  it('changes nothing for an order that does not exist', async () => {
    await expect(pay(id('9'))).resolves.toBe('unknown-order')
    expect(await saved(id('9'))).toBeUndefined()
  })
})
