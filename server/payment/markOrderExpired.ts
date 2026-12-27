import type { Firestore } from 'firebase-admin/firestore'
import { ORDERS_COLLECTION } from '../../src/constants'

/**
 * Closes an order nobody paid. Its stock was never taken, so there is nothing to put back. Events
 * can arrive in any order: only one still waiting is closed, never one already paid.
 */
export function markOrderExpired(db: Firestore, orderId: string, now: Date): Promise<void> {
  const orderRef = db.collection(ORDERS_COLLECTION).doc(orderId)
  return db.runTransaction(async (transaction) => {
    const saved = await transaction.get(orderRef)
    if (saved.get('status') !== 'pending' || !saved.updateTime) return
    // Only a backstop, as in markOrderPaid: never write over an order changed since it was read.
    transaction.update(
      orderRef,
      { status: 'expired', expiredAt: now.toISOString() },
      { lastUpdateTime: saved.updateTime },
    )
  })
}
