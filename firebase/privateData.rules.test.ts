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
import { USERS_COLLECTION } from '../src/constants/account'
import { ORDER_LIMITS_COLLECTION, ORDERS_COLLECTION } from '../src/constants/order'
import {
  EMULATOR_HOST,
  EMULATOR_PROJECT_ID,
  FIRESTORE_EMULATOR_PORT,
} from '../src/constants/firebase'

// What nobody may do from a browser (7.5), for every kind of client. The shop has no admin panel, so
// an `admin` claim opens nothing: whoever adds one (PLAN F9) changes these tests knowingly.
let env: RulesTestEnvironment | undefined

function testEnv(): RulesTestEnvironment {
  if (!env) throw new Error('The rules test environment did not start (is the emulator running?)')
  return env
}

const order = {
  uid: 'alice',
  status: 'pending',
  totalBani: 4598,
  createdAt: '2026-12-01T10:00:00Z',
}
const clients = {
  owner: () => testEnv().authenticatedContext('alice').firestore(),
  'another shopper': () => testEnv().authenticatedContext('bob').firestore(),
  'an admin claim': () => testEnv().authenticatedContext('boss', { admin: true }).firestore(),
  visitor: () => testEnv().unauthenticatedContext().firestore(),
}
type Db = ReturnType<typeof clients.owner>
type Client = keyof typeof clients
const everyone = Object.keys(clients) as Client[]
const others = everyone.filter((client) => client !== 'owner')

const aliceOrder = (db: Db) => doc(db, ORDERS_COLLECTION, 'alice-1')
const aliceProfile = (db: Db) => doc(db, USERS_COLLECTION, 'alice')
const aliceLimits = (db: Db) => doc(db, ORDER_LIMITS_COLLECTION, 'alice')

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
    await setDoc(aliceOrder(db), order)
    await setDoc(doc(aliceOrder(db), 'notes', 'n1'), { uid: 'alice' })
    await setDoc(aliceProfile(db), { name: 'Alice' })
    await setDoc(aliceLimits(db), { attempts: 20 })
  })
})

afterAll(async () => {
  await env?.cleanup()
})

describe('an order', () => {
  it('is read by the shopper it belongs to', async () => {
    const snapshot = await assertSucceeds(getDoc(aliceOrder(clients.owner())))
    expect(snapshot.get('uid')).toBe('alice')
  })

  it.each(others)('is hidden from %s, alone and in a list', async (client) => {
    const db = clients[client]()
    await assertFails(getDoc(aliceOrder(db)))
    await assertFails(
      getDocs(query(collection(db, ORDERS_COLLECTION), where('uid', '==', 'alice'), limit(10))),
    )
  })

  const writes: readonly (readonly [string, (db: Db) => Promise<void>])[] = [
    ['mark it paid', (db) => updateDoc(aliceOrder(db), { status: 'paid' })],
    ['change what it costs', (db) => updateDoc(aliceOrder(db), { totalBani: 1 })],
    ['give it to somebody else', (db) => updateDoc(aliceOrder(db), { uid: 'bob' })],
    ['rewrite it unchanged', (db) => setDoc(aliceOrder(db), order)],
    ['delete it', (db) => deleteDoc(aliceOrder(db))],
    ['add one', (db) => setDoc(doc(db, ORDERS_COLLECTION, 'new'), order)],
  ]
  it.each(
    everyone.flatMap((client) => writes.map(([what, write]) => [client, what, write] as const)),
  )('does not let %s %s', async (client, _what, write) => {
    await assertFails(write(clients[client]()))
  })

  it('opens nothing stored under it, not even to its shopper', async () => {
    const db = clients.owner()
    await assertFails(getDoc(doc(aliceOrder(db), 'notes', 'n1')))
    await assertFails(
      getDocs(query(collectionGroup(db, 'notes'), where('uid', '==', 'alice'), limit(10))),
    )
  })
})

// The app keeps nothing in users/{uid} itself, only under it. Closed, so nobody can put a role there
// for later code to believe.
describe.each(everyone)('the document users/alice, for %s', (client) => {
  it.each<readonly [string, (db: Db) => Promise<unknown>]>([
    ['read', (db) => getDoc(aliceProfile(db))],
    ['list all users', (db) => getDocs(query(collection(db, USERS_COLLECTION), limit(10)))],
    ['become an admin', (db) => updateDoc(aliceProfile(db), { role: 'admin' })],
    ['be rewritten', (db) => setDoc(aliceProfile(db), { name: 'Alice' })],
    ['be deleted', (db) => deleteDoc(aliceProfile(db))],
  ])('can not %s', async (_what, action) => {
    await assertFails(action(clients[client]()))
  })
})

// Changing it would lift the limit on payment attempts (server/order/countAttempt.ts).
describe.each(everyone)('the payment attempts of alice, for %s', (client) => {
  it.each<readonly [string, (db: Db) => Promise<unknown>]>([
    ['read', (db) => getDoc(aliceLimits(db))],
    ['reset', (db) => setDoc(aliceLimits(db), { attempts: 0 })],
    ['deleted', (db) => deleteDoc(aliceLimits(db))],
  ])('can not be %s', async (_what, action) => {
    await assertFails(action(clients[client]()))
  })
})

// The documents above exist, so writing them is an update. Bob has neither: this is the create.
it.each<readonly [string, (db: Db) => Promise<void>]>([
  ['a profile with a role', (db) => setDoc(doc(db, USERS_COLLECTION, 'bob'), { role: 'admin' })],
  [
    'payment attempts of their own making',
    (db) => setDoc(doc(db, ORDER_LIMITS_COLLECTION, 'bob'), { attempts: -100 }),
  ],
])('does not let a shopper without one create %s', async (_what, create) => {
  await assertFails(create(clients['another shopper']()))
})
