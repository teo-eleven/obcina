import { deleteApp, initializeApp, type App } from 'firebase-admin/app'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { readOrderProducts } from '../server/order/readOrderProducts'
import {
  EMULATOR_HOST,
  EMULATOR_PROJECT_ID,
  FIRESTORE_EMULATOR_PORT,
} from '../src/constants/firebase'
import { PRODUCTS_COLLECTION } from '../src/constants/product'
import { SEED_PRODUCTS } from '../src/constants/seedProducts'
import { assertEmulatorOnly } from '../src/services/firebaseConfig'

// The order's products read with the Admin SDK (6.3), against the emulator: the real client, so
// also the pinned google-gax (ADR 0011). It lives here because this suite starts the emulator.
let app: App
let db: Firestore
const basket = SEED_PRODUCTS.find((product) => product.kind === 'gift-basket')
if (!basket) throw new Error('The seed has no gift basket')

beforeAll(async () => {
  assertEmulatorOnly(process.env, EMULATOR_PROJECT_ID)
  process.env.FIRESTORE_EMULATOR_HOST = `${EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}`
  app = initializeApp({ projectId: EMULATOR_PROJECT_ID }, 'order-products')
  db = getFirestore(app)
  const products = db.collection(PRODUCTS_COLLECTION)
  await Promise.all(SEED_PRODUCTS.map((product) => products.doc(product.slug).set(product)))
  await products.doc('stricat').set({ slug: 'stricat', priceBani: '1' })
  await products.doc('alt-id').set({ ...SEED_PRODUCTS[0] })
})

afterAll(async () => {
  await deleteApp(app)
})

const read = (...slugs: string[]) =>
  readOrderProducts(slugs, (ids) =>
    db.getAll(...ids.map((id) => db.collection(PRODUCTS_COLLECTION).doc(id))),
  )

describe('readOrderProducts', () => {
  it('reads the products asked for, and the jars of a gift basket', async () => {
    const products = await read('miere-de-tei', basket.slug)

    expect([...products.keys()].toSorted()).toEqual(
      [
        ...new Set(['miere-de-tei', basket.slug, ...basket.components.map((c) => c.slug)]),
      ].toSorted(),
    )
    expect(products.get('miere-de-tei')?.priceBani).toBe(4200)
  })

  it('leaves out what is missing, malformed, or stored under another id', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    await expect(read('nu-exista', 'stricat', 'alt-id')).resolves.toEqual(new Map())
    expect(warn).toHaveBeenCalledTimes(2)
  })
})
