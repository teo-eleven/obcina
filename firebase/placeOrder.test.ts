import { deleteApp, initializeApp, type App } from 'firebase-admin/app'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { countAttempt, MAX_ATTEMPTS_PER_WINDOW } from '../server/order/countAttempt'
import { placeOrder } from '../server/order/placeOrder'
import { markOrderExpired } from '../server/payment/markOrderExpired'
import { markOrderPaid } from '../server/payment/markOrderPaid'
import type { OrderRequest } from '../src/types/checkout'
import {
  EMULATOR_HOST,
  EMULATOR_PROJECT_ID,
  FIRESTORE_EMULATOR_PORT,
} from '../src/constants/firebase'
import { SEED_PRODUCTS } from '../src/constants/seedProducts'
import { orderSchema } from '../src/schemas/accountData'
import { assertEmulatorOnly } from '../src/services/firebaseConfig'

// Placing an order (6.4) with the Admin SDK, against the emulator.
let app: App
let db: Firestore
let uid = ''
let buyers = 0
const buyer = (email = 'ana@example.com') => ({ uid, email, origin: 'https://obcina.test' })
const NOW = new Date('2026-12-26T10:00:00.000Z')
const later = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000)
const address = {
  name: 'Ana Popescu',
  phone: '0722123456',
  street: 'Strada Mare 1',
  city: 'Suceava',
  county: 'Suceava',
  postalCode: '720001',
}
const request = (over: Partial<OrderRequest> = {}): OrderRequest => ({
  requestId: '3f0c1f5e-6a53-4c0e-9d5b-0a1c2d3e4f50',
  addressId: '1',
  payment: 'card',
  lines: [{ productId: 'miere-de-tei', quantity: 1 }],
  ...over,
})
const orders = async () => (await db.collection('orders').where('uid', '==', uid).get()).docs

beforeAll(async () => {
  assertEmulatorOnly(process.env, EMULATOR_PROJECT_ID)
  process.env.FIRESTORE_EMULATOR_HOST = `${EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}`
  app = initializeApp({ projectId: EMULATOR_PROJECT_ID }, 'place-order')
  db = getFirestore(app)
  await Promise.all(
    SEED_PRODUCTS.map((product) => db.collection('products').doc(product.slug).set(product)),
  )
})

beforeEach(async () => {
  buyers += 1
  uid = `cumparator-${buyers}`
  await db.doc(`users/${uid}/addresses/1`).set({ ...address, createdAt: NOW })
})

afterAll(async () => {
  await deleteApp(app)
})

describe('placeOrder', () => {
  it('saves a pending order with server prices and the address, leaving the stock alone', async () => {
    const before = (await db.doc('products/miere-de-tei').get()).get('stock')
    const placed = await placeOrder(db, buyer(), request(), NOW)
    const [saved] = await orders()

    expect(saved?.id).toBe(placed.id)
    expect(orderSchema.parse(saved?.data())).toEqual({
      uid,
      status: 'pending',
      totalBani: 4200 + 1999,
      createdAt: NOW.toISOString(),
    })
    expect(saved?.get('address')).toEqual(address)
    expect(saved?.get('stockNeeded')).toEqual([{ productId: 'miere-de-tei', quantity: 1 }])
    expect((await db.doc('products/miere-de-tei').get()).get('stock')).toBe(before)
  })

  it('makes one order of a double click', async () => {
    const [first, second] = await Promise.all([
      placeOrder(db, buyer(), request(), NOW),
      placeOrder(db, buyer(), request(), NOW),
    ])

    expect(second).toEqual(first)
    expect(await orders()).toHaveLength(1)
  })

  it('makes a new order when the cart changed under the same request id', async () => {
    const first = await placeOrder(db, buyer(), request(), NOW)
    const lines = [{ productId: 'miere-de-tei', quantity: 2 }]
    const second = await placeOrder(db, buyer(), request({ lines }), NOW)

    expect(second.id).not.toBe(first.id)
    expect(second.totalBani).toBe(8400 + 1999)
  })

  it.each([
    ['expired', { status: 'expired' }, 1],
    ['has a payment page about to expire', { status: 'pending' }, 26],
  ])('refuses to reopen an order that %s', async (_label, change, minutes) => {
    const { id } = await placeOrder(db, buyer(), request(), NOW)
    await db.doc(`orders/${id}`).update(change)

    await expect(placeOrder(db, buyer(), request(), later(minutes))).rejects.toMatchObject({
      code: 'order-closed',
      status: 409,
    })
  })

  it('tells a paid order apart, so the buyer is not asked to pay again', async () => {
    const { id } = await placeOrder(db, buyer(), request(), NOW)
    await db.doc(`orders/${id}`).update({ status: 'paid' })

    await expect(placeOrder(db, buyer(), request(), later(40))).rejects.toMatchObject({
      code: 'already-paid',
      status: 409,
    })
  })

  it("refuses an address the buyer doesn't have", async () => {
    await expect(placeOrder(db, buyer(), request({ addressId: '2' }), NOW)).rejects.toMatchObject({
      code: 'unknown-address',
    })
    expect(await orders()).toHaveLength(0)
  })

  it('keeps the payment page the same on a retry, and takes a corrected address', async () => {
    const first = await placeOrder(db, buyer(), request(), NOW)
    await db.doc(`users/${uid}/addresses/1`).update({ street: 'Strada Noua 2' })
    const again = await placeOrder(db, buyer('alt@example.com'), request(), later(5))

    expect(again).toEqual(first)
    const [saved] = await orders()
    expect(saved?.get('address')).toEqual({ ...address, street: 'Strada Noua 2' })
  })
})

describe('placeOrder, in cash', () => {
  const cash = (over: Partial<OrderRequest> = {}) => request({ payment: 'cash', ...over })
  const stockOf = async (slug: string) => (await db.doc(`products/${slug}`).get()).get('stock')
  const setStock = (slug: string, stock: number) => db.doc(`products/${slug}`).update({ stock })
  const HONEY = 'miere-de-tei'
  beforeEach(() => setStock(HONEY, 10))
  afterAll(async () => {
    const seeded = SEED_PRODUCTS.find(({ slug }) => slug === HONEY)
    if (seeded) await db.doc(`products/${HONEY}`).set(seeded)
  })

  it('places the order, not paid, and takes its stock', async () => {
    const { id } = await placeOrder(db, buyer(), cash(), NOW)
    const [saved] = await orders()

    expect(saved?.id).toBe(id)
    expect(saved?.data()).toMatchObject({ status: 'placed', payment: 'cash', totalBani: 6199 })
    expect(await stockOf(HONEY)).toBe(9)
  })

  it('takes the stock once, however many times it is asked', async () => {
    const [first, second] = await Promise.all([
      placeOrder(db, buyer(), cash(), NOW),
      placeOrder(db, buyer(), cash(), NOW),
    ])
    const third = await placeOrder(db, buyer(), cash(), later(90))

    expect([second, third]).toEqual([first, first])
    expect(await orders()).toHaveLength(1)
    expect(await stockOf(HONEY)).toBe(9)
  })

  it('finds the placed order when the cart changed before the retry', async () => {
    const first = await placeOrder(db, buyer(), cash(), NOW)
    const lines = [{ productId: HONEY, quantity: 3 }]

    expect(await placeOrder(db, buyer(), cash({ lines }), later(1))).toEqual(first)
    expect(await orders()).toHaveLength(1)
    expect(await stockOf(HONEY)).toBe(9)
  })

  it('sells the last jar to one of two buyers', async () => {
    await setStock(HONEY, 1)
    const other = { ...buyer(), uid: `${uid}-b` }
    await db.doc(`users/${other.uid}/addresses/1`).set({ ...address, createdAt: NOW })
    const results = await Promise.allSettled([
      placeOrder(db, buyer(), cash(), NOW),
      placeOrder(db, other, cash(), NOW),
    ])

    expect(results.map(({ status }) => status).toSorted()).toEqual(['fulfilled', 'rejected'])
    expect(results.find((r) => r.status === 'rejected')?.reason).toMatchObject({
      code: 'insufficient-stock',
    })
    expect(await stockOf(HONEY)).toBe(0)
  })

  it('takes the jars inside a gift basket', async () => {
    const basket = SEED_PRODUCTS.find((p) => p.kind === 'gift-basket')
    if (basket?.kind !== 'gift-basket') throw new Error('The seed has no gift basket')
    const jars = basket.components
    const before = await Promise.all(jars.map(({ slug }) => stockOf(slug)))
    await placeOrder(db, buyer(), cash({ lines: [{ productId: basket.slug, quantity: 1 }] }), NOW)
    const after = await Promise.all(jars.map(({ slug }) => stockOf(slug)))
    await Promise.all(jars.map(({ slug }, i) => setStock(slug, before[i] as number)))

    expect(after).toEqual(jars.map(({ quantity }, i) => (before[i] as number) - quantity))
  })

  it('is another order than the card one of the same checkout', async () => {
    const card = await placeOrder(db, buyer(), request(), NOW)
    expect((await placeOrder(db, buyer(), cash(), NOW)).id).not.toBe(card.id)
  })

  it('is never paid or closed by Stripe', async () => {
    const { id, totalBani } = await placeOrder(db, buyer(), cash(), NOW)
    const payment = { orderId: id, paymentId: 'pi_1', amountBani: totalBani, currency: 'ron' }

    await expect(markOrderPaid(db, payment, NOW)).resolves.toBe('already-paid')
    await markOrderExpired(db, id, NOW)
    expect((await orders())[0]?.get('status')).toBe('placed')
    expect(await stockOf(HONEY)).toBe(9)
  })
})

describe('countAttempt', () => {
  it('stops a buyer at the limit, not another one, and lets them again later', async () => {
    for (let i = 0; i < MAX_ATTEMPTS_PER_WINDOW; i += 1) await countAttempt(db, uid, NOW)

    await expect(countAttempt(db, uid, later(9))).rejects.toMatchObject({
      code: 'too-many-orders',
      status: 429,
    })
    await expect(countAttempt(db, `${uid}-alt`, later(9))).resolves.toBeUndefined()
    await expect(countAttempt(db, uid, later(10))).resolves.toBeUndefined()
  })
})
