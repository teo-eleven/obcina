import { randomBytes } from 'node:crypto'
import { deleteApp, initializeApp, type App } from 'firebase-admin/app'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { markOrderExpired } from '../server/payment/markOrderExpired'
import { markOrderPaid } from '../server/payment/markOrderPaid'
import {
  EMULATOR_HOST,
  EMULATOR_PROJECT_ID,
  FIRESTORE_EMULATOR_PORT,
} from '../src/constants/firebase'
import { assertEmulatorOnly } from '../src/services/firebaseConfig'

// An order nobody paid is closed and the stock stays (7.3), against the emulator.
let app: App
let db: Firestore
const NOW = new Date('2026-12-26T11:00:00.000Z')
// Its own on every run, so two runs on one emulator can't touch each other's order.
const ID = randomBytes(20).toString('hex')
const SHELF = 'products/test-expirat'
const order = () => db.doc(`orders/${ID}`)
const place = (status: string) =>
  order().set({
    uid: 'ana',
    status,
    totalBani: 5000,
    stockNeeded: [{ productId: 'test-expirat', quantity: 2 }],
  })
const pay = (database = db) =>
  markOrderPaid(
    database,
    { orderId: ID, amountBani: 5000, currency: 'ron', paymentId: 'pi_1' },
    NOW,
  )
const stock = async () => (await db.doc(SHELF).get()).get('stock')

beforeAll(() => {
  assertEmulatorOnly(process.env, EMULATOR_PROJECT_ID)
  process.env.FIRESTORE_EMULATOR_HOST = `${EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}`
  app = initializeApp({ projectId: EMULATOR_PROJECT_ID }, 'mark-order-expired')
  db = getFirestore(app)
})
beforeEach(async () => {
  await db.doc(SHELF).set({ stock: 5 })
})
afterAll(async () => {
  await Promise.all([db.doc(SHELF).delete(), order().delete()])
  await deleteApp(app)
})

describe('markOrderExpired', () => {
  it('closes an unpaid order and leaves the stock alone', async () => {
    await place('pending')
    await markOrderExpired(db, ID, NOW)

    expect((await order().get()).data()).toMatchObject({
      status: 'expired',
      expiredAt: NOW.toISOString(),
    })
    expect(await stock()).toBe(5)
  })

  it.each(['paid', 'shipped', 'delivered'])('never closes an order already %s', async (status) => {
    await place(status)
    await markOrderExpired(db, ID, NOW)

    expect((await order().get()).get('status')).toBe(status)
  })

  it('ends paid when the payment and the expiry arrive together, whichever is first', async () => {
    await place('pending')
    // Losing to the payment may also be an error: Stripe then sends the expiry again.
    const [, outcome] = await Promise.all([
      markOrderExpired(db, ID, NOW).catch(() => undefined),
      pay(),
    ])
    expect(outcome).toBe('paid')
    await markOrderExpired(db, ID, NOW)

    expect((await order().get()).get('status')).toBe('paid')
    expect(await stock()).toBe(3)
  })

  it.each([
    ['expiry', (stale: Firestore) => markOrderExpired(stale, ID, NOW), 'paid'],
    ['payment', (stale: Firestore) => pay(stale), 'delivered'],
  ])('writes no %s over an order changed since it was read', async (_label, change, status) => {
    await place('pending')
    const old = await order().get()
    await order().update({ status })
    // The same database, except that reading the order gives what it was before.
    const stale = {
      collection: (name: string) => db.collection(name),
      runTransaction: (work: (t: object) => Promise<unknown>) =>
        db.runTransaction((t) =>
          work({
            get: () => Promise.resolve(old),
            getAll: t.getAll.bind(t),
            update: t.update.bind(t),
          }),
        ),
    } as unknown as Firestore

    await expect(change(stale)).rejects.toThrow()
    expect((await order().get()).get('status')).toBe(status)
    expect(await stock()).toBe(5)
  })

  it('creates nothing for an order that does not exist', async () => {
    await order().delete()
    await markOrderExpired(db, ID, NOW)

    expect((await order().get()).exists).toBe(false)
  })
})
