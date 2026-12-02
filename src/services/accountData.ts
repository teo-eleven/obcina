import { collection, getDocs, limit, query, where } from 'firebase/firestore/lite'
import type { z } from 'zod/mini'
import {
  ADDRESSES_COLLECTION,
  ADDRESSES_LIST_LIMIT,
  ORDERS_COLLECTION,
  ORDERS_LIST_LIMIT,
  USERS_COLLECTION,
} from '../constants'
import { orderSchema, savedAddressSchema } from '../schemas'
import type { Order, SavedAddress } from '../types'
import { currentAccountId } from './auth'
import { getDb } from './firebase'

// Reads of the shopper's own data. Firestore Lite sends the Auth token of the same Firebase app with
// each request, and the rules (firebase/firestore.rules) check it: these reads only work signed in.

interface Snapshot {
  readonly id: string
  data(): unknown
}

/** The signed-in shopper's id; protected pages render only once signed in, so this is a bug guard. */
function requireAccountId(): string {
  const uid = currentAccountId()
  if (!uid) throw new Error('Reading account data needs a signed-in shopper.')
  return uid
}

/** Validates each document; a bad one is reported (field paths and codes only) and dropped. */
function parseEach<T>(kind: string, docs: readonly Snapshot[], schema: z.ZodMiniType<T>) {
  return docs.flatMap((snapshot) => {
    const result = schema.safeParse(snapshot.data())
    if (result.success) return [{ ...result.data, id: snapshot.id }]
    const issues = result.error.issues.map((i) => `${i.path.join('.')}:${i.code}`).join(', ')
    console.warn(`Skipping ${kind} ${snapshot.id}: ${issues}`)
    return []
  })
}

/** The signed-in shopper's saved delivery addresses. */
export async function fetchSavedAddresses(): Promise<SavedAddress[]> {
  const uid = requireAccountId()
  const snapshot = await getDocs(
    query(
      collection(getDb(), USERS_COLLECTION, uid, ADDRESSES_COLLECTION),
      limit(ADDRESSES_LIST_LIMIT),
    ),
  )
  return parseEach('address', snapshot.docs, savedAddressSchema)
}

/** The signed-in shopper's orders, newest first. */
export async function fetchMyOrders(): Promise<Order[]> {
  const uid = requireAccountId()
  const snapshot = await getDocs(
    query(
      collection(getDb(), ORDERS_COLLECTION),
      where('uid', '==', uid),
      limit(ORDERS_LIST_LIMIT),
    ),
  )
  // Sorted here rather than with orderBy, which would need a composite index next to the where.
  // An order that names another shopper would mean broken rules: it is never shown.
  return parseEach('order', snapshot.docs, orderSchema)
    .filter((order) => order.uid === uid)
    .toSorted((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}
