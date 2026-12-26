import { deleteApp, initializeApp, type App } from 'firebase-admin/app'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { MAX_ORDERS_PER_WINDOW, placeOrder } from '../server/order/placeOrder'
import type { OrderRequest } from '../server/order/readOrderRequest'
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
    const placed = await placeOrder(db, uid, request(), NOW)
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
      placeOrder(db, uid, request(), NOW),
      placeOrder(db, uid, request(), NOW),
    ])

    expect(second).toEqual(first)
    expect(await orders()).toHaveLength(1)
  })

  it('makes a new order when the cart changed under the same request id', async () => {
    const first = await placeOrder(db, uid, request(), NOW)
    const lines = [{ productId: 'miere-de-tei', quantity: 2 }]
    const second = await placeOrder(db, uid, request({ lines }), NOW)

    expect(second.id).not.toBe(first.id)
    expect(second.totalBani).toBe(8400 + 1999)
  })

  it.each([
    ['is no longer pending', { status: 'paid' }, 1],
    ['has a payment page about to expire', { status: 'pending' }, 26],
  ])('refuses to reopen an order that %s', async (_label, change, minutes) => {
    const { id } = await placeOrder(db, uid, request(), NOW)
    await db.doc(`orders/${id}`).update(change)

    await expect(placeOrder(db, uid, request(), later(minutes))).rejects.toMatchObject({
      code: 'order-closed',
      status: 409,
    })
  })

  it("refuses an address the buyer doesn't have", async () => {
    await expect(placeOrder(db, uid, request({ addressId: '2' }), NOW)).rejects.toMatchObject({
      code: 'unknown-address',
    })
    expect(await orders()).toHaveLength(0)
  })

  it('limits how many orders one buyer starts, then lets them again', async () => {
    const place = (i: number, now: Date) =>
      placeOrder(
        db,
        uid,
        request({ requestId: `3f0c1f5e-6a53-4c0e-9d5b-0a1c2d3e4f${10 + i}` }),
        now,
      )
    for (let i = 0; i < MAX_ORDERS_PER_WINDOW; i += 1) await place(i, NOW)

    await expect(place(50, later(9))).rejects.toMatchObject({
      code: 'too-many-orders',
      status: 429,
    })
    await expect(place(51, later(11))).resolves.toHaveProperty('id')
  })
})
