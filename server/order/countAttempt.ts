import type { Firestore } from 'firebase-admin/firestore'
import { z } from 'zod/mini'
import { ORDER_LIMITS_COLLECTION } from '../../src/constants'
import { OrderError } from './OrderError'

/** One buyer can press "pay" this many times per window, whatever comes of it. */
export const MAX_ATTEMPTS_PER_WINDOW = 20
const WINDOW_MS = 10 * 60_000

const windowSchema = z.object({ startedAt: z.number(), count: z.number() })

/**
 * Counts one more checkout attempt of the buyer, refusing it above the limit. On its own, before
 * the order's transaction, so refused orders and retries count too.
 */
export function countAttempt(db: Firestore, uid: string, now: Date): Promise<void> {
  const ref = db.collection(ORDER_LIMITS_COLLECTION).doc(uid)
  return db.runTransaction(async (transaction) => {
    const { success, data } = windowSchema.safeParse((await transaction.get(ref)).data())
    if (!success || now.getTime() - data.startedAt >= WINDOW_MS) {
      transaction.set(ref, { startedAt: now.getTime(), count: 1 })
      return
    }
    if (data.count >= MAX_ATTEMPTS_PER_WINDOW) throw new OrderError('too-many-orders')
    transaction.set(ref, { ...data, count: data.count + 1 })
  })
}
