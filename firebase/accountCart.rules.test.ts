import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { USERS_COLLECTION } from '../src/constants/account'
import { ACCOUNT_CART_COLLECTION, ACCOUNT_CART_DOC, MAX_CART_LINES } from '../src/constants/cart'
import {
  EMULATOR_HOST,
  EMULATOR_PROJECT_ID,
  FIRESTORE_EMULATOR_PORT,
} from '../src/constants/firebase'

// The account's cart (5.4): Alice owns it, Bob is another shopper, a visitor is not signed in.
const lines = [{ productId: 'miere-de-tei', quantity: 2 }]
const cart = (extra: Record<string, unknown> = {}) => ({
  lines,
  updatedAt: serverTimestamp(),
  ...extra,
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
const cartOf = (db: ReturnType<typeof as>, owner = 'alice', id = ACCOUNT_CART_DOC) =>
  doc(db, USERS_COLLECTION, owner, ACCOUNT_CART_COLLECTION, id)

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
    await setDoc(cartOf(context.firestore(), 'bob'), { lines, updatedAt: Timestamp.now() })
  })
})

afterAll(async () => {
  await env?.cleanup()
})

it('matches the names and limits the rules hard-code', () => {
  expect([ACCOUNT_CART_COLLECTION, ACCOUNT_CART_DOC, MAX_CART_LINES]).toEqual([
    'cart',
    'current',
    50,
  ])
})

describe('the account cart', () => {
  it('lets the owner save, read and delete it', async () => {
    const db = as('alice')
    await assertSucceeds(setDoc(cartOf(db), cart()))
    await assertSucceeds(setDoc(cartOf(db), cart({ lines: [] })))
    await assertSucceeds(getDoc(cartOf(db)))
    await assertSucceeds(deleteDoc(cartOf(db)))
  })

  it.each([
    ['another shopper', 'alice'],
    ['a visitor', null],
  ])('keeps Bob’s cart away from %s', async (_label, uid) => {
    const db = as(uid)
    await assertFails(getDoc(cartOf(db, 'bob')))
    await assertFails(setDoc(cartOf(db, 'bob'), cart()))
    await assertFails(deleteDoc(cartOf(db, 'bob')))
  })

  it.each([
    ['a cart with another id', () => setDoc(cartOf(as('alice'), 'alice', 'second'), cart())],
    ['a price next to the lines', () => setDoc(cartOf(as('alice')), cart({ totalBani: 1 }))],
    ['lines that are not a list', () => setDoc(cartOf(as('alice')), cart({ lines: 'miere' }))],
    [
      'more lines than a cart can hold',
      () => setDoc(cartOf(as('alice')), cart({ lines: Array(MAX_CART_LINES + 1).fill(lines[0]) })),
    ],
    [
      'a time the client made up',
      () => setDoc(cartOf(as('alice')), cart({ updatedAt: Timestamp.fromMillis(0) })),
    ],
    ['no time at all', () => setDoc(cartOf(as('alice')), { lines })],
  ])('refuses %s', async (_label, write) => {
    await assertFails(write())
  })
})
