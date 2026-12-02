import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ADDRESSES_COLLECTION, USERS_COLLECTION } from '../src/constants/account'
import { ORDERS_COLLECTION } from '../src/constants/order'
import {
  EMULATOR_HOST,
  EMULATOR_PROJECT_ID,
  FIRESTORE_EMULATOR_PORT,
} from '../src/constants/firebase'

// The shopper's own data (5.3): saved addresses and orders. Alice owns the data, Bob is another
// shopper, and a visitor is not signed in.
const address = {
  name: 'Alice Pop',
  street: 'Str. Bradului 3',
  city: 'Câmpulung Moldovenesc',
  county: 'Suceava',
}
const order = (uid: string) => ({
  uid,
  status: 'paid',
  totalBani: 4598,
  createdAt: '2026-12-01T10:00:00.000Z',
})

let env: RulesTestEnvironment | undefined

function testEnv(): RulesTestEnvironment {
  if (!env) throw new Error('The rules test environment did not start (is the emulator running?)')
  return env
}

const as = (uid: string | null) =>
  uid
    ? testEnv().authenticatedContext(uid).firestore()
    : testEnv().unauthenticatedContext().firestore()

const aliceAddress = (db: ReturnType<typeof as>) =>
  doc(db, USERS_COLLECTION, 'alice', ADDRESSES_COLLECTION, 'a1')
const aliceAddresses = (db: ReturnType<typeof as>) =>
  collection(db, USERS_COLLECTION, 'alice', ADDRESSES_COLLECTION)
const orders = (db: ReturnType<typeof as>) => collection(db, ORDERS_COLLECTION)

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: EMULATOR_PROJECT_ID,
    firestore: {
      rules: readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8'),
      host: EMULATOR_HOST,
      port: FIRESTORE_EMULATOR_PORT,
    },
  })
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    await setDoc(doc(db, USERS_COLLECTION, 'alice', ADDRESSES_COLLECTION, 'a1'), address)
    await setDoc(doc(db, ORDERS_COLLECTION, 'alice-1'), order('alice'))
    await setDoc(doc(db, ORDERS_COLLECTION, 'bob-1'), order('bob'))
  })
})

afterAll(async () => {
  await env?.cleanup()
})

it('protects the collections the app actually reads', () => {
  // The rules hard-code these names; renaming a constant alone would move data out of their reach.
  expect([USERS_COLLECTION, ADDRESSES_COLLECTION, ORDERS_COLLECTION]).toEqual([
    'users',
    'addresses',
    'orders',
  ])
})

describe('saved addresses', () => {
  it('lets the owner read one address and list them within a limit', async () => {
    const db = as('alice')
    await assertSucceeds(getDoc(aliceAddress(db)))
    const snapshot = await assertSucceeds(getDocs(query(aliceAddresses(db), limit(20))))
    expect(snapshot.size).toBe(1)
  })

  it('refuses the owner a list without a limit', async () => {
    await assertFails(getDocs(aliceAddresses(as('alice'))))
  })

  it.each([
    ['another shopper', 'bob'],
    ['a visitor', null],
  ])('hides them from %s', async (_label, uid) => {
    const db = as(uid)
    await assertFails(getDoc(aliceAddress(db)))
    await assertFails(getDocs(query(aliceAddresses(db), limit(20))))
  })

  it('hides every address from a collection-group query', async () => {
    await assertFails(getDocs(query(collectionGroup(as('alice'), ADDRESSES_COLLECTION), limit(20))))
  })

  // Writes open in 5.5 with their own checks; until then nobody writes, the owner included.
  it.each([
    ['creating', (db: ReturnType<typeof as>) => setDoc(doc(aliceAddresses(db), 'a2'), address)],
    ['updating', (db: ReturnType<typeof as>) => updateDoc(aliceAddress(db), { city: 'Suceava' })],
    ['deleting', (db: ReturnType<typeof as>) => deleteDoc(aliceAddress(db))],
  ])('refuses %s an address, even to the owner', async (_label, write) => {
    await assertFails(write(as('alice')))
  })
})

describe('orders', () => {
  it('lets a shopper read their own order and list only their own', async () => {
    const db = as('alice')
    await assertSucceeds(getDoc(doc(db, ORDERS_COLLECTION, 'alice-1')))
    const mine = await assertSucceeds(
      getDocs(query(orders(db), where('uid', '==', 'alice'), limit(50))),
    )
    expect(mine.docs.map((d) => d.id)).toEqual(['alice-1'])
  })

  it.each([
    ['another shopper’s order', () => getDoc(doc(as('alice'), ORDERS_COLLECTION, 'bob-1'))],
    [
      'another shopper’s list',
      () => getDocs(query(orders(as('alice')), where('uid', '==', 'bob'), limit(50))),
    ],
    ['every order at once', () => getDocs(query(orders(as('alice')), limit(50)))],
    [
      'their own list without a limit',
      () => getDocs(query(orders(as('alice')), where('uid', '==', 'alice'))),
    ],
    [
      'their own list above the cap',
      () => getDocs(query(orders(as('alice')), where('uid', '==', 'alice'), limit(101))),
    ],
    ['an order, as a visitor', () => getDoc(doc(as(null), ORDERS_COLLECTION, 'alice-1'))],
  ])('refuses %s', async (_label, read) => {
    await assertFails(read())
  })

  // Only server code (Admin SDK) creates orders or marks them paid, after Stripe's webhook.
  it.each([
    ['creating an order', () => setDoc(doc(orders(as('alice')), 'alice-2'), order('alice'))],
    [
      'marking their own order paid',
      () => updateDoc(doc(as('alice'), ORDERS_COLLECTION, 'alice-1'), { status: 'paid' }),
    ],
    ['deleting their own order', () => deleteDoc(doc(as('alice'), ORDERS_COLLECTION, 'alice-1'))],
  ])('refuses %s from a browser', async (_label, write) => {
    await assertFails(write())
  })
})
