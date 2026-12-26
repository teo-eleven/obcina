import { useEffect, useState } from 'react'
import { PAYMENT_CHECK_DELAY_MS, PAYMENT_CHECKS } from '../../constants'
import { useRemoteData } from '../../hooks'
import { fetchMyOrder } from '../../services'
import type { OrderDetails } from '../../types'

/**
 * The order in the address, read again every few seconds while its payment isn't confirmed. What
 * was read stays on screen meanwhile; `isLate` once it stops asking by itself.
 */
export function usePlacedOrder(id: string) {
  const [checks, setChecks] = useState(1)
  const state = useRemoteData(`the order (check ${checks})`, () => fetchMyOrder(id))
  const [last, setLast] = useState<OrderDetails | null>(null)
  if (state.status === 'ready' && state.data && state.data !== last) setLast(state.data)

  const isSettled = state.status !== 'loading'
  const isPending = last?.status === 'pending'
  const isLate = isPending && isSettled && checks >= PAYMENT_CHECKS
  useEffect(() => {
    if (!isPending || !isSettled || checks >= PAYMENT_CHECKS) return
    const timer = setTimeout(() => setChecks((n) => n + 1), PAYMENT_CHECK_DELAY_MS)
    return () => clearTimeout(timer)
  }, [isPending, isSettled, checks])

  return { state, order: last, isLate, checkAgain: () => setChecks((n) => n + 1) }
}
