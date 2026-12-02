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
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ADDRESSES_COLLECTION, USERS_COLLECTION } from '../src/constants/account'
import { ORDERS_COLLECTION } from '../src/constants/order'
import { ADDRESS_SLOTS, COUNTIES } from '../src/constants/address'
import {
  EMULATOR_HOST,
  EMULATOR_PROJECT_ID,
  FIRESTORE_EMULATOR_PORT,
} from '../src/constants/firebase'

// The shopper's own data (5.3, 5.5): saved addresses and orders. Alice owns the data, Bob is
// another shopper, and a visitor is not signed in.
const address = {
  name: 'Alice Pop',
  phone: '0722123456',
  street: 'Str. Bradului 3',
  city: 'Câmpulung Moldovenesc',
  county: 'Suceava',
  postalCode: '725100',
}
const newAddress = (extra: Record<string, unknown> = {}) => ({
  ...address,
  createdAt: serverTimestamp(),
  ...extra,
})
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

const aliceAddress = (db: ReturnType<typeof as>, slot = '1') =>
  doc(db, USERS_COLLECTION, 'alice', ADDRESSES_COLLECTION, slot)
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
    await setDoc(doc(db, USERS_COLLECTION, 'alice', ADDRESSES_COLLECTION, '1'), {
      ...address,
      createdAt: Timestamp.now(),
    })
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

  it('lets the owner add an address in a free slot, change it and delete it', async () => {
    const db = as('alice')
    await assertSucceeds(setDoc(aliceAddress(db, '2'), newAddress()))
    await assertSucceeds(updateDoc(aliceAddress(db, '2'), { city: 'Vama', postalCode: '727610' }))
    await assertSucceeds(deleteDoc(aliceAddress(db, '2')))
  })

  it('counts letters, not bytes: a 60-letter name of diacritics fits, like in the form', async () => {
    const db = as('alice')
    await assertSucceeds(setDoc(aliceAddress(db, '3'), newAddress({ name: 'ș'.repeat(60) })))
    await assertSucceeds(deleteDoc(aliceAddress(db, '3')))
    await assertFails(setDoc(aliceAddress(db, '3'), newAddress({ name: 'ș'.repeat(61) })))
  })

  it('accepts every county the form offers', async () => {
    const db = as('alice')
    for (const county of COUNTIES) {
      await assertSucceeds(setDoc(aliceAddress(db, '3'), newAddress({ county })))
      await assertSucceeds(deleteDoc(aliceAddress(db, '3')))
    }
  })

  it.each([
    ['a sixth slot', () => setDoc(aliceAddress(as('alice'), '6'), newAddress())],
    ['an id of its own', () => setDoc(aliceAddress(as('alice'), 'acasa'), newAddress())],
    ['a missing phone', () => setDoc(aliceAddress(as('alice'), '4'), newAddress({ phone: null }))],
    ['a price', () => setDoc(aliceAddress(as('alice'), '4'), newAddress({ totalBani: 1 }))],
    ['a one-letter name', () => setDoc(aliceAddress(as('alice'), '4'), newAddress({ name: 'A' }))],
    [
      'a name too long',
      () => setDoc(aliceAddress(as('alice'), '4'), newAddress({ name: 'A'.repeat(61) })),
    ],
    [
      'spaces around a field',
      () => setDoc(aliceAddress(as('alice'), '4'), newAddress({ city: ' Vama' })),
    ],
    [
      'a no-break space at the edge',
      () => setDoc(aliceAddress(as('alice'), '4'), newAddress({ name: 'Ana Pop\u00A0' })),
    ],
    [
      'a line break',
      () => setDoc(aliceAddress(as('alice'), '4'), newAddress({ street: 'Str. Bradului\n3' })),
    ],
    [
      'a right-to-left override',
      () => setDoc(aliceAddress(as('alice'), '4'), newAddress({ name: 'Ana\u202EPop' })),
    ],
    [
      'a phone with +40',
      () => setDoc(aliceAddress(as('alice'), '4'), newAddress({ phone: '+40722123456' })),
    ],
    [
      'a phone of 9 digits',
      () => setDoc(aliceAddress(as('alice'), '4'), newAddress({ phone: '072212345' })),
    ],
    [
      'a 5-digit postal code',
      () => setDoc(aliceAddress(as('alice'), '4'), newAddress({ postalCode: '72510' })),
    ],
    [
      'a county not in the list',
      () => setDoc(aliceAddress(as('alice'), '4'), newAddress({ county: 'Atlantida' })),
    ],
    [
      'a time the client made up',
      () =>
        setDoc(aliceAddress(as('alice'), '4'), newAddress({ createdAt: Timestamp.fromMillis(0) })),
    ],
    [
      'changing when it was created',
      () => updateDoc(aliceAddress(as('alice')), { createdAt: Timestamp.fromMillis(0) }),
    ],
    ['an invalid change', () => updateDoc(aliceAddress(as('alice')), { phone: 'nu știu' })],
    ['removing a field', () => setDoc(aliceAddress(as('alice')), { ...address })],
  ])('refuses %s', async (_label, write) => {
    // Slot 4 starts empty for each case, so every write is judged as the create it means to be.
    await testEnv().withSecurityRulesDisabled((context) =>
      deleteDoc(doc(context.firestore(), USERS_COLLECTION, 'alice', ADDRESSES_COLLECTION, '4')),
    )
    await assertFails(write())
  })

  it.each([
    ['another shopper', 'bob'],
    ['a visitor', null],
  ])('refuses %s any write to them', async (_label, uid) => {
    const db = as(uid)
    await assertFails(setDoc(aliceAddress(db, '5'), newAddress()))
    await assertFails(updateDoc(aliceAddress(db), { city: 'Vama' }))
    await assertFails(deleteDoc(aliceAddress(db)))
  })

  it('caps slots and limits at the values the app uses', () => {
    expect(ADDRESS_SLOTS).toEqual(['1', '2', '3', '4', '5'])
    expect(COUNTIES).toHaveLength(42)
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
