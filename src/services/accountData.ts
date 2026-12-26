import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore/lite'
import { ORDER_ID_PATTERN, ORDERS_COLLECTION, ORDERS_LIST_LIMIT } from '../constants'
import { orderDetailsSchema, orderSchema } from '../schemas'
import type { Order, OrderDetails } from '../types'
import { loadErrorReason } from '../utils'
import { getDb } from './firebase'
import { parseEach, requireAccountId } from './parseDocs'

// Reads of the shopper's own orders. Firestore Lite sends the Auth token of the same Firebase app with
// each request, and the rules (firebase/firestore.rules) check it: these reads only work signed in.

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

/**
 * One of the signed-in shopper's orders, or null. The rules answer the same for an order that
 * doesn't exist and for somebody else's, so neither can be told from the other here.
 */
export async function fetchMyOrder(id: string): Promise<OrderDetails | null> {
  const uid = requireAccountId()
  if (!ORDER_ID_PATTERN.test(id)) return null
  try {
    const snapshot = await getDoc(doc(getDb(), ORDERS_COLLECTION, id))
    const [order] = snapshot.exists() ? parseEach('order', [snapshot], orderDetailsSchema) : []
    return order?.uid === uid ? order : null
  } catch (error) {
    if (loadErrorReason(error) === 'permission-denied') return null
    throw error
  }
}
